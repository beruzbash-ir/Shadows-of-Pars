import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  Ban,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  ExternalLink,
  HardDrive,
  KeyRound,
  LogIn,
  LogOut,
  Megaphone,
  Plus,
  RefreshCw,
  Save,
  Search,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_AD_SEEDS,
  DEFAULT_RUNTIME_CONFIG,
  deleteAdAdmin,
  deleteAnnouncementAdmin,
  listAllAdsAdmin,
  listAllAnnouncementsAdmin,
  resolveAdImageSrc,
  saveRuntimeConfigAdmin,
  seedDefaultAdsAdmin,
  upsertAdAdmin,
  upsertAnnouncementAdmin,
  type AdRecord,
  type AdRecordInput,
  type AnnouncementInput,
  type AnnouncementKind,
  type AnnouncementRecord,
  type RuntimeConfigRecord,
} from '../services/adsService';
import {
  adminDeleteArenaScore,
  adminDeleteTimeAttackScore,
  adminUpdateArenaScore,
  adminUpdateTimeAttackScore,
  clearBackendServerCache,
  fetchBackendServerOverview,
  listArenaScoresAdmin,
  listAuditLogsAdmin,
  listTimeAttackScoresAdmin,
  writeAuditLog,
  type AuditLogRecord,
  type BackendServerOverview,
} from '../services/adminDatabase';
import {
  signInWithGoogle,
  signOutUser,
  type ArenaLeaderboardEntry,
} from '../services/arenaLeaderboard';
import { formatTimeAttackMs, type TimeAttackLeaderboardEntry } from '../services/timeAttackLeaderboard';
import {
  SUPER_ADMIN_EMAIL,
  adminDeleteUserProfile,
  adminUpdateUserProfile,
  deleteDelegatedAdmin,
  listAllUsersAdmin,
  listDelegatedAdmins,
  syncCurrentUserProfile,
  upsertDelegatedAdmin,
  type AdminAccessStatus,
  type DelegatedAdminRecord,
  type UserProfileRecord,
  type UserRole,
  type UserStatus,
} from '../services/userProfiles';
import { formatDateTime, formatNumber, useLanguage } from '../i18n';
import type { Language } from '../game/types';

type AdminTab = 'overview' | 'users' | 'ads' | 'config' | 'database' | 'server';
type DbCollectionKey =
  | 'arena_scores'
  | 'time_attack_scores'
  | 'users'
  | 'ads'
  | 'announcements'
  | 'audit_logs';

interface AdminBackendModalProps {
  open: boolean;
  user: User | null;
  adminAccess: AdminAccessStatus;
  runtimeConfig: RuntimeConfigRecord;
  heroProgress: {
    heroLevel: number;
    maxKhan: number;
    shards: number;
    totalScore: number;
  };
  onClose: () => void;
  onRefreshAccess: () => Promise<void>;
}

function getEmptyAdForm(isEn: boolean): AdRecordInput {
  return {
    id: '',
    title: '',
    tagline: '',
    url: 'https://',
    imageUrl: 'preset:beruzbash',
    accentColor: '#f6c453',
    ctaLabel: isEn ? 'Learn More' : 'مشاهده بیشتر',
    durationSec: 10,
    priority: 5,
    active: true,
    scene1Title: isEn ? 'Featured Showcase' : 'معرفی ویژه',
    scene1Subtitle: isEn
      ? 'A distinctive experience for Shadows of Persia players'
      : 'تجربه‌ای متمایز برای همراهان سایه‌های پارس',
    scene2Title: isEn ? 'Pro Capabilities' : 'امکانات حرفه‌ای',
    scene2Subtitle: isEn
      ? 'Fast, accurate design built to modern standards'
      : 'طراحی سریع، دقیق و همگام با استاندارد روز',
    scene3Title: isEn ? 'Get Started Now' : 'همین حالا شروع کنید',
    scene3Subtitle: isEn ? 'Tap the button below to jump in' : 'روی دکمه زیر بزنید و وارد شوید',
  };
}

const EMPTY_ANNOUNCEMENT_FORM: AnnouncementInput = {
  id: '',
  title: '',
  message: '',
  kind: 'info',
  linkUrl: '',
  active: true,
  priority: 1,
};

function formatLocalizedDate(ms: number, lang: Language): string {
  if (!ms) return '—';
  return formatDateTime(ms, { dateStyle: 'short', timeStyle: 'short' }, lang);
}

function downloadJsonFile(filename: string, payload: unknown): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const AdminBackendModal: React.FC<AdminBackendModalProps> = ({
  open,
  user,
  adminAccess,
  runtimeConfig,
  heroProgress,
  onClose,
  onRefreshAccess,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const [tab, setTab] = useState<AdminTab>('overview');
  const [busy, setBusy] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(
    null
  );

  // Core loaded collections
  const [users, setUsers] = useState<UserProfileRecord[]>([]);
  const [delegatedAdmins, setDelegatedAdmins] = useState<DelegatedAdminRecord[]>([]);
  const [ads, setAds] = useState<AdRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [arenaScores, setArenaScores] = useState<ArenaLeaderboardEntry[]>([]);
  const [timeAttackScores, setTimeAttackScores] = useState<TimeAttackLeaderboardEntry[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [serverOverview, setServerOverview] = useState<BackendServerOverview | null>(null);

  // Filters & search
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'active' | 'banned' | 'admin'>('all');
  const [dbCollection, setDbCollection] = useState<DbCollectionKey>('arena_scores');
  const [dbSearch, setDbSearch] = useState('');
  const [inspectedDoc, setInspectedDoc] = useState<unknown | null>(null);

  // Forms / editors
  const [editingUser, setEditingUser] = useState<UserProfileRecord | null>(null);
  const [newAdminForm, setNewAdminForm] = useState({ uid: '', email: '', displayName: '' });
  const [adForm, setAdForm] = useState<AdRecordInput | null>(null);
  const [adFormIsNew, setAdFormIsNew] = useState(true);
  const [annForm, setAnnForm] = useState<AnnouncementInput | null>(null);
  const [configDraft, setConfigDraft] = useState<Omit<RuntimeConfigRecord, 'updatedBy' | 'updatedAtMs'>>({
    adsEnabled: runtimeConfig.adsEnabled,
    defaultAdDurationSec: runtimeConfig.defaultAdDurationSec,
    xpMultiplier: runtimeConfig.xpMultiplier,
    maintenanceMode: runtimeConfig.maintenanceMode,
    maintenanceMessage: runtimeConfig.maintenanceMessage,
    featuredBannerText: runtimeConfig.featuredBannerText,
  });
  const [editingArena, setEditingArena] = useState<{
    uid: string;
    displayName: string;
    score: number;
    wave: number;
    kills: number;
  } | null>(null);
  const [editingTimeAttack, setEditingTimeAttack] = useState<{
    entryId: string;
    displayName: string;
    timeMs: number;
    deaths: number;
    kills: number;
  } | null>(null);

  useEffect(() => {
    setConfigDraft({
      adsEnabled: runtimeConfig.adsEnabled,
      defaultAdDurationSec: runtimeConfig.defaultAdDurationSec,
      xpMultiplier: runtimeConfig.xpMultiplier,
      maintenanceMode: runtimeConfig.maintenanceMode,
      maintenanceMessage: runtimeConfig.maintenanceMessage,
      featuredBannerText: runtimeConfig.featuredBannerText,
    });
  }, [runtimeConfig]);

  const loadAllAdminData = useCallback(async () => {
    if (!user || !adminAccess.isAdmin) return;
    setBusy(true);
    setBannerMsg(null);
    try {
      const results = await Promise.allSettled([
        adminAccess.isSuperAdmin ? listAllUsersAdmin(150) : Promise.resolve([]),
        adminAccess.isSuperAdmin ? listDelegatedAdmins() : Promise.resolve([]),
        listAllAdsAdmin(),
        listAllAnnouncementsAdmin(),
        listArenaScoresAdmin(150),
        listTimeAttackScoresAdmin(200),
        adminAccess.isSuperAdmin ? listAuditLogsAdmin(60) : Promise.resolve([]),
        fetchBackendServerOverview(),
      ]);

      if (results[0].status === 'fulfilled') setUsers(results[0].value);
      if (results[1].status === 'fulfilled') setDelegatedAdmins(results[1].value);
      if (results[2].status === 'fulfilled') setAds(results[2].value);
      if (results[3].status === 'fulfilled') setAnnouncements(results[3].value);
      if (results[4].status === 'fulfilled') setArenaScores(results[4].value);
      if (results[5].status === 'fulfilled') setTimeAttackScores(results[5].value);
      if (results[6].status === 'fulfilled') setAuditLogs(results[6].value);
      if (results[7].status === 'fulfilled') setServerOverview(results[7].value);

      const firstRejected = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
      if (firstRejected) {
        const reason = firstRejected.reason;
        setBannerMsg({
          kind: 'error',
          text:
            reason instanceof Error
              ? reason.message
              : isEn
                ? 'Some database collections could not be loaded.'
                : 'برخی از بخش‌های پایگاه داده بارگذاری نشدند.',
        });
      }
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to load admin data.'
              : 'خطا در بارگذاری داده‌های مدیریتی',
      });
    } finally {
      setBusy(false);
    }
  }, [user, adminAccess.isAdmin, adminAccess.isSuperAdmin, isEn]);

  useEffect(() => {
    if (open && user && adminAccess.isAdmin) {
      void loadAllAdminData();
    }
  }, [open, user, adminAccess.isAdmin, loadAllAdminData]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userFilter === 'active' && u.status !== 'active') return false;
      if (userFilter === 'banned' && u.status !== 'banned') return false;
      if (userFilter === 'admin' && u.role !== 'admin') return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userFilter]);

  const stats = useMemo(() => {
    const activeUsers = users.filter((u) => u.status === 'active').length;
    const bannedUsers = users.filter((u) => u.status === 'banned').length;
    const activeAds = ads.filter((a) => a.active).length;
    const activeAnnouncements = announcements.filter((a) => a.active).length;
    return {
      totalUsers: users.length,
      activeUsers,
      bannedUsers,
      totalAds: ads.length,
      activeAds,
      totalAnnouncements: announcements.length,
      activeAnnouncements,
      arenaCount: arenaScores.length,
      timeAttackCount: timeAttackScores.length,
    };
  }, [users, ads, announcements, arenaScores, timeAttackScores]);

  if (!open) return null;

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    setBannerMsg(null);
    try {
      await signInWithGoogle();
      await syncCurrentUserProfile(heroProgress);
      await onRefreshAccess();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setBannerMsg({
          kind: 'error',
          text: isEn
            ? 'Google sign-in could not be completed. Please try again.'
            : 'ورود با گوگل انجام نشد. لطفاً دوباره تلاش کنید.',
        });
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutUser();
      await onRefreshAccess();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setBusy(true);
    setBannerMsg(null);
    try {
      await adminUpdateUserProfile(editingUser.uid, {
        displayName: editingUser.displayName,
        role: editingUser.role,
        status: editingUser.status,
        banReason: editingUser.banReason,
        notes: editingUser.notes,
        heroLevel: editingUser.heroLevel,
        maxKhan: editingUser.maxKhan,
        shards: editingUser.shards,
        totalScore: editingUser.totalScore,
      });
      await writeAuditLog(
        'UPDATE_USER',
        'users',
        editingUser.uid,
        isEn
          ? `Updated profile ${editingUser.displayName} (status: ${editingUser.status}, role: ${editingUser.role})`
          : `ویرایش پروفایل ${editingUser.displayName} (وضعیت: ${editingUser.status}, نقش: ${editingUser.role})`
      );
      setEditingUser(null);
      await loadAllAdminData();
      setBannerMsg({
        kind: 'success',
        text: isEn ? 'User changes saved to database.' : 'تغییرات کاربر با موفقیت در دیتابیس ذخیره شد.',
      });
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to save user changes.'
              : 'ذخیره اطلاعات کاربر ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleQuickToggleBan = async (u: UserProfileRecord) => {
    const nextStatus: UserStatus = u.status === 'banned' ? 'active' : 'banned';
    const nextReason =
      nextStatus === 'banned'
        ? u.banReason || (isEn ? 'Banned by administrator' : 'مسدودسازی توسط مدیر سیستم')
        : '';
    setBusy(true);
    try {
      await adminUpdateUserProfile(u.uid, {
        displayName: u.displayName,
        role: u.role,
        status: nextStatus,
        banReason: nextReason,
        notes: u.notes,
        heroLevel: u.heroLevel,
        maxKhan: u.maxKhan,
        shards: u.shards,
        totalScore: u.totalScore,
      });
      await writeAuditLog(
        nextStatus === 'banned' ? 'BAN_USER' : 'UNBAN_USER',
        'users',
        u.uid,
        isEn
          ? `${nextStatus === 'banned' ? 'Banned' : 'Unbanned'} user ${u.displayName}`
          : `${nextStatus === 'banned' ? 'مسدود کردن' : 'رفع مسدودیت'} کاربر ${u.displayName}`
      );
      await loadAllAdminData();
      setBannerMsg({
        kind: 'success',
        text: isEn
          ? nextStatus === 'banned'
            ? `User ${u.displayName} has been banned.`
            : `User ${u.displayName} is now active.`
          : nextStatus === 'banned'
            ? `کاربر ${u.displayName} مسدود شد.`
            : `حساب ${u.displayName} فعال شد.`,
      });
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to update user status.'
              : 'تغییر وضعیت کاربر ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteUser = async (u: UserProfileRecord) => {
    setBusy(true);
    try {
      await adminDeleteUserProfile(u.uid);
      await writeAuditLog(
        'DELETE_USER',
        'users',
        u.uid,
        isEn ? `Deleted user profile ${u.displayName}` : `حذف پروفایل کاربر ${u.displayName}`
      );
      await loadAllAdminData();
      setBannerMsg({
        kind: 'success',
        text: isEn ? `Profile ${u.displayName} deleted.` : `پروفایل ${u.displayName} حذف شد.`,
      });
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to delete user.'
              : 'حذف کاربر ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAddDelegatedAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await upsertDelegatedAdmin({
        uid: newAdminForm.uid,
        email: newAdminForm.email,
        displayName: newAdminForm.displayName || (isEn ? 'Game Admin' : 'مدیر بازی'),
        active: true,
      });
      await writeAuditLog(
        'GRANT_ADMIN',
        'admins',
        newAdminForm.uid,
        isEn ? `Granted admin access to ${newAdminForm.email}` : `اعطای دسترسی مدیر به ${newAdminForm.email}`
      );
      setNewAdminForm({ uid: '', email: '', displayName: '' });
      await loadAllAdminData();
      setBannerMsg({
        kind: 'success',
        text: isEn ? 'New admin saved to database.' : 'مدیر جدید در دیتابیس ثبت شد.',
      });
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to register new admin.'
              : 'ثبت مدیر جدید ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adForm) return;
    setBusy(true);
    setBannerMsg(null);
    try {
      await upsertAdAdmin(adForm);
      await writeAuditLog(
        adFormIsNew ? 'CREATE_AD' : 'UPDATE_AD',
        'ads',
        adForm.id,
        isEn
          ? `Saved ad "${adForm.title}" (${adForm.active ? 'active' : 'inactive'})`
          : `ثبت/ویرایش آگهی «${adForm.title}» (${adForm.active ? 'فعال' : 'غیرفعال'})`
      );
      setAdForm(null);
      await loadAllAdminData();
      setBannerMsg({
        kind: 'success',
        text: isEn ? 'Ad saved to database.' : 'آگهی با موفقیت در دیتابیس ذخیره شد.',
      });
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to save ad.'
              : 'ذخیره آگهی ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAdActive = async (ad: AdRecord) => {
    setBusy(true);
    try {
      await upsertAdAdmin({
        id: ad.id,
        title: ad.title,
        tagline: ad.tagline,
        url: ad.url,
        imageUrl: ad.imageUrl,
        accentColor: ad.accentColor,
        ctaLabel: ad.ctaLabel,
        durationSec: ad.durationSec,
        priority: ad.priority,
        active: !ad.active,
        scene1Title: ad.scene1Title,
        scene1Subtitle: ad.scene1Subtitle,
        scene2Title: ad.scene2Title,
        scene2Subtitle: ad.scene2Subtitle,
        scene3Title: ad.scene3Title,
        scene3Subtitle: ad.scene3Subtitle,
      });
      await writeAuditLog(
        'TOGGLE_AD',
        'ads',
        ad.id,
        isEn
          ? `${!ad.active ? 'Activated' : 'Paused'} ad "${ad.title}"`
          : `${!ad.active ? 'فعال‌سازی' : 'غیرفعال‌سازی'} آگهی «${ad.title}»`
      );
      await loadAllAdminData();
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to toggle ad status.'
              : 'تغییر وضعیت آگهی ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAd = async (ad: AdRecord) => {
    setBusy(true);
    try {
      await deleteAdAdmin(ad.id);
      await writeAuditLog(
        'DELETE_AD',
        'ads',
        ad.id,
        isEn ? `Deleted ad "${ad.title}"` : `حذف آگهی «${ad.title}»`
      );
      await loadAllAdminData();
      setBannerMsg({
        kind: 'success',
        text: isEn ? `Ad "${ad.title}" deleted.` : `آگهی «${ad.title}» حذف شد.`,
      });
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to delete ad.'
              : 'حذف آگهی ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSeedDefaultAds = async () => {
    setBusy(true);
    try {
      const count = await seedDefaultAdsAdmin(false);
      await writeAuditLog(
        'SEED_ADS',
        'ads',
        'defaults',
        isEn ? `Seeded ${count} default ads` : `همگام‌سازی ${count} آگهی پیش‌فرض`
      );
      await loadAllAdminData();
      setBannerMsg({
        kind: 'success',
        text: isEn
          ? count > 0
            ? `${count} default ads created in database.`
            : 'All default ads were already present in the database.'
          : count > 0
            ? `${count} آگهی پیش‌فرض در دیتابیس ایجاد شد.`
            : 'تمام آگهی‌های پیش‌فرض از قبل در دیتابیس موجود بودند.',
      });
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to seed default ads.'
              : 'بارگذاری آگهی‌های پیش‌فرض ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRuntimeConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveRuntimeConfigAdmin(configDraft);
      await writeAuditLog(
        'UPDATE_CONFIG',
        'app_config',
        'runtime',
        isEn
          ? `Updated runtime config (ads: ${configDraft.adsEnabled ? 'on' : 'off'}, XP multiplier: ${configDraft.xpMultiplier})`
          : `بروزرسانی تنظیمات کلان (تبلیغات: ${configDraft.adsEnabled ? 'روشن' : 'خاموش'}، ضریب XP: ${configDraft.xpMultiplier})`
      );
      await loadAllAdminData();
      setBannerMsg({
        kind: 'success',
        text: isEn ? 'Live runtime settings saved.' : 'تنظیمات کلان بازی با موفقیت ذخیره شد.',
      });
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to save runtime settings.'
              : 'ذخیره تنظیمات کلان ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annForm) return;
    setBusy(true);
    try {
      await upsertAnnouncementAdmin(annForm);
      await writeAuditLog(
        'UPSERT_ANNOUNCEMENT',
        'announcements',
        annForm.id,
        isEn ? `Saved announcement "${annForm.title}"` : `ثبت/ویرایش اطلاعیه «${annForm.title}»`
      );
      setAnnForm(null);
      await loadAllAdminData();
      setBannerMsg({
        kind: 'success',
        text: isEn ? 'Announcement saved.' : 'اطلاعیه ذخیره شد.',
      });
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to save announcement.'
              : 'ذخیره اطلاعیه ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAnnouncement = async (ann: AnnouncementRecord) => {
    setBusy(true);
    try {
      await deleteAnnouncementAdmin(ann.id);
      await writeAuditLog(
        'DELETE_ANNOUNCEMENT',
        'announcements',
        ann.id,
        isEn ? `Deleted announcement "${ann.title}"` : `حذف اطلاعیه «${ann.title}»`
      );
      await loadAllAdminData();
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to delete announcement.'
              : 'حذف اطلاعیه ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveArenaEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArena) return;
    setBusy(true);
    try {
      await adminUpdateArenaScore(editingArena.uid, editingArena);
      await writeAuditLog(
        'EDIT_ARENA_SCORE',
        'arena_scores',
        editingArena.uid,
        isEn
          ? `Updated Arena score for ${editingArena.displayName} to ${editingArena.score}`
          : `ویرایش رکورد عرصه ${editingArena.displayName} به ${editingArena.score}`
      );
      setEditingArena(null);
      await loadAllAdminData();
      setBannerMsg({
        kind: 'success',
        text: isEn ? 'Arena score updated.' : 'رکورد عرصه بقا بروزرسانی شد.',
      });
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to update score.'
              : 'ویرایش رکورد ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteArenaEntry = async (entry: ArenaLeaderboardEntry) => {
    setBusy(true);
    try {
      await adminDeleteArenaScore(entry.uid);
      await writeAuditLog(
        'DELETE_ARENA_SCORE',
        'arena_scores',
        entry.uid,
        isEn
          ? `Deleted Arena score for ${entry.displayName} (${entry.score})`
          : `حذف رکورد عرصه ${entry.displayName} (${entry.score})`
      );
      await loadAllAdminData();
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to delete score.'
              : 'حذف رکورد ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTimeAttackEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTimeAttack) return;
    setBusy(true);
    try {
      await adminUpdateTimeAttackScore(editingTimeAttack.entryId, editingTimeAttack);
      await writeAuditLog(
        'EDIT_TIME_ATTACK',
        'time_attack_scores',
        editingTimeAttack.entryId,
        isEn
          ? `Updated Speedrun score for ${editingTimeAttack.displayName}`
          : `ویرایش رکورد سرعت‌دو ${editingTimeAttack.displayName}`
      );
      setEditingTimeAttack(null);
      await loadAllAdminData();
      setBannerMsg({
        kind: 'success',
        text: isEn ? 'Speedrun score updated.' : 'رکورد سرعت‌دو بروزرسانی شد.',
      });
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to update score.'
              : 'ویرایش رکورد ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTimeAttackEntry = async (entry: TimeAttackLeaderboardEntry) => {
    setBusy(true);
    try {
      await adminDeleteTimeAttackScore(entry.entryId);
      await writeAuditLog(
        'DELETE_TIME_ATTACK',
        'time_attack_scores',
        entry.entryId,
        isEn
          ? `Deleted Speedrun score for ${entry.displayName} (${entry.levelName})`
          : `حذف رکورد سرعت‌دو ${entry.displayName} (${entry.levelName})`
      );
      await loadAllAdminData();
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to delete score.'
              : 'حذف رکورد ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleClearServerCache = async (target: 'tts' | 'music' | 'all') => {
    setBusy(true);
    try {
      const res = await clearBackendServerCache(target);
      await writeAuditLog(
        'CLEAR_SERVER_CACHE',
        'server',
        target,
        isEn
          ? `Cleared server cache (${target}) — ${res.clearedFiles} files deleted`
          : `پاکسازی کش سرور (${target}) — ${res.clearedFiles} فایل حذف شد`
      );
      await loadAllAdminData();
      setBannerMsg({
        kind: 'success',
        text: isEn
          ? `Server cache cleared (${res.clearedFiles} files deleted).`
          : `پاکسازی کش سرور با موفقیت انجام شد (${res.clearedFiles} فایل حذف گردید).`,
      });
    } catch (err) {
      setBannerMsg({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : isEn
              ? 'Failed to clear cache.'
              : 'پاکسازی کش ناموفق بود.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleExportBackup = () => {
    downloadJsonFile(`shadows-of-persia-db-backup-${new Date().toISOString().slice(0, 10)}.json`, {
      exportedAt: new Date().toISOString(),
      runtimeConfig,
      users,
      delegatedAdmins,
      ads,
      announcements,
      arenaScores,
      timeAttackScores,
      auditLogs,
    });
  };

  const renderDatabaseRows = () => {
    const q = dbSearch.trim().toLowerCase();
    if (dbCollection === 'arena_scores') {
      const filtered = arenaScores.filter(
        (r) => !q || r.displayName.toLowerCase().includes(q) || r.uid.toLowerCase().includes(q)
      );
      return (
        <div className="space-y-2">
          {filtered.map((row) => (
            <div
              key={row.uid}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d9a441]/20 bg-[#170f2b] px-3 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-bold text-[#ffe28a]">
                  <span>{row.displayName}</span>
                  <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#cbb894]">
                    {row.uid.slice(0, 10)}…
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#cbb894]">
                  {isEn
                    ? `Score: ${formatNumber(row.score, lang)} · Wave: ${formatNumber(row.wave, lang)} · Kills: ${formatNumber(row.kills, lang)} · ${row.biomeName}`
                    : `امتیاز: ${formatNumber(row.score, lang)} · موج: ${formatNumber(row.wave, lang)} · کشته‌ها: ${formatNumber(row.kills, lang)} · ${row.biomeName}`}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setInspectedDoc(row)}
                  className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-[#dfd1b2] hover:bg-white/10"
                >
                  JSON
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEditingArena({
                      uid: row.uid,
                      displayName: row.displayName,
                      score: row.score,
                      wave: row.wave,
                      kills: row.kills,
                    })
                  }
                  className="rounded-lg border border-[#7fe8ff]/35 bg-[#152840] px-2.5 py-1 text-[11px] font-bold text-[#9ceeff] hover:bg-[#1e395b]"
                >
                  {isEn ? 'Edit' : 'ویرایش'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteArenaEntry(row)}
                  className="rounded-lg border border-[#ff7b89]/40 bg-[#2f1422] px-2.5 py-1 text-[11px] font-bold text-[#ff9ca8] hover:bg-[#471c32]"
                >
                  {isEn ? 'Delete' : 'حذف'}
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="py-6 text-center text-xs text-[#9c8b6d]">
              {isEn ? 'No records found.' : 'رکوردی یافت نشد.'}
            </p>
          )}
        </div>
      );
    }

    if (dbCollection === 'time_attack_scores') {
      const filtered = timeAttackScores.filter(
        (r) =>
          !q ||
          r.displayName.toLowerCase().includes(q) ||
          r.levelName.toLowerCase().includes(q) ||
          r.entryId.toLowerCase().includes(q)
      );
      return (
        <div className="space-y-2">
          {filtered.map((row) => (
            <div
              key={row.entryId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d9a441]/20 bg-[#170f2b] px-3 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-bold text-[#7fe8ff]">
                  <span>{row.displayName}</span>
                  <span className="text-[#f6d98a]">({row.levelName})</span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#cbb894]">
                  {isEn ? 'Time: ' : 'زمان: '}
                  <span dir="ltr">{formatTimeAttackMs(row.timeMs)}</span> ({row.timeMs}ms) ·{' '}
                  {isEn
                    ? `Deaths: ${formatNumber(row.deaths, lang)} · Kills: ${formatNumber(row.kills, lang)}`
                    : `مرگ: ${formatNumber(row.deaths, lang)} · کشته‌ها: ${formatNumber(row.kills, lang)}`}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setInspectedDoc(row)}
                  className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-[#dfd1b2] hover:bg-white/10"
                >
                  JSON
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEditingTimeAttack({
                      entryId: row.entryId,
                      displayName: row.displayName,
                      timeMs: row.timeMs,
                      deaths: row.deaths,
                      kills: row.kills,
                    })
                  }
                  className="rounded-lg border border-[#7fe8ff]/35 bg-[#152840] px-2.5 py-1 text-[11px] font-bold text-[#9ceeff] hover:bg-[#1e395b]"
                >
                  {isEn ? 'Edit' : 'ویرایش'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteTimeAttackEntry(row)}
                  className="rounded-lg border border-[#ff7b89]/40 bg-[#2f1422] px-2.5 py-1 text-[11px] font-bold text-[#ff9ca8] hover:bg-[#471c32]"
                >
                  {isEn ? 'Delete' : 'حذف'}
                </button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="py-6 text-center text-xs text-[#9c8b6d]">
              {isEn ? 'No records found.' : 'رکوردی یافت نشد.'}
            </p>
          )}
        </div>
      );
    }

    const listMap: Record<'users' | 'ads' | 'announcements' | 'audit_logs', unknown[]> = {
      users,
      ads,
      announcements,
      audit_logs: auditLogs,
    };
    const items = listMap[dbCollection];
    const filtered = items.filter((item) => {
      if (!q) return true;
      return JSON.stringify(item).toLowerCase().includes(q);
    });

    return (
      <div className="space-y-2">
        {filtered.map((item, idx) => {
          const rec = item as Record<string, unknown>;
          const label = String(
            rec.displayName || rec.title || rec.action || rec.uid || rec.id || `doc_${idx}`
          );
          const id = String(rec.uid || rec.id || idx);
          return (
            <div
              key={id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#d9a441]/20 bg-[#170f2b] px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-bold text-[#ffe28a]">{label}</p>
                <p dir="ltr" className="truncate font-mono text-[10px] text-[#cbb894]">
                  {id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedDoc(item)}
                className="shrink-0 rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold text-[#7fe8ff] hover:bg-white/10"
              >
                {isEn ? 'View JSON' : 'مشاهده JSON'}
              </button>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <p className="py-6 text-center text-xs text-[#9c8b6d]">
            {isEn ? 'No documents found in this collection.' : 'سندی در این کالکشن یافت نشد.'}
          </p>
        )}
      </div>
    );
  };

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06030d]/88 p-2.5 backdrop-blur-md sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEn ? 'Admin & Database Control Panel' : 'پنل مدیریت و کنترل دیتابیس'}
        className="flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#d9a441]/45 bg-[#120b22] text-[#f5ebd6] shadow-[0_32px_100px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9a441]/25 bg-gradient-to-l from-[#241545] via-[#180f2f] to-[#120b22] px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#d9a441]/55 bg-[#2a1c4a] text-[#ffe28a]">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#ffe28a] sm:text-lg">
                {isEn
                  ? 'Backend, Users, Ads & Database Control'
                  : 'بک‌اند، مدیریت کاربران، آگهی‌ها و کنترل دیتابیس'}
              </h2>
              <p className="text-[11px] text-[#cbb894] sm:text-xs">
                {isEn
                  ? 'Centralized cloud database, sponsor ads, user accounts, and live runtime controls'
                  : 'مدیریت متمرکز پایگاه‌داده ابری، آگهی‌های حامی، کاربران و تنظیمات زنده بازی'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user && (
              <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs sm:flex">
                <ShieldCheck
                  className={`h-4 w-4 ${adminAccess.isAdmin ? 'text-[#7fe8a8]' : 'text-[#cbb894]'}`}
                />
                <span className="max-w-[160px] truncate font-semibold text-[#ffe28a]">
                  {user.email || user.displayName}
                </span>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={authBusy}
                  className="ms-1 rounded-md border border-white/15 px-2 py-0.5 text-[10px] text-[#ff9ca8] hover:bg-white/10"
                >
                  {isEn ? 'Sign Out' : 'خروج'}
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close admin panel' : 'بستن پنل مدیریت'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d9a441]/30 bg-[#1e1438] text-[#cbb894] transition-colors hover:bg-[#2d1e52] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Auth Gate when not logged in or not admin */}
        {!user ? (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center sm:p-10">
            <div className="max-w-md rounded-2xl border border-[#d9a441]/35 bg-[#19102e] p-6 shadow-xl">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d9a441]/45 bg-[#2a1b4b] text-[#ffe28a]">
                <KeyRound className="h-7 w-7" />
              </div>
              <h3 className="text-lg font-extrabold text-[#ffe28a]">
                {isEn ? 'Sign In to Backend & Admin Panel' : 'ورود به بخش بک‌اند و مدیریت'}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#cbb894]">
                {isEn ? (
                  <>
                    To manage users, edit sponsor ads, and inspect the cloud database, sign in with
                    the administrator Google account (<span dir="ltr">{SUPER_ADMIN_EMAIL}</span>).
                    Regular players can also sign in to sync their profiles.
                  </>
                ) : (
                  <>
                    برای مدیریت کاربران، ویرایش آگهی‌های بازی و کنترل مستقیم دیتابیس ابری، ابتدا با حساب
                    گوگل مدیر (<span dir="ltr">{SUPER_ADMIN_EMAIL}</span>) وارد شوید. بازیکنان عادی نیز با
                    ورود می‌توانند حساب خود را همگام‌سازی کنند.
                  </>
                )}
              </p>
              {bannerMsg && (
                <div className="mt-3 rounded-xl border border-[#ff7b89]/40 bg-[#2f1422] px-3 py-2 text-xs text-[#ff9ca8]">
                  {bannerMsg.text}
                </div>
              )}
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void handleGoogleLogin()}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d9a441] px-5 py-3 text-sm font-extrabold text-[#170e28] shadow-lg transition-colors hover:bg-[#eab956] disabled:opacity-50"
              >
                <LogIn className="h-4 w-4" />
                <span>
                  {authBusy
                    ? isEn
                      ? 'Connecting…'
                      : 'در حال اتصال…'
                    : isEn
                      ? 'Sign in with Google'
                      : 'ورود با حساب گوگل'}
                </span>
              </button>
            </div>
          </div>
        ) : !adminAccess.isAdmin ? (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center sm:p-10">
            <div className="max-w-md rounded-2xl border border-[#ff9ca8]/35 bg-[#19102e] p-6 shadow-xl">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#ff9ca8]/45 bg-[#2f1422] text-[#ff9ca8]">
                <ShieldAlert className="h-7 w-7" />
              </div>
              <h3 className="text-lg font-extrabold text-[#ffe28a]">
                {isEn ? 'Account Synced' : 'حساب کاربری همگام شد'}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#cbb894]">
                {isEn ? (
                  <>
                    You are signed in as <strong dir="ltr" className="text-white">{user.email}</strong>.
                    Your game profile is synced to the cloud database, but full admin access is
                    restricted to verified administrators.
                  </>
                ) : (
                  <>
                    شما با ایمیل <strong dir="ltr" className="text-white">{user.email}</strong> وارد
                    شده‌اید. پروفایل بازی شما در پایگاه داده همگام‌سازی شده است، اما دسترسی مدیریت کل
                    فقط برای مدیر تاییدشده فعال است.
                  </>
                )}
              </p>
              <div className="mt-4 rounded-xl border border-white/10 bg-[#120b22] p-3 text-start text-xs text-[#dfd1b2]">
                <div>
                  {isEn ? 'Name: ' : 'نام: '}
                  {user.displayName || (isEn ? 'Guardian of Light' : 'نگهبان نور')}
                </div>
                <div className="mt-1 truncate font-mono text-[11px] text-[#9c8b6d]" dir="ltr">
                  UID: {user.uid}
                </div>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={authBusy}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#ff7b89]/45 bg-[#2f1422] px-4 py-2 text-xs font-bold text-[#ff9ca8] hover:bg-[#441c31]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{isEn ? 'Sign Out & Switch Account' : 'خروج و تغییر حساب'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-[#d9a441] px-5 py-2 text-xs font-extrabold text-[#170e28] hover:bg-[#eab956]"
                >
                  {isEn ? 'Return to Game' : 'بازگشت به بازی'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Admin Tab Navigation */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d9a441]/20 bg-[#160e29] px-4 py-2.5 sm:px-6">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'overview', label: isEn ? 'Dashboard' : 'داشبورد', icon: Activity },
                  {
                    id: 'users',
                    label: isEn
                      ? `Users (${formatNumber(stats.totalUsers, lang)})`
                      : `کاربران (${formatNumber(stats.totalUsers, lang)})`,
                    icon: Users,
                  },
                  {
                    id: 'ads',
                    label: isEn
                      ? `Ads (${formatNumber(stats.totalAds, lang)})`
                      : `آگهی‌ها (${formatNumber(stats.totalAds, lang)})`,
                    icon: Megaphone,
                  },
                  {
                    id: 'config',
                    label: isEn ? 'Settings & Notices' : 'تنظیمات و اطلاعیه‌ها',
                    icon: Sparkles,
                  },
                  { id: 'database', label: isEn ? 'Database' : 'کنترل دیتابیس', icon: Database },
                  { id: 'server', label: isEn ? 'Server & Logs' : 'سرور و گزارش‌ها', icon: Server },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id as AdminTab)}
                      className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                        active
                          ? 'border-[#ffe28a] bg-[#d9a441] text-[#170e28]'
                          : 'border-white/10 bg-white/5 text-[#dfd1b2] hover:bg-white/10'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void loadAllAdminData()}
                  className="flex items-center gap-1.5 rounded-xl border border-[#7fe8ff]/35 bg-[#13253e] px-3 py-1.5 text-xs font-bold text-[#9ceeff] hover:bg-[#1b3457] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                  <span>{isEn ? 'Refresh' : 'بروزرسانی'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="flex items-center gap-1.5 rounded-xl border border-[#7fe8a8]/35 bg-[#152922] px-3 py-1.5 text-xs font-bold text-[#9ff5be] hover:bg-[#1c3a30]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{isEn ? 'Export JSON' : 'خروجی JSON'}</span>
                </button>
              </div>
            </div>

            {bannerMsg && (
              <div
                className={`mx-4 mt-3 flex items-center justify-between gap-2 rounded-xl border px-4 py-2 text-xs font-semibold sm:mx-6 ${
                  bannerMsg.kind === 'error'
                    ? 'border-[#ff7b89]/45 bg-[#2f1422] text-[#ff9ca8]'
                    : bannerMsg.kind === 'success'
                      ? 'border-[#7fe8a8]/45 bg-[#142d24] text-[#9ff5be]'
                      : 'border-[#7fe8ff]/45 bg-[#14243e] text-[#b4eeff]'
                }`}
              >
                <span>{bannerMsg.text}</span>
                <button type="button" onClick={() => setBannerMsg(null)}>
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Main Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {/* TAB 1: OVERVIEW */}
              {tab === 'overview' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-[#d9a441]/30 bg-[#19102e] p-4">
                      <div className="text-[11px] text-[#cbb894]">
                        {isEn ? 'Registered Users' : 'کاربران ثبت‌شده'}
                      </div>
                      <div className="mt-1 text-2xl font-black tabular-nums text-[#ffe28a]">
                        {formatNumber(stats.totalUsers, lang)}
                      </div>
                      <div className="mt-1 text-[11px] text-[#7fe8a8]">
                        {formatNumber(stats.activeUsers, lang)} {isEn ? 'active' : 'فعال'} ·{' '}
                        <span className="text-[#ff9ca8]">
                          {formatNumber(stats.bannedUsers, lang)} {isEn ? 'banned' : 'مسدود'}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#7fe8ff]/30 bg-[#19102e] p-4">
                      <div className="text-[11px] text-[#cbb894]">
                        {isEn ? 'Managed Ads' : 'آگهی‌های مدیریت‌شده'}
                      </div>
                      <div className="mt-1 text-2xl font-black tabular-nums text-[#7fe8ff]">
                        {formatNumber(stats.totalAds, lang)}
                      </div>
                      <div className="mt-1 text-[11px] text-[#dfd1b2]">
                        {isEn
                          ? `${formatNumber(stats.activeAds, lang)} active in live rotation`
                          : `${formatNumber(stats.activeAds, lang)} فعال در چرخش زنده`}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#ff9770]/30 bg-[#19102e] p-4">
                      <div className="text-[11px] text-[#cbb894]">
                        {isEn ? 'Arena & Speedrun Records' : 'رکوردهای عرصه و سرعت‌دو'}
                      </div>
                      <div className="mt-1 text-2xl font-black tabular-nums text-[#ffad76]">
                        {formatNumber(stats.arenaCount + stats.timeAttackCount, lang)}
                      </div>
                      <div className="mt-1 text-[11px] text-[#dfd1b2]">
                        {isEn
                          ? `${formatNumber(stats.arenaCount, lang)} Arena · ${formatNumber(stats.timeAttackCount, lang)} Speedrun`
                          : `${formatNumber(stats.arenaCount, lang)} عرصه · ${formatNumber(stats.timeAttackCount, lang)} سرعت‌دو`}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#7fe8a8]/30 bg-[#19102e] p-4">
                      <div className="text-[11px] text-[#cbb894]">
                        {isEn ? 'System Status' : 'وضعیت سامانه'}
                      </div>
                      <div className="mt-1 text-lg font-black text-[#7fe8a8]">
                        {isEn ? 'Connected & Online' : 'متصل و عملیاتی'}
                      </div>
                      <div className="mt-1 text-[11px] text-[#dfd1b2]">
                        {isEn
                          ? `Ads: ${runtimeConfig.adsEnabled ? 'On' : 'Off'} · XP: ${runtimeConfig.xpMultiplier}×`
                          : `تبلیغات: ${runtimeConfig.adsEnabled ? 'روشن' : 'خاموش'} · ضریب XP: ${runtimeConfig.xpMultiplier}×`}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl border border-[#d9a441]/25 bg-[#170f2b] p-4">
                      <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#ffe28a]">
                        <Sparkles className="h-4 w-4" />
                        <span>{isEn ? 'Quick Admin Actions' : 'اقدامات سریع مدیریت'}</span>
                      </h3>
                      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAdForm(getEmptyAdForm(isEn));
                            setAdFormIsNew(true);
                            setTab('ads');
                          }}
                          className="flex items-center gap-2 rounded-xl border border-[#d9a441]/40 bg-[#251841] px-3.5 py-2.5 text-xs font-bold text-[#ffe28a] hover:bg-[#322157]"
                        >
                          <Plus className="h-4 w-4" />
                          <span>{isEn ? 'Create New Ad' : 'ایجاد آگهی جدید'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleSeedDefaultAds()}
                          className="flex items-center gap-2 rounded-xl border border-[#7fe8ff]/40 bg-[#142742] px-3.5 py-2.5 text-xs font-bold text-[#9ceeff] hover:bg-[#1c365c]"
                        >
                          <RefreshCw className="h-4 w-4" />
                          <span>{isEn ? 'Load 4 Default Ads' : 'بارگذاری ۴ آگهی پیش‌فرض'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAnnForm({ ...EMPTY_ANNOUNCEMENT_FORM });
                            setTab('config');
                          }}
                          className="flex items-center gap-2 rounded-xl border border-[#7fe8a8]/40 bg-[#152922] px-3.5 py-2.5 text-xs font-bold text-[#9ff5be] hover:bg-[#1d3b31]"
                        >
                          <Megaphone className="h-4 w-4" />
                          <span>{isEn ? 'Post In-Game Notice' : 'ثبت اطلاعیه جدید در بازی'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleExportBackup}
                          className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2.5 text-xs font-bold text-[#f5ebd6] hover:bg-white/10"
                        >
                          <Download className="h-4 w-4" />
                          <span>{isEn ? 'Full Database Backup' : 'پشتیبان‌گیری کامل دیتابیس'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#d9a441]/25 bg-[#170f2b] p-4">
                      <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#ffe28a]">
                        <HardDrive className="h-4 w-4" />
                        <span>{isEn ? 'Database & Server Status' : 'وضعیت پایگاه داده و سرور'}</span>
                      </h3>
                      <div className="mt-3 space-y-2 text-xs text-[#cbb894]">
                        <div className="flex items-center justify-between">
                          <span>{isEn ? 'Cloud Database ID:' : 'شناسه دیتابیس ابری:'}</span>
                          <span dir="ltr" className="font-mono text-[11px] text-[#7fe8ff]">
                            ai-studio-fffb5ddf…
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>{isEn ? 'Authenticated Super Admin:' : 'مدیر کل احراز شده:'}</span>
                          <span dir="ltr" className="text-[#9ff5be]">
                            {user.email}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>{isEn ? 'Voice Narration Service:' : 'سرویس روایت صوتی سرور:'}</span>
                          <span className={serverOverview?.ttsConfigured ? 'text-[#7fe8a8]' : 'text-[#ffad76]'}>
                            {serverOverview?.ttsConfigured
                              ? isEn
                                ? 'Active'
                                : 'فعال'
                              : isEn
                                ? 'API Key Required'
                                : 'نیازمند کلید API'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>{isEn ? 'Cached Audio Files:' : 'تعداد فایل‌های کش صوتی:'}</span>
                          <span className="tabular-nums text-white">
                            {serverOverview
                              ? isEn
                                ? `${formatNumber(serverOverview.ttsMemoryCacheCount, lang)} memory / ${formatNumber(serverOverview.ttsDiskCacheCount, lang)} disk`
                                : `${formatNumber(serverOverview.ttsMemoryCacheCount, lang)} حافظه / ${formatNumber(serverOverview.ttsDiskCacheCount, lang)} دیسک`
                              : '—'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: USERS */}
              {tab === 'users' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="relative min-w-[220px] flex-1">
                      <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-[#cbb894]" />
                      <input
                        type="text"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder={isEn ? 'Search by name, email, or UID...' : 'جستجو بر اساس نام، ایمیل یا UID...'}
                        className="w-full rounded-xl border border-[#d9a441]/30 bg-[#19102e] py-2 ps-9 pe-3 text-xs text-white placeholder-[#8e7d63] focus:border-[#ffe28a] focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: isEn ? 'All' : 'همه' },
                          { id: 'active', label: isEn ? 'Active' : 'فعال' },
                          { id: 'banned', label: isEn ? 'Banned' : 'مسدود' },
                          { id: 'admin', label: isEn ? 'Admins' : 'مدیران' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setUserFilter(f.id)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                            userFilter === f.id
                              ? 'border-[#ffe28a] bg-[#d9a441] text-[#170e28]'
                              : 'border-white/10 bg-white/5 text-[#cbb894]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {!adminAccess.isSuperAdmin && (
                    <div className="rounded-xl border border-[#ffad52]/35 bg-[#291b14] p-3 text-xs text-[#ffd2a1]">
                      {isEn
                        ? `The complete user registry is only accessible to the super admin (${SUPER_ADMIN_EMAIL}).`
                        : `فهرست کامل کاربران فقط برای مدیر کل (${SUPER_ADMIN_EMAIL}) در دسترس است.`}
                    </div>
                  )}

                  {editingUser && (
                    <form
                      onSubmit={(e) => void handleSaveUserEdit(e)}
                      className="rounded-2xl border border-[#ffe28a]/45 bg-[#1d1236] p-4 shadow-lg"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <h4 className="text-sm font-extrabold text-[#ffe28a]">
                          {isEn ? `Edit User: ${editingUser.displayName}` : `ویرایش کاربر: ${editingUser.displayName}`}
                        </h4>
                        <button type="button" onClick={() => setEditingUser(null)}>
                          <X className="h-4 w-4 text-[#cbb894]" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <label className="text-xs">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Display Name' : 'نام نمایشی'}</span>
                          <input
                            type="text"
                            maxLength={40}
                            value={editingUser.displayName}
                            onChange={(e) =>
                              setEditingUser({ ...editingUser, displayName: e.target.value })
                            }
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="text-xs">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Account Status' : 'وضعیت حساب'}</span>
                          <select
                            value={editingUser.status}
                            onChange={(e) =>
                              setEditingUser({
                                ...editingUser,
                                status: e.target.value as UserStatus,
                              })
                            }
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          >
                            <option value="active">{isEn ? 'Active' : 'فعال'}</option>
                            <option value="banned">{isEn ? 'Banned' : 'مسدود (Banned)'}</option>
                          </select>
                        </label>
                        <label className="text-xs">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Role' : 'نقش'}</span>
                          <select
                            value={editingUser.role}
                            onChange={(e) =>
                              setEditingUser({ ...editingUser, role: e.target.value as UserRole })
                            }
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          >
                            <option value="player">{isEn ? 'Player (player)' : 'بازیکن (player)'}</option>
                            <option value="admin">{isEn ? 'Admin (admin)' : 'مدیر (admin)'}</option>
                          </select>
                        </label>
                        <label className="text-xs">
                          <span className="mb-1 block text-[#cbb894]">
                            {isEn ? 'Hero Level (1..20)' : 'سطح قهرمان (۱..۲۰)'}
                          </span>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={editingUser.heroLevel}
                            onChange={(e) =>
                              setEditingUser({ ...editingUser, heroLevel: Number(e.target.value) })
                            }
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="text-xs">
                          <span className="mb-1 block text-[#cbb894]">
                            {isEn ? 'Ancient Shards' : 'قطعه‌های باستانی'}
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={1000000}
                            value={editingUser.shards}
                            onChange={(e) =>
                              setEditingUser({ ...editingUser, shards: Number(e.target.value) })
                            }
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="text-xs">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Total Score' : 'امتیاز کل'}</span>
                          <input
                            type="number"
                            min={0}
                            max={10000000}
                            value={editingUser.totalScore}
                            onChange={(e) =>
                              setEditingUser({ ...editingUser, totalScore: Number(e.target.value) })
                            }
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="text-xs sm:col-span-3">
                          <span className="mb-1 block text-[#cbb894]">
                            {isEn ? 'Ban Reason (if banned)' : 'دلیل مسدودیت (در صورت مسدود بودن)'}
                          </span>
                          <input
                            type="text"
                            maxLength={200}
                            value={editingUser.banReason}
                            onChange={(e) =>
                              setEditingUser({ ...editingUser, banReason: e.target.value })
                            }
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="text-xs sm:col-span-3">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Admin Notes' : 'یادداشت مدیر'}</span>
                          <input
                            type="text"
                            maxLength={300}
                            value={editingUser.notes}
                            onChange={(e) =>
                              setEditingUser({ ...editingUser, notes: e.target.value })
                            }
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                      </div>
                      <div className="mt-3 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingUser(null)}
                          className="rounded-xl border border-white/15 px-4 py-1.5 text-xs font-bold text-[#cbb894]"
                        >
                          {isEn ? 'Cancel' : 'انصراف'}
                        </button>
                        <button
                          type="submit"
                          disabled={busy}
                          className="flex items-center gap-1.5 rounded-xl bg-[#d9a441] px-4 py-1.5 text-xs font-extrabold text-[#170e28]"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>{isEn ? 'Save User Changes' : 'ذخیره تغییرات کاربر'}</span>
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="space-y-2.5">
                    {filteredUsers.map((u) => (
                      <div
                        key={u.uid}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d9a441]/20 bg-[#170f2b] p-3.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {u.photoUrl ? (
                            <img
                              src={u.photoUrl}
                              alt={u.displayName}
                              referrerPolicy="no-referrer"
                              className="h-10 w-10 shrink-0 rounded-full border border-[#d9a441]/40 object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#d9a441]/30 bg-[#261844] text-sm font-bold text-[#ffe28a]">
                              {u.displayName.slice(0, 1)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-extrabold text-[#fff2d2]">{u.displayName}</span>
                              {u.role === 'admin' && (
                                <span className="rounded-md border border-[#ffe28a]/40 bg-[#2d210f] px-2 py-0.5 text-[10px] font-bold text-[#ffe28a]">
                                  {isEn ? 'Admin' : 'مدیر'}
                                </span>
                              )}
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                  u.status === 'banned'
                                    ? 'bg-[#3d1622] text-[#ff9ca8]'
                                    : 'bg-[#143025] text-[#7fe8a8]'
                                }`}
                              >
                                {u.status === 'banned' ? (isEn ? 'Banned' : 'مسدود') : isEn ? 'Active' : 'فعال'}
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#cbb894]">
                              <span dir="ltr">
                                {u.email || (isEn ? 'Hidden / unregistered email' : 'ایمیل مخفی/ثبت‌نشده')}
                              </span>
                              <span>·</span>
                              <span>
                                {isEn ? `Lv. ${formatNumber(u.heroLevel, lang)}` : `سطح ${formatNumber(u.heroLevel, lang)}`}
                              </span>
                              <span>·</span>
                              <span>
                                {isEn ? `Trial ${formatNumber(u.maxKhan + 1, lang)}` : `خوان ${formatNumber(u.maxKhan + 1, lang)}`}
                              </span>
                              <span>·</span>
                              <span>
                                {isEn ? 'Last seen: ' : 'آخرین ورود: '}
                                {formatLocalizedDate(u.lastSeenAtMs, lang)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingUser({ ...u })}
                            className="flex items-center gap-1 rounded-lg border border-[#7fe8ff]/35 bg-[#152840] px-2.5 py-1.5 text-[11px] font-bold text-[#9ceeff] hover:bg-[#1e3859]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>{isEn ? 'Edit' : 'ویرایش'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleQuickToggleBan(u)}
                            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${
                              u.status === 'banned'
                                ? 'border-[#7fe8a8]/40 bg-[#152c23] text-[#7fe8a8]'
                                : 'border-[#ffad52]/40 bg-[#301e14] text-[#ffbe78]'
                            }`}
                          >
                            {u.status === 'banned' ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>{isEn ? 'Unban' : 'رفع مسدودیت'}</span>
                              </>
                            ) : (
                              <>
                                <Ban className="h-3.5 w-3.5" />
                                <span>{isEn ? 'Ban' : 'مسدود کردن'}</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteUser(u)}
                            className="flex items-center gap-1 rounded-lg border border-[#ff7b89]/40 bg-[#2f1422] px-2.5 py-1.5 text-[11px] font-bold text-[#ff9ca8] hover:bg-[#471c32]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>{isEn ? 'Delete' : 'حذف'}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                    {filteredUsers.length === 0 && (
                      <div className="rounded-xl border border-white/10 bg-[#170f2b] p-6 text-center text-xs text-[#9c8b6d]">
                        {isEn
                          ? 'No users match this filter yet. Player profiles are created automatically when they sign in with Google.'
                          : 'هنوز کاربری با این فیلتر یافت نشد. با ورود بازیکنان با گوگل، پروفایل آن‌ها خودکار ثبت می‌شود.'}
                      </div>
                    )}
                  </div>

                  {/* Delegated Admins Section (Super Admin only) */}
                  {adminAccess.isSuperAdmin && (
                    <div className="mt-6 rounded-2xl border border-[#d9a441]/30 bg-[#170f2b] p-4">
                      <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#ffe28a]">
                        <Shield className="h-4 w-4" />
                        <span>{isEn ? 'Delegated Admins (Admins Registry)' : 'مدیران تفویض‌شده (Admins Registry)'}</span>
                      </h3>
                      <p className="mt-1 text-[11px] text-[#cbb894]">
                        {isEn ? (
                          <>
                            The super admin (<span dir="ltr">{SUPER_ADMIN_EMAIL}</span>) can grant
                            collaborators permission to manage ads and leaderboard records.
                          </>
                        ) : (
                          <>
                            مدیر کل (<span dir="ltr">{SUPER_ADMIN_EMAIL}</span>) می‌تواند برای ویرایش آگهی‌ها و
                            مدیریت رکوردها، مدیران همکار اضافه کند.
                          </>
                        )}
                      </p>
                      <form
                        onSubmit={(e) => void handleAddDelegatedAdmin(e)}
                        className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4"
                      >
                        <input
                          type="text"
                          required
                          placeholder={isEn ? 'User UID' : 'UID کاربر'}
                          value={newAdminForm.uid}
                          onChange={(e) => setNewAdminForm({ ...newAdminForm, uid: e.target.value })}
                          className="rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          type="email"
                          required
                          placeholder={isEn ? 'Google Email' : 'ایمیل گوگل'}
                          value={newAdminForm.email}
                          onChange={(e) =>
                            setNewAdminForm({ ...newAdminForm, email: e.target.value })
                          }
                          className="rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          type="text"
                          placeholder={isEn ? 'Display Name' : 'نام نمایشی'}
                          value={newAdminForm.displayName}
                          onChange={(e) =>
                            setNewAdminForm({ ...newAdminForm, displayName: e.target.value })
                          }
                          className="rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-xs text-white"
                        />
                        <button
                          type="submit"
                          disabled={busy}
                          className="rounded-lg bg-[#d9a441] px-3 py-1.5 text-xs font-extrabold text-[#170e28]"
                        >
                          {isEn ? 'Add Admin' : 'افزودن مدیر'}
                        </button>
                      </form>

                      {delegatedAdmins.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {delegatedAdmins.map((adm) => (
                            <div
                              key={adm.uid}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#120b22] px-3 py-2 text-xs"
                            >
                              <div>
                                <span className="font-bold text-[#ffe28a]">{adm.displayName}</span>{' '}
                                <span dir="ltr" className="text-[#cbb894]">
                                  ({adm.email})
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  void deleteDelegatedAdmin(adm.uid).then(() => loadAllAdminData())
                                }
                                className="rounded border border-[#ff7b89]/40 px-2 py-0.5 text-[11px] text-[#ff9ca8]"
                              >
                                {isEn ? 'Revoke Access' : 'لغو دسترسی'}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: ADS MANAGEMENT */}
              {tab === 'ads' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#ffe28a]">
                        {isEn
                          ? `Sponsor Ads Manager (${formatNumber(ads.length, lang)})`
                          : `مدیریت آگهی‌های حامی بازی (${formatNumber(ads.length, lang)})`}
                      </h3>
                      <p className="text-[11px] text-[#cbb894]">
                        {isEn
                          ? `Global ad rotation: ${runtimeConfig.adsEnabled ? 'Enabled' : 'Disabled'} · Active ads play by priority in the ${formatNumber(runtimeConfig.defaultAdDurationSec, lang)}-second interstitial showcase.`
                          : `وضعیت کلی آگهی‌ها: ${runtimeConfig.adsEnabled ? 'فعال' : 'غیرفعال'} · آگهی‌های فعال به ترتیب اولویت در پنجره پیش‌نمایش ${formatNumber(runtimeConfig.defaultAdDurationSec, lang)} ثانیه‌ای نمایش داده می‌شوند.`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSeedDefaultAds()}
                        className="flex items-center gap-1.5 rounded-xl border border-[#7fe8ff]/40 bg-[#142742] px-3 py-2 text-xs font-bold text-[#9ceeff] hover:bg-[#1c375d]"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>{isEn ? 'Load 4 Default Ads' : 'بارگذاری ۴ آگهی پیش‌فرض'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAdForm({
                            ...getEmptyAdForm(isEn),
                            id: `ad_${Date.now().toString(36)}`,
                          });
                          setAdFormIsNew(true);
                        }}
                        className="flex items-center gap-1.5 rounded-xl bg-[#d9a441] px-4 py-2 text-xs font-extrabold text-[#170e28] hover:bg-[#eab956]"
                      >
                        <Plus className="h-4 w-4" />
                        <span>{isEn ? 'Add New Ad' : 'افزودن آگهی جدید'}</span>
                      </button>
                    </div>
                  </div>

                  {adForm && (
                    <form
                      onSubmit={(e) => void handleSaveAd(e)}
                      className="rounded-2xl border border-[#ffe28a]/45 bg-[#1d1236] p-4 shadow-xl"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <h4 className="text-sm font-extrabold text-[#ffe28a]">
                          {adFormIsNew
                            ? isEn
                              ? 'Create New Ad'
                              : 'ثبت آگهی جدید'
                            : isEn
                              ? `Edit Ad: ${adForm.title}`
                              : `ویرایش آگهی: ${adForm.title}`}
                        </h4>
                        <button type="button" onClick={() => setAdForm(null)}>
                          <X className="h-4 w-4 text-[#cbb894]" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <label className="text-xs">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Slug ID (English)' : 'شناسه انگلیسی (ID)'}</span>
                          <input
                            type="text"
                            required
                            disabled={!adFormIsNew}
                            pattern="^[a-zA-Z0-9_\-]+$"
                            maxLength={64}
                            value={adForm.id}
                            onChange={(e) => setAdForm({ ...adForm, id: e.target.value })}
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white disabled:opacity-50"
                          />
                        </label>
                        <label className="text-xs">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Brand / Ad Title' : 'عنوان برند / آگهی'}</span>
                          <input
                            type="text"
                            required
                            maxLength={60}
                            value={adForm.title}
                            onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="text-xs">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Button Label (CTA)' : 'متن دکمه (CTA)'}</span>
                          <input
                            type="text"
                            required
                            maxLength={60}
                            value={adForm.ctaLabel}
                            onChange={(e) => setAdForm({ ...adForm, ctaLabel: e.target.value })}
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="text-xs sm:col-span-2">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Short Tagline' : 'شعار کوتاه (Tagline)'}</span>
                          <input
                            type="text"
                            required
                            maxLength={140}
                            value={adForm.tagline}
                            onChange={(e) => setAdForm({ ...adForm, tagline: e.target.value })}
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="text-xs">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Destination URL (HTTPS)' : 'لینک مقصد (HTTPS)'}</span>
                          <input
                            type="url"
                            required
                            dir="ltr"
                            maxLength={512}
                            value={adForm.url}
                            onChange={(e) => setAdForm({ ...adForm, url: e.target.value })}
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="text-xs sm:col-span-2">
                          <span className="mb-1 block text-[#cbb894]">
                            {isEn ? 'Image (Preset Key or HTTPS URL)' : 'تصویر (کلید پیش‌فرض یا لینک HTTPS)'}
                          </span>
                          <div className="flex gap-2">
                            <select
                              value={
                                adForm.imageUrl.startsWith('preset:') ? adForm.imageUrl : 'custom'
                              }
                              onChange={(e) => {
                                if (e.target.value !== 'custom') {
                                  setAdForm({ ...adForm, imageUrl: e.target.value });
                                } else if (adForm.imageUrl.startsWith('preset:')) {
                                  setAdForm({ ...adForm, imageUrl: 'https://' });
                                }
                              }}
                              className="rounded-lg border border-white/15 bg-[#120b22] px-2.5 py-1.5 text-white"
                            >
                              <option value="preset:didban">{isEn ? 'Didban Preset' : 'طرح دیدبان'}</option>
                              <option value="preset:farkle">{isEn ? 'Six Dice Preset' : 'طرح شش تاس'}</option>
                              <option value="preset:piano">{isEn ? 'Grand Piano Preset' : 'طرح گرند پیانو'}</option>
                              <option value="preset:beruzbash">{isEn ? 'BeruzBash Preset' : 'طرح بروز باش'}</option>
                              <option value="custom">{isEn ? 'Custom URL' : 'آدرس اینترنتی دلخواه'}</option>
                            </select>
                            <input
                              type="text"
                              required
                              dir="ltr"
                              maxLength={512}
                              value={adForm.imageUrl}
                              onChange={(e) => setAdForm({ ...adForm, imageUrl: e.target.value })}
                              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                            />
                          </div>
                        </label>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <label>
                            <span className="mb-1 block text-[#cbb894]">{isEn ? 'Duration (sec)' : 'مدت (ثانیه)'}</span>
                            <input
                              type="number"
                              min={5}
                              max={60}
                              value={adForm.durationSec}
                              onChange={(e) =>
                                setAdForm({ ...adForm, durationSec: Number(e.target.value) })
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#120b22] px-2.5 py-1.5 text-white"
                            />
                          </label>
                          <label>
                            <span className="mb-1 block text-[#cbb894]">{isEn ? 'Priority' : 'اولویت'}</span>
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={adForm.priority}
                              onChange={(e) =>
                                setAdForm({ ...adForm, priority: Number(e.target.value) })
                              }
                              className="w-full rounded-lg border border-white/15 bg-[#120b22] px-2.5 py-1.5 text-white"
                            />
                          </label>
                          <label>
                            <span className="mb-1 block text-[#cbb894]">{isEn ? 'Accent Color' : 'رنگ'}</span>
                            <input
                              type="color"
                              value={adForm.accentColor}
                              onChange={(e) =>
                                setAdForm({ ...adForm, accentColor: e.target.value })
                              }
                              className="h-8 w-full cursor-pointer rounded-lg border border-white/15 bg-[#120b22] p-0.5"
                            />
                          </label>
                        </div>

                        {/* 3 Storyboard Scenes */}
                        <label className="text-xs">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Scene 1 Title' : 'تیتر صحنه ۱'}</span>
                          <input
                            type="text"
                            required
                            maxLength={90}
                            value={adForm.scene1Title}
                            onChange={(e) => setAdForm({ ...adForm, scene1Title: e.target.value })}
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="text-xs sm:col-span-2">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Scene 1 Subtitle' : 'توضیح صحنه ۱'}</span>
                          <input
                            type="text"
                            required
                            maxLength={200}
                            value={adForm.scene1Subtitle}
                            onChange={(e) =>
                              setAdForm({ ...adForm, scene1Subtitle: e.target.value })
                            }
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="text-xs">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Scene 2 Title' : 'تیتر صحنه ۲'}</span>
                          <input
                            type="text"
                            required
                            maxLength={90}
                            value={adForm.scene2Title}
                            onChange={(e) => setAdForm({ ...adForm, scene2Title: e.target.value })}
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="text-xs sm:col-span-2">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Scene 2 Subtitle' : 'توضیح صحنه ۲'}</span>
                          <input
                            type="text"
                            required
                            maxLength={200}
                            value={adForm.scene2Subtitle}
                            onChange={(e) =>
                              setAdForm({ ...adForm, scene2Subtitle: e.target.value })
                            }
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="text-xs">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Scene 3 Title' : 'تیتر صحنه ۳'}</span>
                          <input
                            type="text"
                            required
                            maxLength={90}
                            value={adForm.scene3Title}
                            onChange={(e) => setAdForm({ ...adForm, scene3Title: e.target.value })}
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                        <label className="text-xs sm:col-span-2">
                          <span className="mb-1 block text-[#cbb894]">{isEn ? 'Scene 3 Subtitle' : 'توضیح صحنه ۳'}</span>
                          <input
                            type="text"
                            required
                            maxLength={200}
                            value={adForm.scene3Subtitle}
                            onChange={(e) =>
                              setAdForm({ ...adForm, scene3Subtitle: e.target.value })
                            }
                            className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                          />
                        </label>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-xs font-bold text-[#ffe28a]">
                          <input
                            type="checkbox"
                            checked={adForm.active}
                            onChange={(e) => setAdForm({ ...adForm, active: e.target.checked })}
                            className="h-4 w-4 accent-[#d9a441]"
                          />
                          <span>
                            {isEn
                              ? 'Enable ad in live game rotation'
                              : 'آگهی در چرخش زنده بازی فعال باشد'}
                          </span>
                        </label>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setAdForm(null)}
                            className="rounded-xl border border-white/15 px-4 py-1.5 text-xs font-bold text-[#cbb894]"
                          >
                            {isEn ? 'Cancel' : 'انصراف'}
                          </button>
                          <button
                            type="submit"
                            disabled={busy}
                            className="flex items-center gap-1.5 rounded-xl bg-[#d9a441] px-4 py-1.5 text-xs font-extrabold text-[#170e28]"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>{isEn ? 'Save Ad' : 'ذخیره آگهی'}</span>
                          </button>
                        </div>
                      </div>
                    </form>
                  )}

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {ads.map((ad) => (
                      <div
                        key={ad.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-[#d9a441]/25 bg-[#170f2b] p-3.5"
                      >
                        <div className="flex gap-3">
                          <img
                            src={resolveAdImageSrc(ad.imageUrl)}
                            alt={ad.title}
                            referrerPolicy="no-referrer"
                            className="h-20 w-28 shrink-0 rounded-lg border border-white/15 object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-sm font-extrabold text-[#ffe28a]">
                                {ad.title}
                              </span>
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                  ad.active
                                    ? 'bg-[#143025] text-[#7fe8a8]'
                                    : 'bg-[#33221a] text-[#ffbe78]'
                                }`}
                              >
                                {ad.active ? (isEn ? 'Active' : 'فعال') : isEn ? 'Paused' : 'متوقف'}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-[#dfd1b2]">{ad.tagline}</p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#cbb894]">
                              <span>
                                {isEn
                                  ? `Priority: ${formatNumber(ad.priority, lang)}`
                                  : `اولویت: ${formatNumber(ad.priority, lang)}`}
                              </span>
                              <span>·</span>
                              <span>
                                {isEn
                                  ? `Duration: ${formatNumber(ad.durationSec, lang)}s`
                                  : `زمان: ${formatNumber(ad.durationSec, lang)} ثانیه`}
                              </span>
                              <span>·</span>
                              <a
                                href={ad.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#7fe8ff] hover:underline"
                              >
                                <span>{isEn ? 'Link' : 'لینک'}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-2.5">
                          <button
                            type="button"
                            onClick={() => void handleToggleAdActive(ad)}
                            className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-[#dfd1b2] hover:bg-white/10"
                          >
                            {ad.active ? (isEn ? 'Pause' : 'توقف موقت') : isEn ? 'Activate' : 'فعال‌سازی'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAdForm({
                                id: ad.id,
                                title: ad.title,
                                tagline: ad.tagline,
                                url: ad.url,
                                imageUrl: ad.imageUrl,
                                accentColor: ad.accentColor,
                                ctaLabel: ad.ctaLabel,
                                durationSec: ad.durationSec,
                                priority: ad.priority,
                                active: ad.active,
                                scene1Title: ad.scene1Title,
                                scene1Subtitle: ad.scene1Subtitle,
                                scene2Title: ad.scene2Title,
                                scene2Subtitle: ad.scene2Subtitle,
                                scene3Title: ad.scene3Title,
                                scene3Subtitle: ad.scene3Subtitle,
                              });
                              setAdFormIsNew(false);
                            }}
                            className="rounded-lg border border-[#7fe8ff]/35 bg-[#152840] px-2.5 py-1 text-[11px] font-bold text-[#9ceeff]"
                          >
                            {isEn ? 'Edit' : 'ویرایش'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteAd(ad)}
                            className="rounded-lg border border-[#ff7b89]/40 bg-[#2f1422] px-2.5 py-1 text-[11px] font-bold text-[#ff9ca8]"
                          >
                            {isEn ? 'Delete' : 'حذف'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  {ads.length === 0 && (
                    <div className="rounded-xl border border-dashed border-[#d9a441]/35 bg-[#170f2b] p-6 text-center text-xs text-[#cbb894]">
                      {isEn
                        ? `No ads have been saved to the cloud database yet (${formatNumber(DEFAULT_AD_SEEDS.length, lang)} built-in default ads are currently shown). Click "Load 4 Default Ads" so they can be edited in the database.`
                        : `هنوز آگهی‌ای در دیتابیس ابری ثبت نشده است (در حال حاضر ${formatNumber(DEFAULT_AD_SEEDS.length, lang)} آگهی پیش‌فرض کدگذاری‌شده پخش می‌شوند). دکمه «بارگذاری ۴ آگهی پیش‌فرض» را بزنید تا همه در دیتابیس قابل ویرایش شوند.`}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: CONFIG & ANNOUNCEMENTS */}
              {tab === 'config' && (
                <div className="space-y-6">
                  <form
                    onSubmit={(e) => void handleSaveRuntimeConfig(e)}
                    className="rounded-2xl border border-[#d9a441]/30 bg-[#170f2b] p-4 sm:p-5"
                  >
                    <h3 className="text-sm font-extrabold text-[#ffe28a]">
                      {isEn
                        ? 'Live Global Game Settings (/app_config/runtime)'
                        : 'تنظیمات کلان و زنده بازی (/app_config/runtime)'}
                    </h3>
                    <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                      <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#120b22] px-3 py-2.5 text-xs font-bold">
                        <input
                          type="checkbox"
                          checked={configDraft.adsEnabled}
                          onChange={(e) =>
                            setConfigDraft({ ...configDraft, adsEnabled: e.target.checked })
                          }
                          className="h-4 w-4 accent-[#d9a441]"
                        />
                        <span>{isEn ? 'Sponsor Ads Enabled' : 'پخش آگهی حامی فعال باشد'}</span>
                      </label>

                      <label className="text-xs">
                        <span className="mb-1 block text-[#cbb894]">
                          {isEn ? 'Default Ad Duration (5..60 sec)' : 'مدت پیش‌فرض آگهی (۵..۶۰ ثانیه)'}
                        </span>
                        <input
                          type="number"
                          min={5}
                          max={60}
                          value={configDraft.defaultAdDurationSec}
                          onChange={(e) =>
                            setConfigDraft({
                              ...configDraft,
                              defaultAdDurationSec: Number(e.target.value),
                            })
                          }
                          className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                        />
                      </label>

                      <label className="text-xs">
                        <span className="mb-1 block text-[#cbb894]">
                          {isEn ? 'XP Event Multiplier (1..5)' : 'ضریب رویداد تجربه (XP ۱..۵)'}
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={5}
                          value={configDraft.xpMultiplier}
                          onChange={(e) =>
                            setConfigDraft({ ...configDraft, xpMultiplier: Number(e.target.value) })
                          }
                          className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                        />
                      </label>

                      <label className="text-xs sm:col-span-3">
                        <span className="mb-1 block text-[#cbb894]">
                          {isEn
                            ? 'Featured Title Screen Banner Message (Optional)'
                            : 'پیام بنر ویژه صفحه آغاز (اختیاری)'}
                        </span>
                        <input
                          type="text"
                          maxLength={160}
                          placeholder={
                            DEFAULT_RUNTIME_CONFIG.featuredBannerText ||
                            (isEn ? 'e.g. Nowruz Event — 2× XP!' : 'مثال: رویداد نوروز — ۲ برابر تجربه!')
                          }
                          value={configDraft.featuredBannerText}
                          onChange={(e) =>
                            setConfigDraft({ ...configDraft, featuredBannerText: e.target.value })
                          }
                          className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                        />
                      </label>

                      <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#120b22] px-3 py-2.5 text-xs font-bold">
                        <input
                          type="checkbox"
                          checked={configDraft.maintenanceMode}
                          onChange={(e) =>
                            setConfigDraft({ ...configDraft, maintenanceMode: e.target.checked })
                          }
                          className="h-4 w-4 accent-[#ff7b89]"
                        />
                        <span className="text-[#ff9ca8]">
                          {isEn ? 'Notice / Maintenance Mode' : 'حالت اطلاع‌رسانی / تعمیر'}
                        </span>
                      </label>

                      <label className="text-xs sm:col-span-2">
                        <span className="mb-1 block text-[#cbb894]">
                          {isEn ? 'Maintenance Notice Message' : 'متن پیام وضعیت تعمیر'}
                        </span>
                        <input
                          type="text"
                          maxLength={240}
                          value={configDraft.maintenanceMessage}
                          onChange={(e) =>
                            setConfigDraft({ ...configDraft, maintenanceMessage: e.target.value })
                          }
                          className="w-full rounded-lg border border-white/15 bg-[#120b22] px-3 py-1.5 text-white"
                        />
                      </label>
                    </div>

                    <div className="mt-4 flex justify-end">
                      <button
                        type="submit"
                        disabled={busy}
                        className="flex items-center gap-1.5 rounded-xl bg-[#d9a441] px-5 py-2 text-xs font-extrabold text-[#170e28]"
                      >
                        <Save className="h-4 w-4" />
                        <span>{isEn ? 'Save Live Settings' : 'ذخیره تنظیمات زنده'}</span>
                      </button>
                    </div>
                  </form>

                  {/* Announcements Section */}
                  <div className="rounded-2xl border border-[#d9a441]/30 bg-[#170f2b] p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-[#ffe28a]">
                        {isEn
                          ? `In-Game Announcements & News (${formatNumber(announcements.length, lang)})`
                          : `اطلاعیه‌ها و اخبار درون بازی (${formatNumber(announcements.length, lang)})`}
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          setAnnForm({
                            ...EMPTY_ANNOUNCEMENT_FORM,
                            id: `news_${Date.now().toString(36)}`,
                          })
                        }
                        className="flex items-center gap-1.5 rounded-xl bg-[#d9a441] px-3.5 py-1.5 text-xs font-extrabold text-[#170e28]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{isEn ? 'New Notice' : 'اطلاعیه جدید'}</span>
                      </button>
                    </div>

                    {annForm && (
                      <form
                        onSubmit={(e) => void handleSaveAnnouncement(e)}
                        className="mt-3 rounded-xl border border-[#ffe28a]/40 bg-[#120b22] p-3.5"
                      >
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                          <input
                            type="text"
                            required
                            maxLength={64}
                            placeholder={isEn ? 'Slug ID (English)' : 'شناسه انگلیسی (ID)'}
                            value={annForm.id}
                            onChange={(e) => setAnnForm({ ...annForm, id: e.target.value })}
                            className="rounded-lg border border-white/15 bg-[#19102e] px-3 py-1.5 text-xs text-white"
                          />
                          <input
                            type="text"
                            required
                            maxLength={80}
                            placeholder={isEn ? 'Announcement Title' : 'عنوان اطلاعیه'}
                            value={annForm.title}
                            onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                            className="rounded-lg border border-white/15 bg-[#19102e] px-3 py-1.5 text-xs text-white"
                          />
                          <select
                            value={annForm.kind}
                            onChange={(e) =>
                              setAnnForm({
                                ...annForm,
                                kind: e.target.value as AnnouncementKind,
                              })
                            }
                            className="rounded-lg border border-white/15 bg-[#19102e] px-3 py-1.5 text-xs text-white"
                          >
                            <option value="info">{isEn ? 'Info (Blue)' : 'اطلاع‌رسانی (آبی)'}</option>
                            <option value="event">{isEn ? 'Event / Festival (Gold)' : 'رویداد / جشنواره (طلایی)'}</option>
                            <option value="warning">{isEn ? 'Important Warning (Red)' : 'هشدار مهم (قرمز)'}</option>
                          </select>
                          <input
                            type="text"
                            required
                            maxLength={320}
                            placeholder={isEn ? 'Full announcement message...' : 'متن کامل اطلاعیه...'}
                            value={annForm.message}
                            onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })}
                            className="rounded-lg border border-white/15 bg-[#19102e] px-3 py-1.5 text-xs text-white sm:col-span-2"
                          />
                          <input
                            type="url"
                            dir="ltr"
                            maxLength={512}
                            placeholder={isEn ? 'Optional link (https://...)' : 'لینک اختیاری (https://...)'}
                            value={annForm.linkUrl}
                            onChange={(e) => setAnnForm({ ...annForm, linkUrl: e.target.value })}
                            className="rounded-lg border border-white/15 bg-[#19102e] px-3 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <label className="flex items-center gap-2 text-xs text-[#ffe28a]">
                            <input
                              type="checkbox"
                              checked={annForm.active}
                              onChange={(e) => setAnnForm({ ...annForm, active: e.target.checked })}
                              className="h-4 w-4 accent-[#d9a441]"
                            />
                            <span>
                              {isEn ? 'Active & visible to players' : 'فعال و قابل مشاهده برای بازیکنان'}
                            </span>
                          </label>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setAnnForm(null)}
                              className="rounded-lg border border-white/15 px-3 py-1 text-xs text-[#cbb894]"
                            >
                              {isEn ? 'Cancel' : 'انصراف'}
                            </button>
                            <button
                              type="submit"
                              disabled={busy}
                              className="rounded-lg bg-[#d9a441] px-4 py-1 text-xs font-extrabold text-[#170e28]"
                            >
                              {isEn ? 'Save' : 'ذخیره'}
                            </button>
                          </div>
                        </div>
                      </form>
                    )}

                    <div className="mt-3 space-y-2">
                      {announcements.map((ann) => (
                        <div
                          key={ann.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#120b22] px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-[#ffe28a]">{ann.title}</span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  ann.active
                                    ? 'bg-[#143025] text-[#7fe8a8]'
                                    : 'bg-white/10 text-[#9c8b6d]'
                                }`}
                              >
                                {ann.active ? (isEn ? 'Active' : 'فعال') : isEn ? 'Hidden' : 'مخفی'}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#cbb894]">{ann.message}</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setAnnForm({
                                  id: ann.id,
                                  title: ann.title,
                                  message: ann.message,
                                  kind: ann.kind,
                                  linkUrl: ann.linkUrl,
                                  active: ann.active,
                                  priority: ann.priority,
                                })
                              }
                              className="rounded-lg border border-[#7fe8ff]/35 bg-[#152840] px-2.5 py-1 text-[11px] font-bold text-[#9ceeff]"
                            >
                              {isEn ? 'Edit' : 'ویرایش'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteAnnouncement(ann)}
                              className="rounded-lg border border-[#ff7b89]/40 bg-[#2f1422] px-2.5 py-1 text-[11px] font-bold text-[#ff9ca8]"
                            >
                              {isEn ? 'Delete' : 'حذف'}
                            </button>
                          </div>
                        </div>
                      ))}
                      {announcements.length === 0 && (
                        <p className="py-4 text-center text-xs text-[#9c8b6d]">
                          {isEn ? 'No announcements posted yet.' : 'هنوز اطلاعیه‌ای ثبت نشده است.'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: DATABASE CONTROL */}
              {tab === 'database' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          {
                            id: 'arena_scores',
                            label: isEn
                              ? `Arena (${formatNumber(arenaScores.length, lang)})`
                              : `عرصه بقا (${formatNumber(arenaScores.length, lang)})`,
                          },
                          {
                            id: 'time_attack_scores',
                            label: isEn
                              ? `Speedrun (${formatNumber(timeAttackScores.length, lang)})`
                              : `سرعت‌دو (${formatNumber(timeAttackScores.length, lang)})`,
                          },
                          {
                            id: 'users',
                            label: isEn
                              ? `Users (${formatNumber(users.length, lang)})`
                              : `کاربران (${formatNumber(users.length, lang)})`,
                          },
                          {
                            id: 'ads',
                            label: isEn
                              ? `Ads (${formatNumber(ads.length, lang)})`
                              : `آگهی‌ها (${formatNumber(ads.length, lang)})`,
                          },
                          {
                            id: 'announcements',
                            label: isEn
                              ? `Notices (${formatNumber(announcements.length, lang)})`
                              : `اطلاعیه‌ها (${formatNumber(announcements.length, lang)})`,
                          },
                          {
                            id: 'audit_logs',
                            label: isEn
                              ? `Audit Logs (${formatNumber(auditLogs.length, lang)})`
                              : `گزارش‌ها (${formatNumber(auditLogs.length, lang)})`,
                          },
                        ] as Array<{ id: DbCollectionKey; label: string }>
                      ).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setDbCollection(c.id)}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                            dbCollection === c.id
                              ? 'border-[#ffe28a] bg-[#d9a441] text-[#170e28]'
                              : 'border-white/10 bg-white/5 text-[#cbb894]'
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>

                    <div className="relative min-w-[200px]">
                      <Search className="pointer-events-none absolute top-1/2 start-3 h-3.5 w-3.5 -translate-y-1/2 text-[#cbb894]" />
                      <input
                        type="text"
                        value={dbSearch}
                        onChange={(e) => setDbSearch(e.target.value)}
                        placeholder={isEn ? 'Filter documents...' : 'فیلتر اسناد...'}
                        className="w-full rounded-lg border border-[#d9a441]/30 bg-[#19102e] py-1.5 ps-8 pe-3 text-xs text-white"
                      />
                    </div>
                  </div>

                  {editingArena && (
                    <form
                      onSubmit={(e) => void handleSaveArenaEdit(e)}
                      className="rounded-xl border border-[#ffe28a]/40 bg-[#1d1236] p-3.5"
                    >
                      <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#ffe28a]">
                        <span>{isEn ? 'Edit Arena Score' : 'ویرایش رکورد عرصه بقا'}</span>
                        <button type="button" onClick={() => setEditingArena(null)}>
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <input
                          type="text"
                          value={editingArena.displayName}
                          onChange={(e) =>
                            setEditingArena({ ...editingArena, displayName: e.target.value })
                          }
                          className="rounded-lg border border-white/15 bg-[#120b22] px-2.5 py-1.5 text-xs text-white"
                        />
                        <input
                          type="number"
                          value={editingArena.score}
                          onChange={(e) =>
                            setEditingArena({ ...editingArena, score: Number(e.target.value) })
                          }
                          className="rounded-lg border border-white/15 bg-[#120b22] px-2.5 py-1.5 text-xs text-white"
                        />
                        <input
                          type="number"
                          value={editingArena.wave}
                          onChange={(e) =>
                            setEditingArena({ ...editingArena, wave: Number(e.target.value) })
                          }
                          className="rounded-lg border border-white/15 bg-[#120b22] px-2.5 py-1.5 text-xs text-white"
                        />
                        <button
                          type="submit"
                          disabled={busy}
                          className="rounded-lg bg-[#d9a441] px-3 py-1.5 text-xs font-extrabold text-[#170e28]"
                        >
                          {isEn ? 'Save Record' : 'ذخیره رکورد'}
                        </button>
                      </div>
                    </form>
                  )}

                  {editingTimeAttack && (
                    <form
                      onSubmit={(e) => void handleSaveTimeAttackEdit(e)}
                      className="rounded-xl border border-[#7fe8ff]/40 bg-[#1d1236] p-3.5"
                    >
                      <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#7fe8ff]">
                        <span>{isEn ? 'Edit Speedrun Score' : 'ویرایش رکورد سرعت‌دو'}</span>
                        <button type="button" onClick={() => setEditingTimeAttack(null)}>
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <input
                          type="text"
                          value={editingTimeAttack.displayName}
                          onChange={(e) =>
                            setEditingTimeAttack({
                              ...editingTimeAttack,
                              displayName: e.target.value,
                            })
                          }
                          className="rounded-lg border border-white/15 bg-[#120b22] px-2.5 py-1.5 text-xs text-white"
                        />
                        <input
                          type="number"
                          min={1000}
                          max={3600000}
                          value={editingTimeAttack.timeMs}
                          onChange={(e) =>
                            setEditingTimeAttack({
                              ...editingTimeAttack,
                              timeMs: Number(e.target.value),
                            })
                          }
                          className="rounded-lg border border-white/15 bg-[#120b22] px-2.5 py-1.5 text-xs text-white"
                        />
                        <input
                          type="number"
                          min={0}
                          max={999}
                          value={editingTimeAttack.deaths}
                          onChange={(e) =>
                            setEditingTimeAttack({
                              ...editingTimeAttack,
                              deaths: Number(e.target.value),
                            })
                          }
                          className="rounded-lg border border-white/15 bg-[#120b22] px-2.5 py-1.5 text-xs text-white"
                        />
                        <button
                          type="submit"
                          disabled={busy}
                          className="rounded-lg bg-[#7fe8ff] px-3 py-1.5 text-xs font-extrabold text-[#0b1524]"
                        >
                          {isEn ? 'Save Record' : 'ذخیره رکورد'}
                        </button>
                      </div>
                    </form>
                  )}

                  {renderDatabaseRows()}

                  {inspectedDoc !== null && (
                    <div className="rounded-2xl border border-[#7fe8ff]/40 bg-[#0d0818] p-4">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#7fe8ff]">
                          {isEn ? 'Raw Document Inspector (JSON)' : 'بازرسی خام سند (JSON)'}
                        </span>
                        <button type="button" onClick={() => setInspectedDoc(null)}>
                          <X className="h-4 w-4 text-[#cbb894]" />
                        </button>
                      </div>
                      <pre
                        dir="ltr"
                        className="max-h-60 overflow-auto rounded-lg bg-black/50 p-3 font-mono text-[11px] text-[#bfefff]"
                      >
                        {JSON.stringify(inspectedDoc, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 6: SERVER & AUDIT LOGS */}
              {tab === 'server' && (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-[#d9a441]/30 bg-[#170f2b] p-4">
                    <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#ffe28a]">
                      <Server className="h-4 w-4" />
                      <span>{isEn ? 'Backend Server & Cache Control' : 'کنترل سرور بک‌اند و حافظه کش'}</span>
                    </h3>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                      <div className="rounded-xl border border-white/10 bg-[#120b22] p-3">
                        <div className="text-[#cbb894]">{isEn ? 'Server Uptime' : 'آپتایم سرور'}</div>
                        <div className="mt-1 font-bold text-white">
                          {serverOverview
                            ? isEn
                              ? `${formatNumber(serverOverview.uptimeSec, lang)} sec`
                              : `${formatNumber(serverOverview.uptimeSec, lang)} ثانیه`
                            : '—'}
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#120b22] p-3">
                        <div className="text-[#cbb894]">{isEn ? 'TTS Memory Cache' : 'کش حافظه TTS'}</div>
                        <div className="mt-1 font-bold text-[#7fe8ff]">
                          {formatNumber(serverOverview ? serverOverview.ttsMemoryCacheCount : 0, lang)}{' '}
                          {isEn ? 'items' : 'مورد'}
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#120b22] p-3">
                        <div className="text-[#cbb894]">{isEn ? 'TTS Disk Cache' : 'کش دیسک TTS'}</div>
                        <div className="mt-1 font-bold text-[#9ff5be]">
                          {formatNumber(serverOverview ? serverOverview.ttsDiskCacheCount : 0, lang)}{' '}
                          {isEn ? 'files' : 'فایل'}
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#120b22] p-3">
                        <div className="text-[#cbb894]">{isEn ? 'Generated Music' : 'موسیقی تولیدشده'}</div>
                        <div className="mt-1 font-bold text-[#ffe28a]">
                          {serverOverview
                            ? serverOverview.musicCachedEpic || serverOverview.musicCachedBoss
                              ? isEn
                                ? 'Cached'
                                : 'موجود'
                              : isEn
                                ? 'Default Bundle'
                                : 'باندل پیش‌فرض'
                            : '—'}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleClearServerCache('tts')}
                        className="rounded-xl border border-[#ffad52]/40 bg-[#2d1c14] px-3.5 py-2 text-xs font-bold text-[#ffd2a1] hover:bg-[#3e261b]"
                      >
                        {isEn ? 'Clear Voice Narration (TTS) Cache' : 'پاکسازی کش دوبله صوتی (TTS)'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleClearServerCache('all')}
                        className="rounded-xl border border-[#ff7b89]/40 bg-[#2f1422] px-3.5 py-2 text-xs font-bold text-[#ff9ca8] hover:bg-[#471c32]"
                      >
                        {isEn ? 'Clear All Server Cache' : 'پاکسازی کامل کش سرور'}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#d9a441]/30 bg-[#170f2b] p-4">
                    <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#ffe28a]">
                      <Trophy className="h-4 w-4" />
                      <span>{isEn ? 'Admin Action History (Audit Logs)' : 'تاریخچه اقدامات مدیریتی (Audit Logs)'}</span>
                    </h3>
                    <div className="mt-3 space-y-2">
                      {auditLogs.map((log) => (
                        <div
                          key={log.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#120b22] px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-bold text-[#7fe8a8]">{log.summary}</span>
                            <div className="mt-0.5 text-[11px] text-[#cbb894]">
                              {isEn ? 'By ' : 'توسط '}
                              {log.actorDisplayName} · {isEn ? 'Collection: ' : 'مجموعه: '}
                              <span dir="ltr" className="font-mono">
                                {log.targetCollection}/{log.targetId}
                              </span>
                            </div>
                          </div>
                          <span className="text-[11px] text-[#9c8b6d]">
                            {formatLocalizedDate(log.createdAtMs, lang)}
                          </span>
                        </div>
                      ))}
                      {auditLogs.length === 0 && (
                        <p className="py-4 text-center text-xs text-[#9c8b6d]">
                          {isEn ? 'No audit logs recorded yet.' : 'هنوز گزارشی ثبت نشده است.'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
