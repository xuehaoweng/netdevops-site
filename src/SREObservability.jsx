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
  vm: {
    label: "VM 主机监控",
    flow: ["Linux VM", "node_exporter", "Prometheus", "Recording Rules", "Dashboard / Alert"],
    summary: "主机监控不能只盯 CPU 百分比，要同时观察 CPU 饱和、内存压力、磁盘时延/空间、网络错误和关键进程，并结合业务指标判断影响。",
  },
};

const vmSignals = [
  ["CPU", "usage、load、iowait、steal", "高 usage 不一定故障；持续高 load、排队或 steal 更能说明资源争用。", `rate(node_cpu_seconds_total{mode!="idle"}[5m])`],
  ["内存", "available、swap、page fault、OOM", "Linux 会使用空闲内存做缓存，优先看 MemAvailable 和是否发生 swap/OOM。", `node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes`],
  ["磁盘", "容量、inode、IOPS、吞吐、await", "空间充足不代表磁盘正常；高 IO 等待和队列会拖慢整个服务。", `rate(node_disk_io_time_seconds_total[5m])`],
  ["网络", "吞吐、丢包、错误、重传", "带宽未满也可能因丢包和 TCP 重传产生高延迟。", `rate(node_network_receive_errs_total[5m])`],
];

export default function SREObservability() {
  const [stack, setStack] = useState("metrics");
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
        <div><span>VM MONITORING</span><h3>虚拟机应该监控什么？</h3><p>Linux 常用 node_exporter，Windows 常用 windows_exporter；云环境还应结合云厂商指标和虚拟化层指标。四类核心信号如下：</p></div>
        <div className="vm-signal-grid">{vmSignals.map(([name, metrics, meaning, query]) => <article key={name}><span>{name}</span><strong>{metrics}</strong><p>{meaning}</p><code>{query}</code></article>)}</div>
        <div className="vm-caveat"><strong>VM 特有信号</strong><p><b>CPU steal</b> 表示虚拟机等待宿主机调度；需要同时看 Guest、Hypervisor 和云平台三层。监控系统自身也要监控：采集是否成功、规则是否报错、存储是否充足、告警是否能送达。</p></div>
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

      <div className="obs-practice"><strong>动手实验</strong><p>在一台 Linux VM 安装 node_exporter → 用 Prometheus 抓取 → 在 Grafana 导入主机看板 → 创建“磁盘预计 24 小时写满”告警 → 制造少量日志并用 Filebeat 送入 Elasticsearch → 在 Kibana 按 host 和时间关联同一次异常。完成标准是能从告警一路定位到具体主机与日志事件。</p></div>
    </section>
  );
}
