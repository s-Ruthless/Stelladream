# Stelladream · 梦繁星

个人网站与项目作品集，基于 Astro 7 自建主题。站点地址：[https://moeao.cn](https://moeao.cn)。

## 功能特性

- 首页 Canvas 星空、银河与自转 3D 星球背景，桌面端两屏滚动吸附
- 项目列表与 Markdown 项目详情页，支持文章目录、多图拼贴布局与图片灯箱
- 构建时生成静态搜索索引，支持站内搜索（`Ctrl / ⌘ K` 或 `/` 打开）
- 浅色 / 深色两种主题模式，默认深色并记住访客选择
- 自定义 404 页面、响应式移动端适配
- SEO：canonical、Open Graph、Twitter Card、JSON-LD 结构化数据、`sitemap.xml`、`robots.txt`
- 项目详情页 GitHub Star 徽标与页脚访问量统计

## 本地开发

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # 产物输出到 dist/
npm run preview  # 预览生产构建
```

## 目录结构

```text
src/
├─ assets/          # 需要构建处理的资源（如星球贴图）
├─ components/      # 通用 Astro 组件
├─ content/         # 只放实际 Markdown 内容
│  ├─ projects/     # 项目详情
│  └─ site-pages/   # 页面内容（固定页面 + 自定义页面）
├─ layouts/         # 页面布局
├─ lib/             # SEO 工具函数与 Markdown 渲染插件
├─ pages/           # 只放路由模板与 sitemap / robots
├─ scripts/         # 浏览器端脚本
├─ styles/          # 全局样式
├─ config.ts        # 站点配置
└─ content.config.ts # 内容集合与字段规则
public/
├─ favicon.svg      # 网站图标
└─ images/          # 分享图与内容图片
```

## 站点配置

| 要修改的内容 | 配置文件 |
| --- | --- |
| 站名、作者信息、首页文案、导航、社交链接、页脚 | `src/config.ts` |
| 关于页内容（标题、简介、联系文案、技术栈） | `src/content/site-pages/about.md` |
| 项目列表页文案（eyebrow、标题、简介） | `src/content/site-pages/project-list.md` |
| 自定义纯内容页面（标题、简介、正文，自动生成 `/<文件名>/`） | `src/content/site-pages/<文件名>.md`（模板：`src/content/site-pages/_page-template.md`） |
| 站点域名 | `src/config.ts` 的 `url`（`astro.config.mjs` 自动引用） |
| 主题默认模式（`light` 浅色 / `dark` 深色，默认 `dark`） | `src/config.ts` 的 `theme.mode` |
| 地址栏主题色 / 主题本地存储 key | `src/config.ts` 的 `theme.color`、`theme.storageKey` |
| 网站图标路径 | `src/config.ts` 的 `favicon`（文件放在 `public/favicon.svg`） |
| SEO 分享图、分享图 alt 模板与作者职位（Open Graph / Twitter / 结构化数据） | `src/config.ts` 的 `seo` |
| 底部访问量计数器（真实公共计数接口） | `src/config.ts` 的 `footer.visits` |
| 项目详情页 GitHub Star 数开关、API 地址、缓存与超时（默认开启） | `src/config.ts` 的 `githubStars`、项目 frontmatter 的 `repo` |
| 首页首屏信息标签、星球外圈文案、精选项目标题与数量 | `src/config.ts` 的 `home` |
| 面包屑首页名称 | `src/config.ts` 的 `breadcrumb.home` |
| 项目列表每页数量 | `src/config.ts` 的 `projects.perPage` |
| 站内搜索文案、结果数量、快捷键与索引地址 | `src/config.ts` 的 `search` |
| 404 页面文案与按钮 | `src/config.ts` 的 `notFound` |
| 项目内容（标题、简介、标签、链接、精选、排序） | `src/content/projects/<文件名>.md` |
| 项目字段规则（必填项、默认值） | `src/content.config.ts` |
| 主题配色（浅色 / 深色背景、文字、主色、卡片辅色、圆角、最大宽度） | `src/styles/global.css` 顶部的 `:root` 与 `:root[data-theme='dark']` |
| 项目卡片随机色板 | `src/scripts/card-tones.ts` 的 `TONES` |
| 星空 / 银河背景（星点数量、密度、配色） | `src/components/StarField.astro` |
| 3D 星球（贴图、转速、倾角、光照） | `src/scripts/planet.ts` 与贴图 `src/assets/planet-map.png` |
| 网站图标文件 | `public/favicon.svg` |
| 首页滚动吸附、导航与主题切换 | `src/components/Header.astro`、`src/scripts/motion.ts` |
| 构建命令、Node 版本 | `package.json` |
| Vercel 构建与输出目录 | `vercel.json` |

访客可通过右上角主题按钮在浅色、深色两种模式间切换，选择会保存在浏览器本地；首次访问使用 `theme.mode` 配置的默认模式。

`/sitemap.xml` 由 `src/pages/sitemap.xml.ts` 自动生成，会收录首页、项目列表、关于页、自定义页面和项目详情，并附带 `lastmod`、`changefreq`、`priority`，以及项目封面和正文截图的 `image:loc`、`image:title`、`image:caption`；新增页面或项目后无需手动维护。

## 编辑关于页

关于页正文与资料全部来自 `src/content/site-pages/about.md`，直接修改该 Markdown 文件即可：

```yaml
---
title: 关于我
eyebrow: About
description: 页面副标题，同时用于 SEO 描述
skillsTitle: 技术栈
skills: ['Rust', 'GPUI', 'TypeScript']
---

## 简介

这里写正文，支持标准 Markdown。

## 联系

底部会自动展示 GitHub / Gitee 按钮。
```

页面标题、副标题、正文、右侧技术栈都会从该文件读取；修改后刷新页面即可看到效果。

## 编辑项目列表页

项目列表页的 eyebrow、标题和简介来自 `src/content/site-pages/project-list.md`：

```yaml
---
eyebrow: Projects
title: 项目
description: 做过的桌面应用、工具和实验项目，每个项目都附有源码入口。
---
```

项目卡片、排序和分页仍由 `src/content/projects/*.md` 自动生成，不需要在列表页文件里维护项目列表。

## 新增自定义页面

在 `src/content/site-pages/` 下新建一个 `.md` 文件即可，文件名决定访问路径，例如 `friends.md` 会生成 `/friends/`，也可以建子目录如 `notes/foo.md` → `/notes/foo/`。也可以复制同目录的 `_page-template.md` 并改名为新的页面文件；以 `_` 开头的文件不会被发布。

```yaml
---
title: 页面标题
eyebrow: Page
description: 页面简介，用于页头和 SEO 描述
updated: 2026-12-29   # 可选
draft: false          # 可选，true 时不会生成页面
---

## 小标题

正文使用标准 Markdown。
```

- 页面会自动套用站点统一的页头、正文排版与页脚
- 支持标题、列表、引用、链接、代码、图片（自动带灯箱）等 Markdown 内容
- 正文图片放 `public/images/` 下，用标准 Markdown 图片语法引用
- 想在顶部导航加入口，在 `src/config.ts` 的 `nav` 中添加 `{ href: '/friends', label: '友链' }`
- `about.md` 和 `project-list.md` 是站点固定页面文件，不要用它们作为自定义页面文件名
- `_page-template.md` 是复制用模板，以 `_` 开头的 Markdown 不会被构建或生成页面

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

当 `repo` 是 GitHub 仓库地址时，项目详情页的“在 GitHub 查看”右侧会显示实时 Star 数量徽标（仅展示，不可点击），通过 GitHub API 读取仓库星数。可在 `src/config.ts` 把 `githubStars.enabled` 设为 `false` 关闭显示。

### 文章里的截图

直接使用标准 Markdown 图片语法，不需要写 HTML。把截图放到 `public/images/` 下：

```md
![通栏截图 A](/images/projects/demo/a.png "图注 A")

![通栏截图 B](/images/projects/demo/b.png "图注 B")
```

- 不用 `:::gallery` 包裹时：每张图片都按单张通栏逐张展示
- 用 `:::gallery ... :::` 包裹时：进入多图拼贴布局，每行最多 3 张，依次排满后换行（6 张为 3 + 3，7 张为 3 + 3 + 1，8 张为 3 + 3 + 2）

```md
:::gallery
![自动拼贴 A](/images/projects/demo/a.png "图注 A")

![自动拼贴 B](/images/projects/demo/b.png "图注 B")

![自动拼贴 C](/images/projects/demo/c.png "图注 C")
:::
```

- 行内按每张图片的宽高比自动分配宽度并保持等高
- 手机端统一自动改为单列排列
- 图片引号内的 `title` 会作为图注展示，没写 `title` 时使用 `alt`
- 自动补充懒加载、真实宽高和灯箱支持，无需手写 `width` / `height`

## 部署

纯静态站点，推送到 GitHub 后在 Vercel 导入仓库即可自动构建部署：框架预设 Astro，构建命令 `npm run build`，输出目录 `dist`（已写入 `vercel.json`，Vercel 会直接识别）。仓库：`https://github.com/s-Ruthless/Stelladream`。

## 开源许可证

本项目源码基于 [MIT License](./LICENSE) 开源，Copyright (c) 2026 s-Ruthless。

## 免责声明

本项目为个人作品集与技术分享站点，站内所有内容仅供参考与交流，不构成任何专业建议、商业承诺或投资建议。

站点中的项目介绍、代码示例、配置说明及外部链接均按“现状”提供，作者会尽力维护，但不保证内容的准确性、完整性、及时性或持续可用。因使用、依赖或无法使用本站内容而产生的任何直接或间接损失，作者不承担责任。

站点中提及的第三方名称、商标、Logo 及外部链接归其各自所有者所有，不代表作者与其存在隶属、合作、赞助或背书关系。站内访问量、GitHub Star 数等数据来自第三方公共服务，可能存在延迟、缓存或偏差。

若本站内容或引用的资料侵犯了你的合法权益，请通过 [GitHub](https://github.com/s-Ruthless) 联系作者，核实后会尽快处理或删除相关内容。