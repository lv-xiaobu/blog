---
title: "AI Trade 加密交易分析平台"
period: "2025/04 — 2025/10"
role: "核心前端"
summary: "AI 识别 K 线形态并画到图上，带量化问答 Bot 和策略回测。"
stack: ["React 19", "TypeScript", "Vite 6", "Tailwind CSS 4", "shadcn/ui", "Zustand", "lightweight-charts", "socket.io", "react-markdown"]
tags: ["AI"]
featured: true
order: 5
---

AI 驱动的加密货币交易分析平台，包括 K 线形态识别与 AI 分析、KOL 推文与代币追踪、量化金融问答 Bot 和策略回测。

## 我做了什么

- **K 线形态绘制**：基于 lightweight-charts 把 AI 识别出的形态画到图上，覆盖双顶、双底、头肩、三角、趋势线、支撑阻力、通道等 9 类；接 socket.io 实时 K 线推送。
- **AI 分析面板**：轮询后端分析任务，解析分析文本里的支撑阻力和趋势结论并结构化展示。
- **量化问答 Bot**：消息解析与渲染（Markdown、文件路径转链接、base64 图片）、策略回测结果卡片。
- **适配**：首页、KOL 详情和全站移动端适配。
