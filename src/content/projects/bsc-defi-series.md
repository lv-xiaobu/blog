---
title: "SAAS 盲盒 / WorldBank / DelphiTech"
period: "2025/01 — 2026/06"
role: "前端负责人"
summary: "BSC 上的一组 DeFi DApp，沉淀了一套 simulate 预检加 gas 缓冲的通用合约调用封装。"
stack: ["React 18 / 19", "TypeScript", "Vite", "wagmi", "viem", "ethers 6", "Reown AppKit", "TanStack Query", "AWS Amplify"]
tags: ["Web3"]
featured: true
order: 6
---

BSC 上的一组 DeFi DApp：DelphiTech（USDT 托管、代币质押、债券、量化面板）、WorldBank（捐赠入池、赎回、wUSD 兑换与转账，含官网）、SAAS 盲盒（盲盒质押、节点认购、本金与收益提现）。后两个项目前端由我独立完成。

## 我做了什么

- **通用合约调用**：封装 `simulateEstimateAndWrite`，先 `simulateContract` 预检并把 revert 原因转成可读提示，再估算 gas 并加 20% 缓冲，失败回退默认值；在两个项目里复用。
- **链上业务**：质押与解押、债券购买、捐赠与赎回、代币兑换、节点认购、奖励领取、手续费支付；盲盒质押和债券质押走后端签名 + deadline + 合约验签。
- **钱包签名**：签名登录、转账前签名确认、链上注册绑定推荐关系。
- **运营配置**：按环境区分的功能开关、白名单和受限地址、最小质押额。
- **兼容性**：手写 BigInt、Promise 等 polyfill 兼容旧机型钱包内置浏览器，移动端键盘安全区适配。
- **多语言**：最多支持中、英、日、韩、泰、越 6 种语言。
