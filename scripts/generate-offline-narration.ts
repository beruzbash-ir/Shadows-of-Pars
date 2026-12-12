import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { NARRATION_CATALOG } from '../src/game/narrationCatalog';
import type { SpeakerRole } from '../src/game/types';

const OUT_DIR = path.resolve(process.cwd(), 'public/audio/narration');
const MANIFEST_PATH = path.join(OUT_DIR, 'manifest.json');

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
  zahhak: {
    voiceName: 'Fenrir',
    style:
      'Bitter, imperious, cursed ancient serpent-king speaking Persian with sharp hissing intensity, aristocratic cruelty, and raging pride.',
  },
  aqrab: {
    voiceName: 'Fenrir',
    style:
      'Sinister, clicking, desert mirage scorpion monarch speaking Persian with raspy venomous cadence and arid sand-wind menace.',
  },
  bahman: {
    voiceName: 'Fenrir',
    style:
      'Towering, icy, avalanche-voiced Alborz glacier giant speaking Persian with heavy booming frost-choked resonance.',
  },
  sepahbod: {
    voiceName: 'Charon',
    style:
      'Grave, disciplined, fallen Achaemenid immortal marshal speaking Persian with echoing armored authority and cold tragic pride.',
  },
  ahriman: {
    voiceName: 'Charon',
    style:
      'Ice-cold, hollow, shadowy lord of eternal darkness speaking Persian in a chilling, unhurried, ominous whisper-baritone with dread authority.',
  },
};

function wrapWavIfNeeded(base64: string): Buffer {
  const buf = Buffer.from(base64, 'base64');
  if (
    buf.length >= 44 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WAVE'
  ) {
    return buf;
  }
  const sampleRate = 24000;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + buf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(buf.length, 40);
  return Buffer.concat([header, buf]);
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('Missing GEMINI_API_KEY in environment or .env');
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  let manifest: { version: number; entries: Record<string, string> } = {
    version: 1,
    entries: {},
  };
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    } catch {
      // start fresh
    }
  }

  const ai = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  for (let i = 0; i < NARRATION_CATALOG.length; i++) {
    const item = NARRATION_CATALOG[i];
    const fileName = `${item.id}.wav`;
    const filePath = path.join(OUT_DIR, fileName);
    if (fs.existsSync(filePath) && manifest.entries[item.id]) {
      continue;
    }

    const profile = VOICE_PROFILES[item.speaker] || VOICE_PROFILES.narrator;
    console.log(`[${i + 1}/${NARRATION_CATALOG.length}] Generating ${item.id} (${item.speaker})...`);
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-tts',
      contents: [
        {
          role: 'user',
          parts: [{ text: item.text, speechMetadata: { style: profile.style } }],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: profile.voiceName } },
        },
      },
    });

    const data = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!data) {
      throw new Error(`Empty audio returned for ${item.id}`);
    }
    fs.writeFileSync(filePath, wrapWavIfNeeded(data));
    manifest.entries[item.id] = fileName;
    fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
  }

  console.log(`Done! Offline bundle written to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
