import React, { useState } from "react";

const layers = [
  {
    id: "L5", name: "应用层", color: "#af52de", pdu: "Data（数据）", identity: "域名、URL、应用协议字段",
    purpose: "直接为应用程序提供网络服务，定义业务双方如何组织、请求和解释数据。",
    protocols: "HTTP/HTTPS、DNS、SSH、SMTP、SNMP、NTP",
    devices: "应用服务器、反向代理、DNS、负载均衡器、WAF",
    send: "浏览器构造 HTTP 请求；DNS 把域名解析为 IP；应用决定访问哪个服务。",
    receive: "服务器进程解析请求、执行业务逻辑并生成响应。",
    failures: "域名解析失败、HTTP 4xx/5xx、证书错误、应用超时",
    commands: "dig example.com\ncurl -vk https://example.com\nopenssl s_client -connect example.com:443",
  },
  {
    id: "L4", name: "传输层", color: "#ff9f0a", pdu: "Segment / Datagram", identity: "端口号、连接四元组",
    purpose: "在主机上的进程之间传输数据。TCP 提供可靠、有序、面向连接的字节流；UDP 提供轻量无连接传输。",
    protocols: "TCP、UDP、QUIC（基于 UDP）",
    devices: "主机协议栈、四层负载均衡器、状态防火墙",
    send: "选择临时源端口和服务目的端口；TCP 建立连接、分段、编号、确认与重传。",
    receive: "根据目的端口找到 Socket 和监听进程，重组数据后交给应用。",
    failures: "端口未监听、SYN 超时、连接被拒绝、丢包重传、窗口受限",
    commands: "ss -lntp\nss -ant state syn-sent\nnc -vz 10.20.30.40 443\ntcpdump -ni any 'tcp port 443'",
  },
  {
    id: "L3", name: "网络层", color: "#0071e3", pdu: "Packet（数据包）", identity: "源 IP、目的 IP",
    purpose: "提供跨网络的逻辑寻址和逐跳路由。路由器依据目的 IP 与路由表决定下一跳。",
    protocols: "IPv4/IPv6、ICMP、OSPF、BGP、IPsec",
    devices: "路由器、三层交换机、防火墙",
    send: "添加源/目的 IP，查询路由表选择出口、下一跳和源地址。",
    receive: "路由器执行最长前缀匹配、TTL 减 1 后转发；目标主机确认目的 IP 属于自己。",
    failures: "无路由、错误网关、TTL 超时、ACL 丢弃、地址冲突、MTU/分片问题",
    commands: "ip -br addr\nip route\nip route get 10.20.30.40\nping -c 4 10.20.30.40\ntraceroute 10.20.30.40",
  },
  {
    id: "L2", name: "数据链路层", color: "#34c759", pdu: "Frame（帧）", identity: "源 MAC、目的 MAC、VLAN ID",
    purpose: "在同一链路或广播域中传输帧。交换机依据 MAC 地址表转发，ARP/ND 将下一跳 IP 解析为链路层地址。",
    protocols: "Ethernet、ARP、802.1Q VLAN、STP、LACP、Wi-Fi",
    devices: "二层交换机、网桥、网卡、无线 AP",
    send: "同网段查询目标 MAC；跨网段查询网关 MAC；添加以太网头和 FCS。",
    receive: "交换机学习源 MAC 并查找目的 MAC；网卡检查目的 MAC 与 FCS 后向上解封装。",
    failures: "ARP 失败、VLAN 错误、MAC 表异常、STP 阻塞、环路、FCS 错误",
    commands: "ip neigh\narp -n\nbridge fdb show\nip -d link show\ntcpdump -eni eth0 arp",
  },
  {
    id: "L1", name: "物理层", color: "#5e5ce6", pdu: "Bits（比特）", identity: "接口、通道、频率、光功率",
    purpose: "把 0 和 1 编码为电信号、光信号或无线电波，在介质上传输。",
    protocols: "1000BASE-T、10GBASE-SR、光纤标准、802.11 PHY",
    devices: "网线、光纤、收发器、Hub、中继器、网卡 PHY",
    send: "线路编码、调制并把比特转换为物理信号。",
    receive: "恢复时钟和比特流，检测链路、速率、双工及物理错误。",
    failures: "接口 Down、线缆/模块故障、速率或双工不匹配、光衰、误码",
    commands: "ip -br link\nethtool eth0\nethtool -S eth0\nip -s link show eth0",
  },
];

const mappingRows = [
  ["应用层", "用户要访问什么服务？", "HTTP 请求、DNS 名称", "curl / dig"],
  ["传输层", "交给哪个进程？是否可靠？", "TCP 端口、序列号", "ss / nc / tcpdump"],
  ["网络层", "目标主机在哪里？下一跳是谁？", "IP、路由、TTL", "ip route / ping / traceroute"],
  ["数据链路层", "当前链路交给哪块网卡？", "MAC、ARP、VLAN、帧", "ip neigh / bridge fdb"],
  ["物理层", "比特能否通过介质传输？", "信号、速率、双工、误码", "ethtool / ip -s link"],
];

export default function TCPIPModel() {
  const [selected, setSelected] = useState(0);
  const [direction, setDirection] = useState("encap");
  const layer = layers[selected];
  const ordered = direction === "encap" ? layers : [...layers].reverse();

  return (
    <section className="tcpip-model" aria-labelledby="tcpip-title">
      <div className="tcpip-intro">
        <div><span>基础模型</span><h2 id="tcpip-title">五层 TCP/IP 模型</h2></div>
        <p>发送端从上到下逐层封装，接收端从下到上逐层解封装；中间交换机主要处理 L2，路由器主要处理 L3。</p>
      </div>

      <div className="layer-workbench">
        <div className="layer-stack" role="tablist" aria-label="TCP IP 五层模型">
          {layers.map((item, index) => (
            <button key={item.id} role="tab" aria-selected={selected === index} style={{ "--layer-color": item.color }} onClick={() => setSelected(index)}>
              <span>{item.id}</span><strong>{item.name}</strong><small>{item.pdu}</small>
            </button>
          ))}
        </div>
        <article className="layer-detail" style={{ "--layer-color": layer.color }}>
          <div className="layer-heading"><span>{layer.id}</span><div><h3>{layer.name}</h3><p>{layer.purpose}</p></div></div>
          <dl>
            <div><dt>常见协议</dt><dd>{layer.protocols}</dd></div>
            <div><dt>典型设备</dt><dd>{layer.devices}</dd></div>
            <div><dt>地址或标识</dt><dd>{layer.identity}</dd></div>
            <div><dt>发送端动作</dt><dd>{layer.send}</dd></div>
            <div><dt>接收端动作</dt><dd>{layer.receive}</dd></div>
            <div><dt>常见故障</dt><dd>{layer.failures}</dd></div>
          </dl>
          <div className="layer-command"><strong>这一层怎么查</strong><code>{layer.commands}</code></div>
        </article>
      </div>

      <div className="encapsulation">
        <div className="encap-head">
          <div><h3>封装与解封装</h3><p>{direction === "encap" ? "服务器 A 发送：每向下一层，都添加该层需要的控制信息。" : "服务器 B 接收：每向上一层，都检查并移除对应头部。"}</p></div>
          <div className="direction-switch">
            <button className={direction === "encap" ? "active" : ""} onClick={() => setDirection("encap")}>A 发送 · 封装</button>
            <button className={direction === "decap" ? "active" : ""} onClick={() => setDirection("decap")}>B 接收 · 解封装</button>
          </div>
        </div>
        <div className={`encap-flow ${direction}`}>
          {ordered.map((item, index) => (
            <React.Fragment key={item.id}>
              <div style={{ "--layer-color": item.color }}><span>{item.id}</span><strong>{item.name}</strong><small>{item.pdu}</small></div>
              {index < ordered.length - 1 ? <i>→</i> : null}
            </React.Fragment>
          ))}
        </div>
        <div className="packet-anatomy" aria-label="封装后的以太网帧结构">
          <span className="pa-l2">Ethernet 头</span><span className="pa-l3">IP 头</span><span className="pa-l4">TCP/UDP 头</span><span className="pa-l5">应用数据</span><span className="pa-l2">FCS</span>
        </div>
      </div>

      <div className="model-table-wrap">
        <table>
          <thead><tr><th>层</th><th>它回答的问题</th><th>核心对象</th><th>常用工具</th></tr></thead>
          <tbody>{mappingRows.map((row) => <tr key={row[0]}>{row.map((cell) => <td key={cell}>{cell}</td>)}</tr>)}</tbody>
        </table>
      </div>

      <div className="layer-memory"><strong>按层排障口诀</strong><p>先看链路是否 UP，再看 MAC/ARP，再看 IP 和路由，再看端口与连接，最后看 DNS、证书和应用响应。由下到上排查，通常最快。</p></div>
    </section>
  );
}

