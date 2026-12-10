---
title: "SaaSGo：C 端 DApp + B 端管理平台"
period: "2022/02 — 2023/06"
role: "前端开发"
summary: "给 Web3 项目方用的一站式 SaaS：B 端配置部署，C 端 Swap、质押、空投、NFT 市场。"
stack: ["Vue", "Vuex", "Element UI", "ethers.js", "Webpack", "vue-i18n"]
tags: ["Web3", "管理后台"]
featured: false
order: 10
---

面向 Web3 项目方的一站式 SaaS 平台。B 端让项目方配置并部署自己的 DeFi / NFT 应用，C 端提供 Swap、流动性、质押、空投、NFT 市场等功能，支持多链。

## 我做了什么

- **C 端**：实现 Swap、流动性管理、Staking / Farming、锁仓、空投领取，以及 NFT 展示、交易和 Mint 流程；接入邀请返佣和 OTC 模块。
- **B 端**：负责项目管理模块（代币项目导入、项目信息与主题配置）、DEX 交易对与资金池配置、多种质押活动、多轮空投的创建和链上分发。
- **合约封装**：用 ethers.js 封装合约交互，支持项目创建、活动发布、状态查询、签名和交易发送。
