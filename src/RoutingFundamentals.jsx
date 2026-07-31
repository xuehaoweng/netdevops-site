import React, { useState } from "react";

const lookupCases = {
  "10.10.8.42": { winner: 3, reason: "10.10.8.0/24 前缀最长，比 /16、/8 和默认路由更具体。" },
  "10.20.30.40": { winner: 2, reason: "匹配 10.0.0.0/8；示例表中没有更具体的 10.20.30.0 路由。" },
  "8.8.8.8": { winner: 0, reason: "没有匹配的具体路由，因此使用 0.0.0.0/0 默认路由。" },
};

const routeRows = [
  ["S*", "0.0.0.0/0", "192.0.2.1", "Gi0/0", "静态默认"],
  ["C", "192.168.10.0/24", "直连", "Vlan10", "直连"],
  ["O", "10.0.0.0/8", "172.16.0.2", "Gi0/1", "OSPF"],
  ["B", "10.10.8.0/24", "203.0.113.9", "Gi0/2", "BGP"],
];

const tableRelations = [
  ["RIB · 路由表", "到某个 IP 前缀应该走哪条路", "目的前缀、下一跳、协议、度量、优先级", "控制平面"],
  ["FIB · 转发表", "收到数据包后从哪个接口高速转发", "已选中的最优前缀、下一跳、出口", "数据平面"],
  ["ARP/邻居表", "下一跳 IP 对应哪个 MAC", "同一链路上的 IP → MAC", "链路邻接"],
  ["MAC 地址表", "这个目的 MAC 位于交换机哪个端口", "MAC → VLAN + 端口", "二层交换"],
];

const routeSources = [
  ["直连路由", "接口配置 IP 且链路 UP 后自动产生，例如 192.168.10.0/24 is directly connected。接口 Down 时通常随之消失。", "C / Connected"],
  ["静态路由", "管理员手工指定目的前缀、下一跳或出口，行为可控但不会自动发现拓扑变化。默认路由 0.0.0.0/0 也是静态路由的常见形式。", "S / Static"],
  ["OSPF", "同一自治系统内部的链路状态 IGP。邻居交换 LSA，形成一致的 LSDB，再运行 SPF 算法计算最短路径。", "O / OSPF"],
  ["BGP", "自治系统之间及大型网络内部使用的路径向量协议。通过 AS_PATH、LOCAL_PREF、MED 等属性按策略选路。", "B / BGP"],
];

const forwardingSteps = [
  ["1", "读取目的 IP", "主机或路由器只根据 IP 数据报中的目的 IP 做三层转发决策。"],
  ["2", "最长前缀匹配", "在 FIB 中选择匹配位数最多的路由；/24 优先于 /16，/16 优先于 /0。"],
  ["3", "确定下一跳和出口", "直连路由直接交给目的主机；非直连路由交给下一跳路由器。"],
  ["4", "ARP/ND 解析下一跳", "只解析本链路下一跳的 MAC。跨网段时查网关 MAC，不查询远端 B 的 MAC。"],
  ["5", "重写二层头", "源 MAC 改为本机出口 MAC，目的 MAC 改为下一跳 MAC；IP 目的地址仍是最终 B。"],
  ["6", "更新并发送", "TTL 减 1、更新 IPv4 头部校验和，通过出口交给交换机；下一台路由器重复该过程。"],
];

export default function RoutingFundamentals() {
  const [target, setTarget] = useState("10.10.8.42");
  const [source, setSource] = useState(2);
  const lookup = lookupCases[target];

  return (
    <section className="routing-fundamentals" aria-labelledby="routing-title">
      <div className="routing-intro">
        <div><span>网络层核心</span><h2 id="routing-title">IP 路由与逐跳转发</h2></div>
        <p>寻径决定“应该走哪条路”，转发执行“把这个数据包送到下一跳”。主机、路由器和三层交换机都能进行 IP 路由查找。</p>
      </div>

      <div className="routing-answer">
        <strong>谁完成 IP 转发？在哪一层？</strong>
        <p>源主机先查询自己的路由表；沿途由路由器或三层交换机在<strong>网络层（L3）</strong>逐跳完成；最后一跳路由器把数据包交给目的主机。普通二层交换机不看目的 IP，只根据目的 MAC 转发当前以太网帧。</p>
      </div>

      <div className="forwarding-pipeline">
        <h3>路由器收到一个数据包后做什么</h3>
        <div>{forwardingSteps.map(([num, title, detail]) => <article key={num}><span>{num}</span><h4>{title}</h4><p>{detail}</p></article>)}</div>
      </div>

      <div className="lookup-lab">
        <div className="lookup-head">
          <div><h3>最长前缀匹配演示</h3><p>选择一个目的 IP，观察哪一条路由胜出。</p></div>
          <div>{Object.keys(lookupCases).map((ip) => <button className={target === ip ? "active" : ""} key={ip} onClick={() => setTarget(ip)}>{ip}</button>)}</div>
        </div>
        <div className="route-table-wrap">
          <table>
            <thead><tr><th>代码</th><th>目的前缀</th><th>下一跳</th><th>出口</th><th>来源</th></tr></thead>
            <tbody>{routeRows.map((row, index) => <tr className={lookup.winner === index ? "winner" : ""} key={row[1]}>{row.map((cell, cellIndex) => <td key={`${row[1]}-${cellIndex}`}>{cell}</td>)}</tr>)}</tbody>
          </table>
        </div>
        <div className="lookup-result"><span>选择结果</span><p>目的 IP <strong>{target}</strong> → {routeRows[lookup.winner][1]} → 下一跳 <strong>{routeRows[lookup.winner][2]}</strong>，出口 {routeRows[lookup.winner][3]}。{lookup.reason}</p></div>
      </div>

      <div className="tables-explained">
        <h3>路由、ARP、MAC 表如何协作</h3>
        <div className="table-relation-grid">{tableRelations.map(([name, question, fields, plane]) => <article key={name}><span>{plane}</span><h4>{name}</h4><strong>{question}</strong><p>{fields}</p></article>)}</div>
        <div className="table-chain"><span>目的 IP</span><i>→</i><span>FIB 找下一跳 IP/出口</span><i>→</i><span>ARP 找下一跳 MAC</span><i>→</i><span>交换机 MAC 表找端口</span></div>
      </div>

      <div className="route-learning">
        <div className="source-tabs" role="tablist" aria-label="路由学习方式">
          {routeSources.map(([name], index) => <button role="tab" aria-selected={source === index} key={name} onClick={() => setSource(index)}>{name}</button>)}
        </div>
        <article><span>{routeSources[source][2]}</span><h3>路由是怎么进入路由表的？</h3><h4>{routeSources[source][0]}</h4><p>{routeSources[source][1]}</p></article>
        <div className="route-selection-note"><strong>多条路由怎么选？</strong><p>先比较最长前缀；到达同一前缀的不同协议通常比较管理距离/协议优先级；同一协议内部再比较 Metric。选出的最优路由进入 RIB，并被安装到 FIB 用于高速转发。不同厂商的默认优先级数值可能不同。</p></div>
      </div>

      <div className="ospf-bgp">
        <h3>OSPF 和 BGP 到底是什么</h3>
        <div>
          <article className="ospf-card"><span>IGP · AS 内部</span><h4>OSPF</h4><p>开放最短路径优先协议，属于链路状态路由协议。路由器发现邻居、泛洪 LSA、建立链路状态数据库 LSDB，再运行 Dijkstra SPF 算法计算最短路径。</p><dl><div><dt>常用度量</dt><dd>Cost，通常与带宽相关</dd></div><div><dt>扩展方式</dt><dd>Area 0 骨干区 + 其他区域</dd></div><div><dt>典型用途</dt><dd>企业或数据中心内部路由</dd></div></dl></article>
          <article className="bgp-card"><span>EGP · AS 之间/大型网络</span><h4>BGP</h4><p>边界网关协议，属于路径向量协议。它通过 TCP 179 建立邻居，以前缀和路径属性通告可达性，核心是策略控制，不单纯追求最短路径。</p><dl><div><dt>重要属性</dt><dd>LOCAL_PREF、AS_PATH、MED、NEXT_HOP</dd></div><div><dt>防环机制</dt><dd>AS_PATH 中出现自己的 AS 即拒绝</dd></div><div><dt>典型用途</dt><dd>运营商互联、互联网出口、EVPN 控制平面</dd></div></dl></article>
        </div>
      </div>

      <div className="device-layer-table">
        <h3>路由器和交换机工作在第几层</h3>
        <div className="device-comparison">
          <article><span>L2</span><h4>二层交换机</h4><p>主要依据 MAC 地址表转发帧，隔离冲突域，但同一 VLAN 仍是一个广播域。</p><strong>拥有：MAC 表、VLAN 表、STP 状态</strong></article>
          <article><span>L3</span><h4>路由器</h4><p>主要依据 IP 路由表/FIB 转发数据包，连接不同广播域，并可执行 ACL、NAT、QoS 等。</p><strong>拥有：路由表、FIB、ARP/邻居表</strong></article>
          <article><span>L2 + L3</span><h4>三层交换机</h4><p>同时具备二层交换和硬件三层路由能力。通过 SVI 或路由端口实现 VLAN 间路由。</p><strong>拥有：MAC 表 + 路由表/FIB + ARP 表</strong></article>
        </div>
        <div className="layer-caveat"><strong>不要只凭设备名字判断</strong><p>现代路由器也会处理二层封装，三层交换机也能运行 OSPF/BGP。所谓“工作在第几层”指它进行核心转发决策时主要查看哪一层的头部。</p></div>
      </div>

      <div className="routing-commands">
        <div><strong>Linux 主机</strong><code>ip route{"\n"}ip route get 10.10.8.42{"\n"}ip neigh{"\n"}traceroute 10.10.8.42</code></div>
        <div><strong>Cisco 风格设备</strong><code>show ip route{"\n"}show ip route 10.10.8.42{"\n"}show ip arp{"\n"}show mac address-table</code></div>
        <div><strong>动态路由</strong><code>show ip ospf neighbor{"\n"}show ip ospf database{"\n"}show bgp summary{"\n"}show bgp ipv4 unicast</code></div>
      </div>
    </section>
  );
}
