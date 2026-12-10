---
title: "VORAN：Launchpad + OTC"
period: "2026/03 — 2026/06"
role: "独立开发"
summary: "BSC 上的 Launchpad 与 OTC 平台，一个人 3 个月 300 多次提交完成全部前端。"
stack: ["React 19", "TypeScript", "Vite 8", "wagmi 3", "viem 2", "Reown AppKit", "TanStack Query", "lightweight-charts", "GSAP"]
tags: ["Web3", "官网"]
featured: true
order: 3
---

BSC 上的 Launchpad 与 OTC 平台，包括官网、代币私募认购、资产页、积分中心、OTC 交易市场和邀请返佣，用 USDT 结算。11 个路由，英、韩、繁中 3 种语言。

## 我做了什么

- **Launchpad 认购**：认购轮次、售罄和排队状态；USDT 授权与认购走合约写入并等待回执；翻牌倒计时用 requestAnimationFrame 优化。
- **OTC 市场**：挂单、发布广告、我的订单、撤单、成交确认与市价单预估；用 lightweight-charts 画日 K；标签页隐藏时暂停轮询。
- **资产与积分**：代币释放进度、USDT 充值提现（合约提现带审批状态和单笔限额）、积分转账与明细。
- **钱包与鉴权**：Reown AppKit 接入，配 5 个 RPC 节点做 fallback；钱包对 nonce 签名登录，并给接口请求签名。
- **性能**：页面懒加载，把 Web3 依赖单独拆包。
