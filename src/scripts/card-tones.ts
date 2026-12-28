const TONES = ['blue', 'teal', 'amber', 'rose'] as const;
type Tone = (typeof TONES)[number];

const shuffle = <T,>(list: T[]): T[] => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

const pickTone = (): Tone => TONES[Math.floor(Math.random() * TONES.length)];

// 卡片较多时保持四种色系数量均衡（如 8 张卡片每色各 2 张）
const balancedTones = (count: number): Tone[] => {
  const pool: Tone[] = [];
  while (pool.length < count) pool.push(...shuffle([...TONES]));
  return shuffle(pool.slice(0, count));
};

// 卡片较少时（首页 4 张精选）每张独立随机，组合更多样；最多允许同一色出现 2 次，避免整排撞色
const randomTones = (count: number): Tone[] => {
  if (count > 4) return balancedTones(count);
  for (let attempt = 0; attempt < 30; attempt++) {
    const picks = Array.from({ length: count }, pickTone);
    if (Object.values(picks.reduce<Record<string, number>>((acc, t) => ((acc[t] = (acc[t] || 0) + 1), acc), {})).every((n) => n <= 2)) {
      return picks;
    }
  }
  return balancedTones(count);
};

// 每次进入页面（含刷新）都给卡片重新分配配色；若整组颜色碰巧与上次完全相同则重抽
const randomizeCardTones = () => {
  const grids = document.querySelectorAll<HTMLElement>('.project-grid');
  grids.forEach((grid, gridIndex) => {
    const cards = Array.from(grid.querySelectorAll<HTMLElement>('.project-card'));
    if (!cards.length) return;

    const key = `sd-card-tones:${location.pathname}:${gridIndex}`;
    let previous: string | null = null;
    try {
      previous = sessionStorage.getItem(key);
    } catch {}

    let picks = randomTones(cards.length);
    for (let attempt = 0; attempt < 10 && previous && JSON.stringify(picks) === previous; attempt++) {
      picks = randomTones(cards.length);
    }
    try {
      sessionStorage.setItem(key, JSON.stringify(picks));
    } catch {}

    cards.forEach((card, i) => {
      card.dataset.tone = picks[i];
    });
  });
};

const toneWindow = window as unknown as { __sdToneBound?: boolean };

if (!toneWindow.__sdToneBound) {
  toneWindow.__sdToneBound = true;

  let lastRunKey = '';
  let lastRunAt = 0;
  const run = () => {
    const key = location.pathname + location.search;
    const now = Date.now();
    // 同一次加载里可能同时触发 DOMContentLoaded 与 astro:page-load，只执行一次
    if (key === lastRunKey && now - lastRunAt < 150) return;
    lastRunKey = key;
    lastRunAt = now;
    randomizeCardTones();
  };

  document.addEventListener('astro:page-load', run);
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    lastRunKey = '';
    run();
  });
  if (document.readyState !== 'loading') run();
  else document.addEventListener('DOMContentLoaded', run);
}