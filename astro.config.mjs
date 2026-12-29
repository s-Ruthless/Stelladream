import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import shotGridPlugin, { galleryDirectivePlugin } from './src/lib/satteri-shot-grid.mjs';
import { site } from './src/config.ts';

// https://astro.build/config
export default defineConfig({
  site: site.url,
  devToolbar: { enabled: false },
  markdown: {
    // 标准 Markdown 图片在渲染层自动生成截图布局；支持 :::gallery{...} 显式指定模式
    processor: satteri({
      features: { directive: true },
      mdastPlugins: [galleryDirectivePlugin],
      hastPlugins: [shotGridPlugin],
    }),
  },
  vite: {
    build: {
      // 让 JS 语法也降级到旧内核可解析的范围，避免旧版手机浏览器直接报语法错误
      target: ['chrome80', 'safari13', 'firefox78', 'edge88'],
      // 保留传统的 max-width 媒体查询写法，避免旧版手机浏览器不认识范围语法而丢失响应式布局
      cssTarget: ['chrome80', 'safari13', 'firefox78', 'edge88'],
    },
  },
});