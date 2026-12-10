// @ts-check
import { defineConfig } from 'astro/config';

import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// 同一份代码部署两处：GitHub Pages 在子路径 /blog 下，Netlify 在根路径。
// Netlify 构建时会自带 NETLIFY 和 URL（站点地址）两个环境变量。
const onNetlify = process.env.NETLIFY === 'true';

// https://astro.build/config
export default defineConfig({
  site: onNetlify ? process.env.URL : 'https://lv-xiaobu.github.io',
  base: onNetlify ? '/' : '/blog',
  integrations: [mdx(), sitemap()],
  // 关掉开发时页面底部的 Astro 悬浮工具栏
  devToolbar: { enabled: false },

  vite: {
    plugins: [tailwindcss()]
  }
});