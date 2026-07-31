import React, { useState } from "react";

const stacks = {
  metrics: {
    label: "Prometheus 指标",
    flow: ["应用 / VM", "Exporter", "Prometheus", "PromQL", "Grafana / Alertmanager"],
    summary: "Prometheus 主动 Pull 指标，按时间序列保存。适合回答“发生了多少、持续多久、趋势如何”，不适合保存每次请求的完整上下文。",
  },
  logs: {
    label: "ELK 日志",
    flow: ["应用 / 系统日志", "Filebeat", "Logstash", "Elasticsearch", "Kibana"],
    summary: "日志记录离散事件和上下文。Beats 轻量采集，Logstash 解析与转换，Elasticsearch 建索引和检索，Kibana 用于搜索、可视化和分析。",
  },
  victoria: {
    label: "VictoriaMetrics",
    flow: ["snmp_exporter", "vmagent", "vmauth", "vminsert / vmstorage", "vmselect / vmalert"],
    summary: "写入、查询和告警是三条不同路径。vmauth 统一认证和路由；vminsert 接收写入，vmstorage 保存数据，vmselect 提供查询，vmalert 执行规则并把告警发送给 Alertmanager。",
  },
  snmp: {
    label: "SNMP 网络监控",
    flow: ["Router / Switch", "SNMP GET/WALK", "snmp_exporter", "/metrics", "vmagent remote_write"],
    summary: "snmp_exporter 不安装在网络设备上，而是集中向设备发起 SNMP 查询，再根据 snmp.yml 的 module 把 OID 转换为可读指标。",
  },
};

const hostSignals = [
  ["CPU", "usage、load、iowait、steal", "高 usage 不一定故障；持续高 load、排队或 steal 更能说明资源争用。", `rate(node_cpu_seconds_total{mode!="idle"}[5m])`],
  ["内存", "available、swap、page fault、OOM", "Linux 会使用空闲内存做缓存，优先看 MemAvailable 和是否发生 swap/OOM。", `node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes`],
  ["磁盘", "容量、inode、IOPS、吞吐、await", "空间充足不代表磁盘正常；高 IO 等待和队列会拖慢整个服务。", `rate(node_disk_io_time_seconds_total[5m])`],
  ["网络", "吞吐、丢包、错误、重传", "带宽未满也可能因丢包和 TCP 重传产生高延迟。", `rate(node_network_receive_errs_total[5m])`],
];

export default function SREObservability() {
  const [stack, setStack] = useState("metrics");
  const [memoryOpen, setMemoryOpen] = useState(false);
  const active = stacks[stack];
  return (
    <section className="sre-observability">
      <div className="obs-intro"><div><span>SRE / OBSERVABILITY</span><h2>从监控到可观测性</h2></div><p>监控检查已知异常，可观测性帮助从系统输出推断内部状态。SRE 通常联合 Metrics、Logs、Traces：指标发现问题，日志解释事件，链路追踪定位跨服务延迟。</p></div>

      <div className="golden-signals">
        <article><span>LATENCY</span><h3>延迟</h3><p>区分成功请求和失败请求，并观察 p50、p95、p99，而不是只看平均值。</p></article>
        <article><span>TRAFFIC</span><h3>流量</h3><p>请求率、连接数、带宽或任务量，是容量分析和异常基线的基础。</p></article>
        <article><span>ERRORS</span><h3>错误</h3><p>显式失败、错误响应、超时，以及返回成功但内容错误的隐式失败。</p></article>
        <article><span>SATURATION</span><h3>饱和度</h3><p>CPU 排队、内存压力、磁盘队列和连接池耗尽，表示资源接近极限。</p></article>
      </div>

      <div className="obs-stack-lab">
        <div className="obs-tabs">{Object.entries(stacks).map(([key, item]) => <button key={key} aria-selected={stack === key} onClick={() => setStack(key)}>{item.label}</button>)}</div>
        <div className="obs-flow"><span>{active.label}</span><div>{active.flow.map((node, i) => <React.Fragment key={node}><strong>{node}</strong>{i < active.flow.length - 1 ? <i>→</i> : null}</React.Fragment>)}</div><p>{active.summary}</p></div>
      </div>

      <div className="victoria-section">
        <div><span>VICTORIAMETRICS</span><h3>高效保存和查询 Prometheus 指标</h3><p>VictoriaMetrics 兼容 Prometheus 查询和 remote_write 协议。小规模可使用单节点版；数据量、保留期或可用性要求提高后，可拆分为集群组件。</p></div>
        <div className="victoria-grid">
          <article><strong>vmauth</strong><p>位于客户端与后端组件之间，执行认证、租户授权、URL 路由和负载分发；它不是指标存储。</p></article>
          <article><strong>vmagent</strong><p>抓取 targets、执行 relabel、缓存写入失败的数据，并通过 remote_write 写入后端。</p></article>
          <article><strong>vminsert</strong><p>集群写入入口，把收到的时间序列分发到 vmstorage。</p></article>
          <article><strong>vmstorage</strong><p>负责时间序列存储、压缩、保留策略和数据复制。</p></article>
          <article><strong>vmselect</strong><p>集群查询入口，向 Grafana 提供 MetricsQL/PromQL 查询。</p></article>
          <article><strong>vmalert</strong><p>周期性向 vmselect 查询规则；告警事件发送给 Alertmanager，recording rule 结果写回 VictoriaMetrics。</p></article>
        </div>
        <div className="vm-architecture-paths">
          <article><span>WRITE / 写入</span><div><b>snmp_exporter</b><i>→</i><b>vmagent</b><i>→</i><b>vmauth</b><i>→</i><b>vminsert</b><i>→</i><b>vmstorage</b></div><p>网络设备由 snmp_exporter 采集；vmagent 拉取转换后的指标，并通过 remote_write 写入集群。</p></article>
          <article><span>QUERY / 查询</span><div><b>Grafana</b><i>→</i><b>vmauth</b><i>→</i><b>vmselect</b><i>→</i><b>vmstorage</b></div><p>Grafana 使用 PromQL/MetricsQL 查询；vmselect 从一个或多个 vmstorage 聚合结果。</p></article>
          <article><span>ALERT / 告警</span><div><b>vmalert</b><i>→ 查询</i><b>vmselect</b><i>→ 告警</i><b>Alertmanager</b><i>→</i><b>邮件/IM/值班</b></div><p>Alertmanager 负责分组、抑制、静默、路由和通知；它不负责计算 PromQL 告警表达式。</p></article>
        </div>
        <div className="vm-name-note"><strong>组件名称</strong><p>正确名称是 <code>vminsert</code>，不是 vminster。它只处理写入；查询由 <code>vmselect</code> 负责，实际数据由 <code>vmstorage</code> 保存。</p></div>
        <div className="vm-memory">
          <div className="memory-head"><div><span>MEMORY KIT</span><h4>VictoriaMetrics 辅助记忆</h4></div><button onClick={() => setMemoryOpen((value) => !value)}>{memoryOpen ? "隐藏答案" : "开始遮盖自测"}</button></div>
          <div className="memory-formulas">
            <article><b>写入口诀</b><strong>Agent 采，Auth 守，Insert 写，Storage 存</strong><p>vmagent 采集 → vmauth 把门 → vminsert 写入 → vmstorage 保存。</p></article>
            <article><b>查询口诀</b><strong>Grafana 问，Auth 验，Select 查，Storage 取</strong><p>看到 select 就想到“选择和查询”，不要把查询发给 vminsert。</p></article>
            <article><b>告警口诀</b><strong>Alert 算规则，Manager 管通知</strong><p>vmalert 计算规则；Alertmanager 分组、抑制、静默、路由并发送通知。</p></article>
          </div>
          <div className={`memory-test ${memoryOpen ? "revealed" : ""}`}>
            <article><span>谁负责写入入口？</span><strong>vminsert</strong></article>
            <article><span>谁真正保存数据？</span><strong>vmstorage</strong></article>
            <article><span>Grafana 查询谁？</span><strong>vmselect（通常经过 vmauth）</strong></article>
            <article><span>谁计算告警表达式？</span><strong>vmalert</strong></article>
            <article><span>谁发送和管理通知？</span><strong>Alertmanager</strong></article>
            <article><span>谁统一认证和路由？</span><strong>vmauth</strong></article>
          </div>
          <div className="name-association">
            <span><b>auth</b> = authentication / 门卫</span>
            <span><b>insert</b> = 插入 / 写入口</span>
            <span><b>storage</b> = 仓库 / 存数据</span>
            <span><b>select</b> = 查询选择 / 读入口</span>
            <span><b>alert</b> = 算告警 / 规则引擎</span>
          </div>
        </div>
        <pre><code>{`# vmagent 抓取 snmp_exporter，并写入 VictoriaMetrics
scrape_configs:
  - job_name: network-snmp
    metrics_path: /snmp
    params:
      module: [if_mib]
      auth: [public_v2]
    static_configs:
      - targets: [10.0.0.1, 10.0.0.2]
    relabel_configs:
      - source_labels: [__address__]
        target_label: __param_target
      - source_labels: [__param_target]
        target_label: instance
      - target_label: __address__
        replacement: snmp-exporter:9116

remote_write:
  - url: http://vmauth:8427/insert/0/prometheus/api/v1/write

# vmalert：查询 vmselect，告警发送给 Alertmanager
vmalert \
  -datasource.url=http://vmauth:8427/select/0/prometheus \
  -remoteWrite.url=http://vmauth:8427/insert/0/prometheus \
  -notifier.url=http://alertmanager:9093 \
  -rule=/etc/vmalert/rules/*.yml`}</code></pre>
      </div>

      <div className="snmp-monitoring">
        <div><span>SNMP EXPORTER</span><h3>网络设备监控链路</h3><p>设备暴露的是数字 OID，不是 Prometheus `/metrics`。snmp_exporter 使用生成的 `snmp.yml` 执行 SNMP GET/WALK，并转换为带接口和设备标签的时间序列。</p></div>
        <div className="snmp-concepts">
          <article><strong>Counter64</strong><p>接口流量优先使用 ifHCInOctets/ifHCOutOctets，并用 rate() 计算速率；高速口避免使用容易回绕的 32 位计数器。</p></article>
          <article><strong>接口状态</strong><p>ifAdminStatus 表示配置状态，ifOperStatus 表示实际状态。管理 UP 但运行 DOWN 通常需要告警。</p></article>
          <article><strong>错误与丢弃</strong><p>观察 ifInErrors、ifOutErrors、ifInDiscards、ifOutDiscards，并结合接口流量判断影响。</p></article>
          <article><strong>标签治理</strong><p>保留 instance、hostname、ifName、ifAlias、site、role 等稳定标签，控制时间序列基数。</p></article>
        </div>
        <pre><code>{`# 接口入方向带宽（bit/s）
rate(ifHCInOctets[5m]) * 8

# 接口入方向利用率
rate(ifHCInOctets[5m]) * 8
/ on(instance, ifIndex) ifSpeed * 100

# 管理状态 UP，但运行状态不是 UP
ifAdminStatus == 1 and on(instance, ifIndex) ifOperStatus != 1

# 5 分钟接口错误增长
increase(ifInErrors[5m]) > 0`}</code></pre>
        <div className="snmp-caveat"><strong>生产建议</strong><p>优先使用 SNMPv3，限制管理 ACL；控制 walk 范围、抓取间隔、超时和重试。使用 Generator 根据厂商 MIB 生成 `snmp.yml`，不要手工维护大量 OID。</p></div>
      </div>

      <div className="prometheus-section">
        <div><span>PROMETHEUS</span><h3>指标、标签与 PromQL</h3><p>每条时间序列由指标名和标签集合唯一标识。Counter 只增不减，Gauge 可增可减，Histogram 用桶统计分布并计算分位数，Summary 在客户端计算分位数。</p></div>
        <div className="prom-concepts">
          <article><strong>采集模型</strong><p>Prometheus 按 scrape_interval 请求 `/metrics`。短生命周期任务可使用 Pushgateway，但不能把所有服务都改成 Push。</p></article>
          <article><strong>标签治理</strong><p>不要使用 user_id、request_id 等高基数字段作为标签，否则时间序列数量和内存会爆炸。</p></article>
          <article><strong>告警设计</strong><p>告警应代表用户影响或即将发生的资源耗尽，并包含持续时间、严重级别、Runbook 和负责团队。</p></article>
        </div>
        <pre><code>{`# 请求率
sum by (service) (rate(http_requests_total[5m]))

# 5xx 错误率
sum(rate(http_requests_total{status=~"5.."}[5m]))
/ sum(rate(http_requests_total[5m]))

# p95 延迟（Histogram）
histogram_quantile(0.95,
  sum by (le, service) (rate(http_request_duration_seconds_bucket[5m]))
)

# VM 磁盘预计 24 小时内写满
predict_linear(node_filesystem_avail_bytes[6h], 24*3600) < 0`}</code></pre>
      </div>

      <div className="elk-section">
        <div className="elk-copy"><span>ELK / ELASTIC STACK</span><h3>让日志可搜索、可关联</h3><p>日志应采用 JSON 等结构化格式，至少包含时间、级别、服务、环境、主机、trace_id 和消息。不要记录密码、Token、身份证号等敏感数据。</p></div>
        <div className="elk-pipeline">
          <article><b>1</b><strong>采集</strong><p>Filebeat 读取文件或 journald，保存读取位置并做背压处理。</p></article>
          <article><b>2</b><strong>处理</strong><p>Logstash/Grok 解析非结构化文本，补充环境字段，删除敏感信息。</p></article>
          <article><b>3</b><strong>存储</strong><p>Elasticsearch 按索引检索；通过 ILM 执行热、温、冷和删除策略。</p></article>
          <article><b>4</b><strong>分析</strong><p>Kibana 使用 KQL 查询、Discover 排查事件，并创建 Dashboard。</p></article>
        </div>
        <pre><code>{`# 推荐的结构化应用日志
{"@timestamp":"2026-07-31T14:20:00Z","level":"error",
 "service":"order-api","host":"vm-12","trace_id":"abc123",
 "event":"payment_timeout","duration_ms":3021}

# Kibana KQL
service.name: "order-api" and log.level: "error"
and event.action: "payment_timeout"`}</code></pre>
      </div>

      <div className="vm-monitoring">
        <div><span>HOST MONITORING</span><h3>主机监控（避免简称 VM）</h3><p>Linux 可使用 node_exporter，Windows 可使用 windows_exporter。这与 VictoriaMetrics（常简称 VM）是两个不同概念。</p></div>
        <div className="vm-signal-grid">{hostSignals.map(([name, metrics, meaning, query]) => <article key={name}><span>{name}</span><strong>{metrics}</strong><p>{meaning}</p><code>{query}</code></article>)}</div>
        <div className="vm-caveat"><strong>虚拟化主机信号</strong><p><b>CPU steal</b> 表示 Guest 等待 Hypervisor 调度；需要同时看 Guest、宿主机和云平台。还要监控 vmagent 抓取成功率、VictoriaMetrics 存储空间、查询延迟和 vmalert 规则状态。</p></div>
      </div>

      <div className="incident-path">
        <h3>一次告警如何定位</h3>
        <ol>
          <li><b>确认影响</b><p>查看 SLO、错误率、延迟和受影响用户范围。</p></li>
          <li><b>锁定时间</b><p>确认首次异常、变更时间和依赖服务异常时间。</p></li>
          <li><b>指标缩小范围</b><p>从服务黄金信号下钻到 VM、容器、数据库和网络。</p></li>
          <li><b>日志解释原因</b><p>用 service、host、trace_id 和时间窗口关联 ELK 日志。</p></li>
          <li><b>止损并验证</b><p>回滚、扩容或降级，然后确认指标恢复并记录时间线。</p></li>
        </ol>
      </div>

      <div className="obs-practice"><strong>动手实验</strong><p>为实验交换机启用只读 SNMP → 用 Generator 生成 snmp.yml → 访问 snmp_exporter `/snmp?target=设备IP&amp;module=if_mib` → 让 vmagent 抓取并 remote_write 到 VictoriaMetrics → 在 Grafana 展示接口流量、利用率、状态和错误 → 使用 vmalert 创建“管理 UP、运行 DOWN”告警。</p></div>
    </section>
  );
}
