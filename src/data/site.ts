export const site = {
  name: '吕海港',
  nameEn: 'Lv Haigang',
  role: 'AI × Web3 前端工程师',
  title: '吕海港 · AI × Web3 前端工程师',
  description: '8 年前端，日常带着一群 Claude 干活：我定方案和验收，它们写代码。2022 年起专做 Web3，做过三类 AI 产品的前端。',
  tagline: 'YOUR FRIENDLY NEIGHBORHOOD FRONTEND ENGINEER',
  intro: '8 年前端。现在的干法是我定方案、一群 Claude 写代码：一个人扛下小程序加后台两端的前端，28 小时做完一个官网。之前 5 年在跟钱包弹窗和 gas 费斗智斗勇。暂未被蜘蛛咬过。',
  email: 'lhg_523@163.com',
  location: '北京',
};

export const stats = [
  { value: 8, suffix: '', unit: '年', label: '前端经验' },
  { value: 10, suffix: '+', unit: '个', label: '交付的 DApp' },
  { value: 20, suffix: '+', unit: '条', label: '亲手接过的公链：EVM + TON' },
  { value: 72, suffix: '%', unit: '', label: '凡溢健康提交由 AI 协作' },
];

export const strengths = [
  {
    key: 'AI WORKFLOW',
    hook: '668 次提交 · 72% 由 AI 完成',
    title: '带着 AI 干活',
    text: '我写规矩、定方案、拆任务、验收，一群 Claude 写代码。凡溢健康两端 668 次提交里 72% 是这么完成的；Longstock 官网首页拆给 11 个进程同时做，28 小时交付。CLAUDE.md、子代理、Skills、Figma MCP、无头并行、用例验收这一套都在用。算是提前体验了一把当组长。',
  },
  {
    key: 'WEB3',
    hook: '10+ DApp · 20+ 条链',
    title: 'Web3 前端',
    text: '2022 年入坑，交付了 10 多个 DApp，BSC、Arbitrum、Polygon、Avalanche、zkSync、Manta、TON 都踩过，亲手接进项目的 EVM 链有 20 多条。钱包、质押、Launchpad、OTC、跨链桥、NFT 市场、Telegram Mini App 做了个遍，看到 execution reverted 已经不会心跳加速了。',
  },
  {
    key: 'AI PRODUCT',
    hook: '健康 · 交易 · 旅行 三类 AI 前端',
    title: 'AI 产品前端',
    text: '做过三类，模型和提示词在后端同事手里，我做的是前端这一层：AI 健康咨询（在没有 EventSource 的小程序里硬搓出流式对话）、AI 交易分析（把模型认出的 K 线形态画到图上）、AI 旅行助手（聊着聊着弹出一张酒店卡片）。模型负责聪明，我负责让它看起来聪明。',
  },
  {
    key: 'FULL CYCLE',
    hook: '小程序到官网 · 一个人上线',
    title: '独立交付',
    text: 'React / Vue 双修，TypeScript 是母语。小程序、管理后台、官网、H5 都能一个人从搭建做到上线。习惯了自己提的 bug 自己修。',
  },
];

export const skills = [
  {
    key: 'AI',
    title: 'AI 应用与 AI 工程化',
    items: [
      'SSE 流式输出解析与渲染、Markdown 渲染、会话与历史管理',
      '结构化追问、语音输入、图片附件、工具调用结果卡片',
      '长耗时 AI 任务的异步轮询与兜底',
      'Claude Code：CLAUDE.md、子代理、Skills、Figma MCP',
      '多 Agent 并行开发：拆任务书、划文件边界、无头批量执行',
      'agent-browser 用例验收和截图；Copilot、Kiro、spec / plan 工作流',
    ],
  },
  {
    key: 'WEB3',
    title: 'Web3 / 区块链',
    items: [
      'wagmi + viem、ethers.js（v5 / v6）、ethers-multicall',
      'Reown AppKit、MetaMask、Binance Web3 Wallet、thirdweb、TON Connect',
      'simulate 预检 + gas 估算缓冲的通用合约调用封装',
      '钱包签名登录、后端签名 + 合约验签',
      'TON：Jetton 创建与买卖、comment 充值、Telegram Mini App',
      'EIP-712 多签签名聚合、LayerZero OFT、lightweight-charts K 线',
    ],
  },
  {
    key: 'FRONTEND',
    title: '前端基础',
    items: [
      'TypeScript、React 18 / 19、Vue 3、Next.js、Astro',
      'Zustand、Redux Toolkit、Pinia、TanStack Query、SWR',
      'Tailwind CSS、Sass、Less、Motion、GSAP、Lottie',
      'Taro 4 微信小程序、H5、旧机型兼容',
      'Vite、Webpack、路由懒加载与分包',
      'GitHub Actions、miniprogram-ci、AWS Amplify、i18next',
    ],
  },
];

export const marquee = [
  ['React', 'Vue 3', 'TypeScript', 'Astro', 'Next.js', 'Taro', 'Vite', 'Tailwind CSS', 'Motion', 'GSAP', 'Zustand', 'Pinia', 'TanStack Query', 'SWR'],
  ['wagmi', 'viem', 'ethers.js', 'Reown AppKit', 'TON Connect', 'LayerZero', 'lightweight-charts', 'Claude Code', 'MCP', 'Figma MCP', 'SSE', 'agent-browser', 'Copilot', 'BSC'],
];

export const experience = [
  {
    company: '北京链生科技有限公司',
    role: '前端开发工程师',
    period: '2022/02 — 2026/12',
    points: [
      '负责公司多条产品线的前端：Web3 DApp、AI 产品、微信小程序、管理后台和官网，多数项目独立负责前端。',
      '承担技术选型和项目搭建，React、Vue 两套技术栈按项目切换，覆盖 PC、H5、小程序、Telegram Mini App。',
      '2025 年起把 AI 编码工具引入日常开发，形成项目规范文档、子代理分工、设计稿取数、用例和截图验收的固定流程。凡溢健康前后端三个仓库都按这种方式开发，接口文档由后端维护、前端脚本同步。',
    ],
  },
  {
    company: '北京曦晖科技有限公司',
    role: '前端开发工程师',
    period: '2019/10 — 2022/02',
    points: ['用 Vue + Element UI 开发风控平台、信息公告平台等 PC 端系统，负责页面开发、路由鉴权、接口联调和 ECharts 数据可视化。'],
  },
  {
    company: '杭州路享科技有限公司',
    role: '前端开发工程师',
    period: '2018/11 — 2019/10',
    points: ['入行第一份工作，做 PC 端业务页面开发。'],
  },
];
