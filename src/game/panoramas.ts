import khan1a from '../assets/images/khan1_a_1795436888774.jpg';
import khan1b from '../assets/images/khan1_b_1795436886967.jpg';
import khan1c from '../assets/images/khan1_c_1795437591483.jpg';
import khan1d from '../assets/images/khan1_d_1795437679756.jpg';
import khan1e from '../assets/images/khan1_e_1795492166726.jpg';
import khan1f from '../assets/images/khan1_f_1795492250034.jpg';
import khan2a from '../assets/images/khan2_a_1795436879338.jpg';
import khan2b from '../assets/images/khan2_b_1795436982264.jpg';
import khan2c from '../assets/images/khan2_c_1795437590058.jpg';
import khan2d from '../assets/images/khan2_d_1795437681913.jpg';
import khan2e from '../assets/images/khan2_e_1795492166580.jpg';
import khan2f from '../assets/images/khan2_f_1795492250636.jpg';
import khan3a from '../assets/images/khan3_a_1795436982550.jpg';
import khan3b from '../assets/images/khan3_b_1795436887827.jpg';
import khan3c from '../assets/images/khan3_c_1795437590551.jpg';
import khan3d from '../assets/images/khan3_d_1795437683209.jpg';
import khan3e from '../assets/images/khan3_e_1795492167185.jpg';
import khan3f from '../assets/images/khan3_f_1795492257678.jpg';
import khan4a from '../assets/images/khan4_a_1795436879193.jpg';
import khan4b from '../assets/images/khan4_b_1795436880937.jpg';
import khan4c from '../assets/images/khan4_c_1795437590554.jpg';
import khan4d from '../assets/images/khan4_d_1795437681560.jpg';
import khan4e from '../assets/images/khan4_e_1795492083084.jpg';
import khan4f from '../assets/images/khan4_f_1795492168652.jpg';
import khan5a from '../assets/images/khan5_a_1795436879122.jpg';
import khan5b from '../assets/images/khan5_b_1795436879266.jpg';
import khan5c from '../assets/images/khan5_c_1795437591290.jpg';
import khan5d from '../assets/images/khan5_d_1795437682562.jpg';
import khan5e from '../assets/images/khan5_e_1795492082398.jpg';
import khan5f from '../assets/images/khan5_f_1795492170722.jpg';
import khan6a from '../assets/images/khan6_a_1795436879782.jpg';
import khan6b from '../assets/images/khan6_b_1795436982179.jpg';
import khan6c from '../assets/images/khan6_c_1795437592346.jpg';
import khan6d from '../assets/images/khan6_d_1795437682193.jpg';
import khan6e from '../assets/images/khan6_e_1795492252222.jpg';
import khan6f from '../assets/images/khan6_f_1795492324486.jpg';
import khan7a from '../assets/images/khan7_a_1795436880352.jpg';
import khan7b from '../assets/images/khan7_b_1795436880725.jpg';
import khan7c from '../assets/images/khan7_c_1795437591554.jpg';
import khan7d from '../assets/images/khan7_d_1795437682579.jpg';
import khan7e from '../assets/images/khan7_e_1795492253852.jpg';
import khan7f from '../assets/images/khan7_f_1795492325551.jpg';

/**
 * 6-panel seamless connected panoramic vistas in a continuous row ordered by level index (0..6):
 * 0: تخت جمشید | 1: جنگل‌های هیرکانی | 2: کویر لوت | 3: رشته‌کوه البرز
 * 4: دماوند و کوه قاف | 5: پاسارگاد | 6: هگمتانه
 */
const KHAN_PANORAMA_PANELS: ReadonlyArray<readonly string[]> = [
  [khan1a, khan1b, khan1c, khan1d, khan1e, khan1f],
  [khan2a, khan2b, khan2c, khan2d, khan2e, khan2f],
  [khan3a, khan3b, khan3c, khan3d, khan3e, khan3f],
  [khan4a, khan4b, khan4c, khan4d, khan4e, khan4f],
  [khan5a, khan5b, khan5c, khan5d, khan5e, khan5f],
  [khan6a, khan6b, khan6c, khan6d, khan6e, khan6f],
  [khan7a, khan7b, khan7c, khan7d, khan7e, khan7f],
];

export interface KhanTileBlueprint {
  levelIndex: number;
  titleFa: string;
  biomeKey: string;
  horizonRatio: number;
  overlapRatio: number;
  wrapBridgePx: number;
  progressionBeats: readonly [string, string, string, string, string, string];
}

/**
 * Blueprint architecture for generating and stitching seamless tiled 6-panel
 * panoramic backgrounds across all 7 Khans without cropped edges or seams.
 */
export const KHAN_TILE_BLUEPRINTS: ReadonlyArray<KhanTileBlueprint> = [
  {
    levelIndex: 0,
    titleFa: 'خوان اول: تخت جمشید',
    biomeKey: 'persepolis',
    horizonRatio: 0.56,
    overlapRatio: 0.16,
    wrapBridgePx: 360,
    progressionBeats: [
      'دروازه ملل و ستون‌های آفتاب‌گیر',
      'تالار صد ستون و ایوان‌های سنگ‌تراش',
      'گذرگاه کتیبه‌ها و مشعل‌های نگهبان',
      'تختگاه سنگ‌برجسته و آرامگاه‌های صخره‌ای',
      'پل ستون‌دار سرگاو و باغ‌های انار',
      'محراب مدور پایانی و خیمه‌گاه شاهی',
    ],
  },
  {
    levelIndex: 1,
    titleFa: 'خوان دوم: جنگل‌های هیرکانی',
    biomeKey: 'hyrcanian',
    horizonRatio: 0.54,
    overlapRatio: 0.16,
    wrapBridgePx: 360,
    progressionBeats: [
      'مه صبحگاهی و درختان کهنسال راش',
      'انبوه سرخس‌ها و نورگذر شاخسار',
      'ویرانه‌های خزه‌بسته میان بیشه',
      'آبشار فیروزه‌ای و نیایشگاه جنگل',
      'پل سنگی خزه‌پوش بر فراز دره رود',
      'برکه مقدس شب‌تاب و سنگ‌افراشته‌ها',
    ],
  },
  {
    levelIndex: 2,
    titleFa: 'خوان سوم: کویر لوت',
    biomeKey: 'lut_desert',
    horizonRatio: 0.58,
    overlapRatio: 0.16,
    wrapBridgePx: 360,
    progressionBeats: [
      'تلماسه‌های طلایی و سراب دوردست',
      'کلوت‌های فرسایش‌یافته در باد',
      'کاروانسرای مدفون در شن‌های روان',
      'طاق سنگی و دژ خورشید در کویر',
      'دشت کلوت‌های بلند و ابلیسک‌های مدفون',
      'تنگه واحه پنهان و دروازه شنی پایان',
    ],
  },
  {
    levelIndex: 3,
    titleFa: 'خوان چهارم: رشته‌کوه البرز',
    biomeKey: 'alborz',
    horizonRatio: 0.55,
    overlapRatio: 0.16,
    wrapBridgePx: 360,
    progressionBeats: [
      'دامنه مه‌آلود و قله‌های برف‌گیر',
      'گذرگاه یخی و ستون‌های کوهستانی',
      'صخره‌های بلند و پرتگاه سیمرغ',
      'آشیانه سیمرغ زیر شفق قطبی',
      'دژ یخ‌زده کوهستان و پل یخچالی',
      'فلات بلورهای یخی و سنگ‌نگاره‌های سیمرغ',
    ],
  },
  {
    levelIndex: 4,
    titleFa: 'خوان پنجم: دماوند و کوه قاف',
    biomeKey: 'damavand',
    horizonRatio: 0.55,
    overlapRatio: 0.16,
    wrapBridgePx: 360,
    progressionBeats: [
      'دشت سنگلاخی زیر سایه قله آتشفشان',
      'رگه‌های گدازه و صخره‌های بازالت',
      'دیواره دودخیز و سنگ‌نگاره‌های کهن',
      'دژ سیاه قاف بر فراز دریاچه گدازه',
      'ابلیسک‌های سوخته و تنگه مذاب',
      'طاق‌های بازالتی دهانه و آوردگاه نهایی',
    ],
  },
  {
    levelIndex: 5,
    titleFa: 'خوان ششم: پاسارگاد',
    biomeKey: 'pasargadae',
    horizonRatio: 0.57,
    overlapRatio: 0.16,
    wrapBridgePx: 360,
    progressionBeats: [
      'باغ شاهی و جویبارهای چهارباغ',
      'کاخ بارعام و ستون‌های آهکی روشن',
      'دشت پاسارگاد و یادمان‌های کهن',
      'دروازه بالدار و ایوان آتشکده',
      'حوض‌های نیلوفری و آبراهه فیروزه‌ای',
      'آرامگاه شش‌پله کورش بزرگ در نور طلایی',
    ],
  },
  {
    levelIndex: 6,
    titleFa: 'خوان هفتم: هگمتانه',
    biomeKey: 'ecbatana',
    horizonRatio: 0.55,
    overlapRatio: 0.16,
    wrapBridgePx: 360,
    progressionBeats: [
      'باروهای بیرونی و دیوارهای هفت‌رنگ',
      'حصار میانی زرین و لاجوردی',
      'تختگاه شاهی در گرگ‌ومیش بنفش',
      'ارگ هفتم و دروازه اختران اهریمن',
      'پل قوسی کوهستانی و برج‌های برنجی',
      'آوردگاه مدور هفت‌حصار در دل شب',
    ],
  },
];

function getTargetPanoHeight(): number {
  if (typeof window === 'undefined') return 640;
  const coarse =
    Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  return coarse || Math.max(window.innerWidth, window.innerHeight) <= 1024 ? 512 : 640;
}

const OVERLAP_RATIO = 0.042;
const WRAP_BRIDGE_WIDTH = 140;
const MAX_STITCHED_PANORAMAS = 3;
const MAX_IMAGE_CACHE = 18;
const MAX_SKY_CANVAS_CACHE = 2;

export interface PanoramaSegment {
  canvas: HTMLCanvasElement;
  /** Left X coordinate of this segment inside the seamless periodic tile [0..width) */
  offsetX: number;
  width: number;
}

export interface StitchedPanorama {
  /** Individual GPU-friendly seamless tile segments (each <= ~1280px wide for Android/mobile safety) */
  segments: PanoramaSegment[];
  /** Full tiled period width (coreWidth + wrapBridgeWidth) */
  width: number;
  /** Pure A->B->C->D->E->F panoramic width before the periodic wrap bridge */
  coreWidth: number;
  height: number;
  /** Average sky color sampled from top rows for seamless vertical extension */
  skyTopColor: string;
  /** Average ground color sampled from bottom rows for seamless lower extension */
  groundBottomColor: string;
}

const imageElementCache = new Map<string, HTMLImageElement>();
const inflightImageLoads = new Map<string, Promise<HTMLImageElement>>();
const decodedUrls = new Set<string>();
const stitchedCache = new Map<number, StitchedPanorama>();
const inflightStitchPromises = new Map<number, Promise<StitchedPanorama | null>>();
const skyCanvasCache = new Map<number, HTMLCanvasElement>();
let activePrefetchTimers: number[] = [];

function touchLruMap<K, V>(map: Map<K, V>, key: K): V | undefined {
  const val = map.get(key);
  if (val !== undefined) {
    map.delete(key);
    map.set(key, val);
  }
  return val;
}

function setBoundedImageCache(src: string, img: HTMLImageElement): void {
  if (imageElementCache.has(src)) {
    imageElementCache.delete(src);
  }
  imageElementCache.set(src, img);
  while (imageElementCache.size > MAX_IMAGE_CACHE) {
    const oldestKey = imageElementCache.keys().next().value as string | undefined;
    if (!oldestKey) break;
    const oldImg = imageElementCache.get(oldestKey);
    imageElementCache.delete(oldestKey);
    decodedUrls.delete(oldestKey);
    if (oldImg) {
      oldImg.onload = null;
      oldImg.onerror = null;
      oldImg.src = '';
    }
  }
}

function evictStitchedIfNeeded(keepIndex: number): void {
  while (stitchedCache.size > MAX_STITCHED_PANORAMAS) {
    let evictKey: number | null = null;
    for (const k of stitchedCache.keys()) {
      if (k !== keepIndex) {
        evictKey = k;
        break;
      }
    }
    if (evictKey === null) break;
    const old = stitchedCache.get(evictKey);
    stitchedCache.delete(evictKey);
    if (old) {
      for (const seg of old.segments) {
        seg.canvas.width = 0;
        seg.canvas.height = 0;
      }
      old.segments.length = 0;
    }
  }
}

/**
 * Explicit background image asset cache with deduplicated fetches and off-thread decode()
 * warming so moving horizontally or entering new Khans introduces zero frame hitching.
 */
function loadAndCacheImage(src: string): Promise<HTMLImageElement> {
  const cached = touchLruMap(imageElementCache, src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  const existingPromise = inflightImageLoads.get(src);
  if (existingPromise) return existingPromise;

  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode();
        }
      } catch {
        // Safe fallback when decode() is unsupported or already decoded
      }
      decodedUrls.add(src);
      setBoundedImageCache(src, img);
      inflightImageLoads.delete(src);
      resolve(img);
    };
    img.onerror = () => {
      inflightImageLoads.delete(src);
      reject(new Error(`Failed to load panorama panel: ${src}`));
    };
    img.src = src;
  });

  inflightImageLoads.set(src, p);
  return p;
}

function sampleRegionRgb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): [number, number, number] {
  const sx = Math.max(0, Math.floor(x));
  const sy = Math.max(0, Math.floor(y));
  const sw = Math.max(1, Math.floor(w));
  const sh = Math.max(1, Math.floor(h));
  const data = ctx.getImageData(sx, sy, sw, sh).data;
  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;
  for (let i = 0; i < data.length; i += 16) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
    count++;
  }
  if (count === 0) return [128, 128, 128];
  return [r / count, g / count, b / count];
}

function rgbTupleToCss(rgb: [number, number, number]): string {
  return `rgb(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])})`;
}

/**
 * Normalizes subtle exposure / color-temperature drift on the left join edge of an
 * incoming panel against the right join edge of the previous panel, decaying smoothly
 * across the panel width so each scene keeps its authentic palette.
 */
function equalizeIncomingEdge(
  incomingCtx: CanvasRenderingContext2D,
  pw: number,
  ph: number,
  targetLeftRgb: [number, number, number],
  joinBandWidth: number
): void {
  const sampleW = Math.min(28, Math.max(8, Math.floor(joinBandWidth * 0.45)));
  const srcRgb = sampleRegionRgb(incomingCtx, 0, Math.floor(ph * 0.12), sampleW, Math.floor(ph * 0.76));

  const clampGain = (v: number) => Math.max(0.84, Math.min(1.18, v));
  const gainR = clampGain(targetLeftRgb[0] / Math.max(18, srcRgb[0]));
  const gainG = clampGain(targetLeftRgb[1] / Math.max(18, srcRgb[1]));
  const gainB = clampGain(targetLeftRgb[2] / Math.max(18, srcRgb[2]));

  if (
    Math.abs(gainR - 1) < 0.025 &&
    Math.abs(gainG - 1) < 0.025 &&
    Math.abs(gainB - 1) < 0.025
  ) {
    return;
  }

  const influenceW = Math.min(pw, Math.max(joinBandWidth * 2, Math.round(pw * 0.48)));
  const imgData = incomingCtx.getImageData(0, 0, influenceW, ph);
  const d = imgData.data;

  for (let x = 0; x < influenceW; x++) {
    const t = x / influenceW;
    const weight = 0.5 * (1 + Math.cos(Math.PI * t));
    const mr = 1 + (gainR - 1) * weight;
    const mg = 1 + (gainG - 1) * weight;
    const mb = 1 + (gainB - 1) * weight;
    for (let y = 0; y < ph; y++) {
      const idx = (y * influenceW + x) * 4;
      d[idx] = Math.min(255, d[idx] * mr);
      d[idx + 1] = Math.min(255, d[idx + 1] * mg);
      d[idx + 2] = Math.min(255, d[idx + 2] * mb);
    }
  }
  incomingCtx.putImageData(imgData, 0, 0);
}

/**
 * Applies a single full-width destination-in cosine S-curve alpha mask from [0..bw]
 * while keeping [bw..pw] at solid alpha=1.0 (single fillRect prevents erasing [bw..pw]).
 */
function applyLeftCosineFeather(
  ctx: CanvasRenderingContext2D,
  pw: number,
  ph: number,
  bw: number
): void {
  if (bw <= 0) return;
  const grad = ctx.createLinearGradient(0, 0, pw, 0);
  const ratio = Math.min(0.95, bw / pw);
  // Keep outer sliver transparent, blend smoothly across the narrow seam core,
  // and reach full 1.0 opacity rapidly so foreground trees/architecture never ghost.
  const fadeStart = 0.14 * ratio;
  const fadeEnd = 0.88 * ratio;
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  if (fadeStart > 0.001) {
    grad.addColorStop(fadeStart, 'rgba(0,0,0,0)');
  }
  const steps = 12;
  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    const alpha = 0.5 - 0.5 * Math.cos(Math.PI * t);
    grad.addColorStop(fadeStart + (fadeEnd - fadeStart) * t, `rgba(0,0,0,${alpha.toFixed(4)})`);
  }
  grad.addColorStop(fadeEnd, 'rgba(0,0,0,1)');
  grad.addColorStop(1, 'rgba(0,0,0,1)');

  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, pw, ph);
  ctx.globalCompositeOperation = 'source-over';
}

function stitchPanoramaImages(images: HTMLImageElement[]): StitchedPanorama {
  const panoH = getTargetPanoHeight();
  const panelWidths = images.map((img) => {
    const aspect =
      img.naturalWidth > 0 && img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 16 / 9;
    return Math.round(panoH * aspect);
  });

  const blendWidths = images.map((_, i) =>
    i === 0 ? 0 : Math.round(Math.min(panelWidths[i - 1], panelWidths[i]) * OVERLAP_RATIO)
  );

  const coreWidth = panelWidths.reduce((sum, w, i) => sum + w - blendWidths[i], 0);
  const wrapBridge = Math.min(WRAP_BRIDGE_WIDTH, Math.floor(coreWidth * 0.2));
  const tileWidth = Math.max(1, coreWidth + wrapBridge);

  const segments: PanoramaSegment[] = [];
  let prevCtx: CanvasRenderingContext2D | null = null;
  let prevWidth = 0;
  let cursorX = 0;

  let skySum: [number, number, number] = [0, 0, 0];
  let groundSum: [number, number, number] = [0, 0, 0];

  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    const pw = panelWidths[i];
    const bw = blendWidths[i];

    const segCanvas = document.createElement('canvas');
    segCanvas.width = pw;
    segCanvas.height = panoH;
    const sctx = segCanvas.getContext('2d')!;
    sctx.globalCompositeOperation = 'source-over';
    sctx.drawImage(img, 0, 0, pw, panoH);

    if (i > 0 && prevCtx && bw > 0) {
      const edgeSampleW = Math.min(32, Math.max(12, Math.floor(bw * 0.65)));
      const targetRgb = sampleRegionRgb(
        prevCtx,
        Math.max(0, prevWidth - edgeSampleW),
        Math.floor(panoH * 0.08),
        edgeSampleW,
        Math.floor(panoH * 0.72)
      );
      equalizeIncomingEdge(sctx, pw, panoH, targetRgb, Math.max(bw, 56));
    }

    const skySample = sampleRegionRgb(sctx, 0, 0, pw, 8);
    const groundSample = sampleRegionRgb(sctx, 0, panoH - 8, pw, 8);
    skySum[0] += skySample[0];
    skySum[1] += skySample[1];
    skySum[2] += skySample[2];
    groundSum[0] += groundSample[0];
    groundSum[1] += groundSample[1];
    groundSum[2] += groundSample[2];

    if (i > 0 && bw > 0) {
      applyLeftCosineFeather(sctx, pw, panoH, bw);
    }

    const offsetX = i === 0 ? 0 : cursorX - bw;
    segments.push({ canvas: segCanvas, offsetX, width: pw });
    cursorX = offsetX + pw;
    prevCtx = sctx;
    prevWidth = pw;
  }

  // Seamless cyclic bridge [coreWidth .. coreWidth + wrapBridge] connecting last panel -> first panel
  if (wrapBridge > 24 && segments.length >= 2) {
    const firstSeg = segments[0];
    const lastSeg = segments[segments.length - 1];
    const bridgeCanvas = document.createElement('canvas');
    bridgeCanvas.width = wrapBridge;
    bridgeCanvas.height = panoH;
    const bctx = bridgeCanvas.getContext('2d')!;

    // Mirrored right tail of final panel
    bctx.save();
    bctx.translate(wrapBridge, 0);
    bctx.scale(-1, 1);
    bctx.drawImage(
      lastSeg.canvas,
      Math.max(0, lastSeg.width - wrapBridge),
      0,
      wrapBridge,
      panoH,
      0,
      0,
      wrapBridge,
      panoH
    );
    bctx.restore();

    const leadIn = document.createElement('canvas');
    leadIn.width = wrapBridge;
    leadIn.height = panoH;
    const lctx = leadIn.getContext('2d')!;
    lctx.save();
    lctx.translate(wrapBridge, 0);
    lctx.scale(-1, 1);
    lctx.drawImage(firstSeg.canvas, 0, 0, wrapBridge, panoH, 0, 0, wrapBridge, panoH);
    lctx.restore();
    applyLeftCosineFeather(lctx, wrapBridge, panoH, Math.min(72, Math.round(wrapBridge * 0.6)));
    bctx.drawImage(leadIn, 0, 0);
    leadIn.width = 0;
    leadIn.height = 0;

    segments.push({ canvas: bridgeCanvas, offsetX: coreWidth, width: wrapBridge });
  }

  const count = Math.max(1, images.length);
  return {
    segments,
    width: tileWidth,
    coreWidth,
    height: panoH,
    skyTopColor: rgbTupleToCss([skySum[0] / count, skySum[1] / count, skySum[2] / count]),
    groundBottomColor: rgbTupleToCss([groundSum[0] / count, groundSum[1] / count, groundSum[2] / count]),
  };
}

export function ensurePanoramaLoaded(levelIndex: number): Promise<StitchedPanorama | null> {
  const idx = Math.max(0, Math.min(KHAN_PANORAMA_PANELS.length - 1, levelIndex));
  const hit = touchLruMap(stitchedCache, idx);
  if (hit) return Promise.resolve(hit);

  const pending = inflightStitchPromises.get(idx);
  if (pending) return pending;

  const sources = KHAN_PANORAMA_PANELS[idx];
  if (!sources || sources.length === 0) return Promise.resolve(null);

  const task = Promise.all(sources.map(loadAndCacheImage))
    .then((imgs) => {
      const stitched = stitchPanoramaImages(imgs);
      stitchedCache.delete(idx);
      stitchedCache.set(idx, stitched);
      evictStitchedIfNeeded(idx);
      return stitched;
    })
    .catch(() => null)
    .finally(() => {
      inflightStitchPromises.delete(idx);
    });

  inflightStitchPromises.set(idx, task);
  return task;
}

/**
 * Prioritizes immediate caching & decoding of the active Khan first, plus immediate
 * neighbors (next/previous) while keeping memory bounded via LRU eviction.
 */
export function prefetchPanoramaCluster(activeLevelIndex: number): void {
  for (const tid of activePrefetchTimers) {
    window.clearTimeout(tid);
  }
  activePrefetchTimers = [];

  const count = KHAN_PANORAMA_PANELS.length;
  const clamped = Math.max(0, Math.min(count - 1, activeLevelIndex));
  void ensurePanoramaLoaded(clamped);

  if (clamped + 1 < count) {
    const nextIdx = clamped + 1;
    activePrefetchTimers.push(
      window.setTimeout(() => void ensurePanoramaLoaded(nextIdx), 150)
    );
  }
  if (clamped - 1 >= 0) {
    const prevIdx = clamped - 1;
    activePrefetchTimers.push(
      window.setTimeout(() => void ensurePanoramaLoaded(prevIdx), 450)
    );
  }
}

export function preloadAllPanoramas(): void {
  prefetchPanoramaCluster(0);
}

export function getPanoramaCacheStatus(levelIndex: number): {
  levelReady: boolean;
  cachedPanels: number;
  totalPanels: number;
} {
  const idx = Math.max(0, Math.min(KHAN_PANORAMA_PANELS.length - 1, levelIndex));
  const sources = KHAN_PANORAMA_PANELS[idx] ?? [];
  let cachedPanels = 0;
  for (const src of sources) {
    if (decodedUrls.has(src)) cachedPanels++;
  }
  return {
    levelReady: stitchedCache.has(idx),
    cachedPanels,
    totalPanels: sources.length,
  };
}

export function isPanoramaReady(levelIndex: number): boolean {
  const idx = Math.max(0, Math.min(KHAN_PANORAMA_PANELS.length - 1, levelIndex));
  return stitchedCache.has(idx);
}

export function getStitchedPanorama(levelIndex: number): StitchedPanorama | null {
  const idx = Math.max(0, Math.min(KHAN_PANORAMA_PANELS.length - 1, levelIndex));
  const hit = touchLruMap(stitchedCache, idx);
  if (!hit) {
    void ensurePanoramaLoaded(idx);
    return null;
  }
  return hit;
}

export function ensureAllPanoramasLoaded(): void {
  prefetchPanoramaCluster(0);
}

/**
 * Generates a cached seamless 360-degree equirectangular texture canvas
 * from the active Khan's stitched 6-panel panorama for Three.js 3D skyboxes.
 */
export async function getPanoramaSkyTextureCanvas(levelIndex: number): Promise<HTMLCanvasElement | null> {
  const idx = Math.max(0, Math.min(KHAN_PANORAMA_PANELS.length - 1, levelIndex));
  const cached = touchLruMap(skyCanvasCache, idx);
  if (cached) return cached;

  const pano = await ensurePanoramaLoaded(idx);
  if (!pano) return null;

  const coarse =
    typeof window !== 'undefined' &&
    (Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0));
  const W3D = coarse ? 1536 : 2048;
  const H3D = coarse ? 768 : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W3D;
  canvas.height = H3D;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const scaleY = H3D / 1024;
  const panoTop = Math.round(215 * scaleY);
  const panoBandH = Math.round(480 * scaleY);
  const panoBottom = panoTop + panoBandH;

  // Base zenith-to-nadir backdrop matching the Khan's sky & ground colors
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H3D);
  bgGrad.addColorStop(0, pano.skyTopColor);
  bgGrad.addColorStop(0.26, pano.skyTopColor);
  bgGrad.addColorStop(0.68, pano.groundBottomColor);
  bgGrad.addColorStop(1, '#120a20');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W3D, H3D);

  // Draw all seamless 6-panel stitched segments across the 360-degree horizon band
  const scaleX = W3D / Math.max(1, pano.width);
  for (const seg of pano.segments) {
    const dx = seg.offsetX * scaleX;
    const dw = seg.width * scaleX;
    ctx.drawImage(seg.canvas, 0, 0, seg.width, pano.height, dx, panoTop, dw + 1, panoBandH);
  }

  // Soft upper zenith feather so the panorama blends seamlessly overhead
  const featherTopH = Math.round(88 * scaleY);
  const topFeather = ctx.createLinearGradient(0, panoTop, 0, panoTop + featherTopH);
  topFeather.addColorStop(0, pano.skyTopColor);
  topFeather.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topFeather;
  ctx.fillRect(0, panoTop, W3D, featherTopH);

  // Soft lower horizon feather so the panorama blends smoothly into the courtyard depth
  const featherBotStart = Math.round(panoBottom - 84 * scaleY);
  const featherBotEnd = Math.round(panoBottom + 20 * scaleY);
  const bottomFeather = ctx.createLinearGradient(0, featherBotStart, 0, featherBotEnd);
  bottomFeather.addColorStop(0, 'rgba(0,0,0,0)');
  bottomFeather.addColorStop(0.8, pano.groundBottomColor);
  bottomFeather.addColorStop(1, pano.groundBottomColor);
  ctx.fillStyle = bottomFeather;
  ctx.fillRect(0, featherBotStart, W3D, featherBotEnd - featherBotStart);

  skyCanvasCache.delete(idx);
  skyCanvasCache.set(idx, canvas);
  while (skyCanvasCache.size > MAX_SKY_CANVAS_CACHE) {
    const oldestKey = skyCanvasCache.keys().next().value as number | undefined;
    if (oldestKey === undefined || oldestKey === idx) break;
    const oldCanvas = skyCanvasCache.get(oldestKey);
    skyCanvasCache.delete(oldestKey);
    if (oldCanvas) {
      oldCanvas.width = 0;
      oldCanvas.height = 0;
    }
  }
  return canvas;
}
