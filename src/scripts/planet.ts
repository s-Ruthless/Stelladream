/**
 * 星盘中心自转行星：把经纬贴图 (src/assets/planet-map.png) 逐像素投影到球面，
 * 叠加终结线漫反射、边缘大气散射与（暗色）外圈光晕，缓慢自转。
 * 仅在首屏可见且页面前台时运行 rAF；prefers-reduced-motion 下只画静态一帧。
 */

import planetMapUrl from '../assets/planet-map.png';

const S = 320; // 画布内部分辨率
const TAU = Math.PI * 2;
const TW = 768;
const TH = 384;
const R = 0.84;
const RAD = Math.PI / 180;
const ROLL = -22 * RAD;
const TILT = -16 * RAD;
const SPEED = 0.16; // rad/s，约 39s 一圈
const cosR = Math.cos(ROLL), sinR = Math.sin(ROLL);
const cosT = Math.cos(TILT), sinT = Math.sin(TILT);

// 光源方向（左上前方）
const L = [-0.6, 0.57, 0.56];
const Ln = Math.hypot(L[0], L[1], L[2]);
const LX = L[0] / Ln, LY = L[1] / Ln, LZ = L[2] / Ln;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

interface Geometry {
  inside: Uint8Array;
  halo: Uint32Array;
  baseU: Float32Array;
  v0: Int32Array;
  v1: Int32Array;
  fv: Float32Array;
  mR: Float32Array;
  mG: Float32Array;
  mB: Float32Array;
  kR: Float32Array;
  kG: Float32Array;
  kB: Float32Array;
}

let GEOM: Geometry | null = null;

function buildGeometry(): Geometry {
  const n = S * S;
  const g: Geometry = {
    inside: new Uint8Array(n),
    halo: new Uint32Array(n),
    baseU: new Float32Array(n),
    v0: new Int32Array(n),
    v1: new Int32Array(n),
    fv: new Float32Array(n),
    mR: new Float32Array(n),
    mG: new Float32Array(n),
    mB: new Float32Array(n),
    kR: new Float32Array(n),
    kG: new Float32Array(n),
    kB: new Float32Array(n),
  };

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = y * S + x;
      const px = ((x + 0.5) / S) * 2 - 1;
      const py = ((y + 0.5) / S) * 2 - 1;
      const r = Math.hypot(px, py);

      if (r > R) {
        // 暗色外部大气晕（浅色底不显示，避免白边贴纸感）
        const d = (r - R) / 0.16;
        if (d < 1) {
          const halo = Math.pow(1 - d, 2.4);
          const dx = px / r, dy = py / r;
          const side = smoothstep(-0.7, 0.9, dx * LX - dy * LY);
          const a = Math.min(0.85, halo * (0.16 + 0.62 * side));
          const A = Math.round(255 * a);
          g.halo[i] = (A << 24) | (255 << 16) | (208 << 8) | 120;
        }
        continue;
      }

      g.inside[i] = 1;
      const nx = px / R, nyUp = -py / R;
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - nyUp * nyUp));

      // roll(Z) → tilt(X)：与贴图生成时的条带朝向一致
      const x1 = nx * cosR - nyUp * sinR;
      const y1 = nx * sinR + nyUp * cosR;
      const ty = y1 * cosT - nz * sinT;
      const tz = y1 * sinT + nz * cosT;
      const tx = x1;

      const lat = Math.asin(ty < -1 ? -1 : ty > 1 ? 1 : ty);
      const lon = Math.atan2(tx, tz);
      let u = (lon / TAU + 0.5) * TW;
      u -= Math.floor(u / TW) * TW;
      g.baseU[i] = u;

      let v = (0.5 - lat / Math.PI) * TH - 0.5;
      const jf = Math.floor(v);
      const fv = v - jf;
      const j0 = ((jf % TH) + TH) % TH;
      const j1 = (j0 + 1) % TH;
      g.v0[i] = j0;
      g.v1[i] = j1;
      g.fv[i] = fv;

      // 光照
      const ndotl = nx * LX + nyUp * LY + nz * LZ;
      const lit = smoothstep(-0.12, 0.62, ndotl);
      const shade = 0.03 + 0.97 * Math.pow(Math.max(0, ndotl), 0.9) * lit;
      const tR = 0.96 + 0.04 * lit;
      const tG = 0.98 + 0.03 * lit;
      const tB = 1.02 + 0.02 * lit;
      g.mR[i] = shade * tR;
      g.mG[i] = shade * tG;
      g.mB[i] = shade * tB;

      // 环境光 + 内圈 fresnel 大气散射 + 受光边缘增亮
      const fres = Math.pow(1 - nz, 3.4);
      const sunSide = smoothstep(-0.35, 0.55, ndotl);
      const rimA = fres * (0.18 + 0.85 * sunSide);
      const limb = Math.pow(1 - nz, 6) * Math.pow(Math.max(0, ndotl), 1.5) * 0.9;
      g.kR[i] = 4 * (1 - shade) * tR + 92 * rimA + 190 * limb;
      g.kG[i] = 9 * (1 - shade) * tG + 178 * rimA + 220 * limb;
      g.kB[i] = 26 * (1 - shade) * tB + 255 * rimA * 1.05 + 255 * limb;
    }
  }
  return g;
}

function startPlanet(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;
  const n = S * S;
  const geom = GEOM ?? (GEOM = buildGeometry());
  const img = ctx.createImageData(S, S);
  const out = new Uint32Array(img.data.buffer);
  const { inside, halo, baseU, v0, v1, fv, mR, mG, mB, kR, kG, kB } = geom;

  let tex: Uint8ClampedArray | null = null;
  let dark = document.documentElement.dataset.theme === 'dark';
  let theta = 0;
  let raf = 0;
  let last = 0;
  let inView = true;
  let destroyed = false;

  const draw = () => {
    if (!tex) return;
    const shift = (theta / TAU) * TW;
    const t = tex;
    for (let i = 0; i < n; i++) {
      if (!inside[i]) {
        out[i] = dark ? halo[i] : 0;
        continue;
      }
      let u = baseU[i] - shift;
      if (u < 0) u -= Math.floor(u / TW) * TW;
      const i0 = u | 0;
      const fu = u - i0;
      const i1 = i0 + 1 >= TW ? 0 : i0 + 1;
      const r0 = v0[i] * TW, r1 = v1[i] * TW;
      const fvi = fv[i];
      const w00 = (1 - fu) * (1 - fvi), w10 = fu * (1 - fvi), w01 = (1 - fu) * fvi, w11 = fu * fvi;

      const a00 = (r0 + i0) << 2, a10 = (r0 + i1) << 2, a01 = (r1 + i0) << 2, a11 = (r1 + i1) << 2;
      const cr = t[a00] * w00 + t[a10] * w10 + t[a01] * w01 + t[a11] * w11;
      const cg = t[a00 + 1] * w00 + t[a10 + 1] * w10 + t[a01 + 1] * w01 + t[a11 + 1] * w11;
      const cb = t[a00 + 2] * w00 + t[a10 + 2] * w10 + t[a01 + 2] * w01 + t[a11 + 2] * w11;

      let rr = (cr * mR[i] + kR[i]) | 0;
      let gg = (cg * mG[i] + kG[i]) | 0;
      let bb = (cb * mB[i] + kB[i]) | 0;
      if (rr > 255) rr = 255; else if (rr < 0) rr = 0;
      if (gg > 255) gg = 255; else if (gg < 0) gg = 0;
      if (bb > 255) bb = 255; else if (bb < 0) bb = 0;
      out[i] = (255 << 24) | (bb << 16) | (gg << 8) | rr;
    }
    ctx.putImageData(img, 0, 0);
  };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  };

  const shouldRun = () => !destroyed && inView && !document.hidden && canvas.isConnected;

  const step = (now: number) => {
    raf = 0;
    if (!shouldRun()) return;
    if (last) theta += Math.min(0.05, (now - last) / 1000) * SPEED;
    last = now;
    draw();
    raf = requestAnimationFrame(step);
  };

  const sync = () => {
    if (reduced || !shouldRun()) {
      stop();
      if (!reduced && canvas.isConnected && document.hidden) draw();
      return;
    }
    if (!raf) {
      last = 0;
      raf = requestAnimationFrame(step);
    }
  };

  // 加载贴图
  const map = new Image();
  map.decoding = 'async';
  map.src = planetMapUrl.src;
  map.onload = () => {
    if (destroyed) return;
    const off = document.createElement('canvas');
    off.width = TW;
    off.height = TH;
    const octx = off.getContext('2d', { willReadFrequently: true });
    if (!octx) return;
    octx.drawImage(map, 0, 0);
    tex = octx.getImageData(0, 0, TW, TH).data;
    draw();
    sync();
  };

  const isAttached = () =>
    typeof canvas.isConnected === 'boolean'
      ? canvas.isConnected
      : document.documentElement.contains(canvas);

  // 首屏可见 & 页面前后台 & 主题切换
  let io: IntersectionObserver | null = null;
  if (typeof IntersectionObserver === 'function') {
    io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        sync();
      },
      { threshold: 0.01 },
    );
    io.observe(canvas);
  }

  const onVis = () => sync();
  document.addEventListener('visibilitychange', onVis);

  const mo = new MutationObserver(() => {
    const next = document.documentElement.dataset.theme === 'dark';
    if (next === dark) return;
    dark = next;
    if (!raf) draw();
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // 离开页面（ClientRouter 切换）后自动停表，避免空转
  const cleanup = setInterval(() => {
    if (isAttached()) return;
    destroyed = true;
    stop();
    io?.disconnect();
    mo.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    clearInterval(cleanup);
  }, 1500);
}

function initPlanets() {
  for (const canvas of Array.from(document.querySelectorAll<HTMLCanvasElement>('canvas[data-planet]'))) {
    if (canvas.dataset.planetInit) continue;
    canvas.dataset.planetInit = '1';
    startPlanet(canvas);
  }
}

declare global {
  interface Window {
    __sdPlanetBound?: boolean;
  }
}

if (!window.__sdPlanetBound) {
  window.__sdPlanetBound = true;
  document.addEventListener('astro:page-load', initPlanets);
  if (document.readyState !== 'loading') initPlanets();
}

export {};