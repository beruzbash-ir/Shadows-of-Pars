import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import { getLanguage } from '../i18n';

// Synchronized verbatim with firebase-blueprint.json
export const ARENA_SCHEMA_LIMITS = {
  uidPattern: /^[a-zA-Z0-9_\-]+$/,
  uidMax: 128,
  displayNameMin: 1,
  displayNameMax: 40,
  photoUrlMax: 512,
  scoreMin: 0,
  scoreMax: 10_000_000,
  waveMin: 1,
  waveMax: 999,
  killsMin: 0,
  killsMax: 100_000,
  maxComboMin: 0,
  maxComboMax: 10_000,
  biomeIndexMin: 0,
  biomeIndexMax: 6,
  biomeNameMin: 1,
  biomeNameMax: 64,
  heroLevelMin: 1,
  heroLevelMax: 20,
  weaponNameMin: 1,
  weaponNameMax: 64,
} as const;

export interface ArenaLeaderboardEntry {
  uid: string;
  displayName: string;
  photoUrl: string;
  score: number;
  wave: number;
  kills: number;
  maxCombo: number;
  biomeIndex: number;
  biomeName: string;
  heroLevel: number;
  weaponName: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SubmitArenaScoreInput {
  displayName: string;
  score: number;
  wave: number;
  kills: number;
  maxCombo: number;
  biomeIndex: number;
  biomeName: string;
  heroLevel: number;
  weaponName: string;
}

export interface SubmitArenaScoreResult {
  status: 'created' | 'updated' | 'not_beaten';
  entry: ArenaLeaderboardEntry;
}

const ARENA_COLLECTION = 'arena_scores';

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function sanitizeText(raw: string, fallback: string, maxLen: number): string {
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return fallback.slice(0, maxLen);
  return cleaned.slice(0, maxLen);
}

function sanitizePhotoUrl(raw: string | null | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return '';
  return trimmed.slice(0, ARENA_SCHEMA_LIMITS.photoUrlMax);
}

function timestampToMs(ts: unknown): number {
  if (ts && typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

function mapDocToEntry(id: string, data: Record<string, unknown>): ArenaLeaderboardEntry {
  const isEn = getLanguage() === 'en';
  return {
    uid: typeof data.uid === 'string' ? data.uid : id,
    displayName:
      typeof data.displayName === 'string'
        ? data.displayName
        : isEn
          ? 'Nameless Champion'
          : 'پهلوان بی‌نام',
    photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
    score: typeof data.score === 'number' ? data.score : 0,
    wave: typeof data.wave === 'number' ? data.wave : 1,
    kills: typeof data.kills === 'number' ? data.kills : 0,
    maxCombo: typeof data.maxCombo === 'number' ? data.maxCombo : 0,
    biomeIndex: typeof data.biomeIndex === 'number' ? data.biomeIndex : 0,
    biomeName: typeof data.biomeName === 'string' ? data.biomeName : isEn ? 'Persepolis' : 'تخت جمشید',
    heroLevel: typeof data.heroLevel === 'number' ? data.heroLevel : 1,
    weaponName: typeof data.weaponName === 'string' ? data.weaponName : isEn ? 'Iron Sword' : 'شمشیر آهنین',
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeTopArenaScores(
  limitCount: number,
  onData: (entries: ArenaLeaderboardEntry[]) => void,
  onError: (err: Error) => void
): () => void {
  const safeLimit = clampInt(limitCount, 1, 100);
  const q = query(
    collection(db, ARENA_COLLECTION),
    where('score', '>=', 0),
    orderBy('score', 'desc'),
    limit(safeLimit)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => mapDocToEntry(d.id, d.data() as Record<string, unknown>));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ARENA_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function getUserBestArenaScore(uid: string): Promise<ArenaLeaderboardEntry | null> {
  if (!uid || uid.length > ARENA_SCHEMA_LIMITS.uidMax || !ARENA_SCHEMA_LIMITS.uidPattern.test(uid)) {
    return null;
  }
  const path = `${ARENA_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, ARENA_COLLECTION, uid));
    if (!snap.exists()) return null;
    return mapDocToEntry(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitArenaScore(
  input: SubmitArenaScoreInput
): Promise<SubmitArenaScoreResult> {
  const isEn = getLanguage() === 'en';
  const user = auth.currentUser;
  if (!user) {
    throw new Error(
      isEn
        ? 'Sign in with Google first to submit a score to the global leaderboard.'
        : 'برای ثبت رکورد در جدول جهانی، ابتدا با حساب گوگل وارد شوید.'
    );
  }
  if (!user.emailVerified) {
    throw new Error(
      isEn
        ? 'Your Google account must have a verified email address.'
        : 'حساب کاربری شما باید دارای ایمیل تاییدشده باشد.'
    );
  }
  if (
    user.uid.length > ARENA_SCHEMA_LIMITS.uidMax ||
    !ARENA_SCHEMA_LIMITS.uidPattern.test(user.uid)
  ) {
    throw new Error(isEn ? 'Invalid user ID.' : 'شناسه کاربری نامعتبر است.');
  }

  const sanitized = {
    uid: user.uid,
    displayName: sanitizeText(
      input.displayName,
      user.displayName || (isEn ? 'Guardian of Light' : 'نگهبان نور'),
      ARENA_SCHEMA_LIMITS.displayNameMax
    ),
    photoUrl: sanitizePhotoUrl(user.photoURL),
    score: clampInt(input.score, ARENA_SCHEMA_LIMITS.scoreMin, ARENA_SCHEMA_LIMITS.scoreMax),
    wave: clampInt(input.wave, ARENA_SCHEMA_LIMITS.waveMin, ARENA_SCHEMA_LIMITS.waveMax),
    kills: clampInt(input.kills, ARENA_SCHEMA_LIMITS.killsMin, ARENA_SCHEMA_LIMITS.killsMax),
    maxCombo: clampInt(
      input.maxCombo,
      ARENA_SCHEMA_LIMITS.maxComboMin,
      ARENA_SCHEMA_LIMITS.maxComboMax
    ),
    biomeIndex: clampInt(
      input.biomeIndex,
      ARENA_SCHEMA_LIMITS.biomeIndexMin,
      ARENA_SCHEMA_LIMITS.biomeIndexMax
    ),
    biomeName: sanitizeText(
      input.biomeName,
      isEn ? 'Persepolis' : 'تخت جمشید',
      ARENA_SCHEMA_LIMITS.biomeNameMax
    ),
    heroLevel: clampInt(
      input.heroLevel,
      ARENA_SCHEMA_LIMITS.heroLevelMin,
      ARENA_SCHEMA_LIMITS.heroLevelMax
    ),
    weaponName: sanitizeText(
      input.weaponName,
      isEn ? 'Iron Sword' : 'شمشیر آهنین',
      ARENA_SCHEMA_LIMITS.weaponNameMax
    ),
  };

  const docRef = doc(db, ARENA_COLLECTION, user.uid);
  const docPath = `${ARENA_COLLECTION}/${user.uid}`;

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (existingSnap.exists()) {
    const existingData = existingSnap.data() as Record<string, unknown>;
    const existingEntry = mapDocToEntry(existingSnap.id, existingData);
    const isImprovement =
      sanitized.score > existingEntry.score ||
      (sanitized.score === existingEntry.score && sanitized.wave >= existingEntry.wave);

    if (!isImprovement) {
      return {
        status: 'not_beaten',
        entry: existingEntry,
      };
    }

    try {
      await setDoc(docRef, {
        ...sanitized,
        createdAt: existingData.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }

    return {
      status: 'updated',
      entry: {
        ...sanitized,
        createdAtMs: existingEntry.createdAtMs,
        updatedAtMs: Date.now(),
      },
    };
  }

  try {
    await setDoc(docRef, {
      ...sanitized,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  const now = Date.now();
  return {
    status: 'created',
    entry: {
      ...sanitized,
      createdAtMs: now,
      updatedAtMs: now,
    },
  };
}
