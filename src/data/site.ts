export type ThemeMode = 'light' | 'dark' | 'system';

/**
 * 全站统一配置文件：站名、主题模式、作者信息、首页 / 关于页 / 项目页文案、导航与页脚。
 * 改这里即可同步到 Header、Footer、首页、关于页等所有位置。
 */
export const site = {
  name: 'Stelladream',
  nameZh: '梦繁星',
  title: 'Stelladream · 梦繁星',
  description: 'Stelladream（梦繁星）— 个人项目与技术作品集。',
  lang: 'zh-CN',
  theme: {
    /** 默认主题模式：'light' 浅色；'dark' 深色；'system' 跟随系统 */
    mode: 'light' as ThemeMode,
  },
  seo: {
    /** 默认社交分享图（建议 1200×630，放在 public/ 下） */
    defaultImage: '/og-image.png',
    defaultImageWidth: 1200,
    defaultImageHeight: 630,
    /** 作者职位，用于 Person 结构化数据 */
    jobTitle: '医院 IT 运维 / 全栈开发者',
  },
  githubStars: {
    /** 项目详情页显示 GitHub 仓库实时星数（默认开启） */
    enabled: true,
  },
  author: {
    name: 's-Ruthless',
    greeting: '你好，我是',
    /** 首页简介：hl 为 true 的片段会用强调色高亮 */
    tagline: [
      { text: '医院 IT 运维 / 全栈开发者，喜欢用 ' },
      { text: 'Rust', hl: true },
      { text: ' 写桌面工具。这里收录我做过的' },
      { text: '项目', hl: true },
      { text: '、写过的代码和踩过的坑。' },
    ],
    location: '中国 · 上海',
    focus: '桌面工具 · 运维自动化',
    stack: 'Rust · GPUI · Linux',
  },
  links: {
    github: 'https://github.com/s-Ruthless',
    gitee: 'https://gitee.com/s-Ruthless',
  },
  nav: [
    { href: '/', label: '首页' },
    { href: '/projects', label: '项目' },
    { href: '/about', label: '关于' },
  ],
  footer: {
    note: 'Dream in stars — 记录代码与作品',
    visits: {
      label: '访问量',
      /** 真实访问量计数接口（Abacus 公共计数器），每次页面访问 +1 */
      endpoint: 'https://abacus.jasoncameron.dev/hit/stelladream/site-visits',
    },
  },
  home: {
    cta: { label: '查看项目', href: '/projects' },
    projectsLabel: 'Projects',
    projectsTitle: '精选项目',
    projectsMore: '全部项目',
    contactKicker: 'Contact',
    contactTitle: '想聊聊？',
    contactText: '项目合作、技术交流或者只是打个招呼，都欢迎通过 GitHub 找到我。',
    contactCta: '在 GitHub 上找我',
  },
  about: {
    eyebrow: 'About',
    title: '关于我',
    description: '医院 IT 运维 / 全栈开发者，专注内网系统运维与桌面工具开发。',
    intro:
      '日常负责多家医院内网系统、服务器、数据库的运维与开发；业余时间写一些 Rust + GPUI 的桌面小工具，比如 Stars TermAI 和 Ops Tools。',
    contactText: '项目合作、技术交流或者只是打个招呼，都欢迎通过下面的方式找到我。',
    skillsTitle: '技术栈',
    skills: ['Rust', 'GPUI', 'Windows 桌面应用', 'TypeScript', 'Astro', 'SQL', 'Linux', 'SSH', '数据库'],
  },
  projectsPage: {
    eyebrow: 'Projects',
    title: '项目',
    description: '做过的桌面应用、工具和实验项目，每个项目都附有源码入口。',
  },
} as const;