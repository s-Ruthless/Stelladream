import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://stelladream.vercel.app',
  devToolbar: { enabled: false },
  vite: {
    build: {
      // 让 JS 语法也降级到旧内核可解析的范围，避免旧版手机浏览器直接报语法错误
      target: ['chrome80', 'safari13', 'firefox78', 'edge88'],
      // 保留传统的 max-width 媒体查询写法，避免旧版手机浏览器不认识范围语法而丢失响应式布局
      cssTarget: ['chrome80', 'safari13', 'firefox78', 'edge88'],
    },
  },
});