import React, { useState } from "react";

const scenarios = {
  journey: {
    title: "数据包的一生：从服务器 A 到服务器 B",
    summary: "固定拓扑完整演示一次 HTTPS 请求。A 是 192.168.10.10/24，网关是 192.168.10.1，B 是 10.20.30.40:443。",
    steps: [
      ["应用发起连接", "A 上的客户端创建 TCP 连接：源端口由系统临时分配，例如 51514；目的端口为 B 的 443。"],
      ["判断是否同网段", "A 用 /24 掩码比较网络地址。B 不属于 192.168.10.0/24，因此不能直接 ARP 查询 B。"],
      ["查路由与网关", "ip route get 10.20.30.40 命中默认路由，得到下一跳 192.168.10.1 和出口 eth0。"],
      ["ARP 获取网关 MAC", "A 广播询问“谁是 192.168.10.1”；网关 R1 返回 MAC R1-AA。A 缓存该映射。"],
      ["交换机转发给 R1", "帧的目的 MAC 是 R1-AA。交换机学习 A 的源 MAC，并按 MAC 表把帧送到连接 R1 的端口。"],
      ["路由器逐跳转发", "R1/R2 每跳拆除二层头、TTL 减 1、最长前缀查路由，再为下一跳重新封装新的源/目的 MAC。"],
      ["最后一跳交给 B", "R2 发现 B 的网段直连，ARP 获取 B 的 MAC；交换机将帧交给 B。B 的协议栈按目的端口 443 找到监听进程。"],
      ["B 返回响应", "B 使用自己的路由表选择返回路径。源/目的 IP 和 TCP 端口对调；返回路径可能与正向路径不同。"],
    ],
  },
  address: {
    title: "同网段寻址：先 ARP，再发送数据",
    summary: "IP 决定目标是谁，子网掩码判断目标是否在本地，ARP 把目标 IP 解析成目标 MAC。",
    steps: [
      ["判断网段", "主机 A 用自己的 /24 掩码计算：192.168.1.20 与自己同属 192.168.1.0/24。"],
      ["ARP 广播", "A 不知道 B 的 MAC，于是发送目的 MAC 为 FF:FF:FF:FF:FF:FF 的 ARP Request。"],
      ["ARP 应答", "只有拥有 192.168.1.20 的 B 单播回复自己的 MAC：BB:BB。"],
      ["发送数据", "A 封装以太网帧：目的 IP 是 B，目的 MAC 也是 B；交换机按 MAC 表转发。"],
    ],
  },
  forward: {
    title: "跨网段转发：每一跳都会重写二层头",
    summary: "端到端 IP 基本不变，但帧的源/目的 MAC 会在每个三层跳点重新封装。",
    steps: [
      ["选择网关", "A 发现 10.20.0.8 不在本地网段，因此选择默认网关 192.168.1.1。"],
      ["交给路由器", "IP 目的仍是 10.20.0.8，但第一段帧的目的 MAC 是网关 R1 的 MAC。"],
      ["路由查表", "R1 去掉二层头，根据目的 IP 查询路由表，并将 TTL 减 1。"],
      ["重新封装", "R1 在出口重新封装：源 MAC 变为 R1 出口 MAC，目的 MAC 变为下一跳或服务器 MAC。"],
    ],
  },
  switch: {
    title: "交换机转发：学习源 MAC，查找目的 MAC",
    summary: "交换机不会学习目的 MAC；它从进入端口的帧中学习源 MAC 与端口的对应关系。",
    steps: [
      ["帧从端口 1 进入", "交换机看到源 MAC 为 AA:AA，于是写入 AA:AA → Gi0/1。"],
      ["查询目的 MAC", "交换机在 MAC 地址表中查找 BB:BB。"],
      ["未知单播泛洪", "如果没有 BB:BB，除入端口外向同 VLAN 的其他端口泛洪。"],
      ["后续精准转发", "B 回复后，交换机学到 BB:BB → Gi0/3；后续帧只发送到 Gi0/3。"],
    ],
  },
  route: {
    title: "路由选择：最长前缀匹配优先",
    summary: "路由器不是选择“看起来最近”的网络，而是选择与目的地址匹配且前缀最长的路由。",
    steps: [
      ["读取目的 IP", "数据包目的地址为 10.10.8.42。"],
      ["寻找所有匹配", "默认路由、10.0.0.0/8、10.10.0.0/16 和 10.10.8.0/24 都能匹配。"],
      ["选择最长前缀", "/24 固定的网络位最多、范围最具体，因此胜出。"],
      ["递归解析下一跳", "系统继续解析 172.16.0.2 从哪个接口可达，再写入转发表。"],
    ],
  },
};

function Device({ x, y, type, title, sub, active = false }) {
  const router = type === "router";
  return (
    <g className={`nv-device ${active ? "active" : ""}`} transform={`translate(${x} ${y})`}>
      {router ? <circle r="35" /> : <rect x="-48" y="-30" width="96" height="60" rx="15" />}
      <text className="device-title" textAnchor="middle" y="-2">{title}</text>
      <text className="device-sub" textAnchor="middle" y="15">{sub}</text>
    </g>
  );
}

function Packet({ x, y, label, orange = false }) {
  return (
    <g className={`nv-packet ${orange ? "orange" : ""}`} transform={`translate(${x} ${y})`}>
      <rect x="-42" y="-15" width="84" height="30" rx="15" />
      <text textAnchor="middle" y="4">{label}</text>
    </g>
  );
}

function AddressDiagram({ step }) {
  return (
    <svg viewBox="0 0 760 330" role="img" aria-label="同网段 ARP 寻址和数据转发示意图">
      <line className="nv-link" x1="150" y1="145" x2="330" y2="145" />
      <line className="nv-link" x1="430" y1="145" x2="610" y2="145" />
      <Device x="105" y="145" title="主机 A" sub="192.168.1.10" active={step === 0} />
      <Device x="380" y="145" title="二层交换机" sub="VLAN 10" active={step === 1} />
      <Device x="655" y="145" title="主机 B" sub="192.168.1.20" active={step >= 2} />
      {step === 0 ? <Packet x="105" y="245" label="/24 同网段" /> : null}
      {step === 1 ? <><Packet x="265" y="110" label="ARP 广播" orange /><path className="nv-flow orange" d="M150 120 H600" /></> : null}
      {step === 2 ? <><Packet x="500" y="110" label="BB:BB" /><path className="nv-flow reverse" d="M610 120 H160" /></> : null}
      {step === 3 ? <><Packet x="380" y="105" label="DATA" /><path className="nv-flow" d="M150 120 H610" /></> : null}
      <text className="nv-caption" x="380" y="300" textAnchor="middle">同一网段：目的 IP = B，目的 MAC = B</text>
    </svg>
  );
}

function ForwardDiagram({ step }) {
  return (
    <svg viewBox="0 0 860 350" role="img" aria-label="跨网段经过网关和路由器转发示意图">
      <line className="nv-link" x1="125" y1="145" x2="285" y2="145" />
      <line className="nv-link" x1="355" y1="145" x2="505" y2="145" />
      <line className="nv-link" x1="575" y1="145" x2="735" y2="145" />
      <Device x="80" y="145" title="主机 A" sub="192.168.1.10" active={step === 0} />
      <Device x="320" y="145" type="router" title="R1" sub=".1 网关" active={step === 1} />
      <Device x="540" y="145" type="router" title="R2" sub="下一跳" active={step === 2} />
      <Device x="780" y="145" title="服务器" sub="10.20.0.8" active={step === 3} />
      <path className="nv-flow" d={step < 2 ? "M125 110 H305" : step === 2 ? "M355 110 H525" : "M575 110 H735"} />
      <Packet x={step < 2 ? 215 : step === 2 ? 440 : 655} y="100" label={step === 0 ? "默认网关" : step === 1 ? "Dst MAC=R1" : step === 2 ? "TTL - 1" : "新二层头"} />
      <g className="header-strip">
        <rect x="180" y="255" width="500" height="48" rx="12" />
        <text x="245" y="284">源 IP 192.168.1.10</text>
        <text x="475" y="284">目的 IP 10.20.0.8</text>
        <text className="accent" x="625" y="284">始终不变</text>
      </g>
    </svg>
  );
}

function SwitchDiagram({ step }) {
  return (
    <svg viewBox="0 0 760 390" role="img" aria-label="交换机学习 MAC 地址和转发帧示意图">
      <Device x="380" y="190" title="交换机 SW1" sub="MAC Address Table" active />
      <Device x="105" y="80" title="主机 A" sub="AA:AA · Gi0/1" active={step === 0} />
      <Device x="655" y="80" title="主机 B" sub="BB:BB · Gi0/3" active={step === 3} />
      <Device x="655" y="300" title="主机 C" sub="CC:CC · Gi0/4" />
      <line className="nv-link" x1="150" y1="95" x2="330" y2="165" />
      <line className="nv-link" x1="430" y1="165" x2="610" y2="95" />
      <line className="nv-link" x1="430" y1="215" x2="610" y2="285" />
      {step === 0 ? <Packet x="235" y="105" label="Src AA:AA" /> : null}
      {step === 1 ? <Packet x="380" y="285" label="查 BB:BB" /> : null}
      {step === 2 ? <><path className="nv-flow orange" d="M430 145 L610 85 M430 215 L610 285" /><Packet x="520" y="245" label="泛洪" orange /></> : null}
      {step === 3 ? <><path className="nv-flow" d="M430 145 L610 85" /><Packet x="530" y="105" label="仅 Gi0/3" /></> : null}
      <text className="nv-caption" x="105" y="365">MAC 表：AA:AA → Gi0/1</text>
      <text className={`nv-caption ${step === 3 ? "accent" : ""}`} x="500" y="365">{step === 3 ? "BB:BB → Gi0/3" : "BB:BB → ?"}</text>
    </svg>
  );
}

function RouteDiagram({ step }) {
  const rows = [
    ["0.0.0.0/0", "192.0.2.1", "/0"],
    ["10.0.0.0/8", "172.16.0.1", "/8"],
    ["10.10.0.0/16", "172.16.0.2", "/16"],
    ["10.10.8.0/24", "172.16.0.3", "/24"],
  ];
  return (
    <svg viewBox="0 0 820 420" role="img" aria-label="最长前缀匹配路由表选择示意图">
      <g className="route-target">
        <rect x="55" y="40" width="710" height="58" rx="16" />
        <text x="82" y="75">数据包目的地址</text>
        <text className="target-ip" x="590" y="76">10.10.8.42</text>
      </g>
      {rows.map(([prefix, hop, length], index) => {
        const y = 135 + index * 65;
        const matching = step >= 1;
        const winner = step >= 2 && index === 3;
        return (
          <g className={`route-row ${matching ? "matching" : ""} ${winner ? "winner" : ""}`} key={prefix}>
            <rect x="55" y={y} width="710" height="50" rx="12" />
            <text x="82" y={y + 31}>{prefix}</text>
            <text x="360" y={y + 31}>via {hop}</text>
            <text x="690" y={y + 31}>{length}</text>
          </g>
        );
      })}
      {step === 3 ? <text className="route-result" x="410" y="405" textAnchor="middle">胜出 → 通过 172.16.0.3 转发</text> : null}
    </svg>
  );
}

function JourneyDiagram({ step }) {
  const activeLink = step <= 4 ? 0 : step === 5 ? 1 : step === 6 ? 2 : 3;
  return (
    <svg viewBox="0 0 1080 470" role="img" aria-label="服务器 A 经过交换机、路由器和目标交换机到服务器 B 的完整数据包旅程">
      <g className="network-zones">
        <rect x="25" y="55" width="300" height="280" rx="24" />
        <rect x="345" y="55" width="390" height="280" rx="24" />
        <rect x="755" y="55" width="300" height="280" rx="24" />
        <text x="45" y="86">VLAN 10 · 192.168.10.0/24</text>
        <text x="365" y="86">三层网络</text>
        <text x="775" y="86">VLAN 20 · 10.20.30.0/24</text>
      </g>
      <line className={`nv-link ${activeLink === 0 ? "active" : ""}`} x1="145" y1="205" x2="255" y2="205" />
      <line className={`nv-link ${activeLink === 1 ? "active" : ""}`} x1="325" y1="205" x2="480" y2="205" />
      <line className={`nv-link ${activeLink === 2 ? "active" : ""}`} x1="550" y1="205" x2="755" y2="205" />
      <line className={`nv-link ${activeLink === 3 ? "active" : ""}`} x1="825" y1="205" x2="935" y2="205" />
      <Device x="95" y="205" title="服务器 A" sub="192.168.10.10" active={step <= 3} />
      <Device x="280" y="205" title="交换机 SW1" sub="二层 · MAC 表" active={step === 4} />
      <Device x="515" y="205" type="router" title="R1" sub="默认网关 .1" active={step >= 3 && step <= 5} />
      <Device x="790" y="205" type="router" title="R2" sub="末跳路由器" active={step === 5 || step === 6} />
      <Device x="985" y="205" title="服务器 B" sub="10.20.30.40:443" active={step >= 6} />
      {step === 0 ? <Packet x="95" y="305" label="TCP 51514→443" /> : null}
      {step === 1 ? <Packet x="95" y="305" label="/24 ≠ /24" /> : null}
      {step === 2 ? <Packet x="190" y="155" label="via 192.168.10.1" /> : null}
      {step === 3 ? <><Packet x="185" y="155" label="ARP: R1?" orange /><path className="nv-flow orange" d="M145 170 H470" /></> : null}
      {step === 4 ? <><Packet x="205" y="155" label="Dst MAC R1-AA" /><path className="nv-flow" d="M145 170 H480" /></> : null}
      {step === 5 ? <><Packet x="650" y="155" label="TTL-1 · 新 MAC" /><path className="nv-flow" d="M550 170 H755" /></> : null}
      {step === 6 ? <><Packet x="885" y="155" label="Dst MAC BB-BB" /><path className="nv-flow" d="M825 170 H935" /></> : null}
      {step === 7 ? <><Packet x="650" y="155" label="HTTPS Response" /><path className="nv-flow return" d="M935 170 H145" /></> : null}
      <g className="journey-constant">
        <rect x="220" y="375" width="640" height="58" rx="16" />
        <text x="250" y="399">端到端保持</text>
        <text x="250" y="419">正向 IP：192.168.10.10 → 10.20.30.40　TCP：51514 → 443</text>
        <text className="changes" x="710" y="409">每跳变化：MAC、TTL</text>
      </g>
    </svg>
  );
}

const diagrams = { journey: JourneyDiagram, address: AddressDiagram, forward: ForwardDiagram, switch: SwitchDiagram, route: RouteDiagram };
const tabLabels = { journey: "完整 A → B", address: "同网段寻址", forward: "跨网段转发", switch: "交换机学习", route: "路由选择" };
const hopRows = [
  ["A → SW1 → R1", "AA-AA", "R1-AA", "192.168.10.10", "10.20.30.40", "64"],
  ["R1 → R2", "R1-WAN", "R2-WAN", "192.168.10.10", "10.20.30.40", "63"],
  ["R2 → SW2 → B", "R2-BB", "BB-BB", "192.168.10.10", "10.20.30.40", "62"],
];

export default function NetworkVisualLab() {
  const [active, setActive] = useState("journey");
  const [step, setStep] = useState(0);
  const scenario = scenarios[active];
  const Diagram = diagrams[active];

  const chooseScenario = (key) => {
    setActive(key);
    setStep(0);
  };

  return (
    <section className="network-visual-lab" aria-labelledby="visual-lab-title">
      <div className="visual-intro">
        <div><span>交互图解</span><h2 id="visual-lab-title">把数据包的旅程看明白</h2></div>
        <p>蓝色是当前路径，橙色表示广播。选择场景，再按步骤观察每一层做了什么。</p>
      </div>
      <div className="visual-tabs" role="tablist" aria-label="网络转发场景">
        {Object.entries(scenarios).map(([key, item]) => (
          <button key={key} role="tab" aria-selected={active === key} onClick={() => chooseScenario(key)}>
            {tabLabels[key]}
          </button>
        ))}
      </div>
      <div className="visual-stage">
        <div className="visual-title"><h3>{scenario.title}</h3><p>{scenario.summary}</p></div>
        <div className="diagram-scroll"><Diagram step={step} /></div>
        <div className="stepper">
          {scenario.steps.map(([name, detail], index) => (
            <button key={name} className={step === index ? "active" : ""} onClick={() => setStep(index)}>
              <span>{index + 1}</span><strong>{name}</strong><small>{detail}</small>
            </button>
          ))}
        </div>
        {active === "journey" ? (
          <div className="hop-headers">
            <div className="hop-title"><h4>逐跳报文头对照</h4><p>观察 IP 保持、MAC 和 TTL 变化。这里假设没有 NAT；若经过 NAT，IP 或端口也可能被改写。</p></div>
            <div className="hop-table-wrap">
              <table>
                <thead><tr><th>链路</th><th>源 MAC</th><th>目的 MAC</th><th>源 IP</th><th>目的 IP</th><th>TTL</th></tr></thead>
                <tbody>{hopRows.map((row) => <tr key={row[0]}>{row.map((cell) => <td key={cell}>{cell}</td>)}</tr>)}</tbody>
              </table>
            </div>
            <div className="journey-commands">
              <div><strong>在 A 上确认</strong><code>ip -br addr{"\n"}ip route get 10.20.30.40{"\n"}ip neigh show 192.168.10.1</code></div>
              <div><strong>沿途观察</strong><code>tcpdump -eni eth0 host 10.20.30.40{"\n"}traceroute 10.20.30.40{"\n"}ss -tn dst 10.20.30.40:443</code></div>
              <div><strong>在 B 上确认</strong><code>ip route get 192.168.10.10{"\n"}ss -lntp | grep :443{"\n"}tcpdump -eni eth0 port 443</code></div>
            </div>
          </div>
        ) : null}
      </div>
      <div className="visual-takeaway"><strong>快速记忆</strong><p>交换机看 MAC，路由器看 IP；同网段找目标 MAC，跨网段找网关 MAC；每经过一个路由器，二层头会变化，端到端 IP 通常不变。</p></div>
    </section>
  );
}
