import { getLanguage } from '../i18n';
import {
  buildNarrationKey,
  findCatalogEntry,
  getNarrationCatalog,
} from './narrationCatalog';
import type { Language, SpeakerRole } from './types';

const DB_NAME = 'shp-offline-narration-v1';
const DB_VERSION = 2;
const STORE_NAME = 'clips';
const MUSIC_STORE_NAME = 'music';

interface StoredAudioRecord {
  key: string;
  id?: string;
  speaker: SpeakerRole;
  mimeType: string;
  data: ArrayBuffer;
  savedAt: number;
}

interface StaticManifest {
  version: number;
  entries: Record<string, string>;
}

export interface OfflineVoicePack {
  format: 'shp-voice-pack-v1';
  createdAt: string;
  clips: Array<{
    key: string;
    id?: string;
    speaker: SpeakerRole;
    mimeType: string;
    base64: string;
  }>;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;
let staticManifestPromise: Promise<StaticManifest | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'key' });
          }
          if (!db.objectStoreNames.contains(MUSIC_STORE_NAME)) {
            db.createObjectStore(MUSIC_STORE_NAME, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

async function loadStaticManifest(): Promise<StaticManifest | null> {
  if (typeof fetch === 'undefined') return null;
  if (!staticManifestPromise) {
    staticManifestPromise = (async () => {
      for (const manifestUrl of ['./assets/audio/narration/manifest.json', '/assets/audio/narration/manifest.json', './audio/narration/manifest.json', '/audio/narration/manifest.json']) {
        try {
          const res = await fetch(manifestUrl, { cache: 'force-cache' });
          if (!res.ok) continue;
          const json = (await res.json()) as StaticManifest;
          if (json && typeof json.entries === 'object') {
            return json;
          }
        } catch {
          // ignore if missing or offline
        }
      }
      return null;
    })();
  }
  return staticManifestPromise;
}

export async function getStaticBundleAudioUrl(
  speaker: SpeakerRole,
  text: string,
  lang: Language = getLanguage()
): Promise<string | null> {
  // Bundled static audio files under /audio/narration are Persian-only
  if (lang === 'en') return null;
  const entry = findCatalogEntry(speaker, text, 'fa');
  if (!entry) return null;
  const manifest = await loadStaticManifest();
  const relFile = manifest?.entries?.[entry.id] || manifest?.entries?.[entry.key];
  if (!relFile) return null;
  return relFile.startsWith('/') || relFile.startsWith('./')
    ? relFile
    : `./assets/audio/narration/${relFile}`;
}

export async function getIndexedDbAudioUrl(
  speaker: SpeakerRole,
  text: string,
  lang: Language = getLanguage()
): Promise<string | null> {
  const db = await openDb();
  if (!db) return null;
  const key = buildNarrationKey(speaker, text, lang);

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const rec = req.result as StoredAudioRecord | undefined;
        if (!rec || !rec.data) {
          resolve(null);
          return;
        }
        const blob = new Blob([rec.data], { type: rec.mimeType || 'audio/wav' });
        resolve(URL.createObjectURL(blob));
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function hasOfflineAudio(
  speaker: SpeakerRole,
  text: string,
  lang: Language = getLanguage()
): Promise<boolean> {
  const staticUrl = await getStaticBundleAudioUrl(speaker, text, lang);
  if (staticUrl) return true;
  const db = await openDb();
  if (!db) return false;
  const key = buildNarrationKey(speaker, text, lang);

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getKey(key);
      req.onsuccess = () => resolve(Boolean(req.result));
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function saveOfflineAudioBase64(
  speaker: SpeakerRole,
  text: string,
  base64: string,
  mimeType = 'audio/wav',
  lang: Language = getLanguage()
): Promise<string> {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const buffer = bytes.buffer.slice(0);
  const key = buildNarrationKey(speaker, text, lang);
  const entry = findCatalogEntry(speaker, text, lang);

  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const record: StoredAudioRecord = {
          key,
          id: entry?.id,
          speaker,
          mimeType,
          data: buffer,
          savedAt: Date.now(),
        };
        store.put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export async function getOfflineAudioStats(lang: Language = getLanguage()): Promise<{
  cachedCount: number;
  staticCount: number;
  totalCount: number;
}> {
  const normLang: Language = lang === 'en' ? 'en' : 'fa';
  const catalog = getNarrationCatalog(normLang);
  const totalCount = catalog.length;
  const staticKeys = new Set<string>();

  if (normLang === 'fa') {
    const manifest = await loadStaticManifest();
    if (manifest?.entries) {
      for (const entry of catalog) {
        if (manifest.entries[entry.id] || manifest.entries[entry.key]) {
          staticKeys.add(entry.key);
        }
      }
    }
  }

  const db = await openDb();
  let dbKeys: string[] = [];
  if (db) {
    dbKeys = await new Promise<string[]>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAllKeys();
        req.onsuccess = () => resolve((req.result as string[]) || []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  const merged = new Set<string>(staticKeys);
  const isEnKey = (k: string) => k.startsWith('en:');
  for (const k of dbKeys) {
    if (normLang === 'en' ? isEnKey(k) : !isEnKey(k)) {
      merged.add(k);
    }
  }

  return {
    cachedCount: merged.size,
    staticCount: staticKeys.size,
    totalCount,
  };
}

export async function clearOfflineAudioCache(): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function exportOfflineVoicePack(): Promise<OfflineVoicePack | null> {
  const db = await openDb();
  if (!db) return null;

  const records = await new Promise<StoredAudioRecord[]>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredAudioRecord[]) || []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });

  if (records.length === 0) return null;

  return {
    format: 'shp-voice-pack-v1',
    createdAt: new Date().toISOString(),
    clips: records.map((rec) => ({
      key: rec.key,
      id: rec.id,
      speaker: rec.speaker,
      mimeType: rec.mimeType || 'audio/wav',
      base64: arrayBufferToBase64(rec.data),
    })),
  };
}

export async function importOfflineVoicePack(jsonText: string): Promise<number> {
  const isEn = getLanguage() === 'en';
  const parsed = JSON.parse(jsonText) as Partial<OfflineVoicePack>;
  if (parsed?.format !== 'shp-voice-pack-v1' || !Array.isArray(parsed.clips)) {
    throw new Error(isEn ? 'Invalid offline voice pack file format.' : 'فرمت فایل بستهٔ صوتی معتبر نیست.');
  }

  const db = await openDb();
  if (!db) {
    throw new Error(
      isEn
        ? 'Browser local storage (IndexedDB) is unavailable.'
        : 'حافظهٔ محلی مرورگر (IndexedDB) در دسترس نیست.'
    );
  }

  let imported = 0;
  await new Promise<void>((resolve, reject) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const clip of parsed.clips!) {
        if (!clip?.key || !clip?.base64) continue;
        const bin = atob(clip.base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        store.put({
          key: clip.key,
          id: clip.id,
          speaker: clip.speaker || 'narrator',
          mimeType: clip.mimeType || 'audio/wav',
          data: bytes.buffer,
          savedAt: Date.now(),
        } satisfies StoredAudioRecord);
        imported++;
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(
          new Error(
            isEn ? 'Error storing offline voice pack.' : 'خطا در ذخیره‌سازی بستهٔ صوتی آفلاین.'
          )
        );
    } catch (err) {
      reject(err);
    }
  });

  return imported;
}

interface StoredMusicRecord {
  id: string;
  mimeType: string;
  data: ArrayBuffer;
  notes?: string;
  savedAt: number;
}

export async function saveOfflineMusicBase64(
  id: string,
  base64: string,
  mimeType = 'audio/mpeg',
  notes = ''
): Promise<string> {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const buffer = bytes.buffer.slice(0);
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(MUSIC_STORE_NAME, 'readwrite');
        const store = tx.objectStore(MUSIC_STORE_NAME);
        const rec: StoredMusicRecord = {
          id,
          mimeType,
          data: buffer,
          notes,
          savedAt: Date.now(),
        };
        store.put(rec);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export async function getOfflineMusicUrl(id: string): Promise<string | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(MUSIC_STORE_NAME, 'readonly');
      const req = tx.objectStore(MUSIC_STORE_NAME).get(id);
      req.onsuccess = () => {
        const rec = req.result as StoredMusicRecord | undefined;
        if (!rec || !rec.data) {
          resolve(null);
          return;
        }
        const blob = new Blob([rec.data], { type: rec.mimeType || 'audio/mpeg' });
        resolve(URL.createObjectURL(blob));
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function clearOfflineMusic(id?: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(MUSIC_STORE_NAME, 'readwrite');
      const store = tx.objectStore(MUSIC_STORE_NAME);
      if (id) {
        store.delete(id);
      } else {
        store.clear();
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
