import React, { useMemo, useState } from "react";

function parseIPv4(value) {
  const parts = value.trim().split(".");
  if (parts.length !== 4) return null;
  const octets = parts.map((part) => Number(part));
  if (octets.some((part, index) => !Number.isInteger(part) || part < 0 || part > 255 || String(part) !== parts[index].trim())) return null;
  return octets.reduce((result, part) => ((result << 8) | part) >>> 0, 0);
}

function toIPv4(value) {
  return [24, 16, 8, 0].map((shift) => (value >>> shift) & 255).join(".");
}

function toBinary(value) {
  return [24, 16, 8, 0].map((shift) => ((value >>> shift) & 255).toString(2).padStart(8, "0"));
}

function calculate(ipText, prefixText) {
  const ip = parseIPv4(ipText);
  const prefix = Number(prefixText);
  if (ip === null) return { error: "请输入四段 0–255 的 IPv4 地址，例如 192.168.10.25。" };
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return { error: "CIDR 前缀必须是 0–32 的整数。" };
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (ip & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const total = 2 ** (32 - prefix);
  const usable = prefix <= 30 ? total - 2 : prefix === 31 ? 2 : 1;
  const first = prefix <= 30 ? network + 1 : network;
  const last = prefix <= 30 ? broadcast - 1 : broadcast;
  return { ip, prefix, mask, network, broadcast, total, usable, first: first >>> 0, last: last >>> 0 };
}

const specialRanges = [
  ["10.0.0.0/8", "私有地址"],
  ["172.16.0.0/12", "私有地址"],
  ["192.168.0.0/16", "私有地址"],
  ["127.0.0.0/8", "本机回环"],
  ["169.254.0.0/16", "链路本地"],
  ["224.0.0.0/4", "组播地址"],
];

export default function IPAddressLab() {
  const [ipA, setIpA] = useState("192.168.10.25");
  const [prefix, setPrefix] = useState("24");
  const [ipB, setIpB] = useState("192.168.10.200");
  const result = useMemo(() => calculate(ipA, prefix), [ipA, prefix]);
  const compare = useMemo(() => calculate(ipB, prefix), [ipB, prefix]);
  const sameNetwork = !result.error && !compare.error && result.network === compare.network;
  const binary = result.error ? [] : toBinary(result.ip);
  let bitIndex = 0;

  return (
    <section className="ip-address-lab" aria-labelledby="ip-lab-title">
      <div className="ip-intro">
        <div><span>地址与子网</span><h2 id="ip-lab-title">IPv4 地址怎么读、怎么算</h2></div>
        <p>IPv4 是 32 个二进制位，通常写成四段十进制。CIDR 前缀说明左侧多少位属于网络，剩余位属于主机。</p>
      </div>

      <div className="ip-structure">
        <div className="ip-example">
          <strong>点分十进制</strong><p>192 . 168 . 10 . 25</p><small>4 个八位组，每段范围 0–255</small>
        </div>
        <div className="ip-example">
          <strong>CIDR 表示</strong><p>192.168.10.25 <b>/24</b></p><small>前 24 位是网络位，后 8 位是主机位</small>
        </div>
        <div className="ip-example">
          <strong>子网掩码</strong><p>255.255.255.0</p><small>连续的 1 表示网络位，连续的 0 表示主机位</small>
        </div>
      </div>

      <div className="subnet-calculator">
        <div className="calculator-inputs">
          <label>服务器 A 的 IPv4<input value={ipA} onChange={(event) => setIpA(event.target.value)} inputMode="decimal" /></label>
          <label>CIDR 前缀<div className="prefix-input"><span>/</span><input value={prefix} onChange={(event) => setPrefix(event.target.value)} inputMode="numeric" /></div></label>
          <label>服务器 B 的 IPv4<input value={ipB} onChange={(event) => setIpB(event.target.value)} inputMode="decimal" /></label>
        </div>

        {result.error || compare.error ? <div className="ip-error">{result.error || compare.error}</div> : (
          <>
            <div className="binary-address">
              <div><strong>A 的二进制地址</strong><span><i className="network-key" />网络位<i className="host-key" />主机位</span></div>
              <code>{binary.map((octet, octetIndex) => (
                <React.Fragment key={`${octet}-${octetIndex}`}>
                  {octet.split("").map((bit) => {
                    const current = bitIndex++;
                    return <b className={current < result.prefix ? "network-bit" : "host-bit"} key={current}>{bit}</b>;
                  })}
                  {octetIndex < 3 ? <em>.</em> : null}
                </React.Fragment>
              ))}</code>
            </div>

            <div className="subnet-results">
              <div><span>子网掩码</span><strong>{toIPv4(result.mask)}</strong><small>/{result.prefix}</small></div>
              <div><span>网络地址</span><strong>{toIPv4(result.network)}</strong><small>主机位全部为 0</small></div>
              <div><span>广播地址</span><strong>{toIPv4(result.broadcast)}</strong><small>主机位全部为 1</small></div>
              <div><span>可用地址范围</span><strong>{toIPv4(result.first)} – {toIPv4(result.last)}</strong><small>{result.usable.toLocaleString()} 个可用地址</small></div>
            </div>

            <div className={`communication-result ${sameNetwork ? "direct" : "routed"}`}>
              <span>{sameNetwork ? "同一子网" : "不同子网"}</span>
              <div>
                <h3>{sameNetwork ? "A 与 B 可以尝试直接通信" : "A 必须通过网关才能到达 B"}</h3>
                <p>{sameNetwork
                  ? `两者与掩码 ${toIPv4(result.mask)} 做 AND 后，网络地址都是 ${toIPv4(result.network)}。A 会 ARP 查询 B 的 MAC，再通过交换机直接发送。`
                  : `A 的网络是 ${toIPv4(result.network)}/${result.prefix}，B 的网络是 ${toIPv4(compare.network)}/${compare.prefix}。A 不会查询 B 的 MAC，而会查询下一跳网关的 MAC。`}</p>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="calculation-method">
        <h3>手工计算四步法</h3>
        <ol>
          <li><span>1</span><div><strong>把前缀换成掩码</strong><p>/24 = 24 个 1 + 8 个 0 = 255.255.255.0。</p></div></li>
          <li><span>2</span><div><strong>计算网络地址</strong><p>IP 与掩码逐位 AND。1 AND 1 才是 1，其余为 0。</p></div></li>
          <li><span>3</span><div><strong>计算广播和可用范围</strong><p>主机位全 1 是广播；普通子网中网络地址和广播地址不能分配给主机。</p></div></li>
          <li><span>4</span><div><strong>比较两台主机</strong><p>分别计算网络地址；相同则直接 ARP，不同则查询路由并交给网关。</p></div></li>
        </ol>
      </div>

      <div className="ip-formulas">
        <div><strong>地址总数</strong><code>2^(32 − 前缀长度)</code></div>
        <div><strong>普通子网可用数</strong><code>2^(主机位数) − 2</code><small>减去网络地址和广播地址</small></div>
        <div><strong>/31 与 /32</strong><code>/31 = 2　/32 = 1</code><small>/31 常用于点到点链路；/32 表示单个主机路由</small></div>
      </div>

      <div className="special-ranges">
        <h3>常见特殊地址范围</h3>
        <div>{specialRanges.map(([range, meaning]) => <span key={range}><code>{range}</code><small>{meaning}</small></span>)}</div>
      </div>

      <div className="communication-caveat"><strong>重要：同网段不代表一定能通</strong><p>计算结果只决定“直接交付还是经过网关”。最终通信还要求接口 UP、处于相同 VLAN、ARP 正常、路由双向存在，并且 ACL、安全组、主机防火墙和应用端口允许访问。</p></div>
    </section>
  );
}

