import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { moduleGuides } from "./learningContent";
import NetworkVisualLab from "./NetworkVisualLab";
import TCPIPModel from "./TCPIPModel";
import IPAddressLab from "./IPAddressLab";
import RoutingFundamentals from "./RoutingFundamentals";
import SwitchingVlan from "./SwitchingVlan";
import NetworkArchitecture from "./NetworkArchitecture";
import SREObservability from "./SREObservability";
import AutomationToolkit from "./AutomationToolkit";
import AdvancedNetworking from "./AdvancedNetworking";
import AutomationEngineering from "./AutomationEngineering";
import MonitoringLab from "./MonitoringLab";
import "./styles.css";

const icon = (path) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={path} />
  </svg>
);

const icons = {
  overview: icon("M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z"),
  network: icon("M12 3v5m0 0-6 4m6-4 6 4M6 12v5m12-5v5M3 17h6v4H3v-4Zm6-9h6v4H9V8Zm6 9h6v4h-6v-4Z"),
  code: icon("m8 9-4 3 4 3m8-6 4 3-4 3m-5 3 2-12"),
  pulse: icon("M3 12h4l2-6 4 12 2-6h6"),
  flask: icon("M9 3h6m-5 0v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"),
  terminal: icon("m5 7 4 4-4 4m6 0h8"),
  check: icon("m5 12 4 4L19 6"),
  arrow: icon("m9 18 6-6-6-6"),
  menu: icon("M4 7h16M4 12h16M4 17h16"),
};

const nav = [
  ["学习总览", "overview"],
  ["网络基础", "network"],
  ["自动化开发", "code"],
  ["SRE 实战", "pulse"],
  ["实验手册", "flask"],
  ["命令速查", "terminal"],
];

const stages = [
  { title: "网络基础", weeks: "第 1–2 周", note: "TCP/IP · 子网 · 路由交换", progress: 45 },
  { title: "Python 自动化", weeks: "第 3–4 周", note: "数据模型 · API · 并发", progress: 10 },
  { title: "NetDevOps 工具链", weeks: "第 5–7 周", note: "Netmiko · Nornir · Ansible", progress: 0 },
  { title: "SRE 工程化", weeks: "第 8–10 周", note: "SLI/SLO · 可观测性 · 故障演练", progress: 0 },
];

const initialTasks = [
  { id: 1, title: "理解 TCP 三次握手与四次挥手", meta: "网络基础 · 25 分钟", done: true },
  { id: 2, title: "练习 IPv4 子网划分", meta: "动手练习 · 35 分钟", done: false },
  { id: 3, title: "用 Wireshark 捕获一次 DNS 查询", meta: "快速实验 · 20 分钟", done: false },
];

const week = [
  ["一", 55], ["二", 78], ["三", 42], ["四", 88], ["五", 64], ["六", 28], ["日", 12],
];

const curriculum = {
  学习总览: null,
  网络基础: [
    ["01", "OSI 与 TCP/IP 模型", "掌握分层、封装/解封装与常见协议定位"],
    ["02", "IPv4、CIDR 与子网", "熟练计算网段、广播地址和可用地址"],
    ["03", "二层交换", "MAC、VLAN、Trunk、STP 与链路聚合"],
    ["04", "路由与动态路由", "路由表、静态路由、OSPF、BGP 基础"],
    ["05", "DNS、DHCP、NAT", "理解企业网络常见基础服务"],
    ["06", "网络排障方法", "从物理层到应用层进行结构化定位"],
  ],
  自动化开发: [
    ["01", "Python 工程基础", "类型、异常、日志、测试、虚拟环境"],
    ["02", "网络设备 API", "REST、NETCONF、RESTCONF 与 YANG"],
    ["03", "设备连接与并发", "Netmiko、Scrapli、线程池与超时控制"],
    ["04", "配置模板与数据", "Jinja2、YAML、JSON 与配置校验"],
    ["05", "Nornir 与 Ansible", "批量编排、Inventory、幂等与回滚"],
    ["06", "Git 与 CI/CD", "测试、审查、变更流水线与安全发布"],
  ],
  "SRE 实战": [
    ["01", "可靠性目标", "SLI、SLO、SLA 与错误预算"],
    ["02", "可观测性", "Metrics、Logs、Traces 与网络遥测"],
    ["03", "告警工程", "可行动告警、降噪、分级与升级策略"],
    ["04", "容量与性能", "基线、容量规划、负载与瓶颈分析"],
    ["05", "事件响应", "On-call、Runbook、复盘与改进闭环"],
    ["06", "混沌与韧性", "故障注入、降级、容灾与恢复演练"],
  ],
  实验手册: [
    ["LAB 01", "用 Containerlab 搭建三节点网络", "创建可重复的本地网络拓扑"],
    ["LAB 02", "批量采集设备信息", "用 Nornir 获取版本和接口状态"],
    ["LAB 03", "配置合规检查", "用模板校验 NTP、AAA 与 SNMP 配置"],
    ["LAB 04", "Prometheus 网络监控", "采集 SNMP 指标并创建 Grafana 面板"],
    ["LAB 05", "自动化变更与回滚", "构建测试、审批、部署和回退流程"],
  ],
  命令速查: [
    ["连通性", "ping / traceroute / mtr", "验证路径、时延与丢包"],
    ["端口", "ss -lntp / nc -vz", "检查监听端口与 TCP 可达性"],
    ["DNS", "dig +trace / nslookup", "定位解析链路与记录问题"],
    ["抓包", "tcpdump -ni any port 53", "捕获并过滤关键网络流量"],
    ["路由", "ip route / ip neigh", "查看路由表与邻居缓存"],
    ["HTTP", "curl -v --connect-timeout 3", "检查握手、证书与响应头"],
  ],
};

function Sidebar({ active, setActive, open, setOpen }) {
  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <button className="close-mobile" onClick={() => setOpen(false)}>×</button>
      <div className="brand">
        <span className="brand-mark"><i /><i /><i /></span>
        <span>NetDevOps <b>Lab</b></span>
      </div>
      <nav>
        <p>学习空间</p>
        {nav.map(([label, name]) => (
          <button key={label} className={active === label ? "active" : ""} onClick={() => { setActive(label); setOpen(false); }}>
            {icons[name]}<span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="side-footer">
        <div className="avatar">NY</div>
        <div><strong>网络工程学习者</strong><span>连续学习 3 天</span></div>
      </div>
    </aside>
  );
}

function Overview({ tasks, toggleTask, setActive }) {
  const completed = tasks.filter((t) => t.done).length;
  return (
    <>
      <section className="welcome">
        <div>
          <p className="date">10 周 · 系统学习计划</p>
          <h1>从网络基础，到<br /><em>自动化与可靠性工程</em></h1>
          <p>用可执行的路线、动手实验和工程实践，把零散知识连接成真正的生产能力。</p>
          <button className="primary" onClick={() => document.getElementById("today")?.scrollIntoView({ behavior: "smooth" })}>
            继续今日学习 {icons.arrow}
          </button>
        </div>
        <div className="topology" aria-hidden="true">
          <span className="node core">CORE</span><span className="node n1">R1</span><span className="node n2">R2</span>
          <span className="node n3">API</span><span className="node n4">OBS</span>
          <i className="l1" /><i className="l2" /><i className="l3" /><i className="l4" />
        </div>
      </section>

      <section className="section roadmap">
        <div className="section-title"><div><span>01</span><h2>学习路线</h2></div><p>每个阶段都有明确产出，而不只是“看完了”。</p></div>
        <div className="stage-list">
          {stages.map((s, index) => (
            <button className="stage" key={s.title} onClick={() => setActive(index === 0 ? "网络基础" : index < 3 ? "自动化开发" : "SRE 实战")}>
              <div className="stage-index">{String(index + 1).padStart(2, "0")}</div>
              <div className="stage-body"><span>{s.weeks}</span><h3>{s.title}</h3><p>{s.note}</p></div>
              <div className="stage-progress"><strong>{s.progress}%</strong><i><b style={{ width: `${s.progress}%` }} /></i></div>
              {icons.arrow}
            </button>
          ))}
        </div>
      </section>

      <div className="lower-grid">
        <section className="section tasks" id="today">
          <div className="section-title compact"><div><span>02</span><h2>今日任务</h2></div><strong>{completed}/{tasks.length} 完成</strong></div>
          <div className="task-list">
            {tasks.map((task) => (
              <button key={task.id} onClick={() => toggleTask(task.id)} className={task.done ? "done" : ""}>
                <i>{task.done && icons.check}</i>
                <span><strong>{task.title}</strong><small>{task.meta}</small></span>
              </button>
            ))}
          </div>
        </section>
        <section className="section weekly">
          <div className="section-title compact"><div><span>03</span><h2>本周进度</h2></div><strong>4.6h</strong></div>
          <div className="bars">{week.map(([d, v]) => <div key={d}><i><b style={{ height: `${v}%` }} /></i><span>{d}</span></div>)}</div>
        </section>
      </div>

      <section className="lab">
        <div><span>QUICK LAB · 01</span><h2>先观察，再自动化</h2><p>用 3 个命令建立最基本的网络排障顺序：地址、路由、路径。</p></div>
        <pre><code><b>$</b> ip -br addr{"\n"}<b>$</b> ip route show{"\n"}<b>$</b> traceroute 1.1.1.1</code><button onClick={() => navigator.clipboard?.writeText("ip -br addr\nip route show\ntraceroute 1.1.1.1")}>复制</button></pre>
      </section>
    </>
  );
}

function ModulePage({ title }) {
  const items = curriculum[title] || [];
  const guide = moduleGuides[title];
  const [selected, setSelected] = useState(0);
  const [showAnswers, setShowAnswers] = useState(false);

  useEffect(() => {
    setSelected(0);
    setShowAnswers(false);
  }, [title]);

  const openLesson = (index) => {
    setSelected(index);
    setShowAnswers(false);
    requestAnimationFrame(() => document.getElementById("lesson-reader")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <section className="module-page">
      <div className="module-head">
        <div><p>NETDEVOPS / {title.toUpperCase()}</p><h1>{title}</h1><span>{guide?.intro}</span></div>
        <div className="module-ring"><strong>{title === "网络基础" ? "45" : "0"}%</strong><span>当前进度</span></div>
      </div>

      <div className="outcomes">
        <p>完成本模块后，你将能够</p>
        <div>{guide?.outcomes.map((item) => <span key={item}>{icons.check}{item}</span>)}</div>
      </div>

      {title === "网络基础" ? <><TCPIPModel /><IPAddressLab /><RoutingFundamentals /><SwitchingVlan /><NetworkArchitecture /><AdvancedNetworking /><NetworkVisualLab /></> : null}
      {title === "SRE 实战" ? <><SREObservability /><MonitoringLab /></> : null}
      {title === "自动化开发" ? <><AutomationToolkit /><AutomationEngineering /></> : null}

      <div className="module-list">
        {items.map(([num, name, desc], index) => (
          <article key={name} className={selected === index ? "selected" : ""} onClick={() => openLesson(index)}>
            <span>{num}</span><div><h2>{name}</h2><p>{desc}</p></div>
            <button aria-label={`学习 ${name}`} onClick={(event) => { event.stopPropagation(); openLesson(index); }}>{icons.arrow}</button>
          </article>
        ))}
      </div>

      <article className="lesson-reader" id="lesson-reader">
        <div className="lesson-kicker">正在学习 · {items[selected]?.[0]}</div>
        <h2>{items[selected]?.[1]}</h2>
        <p className="lesson-lead">{items[selected]?.[2]}。下面的知识框架适用于本模块，学习本节时请把概念与当前主题对应起来。</p>

        <section>
          <h3>核心知识点</h3>
          <div className="concept-grid">
            {guide?.concepts.map(([name, detail]) => <div key={name}><strong>{name}</strong><p>{detail}</p></div>)}
          </div>
        </section>

        <section className="code-lesson">
          <div><h3>可运行示例</h3><p>先理解每一行解决的问题，再在自己的实验环境执行。生产环境中不要直接复制未审查的变更命令。</p></div>
          <pre><code>{guide?.code}</code><button onClick={() => navigator.clipboard?.writeText(guide?.code)}>复制代码</button></pre>
        </section>

        <section>
          <h3>动手实验</h3>
          <ol className="lab-steps">{guide?.lab.map((step, index) => <li key={step}><span>{index + 1}</span><p>{step}</p></li>)}</ol>
        </section>

        <section className="quiz">
          <h3>理解检查</h3>
          {guide?.quiz.map((question, index) => (
            <div key={question}><strong>Q{index + 1}</strong><p>{question}</p>{showAnswers ? <small>{guide.answers[index]}</small> : null}</div>
          ))}
          <button onClick={() => setShowAnswers((value) => !value)}>{showAnswers ? "隐藏参考答案" : "查看参考答案"}</button>
        </section>
      </article>

      <div className="study-rule"><strong>建议节奏</strong><p>先读核心概念，再运行示例并完成实验，最后用自己的语言回答理解检查。能够解释输出和失败原因，才算真正学会。</p></div>
    </section>
  );
}

function App() {
  const [active, setActive] = useState("学习总览");
  const [open, setOpen] = useState(false);
  const [tasks, setTasks] = useState(() => JSON.parse(localStorage.getItem("netdevops-tasks") || "null") || initialTasks);
  useEffect(() => localStorage.setItem("netdevops-tasks", JSON.stringify(tasks)), [tasks]);
  const toggleTask = (id) => setTasks((all) => all.map((t) => t.id === id ? { ...t, done: !t.done } : t));
  const progress = useMemo(() => Math.round(tasks.filter(t => t.done).length / tasks.length * 100), [tasks]);
  return (
    <div className="app">
      <Sidebar active={active} setActive={setActive} open={open} setOpen={setOpen} />
      <main>
        <header><button className="menu" onClick={() => setOpen(true)}>{icons.menu}</button><span>个人学习工作台</span><div><i /><span>总体进度</span><strong>{progress}%</strong></div></header>
        <div className="content">
          {active === "学习总览" ? <Overview tasks={tasks} toggleTask={toggleTask} setActive={setActive} /> : <ModulePage title={active} />}
        </div>
        <footer>NETDEVOPS LAB <span>·</span> Learn by building reliable systems.</footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
