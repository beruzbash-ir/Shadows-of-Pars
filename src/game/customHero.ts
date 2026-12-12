import type {
  CustomHeroArchetype,
  CustomHeroArmorStyle,
  CustomHeroBeardStyle,
  CustomHeroCapeStyle,
  CustomHeroHeadgear,
  CustomHeroProfile,
} from './types';

const CUSTOM_HERO_STORAGE_KEY = 'shp_custom_hero_v1';

const VALID_ARCHETYPES: ReadonlySet<CustomHeroArchetype> = new Set([
  'warrior',
  'assassin',
  'mystic',
  'royal',
]);
const VALID_ARMORS: ReadonlySet<CustomHeroArmorStyle> = new Set([
  'lamellar',
  'robes',
  'shadow',
  'royal',
]);
const VALID_HEADGEARS: ReadonlySet<CustomHeroHeadgear> = new Set([
  'helmet',
  'hood',
  'crown',
  'hair',
  'turban',
  'mask',
]);
const VALID_CAPES: ReadonlySet<CustomHeroCapeStyle> = new Set([
  'leopard',
  'royal',
  'tattered',
  'scarf',
  'none',
]);
const VALID_BEARDS: ReadonlySet<CustomHeroBeardStyle> = new Set([
  'none',
  'short',
  'royal',
]);

function normalizeHex(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

export function normalizeCustomHeroProfile(
  raw: unknown,
  portraitFallback?: string
): CustomHeroProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const archetype = VALID_ARCHETYPES.has(r.archetype as CustomHeroArchetype)
    ? (r.archetype as CustomHeroArchetype)
    : 'warrior';
  const armorStyle = VALID_ARMORS.has(r.armorStyle as CustomHeroArmorStyle)
    ? (r.armorStyle as CustomHeroArmorStyle)
    : 'lamellar';
  const headgear = VALID_HEADGEARS.has(r.headgear as CustomHeroHeadgear)
    ? (r.headgear as CustomHeroHeadgear)
    : 'helmet';
  const capeStyle = VALID_CAPES.has(r.capeStyle as CustomHeroCapeStyle)
    ? (r.capeStyle as CustomHeroCapeStyle)
    : 'royal';
  const beardStyle = VALID_BEARDS.has(r.beardStyle as CustomHeroBeardStyle)
    ? (r.beardStyle as CustomHeroBeardStyle)
    : 'short';

  const nameFa =
    typeof r.nameFa === 'string' && r.nameFa.trim()
      ? r.nameFa.trim().slice(0, 40)
      : 'پهلوان سفارشی';
  const nameEn =
    typeof r.nameEn === 'string' && r.nameEn.trim()
      ? r.nameEn.trim().slice(0, 40)
      : 'Custom Champion';

  return {
    id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `hero-${Date.now()}`,
    nameFa,
    nameEn,
    titleFa:
      typeof r.titleFa === 'string' && r.titleFa.trim()
        ? r.titleFa.trim().slice(0, 60)
        : 'نگهبان فرّ کیانی',
    titleEn:
      typeof r.titleEn === 'string' && r.titleEn.trim()
        ? r.titleEn.trim().slice(0, 60)
        : 'Bearer of Kiani Glory',
    archetype,
    armorStyle,
    headgear,
    capeStyle,
    beardStyle,
    hasPlume: Boolean(r.hasPlume),
    primaryColor: normalizeHex(r.primaryColor, '#5e2330'),
    secondaryColor: normalizeHex(r.secondaryColor, '#1f2848'),
    accentColor: normalizeHex(r.accentColor, '#e0ac48'),
    skinColor: normalizeHex(r.skinColor, '#dca97e'),
    hairColor: normalizeHex(r.hairColor, '#261816'),
    capeColor: normalizeHex(r.capeColor, '#8b2434'),
    eyeColor: normalizeHex(r.eyeColor, '#7fe8ff'),
    auraColor: normalizeHex(r.auraColor, '#f7c85c'),
    bladeColor: normalizeHex(r.bladeColor, '#dce8f8'),
    portraitDataUrl:
      typeof r.portraitDataUrl === 'string' && r.portraitDataUrl.startsWith('data:image/')
        ? r.portraitDataUrl
        : portraitFallback,
    summaryFa:
      typeof r.summaryFa === 'string' && r.summaryFa.trim()
        ? r.summaryFa.trim().slice(0, 200)
        : 'جنگجوی بازسازی‌شده از تصویر شما برای نبرد در هفت‌خوان.',
    summaryEn:
      typeof r.summaryEn === 'string' && r.summaryEn.trim()
        ? r.summaryEn.trim().slice(0, 200)
        : 'A custom Persian champion forged directly from your uploaded artwork.',
    createdAt: typeof r.createdAt === 'number' && Number.isFinite(r.createdAt) ? r.createdAt : Date.now(),
  };
}

export function loadSavedCustomHero(): CustomHeroProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CUSTOM_HERO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeCustomHeroProfile(parsed);
  } catch {
    return null;
  }
}

export function saveCustomHero(profile: CustomHeroProfile | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!profile) {
      window.localStorage.removeItem(CUSTOM_HERO_STORAGE_KEY);
    } else {
      window.localStorage.setItem(CUSTOM_HERO_STORAGE_KEY, JSON.stringify(profile));
    }
  } catch {
    // Storage quota exceeded — try saving without embedded portrait preview
    if (profile?.portraitDataUrl) {
      try {
        const slim = { ...profile, portraitDataUrl: undefined };
        window.localStorage.setItem(CUSTOM_HERO_STORAGE_KEY, JSON.stringify(slim));
      } catch {
        // Ignore storage failure
      }
    }
  }
}

export function clearSavedCustomHero(): void {
  saveCustomHero(null);
}

export async function prepareHeroImageUpload(file: File): Promise<{
  base64: string;
  mimeType: string;
  portraitDataUrl: string;
}> {
  if (!file.type.startsWith('image/')) {
    throw new Error('INVALID_FILE_TYPE');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('IMAGE_DECODE_FAILED'));
      el.src = objectUrl;
    });

    const maxAnalyzeDim = 512;
    const analyzeScale = Math.min(1, maxAnalyzeDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const aw = Math.max(64, Math.round((img.naturalWidth || 256) * analyzeScale));
    const ah = Math.max(64, Math.round((img.naturalHeight || 256) * analyzeScale));
    const analyzeCanvas = document.createElement('canvas');
    analyzeCanvas.width = aw;
    analyzeCanvas.height = ah;
    const actx = analyzeCanvas.getContext('2d');
    if (!actx) throw new Error('CANVAS_UNAVAILABLE');
    actx.drawImage(img, 0, 0, aw, ah);
    const analyzeDataUrl = analyzeCanvas.toDataURL('image/jpeg', 0.88);
    const commaIdx = analyzeDataUrl.indexOf(',');
    const base64 = commaIdx >= 0 ? analyzeDataUrl.slice(commaIdx + 1) : analyzeDataUrl;

    // Compact thumbnail portrait for persistent localStorage preview
    const thumbSize = 180;
    const tScale = Math.min(1, thumbSize / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const tw = Math.max(48, Math.round((img.naturalWidth || 180) * tScale));
    const th = Math.max(48, Math.round((img.naturalHeight || 180) * tScale));
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = tw;
    thumbCanvas.height = th;
    const tctx = thumbCanvas.getContext('2d');
    tctx?.drawImage(img, 0, 0, tw, th);
    const portraitDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.8);

    return {
      base64,
      mimeType: 'image/jpeg',
      portraitDataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
