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
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { getLanguage } from '../i18n';

// Synchronized verbatim with firebase-blueprint.json
export const TIME_ATTACK_SCHEMA_LIMITS = {
  uidPattern: /^[a-zA-Z0-9_\-]+$/,
  uidMax: 128,
  displayNameMin: 1,
  displayNameMax: 40,
  photoUrlMax: 512,
  levelIndexMin: 0,
  levelIndexMax: 6,
  levelNameMin: 1,
  levelNameMax: 64,
  timeMsMin: 1000,
  timeMsMax: 3_600_000,
  deathsMin: 0,
  deathsMax: 999,
  killsMin: 0,
  killsMax: 5000,
  heroLevelMin: 1,
  heroLevelMax: 20,
  weaponNameMin: 1,
  weaponNameMax: 64,
} as const;

export interface TimeAttackLeaderboardEntry {
  entryId: string;
  uid: string;
  displayName: string;
  photoUrl: string;
  levelIndex: number;
  levelName: string;
  timeMs: number;
  deaths: number;
  kills: number;
  heroLevel: number;
  weaponName: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SubmitTimeAttackInput {
  displayName: string;
  levelIndex: number;
  levelName: string;
  timeMs: number;
  deaths: number;
  kills: number;
  heroLevel: number;
  weaponName: string;
}

export interface SubmitTimeAttackResult {
  status: 'created' | 'updated' | 'not_beaten';
  entry: TimeAttackLeaderboardEntry;
}

const TIME_ATTACK_COLLECTION = 'time_attack_scores';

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
  return trimmed.slice(0, TIME_ATTACK_SCHEMA_LIMITS.photoUrlMax);
}

function timestampToMs(ts: unknown): number {
  if (ts && typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

function mapDocToEntry(id: string, data: Record<string, unknown>): TimeAttackLeaderboardEntry {
  const isEn = getLanguage() === 'en';
  return {
    entryId: id,
    uid: typeof data.uid === 'string' ? data.uid : '',
    displayName:
      typeof data.displayName === 'string'
        ? data.displayName
        : isEn
          ? 'Nameless Champion'
          : 'پهلوان بی‌نام',
    photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
    levelIndex: typeof data.levelIndex === 'number' ? data.levelIndex : 0,
    levelName: typeof data.levelName === 'string' ? data.levelName : isEn ? 'Persepolis' : 'تخت جمشید',
    timeMs: typeof data.timeMs === 'number' ? data.timeMs : 60_000,
    deaths: typeof data.deaths === 'number' ? data.deaths : 0,
    kills: typeof data.kills === 'number' ? data.kills : 0,
    heroLevel: typeof data.heroLevel === 'number' ? data.heroLevel : 1,
    weaponName: typeof data.weaponName === 'string' ? data.weaponName : isEn ? 'Iron Sword' : 'شمشیر آهنین',
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

export function formatTimeAttackMs(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const totalSec = Math.floor(safe / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const centis = Math.floor((safe % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

export function subscribeTimeAttackScores(
  limitCount: number,
  onData: (entries: TimeAttackLeaderboardEntry[]) => void,
  onError: (err: Error) => void
): () => void {
  const safeLimit = clampInt(limitCount, 1, 350);
  const q = query(
    collection(db, TIME_ATTACK_COLLECTION),
    where('timeMs', '>=', TIME_ATTACK_SCHEMA_LIMITS.timeMsMin),
    orderBy('timeMs', 'asc'),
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
        handleFirestoreError(error, OperationType.LIST, TIME_ATTACK_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function getUserBestTimeAttackForLevel(
  uid: string,
  levelIndex: number
): Promise<TimeAttackLeaderboardEntry | null> {
  if (!uid || uid.length > TIME_ATTACK_SCHEMA_LIMITS.uidMax || !TIME_ATTACK_SCHEMA_LIMITS.uidPattern.test(uid)) {
    return null;
  }
  const safeLv = clampInt(
    levelIndex,
    TIME_ATTACK_SCHEMA_LIMITS.levelIndexMin,
    TIME_ATTACK_SCHEMA_LIMITS.levelIndexMax
  );
  const entryId = `${safeLv}_${uid}`;
  const path = `${TIME_ATTACK_COLLECTION}/${entryId}`;
  try {
    const snap = await getDoc(doc(db, TIME_ATTACK_COLLECTION, entryId));
    if (!snap.exists()) return null;
    return mapDocToEntry(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitTimeAttackScore(
  input: SubmitTimeAttackInput
): Promise<SubmitTimeAttackResult> {
  const isEn = getLanguage() === 'en';
  const user = auth.currentUser;
  if (!user) {
    throw new Error(
      isEn
        ? 'Sign in with Google first to submit a Time Attack record.'
        : 'برای ثبت رکورد سرعت‌دو، ابتدا با حساب گوگل وارد شوید.'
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
    user.uid.length > TIME_ATTACK_SCHEMA_LIMITS.uidMax ||
    !TIME_ATTACK_SCHEMA_LIMITS.uidPattern.test(user.uid)
  ) {
    throw new Error(isEn ? 'Invalid user ID.' : 'شناسه کاربری نامعتبر است.');
  }

  const levelIndex = clampInt(
    input.levelIndex,
    TIME_ATTACK_SCHEMA_LIMITS.levelIndexMin,
    TIME_ATTACK_SCHEMA_LIMITS.levelIndexMax
  );

  const sanitized = {
    uid: user.uid,
    displayName: sanitizeText(
      input.displayName,
      user.displayName || (isEn ? 'Guardian of Light' : 'نگهبان نور'),
      TIME_ATTACK_SCHEMA_LIMITS.displayNameMax
    ),
    photoUrl: sanitizePhotoUrl(user.photoURL),
    levelIndex,
    levelName: sanitizeText(
      input.levelName,
      isEn ? 'Persepolis' : 'تخت جمشید',
      TIME_ATTACK_SCHEMA_LIMITS.levelNameMax
    ),
    timeMs: clampInt(
      input.timeMs,
      TIME_ATTACK_SCHEMA_LIMITS.timeMsMin,
      TIME_ATTACK_SCHEMA_LIMITS.timeMsMax
    ),
    deaths: clampInt(
      input.deaths,
      TIME_ATTACK_SCHEMA_LIMITS.deathsMin,
      TIME_ATTACK_SCHEMA_LIMITS.deathsMax
    ),
    kills: clampInt(
      input.kills,
      TIME_ATTACK_SCHEMA_LIMITS.killsMin,
      TIME_ATTACK_SCHEMA_LIMITS.killsMax
    ),
    heroLevel: clampInt(
      input.heroLevel,
      TIME_ATTACK_SCHEMA_LIMITS.heroLevelMin,
      TIME_ATTACK_SCHEMA_LIMITS.heroLevelMax
    ),
    weaponName: sanitizeText(
      input.weaponName,
      isEn ? 'Iron Sword' : 'شمشیر آهنین',
      TIME_ATTACK_SCHEMA_LIMITS.weaponNameMax
    ),
  };

  const entryId = `${levelIndex}_${user.uid}`;
  const docRef = doc(db, TIME_ATTACK_COLLECTION, entryId);
  const docPath = `${TIME_ATTACK_COLLECTION}/${entryId}`;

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
      sanitized.timeMs < existingEntry.timeMs ||
      (sanitized.timeMs === existingEntry.timeMs && sanitized.deaths <= existingEntry.deaths);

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
        entryId,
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
      entryId,
      ...sanitized,
      createdAtMs: now,
      updatedAtMs: now,
    },
  };
}
