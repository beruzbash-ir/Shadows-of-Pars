import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Award,
  CheckCircle2,
  Crown,
  Gauge,
  Lock,
  LogIn,
  LogOut,
  Play,
  RotateCcw,
  Shield,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import { LEVELS } from '../game/levels';
import { ensureAllPanoramasLoaded } from '../game/panoramas';
import type { MetaProgress, TimeAttackHudState } from '../game/types';
import { formatNumber, getLocalizedLevelName, useLanguage } from '../i18n';
import { signInWithGoogle, signOutUser, subscribeAuth } from '../services/arenaLeaderboard';
import {
  TIME_ATTACK_SCHEMA_LIMITS,
  formatTimeAttackMs,
  getUserBestTimeAttackForLevel,
  submitTimeAttackScore,
  subscribeTimeAttackScores,
  type TimeAttackLeaderboardEntry,
} from '../services/timeAttackLeaderboard';

interface TimeAttackModalProps {
  open: boolean;
  isPostRun: boolean;
  timeAttackState: TimeAttackHudState;
  meta: MetaProgress;
  selectedLevel: number;
  onSelectLevel: (levelIndex: number) => void;
  onStartTimeAttack: (levelIndex: number) => void;
  onReturnToMenu: () => void;
  onClose: () => void;
}

export const TimeAttackModal: React.FC<TimeAttackModalProps> = ({
  open,
  isPostRun,
  timeAttackState,
  meta,
  selectedLevel,
  onSelectLevel,
  onStartTimeAttack,
  onReturnToMenu,
  onClose,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [allEntries, setAllEntries] = useState<TimeAttackLeaderboardEntry[]>([]);
  const [userBest, setUserBest] = useState<TimeAttackLeaderboardEntry | null>(null);
  const [loadingBoard, setLoadingBoard] = useState(false);
  const [boardError, setBoardError] = useState('');

  const [nickname, setNickname] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    kind: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const completedSet = useMemo(() => {
    const s = new Set<number>(meta.completedLevels ?? []);
    for (let k = 0; k < Math.min(meta.maxLV, LEVELS.length); k++) s.add(k);
    if (meta.achievedEnding) s.add(LEVELS.length - 1);
    return s;
  }, [meta.completedLevels, meta.maxLV, meta.achievedEnding]);

  const activeBoardLevel = isPostRun ? timeAttackState.levelIndex : selectedLevel;
  const activeLevelInfo = LEVELS[activeBoardLevel] ?? LEVELS[0];
  const activeLevelTitle = getLocalizedLevelName(activeBoardLevel, activeLevelInfo.name, lang);
  const runLevelTitle = getLocalizedLevelName(
    timeAttackState.levelIndex,
    timeAttackState.levelName,
    lang
  );
  const isSelectedCompleted = completedSet.has(activeBoardLevel);

  useEffect(() => {
    const unsub = subscribeAuth((u) => {
      setUser(u);
      setAuthReady(true);
      if (u?.displayName) {
        setNickname((prev) =>
          prev.trim() ? prev : u.displayName!.slice(0, TIME_ATTACK_SCHEMA_LIMITS.displayNameMax)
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
    const unsub = subscribeTimeAttackScores(
      350,
      (list) => {
        setAllEntries(list);
        setLoadingBoard(false);
      },
      (err) => {
        setLoadingBoard(false);
        if (err.message.includes('Quota exceeded')) {
          setBoardError(
            isEn
              ? 'Daily Time Attack leaderboard quota is temporarily full. Please try again tomorrow.'
              : 'سهمیه روزانه جدول سرعت‌دو موقتاً تکمیل شده است. فردا دوباره تلاش کنید.'
          );
        } else {
          setBoardError(
            isEn
              ? 'Failed to load Time Attack leaderboard. Please try again.'
              : 'دریافت جدول امتیازات سرعت‌دو با خطا مواجه شد. لطفاً دوباره امتحان کنید.'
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
    getUserBestTimeAttackForLevel(user.uid, activeBoardLevel)
      .then((entry) => {
        if (active) setUserBest(entry);
      })
      .catch(() => {
        // Error surfaced cleanly via service handler
      });
    return () => {
      active = false;
    };
  }, [open, user, activeBoardLevel, allEntries.length]);

  const levelEntries = useMemo(() => {
    return allEntries
      .filter((e) => e.levelIndex === activeBoardLevel)
      .sort((a, b) => (a.timeMs !== b.timeMs ? a.timeMs - b.timeMs : a.deaths - b.deaths))
      .slice(0, 50);
  }, [allEntries, activeBoardLevel]);

  const userRank = useMemo(() => {
    if (!user) return -1;
    const idx = levelEntries.findIndex((e) => e.uid === user.uid);
    return idx >= 0 ? idx + 1 : -1;
  }, [levelEntries, user]);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setSubmitStatus(null);
    try {
      const signed = await signInWithGoogle();
      if (signed.displayName) {
        setNickname((prev) =>
          prev.trim() ? prev : signed.displayName!.slice(0, TIME_ATTACK_SCHEMA_LIMITS.displayNameMax)
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setSubmitStatus({
          kind: 'error',
          text: isEn
            ? 'Google sign-in failed. Please try again.'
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

  const handleSubmitRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await handleGoogleSignIn();
      return;
    }

    setSubmitBusy(true);
    setSubmitStatus(null);
    try {
      const res = await submitTimeAttackScore({
        displayName:
          nickname.trim() || user.displayName || (isEn ? 'Guardian of Light' : 'نگهبان نور'),
        levelIndex: timeAttackState.levelIndex,
        levelName: timeAttackState.levelName,
        timeMs: timeAttackState.elapsedMs,
        deaths: timeAttackState.deaths,
        kills: timeAttackState.kills,
        heroLevel: meta.heroLevel,
        weaponName: timeAttackState.weaponName,
      });
      setUserBest(res.entry);

      if (res.status === 'created') {
        setSubmitStatus({
          kind: 'success',
          text: isEn
            ? `Your Time Attack record in ${runLevelTitle} (${formatTimeAttackMs(res.entry.timeMs)}) has been submitted!`
            : `رکورد سرعت‌دو شما در ${runLevelTitle} با زمان ${formatTimeAttackMs(res.entry.timeMs)} ثبت شد!`,
        });
      } else if (res.status === 'updated') {
        setSubmitStatus({
          kind: 'success',
          text: isEn
            ? `Congratulations! Your fastest time improved to ${formatTimeAttackMs(res.entry.timeMs)}.`
            : `تبریک! رکورد سرعت شما به ${formatTimeAttackMs(res.entry.timeMs)} ارتقا یافت.`,
        });
      } else {
        setSubmitStatus({
          kind: 'info',
          text: isEn
            ? `Your fastest recorded time on this stage remains ${formatTimeAttackMs(res.entry.timeMs)}.`
            : `سریع‌ترین رکورد ثبت‌شده شما در این مرحله همچنان ${formatTimeAttackMs(res.entry.timeMs)} است.`,
        });
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : isEn
            ? 'Failed to submit time.'
            : 'ثبت زمان ناموفق بود.';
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050814]/88 p-3 backdrop-blur-md sm:p-5"
      onClick={(e) => {
        if (!isPostRun && e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#7fe8ff]/40 bg-[#100d22] text-[#f5ebd6] shadow-[0_24px_90px_rgba(0,0,0,0.88)]">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#7fe8ff]/20 bg-[#15122e] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#7fe8ff]/45 bg-[#152847] text-[#7fe8ff]">
              <Timer className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#9ceeff] sm:text-lg">
                {isPostRun
                  ? isEn
                    ? `Time Attack Complete · ${runLevelTitle}`
                    : `پایان سرعت‌دو · ${runLevelTitle}`
                  : isEn
                    ? 'Time Attack Mode & Speedrun Leaderboard'
                    : 'حالت سرعت‌دو و جدول رکوردهای زمانی'}
              </h2>
              <p className="text-xs text-[#cbb894]">
                {isPostRun
                  ? isEn
                    ? 'You dashed straight to the finish — log your time on the dedicated speedrun board.'
                    : 'مسیر را با شتاب پیمودی؛ رکورد زمانی خودت را در جدول جداگانه سرعت‌دو ثبت کن'
                  : isEn
                    ? 'Race through completed Trials with every movement skill and weapon unlocked in record time.'
                    : 'مراحل تکمیل‌شده را با تمامی مهارت‌های حرکتی و سلاح‌ها در کمترین زمان ممکن فتح کنید'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {authReady &&
              (user ? (
                <div className="flex items-center gap-2 rounded-lg border border-[#7fe8ff]/30 bg-[#101932] px-2.5 py-1 text-xs">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      className="h-5 w-5 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Shield className="h-4 w-4 text-[#7fe8ff]" />
                  )}
                  <span className="max-w-[120px] truncate font-semibold text-[#f5ebd6]">
                    {user.displayName || (isEn ? 'Guardian of Light' : 'نگهبان نور')}
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={authBusy}
                    title={isEn ? 'Sign Out' : 'خروج از حساب'}
                    className="rounded p-1 text-[#cbb894] transition-colors hover:bg-[#232f54] hover:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={authBusy}
                  className="flex items-center gap-1.5 rounded-lg border border-[#7fe8ff]/45 bg-[#162848] px-3 py-1.5 text-xs font-bold text-[#bdf2ff] transition-colors hover:bg-[#203864] disabled:opacity-50"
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
                className="rounded-lg border border-[#7fe8ff]/25 p-1.5 text-[#cbb894] transition-colors hover:bg-[#241c44] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {isPostRun ? (
            <div className="rounded-xl border border-[#7fe8ff]/35 bg-gradient-to-b from-[#161c38] to-[#110e24] p-4 shadow-inner">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-lg border border-[#7fe8ff]/30 bg-[#0b1224]/85 p-3 text-center">
                  <div className="text-[11px] text-[#cbb894]">
                    {isEn ? 'Final Time' : 'زمان نهایی'}
                  </div>
                  <div dir="ltr" className="mt-1 font-mono text-2xl font-black tabular-nums text-[#7fe8ff]">
                    {formatTimeAttackMs(timeAttackState.elapsedMs)}
                  </div>
                  {timeAttackState.isNewRecord && (
                    <div className="mt-0.5 text-[11px] font-extrabold text-[#ffe27a]">
                      {isEn ? '★ New Personal Best!' : '★ رکورد شخصی جدید!'}
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-[#d9a441]/25 bg-[#100b22]/85 p-3 text-center">
                  <div className="text-[11px] text-[#cbb894]">
                    {isEn ? 'Personal Best' : 'بهترین رکورد شخصی'}
                  </div>
                  <div dir="ltr" className="mt-1 font-mono text-lg font-extrabold tabular-nums text-[#f6d98a]">
                    {timeAttackState.bestMs !== null ? formatTimeAttackMs(timeAttackState.bestMs) : '—'}
                  </div>
                </div>

                <div className="rounded-lg border border-[#d9a441]/25 bg-[#100b22]/85 p-3 text-center">
                  <div className="text-[11px] text-[#cbb894]">
                    {isEn ? 'Falls / Errors' : 'سقوط / خطا'}
                  </div>
                  <div className="mt-1 text-xl font-black tabular-nums text-[#ff9f7f]">
                    {formatNumber(timeAttackState.deaths, lang)}
                  </div>
                </div>

                <div className="rounded-lg border border-[#d9a441]/25 bg-[#100b22]/85 p-3 text-center">
                  <div className="text-[11px] text-[#cbb894]">
                    {isEn ? 'Shadows Defeated' : 'سایه‌های مغلوب'}
                  </div>
                  <div className="mt-1 text-xl font-black tabular-nums text-[#7fe8a8]">
                    {formatNumber(timeAttackState.kills, lang)}
                  </div>
                </div>
              </div>

              <form
                onSubmit={handleSubmitRun}
                className="mt-4 flex flex-col gap-3 rounded-lg border border-[#7fe8ff]/25 bg-[#0c1022]/80 p-3 sm:flex-row sm:items-center"
              >
                {user ? (
                  <>
                    <div className="flex-1">
                      <label className="mb-1 block text-[11px] font-semibold text-[#cbb894]">
                        {isEn
                          ? 'Champion Name on Speedrun Board (max 40 chars)'
                          : 'نام پهلوان در جدول سرعت‌دو (حداکثر ۴۰ حرف)'}
                      </label>
                      <input
                        type="text"
                        value={nickname}
                        maxLength={TIME_ATTACK_SCHEMA_LIMITS.displayNameMax}
                        onChange={(e) => setNickname(e.target.value)}
                        placeholder={isEn ? 'Enter your name...' : 'نام خود را بنویسید...'}
                        className="w-full rounded-lg border border-[#7fe8ff]/35 bg-[#161c38] px-3 py-2 text-sm text-[#fff3c4] outline-none focus:border-[#7fe8ff]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitBusy}
                      className="mt-1 flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#7fe8ff] px-5 py-2.5 text-sm font-extrabold text-[#0b1326] shadow-lg transition-colors hover:bg-[#a6f0ff] disabled:opacity-50 sm:mt-5"
                    >
                      <Award className="h-4 w-4" />
                      <span>
                        {submitBusy
                          ? isEn
                            ? 'Submitting...'
                            : 'در حال ثبت...'
                          : isEn
                            ? 'Submit Speedrun Time'
                            : 'ثبت در جدول سرعت‌دو'}
                      </span>
                    </button>
                  </>
                ) : (
                  <div className="flex w-full flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                    <p className="text-xs leading-relaxed text-[#e7d7b4]">
                      {isEn
                        ? 'Sign in with Google first to submit your speedrun record to the global Time Attack board.'
                        : 'برای ثبت این رکورد در جدول جهانی سرعت‌دو، ابتدا با حساب گوگل وارد شوید.'}
                    </p>
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={authBusy}
                      className="flex shrink-0 items-center gap-2 rounded-lg bg-[#7fe8ff] px-4 py-2 text-xs font-extrabold text-[#0b1326] transition-colors hover:bg-[#a6f0ff] disabled:opacity-50 sm:text-sm"
                    >
                      <LogIn className="h-4 w-4" />
                      <span>
                        {authBusy
                          ? isEn
                            ? 'Signing in...'
                            : 'در حال ورود...'
                          : isEn
                            ? 'Sign in with Google & Submit'
                            : 'ورود با گوگل و ثبت زمان'}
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
                  onClick={() => onStartTimeAttack(timeAttackState.levelIndex)}
                  className="flex items-center gap-1.5 rounded-lg bg-[#d9a441] px-5 py-2 text-xs font-extrabold text-[#170e28] shadow-lg transition-colors hover:bg-[#eab956] sm:text-sm"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isEn ? 'Retry for a Faster Time' : 'تلاش مجدد برای رکورد بهتر'}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Stage Selector Launcher */
            <div className="rounded-xl border border-[#7fe8ff]/30 bg-gradient-to-b from-[#161a36] to-[#110e24] p-4">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#9ceeff] sm:text-base">
                    <Gauge className="h-4 w-4 text-[#7fe8ff]" />
                    <span>
                      {isEn ? 'Select a Trial for Time Attack' : 'انتخاب خوان برای رقابت سرعت‌دو'}
                    </span>
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#cbb894]">
                    {isEn
                      ? 'Only Trials you have cleared in Campaign mode are playable here. Mid-stage puzzles and dialogues are disabled for uninterrupted speedrunning.'
                      : 'فقط مراحلی که در بخش داستانی تکمیل کرده‌اید قابل اجرا هستند. معماهای میانی و گفت‌وگوها در این حالت غیرفعال است تا بدون توقف به دروازه پایان بتازید.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!isSelectedCompleted}
                  onClick={() => onStartTimeAttack(activeBoardLevel)}
                  className={`flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-black shadow-lg transition-colors ${
                    isSelectedCompleted
                      ? 'bg-[#7fe8ff] text-[#091224] hover:bg-[#a6f0ff]'
                      : 'cursor-not-allowed border border-white/15 bg-white/10 text-[#9b8eb0]'
                  }`}
                >
                  {isSelectedCompleted ? <Play className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  <span>
                    {isSelectedCompleted
                      ? isEn
                        ? `Start Time Attack (${activeLevelTitle})`
                        : `آغاز سرعت‌دو (${activeLevelTitle})`
                      : isEn
                        ? 'Trial Not Yet Completed'
                        : 'مرحله هنوز تکمیل نشده'}
                  </span>
                </button>
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {LEVELS.map((lv, idx) => {
                  const unlocked = completedSet.has(idx);
                  const selected = activeBoardLevel === idx;
                  const bestLocal = meta.timeAttackBestMs?.[idx];
                  const lvTitle = getLocalizedLevelName(idx, lv.name, lang);
                  return (
                    <button
                      key={lv.name}
                      type="button"
                      onClick={() => onSelectLevel(idx)}
                      className={`rounded-lg border px-2.5 py-2 text-start transition-all ${
                        selected
                          ? 'border-[#7fe8ff] bg-[#18294a] text-[#fff3c4] shadow-[0_0_16px_rgba(127,232,255,0.2)]'
                          : unlocked
                            ? 'border-[#d9a441]/25 bg-[#120e24] text-[#e7d7b4] hover:border-[#7fe8ff]/45'
                            : 'border-white/10 bg-[#0d0a1a] text-[#7c718f] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className={unlocked ? 'text-[#f6c453]' : 'text-[#6e6480]'}>
                          {isEn ? `Trial ${idx + 1}` : `خوان ${formatNumber(idx + 1, lang)}`}
                        </span>
                        {unlocked ? (
                          <CheckCircle2 className="h-3 w-3 text-[#7fe8a8]" />
                        ) : (
                          <Lock className="h-3 w-3 text-[#6e6480]" />
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-xs font-bold">{lvTitle}</div>
                      <div dir="ltr" className="mt-0.5 font-mono text-[10px] tabular-nums text-[#9ceeff]/90">
                        {typeof bestLocal === 'number'
                          ? formatTimeAttackMs(bestLocal)
                          : unlocked
                            ? isEn
                              ? 'No Record'
                              : 'بدون رکورد'
                            : isEn
                              ? 'Locked'
                              : 'قفل'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Personal Global Best Summary */}
          {user && userBest && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#7fe8ff]/30 bg-[#101c34]/80 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#bdf2ff]">
                <Crown className="h-4 w-4 text-[#f6c453]" />
                <span>
                  {isEn
                    ? `Your Global Best in ${activeLevelTitle}: `
                    : `بهترین رکورد جهانی شما در ${activeLevelTitle}: `}
                  <strong dir="ltr" className="font-mono tabular-nums text-[#7fe8ff]">
                    {formatTimeAttackMs(userBest.timeMs)}
                  </strong>
                </span>
              </div>
              {userRank > 0 && (
                <span className="font-extrabold text-[#f6c453]">
                  {isEn
                    ? `Your Stage Rank: #${formatNumber(userRank, lang)}`
                    : `رتبه شما در این مرحله: #${formatNumber(userRank, lang)}`}
                </span>
              )}
            </div>
          )}

          {/* Separate Time Attack Global Leaderboard */}
          <div className="overflow-hidden rounded-xl border border-[#7fe8ff]/25 bg-[#0d0b1e]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#7fe8ff]/20 bg-[#141432] px-4 py-2.5">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#9ceeff]">
                <Trophy className="h-4 w-4 text-[#7fe8ff]" />
                <span>
                  {isEn
                    ? `Time Attack Leaderboard · ${activeLevelTitle}`
                    : `جدول رکوردهای سرعت‌دو · ${activeLevelTitle}`}
                </span>
              </div>
              <span className="text-[11px] text-[#cbb894]">
                {isEn ? 'Sorted by Fastest Time' : 'مرتب‌سازی بر اساس کمترین زمان'}
              </span>
            </div>

            {boardError ? (
              <div className="p-5 text-center text-xs text-[#ffb4b4]">{boardError}</div>
            ) : loadingBoard ? (
              <div className="p-6 text-center text-xs text-[#cbb894]">
                {isEn ? 'Loading speedrun records...' : 'در حال دریافت رکوردهای سرعت‌دو...'}
              </div>
            ) : levelEntries.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#cbb894]">
                {isEn
                  ? `No Time Attack records submitted yet for "${activeLevelTitle}". Be the first speedrunner!`
                  : `هنوز هیچ رکورد سرعت‌دو برای مرحله «${activeLevelTitle}» ثبت نشده است. نخستین دونده‌ی سریع باشید!`}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead className="border-b border-[#7fe8ff]/15 bg-[#12112a] text-[11px] text-[#cbb894]">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">{isEn ? 'Rank' : 'رتبه'}</th>
                      <th className="px-3 py-2.5 font-semibold">{isEn ? 'Champion' : 'پهلوان'}</th>
                      <th className="px-3 py-2.5 font-semibold">
                        {isEn ? 'Recorded Time' : 'زمان ثبت‌شده'}
                      </th>
                      <th className="px-3 py-2.5 font-semibold">{isEn ? 'Errors' : 'خطاها'}</th>
                      <th className="hidden px-3 py-2.5 font-semibold sm:table-cell">
                        {isEn ? 'Shadows' : 'سایه‌ها'}
                      </th>
                      <th className="hidden px-3 py-2.5 font-semibold sm:table-cell">
                        {isEn ? 'Weapon' : 'سلاح'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#7fe8ff]/10">
                    {levelEntries.map((entry, idx) => {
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
                          key={entry.entryId}
                          className={
                            isSelf
                              ? 'bg-[#17284a]/80 text-[#fff3c4]'
                              : 'transition-colors hover:bg-[#171632]'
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
                                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1f2e52] text-[10px] font-bold text-[#7fe8ff]">
                                  {entry.displayName.slice(0, 1)}
                                </div>
                              )}
                              <span className="max-w-[160px] truncate font-bold">
                                {entry.displayName}
                              </span>
                              {isSelf && (
                                <span className="text-[10px] font-bold text-[#7fe8ff]">
                                  {isEn ? '(You)' : '(شما)'}
                                </span>
                              )}
                            </div>
                          </td>
                          <td dir="ltr" className="px-3 py-2.5 font-mono font-extrabold tabular-nums text-[#7fe8ff]">
                            {formatTimeAttackMs(entry.timeMs)}
                          </td>
                          <td className="px-3 py-2.5 font-bold tabular-nums text-[#ff9f7f]">
                            {formatNumber(entry.deaths, lang)}
                          </td>
                          <td className="hidden px-3 py-2.5 tabular-nums text-[#7fe8a8] sm:table-cell">
                            {formatNumber(entry.kills, lang)}
                          </td>
                          <td className="hidden px-3 py-2.5 text-[#cbb894] sm:table-cell">
                            {entry.weaponName}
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
