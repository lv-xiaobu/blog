---
title: "dappOS Wallet"
period: "2023/05 — 2024/07"
role: "核心前端"
summary: "基于账户抽象的多链 Web3 钱包，8 人以上的前端仓库里我提交最多，占四成；独立做完企业版多签。"
stack: ["Vue 3", "TypeScript", "Vite", "Pinia", "Tailwind CSS", "ethers.js", "wagmi", "ethers-multicall", "lightweight-charts", "Selenium"]
tags: ["Web3"]
featured: true
order: 4
links:
  - label: "portal.dappos.com"
    href: "https://portal.dappos.com"
---

基于账户抽象的 Web3 钱包，用户用一个虚拟钱包管理多链资产并与 DApp 交互，支持 Ethereum、BSC、Arbitrum、Polygon、Avalanche、Optimism、Manta、BounceBit 等链。

## 我做了什么

- **提交量**：钱包主仓库 3095 次非合并提交里我有 1270 次，占 41%，在所有作者里排第一。
- **主要模块**：资产页、充值提现、活动与空投、邀请、超级节点、铭文，以及钱包连接层（MetaMask、WalletConnect、Binance Web3 Wallet、社交登录）。
- **企业版多签**：独立完成。发起提案时做 EIP-712 签名；收集签名时把已有签名按 65 字节拆开、追加自己的、还原出签名人、按地址排序后重新编码；凑够阈值后提交后端执行。支持增删签名人、改阈值、机构转账和空投。这个模块 87 次提交里 86 次是我的。
- **新链接入**：给钱包加了 Manta、Arbitrum、BounceBit 三条链。
- **生态 DApp**：SyncSwap 的 dappOS 版由我一个人做（zkSync Era）；参与 GMX（GLP / GM 理财与领取）、KiloEx（开平仓、止盈止损）、QuickSwap（Manta 上的 Farm）、KyberSwap 和一键铭文工具。
- **自动化测试**：用 Selenium 写 GMX 的端到端用例，覆盖买卖、开多开空、兑换和抵押品调整。
- **交易界面**：集成 lightweight-charts K 线，通过 WebSocket 推送实时行情。
