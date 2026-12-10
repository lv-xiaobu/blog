// @ts-check
import { defineConfig } from 'astro/config';

import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // TODO: 定了域名后改成真实地址
  site: 'https://example.com',
  integrations: [mdx(), sitemap()],
  // 关掉开发时页面底部的 Astro 悬浮工具栏
  devToolbar: { enabled: false },

  vite: {
    plugins: [tailwindcss()]
  }
});