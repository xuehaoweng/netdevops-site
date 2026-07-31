import React from "react";

export default function AutomationEngineering() {
  return <section className="extension-course">
    <div className="extension-intro"><div><span>ENGINEERING / ORCHESTRATION</span><h2>从脚本到自动化平台</h2></div><p>生产自动化的重点是输入可信、执行可控、结果可验证、失败可恢复，而不是能够循环登录设备。</p></div>
    <div className="engineering-grid">
      <article><span>DATA MODEL</span><h3>Pydantic</h3><p>在连接设备前校验 IP、平台、角色和配置参数；把错误挡在执行边界之外。</p><code>{`class Device(BaseModel):\n  host: IPvAnyAddress\n  platform: Literal["ios","junos"]\n  role: str`}</code></article>
      <article><span>CONCURRENCY</span><h3>线程与 asyncio</h3><p>同步 SSH 库适合受控线程池；Scrapli Async/HTTP 可用 asyncio。必须限制并发并设置超时。</p><code>{`with ThreadPoolExecutor(max_workers=10) as p:\n  results = list(p.map(collect, devices))`}</code></article>
      <article><span>TEST</span><h3>pytest 与 Mock</h3><p>解析模板用真实样本做回归测试；连接层 Mock；变更逻辑测试空 diff、失败和回滚分支。</p><code>{`def test_parse_interfaces():\n  assert parse(sample)[0]["status"] == "up"`}</code></article>
      <article><span>TEMPLATE</span><h3>Jinja2</h3><p>模板只负责渲染，业务判断尽量放在数据准备层；启用 StrictUndefined 防止缺失变量静默生成错误配置。</p><code>{`Environment(undefined=StrictUndefined)\n  .from_string(template).render(**data)`}</code></article>
    </div>
    <div className="orchestration-compare">
      <article><span>NORNIR</span><h3>Python 原生编排</h3><p>Inventory + Task + Runner + Processor。适合需要 Python 控制流、定制结果处理和复杂集成的团队。</p><strong>典型：采集 → 过滤失败 → 校验 → 分批变更</strong></article>
      <article><span>ANSIBLE</span><h3>声明式 Playbook</h3><p>Inventory、Module、Playbook、Role、Handler。适合标准化任务和跨团队复用，幂等模块优于 raw CLI。</p><strong>典型：check mode → diff → serial 发布 → handler</strong></article>
      <article><span>NETBOX</span><h3>Source of Truth</h3><p>保存设备、站点、机架、接口、IP、VLAN 和线路。自动化读取 NetBox 期望状态，而不是维护多份 Excel。</p><strong>原则：NetBox 是期望，设备采集是事实，比较产生差异</strong></article>
    </div>
    <div className="ci-pipeline"><h3>网络变更 CI/CD</h3><div><b>Pull Request</b><i>→</i><b>Schema 校验</b><i>→</i><b>模板渲染</b><i>→</i><b>静态检查</b><i>→</i><b>实验室测试</b><i>→</i><b>审批</b><i>→</i><b>分批发布</b><i>→</i><b>后检查/回滚</b></div><p>CI 可以自动验证，生产部署仍应有变更窗口、审批、范围控制和可执行回滚方案。</p></div>
    <div className="engineering-memory"><strong>工程口诀</strong><p>“输入先校验，采集留证据；变更先看 Diff，小批再扩大；失败要停止，结果能回滚。”</p></div>
  </section>;
}
