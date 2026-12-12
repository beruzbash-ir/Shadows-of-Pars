import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { ARENA_SCHEMA_LIMITS, type ArenaLeaderboardEntry } from './arenaLeaderboard';
import { TIME_ATTACK_SCHEMA_LIMITS, type TimeAttackLeaderboardEntry } from './timeAttackLeaderboard';
import { getLanguage } from '../i18n';

export const AUDIT_SCHEMA_LIMITS = {
  actorDisplayNameMax: 64,
  actionMax: 64,
  targetCollectionMax: 64,
  targetIdMax: 128,
  summaryMax: 240,
} as const;

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorDisplayName: string;
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
  createdAtMs: number;
}

export interface BackendServerOverview {
  ok: boolean;
  uptimeSec: number;
  ttsConfigured: boolean;
  ttsMemoryCacheCount: number;
  ttsDiskCacheCount: number;
  musicBundleAvailable: boolean;
  musicCachedEpic: boolean;
  musicCachedBoss: boolean;
  adminEmail: string;
  timestamp: number;
}

const AUDIT_COLLECTION = 'audit_logs';
const ARENA_COLLECTION = 'arena_scores';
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

function tsToMs(ts: unknown): number {
  if (ts && typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

export async function writeAuditLog(
  action: string,
  targetCollection: string,
  targetId: string,
  summary: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `${AUDIT_COLLECTION}/${logId}`;
  const isEn = getLanguage() === 'en';
  const adminLabel = isEn ? 'Admin' : 'مدیر';
  try {
    await setDoc(doc(db, AUDIT_COLLECTION, logId), {
      actorUid: user.uid,
      actorDisplayName: sanitizeText(
        user.displayName || user.email || adminLabel,
        adminLabel,
        AUDIT_SCHEMA_LIMITS.actorDisplayNameMax
      ),
      action: sanitizeText(action, 'ADMIN_ACTION', AUDIT_SCHEMA_LIMITS.actionMax),
      targetCollection: sanitizeText(
        targetCollection,
        'unknown',
        AUDIT_SCHEMA_LIMITS.targetCollectionMax
      ),
      targetId: sanitizeText(targetId, 'doc', AUDIT_SCHEMA_LIMITS.targetIdMax),
      summary: sanitizeText(
        summary,
        isEn ? 'Admin action' : 'عملیات مدیریتی',
        AUDIT_SCHEMA_LIMITS.summaryMax
      ),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listAuditLogsAdmin(limitCount = 60): Promise<AuditLogRecord[]> {
  const safeLimit = clampInt(limitCount, 1, 100);
  const q = query(
    collection(db, AUDIT_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(safeLimit)
  );
  let snap;
  try {
    snap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, AUDIT_COLLECTION);
  }
  const isEn = getLanguage() === 'en';
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      actorUid: typeof data.actorUid === 'string' ? data.actorUid : '',
      actorDisplayName:
        typeof data.actorDisplayName === 'string'
          ? data.actorDisplayName
          : isEn
            ? 'Admin'
            : 'مدیر',
      action: typeof data.action === 'string' ? data.action : '',
      targetCollection: typeof data.targetCollection === 'string' ? data.targetCollection : '',
      targetId: typeof data.targetId === 'string' ? data.targetId : '',
      summary: typeof data.summary === 'string' ? data.summary : '',
      createdAtMs: tsToMs(data.createdAt),
    };
  });
}

export async function listArenaScoresAdmin(limitCount = 150): Promise<ArenaLeaderboardEntry[]> {
  const safeLimit = clampInt(limitCount, 1, 200);
  const q = query(
    collection(db, ARENA_COLLECTION),
    where('score', '>=', ARENA_SCHEMA_LIMITS.scoreMin),
    orderBy('score', 'desc'),
    limit(safeLimit)
  );
  let snap;
  try {
    snap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ARENA_COLLECTION);
  }
  const isEn = getLanguage() === 'en';
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      uid: typeof data.uid === 'string' ? data.uid : d.id,
      displayName:
        typeof data.displayName === 'string' ? data.displayName : isEn ? 'Champion' : 'پهلوان',
      photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
      score: typeof data.score === 'number' ? data.score : 0,
      wave: typeof data.wave === 'number' ? data.wave : 1,
      kills: typeof data.kills === 'number' ? data.kills : 0,
      maxCombo: typeof data.maxCombo === 'number' ? data.maxCombo : 0,
      biomeIndex: typeof data.biomeIndex === 'number' ? data.biomeIndex : 0,
      biomeName:
        typeof data.biomeName === 'string' ? data.biomeName : isEn ? 'Persepolis' : 'تخت جمشید',
      heroLevel: typeof data.heroLevel === 'number' ? data.heroLevel : 1,
      weaponName:
        typeof data.weaponName === 'string' ? data.weaponName : isEn ? 'Iron Sword' : 'شمشیر آهنین',
      createdAtMs: tsToMs(data.createdAt),
      updatedAtMs: tsToMs(data.updatedAt),
    };
  });
}

export async function adminUpdateArenaScore(
  uid: string,
  patch: { displayName: string; score: number; wave: number; kills: number }
): Promise<void> {
  const isEn = getLanguage() === 'en';
  if (!uid || !ARENA_SCHEMA_LIMITS.uidPattern.test(uid)) {
    throw new Error(isEn ? 'Invalid record ID.' : 'شناسه رکورد نامعتبر است.');
  }
  const path = `${ARENA_COLLECTION}/${uid}`;
  try {
    await updateDoc(doc(db, ARENA_COLLECTION, uid), {
      displayName: sanitizeText(
        patch.displayName,
        isEn ? 'Champion' : 'پهلوان',
        ARENA_SCHEMA_LIMITS.displayNameMax
      ),
      score: clampInt(patch.score, ARENA_SCHEMA_LIMITS.scoreMin, ARENA_SCHEMA_LIMITS.scoreMax),
      wave: clampInt(patch.wave, ARENA_SCHEMA_LIMITS.waveMin, ARENA_SCHEMA_LIMITS.waveMax),
      kills: clampInt(patch.kills, ARENA_SCHEMA_LIMITS.killsMin, ARENA_SCHEMA_LIMITS.killsMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteArenaScore(uid: string): Promise<void> {
  if (!uid || !ARENA_SCHEMA_LIMITS.uidPattern.test(uid)) {
    throw new Error(getLanguage() === 'en' ? 'Invalid record ID.' : 'شناسه رکورد نامعتبر است.');
  }
  const path = `${ARENA_COLLECTION}/${uid}`;
  try {
    await deleteDoc(doc(db, ARENA_COLLECTION, uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listTimeAttackScoresAdmin(
  limitCount = 200
): Promise<TimeAttackLeaderboardEntry[]> {
  const safeLimit = clampInt(limitCount, 1, 350);
  const q = query(
    collection(db, TIME_ATTACK_COLLECTION),
    where('timeMs', '>=', TIME_ATTACK_SCHEMA_LIMITS.timeMsMin),
    orderBy('timeMs', 'asc'),
    limit(safeLimit)
  );
  let snap;
  try {
    snap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, TIME_ATTACK_COLLECTION);
  }
  const isEn = getLanguage() === 'en';
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      entryId: d.id,
      uid: typeof data.uid === 'string' ? data.uid : '',
      displayName:
        typeof data.displayName === 'string' ? data.displayName : isEn ? 'Champion' : 'پهلوان',
      photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
      levelIndex: typeof data.levelIndex === 'number' ? data.levelIndex : 0,
      levelName:
        typeof data.levelName === 'string' ? data.levelName : isEn ? 'Persepolis' : 'تخت جمشید',
      timeMs: typeof data.timeMs === 'number' ? data.timeMs : 60_000,
      deaths: typeof data.deaths === 'number' ? data.deaths : 0,
      kills: typeof data.kills === 'number' ? data.kills : 0,
      heroLevel: typeof data.heroLevel === 'number' ? data.heroLevel : 1,
      weaponName:
        typeof data.weaponName === 'string' ? data.weaponName : isEn ? 'Iron Sword' : 'شمشیر آهنین',
      createdAtMs: tsToMs(data.createdAt),
      updatedAtMs: tsToMs(data.updatedAt),
    };
  });
}

export async function adminUpdateTimeAttackScore(
  entryId: string,
  patch: { displayName: string; timeMs: number; deaths: number; kills: number }
): Promise<void> {
  const isEn = getLanguage() === 'en';
  if (!entryId || !TIME_ATTACK_SCHEMA_LIMITS.uidPattern.test(entryId)) {
    throw new Error(isEn ? 'Invalid record ID.' : 'شناسه رکورد نامعتبر است.');
  }
  const path = `${TIME_ATTACK_COLLECTION}/${entryId}`;
  try {
    await updateDoc(doc(db, TIME_ATTACK_COLLECTION, entryId), {
      displayName: sanitizeText(
        patch.displayName,
        isEn ? 'Champion' : 'پهلوان',
        TIME_ATTACK_SCHEMA_LIMITS.displayNameMax
      ),
      timeMs: clampInt(patch.timeMs, TIME_ATTACK_SCHEMA_LIMITS.timeMsMin, TIME_ATTACK_SCHEMA_LIMITS.timeMsMax),
      deaths: clampInt(patch.deaths, TIME_ATTACK_SCHEMA_LIMITS.deathsMin, TIME_ATTACK_SCHEMA_LIMITS.deathsMax),
      kills: clampInt(patch.kills, TIME_ATTACK_SCHEMA_LIMITS.killsMin, TIME_ATTACK_SCHEMA_LIMITS.killsMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteTimeAttackScore(entryId: string): Promise<void> {
  if (!entryId || !TIME_ATTACK_SCHEMA_LIMITS.uidPattern.test(entryId)) {
    throw new Error(getLanguage() === 'en' ? 'Invalid record ID.' : 'شناسه رکورد نامعتبر است.');
  }
  const path = `${TIME_ATTACK_COLLECTION}/${entryId}`;
  try {
    await deleteDoc(doc(db, TIME_ATTACK_COLLECTION, entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchBackendServerOverview(): Promise<BackendServerOverview> {
  const isEn = getLanguage() === 'en';
  const user = auth.currentUser;
  if (!user) throw new Error(isEn ? 'Sign in with an admin account first.' : 'ابتدا وارد حساب مدیر شوید.');
  const token = await user.getIdToken();
  const res = await fetch('/api/admin/overview', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = (await res.json()) as BackendServerOverview & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || (isEn ? 'Failed to fetch server status.' : 'خطا در دریافت وضعیت سرور'));
  }
  return data;
}

export async function clearBackendServerCache(target: 'tts' | 'music' | 'all'): Promise<{
  clearedFiles: number;
}> {
  const isEn = getLanguage() === 'en';
  const user = auth.currentUser;
  if (!user) throw new Error(isEn ? 'Sign in with an admin account first.' : 'ابتدا وارد حساب مدیر شوید.');
  const token = await user.getIdToken();
  const res = await fetch('/api/admin/cache/clear', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ target }),
  });
  const data = (await res.json()) as { ok?: boolean; clearedFiles?: number; error?: string };
  if (!res.ok) {
    throw new Error(data.error || (isEn ? 'Failed to clear server cache.' : 'پاکسازی کش سرور ناموفق بود.'));
  }
  return { clearedFiles: data.clearedFiles ?? 0 };
}
