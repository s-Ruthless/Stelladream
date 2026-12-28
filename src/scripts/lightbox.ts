interface LightboxItem {
  src: string;
  alt: string;
  caption: string;
  width: string | null;
  height: string | null;
}

let lightbox: HTMLDivElement | null = null;
let lightboxImg: HTMLImageElement | null = null;
let lightboxCaptionWrap: HTMLElement | null = null;
let lightboxCaption: HTMLElement | null = null;
let lightboxCount: HTMLElement | null = null;
let lightboxClose: HTMLButtonElement | null = null;
let lightboxPrev: HTMLButtonElement | null = null;
let lightboxNext: HTMLButtonElement | null = null;

let items: LightboxItem[] = [];
let currentIndex = 0;
let lastFocus: HTMLElement | null = null;
let closeTimer = 0;
let touchStartX = 0;
let touchStartY = 0;

const articleImages = () =>
  Array.from(document.querySelectorAll<HTMLImageElement>('.article .prose img'));

const collectItems = (): LightboxItem[] =>
  articleImages().map((img) => {
    const figure = img.closest('figure');
    const figcaption = figure ? figure.querySelector('figcaption') : null;
    const caption = (figcaption?.textContent || img.alt || '').trim();
    return {
      src: img.currentSrc || img.src,
      alt: img.alt || caption,
      caption,
      width: img.getAttribute('width'),
      height: img.getAttribute('height'),
    };
  });

const isOpen = () =>
  Boolean(lightbox && lightbox.isConnected && !lightbox.hidden && lightbox.classList.contains('is-open'));

const ensureLightbox = () => {
  if (lightbox && lightbox.isConnected) return;

  lightbox = document.createElement('div');
  lightbox.className = 'lightbox';
  lightbox.hidden = true;
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-label', '图片预览');
  lightbox.innerHTML = `
    <button type="button" class="lightbox-close" aria-label="关闭图片预览">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
    <button type="button" class="lightbox-nav lightbox-prev" aria-label="上一张图片">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </button>
    <figure class="lightbox-figure">
      <img class="lightbox-img" alt="" />
      <figcaption class="lightbox-caption">
        <span class="lightbox-caption-text"></span>
        <span class="lightbox-count" aria-hidden="true"></span>
      </figcaption>
    </figure>
    <button type="button" class="lightbox-nav lightbox-next" aria-label="下一张图片">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M9 5l7 7-7 7" />
      </svg>
    </button>
  `;
  document.body.appendChild(lightbox);

  lightboxImg = lightbox.querySelector<HTMLImageElement>('.lightbox-img');
  lightboxCaptionWrap = lightbox.querySelector<HTMLElement>('.lightbox-caption');
  lightboxCaption = lightbox.querySelector<HTMLElement>('.lightbox-caption-text');
  lightboxCount = lightbox.querySelector<HTMLElement>('.lightbox-count');
  lightboxClose = lightbox.querySelector<HTMLButtonElement>('.lightbox-close');
  lightboxPrev = lightbox.querySelector<HTMLButtonElement>('.lightbox-prev');
  lightboxNext = lightbox.querySelector<HTMLButtonElement>('.lightbox-next');

  const lb = lightbox;

  lb.addEventListener('click', (event) => {
    if (event.target === lb) closeLightbox();
  });

  lightboxClose?.addEventListener('click', closeLightbox);
  lightboxPrev?.addEventListener('click', () => stepLightbox(-1));
  lightboxNext?.addEventListener('click', () => stepLightbox(1));

  lb.addEventListener(
    'touchstart',
    (event) => {
      if (event.touches.length !== 1) return;
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
    },
    { passive: true },
  );

  lb.addEventListener(
    'touchend',
    (event) => {
      if (event.changedTouches.length !== 1 || items.length <= 1) return;
      const dx = event.changedTouches[0].clientX - touchStartX;
      const dy = event.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;
      stepLightbox(dx < 0 ? 1 : -1);
    },
    { passive: true },
  );
};

const renderLightbox = () => {
  if (!lightbox || !lightboxImg || !lightboxCaption || !lightboxCaptionWrap || !lightboxCount) return;
  const item = items[currentIndex];
  if (!item) return;

  if (item.width && item.height) {
    lightboxImg.setAttribute('width', item.width);
    lightboxImg.setAttribute('height', item.height);
  } else {
    lightboxImg.removeAttribute('width');
    lightboxImg.removeAttribute('height');
  }
  lightboxImg.src = item.src;
  lightboxImg.alt = item.alt;

  lightboxCaption.textContent = item.caption;
  lightboxCaption.hidden = !item.caption;
  lightboxCount.textContent = items.length > 1 ? `${currentIndex + 1} / ${items.length}` : '';
  lightboxCaptionWrap.hidden = !item.caption && items.length <= 1;
  if (lightboxPrev) lightboxPrev.hidden = items.length <= 1;
  if (lightboxNext) lightboxNext.hidden = items.length <= 1;
};

const preloadNeighbors = () => {
  if (items.length <= 1) return;
  const total = items.length;
  for (const offset of [1, -1]) {
    const item = items[(currentIndex + offset + total) % total];
    if (!item) continue;
    const preload = new Image();
    preload.src = item.src;
  }
};

const stepLightbox = (delta: number) => {
  if (!isOpen() || items.length <= 1) return;
  currentIndex = (currentIndex + delta + items.length) % items.length;
  renderLightbox();
  preloadNeighbors();
};

const openLightbox = (startIndex: number, trigger?: HTMLElement | null) => {
  ensureLightbox();
  items = collectItems();
  if (!lightbox || !items.length) return;

  currentIndex = Math.max(0, Math.min(items.length - 1, startIndex));
  lastFocus = trigger || (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  if (closeTimer) {
    window.clearTimeout(closeTimer);
    closeTimer = 0;
  }

  renderLightbox();
  lightbox.hidden = false;
  document.documentElement.classList.add('lightbox-open');
  document.body.classList.add('lightbox-open');
  // 强制一次布局，让打开过渡从初始状态开始
  void lightbox.offsetWidth;
  lightbox.classList.add('is-open');
  lightboxClose?.focus({ preventScroll: true });
  preloadNeighbors();
};

const closeLightbox = () => {
  if (!lightbox || lightbox.hidden) return;
  const lb = lightbox;
  lb.classList.remove('is-open');
  document.documentElement.classList.remove('lightbox-open');
  document.body.classList.remove('lightbox-open');

  if (closeTimer) window.clearTimeout(closeTimer);
  closeTimer = window.setTimeout(() => {
    closeTimer = 0;
    if (lightbox === lb && !lb.classList.contains('is-open')) lb.hidden = true;
  }, 180);

  const target = lastFocus;
  lastFocus = null;
  if (target && document.contains(target)) {
    target.focus({ preventScroll: true });
  }
};

const openFromImage = (img: HTMLImageElement) => {
  const imgs = articleImages();
  const index = imgs.indexOf(img);
  if (index < 0) return;
  openLightbox(index, img);
};

const enhanceArticleImages = () => {
  for (const img of articleImages()) {
    if (img.dataset.lightboxReady === '1') continue;
    img.dataset.lightboxReady = '1';
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-haspopup', 'dialog');
    img.setAttribute('aria-label', `查看大图：${img.alt || '项目截图'}`);
  }
};

const toneWindow = window as unknown as { __sdLightboxBound?: boolean };

if (!toneWindow.__sdLightboxBound) {
  toneWindow.__sdLightboxBound = true;

  document.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    if (!target || typeof target.closest !== 'function') return;
    const img = target.closest('.article .prose img') as HTMLImageElement | null;
    if (!img) return;
    event.preventDefault();
    openFromImage(img);
  });

  document.addEventListener('keydown', (event) => {
    if (isOpen()) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepLightbox(-1);
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepLightbox(1);
        return;
      }
      if (event.key === 'Tab') {
        const focusables = [lightboxClose, lightboxPrev, lightboxNext].filter(
          (btn): btn is HTMLButtonElement => Boolean(btn && !btn.hidden),
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
      return;
    }

    const target = event.target as HTMLElement | null;
    if (!target || target.tagName !== 'IMG') return;
    if (!target.closest('.article .prose')) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    openFromImage(target as HTMLImageElement);
  });

  document.addEventListener('astro:page-load', enhanceArticleImages);
  document.addEventListener('astro:after-swap', () => {
    document.documentElement.classList.remove('lightbox-open');
    document.body.classList.remove('lightbox-open');
    if (lightbox && lightbox.isConnected) lightbox.hidden = true;
    lightbox = null;
  });
  if (document.readyState !== 'loading') enhanceArticleImages();
  else document.addEventListener('DOMContentLoaded', enhanceArticleImages);
}

export {};