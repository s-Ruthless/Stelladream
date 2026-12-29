interface LightboxItem {
  src: string;
  alt: string;
  caption: string;
  width: string | null;
  height: string | null;
  naturalWidth: number;
  naturalHeight: number;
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

const MIN_ZOOM = 0.5;
const DEFAULT_ZOOM = 1;
const MAX_ZOOM = 4;
let zoom = 1;
let panX = 0;
let panY = 0;
let dragging = false;
let dragStartX = 0;
let dragStartY = 0;
let dragOriginX = 0;
let dragOriginY = 0;

const clampValue = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

let currentNaturalWidth = 0;
let currentNaturalHeight = 0;

const applyNativePixelCap = () => {
  if (!lightboxImg) return;
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const width = currentNaturalWidth || lightboxImg.naturalWidth;
  const height = currentNaturalHeight || lightboxImg.naturalHeight;
  if (!width || !height) {
    lightboxImg.style.removeProperty('--lb-native-max-w');
    lightboxImg.style.removeProperty('--lb-native-max-h');
    return;
  }
  lightboxImg.style.setProperty('--lb-native-max-w', `${width / dpr}px`);
  lightboxImg.style.setProperty('--lb-native-max-h', `${height / dpr}px`);
};

const handleLightboxResize = () => {
  if (!isOpen()) return;
  applyNativePixelCap();
  const metrics = getZoomMetrics();
  if (!metrics) return;
  const clamped = clampPan(zoom, panX, panY, metrics);
  panX = clamped.x;
  panY = clamped.y;
  applyZoom();
};

const getZoomMetrics = () => {
  if (!lightboxImg) return null;
  const rect = lightboxImg.getBoundingClientRect();
  return {
    baseWidth: lightboxImg.offsetWidth,
    baseHeight: lightboxImg.offsetHeight,
    baseCenterX: rect.left + rect.width / 2 - panX,
    baseCenterY: rect.top + rect.height / 2 - panY,
  };
};

type ZoomMetrics = NonNullable<ReturnType<typeof getZoomMetrics>>;

const clampPan = (nextZoom: number, x: number, y: number, metrics: ZoomMetrics) => {
  const scaledW = metrics.baseWidth * nextZoom;
  const scaledH = metrics.baseHeight * nextZoom;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const minCx = Math.min(scaledW / 2, vw - scaledW / 2);
  const maxCx = Math.max(scaledW / 2, vw - scaledW / 2);
  const minCy = Math.min(scaledH / 2, vh - scaledH / 2);
  const maxCy = Math.max(scaledH / 2, vh - scaledH / 2);
  const cx = clampValue(metrics.baseCenterX + x, minCx, maxCx);
  const cy = clampValue(metrics.baseCenterY + y, minCy, maxCy);
  return { x: cx - metrics.baseCenterX, y: cy - metrics.baseCenterY };
};

const applyZoom = () => {
  if (!lightboxImg) return;
  const transformed =
    Math.abs(zoom - DEFAULT_ZOOM) > 0.001 || Math.abs(panX) > 0.01 || Math.abs(panY) > 0.01;
  lightboxImg.style.transform = transformed
    ? `translate3d(${panX.toFixed(2)}px, ${panY.toFixed(2)}px, 0) scale(${zoom.toFixed(4)})`
    : '';
  lightbox?.classList.toggle('is-zoomed', zoom > DEFAULT_ZOOM + 0.001);
};

const resetZoom = () => {
  zoom = DEFAULT_ZOOM;
  panX = 0;
  panY = 0;
  dragging = false;
  lightbox?.classList.remove('is-dragging');
  applyZoom();
};

const zoomAtPoint = (clientX: number, clientY: number, nextZoom: number) => {
  if (!lightboxImg) return;
  const targetZoom = clampValue(nextZoom, MIN_ZOOM, MAX_ZOOM);
  if (Math.abs(targetZoom - zoom) < 0.001) return;
  const metrics = getZoomMetrics();
  if (!metrics) return;

  const offsetX = (clientX - metrics.baseCenterX - panX) / zoom;
  const offsetY = (clientY - metrics.baseCenterY - panY) / zoom;
  let nextX = clientX - metrics.baseCenterX - offsetX * targetZoom;
  let nextY = clientY - metrics.baseCenterY - offsetY * targetZoom;
  if (targetZoom <= DEFAULT_ZOOM + 0.001) {
    nextX = 0;
    nextY = 0;
  }
  const clamped = clampPan(targetZoom, nextX, nextY, metrics);
  zoom = targetZoom;
  panX = clamped.x;
  panY = clamped.y;
  applyZoom();
};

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
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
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
  lightboxImg?.addEventListener('dragstart', (event) => event.preventDefault());
  lightboxImg?.addEventListener('load', () => {
    if (!lightboxImg) return;
    if (lightboxImg.naturalWidth > 0 && lightboxImg.naturalHeight > 0) {
      currentNaturalWidth = lightboxImg.naturalWidth;
      currentNaturalHeight = lightboxImg.naturalHeight;
    }
    applyNativePixelCap();
  });

  lb.addEventListener(
    'wheel',
    (event) => {
      if (!isOpen() || !lightboxImg) return;
      event.preventDefault();
      let delta = event.deltaY;
      if (event.deltaMode === 1) delta *= 16;
      else if (event.deltaMode === 2) delta *= window.innerHeight;
      const factor = Math.exp(-delta * 0.0015);
      zoomAtPoint(event.clientX, event.clientY, zoom * factor);
    },
    { passive: false },
  );

  lightboxImg?.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    if (!isOpen() || zoom <= DEFAULT_ZOOM + 0.001) return;
    dragging = true;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragOriginX = panX;
    dragOriginY = panY;
    lightboxImg?.setPointerCapture?.(event.pointerId);
    lightbox?.classList.add('is-dragging');
    event.preventDefault();
  });

  lightboxImg?.addEventListener('pointermove', (event) => {
    if (!dragging || event.pointerType !== 'mouse') return;
    const metrics = getZoomMetrics();
    if (!metrics) return;
    const next = clampPan(
      zoom,
      dragOriginX + event.clientX - dragStartX,
      dragOriginY + event.clientY - dragStartY,
      metrics,
    );
    panX = next.x;
    panY = next.y;
    applyZoom();
  });

  const endDrag = (event: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    lightbox?.classList.remove('is-dragging');
    if (lightboxImg?.hasPointerCapture?.(event.pointerId)) {
      lightboxImg.releasePointerCapture(event.pointerId);
    }
  };
  lightboxImg?.addEventListener('pointerup', endDrag);
  lightboxImg?.addEventListener('pointercancel', endDrag);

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

  resetZoom();
  currentNaturalWidth = item.naturalWidth || Number(item.width) || 0;
  currentNaturalHeight = item.naturalHeight || Number(item.height) || 0;
  if (item.width && item.height) {
    lightboxImg.setAttribute('width', item.width);
    lightboxImg.setAttribute('height', item.height);
  } else {
    lightboxImg.removeAttribute('width');
    lightboxImg.removeAttribute('height');
  }
  applyNativePixelCap();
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
  }, 240);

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

  window.addEventListener('resize', handleLightboxResize);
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