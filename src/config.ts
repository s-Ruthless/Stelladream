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
  /** 站点正式域名：统一供 astro.config、canonical、sitemap、分享图与结构化数据使用 */
  url: 'https://moeao.cn',
  /** 站点图标路径（放在 public/ 下） */
  favicon: '/favicon.svg',
  theme: {
    /** 默认主题模式：'light' 浅色；'dark' 深色；'system' 跟随系统 */
    mode: 'dark' as ThemeMode,
    /** 浏览器地址栏 / 移动端状态栏主题色 */
    color: '#0a0c11',
    /** 本地存储主题模式的 key */
    storageKey: 'stelladream-theme',
  },
  seo: {
    /** 默认社交分享图（建议 1200×630，放在 public/images/ 下） */
    defaultImage: '/images/og-image.png',
    defaultImageWidth: 1200,
    defaultImageHeight: 630,
    /** 默认分享图 alt 模板，{title} 会替换为页面标题 */
    defaultImageAlt: '{title} 预览图',
    /** 作者职位，用于 Person 结构化数据 */
    jobTitle: '医院 IT 运维 / 全栈开发者',
  },
  githubStars: {
    /** 项目详情页显示 GitHub 仓库实时星数（默认开启） */
    enabled: true,
    /** GitHub API 基地址 */
    apiBase: 'https://api.github.com',
    /** sessionStorage 缓存 key 前缀 */
    cachePrefix: 'stelladream:github-stars:',
    /** 星数缓存时间（毫秒） */
    cacheTtlMs: 5 * 60 * 1000,
    /** 请求超时时间（毫秒） */
    requestTimeoutMs: 8000,
  },
  projects: {
    /** 项目列表页每页展示数量 */
    perPage: 8,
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
  search: {
    /** 顶部搜索按钮与搜索面板文案 */
    label: '搜索',
    dialogLabel: '站内搜索',
    eyebrow: 'Search',
    placeholder: '搜索项目、页面与关键词…',
    clearLabel: '清空搜索',
    closeLabel: '关闭搜索',
    loading: '正在加载搜索内容…',
    emptyTitle: '想找点什么？',
    emptyHint: '可以搜索项目名称、技术栈、正文标题与页面内容。',
    groups: {
      project: '项目',
      page: '页面',
    },
    noResultsTitle: '没有找到相关内容',
    noResultsHint: '换个关键词试试，比如 Rust、SSH 或 Astro。',
    errorTitle: '搜索内容加载失败',
    errorHint: '请刷新页面后重试。',
    resultUnit: '条结果',
    shortcuts: {
      select: '选择',
      open: '打开',
      close: '关闭',
      hint: 'Ctrl / ⌘ K 打开',
    },
    /** 构建时生成的静态搜索索引地址 */
    indexUrl: '/search-index.json',
    /** 单次最多展示的结果数量 */
    maxResults: 8,
    /** Ctrl / Cmd + 该键打开搜索 */
    shortcutKey: 'k',
  },
  breadcrumb: {
    /** 面包屑中的首页名称 */
    home: '首页',
  },
  footer: {
    note: 'Dream in stars — 记录代码与作品',
    visits: {
      label: '访问量',
      /** 真实访问量计数接口（Abacus 公共计数器），每次页面访问 +1 */
      endpoint: 'https://abacus.jasoncameron.dev/hit/stelladream/site-visits',
    },
  },
  home: {
    /** 首页精选项目最多展示数量 */
    featuredLimit: 4,
    /** 首页星球外圈环绕文字 */
    emblemTagline: 'DREAM IN STARS',
    heroMeta: {
      location: '所在',
      focus: '关注',
      stack: '技术栈',
      projects: '项目精选',
      projectsAriaLabel: '向下滚动查看精选项目',
    },
    cta: { label: '查看项目', href: '/projects' },
    projectsLabel: 'Projects',
    projectsTitle: '精选项目',
    projectsMore: '全部项目',
    contactKicker: 'Contact',
    contactTitle: '想聊聊？',
    contactText: '项目合作、技术交流或者只是打个招呼，都欢迎通过 GitHub 找到我。',
    contactCta: '在 GitHub 上找我',
  },
  notFound: {
    documentTitle: '页面未找到',
    eyebrow: 'Error · 404',
    code: '404',
    title: '这颗星不在星图里',
    description: '页面可能已经移动、删除，或者链接写错了。回到主轨道，继续看看别的内容吧。',
    primary: { label: '返回首页', href: '/' },
    visualCaption: 'LOST COORDINATE · 未知坐标',
  },
} as const;