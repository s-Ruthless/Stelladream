# Stelladream · 梦繁星

个人网站与项目作品集，基于 Astro 7 自建主题。

## 本地开发

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # 产物输出到 dist/
npm run preview  # 预览生产构建
```

## 站点配置

站名、作者信息、首页 / 关于页 / 项目页文案、导航、社交链接与页脚统一在 `src/data/site.ts` 中维护，修改后 Header、Footer 和各页面会同步生效；站点域名在 `astro.config.mjs` 的 `site` 字段。

## 新增项目

在 `src/content/projects/` 下新建一个 `.md` 文件，例如 `my-project.md`：

```yaml
---
title: 项目名称
summary: 一句话简介
date: 2026-12-28
tags: ['Rust', 'GPUI']
cover: /images/my-project.png   # 可选，图片放 public/images/
repo: https://github.com/...
demo: https://...               # 可选
featured: true                  # 首页精选
order: 3                        # 排序，小的在前
---
```

正文用 Markdown 写在 frontmatter 后面即可，页面会自动生成于 `/projects/<文件名>`。

## 部署

纯静态站点，推送到 GitHub 后在 Vercel 导入仓库即可自动构建部署：框架预设 Astro，构建命令 `npm run build`，输出目录 `dist`（已写入 `vercel.json`，Vercel 会直接识别）。仓库：`https://github.com/s-Ruthless/Stelladream`。