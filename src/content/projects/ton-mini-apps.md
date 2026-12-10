---
title: "Notmeme / 短剧 Mini App"
period: "2024/07 — 2024/11"
role: "核心前端"
summary: "两个 Telegram Mini App：TON 上的 Meme 代币发射平台，和带链上充值的短剧应用。"
stack: ["React 18", "Vue 3", "TypeScript", "telegram-apps SDK", "TON Connect", "@ton/core", "SWR", "Pinia", "lightweight-charts", "xgplayer"]
tags: ["Web3", "Telegram"]
featured: false
order: 9
---

两个 Telegram Mini App。Notmeme 是 TON 链上的 Meme 代币发射平台，支持创建 Jetton、买卖和行情查看；短剧应用提供短剧播放、小说阅读和 TON 链上充值。

## 我做了什么

- **TON 合约交互**：接入 TON Connect；对接 JettonFactory、Jetton、JettonWallet 合约，实现创建代币、创建并买入、买卖和部署状态检查。
- **发币流程**：4 步创建代币表单、供应量校验、部署中与结果页、gas 预估。
- **链上充值**：后端给每个用户下发一个 comment，前端把它写进 TON 转账的 payload，后端扫链时按 comment 认人；也支持用户复制地址和 comment 自己去钱包转。
- **Telegram 适配**：主题色、头部颜色、iOS 底部安全区、启动参数和邀请链接。
