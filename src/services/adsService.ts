import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import adBeruzbashImg from '../assets/images/ad_beruzbash_mag_1795766864103.jpg';
import adDidbanImg from '../assets/images/ad_didban_crypto_1795766863995.jpg';
import adFarkleImg from '../assets/images/ad_shesh_tas_farkle_1795766864347.jpg';
import adPianoImg from '../assets/images/ad_grand_piano_pro_1795766864492.jpg';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  isFirestoreOfflineError,
} from '../firebase';
import { getLanguage } from '../i18n';

// Synchronized verbatim with firebase-blueprint.json
export const AD_SCHEMA_LIMITS = {
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  idMax: 64,
  titleMin: 1,
  titleMax: 60,
  taglineMin: 1,
  taglineMax: 140,
  urlMin: 8,
  urlMax: 512,
  urlPattern: /^https?:\/\/.+/,
  imageUrlMin: 1,
  imageUrlMax: 512,
  accentPattern: /^#[0-9a-fA-F]{3,8}$/,
  ctaLabelMin: 1,
  ctaLabelMax: 60,
  durationMin: 5,
  durationMax: 60,
  priorityMin: 1,
  priorityMax: 100,
  sceneTitleMin: 1,
  sceneTitleMax: 90,
  sceneSubtitleMin: 1,
  sceneSubtitleMax: 200,
} as const;

export const ANNOUNCEMENT_SCHEMA_LIMITS = {
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  idMax: 64,
  titleMin: 1,
  titleMax: 80,
  messageMin: 1,
  messageMax: 320,
  linkUrlMax: 512,
  priorityMin: 1,
  priorityMax: 100,
} as const;

export const RUNTIME_CONFIG_LIMITS = {
  durationMin: 5,
  durationMax: 60,
  xpMultiplierMin: 1,
  xpMultiplierMax: 5,
  maintenanceMessageMax: 240,
  featuredBannerTextMax: 160,
} as const;

export const PRESET_AD_IMAGES: Record<string, string> = {
  'preset:didban': adDidbanImg,
  'preset:farkle': adFarkleImg,
  'preset:piano': adPianoImg,
  'preset:beruzbash': adBeruzbashImg,
};

export function resolveAdImageSrc(imageUrl: string): string {
  if (imageUrl in PRESET_AD_IMAGES) {
    return PRESET_AD_IMAGES[imageUrl];
  }
  if (/^https?:\/\//i.test(imageUrl)) {
    return imageUrl;
  }
  return adBeruzbashImg;
}

export interface AdRecord {
  id: string;
  title: string;
  tagline: string;
  url: string;
  imageUrl: string;
  accentColor: string;
  ctaLabel: string;
  durationSec: number;
  priority: number;
  active: boolean;
  scene1Title: string;
  scene1Subtitle: string;
  scene2Title: string;
  scene2Subtitle: string;
  scene3Title: string;
  scene3Subtitle: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type AdRecordInput = Omit<AdRecord, 'createdAtMs' | 'updatedAtMs'>;

export type AnnouncementKind = 'info' | 'event' | 'warning';

export interface AnnouncementRecord {
  id: string;
  title: string;
  message: string;
  kind: AnnouncementKind;
  linkUrl: string;
  active: boolean;
  priority: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export type AnnouncementInput = Omit<AnnouncementRecord, 'createdAtMs' | 'updatedAtMs'>;

export interface RuntimeConfigRecord {
  adsEnabled: boolean;
  defaultAdDurationSec: number;
  xpMultiplier: number;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  featuredBannerText: string;
  updatedBy: string;
  updatedAtMs: number;
}

export const DEFAULT_RUNTIME_CONFIG: RuntimeConfigRecord = {
  adsEnabled: true,
  defaultAdDurationSec: 10,
  xpMultiplier: 1,
  maintenanceMode: false,
  maintenanceMessage: '',
  featuredBannerText: '',
  updatedBy: '',
  updatedAtMs: 0,
};

export const DEFAULT_AD_SEEDS: AdRecordInput[] = [
  {
    id: 'didban',
    title: 'دیدبان',
    tagline: 'تحلیل تکنیکال و فاندامنتال ارزهای دیجیتال',
    url: 'https://didban.ai.studio',
    imageUrl: 'preset:didban',
    accentColor: '#3de8a4',
    ctaLabel: 'مشاهده تحلیل‌های دیدبان',
    durationSec: 10,
    priority: 1,
    active: true,
    scene1Title: 'رادار هوشمند بازار رمزارزها',
    scene1Subtitle: 'رصد لحظه‌ای بیت‌کوین، اتریوم و آلت‌کوین‌ها با نمودارهای دقیق کندل‌استیک',
    scene2Title: 'اندیکاتورهای تکنیکال و الگوهای کلاسیک',
    scene2Subtitle: 'تشخیص سریع نقاط ورود، حمایت، مقاومت و روندهای پنهان بازار',
    scene3Title: 'تحلیل فاندامنتال و داده‌های آن‌چین',
    scene3Subtitle: 'تصمیم‌گیری مطمئن‌تر پیش از هر معامله با دیدبان حرفه‌ای',
  },
  {
    id: 'farkle',
    title: 'شش تاس',
    tagline: 'بازی جهانی و جذاب فارکل با درآمد واقعی',
    url: 'https://farkle-game.ai.studio',
    imageUrl: 'preset:farkle',
    accentColor: '#f6c453',
    ctaLabel: 'ورود به میز بازی شش تاس',
    durationSec: 10,
    priority: 2,
    active: true,
    scene1Title: 'هیجان پرتاب شش تاس در رقابت جهانی',
    scene1Subtitle: 'چند رقیب واقعی از سراسر دنیا منتظر حرکت هوشمندانه تو هستند',
    scene2Title: 'ریسک سنجیده و امتیازهای طلایی',
    scene2Subtitle: 'تاس‌های برنده را نگه دار یا برای امتیاز چندبرابر دوباره بینداز',
    scene3Title: 'تورنمنت‌های هیجان‌انگیز با درآمد واقعی',
    scene3Subtitle: 'مهارت خودت را ثابت کن و جایزه‌های نقدی واقعی ببر',
  },
  {
    id: 'piano',
    title: 'گرند پیانو',
    tagline: 'پیانو رو با کیبورد کامپیوترت بنواز',
    url: 'https://grand-piano-pro.ai.studio',
    imageUrl: 'preset:piano',
    accentColor: '#ffb85c',
    ctaLabel: 'نوازندگی با گرند پیانو',
    durationSec: 10,
    priority: 3,
    active: true,
    scene1Title: 'صدای گرم و زندهٔ پیانوی کنسرت',
    scene1Subtitle: 'کیبورد کامپیوتر یا لمس صفحه را به یک گرند پیانوی حرفه‌ای تبدیل کن',
    scene2Title: 'پشتیبانی از آکوردها، پدال و تغییر اکتاو',
    scene2Subtitle: 'با کمترین تاخیر و کیفیت استودیویی قطعه‌های محبوبت را بنواز',
    scene3Title: 'آماده برای تمرین و آهنگسازی فوری',
    scene3Subtitle: 'بی‌نیاز از نصب نرم‌افزار؛ همین حالا نواختن را آغاز کن',
  },
  {
    id: 'beruzbash',
    title: 'بروز باش',
    tagline: 'مجله آموزشی و سرگرمی',
    url: 'https://beruzbash.ir/',
    imageUrl: 'preset:beruzbash',
    accentColor: '#7fe8ff',
    ctaLabel: 'مطالعه مطالب بروز باش',
    durationSec: 10,
    priority: 4,
    active: true,
    scene1Title: 'تازه‌ترین دانستنی‌های فناوری و سرگرمی',
    scene1Subtitle: 'مرجع خواندنی‌های کوتاه، کاربردی و الهام‌بخش برای هر روز تو',
    scene2Title: 'آموزش‌های ساده و ترفندهای روزمره',
    scene2Subtitle: 'از دنیای دیجیتال و هوش مصنوعی تا ترفندهای زندگی مدرن',
    scene3Title: 'همیشه یک قدم جلوتر باش',
    scene3Subtitle: 'مجله اینترنتی بروز باش · انتخاب اول برای یادگیری لذت‌بخش',
  },
];

export const DEFAULT_AD_SEEDS_EN: AdRecordInput[] = [
  {
    id: 'didban',
    title: 'Didban',
    tagline: 'Technical & Fundamental Crypto Market Analysis',
    url: 'https://didban.ai.studio',
    imageUrl: 'preset:didban',
    accentColor: '#3de8a4',
    ctaLabel: 'Explore Didban Analytics',
    durationSec: 10,
    priority: 1,
    active: true,
    scene1Title: 'Smart Crypto Market Radar',
    scene1Subtitle: 'Track Bitcoin, Ethereum, and altcoins in real time with precision candlestick charts',
    scene2Title: 'Technical Indicators & Classic Patterns',
    scene2Subtitle: 'Spot key entries, support, resistance, and hidden market trends faster',
    scene3Title: 'Fundamental & On-Chain Insights',
    scene3Subtitle: 'Make confident decisions before every trade with Didban Pro',
  },
  {
    id: 'farkle',
    title: 'Shesh Tas (Six Dice)',
    tagline: 'Thrilling Global Farkle Dice Arena with Real Rewards',
    url: 'https://farkle-game.ai.studio',
    imageUrl: 'preset:farkle',
    accentColor: '#f6c453',
    ctaLabel: 'Join Shesh Tas Table',
    durationSec: 10,
    priority: 2,
    active: true,
    scene1Title: 'Roll Six Dice in Global Matches',
    scene1Subtitle: 'Real opponents worldwide await your smartest risk and strategy',
    scene2Title: 'Calculated Risk & Golden Combos',
    scene2Subtitle: 'Bank your winning dice or push your luck for multiplied points',
    scene3Title: 'Competitive Tournaments with Real Prizes',
    scene3Subtitle: 'Prove your mastery and climb the international prize tables',
  },
  {
    id: 'piano',
    title: 'Grand Piano Pro',
    tagline: 'Play Concert Grand Piano on Your Keyboard',
    url: 'https://grand-piano-pro.ai.studio',
    imageUrl: 'preset:piano',
    accentColor: '#ffb85c',
    ctaLabel: 'Play Grand Piano',
    durationSec: 10,
    priority: 3,
    active: true,
    scene1Title: 'Warm, Expressive Concert Grand Sound',
    scene1Subtitle: 'Turn your keyboard or touch screen into a responsive studio grand piano',
    scene2Title: 'Chords, Sustain Pedal & Octave Shift',
    scene2Subtitle: 'Perform your favorite pieces with ultra-low latency and rich acoustics',
    scene3Title: 'Instant Practice & Composition',
    scene3Subtitle: 'No installation required — start playing in your browser right away',
  },
  {
    id: 'beruzbash',
    title: 'BeruzBash',
    tagline: 'Tech, Learning & Lifestyle Web Magazine',
    url: 'https://beruzbash.ir/',
    imageUrl: 'preset:beruzbash',
    accentColor: '#7fe8ff',
    ctaLabel: 'Read BeruzBash Articles',
    durationSec: 10,
    priority: 4,
    active: true,
    scene1Title: 'Fresh Tech & Knowledge Highlights',
    scene1Subtitle: 'Concise, practical, and inspiring stories curated for your daily curiosity',
    scene2Title: 'Clear Guides & Everyday Tips',
    scene2Subtitle: 'From digital tools and AI workflows to smart modern living',
    scene3Title: 'Stay One Step Ahead',
    scene3Subtitle: 'BeruzBash Magazine · Your daily companion for enjoyable learning',
  },
];

export function getDefaultAdSeeds(): AdRecordInput[] {
  return getLanguage() === 'en' ? DEFAULT_AD_SEEDS_EN : DEFAULT_AD_SEEDS;
}

export function getLocalizedPresetAd(ad: AdRecord): AdRecord {
  if (getLanguage() !== 'en') return ad;
  const tr = DEFAULT_AD_SEEDS_EN.find((s) => s.id === ad.id);
  if (!tr) return ad;
  const faSeed = DEFAULT_AD_SEEDS.find((s) => s.id === ad.id);
  // Translate untouched default ads dynamically while preserving custom admin edits
  if (faSeed && ad.title === faSeed.title) {
    return {
      ...ad,
      title: tr.title,
      tagline: tr.tagline,
      ctaLabel: tr.ctaLabel,
      scene1Title: tr.scene1Title,
      scene1Subtitle: tr.scene1Subtitle,
      scene2Title: tr.scene2Title,
      scene2Subtitle: tr.scene2Subtitle,
      scene3Title: tr.scene3Title,
      scene3Subtitle: tr.scene3Subtitle,
    };
  }
  return ad;
}

const ADS_COLLECTION = 'ads';
const ANNOUNCEMENTS_COLLECTION = 'announcements';
const CONFIG_COLLECTION = 'app_config';
const RUNTIME_DOC_ID = 'runtime';

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function sanitizeText(raw: string, fallback: string, maxLen: number): string {
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return fallback.slice(0, maxLen);
  return cleaned.slice(0, maxLen);
}

function sanitizeOptionalText(raw: string, maxLen: number): string {
  return raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function sanitizeHttpUrl(raw: string, fallback: string, allowEmpty = false): string {
  const trimmed = raw.trim().slice(0, AD_SCHEMA_LIMITS.urlMax);
  if (!trimmed && allowEmpty) return '';
  if (/^https?:\/\/.+/i.test(trimmed)) return trimmed;
  return allowEmpty ? '' : fallback;
}

function sanitizeImageTokenOrUrl(raw: string): string {
  const trimmed = raw.trim().slice(0, AD_SCHEMA_LIMITS.imageUrlMax);
  if (/^preset:[a-zA-Z0-9_\-]+$/.test(trimmed)) return trimmed;
  if (/^https?:\/\/.+/i.test(trimmed)) return trimmed;
  return 'preset:beruzbash';
}

function sanitizeAccent(raw: string): string {
  const trimmed = raw.trim();
  if (AD_SCHEMA_LIMITS.accentPattern.test(trimmed)) return trimmed;
  return '#f6c453';
}

function tsToMs(ts: unknown): number {
  if (ts && typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

function mapAdDoc(id: string, data: Record<string, unknown>): AdRecord {
  const isEn = getLanguage() === 'en';
  return {
    id: typeof data.id === 'string' ? data.id : id,
    title: typeof data.title === 'string' ? data.title : isEn ? 'Sponsor' : 'آگهی',
    tagline: typeof data.tagline === 'string' ? data.tagline : '',
    url: typeof data.url === 'string' ? data.url : 'https://beruzbash.ir/',
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : 'preset:beruzbash',
    accentColor: typeof data.accentColor === 'string' ? data.accentColor : '#f6c453',
    ctaLabel: typeof data.ctaLabel === 'string' ? data.ctaLabel : isEn ? 'Visit' : 'مشاهده',
    durationSec: typeof data.durationSec === 'number' ? data.durationSec : 10,
    priority: typeof data.priority === 'number' ? data.priority : 10,
    active: Boolean(data.active),
    scene1Title: typeof data.scene1Title === 'string' ? data.scene1Title : isEn ? 'Featured Showcase' : 'معرفی ویژه',
    scene1Subtitle: typeof data.scene1Subtitle === 'string' ? data.scene1Subtitle : isEn ? 'Shadows of Persia Sponsor' : 'حامی سایه‌های پارس',
    scene2Title: typeof data.scene2Title === 'string' ? data.scene2Title : isEn ? 'Key Highlights' : 'امکانات پیشرفته',
    scene2Subtitle: typeof data.scene2Subtitle === 'string' ? data.scene2Subtitle : isEn ? 'Built for clarity and speed' : 'تجربه‌ای نوین',
    scene3Title: typeof data.scene3Title === 'string' ? data.scene3Title : isEn ? 'Explore Now' : 'همین حالا ببینید',
    scene3Subtitle: typeof data.scene3Subtitle === 'string' ? data.scene3Subtitle : isEn ? 'Click below to learn more' : 'کلیک کنید و وارد شوید',
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

function mapAnnouncementDoc(id: string, data: Record<string, unknown>): AnnouncementRecord {
  const kind: AnnouncementKind =
    data.kind === 'event' || data.kind === 'warning' ? data.kind : 'info';
  return {
    id: typeof data.id === 'string' ? data.id : id,
    title: typeof data.title === 'string' ? data.title : getLanguage() === 'en' ? 'Notice' : 'اطلاعیه',
    message: typeof data.message === 'string' ? data.message : '',
    kind,
    linkUrl: typeof data.linkUrl === 'string' ? data.linkUrl : '',
    active: Boolean(data.active),
    priority: typeof data.priority === 'number' ? data.priority : 10,
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

export function subscribeActiveAds(
  onData: (ads: AdRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, ADS_COLLECTION),
    where('active', '==', true),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapAdDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.priority - b.priority);
      onData(list);
    },
    (error) => {
      if (isFirestoreOfflineError(error)) {
        onError?.(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      try {
        handleFirestoreError(error, OperationType.LIST, ADS_COLLECTION);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function listAllAdsAdmin(): Promise<AdRecord[]> {
  const q = query(collection(db, ADS_COLLECTION), limit(100));
  let snap;
  try {
    snap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ADS_COLLECTION);
  }
  return snap.docs
    .map((d) => mapAdDoc(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => a.priority - b.priority);
}

export async function upsertAdAdmin(input: AdRecordInput): Promise<void> {
  const isEn = getLanguage() === 'en';
  const cleanId = input.id.trim().slice(0, AD_SCHEMA_LIMITS.idMax);
  if (!cleanId || !AD_SCHEMA_LIMITS.idPattern.test(cleanId)) {
    throw new Error(
      isEn
        ? 'Ad ID may only contain English letters, numbers, hyphens, or underscores.'
        : 'شناسه آگهی باید فقط شامل حروف انگلیسی، عدد، خط تیره یا زیرخط باشد.'
    );
  }

  const sanitized = {
    id: cleanId,
    title: sanitizeText(input.title, isEn ? 'New Ad' : 'آگهی جدید', AD_SCHEMA_LIMITS.titleMax),
    tagline: sanitizeText(input.tagline, isEn ? 'Official Game Sponsor' : 'حامی رسمی بازی', AD_SCHEMA_LIMITS.taglineMax),
    url: sanitizeHttpUrl(input.url, 'https://beruzbash.ir/', false),
    imageUrl: sanitizeImageTokenOrUrl(input.imageUrl),
    accentColor: sanitizeAccent(input.accentColor),
    ctaLabel: sanitizeText(input.ctaLabel, isEn ? 'Learn More' : 'مشاهده بیشتر', AD_SCHEMA_LIMITS.ctaLabelMax),
    durationSec: clampInt(input.durationSec, AD_SCHEMA_LIMITS.durationMin, AD_SCHEMA_LIMITS.durationMax),
    priority: clampInt(input.priority, AD_SCHEMA_LIMITS.priorityMin, AD_SCHEMA_LIMITS.priorityMax),
    active: Boolean(input.active),
    scene1Title: sanitizeText(input.scene1Title, isEn ? 'Overview' : 'معرفی', AD_SCHEMA_LIMITS.sceneTitleMax),
    scene1Subtitle: sanitizeText(input.scene1Subtitle, isEn ? 'With Shadows of Persia' : 'همراه با سایه‌های پارس', AD_SCHEMA_LIMITS.sceneSubtitleMax),
    scene2Title: sanitizeText(input.scene2Title, isEn ? 'Features' : 'ویژگی‌ها', AD_SCHEMA_LIMITS.sceneTitleMax),
    scene2Subtitle: sanitizeText(input.scene2Subtitle, isEn ? 'Fast & tailored experience' : 'تجربه اختصاصی و سریع', AD_SCHEMA_LIMITS.sceneSubtitleMax),
    scene3Title: sanitizeText(input.scene3Title, isEn ? 'Get Started' : 'شروع کنید', AD_SCHEMA_LIMITS.sceneTitleMax),
    scene3Subtitle: sanitizeText(input.scene3Subtitle, isEn ? 'Visit now' : 'همین حالا سر بزنید', AD_SCHEMA_LIMITS.sceneSubtitleMax),
  };

  const docPath = `${ADS_COLLECTION}/${cleanId}`;
  const docRef = doc(db, ADS_COLLECTION, cleanId);
  let snap;
  try {
    snap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (snap.exists()) {
    const { id: _id, ...updateFields } = sanitized;
    try {
      await updateDoc(docRef, {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  } else {
    try {
      await setDoc(docRef, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }
}

export async function deleteAdAdmin(id: string): Promise<void> {
  if (!id || !AD_SCHEMA_LIMITS.idPattern.test(id)) {
    throw new Error(getLanguage() === 'en' ? 'Invalid ad ID.' : 'شناسه آگهی نامعتبر است.');
  }
  const path = `${ADS_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, ADS_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultAdsAdmin(overwrite = false): Promise<number> {
  let count = 0;
  for (const seed of getDefaultAdSeeds()) {
    const docRef = doc(db, ADS_COLLECTION, seed.id);
    const snap = await getDoc(docRef);
    if (!snap.exists() || overwrite) {
      await upsertAdAdmin(seed);
      count++;
    }
  }
  return count;
}

export function subscribeActiveAnnouncements(
  onData: (items: AnnouncementRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, ANNOUNCEMENTS_COLLECTION),
    where('active', '==', true),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapAnnouncementDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.priority - b.priority);
      onData(list);
    },
    (error) => {
      if (isFirestoreOfflineError(error)) {
        onError?.(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      try {
        handleFirestoreError(error, OperationType.LIST, ANNOUNCEMENTS_COLLECTION);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function listAllAnnouncementsAdmin(): Promise<AnnouncementRecord[]> {
  const q = query(collection(db, ANNOUNCEMENTS_COLLECTION), limit(50));
  let snap;
  try {
    snap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ANNOUNCEMENTS_COLLECTION);
  }
  return snap.docs
    .map((d) => mapAnnouncementDoc(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => a.priority - b.priority);
}

export async function upsertAnnouncementAdmin(input: AnnouncementInput): Promise<void> {
  const isEn = getLanguage() === 'en';
  const cleanId = input.id.trim().slice(0, ANNOUNCEMENT_SCHEMA_LIMITS.idMax);
  if (!cleanId || !ANNOUNCEMENT_SCHEMA_LIMITS.idPattern.test(cleanId)) {
    throw new Error(
      isEn
        ? 'Announcement ID must contain only English letters, numbers, hyphens, or underscores.'
        : 'شناسه اطلاعیه باید شامل حروف انگلیسی، عدد، خط تیره یا زیرخط باشد.'
    );
  }
  const kind: AnnouncementKind =
    input.kind === 'event' || input.kind === 'warning' ? input.kind : 'info';

  const sanitized = {
    id: cleanId,
    title: sanitizeText(input.title, isEn ? 'New Notice' : 'اطلاعیه جدید', ANNOUNCEMENT_SCHEMA_LIMITS.titleMax),
    message: sanitizeText(input.message, isEn ? 'News in Shadows of Persia' : 'خبر تازه در سایه‌های پارس', ANNOUNCEMENT_SCHEMA_LIMITS.messageMax),
    kind,
    linkUrl: sanitizeHttpUrl(input.linkUrl, '', true),
    active: Boolean(input.active),
    priority: clampInt(
      input.priority,
      ANNOUNCEMENT_SCHEMA_LIMITS.priorityMin,
      ANNOUNCEMENT_SCHEMA_LIMITS.priorityMax
    ),
  };

  const docPath = `${ANNOUNCEMENTS_COLLECTION}/${cleanId}`;
  const docRef = doc(db, ANNOUNCEMENTS_COLLECTION, cleanId);
  let snap;
  try {
    snap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (snap.exists()) {
    const { id: _id, ...updateFields } = sanitized;
    try {
      await updateDoc(docRef, {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  } else {
    try {
      await setDoc(docRef, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }
}

export async function deleteAnnouncementAdmin(id: string): Promise<void> {
  if (!id || !ANNOUNCEMENT_SCHEMA_LIMITS.idPattern.test(id)) {
    throw new Error(getLanguage() === 'en' ? 'Invalid announcement ID.' : 'شناسه اطلاعیه نامعتبر است.');
  }
  const path = `${ANNOUNCEMENTS_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, ANNOUNCEMENTS_COLLECTION, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeRuntimeConfig(
  onData: (cfg: RuntimeConfigRecord) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `${CONFIG_COLLECTION}/${RUNTIME_DOC_ID}`;
  return onSnapshot(
    doc(db, CONFIG_COLLECTION, RUNTIME_DOC_ID),
    (snap) => {
      if (!snap.exists()) {
        onData({ ...DEFAULT_RUNTIME_CONFIG });
        return;
      }
      const d = snap.data() as Record<string, unknown>;
      onData({
        adsEnabled: typeof d.adsEnabled === 'boolean' ? d.adsEnabled : true,
        defaultAdDurationSec:
          typeof d.defaultAdDurationSec === 'number' ? d.defaultAdDurationSec : 10,
        xpMultiplier: typeof d.xpMultiplier === 'number' ? d.xpMultiplier : 1,
        maintenanceMode: typeof d.maintenanceMode === 'boolean' ? d.maintenanceMode : false,
        maintenanceMessage: typeof d.maintenanceMessage === 'string' ? d.maintenanceMessage : '',
        featuredBannerText: typeof d.featuredBannerText === 'string' ? d.featuredBannerText : '',
        updatedBy: typeof d.updatedBy === 'string' ? d.updatedBy : '',
        updatedAtMs: tsToMs(d.updatedAt),
      });
    },
    (error) => {
      if (isFirestoreOfflineError(error)) {
        onError?.(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveRuntimeConfigAdmin(
  cfg: Omit<RuntimeConfigRecord, 'updatedBy' | 'updatedAtMs'>
): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error(
      getLanguage() === 'en' ? 'Sign in with an admin account first.' : 'ابتدا با حساب مدیر وارد شوید.'
    );
  }
  const path = `${CONFIG_COLLECTION}/${RUNTIME_DOC_ID}`;
  const ref = doc(db, CONFIG_COLLECTION, RUNTIME_DOC_ID);
  const payload = {
    adsEnabled: Boolean(cfg.adsEnabled),
    defaultAdDurationSec: clampInt(
      cfg.defaultAdDurationSec,
      RUNTIME_CONFIG_LIMITS.durationMin,
      RUNTIME_CONFIG_LIMITS.durationMax
    ),
    xpMultiplier: clampInt(
      cfg.xpMultiplier,
      RUNTIME_CONFIG_LIMITS.xpMultiplierMin,
      RUNTIME_CONFIG_LIMITS.xpMultiplierMax
    ),
    maintenanceMode: Boolean(cfg.maintenanceMode),
    maintenanceMessage: sanitizeOptionalText(
      cfg.maintenanceMessage,
      RUNTIME_CONFIG_LIMITS.maintenanceMessageMax
    ),
    featuredBannerText: sanitizeOptionalText(
      cfg.featuredBannerText,
      RUNTIME_CONFIG_LIMITS.featuredBannerTextMax
    ),
    updatedBy: user.uid,
    updatedAt: serverTimestamp(),
  };

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (snap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
