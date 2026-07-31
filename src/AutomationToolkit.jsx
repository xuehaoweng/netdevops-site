import React, { useState } from "react";

const tools = {
  paramiko: {
    name: "Paramiko",
    layer: "SSH 底层库",
    use: "需要完全控制 SSH 会话、SFTP、密钥或通道时使用。网络设备的提示符、分页和配置模式需要自己处理。",
    avoid: "仅为了执行常规 show/config 命令时，优先使用 Netmiko 等更高层封装。",
    code: `import paramiko

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect("10.0.0.1", username="ops", key_filename="~/.ssh/id_ed25519",
               timeout=10, banner_timeout=10, auth_timeout=10)
stdin, stdout, stderr = client.exec_command("show version")
print(stdout.read().decode())
client.close()`,
  },
  netmiko: {
    name: "Netmiko",
    layer: "网络设备 CLI",
    use: "基于 Paramiko，理解常见厂商提示符、enable、分页和配置模式，适合批量执行 CLI。",
    avoid: "设备提供可靠 NETCONF/RESTCONF/API 时，结构化接口通常比屏幕抓取更稳定。",
    code: `from netmiko import ConnectHandler

device = {
    "device_type": "cisco_ios",
    "host": "10.0.0.1",
    "username": "ops",
    "use_keys": True,
}
with ConnectHandler(**device) as conn:
    facts = conn.send_command("show ip interface brief", use_textfsm=True)
    result = conn.send_config_set(["interface Loopback10", "description managed"])
    conn.save_config()`,
  },
  napalm: {
    name: "NAPALM",
    layer: "多厂商统一 API",
    use: "通过 getters 获取结构化事实，并用 candidate、compare、commit、discard、rollback 管理配置变更。",
    avoid: "需要调用厂商独有能力时，统一抽象可能覆盖不足，应使用原生 API 或驱动扩展。",
    code: `from napalm import get_network_driver

driver = get_network_driver("ios")
with driver("10.0.0.1", "ops", "secret") as device:
    print(device.get_facts())
    device.load_merge_candidate(filename="candidate.cfg")
    diff = device.compare_config()
    if diff:
        print(diff)
        device.commit_config()
    else:
        device.discard_config()`,
  },
  ncclient: {
    name: "ncclient",
    layer: "NETCONF 客户端",
    use: "通过 SSH 830 与设备交换 XML RPC，读取 running/candidate datastore，支持 lock、edit-config、validate、commit。",
    avoid: "必须先确认设备启用 NETCONF、支持的 capability、YANG 模型和 datastore。",
    code: `from ncclient import manager

with manager.connect(host="10.0.0.1", port=830, username="ops",
                     key_filename="~/.ssh/id_ed25519",
                     hostkey_verify=True, device_params={"name": "iosxe"}) as m:
    print("\\n".join(m.server_capabilities))
    reply = m.get_config(source="running",
                         filter=("subtree", "<interfaces xmlns='urn:ietf:params:xml:ns:yang:ietf-interfaces'/>"))
    print(reply.xml)`,
  },
  textfsm: {
    name: "TextFSM",
    layer: "CLI 表格解析",
    use: "使用状态机模板把固定列式 CLI 文本转换为表格记录；NTC Templates 已包含许多常见命令。",
    avoid: "输出变化大、层次深或设备已有 JSON/XML API 时，不要强行依赖文本模板。",
    code: `Value INTERFACE (\\S+)
Value STATUS (up|down|administratively down)
Value PROTOCOL (up|down)

Start
  ^\${INTERFACE}\\s+\\S+\\s+\${STATUS}\\s+\${PROTOCOL} -> Record

# Python:
# table = textfsm.TextFSM(open("interfaces.textfsm"))
# rows = table.ParseText(raw_output)
# records = [dict(zip(table.header, row)) for row in rows]`,
  },
  ttp: {
    name: "TTP",
    layer: "层次文本解析",
    use: "模板更接近原始配置，支持 group、变量、宏和嵌套结果，适合解析配置段落和层次化 CLI。",
    avoid: "模板仍需用多版本真实输出测试；解析成功不代表字段语义一定正确。",
    code: `from ttp import ttp

template = """
<group name="interfaces">
interface {{ interface }}
 description {{ description | ORPHRASE }}
 ip address {{ ip }} {{ mask }}
</group>
"""
parser = ttp(data=running_config, template=template)
parser.parse()
print(parser.result(format="json")[0])`,
  },
};

export default function AutomationToolkit() {
  const [active, setActive] = useState("netmiko");
  const [answers, setAnswers] = useState(false);
  const current = tools[active];
  return (
    <section className="automation-toolkit">
      <div className="auto-intro"><div><span>PYTHON / NETDEVOPS</span><h2>Python 网络自动化工具链</h2></div><p>选工具先看设备提供什么接口：结构化 API 优先，其次 NETCONF，最后才是 CLI 屏幕抓取。采集、解析、校验和变更必须分层，避免把所有逻辑写进一个 SSH 循环。</p></div>

      <div className="tool-map">
        <article><span>TRANSPORT</span><strong>Paramiko</strong><p>建立 SSH/SFTP 通道</p></article><i>→</i>
        <article><span>DEVICE CLI</span><strong>Netmiko</strong><p>处理厂商 CLI 会话</p></article><i>→</i>
        <article><span>PARSING</span><strong>TextFSM / TTP</strong><p>文本转结构化数据</p></article><i>→</i>
        <article><span>VALIDATION</span><strong>Pydantic / 自定义规则</strong><p>校验事实与期望状态</p></article>
      </div>
      <div className="api-map"><article><span>统一多厂商</span><strong>NAPALM</strong><p>getters + 配置事务</p></article><article><span>模型驱动</span><strong>ncclient / NETCONF</strong><p>YANG + XML datastore</p></article><article><span>HTTP API</span><strong>requests / httpx</strong><p>RESTCONF 与厂商 REST API</p></article></div>

      <div className="tool-workbench">
        <div className="tool-tabs">{Object.entries(tools).map(([key, tool]) => <button key={key} aria-selected={active === key} onClick={() => setActive(key)}><strong>{tool.name}</strong><small>{tool.layer}</small></button>)}</div>
        <article className="tool-detail">
          <span>{current.layer}</span><h3>{current.name}</h3>
          <div className="when-grid"><p><b>适合</b>{current.use}</p><p><b>注意</b>{current.avoid}</p></div>
          <pre><code>{current.code}</code></pre>
        </article>
      </div>

      <div className="name-corrections"><strong>名称校正</strong><p><code>netplam</code> 通常是 <b>NAPALM</b>；<code>nccclient</code> 正确包名是 <b>ncclient</b>。NAPALM 像统一驾驶舱，ncclient 是 NETCONF 协议客户端，两者不是同一个层次。</p></div>

      <div className="structured-choice">
        <h3>采集结果如何结构化？</h3>
        <div><article><span>BEST</span><strong>设备原生 JSON/XML</strong><p>字段结构稳定，可用 Schema/YANG 校验。</p></article><article><span>GOOD</span><strong>NAPALM Getter</strong><p>把多厂商数据统一为 Python 字典。</p></article><article><span>FALLBACK</span><strong>TextFSM / TTP</strong><p>只有 CLI 文本时使用，并保留原始输出。</p></article><article><span>AVOID</span><strong>split() / 字符位置</strong><p>最脆弱，空格或版本变化就可能解析错误。</p></article></div>
      </div>

      <div className="production-pattern">
        <h3>生产级程序的七步流水线</h3>
        <ol><li><b>Inventory</b><p>主机、平台、角色和凭据引用</p></li><li><b>Connect</b><p>超时、Host Key、连接并发限制</p></li><li><b>Collect</b><p>只读采集，保存原始证据</p></li><li><b>Parse</b><p>转换为统一结构化模型</p></li><li><b>Validate</b><p>Schema、业务规则、前后置检查</p></li><li><b>Change</b><p>差异预览、审批、分批与回滚</p></li><li><b>Report</b><p>成功、失败、耗时和审计记录</p></li></ol>
      </div>

      <div className="auto-guardrails"><strong>安全底线</strong><p>不要在代码中硬编码密码；校验 SSH Host Key；为连接、认证、读取分别设置超时；限制并发；先采集再变更；默认 dry-run；保留 diff；分批发布；失败时停止扩大范围；敏感日志脱敏。</p></div>

      <div className="auto-memory">
        <div><span>MEMORY KIT</span><h3>工具选择口诀</h3><p><b>“P 建通道，N 跑命令；NAPALM 做统一，ncclient 管模型；TextFSM 拆表格，TTP 读层级。”</b></p></div>
        <button onClick={() => setAnswers((value) => !value)}>{answers ? "隐藏答案" : "开始自测"}</button>
        <div className={answers ? "auto-quiz revealed" : "auto-quiz"}>
          <article><span>只需建立原始 SSH/SFTP？</span><strong>Paramiko</strong></article>
          <article><span>批量执行多厂商 CLI？</span><strong>Netmiko</strong></article>
          <article><span>统一 getters 与配置事务？</span><strong>NAPALM</strong></article>
          <article><span>操作 NETCONF datastore？</span><strong>ncclient</strong></article>
          <article><span>固定表格 CLI 转记录？</span><strong>TextFSM</strong></article>
          <article><span>层次配置转嵌套数据？</span><strong>TTP</strong></article>
        </div>
      </div>
    </section>
  );
}
