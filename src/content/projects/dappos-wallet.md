---
title: "dappOS Wallet"
period: "2023/05 — 2024/11"
role: "核心前端"
summary: "基于账户抽象的多链 Web3 钱包，个人提交 1500 多次，是仓库提交最多的成员。"
stack: ["Vue 3", "TypeScript", "Vite", "Pinia", "Tailwind CSS", "ethers.js", "wagmi", "ethers-multicall", "lightweight-charts"]
tags: ["Web3"]
featured: false
order: 9
---

基于账户抽象的 Web3 钱包，用户用一个虚拟钱包管理多链资产并与 DApp 交互，支持 Ethereum、BSC、Arbitrum 等多条链。

## 我做了什么

- **主要模块**：资产管理、多链交易、DApp 交互。
- **钱包接入**：支持 MetaMask、WalletConnect、Binance Web3 Wallet 等多种登录方式。
- **多签钱包**：独立完成企业版多签模块，包括提案、签名收集和执行流程，用 ethers-multicall 聚合链上查询。
- **交易界面**：集成 lightweight-charts K 线，通过 WebSocket 推送实时行情。
- **生态接入**：集成 dappOS SDK 完成账户抽象和虚拟钱包操作；参与 SyncSwap、KiloEx、铭文工具等生态 DApp 的接入开发。
