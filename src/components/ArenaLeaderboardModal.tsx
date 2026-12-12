import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Award,
  Crown,
  Flame,
  LogIn,
  LogOut,
  RotateCcw,
  Shield,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { LEVELS } from '../game/levels';
import { ensureAllPanoramasLoaded } from '../game/panoramas';
import type { ArenaHudState } from '../game/types';
import { formatNumber, getLocalizedLevelName, useLanguage } from '../i18n';
import {
  ARENA_SCHEMA_LIMITS,
  getUserBestArenaScore,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
  subscribeTopArenaScores,
  submitArenaScore,
  type ArenaLeaderboardEntry,
} from '../services/arenaLeaderboard';

interface ArenaLeaderboardModalProps {
  open: boolean;
  isPostRun: boolean;
  arenaState: ArenaHudState;
  heroLevel: number;
  selectedStartBiome: number;
  onSelectStartBiome: (idx: number) => void;
  onStartArena: (startBiome: number) => void;
  onReturnToMenu: () => void;
  onClose: () => void;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const ArenaLeaderboardModal: React.FC<ArenaLeaderboardModalProps> = ({
  open,
  isPostRun,
  arenaState,
  heroLevel,
  selectedStartBiome,
  onSelectStartBiome,
  onStartArena,
  onReturnToMenu,
  onClose,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [entries, setEntries] = useState<ArenaLeaderboardEntry[]>([]);
  const [userBest, setUserBest] = useState<ArenaLeaderboardEntry | null>(null);
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [boardError, setBoardError] = useState('');

  const [nickname, setNickname] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    kind: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    const unsub = subscribeAuth((u) => {
      setUser(u);
      setAuthReady(true);
      if (u?.displayName) {
        setNickname((prev) =>
          prev.trim() ? prev : u.displayName!.slice(0, ARENA_SCHEMA_LIMITS.displayNameMax)
        );
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!open) {
      setSubmitStatus(null);
      return;
    }
    ensureAllPanoramasLoaded();
    if (!authReady) return;

    setLoadingBoard(true);
    setBoardError('');
    const unsub = subscribeTopArenaScores(
      50,
      (list) => {
        setEntries(list);
        setLoadingBoard(false);
      },
      (err) => {
        setLoadingBoard(false);
        if (err.message.includes('Quota exceeded')) {
          setBoardError(
            isEn
              ? 'Daily leaderboard quota is temporarily full. Please try again tomorrow.'
              : 'سهمیه روزانه جدول رتبه‌بندی موقتاً پر شده است. فردا دوباره تلاش کنید.'
          );
        } else {
          setBoardError(
            isEn
              ? 'Failed to load the global leaderboard. Please try again.'
              : 'دریافت جدول جهانی با خطا مواجه شد. لطفاً دوباره امتحان کنید.'
          );
        }
      }
    );

    return () => unsub();
  }, [open, authReady, isEn]);

  useEffect(() => {
    if (!open || !user) {
      setUserBest(null);
      return;
    }
    let active = true;
    getUserBestArenaScore(user.uid)
      .then((entry) => {
        if (active) setUserBest(entry);
      })
      .catch(() => {
        // Handled via error logging inside service
      });
    return () => {
      active = false;
    };
  }, [open, user, entries.length]);

  const userRank = useMemo(() => {
    if (!user) return -1;
    const idx = entries.findIndex((e) => e.uid === user.uid);
    return idx >= 0 ? idx + 1 : -1;
  }, [entries, user]);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setSubmitStatus(null);
    try {
      const signed = await signInWithGoogle();
      if (signed.displayName) {
        setNickname((prev) =>
          prev.trim() ? prev : signed.displayName!.slice(0, ARENA_SCHEMA_LIMITS.displayNameMax)
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setSubmitStatus({
          kind: 'error',
          text: isEn
            ? 'Google sign-in did not complete. Please try again.'
            : 'ورود با حساب گوگل انجام نشد. لطفاً دوباره تلاش کنید.',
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
      setUserBest(null);
      setSubmitStatus(null);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await handleGoogleSignIn();
      return;
    }

    setSubmitBusy(true);
    setSubmitStatus(null);
    try {
      const res = await submitArenaScore({
        displayName:
          nickname.trim() || user.displayName || (isEn ? 'Guardian of Light' : 'نگهبان نور'),
        score: arenaState.score,
        wave: arenaState.wave,
        kills: arenaState.kills,
        maxCombo: arenaState.maxCombo,
        biomeIndex: arenaState.biomeIndex,
        biomeName: arenaState.biomeName,
        heroLevel,
        weaponName: arenaState.weaponName,
      });
      setUserBest(res.entry);

      if (res.status === 'created') {
        setSubmitStatus({
          kind: 'success',
          text: isEn
            ? 'Your record has been immortalized on the global leaderboard!'
            : 'رکورد شما برای نخستین بار در جدول جهانی جاودانه شد!',
        });
      } else if (res.status === 'updated') {
        setSubmitStatus({
          kind: 'success',
          text: isEn
            ? 'Congratulations! Your personal best on the global leaderboard has been updated.'
            : 'تبریک! رکورد شخصی شما در رتبه‌بندی جهانی ارتقا یافت.',
        });
      } else {
        setSubmitStatus({
          kind: 'info',
          text: isEn
            ? `Your personal best remains ${formatNumber(res.entry.score, lang)} pts (Wave ${formatNumber(res.entry.wave, lang)}).`
            : `بهترین رکورد ثبت‌شده‌ی شما همچنان ${formatNumber(res.entry.score, lang)} امتیاز (موج ${formatNumber(res.entry.wave, lang)}) است.`,
        });
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : isEn
            ? 'Score submission failed.'
            : 'ثبت رکورد ناموفق بود.';
      setSubmitStatus({
        kind: 'error',
        text: msg.includes('Quota exceeded')
          ? isEn
            ? 'Database daily quota is temporarily full.'
            : 'سهمیه روزانه پایگاه داده موقتاً تکمیل شده است.'
          : msg.includes('Missing or insufficient permissions')
            ? isEn
              ? 'Permission denied. Make sure you are signed in with a verified email.'
              : 'مجوز ثبت رکورد تایید نشد. مطمئن شوید با ایمیل تاییدشده وارد شده‌اید.'
            : msg,
      });
    } finally {
      setSubmitBusy(false);
    }
  };

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06030d]/85 p-3 backdrop-blur-md sm:p-5"
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#d9a441]/40 bg-[#120b22] text-[#f5ebd6] shadow-[0_24px_90px_rgba(0,0,0,0.85)]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#d9a441]/25 bg-[#19102e] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#f6c453]/40 bg-[#2a1a47] text-[#f6c453]">
              {isPostRun ? <Swords className="h-5 w-5" /> : <Trophy className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#f6d98a] sm:text-lg">
                {isPostRun
                  ? isEn
                    ? 'Arena Battle Complete'
                    : 'پایان نبرد در عرصه مبارزه'
                  : isEn
                    ? 'Survival Arena & Global Leaderboard'
                    : 'عرصه مبارزه و رتبه‌بندی جهانی'}
              </h2>
              <p className="text-xs text-[#cbb894]">
                {isPostRun
                  ? isEn
                    ? 'You braved endless waves of shadow — record your glory in the global hall.'
                    : 'موج‌های بی‌پایان سایه‌ها را به چالش کشیدی — افتخارت را در تالار جهانی ثبت کن'
                  : isEn
                    ? 'Survive endless waves of enemies across shifting biomes every 3 waves in the Seven Trials.'
                    : 'مقاومت در برابر موج‌های بی‌پایان دشمنان با تغییر اقلیم هر ۳ موج در هفت خوان ایران'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {authReady &&
              (user ? (
                <div className="flex items-center gap-2 rounded-lg border border-[#d9a441]/30 bg-[#130c24] px-2.5 py-1 text-xs">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      className="h-5 w-5 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Shield className="h-4 w-4 text-[#f6c453]" />
                  )}
                  <span className="max-w-[120px] truncate font-semibold text-[#f5ebd6]">
                    {user.displayName || (isEn ? 'Guardian of Light' : 'نگهبان نور')}
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={authBusy}
                    title={isEn ? 'Sign Out' : 'خروج از حساب'}
                    className="rounded p-1 text-[#cbb894] transition-colors hover:bg-[#2a1c4a] hover:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={authBusy}
                  className="flex items-center gap-1.5 rounded-lg border border-[#7fe8ff]/40 bg-[#162442] px-3 py-1.5 text-xs font-bold text-[#bdf2ff] transition-colors hover:bg-[#1e335c] disabled:opacity-50"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>
                    {authBusy
                      ? isEn
                        ? 'Signing in...'
                        : 'در حال ورود...'
                      : isEn
                        ? 'Sign in with Google'
                        : 'ورود با گوگل'}
                  </span>
                </button>
              ))}

            {!isPostRun && (
              <button
                type="button"
                onClick={onClose}
                aria-label={isEn ? 'Close' : 'بستن'}
                className="rounded-lg border border-[#d9a441]/25 p-1.5 text-[#cbb894] transition-colors hover:bg-[#2a1c4a] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {isPostRun ? (
            <div className="rounded-xl border border-[#f6c453]/35 bg-gradient-to-b from-[#1e1336] to-[#140d26] p-4 shadow-inner">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                <div className="rounded-lg border border-[#d9a441]/25 bg-[#10091e]/80 p-3 text-center">
                  <div className="text-[11px] text-[#cbb894]">
                    {isEn ? 'Final Score' : 'امتیاز نهایی'}
                  </div>
                  <div className="mt-1 text-xl font-black tabular-nums text-[#f6c453]">
                    {formatNumber(arenaState.score, lang)}
                  </div>
                </div>
                <div className="rounded-lg border border-[#d9a441]/25 bg-[#10091e]/80 p-3 text-center">
                  <div className="text-[11px] text-[#cbb894]">
                    {isEn ? 'Waves Cleared' : 'موج فتح‌شده'}
                  </div>
                  <div className="mt-1 text-xl font-black tabular-nums text-[#7fe8ff]">
                    {formatNumber(arenaState.wave, lang)}
                  </div>
                </div>
                <div className="rounded-lg border border-[#d9a441]/25 bg-[#10091e]/80 p-3 text-center">
                  <div className="text-[11px] text-[#cbb894]">
                    {isEn ? 'Shadows Defeated' : 'سایه‌های مغلوب'}
                  </div>
                  <div className="mt-1 text-xl font-black tabular-nums text-[#7fe8a8]">
                    {formatNumber(arenaState.kills, lang)}
                  </div>
                </div>
                <div className="rounded-lg border border-[#d9a441]/25 bg-[#10091e]/80 p-3 text-center">
                  <div className="text-[11px] text-[#cbb894]">
                    {isEn ? 'Best Combo' : 'بیشترین زنجیره'}
                  </div>
                  <div className="mt-1 text-xl font-black tabular-nums text-[#ffae64]">
                    {formatNumber(arenaState.maxCombo, lang)}×
                  </div>
                </div>
                <div className="col-span-2 rounded-lg border border-[#d9a441]/25 bg-[#10091e]/80 p-3 text-center sm:col-span-1">
                  <div className="text-[11px] text-[#cbb894]">
                    {isEn ? 'Biome & Time' : 'اقلیم و زمان'}
                  </div>
                  <div className="mt-1 truncate text-xs font-bold text-[#f5ebd6]">
                    {getLocalizedLevelName(arenaState.biomeIndex, arenaState.biomeName, lang)}
                  </div>
                  <div dir="ltr" className="text-[11px] tabular-nums text-[#cbb894]">
                    {formatDuration(arenaState.elapsedSec)}
                  </div>
                </div>
              </div>

              {/* Submission Bar */}
              <form
                onSubmit={handleSubmitScore}
                className="mt-4 flex flex-col gap-3 rounded-lg border border-[#d9a441]/25 bg-[#0e081a]/75 p-3 sm:flex-row sm:items-center"
              >
                {user ? (
                  <>
                    <div className="flex-1">
                      <label className="mb-1 block text-[11px] font-semibold text-[#cbb894]">
                        {isEn
                          ? 'Champion Name on Global Leaderboard (max 40 chars)'
                          : 'نام پهلوان در رتبه‌بندی جهانی (حداکثر ۴۰ حرف)'}
                      </label>
                      <input
                        type="text"
                        value={nickname}
                        maxLength={ARENA_SCHEMA_LIMITS.displayNameMax}
                        onChange={(e) => setNickname(e.target.value)}
                        placeholder={isEn ? 'Enter your name...' : 'نام خود را بنویسید...'}
                        className="w-full rounded-lg border border-[#d9a441]/35 bg-[#1a1030] px-3 py-2 text-sm text-[#fff3c4] outline-none focus:border-[#f6c453]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitBusy}
                      className="mt-1 flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#d9a441] px-5 py-2.5 text-sm font-extrabold text-[#170e28] shadow-lg transition-colors hover:bg-[#eab956] disabled:opacity-50 sm:mt-5"
                    >
                      <Award className="h-4 w-4" />
                      <span>
                        {submitBusy
                          ? isEn
                            ? 'Submitting...'
                            : 'در حال ثبت...'
                          : isEn
                            ? 'Submit Global Score'
                            : 'ثبت در رتبه جهانی'}
                      </span>
                    </button>
                  </>
                ) : (
                  <div className="flex w-full flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                    <p className="text-xs leading-relaxed text-[#e7d7b4]">
                      {isEn
                        ? 'Sign in with Google to post this score to the global leaderboard and save your personal best.'
                        : 'برای ثبت این امتیاز در جدول رتبه‌بندی جهانی و ذخیره رکورد شخصی، با حساب گوگل وارد شوید.'}
                    </p>
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={authBusy}
                      className="flex shrink-0 items-center gap-2 rounded-lg bg-[#d9a441] px-4 py-2 text-xs font-extrabold text-[#170e28] transition-colors hover:bg-[#eab956] disabled:opacity-50 sm:text-sm"
                    >
                      <LogIn className="h-4 w-4" />
                      <span>
                        {authBusy
                          ? isEn
                            ? 'Signing in...'
                            : 'در حال ورود...'
                          : isEn
                            ? 'Sign in with Google & Submit'
                            : 'ورود با گوگل و ثبت امتیاز'}
                      </span>
                    </button>
                  </div>
                )}
              </form>

              {submitStatus && (
                <div
                  className={`mt-2.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                    submitStatus.kind === 'success'
                      ? 'border-[#4be0c8]/40 bg-[#0f2c2b]/80 text-[#9ff7e8]'
                      : submitStatus.kind === 'error'
                        ? 'border-[#ff6b6b]/40 bg-[#36121b]/80 text-[#ffb4b4]'
                        : 'border-[#f6c453]/40 bg-[#2a1f12]/80 text-[#ffe29c]'
                  }`}
                >
                  {submitStatus.text}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onReturnToMenu}
                  className="rounded-lg border border-[#d9a441]/35 bg-[#1b1132] px-4 py-2 text-xs font-bold text-[#e7d7b4] transition-colors hover:bg-[#2a1b4a] sm:text-sm"
                >
                  {isEn ? 'Return to Main Menu' : 'بازگشت به منوی اصلی'}
                </button>
                <button
                  type="button"
                  onClick={() => onStartArena(selectedStartBiome)}
                  className="flex items-center gap-1.5 rounded-lg bg-[#d9a441] px-5 py-2 text-xs font-extrabold text-[#170e28] shadow-lg transition-colors hover:bg-[#eab956] sm:text-sm"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isEn ? 'Fight Again in Arena' : 'نبرد دوباره در عرصه'}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Start Arena Launcher Panel */
            <div className="rounded-xl border border-[#d9a441]/35 bg-gradient-to-b from-[#1e1336] to-[#140d26] p-4">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#f6d98a] sm:text-base">
                    <Flame className="h-4 w-4 text-[#ff9a3e]" />
                    <span>
                      {isEn ? 'Choose Starting Arena Realm' : 'انتخاب سرزمین آغازین عرصه مبارزه'}
                    </span>
                  </h3>
                  <p className="mt-1 text-xs text-[#cbb894]">
                    {isEn
                      ? 'All combat skills (Dash, Double Jump, Wall Jump, Bow & Mace) are active. You advance realms every 3 waves, facing mythic bosses every 5 waves.'
                      : 'تمام مهارت‌های نبرد (دَش، پرش دوگانه، پرش دیواری، کمان و گرز) فعال است و هر ۳ موج به خوان بعدی منتقل می‌شوید؛ هر ۵ موج نیز نبرد با یکی از دیوها و سرداران اسطوره‌ای آغاز می‌شود.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onStartArena(selectedStartBiome)}
                  className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#d9a441] px-6 py-2.5 text-sm font-black text-[#170e28] shadow-lg transition-colors hover:bg-[#eab956]"
                >
                  <Swords className="h-4 w-4" />
                  <span>{isEn ? 'Enter the Arena' : 'ورود به عرصه مبارزه'}</span>
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {LEVELS.map((lv, idx) => {
                  const selected = selectedStartBiome === idx;
                  const levelTitle = getLocalizedLevelName(idx, lv.name, lang);
                  return (
                    <button
                      key={lv.name}
                      type="button"
                      onClick={() => onSelectStartBiome(idx)}
                      className={`rounded-lg border px-2.5 py-2 text-start transition-all ${
                        selected
                          ? 'border-[#f6c453] bg-[#2f1d4f] text-[#fff3c4] shadow-[0_0_16px_rgba(246,196,83,0.22)]'
                          : 'border-[#d9a441]/20 bg-[#120b22]/85 text-[#cbb894] hover:border-[#d9a441]/45 hover:text-[#f5ebd6]'
                      }`}
                    >
                      <div className="text-[10px] text-[#f6c453]/80">
                        {isEn ? `Trial ${idx + 1}` : `خوان ${formatNumber(idx + 1, lang)}`}
                      </div>
                      <div className="truncate text-xs font-bold">{levelTitle}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* User Personal Best Summary */}
          {user && userBest && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#7fe8ff]/30 bg-[#101c34]/80 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#bdf2ff]">
                <Crown className="h-4 w-4 text-[#f6c453]" />
                <span>
                  {isEn
                    ? `Your Best Recorded Score: ${formatNumber(userBest.score, lang)} pts (Wave ${formatNumber(userBest.wave, lang)} · ${getLocalizedLevelName(userBest.biomeIndex, userBest.biomeName, lang)})`
                    : `بهترین رکورد ثبت‌شده‌ی شما: ${formatNumber(userBest.score, lang)} امتیاز (موج ${formatNumber(userBest.wave, lang)} · ${getLocalizedLevelName(userBest.biomeIndex, userBest.biomeName, lang)})`}
                </span>
              </div>
              {userRank > 0 && (
                <span className="font-extrabold text-[#f6c453]">
                  {isEn
                    ? `Your Global Rank: #${formatNumber(userRank, lang)}`
                    : `رتبه جهانی شما: #${formatNumber(userRank, lang)}`}
                </span>
              )}
            </div>
          )}

          {/* Global Top 50 Leaderboard */}
          <div className="overflow-hidden rounded-xl border border-[#d9a441]/25 bg-[#0f091d]">
            <div className="flex items-center justify-between border-b border-[#d9a441]/20 bg-[#170f2b] px-4 py-2.5">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#f6d98a]">
                <Trophy className="h-4 w-4 text-[#f6c453]" />
                <span>
                  {isEn
                    ? 'Global Hall of Champions (Top 50)'
                    : 'تالار قهرمانان جهانی (۵۰ رکورد برتر)'}
                </span>
              </div>
              <span className="text-[11px] text-[#cbb894]">
                {isEn ? 'Live Updates' : 'به‌روزرسانی زنده'}
              </span>
            </div>

            {boardError ? (
              <div className="p-5 text-center text-xs text-[#ffb4b4]">{boardError}</div>
            ) : loadingBoard ? (
              <div className="p-6 text-center text-xs text-[#cbb894]">
                {isEn ? 'Loading global rankings...' : 'در حال دریافت رتبه‌بندی جهانی...'}
              </div>
            ) : entries.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#cbb894]">
                {isEn
                  ? 'No scores recorded yet. Be the first champion of this arena!'
                  : 'هنوز رکوردی ثبت نشده است. نخستین پهلوان این عرصه باشید!'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead className="border-b border-[#d9a441]/15 bg-[#140d25] text-[11px] text-[#cbb894]">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">{isEn ? 'Rank' : 'رتبه'}</th>
                      <th className="px-3 py-2.5 font-semibold">{isEn ? 'Champion' : 'پهلوان'}</th>
                      <th className="px-3 py-2.5 font-semibold">{isEn ? 'Score' : 'امتیاز'}</th>
                      <th className="px-3 py-2.5 font-semibold">{isEn ? 'Wave' : 'موج'}</th>
                      <th className="hidden px-3 py-2.5 font-semibold sm:table-cell">
                        {isEn ? 'Shadows' : 'سایه‌ها'}
                      </th>
                      <th className="hidden px-3 py-2.5 font-semibold md:table-cell">
                        {isEn ? 'Combo' : 'زنجیره'}
                      </th>
                      <th className="hidden px-3 py-2.5 font-semibold sm:table-cell">
                        {isEn ? 'Final Realm' : 'اقلیم پایانی'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d9a441]/10">
                    {entries.map((entry, idx) => {
                      const rank = idx + 1;
                      const isSelf = Boolean(user && entry.uid === user.uid);
                      const rankColor =
                        rank === 1
                          ? 'text-[#ffd75e]'
                          : rank === 2
                            ? 'text-[#dbe6f5]'
                            : rank === 3
                              ? 'text-[#e59a5a]'
                              : 'text-[#cbb894]';

                      return (
                        <tr
                          key={entry.uid}
                          className={
                            isSelf
                              ? 'bg-[#251946]/80 text-[#fff3c4]'
                              : 'transition-colors hover:bg-[#19112f]'
                          }
                        >
                          <td className={`px-3 py-2.5 font-black tabular-nums ${rankColor}`}>
                            #{formatNumber(rank, lang)}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              {entry.photoUrl ? (
                                <img
                                  src={entry.photoUrl}
                                  alt=""
                                  className="h-5 w-5 rounded-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#2a1d47] text-[10px] font-bold text-[#f6c453]">
                                  {entry.displayName.slice(0, 1)}
                                </div>
                              )}
                              <span className="max-w-[160px] truncate font-bold">
                                {entry.displayName}
                              </span>
                              {isSelf && (
                                <span className="rounded bg-[#d9a441]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f6d98a]">
                                  {isEn ? 'You' : 'شما'}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 font-extrabold tabular-nums text-[#f6d98a]">
                            {formatNumber(entry.score, lang)}
                          </td>
                          <td className="px-3 py-2.5 font-bold tabular-nums text-[#7fe8ff]">
                            {formatNumber(entry.wave, lang)}
                          </td>
                          <td className="hidden px-3 py-2.5 tabular-nums text-[#7fe8a8] sm:table-cell">
                            {formatNumber(entry.kills, lang)}
                          </td>
                          <td className="hidden px-3 py-2.5 tabular-nums text-[#ffae64] md:table-cell">
                            {formatNumber(entry.maxCombo, lang)}×
                          </td>
                          <td className="hidden px-3 py-2.5 text-[#cbb894] sm:table-cell">
                            {getLocalizedLevelName(entry.biomeIndex, entry.biomeName, lang)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
