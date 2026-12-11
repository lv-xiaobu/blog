// 「我怎么用 AI 干活」页的内容。这里的数字都能在对应仓库的提交记录或本机配置里查到。

export const workflowIntro = {
  title: '我怎么用 AI 干活',
  lead: '我把 Claude Code 当一个团队来带：我写规矩、定方案、拆任务、验收，它们写代码。下面是这套做法的每一环，以及它在哪个项目里用过。',
};

export const workflowStats = [
  { value: 72, suffix: '%', label: '凡溢健康两端 668 次提交里由 AI 协作完成的比例' },
  { value: 11, suffix: '', label: 'Longstock 首页同时开工的无头进程数' },
  { value: 28, suffix: 'h', label: 'Longstock 从建项目到最后一次提交' },
  { value: 24, suffix: '', label: '让 AI 自测小程序查出 33 个问题，当天修掉的数量' },
];

// 一个任务从接手到交付走的六步，首尾相接
export const workflowSteps = [
  {
    key: 'RULES',
    title: '写规矩',
    who: '我',
    text: '每个项目一份 CLAUDE.md：设计 token、已有组件、目录约定、环境规则、踩过的坑。判断标准是删掉这条它会不会做错事。',
  },
  {
    key: 'PLAN',
    title: '定方案',
    who: '我 + 最好的模型',
    text: '读需求、读设计稿、读现有代码，把方案定下来，验收标准写成一条条能照着操作的用例，每条标明出自需求的哪一句。这一步用最贵的模型，因为贵的是判断。',
  },
  {
    key: 'SPLIT',
    title: '拆任务',
    who: '我',
    text: '拆成互不依赖的单元，每个单元一份任务书：能动哪些文件、不能动哪些、怎么自检、怎么回报。',
  },
  {
    key: 'BUILD',
    title: '并行执行',
    who: '便宜的模型',
    text: '子代理或无头进程按任务书写代码。任务书够清楚，便宜模型就够用，还能同时开很多个。',
  },
  {
    key: 'CHECK',
    title: '用例验收',
    who: '另一个代理先验，我再看',
    text: '它说完成不算数。写代码的不验自己：另一个代理只拿需求和用例，在真实浏览器或微信开发者工具里逐条操作，读页面上的内容对照预期，不通过的打回去改。功能过了再截图看视觉，深色浅色、桌面手机各一遍。',
  },
  {
    key: 'LEARN',
    title: '写回规矩',
    who: '我',
    text: '返工里发现的共性问题当场写回 CLAUDE.md。对话里纠正只管这一次，文档里改一行管以后每一次。',
  },
];

// Claude Code 的每项能力我拿来干什么，在哪用过
export const workflowTools = [
  {
    name: 'CLAUDE.md',
    use: '项目规矩。新会话不用重新交代背景，它自己知道颜色用哪个变量、组件有没有现成的。',
    where: '凡溢健康小程序和后台、Longstock、AxionAI、VORAN、这个博客',
  },
  {
    name: '子代理',
    use: '自己写了三个：implementer 用便宜模型、只按方案落地、不许自己改方案；verifier 按用例清单逐条验收，只验不改，也看不到 implementer 的自述；designer 不依赖 Figma，直接出 HTML 设计稿并截图。',
    where: '全局配置，所有项目通用',
  },
  {
    name: '模型分工',
    use: '主会话用最好的模型想清楚，实施派给便宜模型，回来后主会话核对结果。写进了全局规则，不用每次交代。',
    where: '全局配置',
  },
  {
    name: '无头并行',
    use: '用 claude -p 一次起多个进程，各做各的单元，工具白名单收紧到只读设计稿和读写文件，跑完各交一份报告。',
    where: 'Longstock：首页 11 个单元同时做，之后 5 轮返工',
  },
  {
    name: 'Figma MCP',
    use: '让它自己去读设计稿的结构化数据和截图，两样都拿到才开始写，Figma 给的代码只当参考。',
    where: 'Longstock',
  },
  {
    name: 'Skills',
    use: 'agent-browser 在浏览器里按用例操作和截图；微信开发者工具的自动化 Skill 做小程序全量回归；飞书系列 Skill 写文档和报告。',
    where: '凡溢健康后台每次改页面都截图；小程序全量回归 19 个页面',
  },
  {
    name: '自己补的脚本',
    use: '无头浏览器开久了截图会卡死。写了个包装脚本：限时截图，超时就记下地址、窗口和登录态，重启浏览器恢复后再截。',
    where: '全局脚本，验收流程里调用',
  },
  {
    name: '跨会话记忆',
    use: '我纠正过的做法、确认过的偏好存成记忆文件，下次会话自动带上，不用重复说。',
    where: '10 个项目，80 多条记忆',
  },
  {
    name: 'Copilot',
    use: '在 VS Code 里做补全和小改动，也试过把独立的小需求整个交给 Copilot 的云端代理。',
    where: 'VORAN：29 次提交由 Copilot 协作',
  },
];

// 个人知识库
export const knowledgeBase = {
  title: '个人知识库',
  lead: '2026 年 11 月用 llm-wiki 搭的。它不收藏文章，只干一件事：把我所有项目用到的技术盘清楚，再逐个钻透。12 月把自己的 Claude Code 扩展清单也收了进去，又给它做了个像素风的站点。仓库是私有的，站点要登录才能看，这里只讲它怎么运转。',
  stats: [
    { value: 66, label: '扫描过的项目' },
    { value: 69, label: '盘出的技术' },
    { value: 149, label: '消化过的素材' },
    { value: 99, label: '实体页' },
  ],
  steps: [
    '一个脚本扫所有项目的 package.json，得出每项技术在哪些项目里出现过。',
    '按清单抓官方文档，AI 逐篇消化成素材摘要，再汇成每项技术一页的实体页，页面之间互相链接。',
    '写代码时让 AI 先查知识库：这个东西的写法、要注意什么、我哪个项目里有现成实现。',
    '自己写了个 Skill 把整个库渲染成像素风的多页站点：首页、条目列表、条目详情、总览、关系图谱。推到 main 后 Netlify 自动构建，发布前脚本会先确认登录保护还开着，没开就不发。',
  ],
  questionsTitle: '每项技术都要答得上这五个问题，答不上的就是待补的缺口',
  questions: [
    '它解决什么问题，核心原理是什么',
    '我在哪些项目里用过，具体到文件',
    '常用写法和最佳实践',
    '踩过或容易踩的坑',
    '和同类技术相比怎么选',
  ],
  rule: '密钥、接口地址、业务数据、用户数据一律不进知识库，这条写在知识库的第一份文件里，AI 每次整理前都会读到。',
};

// 页面底部引到文章
export const workflowReads = [
  'ai-self-test-retro',
  'parallel-agents-figma',
  'claude-md-and-visual-check',
];
