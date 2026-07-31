import React from "react";

export default function MonitoringLab() {
  return <section className="extension-course">
    <div className="extension-intro"><div><span>PROJECT / NETWORK OBSERVABILITY</span><h2>端到端网络监控实验室</h2></div><p>把 SNMP、主动探测、VictoriaMetrics、Grafana 和告警串成可验证的生产链路。</p></div>
    <div className="lab-architecture"><b>Router / Switch</b><i>SNMP</i><b>snmp_exporter</b><i>scrape</i><b>vmagent</b><i>remote_write</i><b>VictoriaMetrics</b><i>query</i><b>Grafana</b><span>vmalert → Alertmanager → IM/邮件</span></div>
    <div className="monitor-source-grid">
      <article><span>SNMP EXPORTER</span><h3>设备内部状态</h3><p>接口状态、流量、错误、丢弃、CPU、内存、温度、电源、风扇和协议邻居。</p></article>
      <article><span>BLACKBOX EXPORTER</span><h3>外部主动探测</h3><p>ICMP、TCP、HTTP、DNS 探测可达性和延迟，回答“从探针看业务是否能访问”。</p></article>
      <article><span>SYSLOG / ELK</span><h3>离散事件上下文</h3><p>接口 flap、邻居变化、认证失败和配置提交，按设备与时间关联指标异常。</p></article>
      <article><span>STREAMING TELEMETRY</span><h3>高频模型驱动数据</h3><p>通过 gNMI 等订阅 YANG 路径，适合比 SNMP 更高频、结构更明确的遥测。</p></article>
    </div>
    <div className="alert-rules"><h3>必须具备的网络告警</h3><div>
      <article><strong>设备不可达</strong><code>up{"{"}job="network-snmp"{"}"} == 0</code><p>区分设备故障、Exporter 故障与采集超时。</p></article>
      <article><strong>接口异常 Down</strong><code>ifAdminStatus == 1 and ifOperStatus != 1</code><p>排除明确关闭和不需要监控的接口。</p></article>
      <article><strong>高利用率</strong><code>rate(ifHCOutOctets[5m])*8 / ifSpeed &gt; .8</code><p>持续一段时间再告警，避免瞬时尖峰。</p></article>
      <article><strong>错误增长</strong><code>increase(ifInErrors[5m]) &gt; 0</code><p>结合包速率、CRC、丢弃和对端接口判断。</p></article>
      <article><strong>BGP/OSPF 邻居</strong><code>neighbor_state != expected</code><p>告警标签必须包含设备、邻居、VRF 和站点。</p></article>
      <article><strong>容量预测</strong><code>predict_linear(metric[6h],86400)</code><p>用于磁盘、时序库存储和可持续增长资源。</p></article>
    </div></div>
    <div className="sre-practice">
      <h3>实验验收清单</h3>
      <ol><li>两个网络设备 Target 的 `up` 为 1</li><li>Grafana 可按 site/device/interface 筛选</li><li>接口速率使用 Counter64 正确换算 bit/s</li><li>关闭实验接口能触发 vmalert</li><li>Alertmanager 完成分组和通知</li><li>告警包含 Dashboard 与 Runbook 链接</li><li>恢复接口后告警自动 resolved</li><li>能从指标时间跳转到同设备 ELK 日志</li></ol>
    </div>
    <div className="runbook-template"><strong>Runbook 最小模板</strong><p>告警含义 → 用户影响 → 立即检查 → 常见原因 → 止损动作 → 升级对象 → 恢复验证 → 证据保存。每条告警都必须让值班人员知道第一步做什么。</p></div>
  </section>;
}
