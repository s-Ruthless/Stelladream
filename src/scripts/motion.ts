import { animate, inView, scroll, stagger } from 'motion';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = (t: number) => 1 - Math.pow(1 - t, 3); // easeOutCubic

const animateClean = (
  target: Element | Element[],
  keyframes: Record<string, unknown>,
  options: { duration: number; ease: (t: number) => number; delay?: number | ((index: number) => number) | unknown; onDone?: () => void },
) => {
  const els = Array.isArray(target) ? target : [target];
  // 只在动画进行期间提升为合成层，结束后恢复 auto，避免整页常驻大量 will-change 图层拖慢滚动
  for (const el of els) (el as HTMLElement).style.willChange = 'transform, opacity';
  const { onDone, ...rest } = options;
  const controls = animate(target as HTMLElement, keyframes as never, rest as never) as {
    finished?: Promise<unknown>;
    then?: (cb: () => void) => Promise<unknown>;
  };
  const clear = () => {
    for (const el of els) (el as HTMLElement).style.willChange = 'auto';
    onDone?.();
  };
  const done = controls?.finished;
  if (done && typeof done.then === 'function') done.then(clear, clear);
  else if (typeof controls?.then === 'function') controls.then(clear);
};

const init = () => {
  const main = document.querySelector<HTMLElement>('main');
  if (!main || main.dataset.motionInit) return;
  main.dataset.motionInit = '1';

  /* 1) Hero entrance — staggered fade + slide */
  const heroItems = Array.from(main.querySelectorAll<HTMLElement>('[data-hero-item]'));
  if (heroItems.length) {
    if (reduced) {
      for (const el of heroItems) el.style.opacity = '1';
    } else {
      animateClean(
        heroItems,
        { opacity: [0, 1], y: [24, 0] },
        { duration: 0.7, delay: stagger(0.09, { startDelay: 0.05 }), ease: EASE },
      );
    }
  }

  /* 2) Reveal groups (project grids) — staggered cards */
  const grids = Array.from(main.querySelectorAll<HTMLElement>('[data-reveal-grid]'));
  for (const grid of grids) {
    const items = Array.from(grid.querySelectorAll<HTMLElement>('[data-reveal-item]'));
    if (!items.length) continue;
    if (reduced) {
      for (const el of items) el.style.opacity = '1';
      continue;
    }
    inView(
      grid,
      () => {
        if (grid.dataset.revealed) return;
        grid.dataset.revealed = '1';
        // 吸附落点后卡片更快就位：位移更短、间隔更小，减少“滑到位后还在飘”的拖沓感
        animateClean(
          items,
          { opacity: [0, 1], y: [14, 0] },
          { duration: 0.48, delay: stagger(0.055), ease: EASE },
        );
      },
      { amount: 0.08 },
    );
  }

  /* 3) Single scroll reveals */
  const reveals = Array.from(main.querySelectorAll<HTMLElement>('[data-reveal]'));
  for (const el of reveals) {
    if (reduced) {
      el.style.opacity = '1';
      continue;
    }
    inView(
      el,
      () => {
        if (el.dataset.revealed) return;
        el.dataset.revealed = '1';
        animateClean(el, { opacity: [0, 1], y: [14, 0] }, { duration: 0.5, ease: EASE });
      },
      { amount: 0.12 },
    );
  }

  const compactHero = window.matchMedia('(max-width: 920px)').matches;

  /* 4) Ambient + scroll-linked motion */
  if (!reduced) {
    const hero = main.querySelector<HTMLElement>('.hero');
    const emblem = main.querySelector<HTMLElement>('.emblem');
    const core = main.querySelector<HTMLElement>('.emblem-core');
    const copy = main.querySelector<HTMLElement>('.hero-copy');

    // floating emblem core
    if (core) {
      animate(core, { y: [0, -7, 0], scale: [1, 1.02, 1] }, { duration: 6, repeat: Infinity, ease: 'easeInOut' });
    }

    // hero leaves the viewport with a parallax
    // 手机端星球与信息条纵向排列，向下视差会追平并压到下方分隔线，因此仅在桌面网格启用
    if (hero && emblem && !compactHero) {
      scroll(animate(emblem, { y: [0, 70], opacity: [1, 0.15] }), {
        target: hero,
        offset: ['start 30%', 'end start'],
      });
    }

    // interactive 3D tilt for the emblem (follows the cursor)
    // 仅在首屏可见、且指针在动时运行 rAF；指针静止或滚出首屏后自动停掉，不空转拖慢滚动
    const scene = main.querySelector<HTMLElement>('.emblem-scene');
    if (hero && emblem && scene) {
      let tx = 0;
      let ty = 0;
      let cx = 0;
      let cy = 0;
      let tiltFrame = 0;
      let heroVisible = true;

      const applyTilt = () => {
        scene.style.transform = `rotateX(${cx.toFixed(2)}deg) rotateY(${cy.toFixed(2)}deg)`;
      };

      const tiltStep = () => {
        tiltFrame = 0;
        cx += (tx - cx) * 0.12;
        cy += (ty - cy) * 0.12;
        const settled = Math.abs(tx - cx) < 0.01 && Math.abs(ty - cy) < 0.01;
        if (settled) {
          cx = tx;
          cy = ty;
        }
        applyTilt();
        if (!settled && heroVisible) tiltFrame = requestAnimationFrame(tiltStep);
      };

      const requestTilt = () => {
        if (!tiltFrame && heroVisible) tiltFrame = requestAnimationFrame(tiltStep);
      };

      window.addEventListener(
        'pointermove',
        (e) => {
          if (!heroVisible) return;
          const rect = emblem.getBoundingClientRect();
          const nx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
          const ny = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
          const nextTy = Math.max(-1, Math.min(1, nx)) * 6;
          const nextTx = -Math.max(-1, Math.min(1, ny)) * 6;
          if (Math.abs(nextTx - tx) < 0.05 && Math.abs(nextTy - ty) < 0.05) return;
          ty = nextTy;
          tx = nextTx;
          requestTilt();
        },
        { passive: true },
      );

      const heroObserver = new IntersectionObserver(
        ([entry]) => {
          heroVisible = entry.isIntersecting;
          if (!heroVisible && tiltFrame) {
            cancelAnimationFrame(tiltFrame);
            tiltFrame = 0;
          }
        },
        { threshold: 0.01 },
      );
      heroObserver.observe(hero);
    }
    if (hero && copy && !compactHero) {
      scroll(animate(copy, { y: [0, -26], opacity: [1, 0.35] }), {
        target: hero,
        offset: ['start 35%', 'end start'],
      });
    }

    // cursor spotlight on project cards
    for (const card of Array.from(main.querySelectorAll<HTMLElement>('.project-card'))) {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      });
    }
  }
};

declare global {
  interface Window {
    __sdMotionBound?: boolean;
  }
}

const revealAllFallback = () => {
  const els = document.querySelectorAll<HTMLElement>('[data-hero-item], [data-reveal-item], [data-reveal]');
  for (const el of els) {
    el.style.opacity = '1';
    el.style.transform = 'none';
  }
};

const bootMotion = () => {
  // 动画库在旧内核异常时兜底显示所有内容，避免首屏元素停留在透明状态
  try {
    init();
  } catch {
    revealAllFallback();
  }
};

if (!window.__sdMotionBound) {
  window.__sdMotionBound = true;
  document.addEventListener('astro:page-load', bootMotion);
  if (document.readyState !== 'loading') bootMotion();
  else document.addEventListener('DOMContentLoaded', bootMotion);
}