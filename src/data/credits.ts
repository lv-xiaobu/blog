// 片尾字幕内容（08 第五节）。MAKING OF 里的数字是实测值，统计日期见 CREDITS_STAMP：
// 提交数：git rev-list --count HEAD；验收用例数：test/*/cases/*.md 里用例行（| A01 | …）的总数（15 + 38 + 60 + 47）。
export const CREDITS_STAMP = '统计于 2026-12-14';

export type CreditSection = { h: string; rows: [string, string][]; stamp?: string };

export const CREDITS: CreditSection[] = [
  {
    h: 'CAST',
    rows: [
      ['小港', '寄居蟹'],
      ['吕海港', '策划 · 验收'],
    ],
  },
  {
    h: 'CREW',
    rows: [
      ['implementer', '写代码的 Agent'],
      ['verifier', '验收的 Agent'],
      ['designer', '画图的 Agent'],
    ],
  },
  {
    h: 'MAKING OF',
    rows: [
      ['主题', '蜘蛛侠 → 海港'],
      ['小港', '画了 4 版'],
      ['提交', '24 次'],
      ['验收用例', '160 条'],
    ],
    stamp: CREDITS_STAMP,
  },
];

export const CREDITS_END = 'THANKS FOR PLAYING';
