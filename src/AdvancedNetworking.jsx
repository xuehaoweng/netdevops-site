import React, { useState } from "react";

const protocols = {
  tcp: ["TCP", "可靠字节流", "SYN → SYN/ACK → ACK 建立连接；序列号、确认号、窗口和重传保证可靠。FIN/ACK 正常关闭，RST 立即终止。", "tcpdump -ni any 'tcp[tcpflags] & (tcp-syn|tcp-fin|tcp-rst) != 0'"],
  dns: ["DNS", "名字转换为地址", "客户端通常先查询递归解析器；解析器按根、TLD、权威服务器迭代查询。UDP/53 为主，大响应或区域传送可使用 TCP。", "dig +trace example.com"],
  dhcp: ["DHCP", "自动分配网络参数", "DORA：Discover、Offer、Request、ACK。客户端初始没有地址，因此使用广播；跨网段由 DHCP Relay 转发。", "tcpdump -ni any 'port 67 or port 68'"],
  nat: ["NAT", "改写地址或端口", "SNAT 改源地址，DNAT 改目的地址，PAT 通过端口复用公网地址。NAT 会修改报文并维护会话状态，但不是完整防火墙。", "conntrack -L; nft list ruleset"],
  ipv6: ["IPv6", "128 位网络层地址", "没有广播，使用组播；NDP 代替 ARP；SLAAC 可根据 RA 自动配置地址和默认路由。链路本地地址以 fe80::/10 开头。", "ip -6 addr; ip -6 neigh; ping -6 ::1"],
};

export default function AdvancedNetworking() {
  const [active, setActive] = useState("tcp");
  const item = protocols[active];
  return <section className="extension-course">
    <div className="extension-intro"><div><span>PROTOCOLS / TROUBLESHOOTING</span><h2>常用协议与抓包排障</h2></div><p>知道协议名称不够，还要能在报文中识别它、说明状态如何变化，并用抓包证明判断。</p></div>
    <div className="protocol-tabs">{Object.entries(protocols).map(([key, value]) => <button key={key} aria-selected={active === key} onClick={() => setActive(key)}>{value[0]}</button>)}</div>
    <div className="protocol-reader"><span>{item[1]}</span><h3>{item[0]}</h3><p>{item[2]}</p><code>{item[3]}</code></div>
    <div className="network-mechanisms">
      <article><span>L2 LOOP</span><h3>STP / RSTP</h3><p>交换网络存在冗余链路时，STP 选举 Root Bridge 并阻塞部分端口，防止广播风暴和 MAC 表震荡。RSTP 加快收敛。</p><strong>记忆：选根 → 算路径 → 定角色 → 阻环路</strong></article>
      <article><span>LINK BUNDLE</span><h3>LACP</h3><p>把多条物理链路组成一个逻辑聚合口，提高带宽和可靠性。单条流通常根据哈希固定走一条成员链路。</p><strong>检查：成员状态、速率、双工、两端模式</strong></article>
      <article><span>GATEWAY HA</span><h3>VRRP / HSRP</h3><p>多台网关共享虚拟 IP/MAC，主设备故障后备用设备接管。主机默认网关配置虚拟 IP。</p><strong>记忆：真实设备，共享虚拟网关</strong></article>
      <article><span>SECURITY</span><h3>ACL 与状态防火墙</h3><p>ACL 通常按五元组无状态匹配；状态防火墙跟踪连接状态。规则顺序、方向和隐式拒绝是常见故障点。</p><strong>五元组：源/目的 IP、源/目的端口、协议</strong></article>
    </div>
    <div className="packet-method"><strong>抓包五步法</strong><ol><li>确定接口与方向</li><li>用 host/port 缩小范围</li><li>找首次异常报文</li><li>对照请求与响应</li><li>关联设备表项和应用日志</li></ol><p>看到重传先不要直接判断“网络丢包”：也可能是服务未响应、队列阻塞、返回路径错误或抓包点遗漏了响应。</p></div>
  </section>;
}
