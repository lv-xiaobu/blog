# CLAUDE.md

吕海港的个人博客站，内容来自简历。纯静态站。

## 文档

- `doc/01-需求文档.md`：页面、功能、验收标准
- `doc/02-技术选型.md`：为什么用这套技术栈，依赖清单
- `doc/03-设计规范.md`：颜色、字体、组件、25 条动效规范
- `doc/04-开发计划.md`：步骤和分工
- `doc/05-蜘蛛侠主题.md`：只对 `feat/spiderman-theme` 分支有效（素材表、音效规则、版权提示）
- `doc/06-像素风格.md`：分支 `feat/spiderman-theme` 当前的视觉规范（像素风），视觉上以它为准，覆盖 03 和 05
- `doc/07-海港主题.md`：分支 `feat/harbor-theme` 的海港背景、首屏布局、主角小港；覆盖 06 里「背景：像素城市」「蜘蛛侠」两节和 Hero 布局
- `doc/08-收集金币.md`：海港主题第二期，全站金币、收集册、通关片尾、船长帽、404 小游戏
- `doc/09-码头与演示模式.md`：海港主题第三期，码头道具和平台、街机演示模式（静置动画）
- `doc/10-章节导航.md`：首页章节指示条和数字键 1–5 跳转
- `doc/11-文章页游戏化.md`：文章详情页一期（正文元素游戏化）、二期（小港陪读）
- `doc/12-头部导航整理.md`：Header 手柄的视觉整理，覆盖 06「手柄：Header」的视觉部分

改页面或动效之前先读设计规范。需求有变化时先改文档，再改代码。

## 命令

```bash
pnpm dev            # 开发服务器，默认 4321 端口
pnpm build          # 构建到 dist/
pnpm preview        # 预览构建结果
pnpm astro check    # 类型检查
```

## 技术栈

Astro 7、Tailwind CSS 4（`@tailwindcss/vite`）、MDX、Motion（原生 JS 版，从 `motion` 导入）、TypeScript。没有 React，不要加 UI 框架。

## 目录

```
src/
  content.config.ts     内容集合 schema
  content/projects/     项目，一项目一个 md
  content/blog/         文章
  data/site.ts          个人信息、技能、工作经历、统计数字
  layouts/              页面骨架
  components/           Astro 组件
  scripts/              动效脚本（原生 TS）
  styles/global.css     token、基础样式
  pages/                路由
doc/                    需求和设计文档
```

## 约定

- **颜色**：只用 `global.css` 里的 CSS 变量和对应的 Tailwind 类，组件里不写十六进制色值。缺 token 就先加到 `global.css` 和设计规范，再用。
- **动效脚本**：放 `src/scripts/`，一个效果一个文件，在 `astro:page-load` 里初始化，因为启用了 ClientRouter，页面切换不会重新执行普通脚本。
- **reduced-motion**：每个动效都要处理 `prefers-reduced-motion`，判断统一用 `src/scripts/env.ts` 里的工具函数。
- **只动合成属性**：`transform`、`opacity`、`filter`、`clip-path`。
- **图标**：内联 SVG，不引图标库。
- **依赖**：不新增 npm 依赖，确实需要时先说明理由。
- **文案**：全站中文。不放手机号，不写收益率和返佣层级之类的业务数字。

## 内容维护

- 新文章：在 `src/content/blog/` 加 md，frontmatter 见 `content.config.ts`
- 新项目：在 `src/content/projects/` 加 md，`order` 越小越靠前，`featured: true` 的会上首页
- 项目内容要和简历保持一致，简历改了这里跟着改

## 验收

改完页面用 agent-browser 在真实浏览器里截图检查，桌面 1440 和手机 375 两个宽度，深色和浅色各一遍。用完执行 `agent-browser close`。
