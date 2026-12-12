import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Flame, Music, Newspaper, Play, ShieldCheck, TrendingUp, Volume2, VolumeX } from 'lucide-react';
import adBeruzbashImg from '../assets/images/ad_beruzbash_mag_1795766864103.jpg';
import adDidbanImg from '../assets/images/ad_didban_crypto_1795766863995.jpg';
import adFarkleImg from '../assets/images/ad_shesh_tas_farkle_1795766864347.jpg';
import adPianoImg from '../assets/images/ad_grand_piano_pro_1795766864492.jpg';
import { formatNumber, useLanguage } from '../i18n';
import { resolveAdImageSrc, type AdRecord } from '../services/adsService';

export interface AdAppCreative {
  id: string;
  name: string;
  tagline: string;
  url: string;
  image: string;
  accent: string;
  gradientBg: string;
  ctaLabel: string;
  durationSec?: number;
  scenes: [
    { title: string; subtitle: string },
    { title: string; subtitle: string },
    { title: string; subtitle: string },
  ];
}

export const AD_CREATIVES: AdAppCreative[] = [
  {
    id: 'didban',
    name: 'دیدبان',
    tagline: 'تحلیل تکنیکال و فاندامنتال ارزهای دیجیتال',
    url: 'https://didban.ai.studio',
    image: adDidbanImg,
    accent: '#3de8a4',
    gradientBg: 'from-[#071f1d] via-[#0c1824] to-[#080d18]',
    ctaLabel: 'مشاهده تحلیل‌های دیدبان',
    durationSec: 10,
    scenes: [
      {
        title: 'رادار هوشمند بازار رمزارزها',
        subtitle: 'رصد لحظه‌ای بیت‌کوین، اتریوم و آلت‌کوین‌ها با نمودارهای دقیق کندل‌استیک',
      },
      {
        title: 'اندیکاتورهای تکنیکال و الگوهای کلاسیک',
        subtitle: 'تشخیص سریع نقاط ورود، حمایت، مقاومت و روندهای پنهان بازار',
      },
      {
        title: 'تحلیل فاندامنتال و داده‌های آن‌چین',
        subtitle: 'تصمیم‌گیری مطمئن‌تر پیش از هر معامله با دیدبان حرفه‌ای',
      },
    ],
  },
  {
    id: 'farkle',
    name: 'شش تاس',
    tagline: 'بازی جهانی و جذاب فارکل با درآمد واقعی',
    url: 'https://farkle-game.ai.studio',
    image: adFarkleImg,
    accent: '#f6c453',
    gradientBg: 'from-[#0b2519] via-[#1c1a0e] to-[#0e0b14]',
    ctaLabel: 'ورود به میز بازی شش تاس',
    durationSec: 10,
    scenes: [
      {
        title: 'هیجان پرتاب شش تاس در رقابت جهانی',
        subtitle: 'چند رقیب واقعی از سراسر دنیا منتظر حرکت هوشمندانه تو هستند',
      },
      {
        title: 'ریسک سنجیده و امتیازهای طلایی',
        subtitle: 'تاس‌های برنده را نگه دار یا برای امتیاز چندبرابر دوباره بینداز',
      },
      {
        title: 'تورنمنت‌های هیجان‌انگیز با درآمد واقعی',
        subtitle: 'مهارت خودت را ثابت کن و جایزه‌های نقدی واقعی ببر',
      },
    ],
  },
  {
    id: 'piano',
    name: 'گرند پیانو',
    tagline: 'پیانو رو با کیبورد کامپیوترت بنواز',
    url: 'https://grand-piano-pro.ai.studio',
    image: adPianoImg,
    accent: '#ffb85c',
    gradientBg: 'from-[#231509] via-[#161022] to-[#0b0814]',
    ctaLabel: 'نوازندگی با گرند پیانو',
    durationSec: 10,
    scenes: [
      {
        title: 'صدای گرم و زندهٔ پیانوی کنسرت',
        subtitle: 'کیبورد کامپیوتر یا لمس صفحه را به یک گرند پیانوی حرفه‌ای تبدیل کن',
      },
      {
        title: 'پشتیبانی از آکوردها، پدال و تغییر اکتاو',
        subtitle: 'با کمترین تاخیر و کیفیت استودیویی قطعه‌های محبوبت را بنواز',
      },
      {
        title: 'آماده برای تمرین و آهنگسازی فوری',
        subtitle: 'بی‌نیاز از نصب نرم‌افزار؛ همین حالا نواختن را آغاز کن',
      },
    ],
  },
  {
    id: 'beruzbash',
    name: 'بروز باش',
    tagline: 'مجله آموزشی و سرگرمی',
    url: 'https://beruzbash.ir/',
    image: adBeruzbashImg,
    accent: '#7fe8ff',
    gradientBg: 'from-[#101c2d] via-[#171229] to-[#0b0916]',
    ctaLabel: 'مطالعه مطالب بروز باش',
    durationSec: 10,
    scenes: [
      {
        title: 'تازه‌ترین دانستنی‌های فناوری و سرگرمی',
        subtitle: 'مرجع خواندنی‌های کوتاه، کاربردی و الهام‌بخش برای هر روز تو',
      },
      {
        title: 'آموزش‌های ساده و ترفندهای روزمره',
        subtitle: 'از دنیای دیجیتال و هوش مصنوعی تا ترفندهای زندگی مدرن',
      },
      {
        title: 'همیشه یک قدم جلوتر باش',
        subtitle: 'مجله اینترنتی بروز باش · انتخاب اول برای یادگیری لذت‌بخش',
      },
    ],
  },
];

const AD_CREATIVES_EN: AdAppCreative[] = [
  {
    ...AD_CREATIVES[0],
    name: 'Didban',
    tagline: 'Crypto Technical & Fundamental Market Radar',
    ctaLabel: 'Explore Didban Insights',
    scenes: [
      {
        title: 'Smart Live Crypto Market Radar',
        subtitle: 'Track Bitcoin, Ethereum, and altcoins in real time with crisp candlestick charts',
      },
      {
        title: 'Technical Indicators & Classic Patterns',
        subtitle: 'Spot entry points, support, resistance, and hidden market momentum at a glance',
      },
      {
        title: 'Fundamental & On-Chain Intelligence',
        subtitle: 'Make confident decisions before every trade with Didban Pro',
      },
    ],
  },
  {
    ...AD_CREATIVES[1],
    name: 'Six Dice (Farkle)',
    tagline: 'Global Competitive Dice Game with Real Rewards',
    ctaLabel: 'Join a Six Dice Table',
    scenes: [
      {
        title: 'Roll Six Dice in Global Matches',
        subtitle: 'Real opponents from around the world await your smartest strategy',
      },
      {
        title: 'Calculated Risk & Golden Combos',
        subtitle: 'Bank your winning dice or roll again to multiply your score',
      },
      {
        title: 'High-Stakes Tournaments & Rewards',
        subtitle: 'Prove your mastery and climb the competitive seasonal ranks',
      },
    ],
  },
  {
    ...AD_CREATIVES[2],
    name: 'Grand Piano',
    tagline: 'Play a Concert Grand Piano on Your Keyboard',
    ctaLabel: 'Play Grand Piano Now',
    scenes: [
      {
        title: 'Warm, Expressive Concert Grand Sound',
        subtitle: 'Turn your PC keyboard or touch screen into a responsive grand piano',
      },
      {
        title: 'Full Chords, Sustain Pedal & Octave Control',
        subtitle: 'Perform your favorite pieces with studio clarity and ultra-low latency',
      },
      {
        title: 'Instant Practice & Composition',
        subtitle: 'No installation required — start playing melodies right in your browser',
      },
    ],
  },
  {
    ...AD_CREATIVES[3],
    name: 'BeruzBash',
    tagline: 'Tech, Culture & Entertainment Web Magazine',
    ctaLabel: 'Read BeruzBash Articles',
    scenes: [
      {
        title: 'Fresh Tech & Entertainment Stories',
        subtitle: 'Your daily source for crisp, practical, and inspiring articles',
      },
      {
        title: 'Simple Guides & Everyday Tips',
        subtitle: 'From digital tools and AI breakthroughs to modern lifestyle guides',
      },
      {
        title: 'Stay One Step Ahead',
        subtitle: 'BeruzBash Magazine · Smart reading made effortless',
      },
    ],
  },
];

const DEFAULT_AD_DURATION_SEC = 10;

interface AdInterstitialModalProps {
  open: boolean;
  actionMode: 'restart' | 'continue';
  canContinueFromSave: boolean;
  saveLabel: string;
  initialSpotIndex: number;
  dynamicAds?: AdRecord[];
  defaultDurationSec?: number;
  onComplete: (chosenMode: 'restart' | 'continue') => void;
}

function mapRemoteAdToCreative(ad: AdRecord): AdAppCreative {
  return {
    id: ad.id,
    name: ad.title,
    tagline: ad.tagline,
    url: ad.url,
    image: resolveAdImageSrc(ad.imageUrl),
    accent: ad.accentColor || '#f6c453',
    gradientBg: 'from-[#161229] via-[#120b22] to-[#080612]',
    ctaLabel: ad.ctaLabel,
    durationSec: ad.durationSec,
    scenes: [
      { title: ad.scene1Title, subtitle: ad.scene1Subtitle },
      { title: ad.scene2Title, subtitle: ad.scene2Subtitle },
      { title: ad.scene3Title, subtitle: ad.scene3Subtitle },
    ],
  };
}

export const AdInterstitialModal: React.FC<AdInterstitialModalProps> = ({
  open,
  actionMode,
  canContinueFromSave,
  saveLabel,
  initialSpotIndex,
  dynamicAds,
  defaultDurationSec = DEFAULT_AD_DURATION_SEC,
  onComplete,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';

  const activePool = React.useMemo<AdAppCreative[]>(() => {
    if (dynamicAds && dynamicAds.length > 0) {
      return dynamicAds.map(mapRemoteAdToCreative);
    }
    return isEn ? AD_CREATIVES_EN : AD_CREATIVES;
  }, [dynamicAds, isEn]);

  const [spotIdx, setSpotIdx] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [imgError, setImgError] = useState<Record<string, boolean>>({});
  const [soundOn, setSoundOn] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const safeSpotIdx = ((spotIdx % activePool.length) + activePool.length) % activePool.length;
  const creative = activePool[safeSpotIdx] ?? (isEn ? AD_CREATIVES_EN[0] : AD_CREATIVES[0]);
  const adDurationSec = Math.max(5, Math.min(60, creative.durationSec || defaultDurationSec));

  useEffect(() => {
    if (!open) {
      setElapsedMs(0);
      setSoundOn(false);
      return;
    }
    const count = Math.max(1, activePool.length);
    setSpotIdx(((initialSpotIndex % count) + count) % count);
    setElapsedMs(0);

    const startedAt = performance.now();
    const timer = window.setInterval(() => {
      const next = Math.min(adDurationSec * 1000, performance.now() - startedAt);
      setElapsedMs(next);
    }, 80);

    return () => {
      window.clearInterval(timer);
    };
  }, [open, initialSpotIndex, activePool.length, adDurationSec]);

  useEffect(() => {
    if (!open || !soundOn) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current ?? new AudioCtx();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const notesByApp: Record<string, number[]> = {
        didban: [293.66, 369.99, 440, 587.33],
        farkle: [261.63, 329.63, 392, 523.25],
        piano: [261.63, 329.63, 392, 493.88, 523.25],
        beruzbash: [329.63, 415.3, 493.88, 659.25],
      };
      const seq = notesByApp[creative.id] ?? [293.66, 349.23, 440, 587.33];
      let step = 0;
      const playTone = () => {
        if (!ctx || ctx.state !== 'running') return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = creative.id === 'piano' ? 'triangle' : 'sine';
        osc.frequency.value = seq[step % seq.length];
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0005, ctx.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.48);
        step++;
      };
      playTone();
      const iv = window.setInterval(playTone, 650);
      return () => window.clearInterval(iv);
    } catch {
      return;
    }
  }, [open, soundOn, creative.id]);

  if (!open) return null;

  const totalMs = adDurationSec * 1000;
  const progress = Math.min(1, elapsedMs / totalMs);
  const remainingSec = Math.max(0, Math.ceil((totalMs - elapsedMs) / 1000));
  const unlocked = remainingSec <= 0;
  const chapterRatio = elapsedMs / totalMs;
  const sceneIdx = chapterRatio < 0.34 ? 0 : chapterRatio < 0.68 ? 1 : 2;
  const scene = creative.scenes[sceneIdx];

  const renderAppIcon = (id: string) => {
    if (id === 'didban') return <TrendingUp className="h-4 w-4" />;
    if (id === 'farkle') return <Flame className="h-4 w-4" />;
    if (id === 'piano') return <Music className="h-4 w-4" />;
    return <Newspaper className="h-4 w-4" />;
  };

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={
        isEn
          ? 'Sponsor message before continuing or restarting'
          : 'پخش آگهی برای ادامه یا شروع دوباره بازی'
      }
    >
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#d9a441]/45 bg-[#120b22] text-[#f5e6c4] shadow-[0_32px_100px_rgba(0,0,0,0.9)]">
        {/* Top Ad Header & Countdown */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9a441]/20 bg-[#18102d] px-5 py-3">
          <div className="flex items-center gap-2.5 text-xs">
            <Play className="h-4 w-4 text-[#f2c14e]" />
            <span className="font-bold text-[#ffe28a]">
              {isEn ? 'Sponsor Ad' : 'آگهی حامی بازی'}
            </span>
            <span className="text-[#a89878]">·</span>
            <span className="tabular-nums text-[#cbb894]">
              {isEn
                ? `Spot ${formatNumber(safeSpotIdx + 1, lang)} of ${formatNumber(activePool.length, lang)}`
                : `نوبت ${formatNumber(safeSpotIdx + 1, lang)} از ${formatNumber(activePool.length, lang)}`}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSoundOn((prev) => !prev)}
              aria-label={
                soundOn
                  ? isEn
                    ? 'Mute ad audio'
                    : 'قطع صدای آگهی'
                  : isEn
                    ? 'Play ad audio'
                    : 'پخش نوای آگهی'
              }
              className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-[#dfd1b2] transition-colors hover:bg-white/10"
            >
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5 text-[#f2c14e]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>
                {soundOn
                  ? isEn
                    ? 'Sound On'
                    : 'صدا روشن'
                  : isEn
                    ? 'Sound Off'
                    : 'صدا خاموش'}
              </span>
            </button>

            <div className="flex items-center gap-2 rounded-lg border border-[#d9a441]/35 bg-[#110a20] px-3 py-1 text-xs font-extrabold">
              {unlocked ? (
                <span className="flex items-center gap-1.5 text-[#7fe8a8]">
                  <ShieldCheck className="h-4 w-4" />
                  {isEn ? 'Ready to Resume' : 'آماده بازگشت به بازی'}
                </span>
              ) : (
                <span className="tabular-nums text-[#ffe28a]">
                  {isEn
                    ? `Unlocks in ${formatNumber(remainingSec, lang)}s`
                    : `بازگشایی خودکار تا ${formatNumber(remainingSec, lang)} ثانیه دیگر`}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Animated Video Showcase Stage */}
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0a0614]">
          {!imgError[creative.id] ? (
            <img
              src={creative.image}
              alt={`${creative.name} — ${creative.tagline}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError((prev) => ({ ...prev, [creative.id]: true }))}
              style={{
                transform: `scale(${1.02 + progress * 0.08}) translateX(${(progress - 0.5) * -14}px)`,
                transition: 'transform 120ms linear',
              }}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${creative.gradientBg}`}
            >
              <div className="text-center">
                <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-[#ffe28a]">
                  {renderAppIcon(creative.id)}
                </div>
                <p className="text-lg font-extrabold text-white">{creative.name}</p>
              </div>
            </div>
          )}

          {/* Cinematic vignette & bottom motion storyboard gradient */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d0818] via-[#0d0818]/45 to-black/25" />

          {/* Kinetic Motif Overlay per App */}
          <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 rounded-lg border border-white/15 bg-black/55 px-3 py-1.5 backdrop-blur-sm">
            <span style={{ color: creative.accent }}>{renderAppIcon(creative.id)}</span>
            <span className="text-xs font-extrabold text-white">{creative.name}</span>
            <span className="text-xs text-white/50">·</span>
            <span dir="ltr" className="text-[11px] font-medium text-[#d7e5ff]">
              {creative.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
            </span>
          </div>

          {/* Animated Motion Accent Bars */}
          <div className="pointer-events-none absolute top-4 right-4 flex h-8 items-end gap-1 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5">
            {[0, 1, 2, 3, 4, 5].map((bar) => {
              const wave = Math.abs(Math.sin(elapsedMs * 0.0045 + bar * 0.85));
              return (
                <span
                  key={bar}
                  style={{
                    height: `${Math.round(35 + wave * 65)}%`,
                    backgroundColor: creative.accent,
                  }}
                  className="w-1.5 rounded-sm transition-all duration-100"
                />
              );
            })}
          </div>

          {/* 3-Chapter Motion Caption Card */}
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div className="max-w-xl">
                <p className="text-xs font-bold" style={{ color: creative.accent }}>
                  {creative.tagline}
                </p>
                <h3 className="mt-1 text-lg font-extrabold text-white sm:text-2xl">{scene.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#e6d7b8] sm:text-sm">
                  {scene.subtitle}
                </p>
              </div>

              <a
                href={creative.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/25 bg-white/12 px-4 py-2.5 text-xs font-extrabold text-white backdrop-blur-sm transition-colors hover:bg-white/22 sm:text-sm"
              >
                <span>{creative.ctaLabel}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>

            {/* Progress Bar */}
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                style={{
                  width: `${Math.round(progress * 100)}%`,
                  backgroundColor: creative.accent,
                }}
                className="h-full transition-[width] duration-100 ease-linear"
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d9a441]/20 bg-[#10091e] px-5 py-3.5">
          <p className="text-xs text-[#cbb894]">
            {unlocked
              ? isEn
                ? 'Thank you for your support! You may now resume the game.'
                : 'سپاس از همراهی شما! اکنون می‌توانید بازی را ادامه دهید.'
              : isEn
                ? `Please wait ${formatNumber(adDurationSec, lang)} seconds to restart or continue from your save.`
                : `برای شروع دوباره یا ادامه از نقطه ذخیره، لطفاً پایان ${formatNumber(adDurationSec, lang)} ثانیه را منتظر بمانید.`}
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            {canContinueFromSave && (
              <button
                type="button"
                disabled={!unlocked}
                onClick={() => onComplete('continue')}
                className="rounded-xl border border-[#7fe8ff]/45 bg-[#172845] px-4 py-2 text-xs font-bold text-[#c7f5ff] transition-colors hover:bg-[#223960] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {unlocked
                  ? isEn
                    ? `Resume Save (${saveLabel})`
                    : `ادامه از ذخیره (${saveLabel})`
                  : isEn
                    ? `Resume Save (${remainingSec}s)`
                    : `ادامه از ذخیره (${formatNumber(remainingSec, lang)}ث)`}
              </button>
            )}

            <button
              type="button"
              disabled={!unlocked}
              onClick={() => onComplete(actionMode)}
              className="rounded-xl bg-[#d9a441] px-5 py-2 text-xs font-extrabold text-[#170e28] shadow-lg transition-colors hover:bg-[#eab956] disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
            >
              {unlocked
                ? actionMode === 'continue'
                  ? isEn
                    ? 'Back to Battle'
                    : 'بازگشت به نبرد'
                  : isEn
                    ? 'Restart Battle'
                    : 'شروع دوبارهٔ نبرد'
                : isEn
                  ? `Please wait (${remainingSec}s)`
                  : `صبر کنید (${formatNumber(remainingSec, lang)} ثانیه)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
