import React, { useState } from "react";

const scenarios = {
  same: {
    title: "同 VLAN：交换机直接二层转发",
    badge: "不经过网关",
    steps: [
      ["A 主机", "192.168.10.11", "判断 B 与自己同网段，ARP 查询 B 的 MAC"],
      ["交换机 SW1", "MAC 地址表", "学习 A 的源 MAC，并按 B 的目的 MAC 查表转发"],
      ["B 主机", "192.168.10.22", "收到目的 MAC 为自己的以太网帧"],
    ],
    summary: "IP 包的源/目的 IP 不变；以太网帧直接使用 A、B 的 MAC。若交换机还不知道 B 在哪个端口，会只在 VLAN 10 内泛洪。",
  },
  routed: {
    title: "跨 VLAN：默认网关执行三层路由",
    badge: "经过三层网关",
    steps: [
      ["A / VLAN 10", "192.168.10.11", "发现 B 不同网段，ARP 查询网关 192.168.10.1 的 MAC"],
      ["三层交换机", "查路由表", "解封装旧帧，按目的 IP 192.168.20.22 查找 VLAN 20 路由"],
      ["网关 / VLAN 20", "重新封装", "ARP 查询 B 的 MAC，源 MAC 换成 VLAN 20 网关 MAC"],
      ["B / VLAN 20", "192.168.20.22", "收到 IP 目的仍为自己的新以太网帧"],
    ],
    summary: "每经过一个三层跳点，二层 MAC 头会重写；端到端的源/目的 IP 通常保持不变。VLAN 间是否允许通信由 ACL 或防火墙策略决定。",
  },
  trunk: {
    title: "跨交换机：Trunk 同时承载多个 VLAN",
    badge: "802.1Q 标签",
    steps: [
      ["A 接入端口", "Access VLAN 10", "主机发送普通无标签帧，交换机把它归入 VLAN 10"],
      ["SW1 Trunk", "Tag = VLAN 10", "出 Trunk 时加入 802.1Q 标签，标明帧属于 VLAN 10"],
      ["SW2 Trunk", "读取标签", "只在 SW2 的 VLAN 10 端口范围内继续转发"],
      ["B 接入端口", "Access VLAN 10", "出接入端口时移除标签，B 收到普通以太网帧"],
    ],
    summary: "Access 端口通常只属于一个 VLAN；Trunk 端口允许多个 VLAN。两端允许列表和 Native VLAN 必须一致，否则会丢包或产生安全风险。",
  },
};

export default function SwitchingVlan() {
  const [scenario, setScenario] = useState("same");
  const current = scenarios[scenario];
  return (
    <section className="switching-vlan">
      <div className="sv-intro">
        <div><span>SWITCHING / VLAN</span><h2>交换机、路由器与 VLAN</h2></div>
        <p>交换机解决“同一局域网内把帧交给谁”，路由器解决“不同 IP 网络之间下一跳往哪里走”。VLAN 则在一台物理交换机上创建多个彼此隔离的逻辑局域网。</p>
      </div>
      <div className="device-role-grid">
        <article><span>L2</span><h3>二层交换机</h3><strong>依据目的 MAC 转发帧</strong><p>从源 MAC 学习“MAC → 端口”映射；已知单播定向转发，未知单播、广播只在所属 VLAN 内泛洪。</p></article>
        <article><span>L3</span><h3>路由器</h3><strong>依据目的 IP 选择下一跳</strong><p>查询路由表并执行最长前缀匹配，递减 TTL，再为出接口重新封装二层帧。每个接口都是广播域边界。</p></article>
        <article><span>L2 + L3</span><h3>三层交换机</h3><strong>交换与路由合在一台设备</strong><p>同 VLAN 使用 MAC 表交换；跨 VLAN 使用 SVI 网关和路由表转发。园区网中常由它承担默认网关。</p></article>
      </div>
      <div className="why-vlan">
        <div><span>VLAN 10</span><strong>研发 · 192.168.10.0/24</strong></div><i>逻辑隔离</i>
        <div><span>VLAN 20</span><strong>生产 · 192.168.20.0/24</strong></div><i>策略控制</i>
        <div><span>VLAN 30</span><strong>访客 · 192.168.30.0/24</strong></div>
      </div>
      <p className="vlan-purpose"><strong>为什么划分 VLAN？</strong> 缩小广播域、减少无关广播、按业务进行逻辑隔离，并让跨区流量经过可审计的三层策略点。VLAN 本身不是完整安全边界，还需要 ACL、防火墙和正确的 Trunk 配置。</p>
      <div className="vlan-lab">
        <div className="vlan-tabs" role="tablist">
          {Object.entries({ same: "同 VLAN", routed: "跨 VLAN", trunk: "跨交换机" }).map(([key, label]) =>
            <button key={key} className={scenario === key ? "active" : ""} onClick={() => setScenario(key)}>{label}</button>
          )}
        </div>
        <div className="vlan-flow">
          <span>{current.badge}</span><h3>{current.title}</h3>
          <div className="vlan-flow-steps">
            {current.steps.map(([name, meta, detail], index) => <React.Fragment key={name}>
              <article><b>{index + 1}</b><h4>{name}</h4><code>{meta}</code><p>{detail}</p></article>
              {index < current.steps.length - 1 && <i>→</i>}
            </React.Fragment>)}
          </div>
          <p className="flow-summary">{current.summary}</p>
        </div>
      </div>
      <div className="port-compare">
        <article><span>ACCESS PORT</span><h3>连接终端</h3><p>通常只加入一个 VLAN。终端收发的帧一般不带标签，交换机根据端口配置确定 VLAN。</p></article>
        <article><span>TRUNK PORT</span><h3>连接交换机</h3><p>一条链路承载多个 VLAN。帧通过 802.1Q 标签标识归属，可用 VLAN ID 为 1–4094。</p></article>
        <article><span>SVI</span><h3>VLAN 的三层网关</h3><p>interface vlan 10 是逻辑三层接口；其 IP 通常是 VLAN 10 主机的默认网关。</p></article>
      </div>
      <div className="vlan-config">
        <div><h3>最小配置示例</h3><p>常见 Cisco 风格，重点是理解 VLAN、端口、Trunk 与 SVI 的关系。</p></div>
        <pre><code>{`vlan 10
 name DEV
vlan 20
 name PROD

interface GigabitEthernet0/1
 switchport mode access
 switchport access vlan 10

interface GigabitEthernet0/24
 switchport mode trunk
 switchport trunk allowed vlan 10,20

ip routing
interface Vlan10
 ip address 192.168.10.1 255.255.255.0
interface Vlan20
 ip address 192.168.20.1 255.255.255.0`}</code></pre>
      </div>
      <div className="vlan-checks"><strong>排障顺序</strong><ol><li>接口状态与错误计数</li><li>Access VLAN 与 Trunk allowed VLAN</li><li>MAC 表学习端口</li><li>主机 IP、掩码和默认网关</li><li>跨 VLAN 的 SVI、ARP、路由表与 ACL</li></ol><code>show interfaces status　 show vlan brief　 show interfaces trunk　 show mac address-table　 show ip route　 show ip arp</code></div>
    </section>
  );
}
