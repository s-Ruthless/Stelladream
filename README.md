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

| 要修改的内容 | 配置文件 |
| --- | --- |
| 站名、作者信息、首页 / 关于页 / 项目页文案、导航、社交链接、页脚 | `src/data/site.ts` |
| 站点域名 | `astro.config.mjs` 的 `site` |
| 项目内容（标题、简介、标签、链接、精选、排序） | `src/content/projects/<文件名>.md` |
| 项目字段规则（必填项、默认值） | `src/content.config.ts` |
| 主题配色（浅色 / 深色背景、文字、主色、卡片辅色、圆角、最大宽度） | `src/styles/global.css` 顶部的 `:root` 与 `:root[data-theme='dark']` |
| 项目卡片随机色板 | `src/scripts/card-tones.ts` 的 `TONES` |
| 星空 / 银河背景（星点数量、密度、配色） | `src/components/StarField.astro` |
| 3D 星球（贴图、转速、倾角、光照） | `src/scripts/planet.ts` 与贴图 `src/assets/planet-map.png` |
| 网站图标 | `public/favicon.svg` |
| 首页滚动吸附、导航与主题切换 | `src/components/Header.astro`、`src/scripts/motion.ts` |
| 构建命令、Node 版本 | `package.json` |
| Vercel 构建与输出目录 | `vercel.json` |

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

### 文章里的截图

直接使用标准 Markdown 图片语法，不需要写 HTML。把截图放到 `public/images/` 下，然后连续写图片段落：

```md
![Stars TermAI 多会话 SSH 终端界面](/images/projects/stars-term-ai/terminal.png "多会话 SSH 终端：主机分组列表、会话页签与真实终端交互")

![Stars TermAI 状态监控界面](/images/projects/stars-term-ai/monitor.png "状态监控：实时查看 CPU、内存、磁盘、网络与高占用进程")
```

默认按图片数量自动选择布局：单张通栏，多张按 `2 / 3 / 2` 的行节奏拼贴。也可以用 `gallery` 容器指令在 Markdown 里显式指定某组截图的模式：

```md
:::gallery{mosaic}
![截图 A](/images/projects/demo/a.png "图注 A")

![截图 B](/images/projects/demo/b.png "图注 B")
:::

:::gallery{single}
![截图 C](/images/projects/demo/c.png "图注 C")

![截图 D](/images/projects/demo/d.png "图注 D")
:::
```

- `:::gallery{single}`：组内每张图片逐张通栏展示
- `:::gallery{mosaic}`：组内图片按行拼贴；即使只有一张也自动通栏
- 也支持 `:::gallery{mode=single}`、`:::gallery{mode=mosaic}`、`:::gallery{mode=auto}`
- 不写容器指令时默认 `auto`：单张通栏，多张拼贴
- 手机端统一自动改为单列排列
- 图片引号内的 `title` 会作为图注展示，没写 `title` 时使用 `alt`
- 自动补充懒加载、真实宽高和灯箱支持，无需手写 `width` / `height`
- 不同截图组之间插入正文、标题或分别使用容器指令即可断开分组

## 部署

纯静态站点，推送到 GitHub 后在 Vercel 导入仓库即可自动构建部署：框架预设 Astro，构建命令 `npm run build`，输出目录 `dist`（已写入 `vercel.json`，Vercel 会直接识别）。仓库：`https://github.com/s-Ruthless/Stelladream`。