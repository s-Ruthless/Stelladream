const TONES = ['blue', 'teal', 'amber', 'rose'] as const;

const shuffle = <T,>(list: T[]): T[] => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};

// 每次进入页面（含刷新）都给卡片重新分配配色：四种色系数量均衡，但落点随机
const randomizeCardTones = () => {
  const grids = document.querySelectorAll<HTMLElement>('.project-grid');
  for (const grid of grids) {
    const cards = Array.from(grid.querySelectorAll<HTMLElement>('.project-card'));
    if (!cards.length) continue;
    const pool: string[] = [];
    while (pool.length < cards.length) pool.push(...shuffle([...TONES]));
    const picks = shuffle(pool.slice(0, cards.length));
    cards.forEach((card, i) => {
      card.dataset.tone = picks[i];
    });
  }
};

const toneWindow = window as unknown as { __sdToneBound?: boolean };

if (!toneWindow.__sdToneBound) {
  toneWindow.__sdToneBound = true;
  document.addEventListener('astro:page-load', randomizeCardTones);
  if (document.readyState !== 'loading') randomizeCardTones();
  else document.addEventListener('DOMContentLoaded', randomizeCardTones);
}