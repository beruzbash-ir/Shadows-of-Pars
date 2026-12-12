import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  isFirestoreOfflineError,
} from '../firebase';
import { getLanguage } from '../i18n';

export const SUPER_ADMIN_EMAIL = 'beruzbash.ir@gmail.com';

// Synchronized verbatim with firebase-blueprint.json
export const USER_SCHEMA_LIMITS = {
  uidPattern: /^[a-zA-Z0-9_\-]+$/,
  uidMax: 128,
  displayNameMin: 1,
  displayNameMax: 40,
  photoUrlMax: 512,
  banReasonMax: 200,
  notesMax: 300,
  emailMax: 160,
  heroLevelMin: 1,
  heroLevelMax: 20,
  maxKhanMin: 0,
  maxKhanMax: 6,
  shardsMin: 0,
  shardsMax: 1_000_000,
  totalScoreMin: 0,
  totalScoreMax: 10_000_000,
} as const;

export const ADMIN_RECORD_LIMITS = {
  emailMin: 3,
  emailMax: 160,
  displayNameMin: 1,
  displayNameMax: 64,
} as const;

export type UserRole = 'player' | 'admin';
export type UserStatus = 'active' | 'banned';

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  photoUrl: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  banReason: string;
  notes: string;
  heroLevel: number;
  maxKhan: number;
  shards: number;
  totalScore: number;
  lastSeenAtMs: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DelegatedAdminRecord {
  uid: string;
  email: string;
  displayName: string;
  active: boolean;
  grantedBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AdminAccessStatus {
  isAdmin: boolean;
  isSuperAdmin: boolean;
}

const USERS_COLLECTION = 'users';
const ADMINS_COLLECTION = 'admins';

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

function sanitizePhotoUrl(raw: string | null | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return '';
  return trimmed.slice(0, USER_SCHEMA_LIMITS.photoUrlMax);
}

function tsToMs(ts: unknown): number {
  if (ts && typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

function mapUserDoc(
  id: string,
  data: Record<string, unknown>,
  email = ''
): UserProfileRecord {
  return {
    uid: typeof data.uid === 'string' ? data.uid : id,
    displayName:
      typeof data.displayName === 'string'
        ? data.displayName
        : getLanguage() === 'en'
          ? 'Champion'
          : 'پهلوان',
    photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
    email,
    role: data.role === 'admin' ? 'admin' : 'player',
    status: data.status === 'banned' ? 'banned' : 'active',
    banReason: typeof data.banReason === 'string' ? data.banReason : '',
    notes: typeof data.notes === 'string' ? data.notes : '',
    heroLevel: typeof data.heroLevel === 'number' ? data.heroLevel : 1,
    maxKhan: typeof data.maxKhan === 'number' ? data.maxKhan : 0,
    shards: typeof data.shards === 'number' ? data.shards : 0,
    totalScore: typeof data.totalScore === 'number' ? data.totalScore : 0,
    lastSeenAtMs: tsToMs(data.lastSeenAt),
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

export function isBootstrappedSuperAdminUser(user: User | null): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
}

export async function checkUserAdminAccess(
  user: User | null,
  options?: { ignoreOffline?: boolean }
): Promise<AdminAccessStatus> {
  if (!user || !user.emailVerified) {
    return { isAdmin: false, isSuperAdmin: false };
  }
  if (isBootstrappedSuperAdminUser(user)) {
    return { isAdmin: true, isSuperAdmin: true };
  }
  if (!USER_SCHEMA_LIMITS.uidPattern.test(user.uid) || user.uid.length > USER_SCHEMA_LIMITS.uidMax) {
    return { isAdmin: false, isSuperAdmin: false };
  }
  const path = `${ADMINS_COLLECTION}/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, ADMINS_COLLECTION, user.uid));
    if (snap.exists() && snap.data()?.active === true) {
      return { isAdmin: true, isSuperAdmin: false };
    }
    return { isAdmin: false, isSuperAdmin: false };
  } catch (error) {
    if (options?.ignoreOffline && isFirestoreOfflineError(error)) {
      return { isAdmin: false, isSuperAdmin: false };
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getUserPrivateEmail(uid: string): Promise<string> {
  if (!uid || !USER_SCHEMA_LIMITS.uidPattern.test(uid)) return '';
  const path = `${USERS_COLLECTION}/${uid}/private/info`;
  try {
    const snap = await getDoc(doc(db, USERS_COLLECTION, uid, 'private', 'info'));
    if (!snap.exists()) return '';
    const email = snap.data()?.email;
    return typeof email === 'string' ? email : '';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

const inFlightProfileSync = new Map<string, Promise<UserProfileRecord | null>>();

export async function syncCurrentUserProfile(
  progress: {
    heroLevel: number;
    maxKhan: number;
    shards: number;
    totalScore: number;
  },
  options?: { ignoreOffline?: boolean }
): Promise<UserProfileRecord | null> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  if (!USER_SCHEMA_LIMITS.uidPattern.test(user.uid) || user.uid.length > USER_SCHEMA_LIMITS.uidMax) {
    return null;
  }

  const existingPromise = inFlightProfileSync.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const task = performSyncCurrentUserProfile(user, progress, options).finally(() => {
    inFlightProfileSync.delete(user.uid);
  });
  inFlightProfileSync.set(user.uid, task);
  return task;
}

async function performSyncCurrentUserProfile(
  user: User,
  progress: {
    heroLevel: number;
    maxKhan: number;
    shards: number;
    totalScore: number;
  },
  options?: { ignoreOffline?: boolean }
): Promise<UserProfileRecord | null> {
  const userPath = `${USERS_COLLECTION}/${user.uid}`;
  const userRef = doc(db, USERS_COLLECTION, user.uid);

  const fallbackGuardian = getLanguage() === 'en' ? 'Guardian of Light' : 'نگهبان نور';
  const safeDisplayName = sanitizeText(
    user.displayName || user.email?.split('@')[0] || fallbackGuardian,
    fallbackGuardian,
    USER_SCHEMA_LIMITS.displayNameMax
  );
  const safePhoto = sanitizePhotoUrl(user.photoURL);
  const safeHeroLevel = clampInt(
    progress.heroLevel,
    USER_SCHEMA_LIMITS.heroLevelMin,
    USER_SCHEMA_LIMITS.heroLevelMax
  );
  const safeMaxKhan = clampInt(
    progress.maxKhan,
    USER_SCHEMA_LIMITS.maxKhanMin,
    USER_SCHEMA_LIMITS.maxKhanMax
  );
  const safeShards = clampInt(
    progress.shards,
    USER_SCHEMA_LIMITS.shardsMin,
    USER_SCHEMA_LIMITS.shardsMax
  );
  const safeTotalScore = clampInt(
    progress.totalScore,
    USER_SCHEMA_LIMITS.totalScoreMin,
    USER_SCHEMA_LIMITS.totalScoreMax
  );

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    if (options?.ignoreOffline && isFirestoreOfflineError(error)) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const isSuper = isBootstrappedSuperAdminUser(user);
  let resultProfile: UserProfileRecord;

  if (!snap.exists()) {
    const createPayload = {
      uid: user.uid,
      displayName: safeDisplayName,
      photoUrl: safePhoto,
      role: (isSuper ? 'admin' : 'player') as UserRole,
      status: 'active' as UserStatus,
      banReason: '',
      notes: '',
      heroLevel: safeHeroLevel,
      maxKhan: safeMaxKhan,
      shards: safeShards,
      totalScore: safeTotalScore,
      lastSeenAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(userRef, createPayload);
    } catch (error) {
      if (options?.ignoreOffline && isFirestoreOfflineError(error)) {
        return null;
      }
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    const now = Date.now();
    resultProfile = {
      uid: user.uid,
      displayName: safeDisplayName,
      photoUrl: safePhoto,
      email: user.email || '',
      role: createPayload.role,
      status: 'active',
      banReason: '',
      notes: '',
      heroLevel: safeHeroLevel,
      maxKhan: safeMaxKhan,
      shards: safeShards,
      totalScore: safeTotalScore,
      lastSeenAtMs: now,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } else {
    const existing = snap.data() as Record<string, unknown>;
    const mapped = mapUserDoc(snap.id, existing, user.email || '');
    if (mapped.status === 'banned' && !isSuper) {
      return mapped;
    }

    const updatePayload = {
      displayName: safeDisplayName,
      photoUrl: safePhoto,
      heroLevel: Math.max(mapped.heroLevel, safeHeroLevel),
      maxKhan: Math.max(mapped.maxKhan, safeMaxKhan),
      shards: Math.max(mapped.shards, safeShards),
      totalScore: Math.max(mapped.totalScore, safeTotalScore),
      lastSeenAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await updateDoc(userRef, updatePayload);
    } catch (error) {
      if (options?.ignoreOffline && isFirestoreOfflineError(error)) {
        return null;
      }
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
    resultProfile = {
      ...mapped,
      displayName: updatePayload.displayName,
      photoUrl: updatePayload.photoUrl,
      heroLevel: updatePayload.heroLevel,
      maxKhan: updatePayload.maxKhan,
      shards: updatePayload.shards,
      totalScore: updatePayload.totalScore,
      lastSeenAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  }

  // Sync PII-isolated private contact record
  const privatePath = `${USERS_COLLECTION}/${user.uid}/private/info`;
  try {
    await setDoc(doc(db, USERS_COLLECTION, user.uid, 'private', 'info'), {
      uid: user.uid,
      email: sanitizeOptionalText(user.email || '', USER_SCHEMA_LIMITS.emailMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (options?.ignoreOffline && isFirestoreOfflineError(error)) {
      return resultProfile;
    }
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  return resultProfile;
}

export async function listAllUsersAdmin(limitCount = 150): Promise<UserProfileRecord[]> {
  const safeLimit = clampInt(limitCount, 1, 200);
  const q = query(
    collection(db, USERS_COLLECTION),
    orderBy('lastSeenAt', 'desc'),
    limit(safeLimit)
  );

  let snap;
  try {
    snap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, USERS_COLLECTION);
  }

  const baseList = snap.docs.map((d) => mapUserDoc(d.id, d.data() as Record<string, unknown>));

  // Fetch isolated private emails for the loaded batch safely
  const enriched = await Promise.all(
    baseList.map(async (u) => {
      try {
        const email = await getUserPrivateEmail(u.uid);
        return { ...u, email };
      } catch {
        return u;
      }
    })
  );

  return enriched;
}

export async function adminUpdateUserProfile(
  uid: string,
  patch: {
    displayName: string;
    role: UserRole;
    status: UserStatus;
    banReason: string;
    notes: string;
    heroLevel: number;
    maxKhan: number;
    shards: number;
    totalScore: number;
  }
): Promise<void> {
  if (!uid || !USER_SCHEMA_LIMITS.uidPattern.test(uid)) {
    throw new Error(getLanguage() === 'en' ? 'Invalid user ID.' : 'شناسه کاربر نامعتبر است.');
  }
  const path = `${USERS_COLLECTION}/${uid}`;
  const ref = doc(db, USERS_COLLECTION, uid);
  const fallbackHero = getLanguage() === 'en' ? 'Champion' : 'پهلوان';
  try {
    await updateDoc(ref, {
      displayName: sanitizeText(patch.displayName, fallbackHero, USER_SCHEMA_LIMITS.displayNameMax),
      role: patch.role === 'admin' ? 'admin' : 'player',
      status: patch.status === 'banned' ? 'banned' : 'active',
      banReason: sanitizeOptionalText(patch.banReason, USER_SCHEMA_LIMITS.banReasonMax),
      notes: sanitizeOptionalText(patch.notes, USER_SCHEMA_LIMITS.notesMax),
      heroLevel: clampInt(patch.heroLevel, USER_SCHEMA_LIMITS.heroLevelMin, USER_SCHEMA_LIMITS.heroLevelMax),
      maxKhan: clampInt(patch.maxKhan, USER_SCHEMA_LIMITS.maxKhanMin, USER_SCHEMA_LIMITS.maxKhanMax),
      shards: clampInt(patch.shards, USER_SCHEMA_LIMITS.shardsMin, USER_SCHEMA_LIMITS.shardsMax),
      totalScore: clampInt(patch.totalScore, USER_SCHEMA_LIMITS.totalScoreMin, USER_SCHEMA_LIMITS.totalScoreMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteUserProfile(uid: string): Promise<void> {
  if (!uid || !USER_SCHEMA_LIMITS.uidPattern.test(uid)) {
    throw new Error(getLanguage() === 'en' ? 'Invalid user ID.' : 'شناسه کاربر نامعتبر است.');
  }
  const privatePath = `${USERS_COLLECTION}/${uid}/private/info`;
  try {
    await deleteDoc(doc(db, USERS_COLLECTION, uid, 'private', 'info'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, privatePath);
  }
  const userPath = `${USERS_COLLECTION}/${uid}`;
  try {
    await deleteDoc(doc(db, USERS_COLLECTION, uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}

export async function listDelegatedAdmins(): Promise<DelegatedAdminRecord[]> {
  const q = query(
    collection(db, ADMINS_COLLECTION),
    orderBy('updatedAt', 'desc'),
    limit(100)
  );
  let snap;
  try {
    snap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ADMINS_COLLECTION);
  }
  return snap.docs.map((d) => {
    const data = d.data() as Record<string, unknown>;
    return {
      uid: typeof data.uid === 'string' ? data.uid : d.id,
      email: typeof data.email === 'string' ? data.email : '',
      displayName:
        typeof data.displayName === 'string'
          ? data.displayName
          : getLanguage() === 'en'
            ? 'Admin'
            : 'مدیر',
      active: Boolean(data.active),
      grantedBy: typeof data.grantedBy === 'string' ? data.grantedBy : '',
      createdAtMs: tsToMs(data.createdAt),
      updatedAtMs: tsToMs(data.updatedAt),
    };
  });
}

export async function upsertDelegatedAdmin(input: {
  uid: string;
  email: string;
  displayName: string;
  active: boolean;
}): Promise<void> {
  const isEn = getLanguage() === 'en';
  const actor = auth.currentUser;
  if (!actor || !isBootstrappedSuperAdminUser(actor)) {
    throw new Error(
      isEn
        ? 'Only the super admin can delegate administrator access.'
        : 'فقط مدیر کل می‌تواند دسترسی مدیریت را تفویض کند.'
    );
  }
  const cleanUid = input.uid.trim();
  if (!cleanUid || !USER_SCHEMA_LIMITS.uidPattern.test(cleanUid)) {
    throw new Error(isEn ? 'Invalid user UID.' : 'شناسه UID کاربر نامعتبر است.');
  }
  const cleanEmail = sanitizeOptionalText(input.email, ADMIN_RECORD_LIMITS.emailMax);
  if (cleanEmail.length < ADMIN_RECORD_LIMITS.emailMin) {
    throw new Error(isEn ? 'Enter a valid email address.' : 'ایمیل معتبر وارد کنید.');
  }
  const path = `${ADMINS_COLLECTION}/${cleanUid}`;
  const ref = doc(db, ADMINS_COLLECTION, cleanUid);
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const cleanName = sanitizeText(
    input.displayName,
    isEn ? 'Admin' : 'مدیر',
    ADMIN_RECORD_LIMITS.displayNameMax
  );
  if (snap.exists()) {
    try {
      await updateDoc(ref, {
        email: cleanEmail,
        displayName: cleanName,
        active: Boolean(input.active),
        grantedBy: actor.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(ref, {
        uid: cleanUid,
        email: cleanEmail,
        displayName: cleanName,
        active: Boolean(input.active),
        grantedBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export async function deleteDelegatedAdmin(uid: string): Promise<void> {
  const path = `${ADMINS_COLLECTION}/${uid}`;
  try {
    await deleteDoc(doc(db, ADMINS_COLLECTION, uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
