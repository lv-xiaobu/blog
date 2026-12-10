// @ts-check
import { defineConfig } from 'astro/config';

import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://lv-xiaobu.github.io',
  base: '/blog',
  integrations: [mdx(), sitemap()],
  // 关掉开发时页面底部的 Astro 悬浮工具栏
  devToolbar: { enabled: false },

  vite: {
    plugins: [tailwindcss()]
  }
});