import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createHash, createVerify } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;
const DISK_CACHE_DIR = '/tmp/shp-tts-cache';
const MUSIC_CACHE_DIR = '/tmp/shp-music-cache';

try {
  fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
  fs.mkdirSync(MUSIC_CACHE_DIR, { recursive: true });
} catch {
  // ignore if read-only fs
}

type SpeakerRole =
  | 'narrator'
  | 'arsham'
  | 'div'
  | 'haman'
  | 'aqrab'
  | 'bahman'
  | 'zahhak'
  | 'sepahbod'
  | 'ahriman'
  | 'simorgh'
  | 'gordafarid'
  | 'mobed'
  | 'mehrnaz'
  | 'qaren';

interface NarrateBody {
  text?: string;
  speaker?: SpeakerRole;
  lang?: 'fa' | 'en';
}

const VOICE_PROFILES: Record<SpeakerRole, { voiceName: string; style: string }> = {
  narrator: {
    voiceName: 'Kore',
    style:
      'Warm, lyrical, mid-alto Persian female Shahnameh storyteller; measured cinematic pacing, rich emotional warmth and ancient poise.',
  },
  arsham: {
    voiceName: 'Charon',
    style:
      'Deep, resonant, heroic adult Persian male warrior-champion; bold baritone timbre, steady solemn authority, and inspiring epic resolve.',
  },
  simorgh: {
    voiceName: 'Zephyr',
    style:
      'Ethereal, luminous, timeless celestial female guardian voice speaking Persian with serene harmonic breathiness, echoing wisdom, and gentle majesty.',
  },
  gordafarid: {
    voiceName: 'Zephyr',
    style:
      'Crisp, fierce, confident young Persian shield-maiden commander; brisk energetic cadence, sharp clarity, and resolute martial courage.',
  },
  mobed: {
    voiceName: 'Puck',
    style:
      'Venerable, aged elder Persian fire-temple priest speaking slowly with raspy gentle dignity, meditative warmth, and sacred devotion.',
  },
  mehrnaz: {
    voiceName: 'Kore',
    style:
      'Soft, melodic, contemplative young Persian astronomer speaking delicately with hushed wonder, gentle rhythm, and scholarly grace.',
  },
  qaren: {
    voiceName: 'Puck',
    style:
      'Earnest, sturdy, broad-shouldered Persian blacksmith-warrior speaking with grounded gravelly conviction, steady rhythm, and brotherly loyalty.',
  },
  div: {
    voiceName: 'Fenrir',
    style:
      'Colossal, booming, thunderous mountain giant demon speaking Persian with cavernous bass resonance, slow crushing weight, and savage roar.',
  },
  haman: {
    voiceName: 'Fenrir',
    style:
      'Heavy, guttural, brutish forest demon speaking Persian with rough growling rasp, aggressive staccato bursts, and menacing swagger.',
  },
  aqrab: {
    voiceName: 'Charon',
    style:
      'Ancient, venomous, armored desert scorpion-king speaking Persian with sinister baritone resonance, icy restraint, and predatory desert authority.',
  },
  bahman: {
    voiceName: 'Fenrir',
    style:
      'Colossal, glacial, thundering mountain frost-titan speaking Persian with deep echoing bass, crushing grandeur, and merciless winter fury.',
  },
  zahhak: {
    voiceName: 'Fenrir',
    style:
      'Bitter, imperious, cursed ancient serpent-king speaking Persian with sharp hissing intensity, aristocratic cruelty, and raging pride.',
  },
  sepahbod: {
    voiceName: 'Charon',
    style:
      'Grim, disciplined, relentless dark royal marshal speaking Persian with sharp metallic command, ruthless clarity, and cold warlord fury.',
  },
  ahriman: {
    voiceName: 'Charon',
    style:
      'Ice-cold, hollow, shadowy lord of eternal darkness speaking Persian in a chilling, unhurried, ominous whisper-baritone with dread authority.',
  },
};

const VOICE_PROFILES_EN: Record<
  SpeakerRole,
  { voiceName: string; fallbackVoiceName: string; style: string }
> = {
  narrator: {
    voiceName: 'Aoede',
    fallbackVoiceName: 'Kore',
    style:
      'Warm, lyrical, mid-alto mythic storyteller speaking fluent dramatic English; measured cinematic pacing, rich emotional warmth, and ancient epic poise.',
  },
  arsham: {
    voiceName: 'Orus',
    fallbackVoiceName: 'Charon',
    style:
      'Deep, resonant, heroic adult male warrior-champion speaking clear noble English; bold baritone timbre, steady solemn authority, and inspiring epic resolve.',
  },
  simorgh: {
    voiceName: 'Zephyr',
    fallbackVoiceName: 'Zephyr',
    style:
      'Ethereal, luminous, timeless celestial female guardian voice speaking English with serene harmonic breathiness, echoing wisdom, and gentle majesty.',
  },
  gordafarid: {
    voiceName: 'Leda',
    fallbackVoiceName: 'Zephyr',
    style:
      'Crisp, fierce, confident young shield-maiden commander speaking sharp energetic English; brisk cadence, clear articulation, and resolute martial courage.',
  },
  mobed: {
    voiceName: 'Puck',
    fallbackVoiceName: 'Puck',
    style:
      'Venerable, aged elder fire-temple priest speaking measured English slowly with raspy gentle dignity, meditative warmth, and sacred devotion.',
  },
  mehrnaz: {
    voiceName: 'Kore',
    fallbackVoiceName: 'Kore',
    style:
      'Soft, melodic, contemplative young astronomer speaking refined English delicately with hushed wonder, gentle rhythm, and scholarly grace.',
  },
  qaren: {
    voiceName: 'Fenrir',
    fallbackVoiceName: 'Puck',
    style:
      'Earnest, sturdy, broad-shouldered master blacksmith-warrior speaking grounded gravelly English with steady rhythm and brotherly loyalty.',
  },
  div: {
    voiceName: 'Alnilam',
    fallbackVoiceName: 'Fenrir',
    style:
      'Colossal, booming, thunderous mountain giant demon speaking English with cavernous bass resonance, slow crushing weight, and savage roar.',
  },
  haman: {
    voiceName: 'Rasalgethi',
    fallbackVoiceName: 'Fenrir',
    style:
      'Heavy, guttural, brutish forest demon speaking English with rough growling rasp, aggressive staccato bursts, and menacing swagger.',
  },
  aqrab: {
    voiceName: 'Charon',
    fallbackVoiceName: 'Charon',
    style:
      'Ancient, venomous, armored desert scorpion-king speaking English with sinister baritone resonance, icy restraint, and predatory authority.',
  },
  bahman: {
    voiceName: 'Enceladus',
    fallbackVoiceName: 'Fenrir',
    style:
      'Colossal, glacial, thundering mountain frost-titan speaking English with deep echoing bass, crushing grandeur, and merciless winter fury.',
  },
  zahhak: {
    voiceName: 'Algieba',
    fallbackVoiceName: 'Fenrir',
    style:
      'Bitter, imperious, cursed ancient serpent-king speaking English with sharp hissing intensity, aristocratic cruelty, and raging pride.',
  },
  sepahbod: {
    voiceName: 'Iapetus',
    fallbackVoiceName: 'Charon',
    style:
      'Grim, disciplined, relentless dark royal marshal speaking English with sharp metallic command, ruthless clarity, and cold warlord fury.',
  },
  ahriman: {
    voiceName: 'Umbriel',
    fallbackVoiceName: 'Charon',
    style:
      'Ice-cold, hollow, shadowy lord of eternal darkness speaking English in a chilling, unhurried, ominous whisper-baritone with dread authority.',
  },
};

const MAX_CACHE_ENTRIES = 160;
const audioCache = new Map<string, string>();
const inflightRequests = new Map<string, Promise<string>>();

function diskCachePath(key: string): string {
  const hash = createHash('sha256').update(key).digest('hex');
  return path.join(DISK_CACHE_DIR, `${hash}.wav.b64`);
}

function getCachedAudio(key: string): string | undefined {
  const hit = audioCache.get(key);
  if (hit !== undefined) {
    audioCache.delete(key);
    audioCache.set(key, hit);
    return hit;
  }
  try {
    const file = diskCachePath(key);
    if (fs.existsSync(file)) {
      const b64 = fs.readFileSync(file, 'utf8').trim();
      if (b64) {
        setMemoryCache(key, b64);
        return b64;
      }
    }
  } catch {
    // ignore disk read errors
  }
  return undefined;
}

function setMemoryCache(key: string, base64: string): void {
  if (audioCache.has(key)) {
    audioCache.delete(key);
  } else if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey !== undefined) {
      audioCache.delete(oldestKey);
    }
  }
  audioCache.set(key, base64);
}

function setCachedAudio(key: string, base64: string): void {
  setMemoryCache(key, base64);
  try {
    fs.writeFileSync(diskCachePath(key), base64, 'utf8');
  } catch {
    // ignore disk write errors
  }
}

function wrapPcmAsWavIfNeeded(base64: string, mimeType?: string): string {
  const buf = Buffer.from(base64, 'base64');
  // Check if payload already has RIFF/WAVE header
  if (
    buf.length >= 44 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WAVE'
  ) {
    return base64;
  }
  if (mimeType && mimeType.toLowerCase().includes('wav') && buf.length >= 44) {
    return base64;
  }
  // Wrap headerless 24kHz mono 16-bit LE PCM in a 44-byte RIFF/WAV header
  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + buf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(buf.length, 40);
  return Buffer.concat([header, buf]).toString('base64');
}

let cachedClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

function classifyUpstreamError(
  err: unknown,
  lang: 'fa' | 'en' = 'fa'
): {
  status: number;
  code: 'quota' | 'auth' | 'config' | 'upstream';
  message: string;
} {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const upper = raw.toUpperCase();
  const isEn = lang === 'en';

  if (raw.includes('GEMINI_API_KEY')) {
    return {
      status: 503,
      code: 'config',
      message: isEn
        ? 'Narration service API key (GEMINI_API_KEY) is not configured in Settings > Secrets.'
        : 'کلید سرویس روایت صوتی (GEMINI_API_KEY) در Settings > Secrets تنظیم نشده است.',
    };
  }
  if (upper.includes('429') || upper.includes('RESOURCE_EXHAUSTED') || upper.includes('QUOTA')) {
    return {
      status: 429,
      code: 'quota',
      message: isEn
        ? 'AI voice daily quota reached. Select a billed API key in Settings > Secrets or switch to browser voice / subtitles.'
        : 'سقف سهمیهٔ روزانهٔ صدای هوش مصنوعی تکمیل شده است. برای افزایش سهمیه، کلید دارای صورتحساب را در Settings > Secrets انتخاب کنید یا از صدای مرورگر استفاده نمایید.',
    };
  }
  if (
    upper.includes('403') ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('401')
  ) {
    return {
      status: 403,
      code: 'auth',
      message: isEn
        ? 'Gemini API key is invalid or lacks permission. Please verify it in Settings > Secrets.'
        : 'کلید Gemini API معتبر نیست یا مجوز دسترسی ندارد. لطفاً کلید خود را در Settings > Secrets بررسی کنید.',
    };
  }
  return {
    status: 500,
    code: 'upstream',
    message: isEn
      ? 'AI voice synthesis service is temporarily unavailable. Browser voice or subtitles remain active.'
      : 'سرویس تولید صدای هوش مصنوعی موقتاً در دسترس نیست. می‌توانید از صدای مرورگر یا زیرنویس استفاده کنید.',
  };
}

async function generateSpeech(
  text: string,
  speaker: SpeakerRole,
  lang: 'fa' | 'en' = 'fa'
): Promise<string> {
  const profiles = lang === 'en' ? VOICE_PROFILES_EN : VOICE_PROFILES;
  const profile = profiles[speaker] ?? profiles.narrator;
  const primaryVoice: string = profile.voiceName;
  const fallbackVoice: string =
    'fallbackVoiceName' in profile && typeof profile.fallbackVoiceName === 'string'
      ? profile.fallbackVoiceName
      : primaryVoice;
  const ai = getGeminiClient();

  let lastErr: unknown;
  let useFallbackVoice = false;
  for (let attempt = 0; attempt < 3; attempt++) {
    const activeVoice = useFallbackVoice ? fallbackVoice : primaryVoice;
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style: profile.style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: activeVoice,
              },
            },
          },
        },
      });

      const part = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = part?.data;
      if (!base64Audio) {
        throw new Error('TTS model returned an empty audio payload.');
      }
      return wrapPcmAsWavIfNeeded(base64Audio, part?.mimeType);
    } catch (err) {
      lastErr = err;
      const errMsg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      if (
        !useFallbackVoice &&
        fallbackVoice !== activeVoice &&
        (errMsg.includes('voice') || errMsg.includes('invalid') || errMsg.includes('not found'))
      ) {
        useFallbackVoice = true;
        continue;
      }
      const classified = classifyUpstreamError(err, lang);
      // Do not retry non-transient quota/auth/config errors
      if (classified.code === 'quota' || classified.code === 'auth' || classified.code === 'config') {
        throw err;
      }
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}

interface GeneratedCustomHeroJson {
  nameFa: string;
  nameEn: string;
  titleFa: string;
  titleEn: string;
  archetype: 'warrior' | 'assassin' | 'mystic' | 'royal';
  armorStyle: 'lamellar' | 'robes' | 'shadow' | 'royal';
  headgear: 'helmet' | 'hood' | 'crown' | 'hair' | 'turban' | 'mask';
  capeStyle: 'leopard' | 'royal' | 'tattered' | 'scarf' | 'none';
  beardStyle: 'none' | 'short' | 'royal';
  hasPlume: boolean;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  skinColor: string;
  hairColor: string;
  capeColor: string;
  eyeColor: string;
  auraColor: string;
  bladeColor: string;
  summaryFa: string;
  summaryEn: string;
}

function sanitizeHexColor(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`.toLowerCase();
  }
  return fallback;
}

async function analyzeCustomHeroImage(
  imageBase64: string,
  mimeType: string,
  preferredName?: string
): Promise<GeneratedCustomHeroJson> {
  const ai = getGeminiClient();
  const safeNameHint = preferredName?.trim()
    ? `Player requested character name: "${preferredName.trim()}". Use or adapt it cleanly in both English and Persian.`
    : 'Invent an epic Shahnameh-inspired hero name in both Persian and English.';

  const prompt = [
    'Analyze the uploaded character image carefully and translate its exact visual silhouette, outfit, armor, headgear, hair/beard, cape, skin tone, weapon glow, and color palette into a playable hero specification for a 2D/3D Persian action-platformer game ("Shadows of Persia").',
    safeNameHint,
    'Rules:',
    '- Match colors faithfully from the image using 6-digit hex strings (#rrggbb).',
    '- Choose the closest armorStyle (lamellar, robes, shadow, royal), headgear (helmet, hood, crown, hair, turban, mask), capeStyle (leopard, royal, tattered, scarf, none), beardStyle (none, short, royal), and archetype (warrior, assassin, mystic, royal).',
    '- Set hasPlume true only if the character wears a helmet crest, feathers, or flowing top ornament.',
    '- Write concise epic descriptions in both Persian (summaryFa) and English (summaryEn).',
  ].join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
          { text: prompt },
        ],
      },
    ],
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          nameFa: { type: Type.STRING },
          nameEn: { type: Type.STRING },
          titleFa: { type: Type.STRING },
          titleEn: { type: Type.STRING },
          archetype: { type: Type.STRING, enum: ['warrior', 'assassin', 'mystic', 'royal'] },
          armorStyle: { type: Type.STRING, enum: ['lamellar', 'robes', 'shadow', 'royal'] },
          headgear: { type: Type.STRING, enum: ['helmet', 'hood', 'crown', 'hair', 'turban', 'mask'] },
          capeStyle: { type: Type.STRING, enum: ['leopard', 'royal', 'tattered', 'scarf', 'none'] },
          beardStyle: { type: Type.STRING, enum: ['none', 'short', 'royal'] },
          hasPlume: { type: Type.BOOLEAN },
          primaryColor: { type: Type.STRING },
          secondaryColor: { type: Type.STRING },
          accentColor: { type: Type.STRING },
          skinColor: { type: Type.STRING },
          hairColor: { type: Type.STRING },
          capeColor: { type: Type.STRING },
          eyeColor: { type: Type.STRING },
          auraColor: { type: Type.STRING },
          bladeColor: { type: Type.STRING },
          summaryFa: { type: Type.STRING },
          summaryEn: { type: Type.STRING },
        },
        required: [
          'nameFa',
          'nameEn',
          'titleFa',
          'titleEn',
          'archetype',
          'armorStyle',
          'headgear',
          'capeStyle',
          'beardStyle',
          'hasPlume',
          'primaryColor',
          'secondaryColor',
          'accentColor',
          'skinColor',
          'hairColor',
          'capeColor',
          'eyeColor',
          'auraColor',
          'bladeColor',
          'summaryFa',
          'summaryEn',
        ],
      },
    },
  });

  const text = response.text?.trim() ?? '';
  if (!text) {
    throw new Error('Character generator returned an empty response.');
  }
  const parsed = JSON.parse(text) as Partial<GeneratedCustomHeroJson>;
  return {
    nameFa: (parsed.nameFa || preferredName || 'پهلوان سایه‌ها').slice(0, 40),
    nameEn: (parsed.nameEn || preferredName || 'Champion of Shadows').slice(0, 40),
    titleFa: (parsed.titleFa || 'نگهبان فرّ کیانی').slice(0, 60),
    titleEn: (parsed.titleEn || 'Bearer of Kiani Glory').slice(0, 60),
    archetype:
      parsed.archetype === 'assassin' || parsed.archetype === 'mystic' || parsed.archetype === 'royal'
        ? parsed.archetype
        : 'warrior',
    armorStyle:
      parsed.armorStyle === 'robes' || parsed.armorStyle === 'shadow' || parsed.armorStyle === 'royal'
        ? parsed.armorStyle
        : 'lamellar',
    headgear:
      parsed.headgear === 'hood' ||
      parsed.headgear === 'crown' ||
      parsed.headgear === 'hair' ||
      parsed.headgear === 'turban' ||
      parsed.headgear === 'mask'
        ? parsed.headgear
        : 'helmet',
    capeStyle:
      parsed.capeStyle === 'leopard' ||
      parsed.capeStyle === 'tattered' ||
      parsed.capeStyle === 'scarf' ||
      parsed.capeStyle === 'none'
        ? parsed.capeStyle
        : 'royal',
    beardStyle:
      parsed.beardStyle === 'none' || parsed.beardStyle === 'royal' ? parsed.beardStyle : 'short',
    hasPlume: Boolean(parsed.hasPlume),
    primaryColor: sanitizeHexColor(parsed.primaryColor, '#5e2330'),
    secondaryColor: sanitizeHexColor(parsed.secondaryColor, '#1f2848'),
    accentColor: sanitizeHexColor(parsed.accentColor, '#e0ac48'),
    skinColor: sanitizeHexColor(parsed.skinColor, '#dca97e'),
    hairColor: sanitizeHexColor(parsed.hairColor, '#261816'),
    capeColor: sanitizeHexColor(parsed.capeColor, '#8b2434'),
    eyeColor: sanitizeHexColor(parsed.eyeColor, '#7fe8ff'),
    auraColor: sanitizeHexColor(parsed.auraColor, '#f7c85c'),
    bladeColor: sanitizeHexColor(parsed.bladeColor, '#dce8f8'),
    summaryFa: (parsed.summaryFa || 'جنگجوی بازسازی‌شده از تصویر شما.').slice(0, 200),
    summaryEn: (parsed.summaryEn || 'A custom warrior forged from your artwork.').slice(0, 200),
  };
}

type MusicVariant = 'epic' | 'boss';

const MUSIC_PROMPTS: Record<MusicVariant, string> = {
  epic:
    'Instrumental epic ancient Persian cinematic soundtrack featuring authentic traditional Iranian instruments: powerful resonant Daf frame drum with shimmering brass jingle rings, expressive soulful wooden Ney reed flute melody in Persian Dastgah Chahargah mode, Santur hammered dulcimer arpeggios, and deep Tanbur bass drone. Mythic Shahnameh heroic atmosphere, seamless steady pulse around 96 BPM, purely instrumental with no vocals or singing.',
  boss:
    'Instrumental intense ancient Persian war soundtrack featuring driving Daf frame drum and deep Dohol battle percussion with metallic ring accents, dramatic soaring Ney reed flute, bowed Kamancheh strings, and rhythmic Tar ostinato in Persian Dastgah Homayoun mode. Heroic boss battle tension around 128 BPM, purely instrumental with no vocals.',
};

function resolveBundleMusicPath(): string | null {
  const candidates = [
    path.resolve(__dirname, 'public/audio/music/epic-persian-theme.mp3'),
    path.resolve(__dirname, 'dist/audio/music/epic-persian-theme.mp3'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) return p;
    } catch {
      // ignore
    }
  }
  return null;
}

function musicCachePaths(variant: MusicVariant): { audioFile: string; metaFile: string } {
  return {
    audioFile: path.join(MUSIC_CACHE_DIR, `${variant}-persian-daf-ney.bin`),
    metaFile: path.join(MUSIC_CACHE_DIR, `${variant}-persian-daf-ney.json`),
  };
}

function readCachedMusic(
  variant: MusicVariant
): { buffer: Buffer; mimeType: string; notes?: string } | null {
  try {
    const { audioFile, metaFile } = musicCachePaths(variant);
    if (!fs.existsSync(audioFile)) return null;
    const buffer = fs.readFileSync(audioFile);
    if (!buffer || buffer.length === 0) return null;
    let mimeType = 'audio/mpeg';
    let notes = '';
    if (fs.existsSync(metaFile)) {
      const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8')) as {
        mimeType?: string;
        notes?: string;
      };
      if (meta.mimeType) mimeType = meta.mimeType;
      if (meta.notes) notes = meta.notes;
    }
    return { buffer, mimeType, notes };
  } catch {
    return null;
  }
}

function writeCachedMusic(
  variant: MusicVariant,
  buffer: Buffer,
  mimeType: string,
  notes: string
): void {
  try {
    const { audioFile, metaFile } = musicCachePaths(variant);
    fs.writeFileSync(audioFile, buffer);
    fs.writeFileSync(metaFile, JSON.stringify({ mimeType, notes, savedAt: Date.now() }), 'utf8');
  } catch {
    // ignore disk cache errors
  }
}

const inflightMusic = new Map<
  string,
  Promise<{ buffer: Buffer; mimeType: string; notes: string }>
>();

async function generatePersianEpicMusic(
  variant: MusicVariant,
  shortClip = false
): Promise<{ buffer: Buffer; mimeType: string; notes: string }> {
  const ai = getGeminiClient();
  const model = shortClip ? 'lyria-3-clip-preview' : 'lyria-3-pro-preview';
  const prompt = MUSIC_PROMPTS[variant] ?? MUSIC_PROMPTS.epic;

  const response = await ai.models.generateContentStream({
    model,
    contents: prompt,
  });

  const audioChunks: Buffer[] = [];
  let notes = '';
  let mimeType = 'audio/mpeg';

  for await (const chunk of response) {
    const parts = chunk.candidates?.[0]?.content?.parts;
    if (!parts) continue;
    for (const part of parts) {
      if (part.inlineData?.data) {
        if (audioChunks.length === 0 && part.inlineData.mimeType) {
          mimeType = part.inlineData.mimeType;
        }
        audioChunks.push(Buffer.from(part.inlineData.data, 'base64'));
      }
      if (part.text) {
        notes += part.text;
      }
    }
  }

  if (audioChunks.length === 0) {
    throw new Error('Lyria music model returned no audio data.');
  }

  const buffer = Buffer.concat(audioChunks);
  writeCachedMusic(variant, buffer, mimeType, notes.trim());
  return { buffer, mimeType, notes: notes.trim() };
}

const GOOGLE_SECURETOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const BOOTSTRAPPED_ADMIN_EMAIL = 'beruzbash.ir@gmail.com';

let cachedFirebaseProjectId: string | null = null;
function getFirebaseProjectId(): string {
  if (cachedFirebaseProjectId) return cachedFirebaseProjectId;
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: string };
    cachedFirebaseProjectId = typeof parsed.projectId === 'string' ? parsed.projectId : '';
  } catch {
    cachedFirebaseProjectId = '';
  }
  return cachedFirebaseProjectId;
}

let cachedCerts: { certs: Record<string, string>; expiresAtMs: number } | null = null;
async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && now < cachedCerts.expiresAtMs) {
    return cachedCerts.certs;
  }
  const resp = await fetch(GOOGLE_SECURETOKEN_CERTS_URL);
  if (!resp.ok) {
    throw new Error(`Unable to fetch Firebase verification certificates (${resp.status}).`);
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.min(3600, Math.max(60, Number(maxAgeMatch[1]))) : 300;
  cachedCerts = { certs, expiresAtMs: now + maxAgeSec * 1000 };
  return certs;
}

function decodeBase64Url(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64');
}

interface VerifiedAdminClaims {
  uid: string;
  email: string;
}

async function verifyFirebaseAdminToken(token: string): Promise<VerifiedAdminClaims> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid token format.');
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(decodeBase64Url(headerB64).toString('utf8')) as {
    alg?: string;
    kid?: string;
  };
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token algorithm or missing key ID.');
  }

  const certs = await getFirebasePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error('Unknown signing certificate.');
  }

  const verifier = createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const sigValid = verifier.verify(certPem, decodeBase64Url(sigB64));
  if (!sigValid) {
    throw new Error('Invalid token signature.');
  }

  const payload = JSON.parse(decodeBase64Url(payloadB64).toString('utf8')) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };

  const projectId = getFirebaseProjectId();
  const nowSec = Math.floor(Date.now() / 1000);
  if (!projectId || payload.aud !== projectId) {
    throw new Error('Invalid token audience.');
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Invalid token issuer.');
  }
  if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 128) {
    throw new Error('Invalid token subject.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Token expired.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Invalid token issued-at time.');
  }
  if (payload.email_verified !== true || typeof payload.email !== 'string') {
    throw new Error('Verified email required.');
  }

  const allowedEmails = (process.env.ADMIN_EMAILS || BOOTSTRAPPED_ADMIN_EMAIL)
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (!allowedEmails.includes(payload.email.toLowerCase())) {
    throw new Error('ADMIN_FORBIDDEN');
  }

  return { uid: payload.sub, email: payload.email };
}

interface AdminAuthenticatedRequest extends Request {
  adminClaims?: VerifiedAdminClaims;
}

async function requireAdminAuth(
  req: AdminAuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'احراز هویت مدیر انجام نشده است.' });
    return;
  }
  try {
    req.adminClaims = await verifyFirebaseAdminToken(match[1].trim());
    next();
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'ADMIN_FORBIDDEN') {
      res.status(403).json({ error: 'حساب شما دسترسی مدیریت سرور را ندارد.' });
      return;
    }
    res.status(401).json({ error: 'نشست احراز هویت مدیر معتبر نیست یا منقضی شده است.' });
  }
}

function countFilesInDir(dirPath: string): number {
  try {
    if (!fs.existsSync(dirPath)) return 0;
    return fs.readdirSync(dirPath).length;
  } catch {
    return 0;
  }
}

function clearDirectoryFiles(dirPath: string): number {
  const resolvedBase = path.resolve(dirPath);
  let removed = 0;
  try {
    if (!fs.existsSync(resolvedBase)) return 0;
    for (const entry of fs.readdirSync(resolvedBase)) {
      const target = path.resolve(resolvedBase, entry);
      if (!target.startsWith(resolvedBase + path.sep)) continue;
      try {
        if (fs.statSync(target).isFile()) {
          fs.unlinkSync(target);
          removed++;
        }
      } catch {
        // ignore single file removal errors
      }
    }
  } catch {
    // ignore dir read errors
  }
  return removed;
}

async function startServer(): Promise<void> {
  const app = express();

  app.post('/api/character/generate', express.json({ limit: '6mb' }), async (req, res) => {
    const body = (req.body || {}) as {
      imageBase64?: unknown;
      mimeType?: unknown;
      preferredName?: unknown;
    };
    const rawBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const mimeType =
      typeof body.mimeType === 'string' && body.mimeType.startsWith('image/')
        ? body.mimeType
        : 'image/jpeg';
    const preferredName =
      typeof body.preferredName === 'string' ? body.preferredName.trim().slice(0, 40) : '';

    if (!rawBase64) {
      res.status(400).json({ error: 'تصویر کارکتر ارسال نشده است.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        code: 'config',
        error: 'کلید سرویس هوش مصنوعی (GEMINI_API_KEY) در Settings > Secrets تنظیم نشده است.',
      });
      return;
    }

    try {
      const profile = await analyzeCustomHeroImage(rawBase64, mimeType, preferredName);
      res.json({
        ok: true,
        profile: {
          ...profile,
          id: `hero-${Date.now()}`,
          createdAt: Date.now(),
        },
      });
    } catch (err: unknown) {
      const classified = classifyUpstreamError(err);
      res.status(classified.status).json({
        code: classified.code,
        error: classified.message,
      });
    }
  });

  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      ttsConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.get('/api/admin/overview', requireAdminAuth, (req: AdminAuthenticatedRequest, res) => {
    res.json({
      ok: true,
      uptimeSec: Math.round(process.uptime()),
      ttsConfigured: Boolean(process.env.GEMINI_API_KEY),
      ttsMemoryCacheCount: audioCache.size,
      ttsDiskCacheCount: countFilesInDir(DISK_CACHE_DIR),
      musicBundleAvailable: Boolean(resolveBundleMusicPath()),
      musicCachedEpic: Boolean(readCachedMusic('epic')),
      musicCachedBoss: Boolean(readCachedMusic('boss')),
      adminEmail: req.adminClaims?.email ?? '',
      timestamp: Date.now(),
    });
  });

  app.post('/api/admin/cache/clear', requireAdminAuth, (req, res) => {
    const body = (req.body || {}) as { target?: unknown };
    const target =
      body.target === 'tts' || body.target === 'music' || body.target === 'all'
        ? body.target
        : 'tts';

    let clearedFiles = 0;
    if (target === 'tts' || target === 'all') {
      audioCache.clear();
      clearedFiles += clearDirectoryFiles(DISK_CACHE_DIR);
    }
    if (target === 'music' || target === 'all') {
      clearedFiles += clearDirectoryFiles(MUSIC_CACHE_DIR);
    }

    res.json({ ok: true, target, clearedFiles });
  });

  app.post('/api/narrate', async (req, res) => {
    const body = (req.body || {}) as NarrateBody;
    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    const speaker: SpeakerRole =
      body.speaker && body.speaker in VOICE_PROFILES ? body.speaker : 'narrator';
    const lang: 'fa' | 'en' =
      body.lang === 'en'
        ? 'en'
        : body.lang === 'fa'
          ? 'fa'
          : /[\u0600-\u06FF]/.test(rawText)
            ? 'fa'
            : 'en';

    if (!rawText) {
      res.status(400).json({
        error: lang === 'en' ? 'Narration text cannot be empty.' : 'متن روایت نمی‌تواند خالی باشد.',
      });
      return;
    }

    const text = rawText.slice(0, 600);
    const cacheKey = `v3:${lang}:${speaker}:${text}`;

    const cached = getCachedAudio(cacheKey) ?? (lang === 'fa' ? getCachedAudio(`v2:${speaker}:${text}`) : undefined);
    if (cached) {
      res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        code: 'config',
        error:
          lang === 'en'
            ? 'Narration service API key (GEMINI_API_KEY) is not configured in Settings > Secrets.'
            : 'کلید سرویس روایت صوتی (GEMINI_API_KEY) در Settings > Secrets تنظیم نشده است.',
      });
      return;
    }

    try {
      let pending = inflightRequests.get(cacheKey);
      if (!pending) {
        pending = generateSpeech(text, speaker, lang);
        inflightRequests.set(cacheKey, pending);
      }
      const audioBase64 = await pending;
      inflightRequests.delete(cacheKey);
      setCachedAudio(cacheKey, audioBase64);
      res.json({ audioBase64, mimeType: 'audio/wav', cached: false });
    } catch (err: unknown) {
      inflightRequests.delete(cacheKey);
      const classified = classifyUpstreamError(err, lang);
      res.status(classified.status).json({
        code: classified.code,
        error: classified.message,
      });
    }
  });

  app.get('/api/music/status', (_req, res) => {
    const hasBundle = Boolean(resolveBundleMusicPath());
    const hasCachedEpic = Boolean(readCachedMusic('epic'));
    const hasCachedBoss = Boolean(readCachedMusic('boss'));
    res.json({
      ok: true,
      configured: Boolean(process.env.GEMINI_API_KEY),
      hasBundle,
      hasCachedEpic,
      hasCachedBoss,
      hasAnyTrack: hasBundle || hasCachedEpic,
    });
  });

  app.get('/api/music/epic', (req, res) => {
    const variant: MusicVariant = req.query.variant === 'boss' ? 'boss' : 'epic';
    const cached = readCachedMusic(variant);
    if (cached) {
      res.setHeader('Content-Type', cached.mimeType || 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(cached.buffer);
      return;
    }
    if (variant === 'epic') {
      const bundlePath = resolveBundleMusicPath();
      if (bundlePath) {
        res.sendFile(bundlePath);
        return;
      }
    }
    res.status(404).json({ error: 'هنوز قطعه موسیقی تولیدشده‌ای در سرور ذخیره نشده است.' });
  });

  app.post('/api/music/generate', async (req, res) => {
    const body = (req.body || {}) as {
      variant?: MusicVariant;
      shortClip?: boolean;
      force?: boolean;
    };
    const variant: MusicVariant = body.variant === 'boss' ? 'boss' : 'epic';
    const shortClip = Boolean(body.shortClip);
    const force = Boolean(body.force);

    if (!force) {
      const cached = readCachedMusic(variant);
      if (cached) {
        res.json({
          ok: true,
          variant,
          mimeType: cached.mimeType,
          audioBase64: cached.buffer.toString('base64'),
          audioUrl: `/api/music/epic?variant=${variant}&t=${Date.now()}`,
          notes: cached.notes || '',
          cached: true,
        });
        return;
      }
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        code: 'config',
        error:
          'برای تولید موسیقی با مدل Lyria، ابتدا کلید دارای صورتحساب (Paid API Key) را در Settings > Secrets انتخاب کنید.',
      });
      return;
    }

    const inflightKey = `${variant}:${shortClip ? 'clip' : 'pro'}`;
    try {
      let pending = inflightMusic.get(inflightKey);
      if (!pending) {
        pending = generatePersianEpicMusic(variant, shortClip);
        inflightMusic.set(inflightKey, pending);
      }
      const result = await pending;
      inflightMusic.delete(inflightKey);
      res.json({
        ok: true,
        variant,
        mimeType: result.mimeType,
        audioBase64: result.buffer.toString('base64'),
        audioUrl: `/api/music/epic?variant=${variant}&t=${Date.now()}`,
        notes: result.notes,
        cached: false,
      });
    } catch (err: unknown) {
      inflightMusic.delete(inflightKey);
      const raw = err instanceof Error ? err.message : String(err ?? '');
      const upper = raw.toUpperCase();
      if (upper.includes('429') || upper.includes('RESOURCE_EXHAUSTED') || upper.includes('QUOTA')) {
        res.status(429).json({
          code: 'quota',
          error:
            'مدل تولید موسیقی Lyria نیازمند کلید API دارای صورتحساب (Paid Tier) است. لطفاً کلید دارای Billing را در Settings > Secrets انتخاب کنید.',
        });
        return;
      }
      if (
        upper.includes('403') ||
        upper.includes('PERMISSION_DENIED') ||
        upper.includes('API_KEY_INVALID') ||
        upper.includes('401')
      ) {
        res.status(403).json({
          code: 'auth',
          error:
            'کلید Gemini API مجوز دسترسی به مدل Lyria را ندارد. لطفاً کلید دارای صورتحساب خود را در Settings > Secrets بررسی و انتخاب کنید.',
        });
        return;
      }
      const classified = classifyUpstreamError(err);
      res.status(classified.status).json({
        code: classified.code,
        error: classified.message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Shadows of Persia server listening on http://localhost:${PORT}`);
  });
}

startServer();
