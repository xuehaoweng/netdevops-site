export const moduleGuides = {
  "网络基础": {
    intro: "网络自动化的前提，是能根据数据包的路径判断问题发生在哪一层。先建立分层模型，再掌握地址、交换、路由和常用网络服务。",
    outcomes: ["读懂 IP 地址、掩码、路由表和 ARP/邻居表", "解释 VLAN、Trunk、STP、OSPF 和 BGP 的用途", "使用 ping、traceroute、dig、tcpdump 进行分层排障"],
    concepts: [
      ["分层与封装", "应用数据向下依次添加 TCP/UDP、IP、以太网头部；接收端反向解封装。排障时可按链路层 → 网络层 → 传输层 → 应用层逐层验证。"],
      ["CIDR 与最长前缀匹配", "10.10.8.0/24 表示前 24 位是网络位。路由器同时匹配多条路由时，优先选择前缀长度更长、范围更具体的路由。"],
      ["二层与三层边界", "交换机依据 MAC 表在同一广播域转发；跨网段通信必须把帧交给默认网关，由路由器依据路由表转发。"],
      ["控制平面与数据平面", "OSPF、BGP 等协议负责学习路径并写入路由表；真实数据包根据转发表高速转发。自动化采集时要区分配置、协议状态和实际转发状态。"],
    ],
    code: `# Linux 网络排障的基本顺序
ip -br addr                 # 地址和接口状态
ip route get 8.8.8.8        # 实际会选择的出口和源地址
ip neigh                    # ARP/ND 邻居表
ping -c 4 10.0.0.1          # 三层可达性与时延
traceroute 8.8.8.8          # 逐跳路径
ss -lntp                    # 本机 TCP 监听端口
dig example.com +short      # DNS 解析结果
tcpdump -ni any port 53     # 捕获 DNS 报文`,
    lab: ["记录本机 IP、前缀、默认网关和 DNS 服务器。", "执行 ip route get 1.1.1.1，解释输出中的 via、dev 和 src。", "同时运行 tcpdump 与 dig，观察 DNS 查询的源/目的 IP 和端口。", "人为写错一个 DNS 地址，再按分层方法定位并恢复。"],
    quiz: ["主机访问不同网段时，以太网帧的目的 MAC 是谁？", "为什么 10.0.1.0/24 会优先于 10.0.0.0/8？"],
    answers: ["目的 MAC 是下一跳默认网关的接口 MAC，而 IP 目的地址仍然是最终服务器。", "最长前缀匹配原则：/24 比 /8 更具体。"],
  },
  "自动化开发": {
    intro: "网络自动化不是把 CLI 命令写进循环，而是把设备状态建模为数据，通过校验、测试、并发控制和可回滚流程安全地完成变更。",
    outcomes: ["使用 Python 读取结构化 Inventory 和配置模板", "通过 REST/NETCONF 或 SSH 安全采集设备状态", "编写具备超时、重试、日志、测试和幂等性的自动化程序"],
    concepts: [
      ["事实、期望与差异", "先采集设备事实（actual），再与声明式期望（desired）比较，只有存在差异时才生成变更。这个模型比盲目下发命令更安全。"],
      ["幂等性", "同一任务重复执行多次，最终状态应与执行一次相同。创建 VLAN 前先判断是否存在，是最基础的幂等设计。"],
      ["结构化数据", "优先使用 JSON、XML、YANG 模型或 TextFSM/TTP 解析结果，不要依赖脆弱的字符串切片。输入数据应通过 Schema 校验。"],
      ["失败边界", "为连接、读取、写入分别设置超时；限制并发；区分可重试错误和永久错误；任何批量变更都要保留失败设备列表和回滚信息。"],
    ],
    code: `from concurrent.futures import ThreadPoolExecutor

def collect(device):
    try:
        # 实际项目中替换为 Scrapli/Netmiko/NAPALM 调用
        result = get_facts(device, timeout=10)
        return {"host": device["host"], "ok": True, "data": result}
    except TimeoutError as exc:
        return {"host": device["host"], "ok": False, "error": str(exc)}

with ThreadPoolExecutor(max_workers=10) as pool:
    results = list(pool.map(collect, inventory))

failed = [item for item in results if not item["ok"]]`,
    lab: ["创建 YAML Inventory，保存 3 台虚拟设备的 host、platform 和 role。", "编写采集函数，返回统一的成功/失败数据结构。", "使用线程池并发采集，但把并发数限制为 5–10。", "为采集结果编写断言：hostname 不为空、管理地址唯一、版本符合预期。"],
    quiz: ["为什么批量任务不能简单地开几百个线程？", "配置模板渲染成功，是否代表变更可以安全发布？"],
    answers: ["设备连接数、堡垒机、控制节点文件描述符和 CPU 都有限制；过高并发也可能触发设备保护机制。", "不代表。还需要输入校验、差异审查、预检查、分批发布、后检查和回滚方案。"],
  },
  "SRE 实战": {
    intro: "SRE 用工程方法管理可靠性。核心不是追求永不故障，而是用 SLI/SLO 和错误预算在可靠性与交付速度之间做可量化决策。",
    outcomes: ["为服务定义用户视角的 SLI 和 SLO", "构建可行动、低噪声的告警", "组织事件响应、复盘、容量规划和韧性演练"],
    concepts: [
      ["SLI、SLO、SLA", "SLI 是测量值，如成功请求比例；SLO 是内部目标，如 30 天可用性 99.9%；SLA 是对外承诺，通常还包含违约后果。"],
      ["错误预算", "若 SLO 为 99.9%，30 天允许约 43.2 分钟不可用。预算消耗过快时，应降低变更风险并优先处理可靠性问题。"],
      ["多窗口燃烧率告警", "同时观察短窗口和长窗口。短窗口捕获快速事故，长窗口过滤瞬时抖动；只有两者都异常时才呼叫值班人员。"],
      ["无责复盘", "复盘关注系统条件、决策上下文和防御层，而不是寻找个人错误。行动项必须有负责人、截止时间和可验证结果。"],
    ],
    code: `# PromQL：过去 5 分钟 HTTP 请求成功率
sum(rate(http_requests_total{code!~"5.."}[5m]))
/
sum(rate(http_requests_total[5m]))

# 30 天 99.9% SLO 的可用错误预算
allowed_error_ratio = 1 - 0.999   # 0.001
minutes_in_30_days = 30 * 24 * 60
budget_minutes = allowed_error_ratio * minutes_in_30_days  # 43.2`,
    lab: ["选择一个真实服务，写出用户行为、成功条件和测量窗口。", "定义可用性 SLI：成功事件数 ÷ 有效事件总数，并写清排除项。", "设置 99.9% SLO，计算 30 天错误预算。", "设计一个短/长窗口燃烧率告警，并写下告警触发后的第一项操作。"],
    quiz: ["平均 CPU 超过 80% 是好的用户体验 SLI 吗？", "一次事故复盘最重要的产物是什么？"],
    answers: ["通常不是。CPU 是资源指标，不直接表示用户请求是否成功或足够快；可作为诊断指标。", "能降低未来事故概率或影响范围、且有人负责完成的改进行动。"],
  },
  "实验手册": {
    intro: "实验的目标是形成可重复、可销毁、可验证的环境。每次实验都应记录拓扑、前置条件、命令、预期结果、失败现象和清理步骤。",
    outcomes: ["使用 Containerlab 创建多厂商或 Linux 网络拓扑", "把采集、校验、变更和回滚串成实验流水线", "保存可复现的实验记录与证据"],
    concepts: [
      ["实验即代码", "拓扑、设备配置、测试和清理脚本全部进入 Git。任何人都应能从空环境复现实验。"],
      ["小步验证", "先验证管理面连接，再验证邻居关系，再验证路由与端到端业务。每一步都有明确断言，避免最后才发现基础条件错误。"],
      ["安全护栏", "生产设备实验必须使用只读账户或实验 VRF；变更实验默认在容器/虚拟设备完成；凭据通过环境或密钥服务注入。"],
      ["证据优先", "保留命令输出、结构化采集结果、测试报告和拓扑版本。‘看起来正常’不能作为实验结论。"],
    ],
    code: `# topology.clab.yml
name: netdevops-lab
topology:
  nodes:
    r1:
      kind: linux
      image: frrouting/frr:latest
    r2:
      kind: linux
      image: frrouting/frr:latest
  links:
    - endpoints: ["r1:eth1", "r2:eth1"]

# 启动、检查和销毁
sudo containerlab deploy -t topology.clab.yml
sudo containerlab inspect -t topology.clab.yml
sudo containerlab destroy -t topology.clab.yml`,
    lab: ["安装 Docker 与 Containerlab，确认当前用户具备运行容器的权限。", "保存拓扑文件并启动 r1、r2 两个节点。", "进入容器配置地址，用 ping 验证直连可达。", "导出 inspect 结果和抓包文件，最后销毁拓扑并确认无残留。"],
    quiz: ["为什么实验一定要有清理步骤？", "实验通过的标准应该如何表达？"],
    answers: ["避免残留容器、网络、路由和配置影响下一次实验，也降低资源与安全风险。", "使用可执行断言表达，例如邻居状态为 Established、丢包率为 0、路由表包含目标前缀。"],
  },
  "命令速查": {
    intro: "命令速查不是命令堆砌，而是一套排障决策树：先确认现象和范围，再从本机配置、名称解析、路径、端口到应用逐层缩小问题。",
    outcomes: ["知道每条命令回答什么问题", "从输出中识别常见异常信号", "用最少命令收集可交接的排障证据"],
    concepts: [
      ["地址与链路", "ip -br link/addr 查看接口 UP/DOWN、地址和前缀；ethtool 查看速率、双工与链路统计。"],
      ["路径与邻居", "ip route get 显示内核实际选路；ip neigh 显示 ARP/ND 状态。FAILED、INCOMPLETE 常指向二层或邻居解析问题。"],
      ["端口与连接", "ss -lntp 查看监听进程；ss -ant state syn-sent 可发现大量连接卡在握手阶段；nc -vz 用于快速探测 TCP 端口。"],
      ["抓包", "先用窄过滤器捕获：host、port、协议；同时记录时间、接口和方向。抓包内容可能含敏感数据，分享前需要脱敏。"],
    ],
    code: `# 一分钟基础证据采集
date -Is
hostname
ip -br link
ip -br addr
ip route
ip neigh
ss -s
resolvectl status

# 针对目标服务
dig api.example.com
ip route get 203.0.113.10
nc -vz 203.0.113.10 443
curl -vk --connect-timeout 3 https://api.example.com/health`,
    lab: ["选择一个可访问网站，记录其 DNS 结果和实际连接 IP。", "用 ip route get 解释出口接口、源地址和下一跳。", "分别测试 ICMP、TCP 443 和 HTTPS，比较它们验证的层次。", "保存一份脱敏后的排障记录：时间、现象、命令、关键输出和结论。"],
    quiz: ["ping 不通是否必然代表 HTTPS 不通？", "curl 返回 503 通常说明网络层已经正常吗？"],
    answers: ["不一定。目标或中间设备可能禁用 ICMP，但 TCP/HTTPS 仍然正常。", "通常说明 DNS、路由、TCP/TLS 已基本建立，问题更可能位于应用或上游依赖，但仍需结合输出确认。"],
  },
  "学习总览": {
    intro: "用 10 周建立从网络原理到可靠性工程的完整能力链。每周都要有可运行代码、实验记录或排障报告作为学习产出。",
    outcomes: ["每周完成一个可以验证的工程产出", "建立个人命令库、实验库和故障案例库", "能够独立完成小规模网络自动化项目"],
    concepts: [],
    code: "",
    lab: [],
    quiz: [],
    answers: [],
  },
};

