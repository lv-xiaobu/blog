// 8 枚金币的 id、收集册里的位置名和未收集时的提示（08 第四节）
export const COIN_IDS = ['dock', 'mail', 'ask', 'read', 'filter', 'project', 'loop', 'game'] as const;
export type CoinId = (typeof COIN_IDS)[number];

export const COIN_SPOTS: { id: CoinId; name: string; hint: string }[] = [
  { id: 'dock', name: '首页码头', hint: '让小港跳一下试试' },
  { id: 'mail', name: '首页联系区', hint: '想联系我的话……' },
  { id: 'ask', name: '问答页', hint: '问 AI 一个问题' },
  { id: 'read', name: '文章页', hint: '读完一篇文章' },
  { id: 'filter', name: '项目列表', hint: '项目列表里挑个方向' },
  { id: 'project', name: '项目详情', hint: '项目详情里藏着一枚' },
  { id: 'loop', name: 'AI 工作流', hint: '把 AI 工作流看到最后一步' },
  { id: 'game', name: '404 小游戏', hint: '404 页也能玩' },
];
