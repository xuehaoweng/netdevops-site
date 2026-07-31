import React, { useState } from "react";

const architectures = {
  campus: {
    name: "传统园区三层",
    subtitle: "接入 → 汇聚 → 核心",
    takeaway: "适合办公园区：层次清楚、策略集中，但横向流量可能绕行汇聚或核心。",
    nodes: [
      ["终端", "Access", "接入 VLAN 与 PoE"],
      ["接入交换机", "L2", "MAC 转发、上联冗余"],
      ["汇聚交换机", "L3", "SVI 网关、ACL、路由汇总"],
      ["核心路由器", "L3", "高速骨干与 WAN 出口"],
    ],
  },
  leaf: {
    name: "Spine–Leaf",
    subtitle: "任意 Leaf 之间固定两跳",
    takeaway: "适合数据中心东西向流量：增加 Spine 扩容带宽，增加 Leaf 扩容服务器端口。",
    nodes: [
      ["服务器 A", "HOST", "连接 Leaf 1"],
      ["Leaf 1", "VTEP / ToR", "向所有 Spine 建立三层链路"],
      ["Spine", "IP Fabric", "只负责高速三层转发"],
      ["Leaf 2", "VTEP / ToR", "任意 Leaf 等成本可达"],
      ["服务器 B", "HOST", "连接 Leaf 2"],
    ],
  },
  mlag: {
    name: "MLAG 双归属",
    subtitle: "两台设备对下表现为一个逻辑设备",
    takeaway: "服务器两条链路可以同时转发；单台 Leaf 或单条链路故障时业务仍可继续。",
    nodes: [
      ["服务器", "LACP Bond", "两块网卡组成一个聚合口"],
      ["Leaf 1", "MLAG Peer", "拥有本地成员端口"],
      ["Peer Link", "同步状态", "同步 MAC、ARP 与控制信息"],
      ["Leaf 2", "MLAG Peer", "拥有另一成员端口"],
      ["上层网络", "L3 ECMP", "继续向 Spine 转发"],
    ],
  },
  overlay: {
    name: "Underlay + Overlay",
    subtitle: "IP 可达性之上建立逻辑虚拟网络",
    takeaway: "Underlay 负责 VTEP IP 可达；VXLAN Overlay 把租户二层或三层网络封装后跨 Fabric 传送。",
    nodes: [
      ["VM / 容器 A", "VLAN / VNI", "发送原始以太网帧"],
      ["VTEP 1", "封装", "添加 VXLAN、UDP、外层 IP 头"],
      ["IP Underlay", "路由转发", "Spine 只看外层目的 VTEP IP"],
      ["VTEP 2", "解封装", "恢复原始以太网帧"],
      ["VM / 容器 B", "同逻辑网络", "收到内部数据帧"],
    ],
  },
};

const domainCases = {
  hub: {
    name: "集线器 Hub",
    collision: "1 个",
    broadcast: "1 个",
    detail: "Hub 在物理层复制比特，所有主机共享介质和带宽。半双工环境中两台主机同时发送会产生冲突，因此需要 CSMA/CD。",
    devices: ["PC A", "Hub", "PC B", "PC C"],
  },
  switch: {
    name: "单 VLAN 二层交换机",
    collision: "4 个",
    broadcast: "1 个",
    detail: "交换机每个端口都是独立冲突域，全双工下基本没有冲突；但广播和 ARP 请求仍会在整个 VLAN 内泛洪。",
    devices: ["PC A", "SW · VLAN 10", "PC B", "PC C"],
  },
  vlan: {
    name: "一台交换机划分两个 VLAN",
    collision: "4 个",
    broadcast: "2 个",
    detail: "VLAN 10 和 VLAN 20 是两个广播域。VLAN 10 的 ARP 广播不会进入 VLAN 20；跨 VLAN 通信必须经过三层网关。",
    devices: ["PC A · V10", "SW · V10/V20", "PC B · V10", "PC C · V20"],
  },
  router: {
    name: "路由器连接两个网络",
    collision: "每条链路独立",
    broadcast: "2 个",
    detail: "路由器接口是广播域边界，默认不会转发二层广播。它解封装帧、查询路由表，再在出接口重新封装新的二层帧。",
    devices: ["LAN A", "Router", "LAN B", "WAN / 其他网段"],
  },
};

export default function NetworkArchitecture() {
  const [active, setActive] = useState("leaf");
  const [domainCase, setDomainCase] = useState("switch");
  const current = architectures[active];
  const domain = domainCases[domainCase];
  return (
    <section className="network-architecture">
      <div className="arch-intro">
        <div><span>NETWORK ARCHITECTURE</span><h2>从局域网到现代数据中心</h2></div>
        <p>先分清网络的范围与承载技术，再理解架构。LAN/WAN 描述覆盖范围，以太网描述链路层通信方式；Spine–Leaf、MLAG 和 Overlay 则解决规模、冗余与虚拟网络问题。</p>
      </div>

      <div className="network-types">
        <article><span>LAN</span><h3>局域网</h3><p>家庭、办公室或一个园区内的网络，通常由组织自行管理，时延低、带宽高。以太网和 Wi‑Fi 都可构成 LAN。</p><strong>典型设备：交换机、无线 AP、网关</strong></article>
        <article><span>ETHERNET</span><h3>以太网</h3><p>IEEE 802.3 定义的链路层技术，规定帧、MAC 寻址和介质访问。它不是“网络范围”，可用于局域网，也可承载运营商专线。</p><strong>核心对象：Frame、MAC、FCS、MTU</strong></article>
        <article><span>WAN</span><h3>广域网</h3><p>连接不同城市、园区或数据中心的网络。链路通常由运营商提供，也可通过公网 VPN 构建。</p><strong>常见方案：专线、MPLS、IPSec、SD‑WAN</strong></article>
        <article><span>INTERNET</span><h3>互联网</h3><p>大量自治系统通过 BGP 互联形成的全球网络。互联网是一种 WAN，但企业 WAN 不一定对公网开放。</p><strong>边界：ISP、AS、BGP、NAT、防火墙</strong></article>
      </div>

      <div className="ethernet-basics">
        <div><h3>以太网帧里有什么？</h3><p>交换机主要查看目的 MAC；接收网卡使用 FCS 检查传输错误。常见以太网 MTU 为 1500 字节，不包含二层头部。</p></div>
        <div className="frame-strip">
          <span>前导码<small>8 B</small></span><span>目的 MAC<small>6 B</small></span><span>源 MAC<small>6 B</small></span><span className="optional">802.1Q<small>4 B 可选</small></span><span>类型<small>2 B</small></span><span className="payload">数据载荷<small>46–1500 B</small></span><span>FCS<small>4 B</small></span>
        </div>
        <div className="domain-compare"><p><strong>冲突域：</strong>现代全双工交换网络中，每个交换机端口都是独立冲突域，通常不再发生 CSMA/CD 冲突。</p><p><strong>广播域：</strong>一个 VLAN 就是一个二层广播域；路由器或三层网关阻止二层广播跨网段传播。</p></div>
      </div>

      <div className="domain-lab">
        <div className="domain-title"><div><span>COLLISION / BROADCAST DOMAIN</span><h3>冲突域与广播域怎么数？</h3></div><p>先找共享介质，再找二层广播能够传播到哪里。交换机端口切分冲突域，VLAN 和路由器接口切分广播域。</p></div>
        <div className="domain-tabs" role="tablist" aria-label="选择网络设备场景">
          {Object.entries(domainCases).map(([key, item]) => <button key={key} aria-selected={domainCase === key} onClick={() => setDomainCase(key)}>{item.name}</button>)}
        </div>
        <div className="domain-demo">
          <div className="domain-topology">
            {domain.devices.map((device, index) => <React.Fragment key={device}>
              <span className={index === 1 ? "domain-device central" : "domain-device"}>{device}</span>
              {index < domain.devices.length - 1 ? <i>—</i> : null}
            </React.Fragment>)}
          </div>
          <div className="domain-metrics">
            <div><span>冲突域</span><strong>{domain.collision}</strong><small>发生帧冲突的共享范围</small></div>
            <div><span>广播域</span><strong>{domain.broadcast}</strong><small>二层广播能够到达的范围</small></div>
          </div>
          <p>{domain.detail}</p>
        </div>
        <div className="domain-rules">
          <article><b>Hub</b><strong>不切分任何域</strong><p>所有端口共享一个冲突域，也共享一个广播域。</p></article>
          <article><b>二层交换机</b><strong>每端口一个冲突域</strong><p>默认不切分广播域；同一 VLAN 仍属于一个广播域。</p></article>
          <article><b>VLAN</b><strong>每个 VLAN 一个广播域</strong><p>同一物理交换机可以创建多个逻辑广播域。</p></article>
          <article><b>路由器 / 三层接口</b><strong>终止二层广播</strong><p>连接的每个三层网段分别属于不同广播域。</p></article>
        </div>
        <div className="broadcast-behavior">
          <strong>哪些流量会被泛洪？</strong>
          <p><b>广播帧</b>（FF:FF:FF:FF:FF:FF）、<b>未知单播</b>和部分组播会在所属 VLAN 内从除入端口外的端口发出。ARP Request 是典型广播；ARP Reply 通常是单播。广播域过大会增加所有终端的处理负担，因此需要合理划分 VLAN。</p>
        </div>
      </div>

      <div className="arch-workbench">
        <div className="arch-tabs" role="tablist" aria-label="选择网络架构">
          {Object.entries(architectures).map(([key, item]) => <button key={key} aria-selected={active === key} onClick={() => setActive(key)}><strong>{item.name}</strong><small>{item.subtitle}</small></button>)}
        </div>
        <div className={`arch-diagram ${active}`}>
          <div className="arch-heading"><span>INTERACTIVE PATH</span><h3>{current.name}</h3></div>
          <div className="arch-path">
            {current.nodes.map(([name, type, desc], index) => <React.Fragment key={`${name}-${index}`}>
              <article><b>{type}</b><h4>{name}</h4><p>{desc}</p></article>
              {index < current.nodes.length - 1 ? <i><em>→</em><small>{active === "overlay" && index === 2 ? "VXLAN 隧道" : active === "leaf" ? "ECMP" : "链路"}</small></i> : null}
            </React.Fragment>)}
          </div>
          <p className="arch-takeaway">{current.takeaway}</p>
        </div>
      </div>

      <div className="spine-leaf-detail">
        <div><span>SPINE–LEAF</span><h3>为什么数据中心不只用传统三层树？</h3><p>服务器之间的“东西向”流量快速增长。Spine–Leaf 中每台 Leaf 都连接每台 Spine，Leaf 之间经过一个 Spine，路径长度一致，并通过 ECMP 同时使用多条等价路径。</p></div>
        <dl>
          <div><dt>Leaf</dt><dd>机架顶部交换机（ToR），连接服务器，也可作为 VXLAN 的 VTEP。</dd></div>
          <div><dt>Spine</dt><dd>只连接 Leaf，形成高速 IP Fabric，通常不直接连接服务器。</dd></div>
          <div><dt>扩容</dt><dd>加 Leaf 获得更多接入口；加 Spine 获得更多 Fabric 带宽。</dd></div>
          <div><dt>故障</dt><dd>一台 Spine 故障只减少部分带宽，ECMP 把流量切换到剩余路径。</dd></div>
        </dl>
      </div>

      <div className="mlag-overlay-grid">
        <article><span>MLAG</span><h3>解决双归属的二层可靠性</h3><p>两台独立交换机协同工作，让下游服务器看到一个 LACP 逻辑聚合设备。两条链路都可转发，避免 STP 阻塞一条链路。</p><ul><li>Peer Link 同步 MAC 和状态</li><li>Keepalive 检测对端存活</li><li>必须防止双主与孤儿端口问题</li><li>厂商名称可能是 vPC、MC‑LAG、IRF 等</li></ul></article>
        <article><span>OVERLAY</span><h3>在物理网络之上建立逻辑网络</h3><p>Overlay 是通过封装构造的虚拟拓扑；Underlay 是真实 IP 网络。VXLAN 把内部以太网帧封装进 UDP，使用 24 位 VNI，支持约 1600 万个逻辑网段。</p><ul><li>VTEP：VXLAN 隧道端点</li><li>VNI：类似扩展版 VLAN ID</li><li>EVPN：用 BGP 分发 MAC/IP 可达信息</li><li>外层 IP 负责穿越 Underlay</li></ul></article>
      </div>

      <div className="encap-stack">
        <strong>VXLAN 封装后，网络设备分别看什么？</strong>
        <div><span>外层 Ethernet</span><span>外层 IP</span><span>UDP 4789</span><span className="vxlan">VXLAN / VNI</span><span>内层 Ethernet</span><span>内层 IP + 业务数据</span></div>
        <p>Spine 通常只根据<strong>外层目的 IP</strong>转发到远端 VTEP，不需要知道租户的 MAC、VLAN 或内部 IP。VTEP 解封装后才处理内层帧。</p>
      </div>

      <div className="architecture-memory">
        <strong>一句话记忆</strong>
        <p><b>LAN/WAN</b> 讲范围，<b>Ethernet</b> 讲二层通信，<b>Spine–Leaf</b> 讲数据中心物理拓扑与 ECMP，<b>MLAG</b> 讲跨两台交换机的链路聚合冗余，<b>Overlay</b> 讲在可达的 Underlay 上建立隔离的逻辑网络。</p>
      </div>
    </section>
  );
}
