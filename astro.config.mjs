import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://stelladream.vercel.app',
  devToolbar: { enabled: false },
  vite: {
    build: {
      // 保留传统的 max-width 媒体查询写法，避免旧版手机浏览器不认识范围语法而丢失响应式布局
      cssTarget: ['chrome80', 'safari13', 'firefox78', 'edge88'],
    },
  },
});