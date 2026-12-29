import { site } from '../config';

const {
  apiBase: GITHUB_API_BASE,
  cachePrefix: CACHE_PREFIX,
  cacheTtlMs: CACHE_TTL,
  requestTimeoutMs: REQUEST_TIMEOUT,
} = site.githubStars;

interface CachedStars {
  count: number;
  at: number;
}

const readCache = (repo: string): number | null => {
  try {
    const raw = sessionStorage.getItem(`${CACHE_PREFIX}${repo}`);
    if (!raw) return null;
    const cached = JSON.parse(raw) as CachedStars;
    if (!Number.isFinite(cached?.count) || Date.now() - cached.at > CACHE_TTL) return null;
    return cached.count;
  } catch {
    return null;
  }
};

const writeCache = (repo: string, count: number) => {
  try {
    const payload: CachedStars = { count, at: Date.now() };
    sessionStorage.setItem(`${CACHE_PREFIX}${repo}`, JSON.stringify(payload));
  } catch {
    // 隐私模式或存储不可用时忽略缓存
  }
};

const fetchStars = async (repo: string, signal: AbortSignal): Promise<number> => {
  const response = await fetch(`${GITHUB_API_BASE}/repos/${repo}`, {
    headers: { Accept: 'application/vnd.github+json' },
    cache: 'no-store',
    signal,
  });
  if (!response.ok) throw new Error(`GitHub API ${response.status}`);
  const data = (await response.json()) as { stargazers_count?: unknown };
  const count = Number(data?.stargazers_count);
  if (!Number.isInteger(count) || count < 0) throw new Error('Invalid stargazers_count');
  return count;
};

const initGithubStars = () => {
  document.querySelectorAll<HTMLElement>('[data-github-stars]').forEach((el) => {
    if (el.dataset.starsReady === '1') return;
    const repo = el.dataset.repo;
    if (!repo) return;
    el.dataset.starsReady = '1';

    const countEl = el.querySelector<HTMLElement>('[data-github-stars-count]');
    const apply = (count: number) => {
      if (!countEl) return;
      countEl.textContent = count.toLocaleString(site.lang);
      el.setAttribute('aria-label', `GitHub Stars ${count}`);
      el.hidden = false;
    };

    const cached = readCache(repo);
    if (cached !== null) apply(cached);

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
    fetchStars(repo, controller.signal)
      .then((count) => {
        writeCache(repo, count);
        apply(count);
      })
      .catch(() => {
        // GitHub API 限流或不可用时保留已有缓存；没有缓存则隐藏星数徽标
      })
      .finally(() => window.clearTimeout(timer));
  });
};

document.addEventListener('astro:page-load', initGithubStars);
if (document.readyState !== 'loading') initGithubStars();
else document.addEventListener('DOMContentLoaded', initGithubStars);
