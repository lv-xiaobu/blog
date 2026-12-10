---
title: "AxionAI 质押 DApp"
period: "2025/12 — 2026/09"
role: "前端负责人"
summary: "BSC 上的 DeFi 质押产品，6 个合约、15 个链上 hook、6 种语言。"
stack: ["React 18", "TypeScript", "Vite 5", "wagmi 2", "viem", "ethers 6", "Reown AppKit", "TanStack Query", "i18next"]
tags: ["Web3"]
featured: true
order: 6
---

BSC 上的 DeFi 质押产品，提供存入托管、锁仓策略、取消托管赎回，以及策略面板（净值曲线、收益曲线、持仓分布）和团队邀请。

## 我做了什么

- **合约交互**：对接 Bank、Deposit、Staking 等 6 个合约，每个链上动作封装成一个 hook，共 15 个，覆盖质押、解押、存取款、授权、领取、切链。项目骨架沿用了 DelphiTech 的代码，在它上面改造。
- **安全细节**：7 个弹窗里的代币授权从无限授权改成按实际金额授权，现在代码里已经没有 `maxUint256`。
- **多环境**：按环境变量在 BSC 主网和测试网之间切换，主网和测试网各配 2 个 RPC 做 fallback。
- **托管改造**：质押可选锁仓策略，本金赎回改为整单取消托管，订单详情加秒级倒计时的托管状态卡片。
- **多语言**：支持中、英、日、韩、俄、蒙 6 种语言，处理长词条造成的布局问题。

这一期改造在 Claude Code 协作下完成，并给项目补了 CLAUDE.md，写清架构、钱包层和合约 hooks 的约定。
