# NetDevOps Lab

一个面向网络自动化开发与 SRE 学习者的交互式自学网站。内容从 TCP/IP、IP 地址、ARP、MAC、交换与路由开始，逐步延伸到 Python 自动化、NetDevOps 工具链和可靠性工程。

## 在线学习

**[打开 NetDevOps Lab →](https://xuehaoweng.github.io/netdevops-site/)**

> GitHub Pages：https://xuehaoweng.github.io/netdevops-site/

## 已包含的学习内容

- TCP/IP 五层模型：应用层、传输层、网络层、数据链路层、物理层
- 数据封装与解封装，以及数据从服务器 A 到服务器 B 的完整过程
- IPv4 地址结构、CIDR、子网掩码、网络地址、广播地址和可用地址计算
- 判断两个 IP 地址能否直接通信，以及什么时候需要默认网关
- ARP、MAC 地址表、路由表、RIB、FIB 与最长前缀匹配
- 二层交换机、路由器和三层交换机的职责与工作层次
- VLAN、Access、Trunk、802.1Q、SVI 与跨 VLAN 路由
- LAN、WAN、以太网、冲突域、广播域，以及 Spine–Leaf、MLAG、Underlay、Overlay 与 VXLAN
- 静态路由、直连路由、默认路由，以及 OSPF 和 BGP 入门
- 网络排障命令、实验步骤与理解检查
- Python 网络自动化、Netmiko、Nornir、Ansible、Git 与 CI/CD 学习路线
- Paramiko、Netmiko、NAPALM、ncclient、TextFSM 与 TTP 实战工具链
- SLI、SLO、可观测性、告警、事件响应与故障演练
- ELK、Prometheus/PromQL、VictoriaMetrics 集群、snmp_exporter、Grafana 与 Alertmanager

## 交互式学习功能

- 五层 TCP/IP 模型逐层查看
- IPv4/CIDR 子网计算器
- 路由表最长前缀匹配演示
- 同 VLAN、跨 VLAN、跨交换机转发过程切换
- ARP、MAC、交换机、路由器转发路径图解
- 可展开的真实知识点、实验步骤、命令示例与测验答案
- 路径口诀、组件名称联想和遮盖式记忆自测
- 响应式 Apple 产品风格界面
- 本地学习任务进度保存

## 本地运行

需要 Node.js 18 或更高版本。

```bash
git clone https://github.com/xuehaoweng/netdevops-site.git
cd netdevops-site
npm install
npm run dev
```

浏览器访问终端中显示的本地地址，默认通常为：

```text
http://127.0.0.1:5173/
```

## 生产构建

```bash
npm run build
npm run preview
```

构建产物位于 `dist/`。Vite 已配置 GitHub Pages 项目路径：

```text
/netdevops-site/
```

## 项目结构

```text
netdevops-site/
├── .github/workflows/deploy.yml   # GitHub Pages 自动部署
├── src/
│   ├── TCPIPModel.jsx             # TCP/IP 五层模型
│   ├── IPAddressLab.jsx            # IPv4 与子网计算实验
│   ├── RoutingFundamentals.jsx     # IP 路由、OSPF、BGP
│   ├── SwitchingVlan.jsx           # 交换机、路由器与 VLAN
│   ├── NetworkArchitecture.jsx     # LAN/WAN 与现代网络架构
│   ├── SREObservability.jsx        # ELK、VictoriaMetrics 与 SNMP 监控
│   ├── AutomationToolkit.jsx       # Python 网络自动化工具链
│   ├── AdvancedNetworking.jsx      # 常用协议、安全与抓包排障
│   ├── AutomationEngineering.jsx   # 工程化、编排与 CI/CD
│   ├── MonitoringLab.jsx           # 端到端网络监控实验室
│   ├── NetworkVisualLab.jsx        # A 到 B 的数据转发图解
│   ├── learningContent.js          # 课程知识与练习内容
│   ├── main.jsx                    # 页面入口与模块导航
│   └── styles.css                  # 页面视觉与响应式样式
├── index.html
├── package.json
└── vite.config.js
```

## GitHub Pages 部署

推送到 `main` 分支后，GitHub Actions 会自动：

1. 安装依赖；
2. 执行生产构建；
3. 上传 `dist/`；
4. 发布到 GitHub Pages。

可以在仓库的 [Actions 页面](https://github.com/xuehaoweng/netdevops-site/actions) 查看部署进度。

## 技术栈

- React
- Vite
- CSS
- GitHub Actions
- GitHub Pages

## 学习建议

建议按照“理解概念 → 操作交互图 → 运行命令 → 完成实验 → 用自己的语言复述”的顺序学习。网络知识的关键不是记住名词，而是能够解释一个数据包在每一跳发生了什么，以及出现故障时应该检查哪张表、哪个接口和哪一层。
