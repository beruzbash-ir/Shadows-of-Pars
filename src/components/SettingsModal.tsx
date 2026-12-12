import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  FolderOpen,
  Gamepad2,
  HardDrive,
  Heart,
  Keyboard,
  Monitor,
  Music,
  RotateCcw,
  Save,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { getOfflineAudioStats } from '../game/offlineAudioStore';
import type {
  EnvironmentLightingMode,
  GameSettings,
  HudCornerPos,
  Language,
  NarrationMode,
  QualityPresetId,
  SaveGameSummary,
} from '../game/types';
import { formatDateTime, formatNumber, useLanguage } from '../i18n';
import { LanguageSwitcher } from './LanguageSwitcher';

type SettingsTab = 'audio' | 'display' | 'controls' | 'game';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  saveSummary: SaveGameSummary;
  canSaveCurrentRun: boolean;
  isMobileLandscape?: boolean;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onApplyPreset: (preset: QualityPresetId) => void;
  onReplayIntro: () => void;
  onSaveGame: () => { ok: boolean; levelName: string; savedAt: number };
  onLoadGame: () => { ok: boolean; levelName: string };
  onResetGame: (resetSettings: boolean) => void;
  onClose: () => void;
}

const DISPLAY_TOGGLES: Array<{
  key: keyof GameSettings;
  labelFa: string;
  labelEn: string;
  isQuality?: boolean;
}> = [
  { key: 'light', labelFa: 'نورپردازی پویا و مشعل‌ها', labelEn: 'Dynamic lighting & torches', isQuality: true },
  { key: 'refl', labelFa: 'بازتاب روی زمین', labelEn: 'Ground reflections', isQuality: true },
  { key: 'bloom', labelFa: 'درخشش نور (بلوم سینمایی)', labelEn: 'Cinematic glow (bloom)', isQuality: true },
  { key: 'grade', labelFa: 'رنگ‌بندی سینمایی', labelEn: 'Cinematic color grading', isQuality: true },
  { key: 'grain', labelFa: 'بافت فیلم سینمایی', labelEn: 'Subtle film grain', isQuality: true },
  { key: 'vig', labelFa: 'تیرگی حاشیه قاب', labelEn: 'Screen edge vignette', isQuality: true },
  { key: 'fog', labelFa: 'مه و ابر متحرک', labelEn: 'Atmospheric mist & clouds', isQuality: true },
  { key: 'weather', labelFa: 'جلوه‌های جوی (برف، گرد و غبار، اخگر)', labelEn: 'Weather particles (snow, dust, embers)' },
  { key: 'shake', labelFa: 'لرزش دوربین در ضربه‌ها', labelEn: 'Impact camera shake', isQuality: true },
  { key: 'fps', labelFa: 'نمایش نرخ فریم (FPS)', labelEn: 'Show frame rate (FPS)' },
];

const HUD_CORNER_OPTIONS: Array<{ value: HudCornerPos; labelFa: string; labelEn: string }> = [
  { value: 'top-right', labelFa: 'بالا راست', labelEn: 'Top Right' },
  { value: 'top-left', labelFa: 'بالا چپ', labelEn: 'Top Left' },
  { value: 'bottom-right', labelFa: 'پایین راست', labelEn: 'Bottom Right' },
  { value: 'bottom-left', labelFa: 'پایین چپ', labelEn: 'Bottom Left' },
];

function getKeybindGroups(isEn: boolean): Array<{
  title: string;
  accent: string;
  rows: Array<{ action: string; keys: string[]; note?: string }>;
}> {
  if (isEn) {
    return [
      {
        title: 'Movement & Multi-Tier Platforms',
        accent: 'text-[#7fe8ff]',
        rows: [
          { action: 'Move left & right / swing on ropes', keys: ['A / D', '← / →'] },
          { action: 'Jump, Double Jump & Wall-to-Wall Kick', keys: ['W', 'Space', '↑'], note: 'Kick off walls or climb ropes/vertical poles' },
          { action: 'Acrobatic Vault (on Rope or Pipe)', keys: ['W', 'Space'], note: 'Launches a flip & recharges Double Jump + Dash' },
          { action: 'Drop through platform or release rope/pipe', keys: ['Ctrl'], note: 'Descend to the tier below' },
          { action: 'Swift Dash (pass through blades & chasms)', keys: ['Shift', 'L'] },
        ],
      },
      {
        title: 'Combat, Weapons & Defense',
        accent: 'text-[#f6d98a]',
        rows: [
          { action: 'Primary Strike (Sword or Mace)', keys: ['Left Click', 'J', 'Z'] },
          { action: 'Heavy Wall / Shield Breaker', keys: ['Hold Attack', '↓ + J'] },
          { action: 'Shield & Golden Parry', keys: ['Right Click', 'K', 'X'] },
          { action: 'Switch Sword / Ox-Headed Mace', keys: ['G', 'O', 'Tab'] },
          { action: 'Simurgh Farr (Luminous Surge)', keys: ['Q', 'C'] },
          { action: 'Rewind Time (Divine Farr)', keys: ['R'] },
        ],
      },
      {
        title: 'Bow Aiming & Archery',
        accent: 'text-[#9effc3]',
        rows: [
          { action: 'Draw & aim bow', keys: ['Hold I', 'Middle Click'], note: 'Shows arrow arc trajectory' },
          { action: 'Adjust aim angle', keys: ['Mouse Pointer', '↑ / ↓'], note: 'Supports mouse & keyboard' },
          { action: 'Release arrow (enemy or crystal)', keys: ['Release Key'], note: 'Opens enchanted stone gates' },
        ],
      },
      {
        title: 'Interaction, Menus & Camera',
        accent: 'text-[#e0b8ff]',
        rows: [
          { action: 'Talk, Steles, Chests & Next Stage', keys: ['E', 'F'] },
          { action: 'Command Menu (Full Game Menu)', keys: ['M'] },
          { action: 'Destiny Scroll (Seven Trials Map)', keys: ['K'] },
          { action: 'Kiani Forge / Skill Tree', keys: ['B', 'T'] },
          { action: 'Achievements / 3D Gallery', keys: ['H', 'V'] },
          { action: 'Zoom & reset camera', keys: ['Mouse Wheel', '+ / - / 0'] },
          { action: 'Pause / Settings', keys: ['Esc', 'P'] },
        ],
      },
    ];
  }

  return [
    {
      title: 'حرکت و سکوهای چندلایه',
      accent: 'text-[#7fe8ff]',
      rows: [
        { action: 'حرکت به چپ و راست / تاب‌خوردن روی طناب', keys: ['A / D', '← / →'] },
        { action: 'پرش، پرش دوگانه و پرش دیوار به دیوار', keys: ['W', 'Space', '↑'], note: 'جهش میان دیوارها یا بالارفتن از طناب و میله عمودی' },
        { action: 'پرش آکروباتیک از لوله یا طناب', keys: ['W', 'Space'], note: 'پرتاب با چرخش و شارژ دوباره پرش دوگانه و دش' },
        { action: 'فرود از طبقه بالا / رها کردن طناب و لوله', keys: ['Ctrl'], note: 'عبور از پلتفرم به لایه پایین' },
        { action: 'دَش سریع (عبور از تیغه‌ها و پرتگاه‌ها)', keys: ['Shift', 'L'] },
      ],
    },
    {
      title: 'نبرد، سلاح‌ها و دفاع',
      accent: 'text-[#f6d98a]',
      rows: [
        { action: 'ضربه اصلی (شمشیر یا گرز)', keys: ['کلیک چپ', 'J', 'Z'] },
        { action: 'ضربه شکننده دیوار و سپر', keys: ['نگه‌داشتن حمله', '↓ + J'] },
        { action: 'سپر و دفع طلایی (Parry)', keys: ['کلیک راست', 'K', 'X'] },
        { action: 'تعویض شمشیر / گرز', keys: ['G', 'O', 'Tab'] },
        { action: 'فرّ سیمرغ (خشم نورانی)', keys: ['Q', 'C'] },
        { action: 'بازگشت زمان (فرّ ایزدی)', keys: ['R'] },
      ],
    },
    {
      title: 'نشانه و تیراندازی کمان',
      accent: 'text-[#9effc3]',
      rows: [
        { action: 'گرفتن نشانه کمان', keys: ['نگه‌داشتن I', 'کلیک وسط ماوس'], note: 'نمایش قوس مسیر تیر' },
        { action: 'تنظیم زاویه نشانه', keys: ['نشانه‌گر ماوس', '↑ / ↓'], note: 'پشتیبانی ماوس و کیبورد' },
        { action: 'پرتاب تیر (به دشمن یا کریستال)', keys: ['رها کردن کلید'], note: 'دروازه‌های سنگی با تیر باز می‌شوند' },
      ],
    },
    {
      title: 'تعامل، منوها و دوربین',
      accent: 'text-[#e0b8ff]',
      rows: [
        { action: 'گفتگو، کتیبه، صندوق و خوان بعدی', keys: ['E', 'F'] },
        { action: 'منوی کامل بازی (دستورها)', keys: ['M'] },
        { action: 'طومار سرنوشت (نقشه هفت‌خوان)', keys: ['K'] },
        { action: 'آهنگری کیانی / درخت مهارت‌ها', keys: ['B', 'T'] },
        { action: 'دستاوردها / تالار سه‌بعدی', keys: ['H', 'V'] },
        { action: 'زوم و بازنشانی دوربین', keys: ['چرخ ماوس', '+ / - / 0'] },
        { action: 'توقف بازی / تنظیمات', keys: ['Esc', 'P'] },
      ],
    },
  ];
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  saveSummary,
  canSaveCurrentRun,
  isMobileLandscape = false,
  onUpdate,
  onApplyPreset,
  onReplayIntro,
  onSaveGame,
  onLoadGame,
  onResetGame,
  onClose,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const [activeTab, setActiveTab] = useState<SettingsTab>('audio');
  const [cacheStats, setCacheStats] = useState<{
    cachedCount: number;
    staticCount: number;
    totalCount: number;
  }>({ cachedCount: 0, staticCount: 0, totalCount: 0 });
  const [saveMessage, setSaveMessage] = useState<string>('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetSettingsToo, setResetSettingsToo] = useState(false);
  const [epicMusicState, setEpicMusicState] = useState(() => soundEngine.getEpicMusicState());
  const [musicStatusMsg, setMusicStatusMsg] = useState('');


  const refreshStats = () => {
    void getOfflineAudioStats(lang).then(setCacheStats);
  };

  useEffect(() => {
    const offMusic = soundEngine.onEpicMusicState(() => {
      setEpicMusicState(soundEngine.getEpicMusicState());
    });
    return offMusic;
  }, []);

  useEffect(() => {
    if (!open) {
      setConfirmResetOpen(false);
      return;
    }
    setSaveMessage('');
    setMusicStatusMsg('');
    setConfirmResetOpen(false);
    setEpicMusicState(soundEngine.getEpicMusicState());
    refreshStats();
  }, [open, lang]);

  if (!open) return null;

  const musicPct = Math.round((settings.musicVol ?? 1) * 100);
  const sfxPct = Math.round((settings.sfxVol ?? 1) * 100);
  const keybindGroups = getKeybindGroups(isEn);

  const handleLanguageChange = (nextLang: Language) => {
    onUpdate({ lang: nextLang });
  };

  const handleManualSave = () => {
    const res = onSaveGame();
    if (res.ok) {
      setSaveMessage(
        isEn
          ? `Progress saved in "${res.levelName}".`
          : `پیشرفت بازی در «${res.levelName}» با موفقیت ذخیره شد.`
      );
    }
  };

  const handleManualLoad = () => {
    const res = onLoadGame();
    if (res.ok) {
      setSaveMessage(
        isEn ? `Loaded save from "${res.levelName}".` : `بازی از ذخیرهٔ «${res.levelName}» بارگذاری شد.`
      );
      onClose();
    } else {
      setSaveMessage(
        isEn
          ? 'No save slot found yet. Enter the game and save at a sanctuary brazier.'
          : 'هنوز ذخیره‌ای یافت نشد. ابتدا وارد بازی شوید و ذخیره کنید.'
      );
    }
  };

  const handleConfirmReset = () => {
    onResetGame(resetSettingsToo);
    setConfirmResetOpen(false);
    setSaveMessage(
      isEn
        ? 'All campaign progress has been reset to the beginning.'
        : 'تمامی پیشرفت بازی به حالت نخست بازنشانی شد.'
    );
  };

  const formattedSaveDate = saveSummary.savedAt
    ? formatDateTime(saveSummary.savedAt, undefined, lang)
    : null;

  const activeLang = settings.lang ?? lang;

  const tabItems: Array<{
    id: SettingsTab;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'audio',
      label: isEn ? 'Audio & Story' : 'صدا و روایت',
      icon: <Volume2 className="h-3.5 w-3.5 shrink-0" />,
    },
    {
      id: 'display',
      label: isEn ? 'Display & HUD' : 'تصویر و HUD',
      icon: <Monitor className="h-3.5 w-3.5 shrink-0" />,
    },
    {
      id: 'controls',
      label: isEn ? 'Controls' : 'راهنمای کلیدها',
      icon: <Keyboard className="h-3.5 w-3.5 shrink-0" />,
    },
    {
      id: 'game',
      label: isEn ? 'Save & Mode' : 'ذخیره و ریست',
      icon: <Gamepad2 className="h-3.5 w-3.5 shrink-0" />,
    },
  ];

  return (
    <div
      className={
        isMobileLandscape
          ? 'fixed inset-0 z-[65] flex items-center justify-center bg-black/80 p-1.5 backdrop-blur-sm'
          : 'fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm'
      }
      role="dialog"
      aria-label={isEn ? 'Game Settings' : 'تنظیمات بازی'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={
          isMobileLandscape
            ? 'flex h-[94%] max-h-[94dvh] w-[97%] max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#d9a441]/35 bg-[#160f28] text-[#f5e6c4] shadow-2xl'
            : 'flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#d9a441]/35 bg-[#160f28] text-[#f5e6c4] shadow-2xl'
        }
      >
        {isMobileLandscape ? (
          /* Mobile Landscape: Compact Single Top Bar (Title + Inline Language + Resume + Close) */
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#d9a441]/15 bg-[#120b22] px-3 py-1.5">
            <h2 className="truncate text-sm font-extrabold text-[#f6d98a]">
              {isEn ? 'Game Settings' : 'تنظیمات بازی'}
            </h2>

            <div className="flex shrink-0 items-center gap-2">
              <div
                role="group"
                aria-label={isEn ? 'Language' : 'زبان'}
                className="flex items-center rounded-lg border border-[#d9a441]/30 bg-[#1c1333] p-0.5 text-[11px] font-bold"
              >
                <button
                  type="button"
                  onClick={() => handleLanguageChange('fa')}
                  className={`min-h-[34px] rounded-md px-2.5 transition-colors ${
                    activeLang === 'fa'
                      ? 'bg-[#d9a441] text-[#170e28]'
                      : 'text-[#cbb894] hover:text-[#f6d98a]'
                  }`}
                >
                  فارسی
                </button>
                <button
                  type="button"
                  onClick={() => handleLanguageChange('en')}
                  className={`min-h-[34px] rounded-md px-2.5 transition-colors ${
                    activeLang === 'en'
                      ? 'bg-[#d9a441] text-[#170e28]'
                      : 'text-[#cbb894] hover:text-[#f6d98a]'
                  }`}
                >
                  EN
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="min-h-[36px] rounded-lg bg-[#d9a441] px-3 text-xs font-extrabold text-[#170e28] transition-colors active:scale-95"
              >
                {isEn ? 'Resume' : 'بازگشت به بازی'}
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label={isEn ? 'Close settings' : 'بستن تنظیمات'}
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#cbb894] transition-colors hover:bg-white/10 hover:text-[#f6d98a]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#d9a441]/15 px-6 py-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#f6d98a] sm:text-xl">
                  {isEn
                    ? 'Audio, Display & Game Management'
                    : 'تنظیمات صدا، تصویر و مدیریت بازی'}
                </h2>
                <p className="mt-0.5 text-xs text-[#cbb894]">
                  {isEn
                    ? 'Shadows of Persia · Audio, graphics presets, language & saves'
                    : 'سایه‌های پارس · تنظیمات جداگانه صدا و گرافیک، زبان، ذخیره و شروع مجدد'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={isEn ? 'Close settings' : 'بستن تنظیمات'}
                className="rounded-lg p-1.5 text-[#cbb894] transition-colors hover:bg-white/5 hover:text-[#f6d98a]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Always-Visible Language Switcher Bar */}
            <div className="border-b border-[#d9a441]/15 bg-[#130c24] px-6 py-2.5">
              <LanguageSwitcher value={activeLang} onChange={handleLanguageChange} />
            </div>

            {/* Separated Section Tabs */}
            <div
              role="tablist"
              aria-label={isEn ? 'Settings sections' : 'بخش‌های تنظیمات'}
              className="grid grid-cols-4 border-b border-[#d9a441]/15 bg-[#120b22] px-3 pt-2"
            >
              {tabItems.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-2 py-2.5 text-[11px] font-bold transition-colors sm:text-xs ${
                    activeTab === tab.id
                      ? 'border-[#d9a441] text-[#f6d98a]'
                      : 'border-transparent text-[#a89878] hover:text-[#f5e6c4]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {/* Main Content Layout: 2-Column on Mobile Landscape, Vertical Scroll on Desktop */}
        <div
          className={
            isMobileLandscape
              ? 'flex min-h-0 flex-1 flex-row overflow-hidden'
              : 'flex min-h-0 flex-1 flex-col overflow-hidden'
          }
        >
          {isMobileLandscape && (
            <nav
              role="tablist"
              aria-label={isEn ? 'Settings sections' : 'بخش‌های تنظیمات'}
              className="flex w-[148px] shrink-0 touch-pan-y flex-col gap-1.5 overflow-y-auto border-e border-[#d9a441]/15 bg-[#120b22] p-2"
            >
              {tabItems.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-h-[46px] w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-start text-xs font-bold transition-colors ${
                    activeTab === tab.id
                      ? 'border-[#d9a441]/60 bg-[#271944] text-[#f6d98a] shadow-inner'
                      : 'border-transparent text-[#b8a787] hover:bg-white/5 hover:text-[#f5e6c4]'
                  }`}
                >
                  {tab.icon}
                  <span className="leading-tight">{tab.label}</span>
                </button>
              ))}

              {saveSummary.exists && (
                <div className="mt-auto rounded-lg border border-[#d9a441]/15 bg-[#170f2b] px-2.5 py-2 text-[10px] leading-relaxed text-[#cbb894]">
                  <p className="font-bold text-[#f6d98a]">{saveSummary.levelName}</p>
                  <p className="tabular-nums text-[#7fe8ff]">
                    {formatNumber(saveSummary.progressPct, lang)}%
                  </p>
                </div>
              )}
            </nav>
          )}

          {/* Scrollable Body */}
          <div
            className={
              isMobileLandscape
                ? 'min-w-0 flex-1 touch-pan-y overflow-y-auto px-3.5 py-3 text-xs'
                : 'flex-1 overflow-y-auto px-6 py-5 text-sm'
            }
          >
          {/* TAB 1: AUDIO & NARRATION */}
          {activeTab === 'audio' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-[#d9a441]/20 bg-[#1c1333] p-4 space-y-4">
                <h3 className="text-xs font-bold text-[#f6d98a]">
                  {isEn ? 'Music & Sound Volume' : 'سطح صدا و موسیقی'}
                </h3>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-4">
                    <label className="flex items-center gap-2 text-xs sm:text-sm text-[#f5e6c4]">
                      <input
                        type="checkbox"
                        checked={Boolean(settings.music)}
                        onChange={(e) => onUpdate({ music: e.target.checked ? 1 : 0 })}
                        className="h-4 w-4 accent-[#d9a441]"
                      />
                      <span>{isEn ? 'Persian Modal Score' : 'موسیقی مقامی بازی'}</span>
                    </label>
                    <span className="tabular-nums text-xs font-bold text-[#f6d98a]">
                      {settings.music ? `${formatNumber(musicPct, lang)}%` : isEn ? 'Off' : 'خاموش'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    disabled={!settings.music}
                    value={musicPct}
                    onChange={(e) => onUpdate({ musicVol: Number(e.target.value) / 100 })}
                    className="w-full accent-[#d9a441] disabled:opacity-40"
                    aria-label={isEn ? 'Music volume' : 'حجم صدای موسیقی'}
                  />
                </div>

                <div className="space-y-1.5 border-t border-[#d9a441]/10 pt-3">
                  <div className="flex items-center justify-between gap-4">
                    <label className="flex items-center gap-2 text-xs sm:text-sm text-[#f5e6c4]">
                      <input
                        type="checkbox"
                        checked={Boolean(settings.sfx)}
                        onChange={(e) => onUpdate({ sfx: e.target.checked ? 1 : 0 })}
                        className="h-4 w-4 accent-[#d9a441]"
                      />
                      <span>
                        {isEn ? 'Combat & Ambient Sound Effects' : 'افکت‌های صوتی نبرد و محیط'}
                      </span>
                    </label>
                    <span className="tabular-nums text-xs font-bold text-[#f6d98a]">
                      {settings.sfx ? `${formatNumber(sfxPct, lang)}%` : isEn ? 'Off' : 'خاموش'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    disabled={!settings.sfx}
                    value={sfxPct}
                    onChange={(e) => onUpdate({ sfxVol: Number(e.target.value) / 100 })}
                    className="w-full accent-[#d9a441] disabled:opacity-40"
                    aria-label={isEn ? 'SFX volume' : 'حجم افکت‌های صوتی'}
                  />
                </div>

                {/* Epic Persian Daf & Ney Background Score */}
                <div className="space-y-3 border-t border-[#d9a441]/15 pt-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#f6d98a]">
                      <Music className="h-4 w-4 text-[#d9a441]" />
                      <span>
                        {isEn
                          ? 'Epic Daf & Ney Score (Lyria Audio Model)'
                          : 'موسیقی حماسی دف و نی (مدل تولید صوتی Lyria)'}
                      </span>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                        epicMusicState.hasEpicTrack
                          ? 'bg-[#193b2a] text-[#9effc3]'
                          : 'bg-[#25193d] text-[#cbb894]'
                      }`}
                    >
                      {epicMusicState.hasEpicTrack
                        ? isEn
                          ? 'Generated track ready'
                          : 'قطعه تولیدشده آماده است'
                        : isEn
                          ? 'Live Daf & Ney synth active'
                          : 'سینت زنده دف و نی فعال'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="musicSource" className="text-xs text-[#e7d7b4]">
                      {isEn ? 'Background Music Source' : 'منبع پخش موسیقی پس‌زمینه'}
                    </label>
                    <select
                      id="musicSource"
                      value={settings.musicSource ?? 'auto'}
                      onChange={(e) =>
                        onUpdate({ musicSource: e.target.value as 'auto' | 'synth' })
                      }
                      className="min-h-[38px] max-w-full rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-3 py-1.5 text-xs text-[#f6d98a] sm:max-w-[240px]"
                    >
                      <option value="auto">
                        {isEn
                          ? 'Auto (Lyria track if generated, else Daf & Ney)'
                          : 'خودکار (قطعه Lyria در صورت وجود، وگرنه دف و نی)'}
                      </option>
                      <option value="synth">
                        {isEn
                          ? 'Live Daf & Ney Synth Only (Offline)'
                          : 'فقط سازبندی زنده دف و نی (آفلاین)'}
                      </option>
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={epicMusicState.busy}
                      onClick={async () => {
                        setMusicStatusMsg('');
                        soundEngine.initAudio();
                        const res = await soundEngine.generateEpicMusicWithLyria(
                          'epic',
                          epicMusicState.hasEpicTrack
                        );
                        if (res.ok) {
                          onUpdate({ music: 1, musicSource: 'auto' });
                          setMusicStatusMsg(
                            isEn
                              ? 'Epic Daf & Ney score generated with Lyria and activated.'
                              : 'قطعه حماسی دف و نی با موفقیت توسط مدل Lyria ساخته و در موتور صوتی فعال شد.'
                          );
                        } else if (res.error) {
                          setMusicStatusMsg(res.error);
                        }
                      }}
                      className="flex items-center gap-1.5 rounded-lg border border-[#d9a441]/45 bg-[#2c1e4a] px-3 py-1.5 text-[11px] font-bold text-[#f6d98a] transition-colors hover:bg-[#3a2860] disabled:opacity-50"
                    >
                      <Music className="h-3.5 w-3.5" />
                      <span>
                        {epicMusicState.busy
                          ? isEn
                            ? 'Composing Daf & Ney score...'
                            : 'در حال ساخت قطعه دف و نی...'
                          : epicMusicState.hasEpicTrack
                            ? isEn
                              ? 'Regenerate Epic Score (Lyria)'
                              : 'بازتولید قطعه دف و نی (Lyria)'
                            : isEn
                              ? 'Generate Epic Score (Lyria)'
                              : 'تولید قطعه حماسی دف و نی (Lyria)'}
                      </span>
                    </button>

                    {epicMusicState.hasEpicTrack && (
                      <button
                        type="button"
                        onClick={async () => {
                          await soundEngine.removeGeneratedEpicMusic();
                          setMusicStatusMsg(
                            isEn
                              ? 'Saved Lyria track removed; switched back to live Daf & Ney synth.'
                              : 'قطعه ذخیره‌شده پاک شد و سازبندی زنده دف و نی فعال گردید.'
                          );
                        }}
                        className="flex items-center gap-1 rounded-lg border border-[#e05252]/35 bg-[#311524] px-2.5 py-1.5 text-[11px] font-medium text-[#ffb4b4] hover:bg-[#441d32]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{isEn ? 'Remove Saved Track' : 'حذف قطعه ذخیره‌شده'}</span>
                      </button>
                    )}
                  </div>

                  {(musicStatusMsg || epicMusicState.error) && (
                    <p className="rounded-lg border border-[#d9a441]/20 bg-black/30 px-3 py-2 text-[11px] leading-relaxed text-[#ffe6a8]">
                      {musicStatusMsg || epicMusicState.error}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[#d9a441]/20 bg-[#1c1333] p-4 space-y-3.5">
                <h3 className="text-xs font-bold text-[#f6d98a]">
                  {isEn ? 'Narration & Story Subtitles' : 'نریشن و زیرنویس داستان'}
                </h3>

                <label className="flex cursor-pointer items-center justify-between gap-4">
                  <span className="text-xs sm:text-sm text-[#f5e6c4]">
                    {isEn
                      ? 'Enable story narration & subtitles'
                      : 'فعال بودن نریشن و زیرنویس داستانی'}
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.narr)}
                    onChange={(e) => onUpdate({ narr: e.target.checked ? 1 : 0 })}
                    className="h-4 w-4 accent-[#d9a441]"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d9a441]/10 pt-3">
                  <label htmlFor="narrMode" className="text-xs sm:text-sm text-[#f5e6c4]">
                    {isEn ? 'Narration Voice Mode' : 'روش پخش نریشن و گفتگوها'}
                  </label>
                  <select
                    id="narrMode"
                    value={settings.narrMode}
                    onChange={(e) => onUpdate({ narrMode: e.target.value as NarrationMode })}
                    className="min-h-[38px] max-w-full rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-3 py-1.5 text-xs text-[#f6d98a] sm:max-w-[240px]"
                  >
                    <option value="offline">
                      {isEn
                        ? 'Auto Offline (No internet needed)'
                        : 'آفلاین خودکار (بدون نیاز به اینترنت)'}
                    </option>
                    <option value="browser">
                      {isEn ? 'Browser / System Voice' : 'صدای آفلاین مرورگر / سیستم'}
                    </option>
                    <option value="subtitles">
                      {isEn ? 'Story Subtitles Only' : 'فقط زیرنویس داستانی'}
                    </option>
                    <option value="ai">
                      {isEn ? 'Online AI Voice (Optional)' : 'صدای آنلاین هوش مصنوعی (اختیاری)'}
                    </option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d9a441]/10 pt-3">
                  <label htmlFor="narrSpeed" className="text-xs sm:text-sm text-[#f5e6c4]">
                    {isEn ? 'Narration & Subtitle Sync Speed' : 'سرعت هماهنگ نریشن و زیرنویس'}
                  </label>
                  <select
                    id="narrSpeed"
                    value={String(settings.narrSpeed ?? 1.15)}
                    onChange={(e) => onUpdate({ narrSpeed: Number(e.target.value) || 1.15 })}
                    className="min-h-[38px] max-w-full rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-3 py-1.5 text-xs text-[#f6d98a] sm:max-w-[240px]"
                  >
                    <option value="0.85">{isEn ? 'Slow (0.85×)' : 'آرام (۰.۸۵×)'}</option>
                    <option value="1">{isEn ? 'Standard (1×)' : 'استاندارد همزمان (۱×)'}</option>
                    <option value="1.15">{isEn ? 'Brisk (1.15×)' : 'سریع (۱.۱۵×)'}</option>
                    <option value="1.3">{isEn ? 'Fast (1.3×)' : 'تند (۱.۳×)'}</option>
                  </select>
                </div>
              </div>

              {/* Bundled Offline Voice Pack */}
              <div className="rounded-xl border border-[#d9a441]/25 bg-[#1e1436] p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-[#f6d98a]">
                    <HardDrive className="h-4 w-4 text-[#d9a441]" />
                    <span>
                      {isEn
                        ? 'Built-in Offline Voices'
                        : 'صداهای همراه بازی'}
                    </span>
                  </div>
                  <span className="tabular-nums font-bold text-[#7fe8ff]">
                    {isEn
                      ? `${cacheStats.staticCount} / ${cacheStats.totalCount} clips included`
                      : `${formatNumber(cacheStats.staticCount, lang)} از ${formatNumber(cacheStats.totalCount, lang)} کلیپ داخل بازی`}
                  </span>
                </div>
                <p className="mt-2 leading-relaxed text-[#cbb894]">
                  {isEn
                    ? 'Available Persian narration and dialogue are bundled inside the game and play offline automatically. No separate voice download or JSON import is required.'
                    : 'صداهای فارسیِ آماده، همراه خود بازی نصب شده‌اند و به‌صورت خودکار و بدون اینترنت پخش می‌شوند؛ نیازی به دانلود جداگانه یا واردکردن فایل JSON نیست.'}
                </p>
                <p className="mt-2 rounded-lg bg-black/25 px-3 py-2 leading-relaxed text-[#ffe6a8]">
                  {isEn
                    ? 'This voice collection is still being completed. More character and story clips will be added in future game updates. Lines without a recorded clip continue to use the game’s fallback voice/subtitle behavior.'
                    : 'مجموعهٔ صداها هنوز کامل نشده است. صداهای باقی‌مانده در به‌روزرسانی‌های بعدی بازی اضافه می‌شوند. برای جمله‌هایی که هنوز صدای ضبط‌شده ندارند، زیرنویس و روش جایگزین پخش صدا همچنان فعال است.'}
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: DISPLAY & GRAPHICS */}
          {activeTab === 'display' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#d9a441]/20 bg-[#1c1333] p-4 space-y-3.5">
                <h3 className="text-xs font-bold text-[#f6d98a]">
                  {isEn ? 'Visual Quality & Resolution' : 'کیفیت و وضوح تصویر'}
                </h3>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="qualityPreset" className="text-xs sm:text-sm text-[#f5e6c4]">
                    {isEn ? 'Overall Graphics Quality' : 'سطح گرافیک کلی'}
                  </label>
                  <select
                    id="qualityPreset"
                    value={settings.q}
                    onChange={(e) => onApplyPreset(e.target.value as QualityPresetId)}
                    className="min-h-[38px] max-w-full rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-3 py-1.5 text-xs text-[#f6d98a]"
                  >
                    <option value="low">{isEn ? 'Low (Fastest on older devices)' : 'کم (سریع‌ترین روی دستگاه‌های ضعیف)'}</option>
                    <option value="med">{isEn ? 'Medium (Balanced)' : 'متوسط (متعادل)'}</option>
                    <option value="high">{isEn ? 'High (Recommended Default)' : 'بالا (پیش‌فرض پیشنهادی)'}</option>
                    <option value="ultra">{isEn ? 'Ultra (Maximum detail)' : 'فوق‌العاده (بیشترین جزئیات)'}</option>
                    <option value="custom">{isEn ? 'Custom' : 'سفارشی'}</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d9a441]/10 pt-3">
                  <label htmlFor="resSelect" className="text-xs sm:text-sm text-[#f5e6c4]">
                    {isEn ? 'Scene Render Resolution' : 'وضوح رندر صحنه'}
                  </label>
                  <select
                    id="resSelect"
                    value={settings.res}
                    onChange={(e) => onUpdate({ res: e.target.value, q: 'custom' })}
                    className="min-h-[38px] max-w-full rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-3 py-1.5 text-xs text-[#f6d98a]"
                  >
                    <option value="0.75">{isEn ? 'Low (Fast)' : 'کم (سریع)'}</option>
                    <option value="1">{isEn ? 'Normal (1×)' : 'عادی (۱×)'}</option>
                    <option value="auto">{isEn ? 'Auto (Matches display)' : 'خودکار (هماهنگ با نمایشگر)'}</option>
                    <option value="2">{isEn ? 'Crisp (2×)' : 'بسیار شفاف (۲×)'}</option>
                    <option value="3">{isEn ? 'Maximum (3×)' : 'حداکثر (۳×)'}</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d9a441]/10 pt-3">
                  <label htmlFor="partsSelect" className="text-xs sm:text-sm text-[#f5e6c4]">
                    {isEn ? 'Light, Fire & Snow Particles' : 'تراکم ذرات نور، آتش و برف'}
                  </label>
                  <select
                    id="partsSelect"
                    value={settings.parts}
                    onChange={(e) => onUpdate({ parts: e.target.value, q: 'custom' })}
                    className="min-h-[38px] max-w-full rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-3 py-1.5 text-xs text-[#f6d98a]"
                  >
                    <option value="0.5">{isEn ? 'Low' : 'کم'}</option>
                    <option value="1">{isEn ? 'Normal' : 'عادی'}</option>
                    <option value="1.5">{isEn ? 'High' : 'زیاد'}</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d9a441]/10 pt-3">
                  <label htmlFor="lightingModeSelect" className="text-xs sm:text-sm text-[#f5e6c4]">
                    {isEn ? 'Dynamic Environment Lighting' : 'نورپردازی پویای محیط (زمان روز)'}
                  </label>
                  <select
                    id="lightingModeSelect"
                    value={settings.lightingMode ?? 'auto_progress'}
                    onChange={(e) =>
                      onUpdate({ lightingMode: e.target.value as EnvironmentLightingMode })
                    }
                    className="min-h-[38px] max-w-full rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-3 py-1.5 text-xs text-[#f6d98a] sm:max-w-[235px]"
                  >
                    <option value="auto_progress">
                      {isEn ? 'Dynamic by Level Progress' : 'پویا بر اساس پیشرفت خوان'}
                    </option>
                    <option value="real_clock">
                      {isEn ? 'Sync with Local Time of Day' : 'هماهنگ با ساعت واقعی'}
                    </option>
                    <option value="sunrise">{isEn ? 'Golden Sunrise' : 'طلوع زرین'}</option>
                    <option value="noon">{isEn ? 'Bright High Noon' : 'نیمروز روشن'}</option>
                    <option value="sunset">{isEn ? 'Crimson Sunset' : 'غروب آتشین'}</option>
                    <option value="night">{isEn ? 'Starlit Night' : 'شب پرستاره'}</option>
                  </select>
                </div>
              </div>

              {/* HUD Opacity & Corner Position Customization */}
              {(() => {
                const hpPos = settings.hudHealthPos ?? 'top-left';
                const hpOpacity = Math.round((settings.hudHealthOpacity ?? 1) * 100);
                const bowPos = settings.hudBowPos ?? 'top-left';
                const bowOpacity = Math.round((settings.hudBowOpacity ?? 1) * 100);
                const cornerClasses = (pos: HudCornerPos, stacked: boolean) => {
                  switch (pos) {
                    case 'top-left':
                      return stacked ? 'left-2 top-11' : 'left-2 top-2';
                    case 'top-right':
                      return stacked ? 'right-2 top-11' : 'right-2 top-2';
                    case 'bottom-left':
                      return stacked ? 'left-2 bottom-11' : 'left-2 bottom-2';
                    case 'bottom-right':
                    default:
                      return stacked ? 'right-2 bottom-11' : 'right-2 bottom-2';
                  }
                };
                const bowStacked = bowPos === hpPos;

                return (
                  <div className="rounded-xl border border-[#d9a441]/25 bg-[#1c1333] p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-bold text-[#f6d98a]">
                          {isEn ? 'HUD Layout & Opacity' : 'چیدمان و شفافیت رابط کاربری (HUD)'}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-[#cbb894]">
                          {isEn
                            ? 'Customize the screen corner and opacity for health bars and bow ammo.'
                            : 'جایگاه و شفافیت نوار سلامت (قلب‌ها) و نشانگر کمان را به دلخواه تنظیم کنید.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdate({
                            hudHealthOpacity: 1,
                            hudHealthPos: 'top-left',
                            hudBowOpacity: 1,
                            hudBowPos: 'top-left',
                          })
                        }
                        className="flex items-center gap-1 rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-2.5 py-1 text-[11px] font-bold text-[#f6d98a] hover:bg-[#312154]"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>{isEn ? 'Reset Layout' : 'بازنشانی چیدمان'}</span>
                      </button>
                    </div>

                    {/* Live 16:9 Mini-Preview */}
                    <div
                      dir="ltr"
                      className="relative aspect-video w-full max-w-[340px] mx-auto overflow-hidden rounded-lg border border-[#d9a441]/30 bg-gradient-to-b from-[#110b22] via-[#1a1132] to-[#0b0716]"
                    >
                      <div className="absolute inset-x-0 bottom-0 h-2 bg-[#2b1d45]/80" />
                      <div className="absolute bottom-1.5 left-1/2 h-1.5 w-24 -translate-x-1/2 rounded-sm border border-[#f2c14e]/40 bg-black/60" />

                      <div
                        style={{ opacity: hpOpacity / 100 }}
                        className={`absolute flex flex-col gap-0.5 rounded border border-[#f2c14e]/55 bg-black/55 px-1.5 py-1 transition-all duration-150 ${cornerClasses(
                          hpPos,
                          false
                        )}`}
                      >
                        <div className="flex items-center gap-0.5 text-[8px] text-[#ff5c72]">
                          <span>♥</span>
                          <span>♥</span>
                          <span>♥</span>
                          <span>♥</span>
                          <span>♥</span>
                        </div>
                        <div className="h-1 w-12 rounded-xs bg-[#4f8bff]" />
                        <div className="h-1 w-9 rounded-xs bg-[#b86bff]" />
                      </div>

                      <div
                        style={{ opacity: bowOpacity / 100 }}
                        className={`absolute flex items-center gap-1 rounded border border-[#7fe8ff]/60 bg-[#0e192c]/80 px-1.5 py-0.5 text-[9px] font-bold text-[#fff3c4] transition-all duration-150 ${cornerClasses(
                          bowPos,
                          bowStacked
                        )}`}
                      >
                        <Crosshair className="h-2.5 w-2.5 text-[#7fe8ff]" />
                        <span>{isEn ? 'Arrows: 8' : 'تیر: ۸'}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {/* Health HUD Controls */}
                      <div className="rounded-lg border border-[#d9a441]/15 bg-[#150e28] p-3 space-y-2.5">
                        <div className="flex items-center justify-between text-xs font-bold text-[#ff9baa]">
                          <span className="flex items-center gap-1.5">
                            <Heart className="h-3.5 w-3.5" />
                            <span>{isEn ? 'Health & Energy Bar' : 'نوار سلامت و نیرو'}</span>
                          </span>
                          <span className="tabular-nums text-[#f6d98a]">
                            {formatNumber(hpOpacity, lang)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={25}
                          max={100}
                          step={5}
                          value={hpOpacity}
                          onChange={(e) =>
                            onUpdate({ hudHealthOpacity: Number(e.target.value) / 100 })
                          }
                          aria-label={isEn ? 'Health HUD opacity' : 'شفافیت نوار سلامت'}
                          className="w-full accent-[#d9a441]"
                        />
                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                          {HUD_CORNER_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => onUpdate({ hudHealthPos: opt.value })}
                              className={`rounded-md px-2 py-1.5 text-[11px] font-bold transition-colors ${
                                hpPos === opt.value
                                  ? 'bg-[#d9a441] text-[#170e28]'
                                  : 'border border-[#d9a441]/25 bg-[#20153a] text-[#cbb894] hover:text-[#f6d98a]'
                              }`}
                            >
                              {isEn ? opt.labelEn : opt.labelFa}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Bow HUD Controls */}
                      <div className="rounded-lg border border-[#7fe8ff]/20 bg-[#150e28] p-3 space-y-2.5">
                        <div className="flex items-center justify-between text-xs font-bold text-[#9ceeff]">
                          <span className="flex items-center gap-1.5">
                            <Crosshair className="h-3.5 w-3.5" />
                            <span>{isEn ? 'Bow & Arrow Counter' : 'نشانگر کمان و تیر'}</span>
                          </span>
                          <span className="tabular-nums text-[#f6d98a]">
                            {formatNumber(bowOpacity, lang)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={25}
                          max={100}
                          step={5}
                          value={bowOpacity}
                          onChange={(e) =>
                            onUpdate({ hudBowOpacity: Number(e.target.value) / 100 })
                          }
                          aria-label={isEn ? 'Bow HUD opacity' : 'شفافیت نشانگر کمان'}
                          className="w-full accent-[#7fe8ff]"
                        />
                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                          {HUD_CORNER_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => onUpdate({ hudBowPos: opt.value })}
                              className={`rounded-md px-2 py-1.5 text-[11px] font-bold transition-colors ${
                                bowPos === opt.value
                                  ? 'bg-[#7fe8ff] text-[#0c1626]'
                                  : 'border border-[#7fe8ff]/20 bg-[#20153a] text-[#cbb894] hover:text-[#c7f5ff]'
                              }`}
                            >
                              {isEn ? opt.labelEn : opt.labelFa}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Dedicated Cinematic Post-Processing Card */}
              {(() => {
                const postEnabled = (settings.postProcess ?? 1) !== 0;
                const bloomPct = Math.round((settings.bloomIntensity ?? (settings.bloom ? 0.85 : 0)) * 100);
                const chromPct = Math.round((settings.chromaticIntensity ?? 0.35) * 100);
                const grainPct = Math.round((settings.grainIntensity ?? (settings.grain ? 0.5 : 0)) * 100);

                return (
                  <div className="rounded-xl border border-[#d9a441]/30 bg-[#1c1333] p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h3 className="text-xs font-bold text-[#f6d98a]">
                          {isEn ? 'Cinematic Post-Processing' : 'پس‌پردازش سینمایی تصویر'}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-[#cbb894]">
                          {isEn
                            ? 'Master toggle and fine intensity controls for Bloom, Chromatic Aberration, and Film Grain.'
                            : 'کلید یکپارچه و تنظیم دقیق شدت بلوم، خطای رنگی عدسی (Chromatic Aberration) و بافت فیلم.'}
                        </p>
                      </div>
                      <label className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-[#d9a441]/35 bg-[#251842] px-3 py-1.5 text-xs font-bold text-[#ffe27a]">
                        <span>{postEnabled ? (isEn ? 'Enabled' : 'فعال') : isEn ? 'Off' : 'خاموش'}</span>
                        <input
                          type="checkbox"
                          checked={postEnabled}
                          onChange={(e) => {
                            const on = e.target.checked;
                            onUpdate({
                              postProcess: on ? 1 : 0,
                              bloom: on ? 1 : 0,
                              grain: on ? 1 : 0,
                              grade: on ? 1 : 0,
                              vig: on ? 1 : 0,
                              q: 'custom',
                            });
                          }}
                          className="h-4 w-4 accent-[#d9a441]"
                        />
                      </label>
                    </div>

                    <div
                      className={`grid grid-cols-1 gap-3 border-t border-[#d9a441]/15 pt-3 sm:grid-cols-3 ${
                        postEnabled ? '' : 'pointer-events-none opacity-45'
                      }`}
                    >
                      <div className="rounded-lg border border-[#d9a441]/15 bg-[#150e28] p-3 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-[#ffe28a]">{isEn ? 'Bloom' : 'درخشش (Bloom)'}</span>
                          <span className="tabular-nums text-[#e7d7b4]">{formatNumber(bloomPct, lang)}٪</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          disabled={!postEnabled}
                          value={bloomPct}
                          onChange={(e) => {
                            const v = Number(e.target.value) / 100;
                            onUpdate({ bloomIntensity: v, bloom: v > 0 ? 1 : 0, q: 'custom' });
                          }}
                          aria-label={isEn ? 'Bloom intensity' : 'شدت بلوم'}
                          className="w-full accent-[#f2c14e]"
                        />
                      </div>

                      <div className="rounded-lg border border-[#d9a441]/15 bg-[#150e28] p-3 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-[#7fe8ff]">
                            {isEn ? 'Chromatic Aberration' : 'پراکندگی رنگی عدسی'}
                          </span>
                          <span className="tabular-nums text-[#e7d7b4]">{formatNumber(chromPct, lang)}٪</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          disabled={!postEnabled}
                          value={chromPct}
                          onChange={(e) =>
                            onUpdate({ chromaticIntensity: Number(e.target.value) / 100, q: 'custom' })
                          }
                          aria-label={isEn ? 'Chromatic aberration intensity' : 'شدت پراکندگی رنگی'}
                          className="w-full accent-[#7fe8ff]"
                        />
                      </div>

                      <div className="rounded-lg border border-[#d9a441]/15 bg-[#150e28] p-3 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-[#d7b8ff]">{isEn ? 'Film Grain' : 'بافت دانه فیلم'}</span>
                          <span className="tabular-nums text-[#e7d7b4]">{formatNumber(grainPct, lang)}٪</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          disabled={!postEnabled}
                          value={grainPct}
                          onChange={(e) => {
                            const v = Number(e.target.value) / 100;
                            onUpdate({ grainIntensity: v, grain: v > 0 ? 1 : 0, q: 'custom' });
                          }}
                          aria-label={isEn ? 'Film grain intensity' : 'شدت بافت فیلم'}
                          className="w-full accent-[#d7b8ff]"
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="rounded-xl border border-[#d9a441]/20 bg-[#1c1333] p-4">
                <h3 className="mb-2 text-xs font-bold text-[#f6d98a]">
                  {isEn ? 'Visual & Cinematic Effects' : 'جلوه‌های بصری و سینمایی'}
                </h3>
                <div className="divide-y divide-[#d9a441]/10">
                  {DISPLAY_TOGGLES.map((item) => (
                    <label
                      key={String(item.key)}
                      className="flex cursor-pointer items-center justify-between gap-4 py-2.5 text-xs sm:text-sm"
                    >
                      <span className="text-[#e7d7b4]">{isEn ? item.labelEn : item.labelFa}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(settings[item.key])}
                        onChange={(e) =>
                          onUpdate({
                            [item.key]: e.target.checked ? 1 : 0,
                            ...(item.isQuality ? { q: 'custom' } : {}),
                          })
                        }
                        className="h-4 w-4 accent-[#d9a441]"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: KEYBINDS & CONTROLS GUIDE */}
          {activeTab === 'controls' && (
            <div className="space-y-4">
              {keybindGroups.map((grp) => (
                <div
                  key={grp.title}
                  className="rounded-xl border border-[#d9a441]/20 bg-[#1c1333] p-4"
                >
                  <h3 className={`mb-2.5 text-xs font-extrabold sm:text-sm ${grp.accent}`}>
                    {grp.title}
                  </h3>
                  <div className="divide-y divide-[#d9a441]/10">
                    {grp.rows.map((row) => (
                      <div
                        key={row.action}
                        className="flex flex-wrap items-center justify-between gap-2 py-2"
                      >
                        <div>
                          <p className="text-xs font-semibold text-[#f5e6c4]">{row.action}</p>
                          {row.note && (
                            <p className="text-[11px] text-[#a89878]">{row.note}</p>
                          )}
                        </div>
                        <div dir="ltr" className="flex flex-wrap items-center gap-1.5">
                          {row.keys.map((k) => (
                            <kbd
                              key={k}
                              className="rounded-md border border-[#d9a441]/35 bg-[#120b22] px-2 py-0.5 text-[11px] font-bold text-[#ffe6a8] shadow-inner"
                            >
                              {k}
                            </kbd>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              <div className="rounded-xl border border-[#7fe8ff]/25 bg-[#141a33] p-4 text-xs leading-relaxed text-[#cfe7f5]">
                <p className="font-bold text-[#7fe8ff]">
                  {isEn ? 'Mobile & Tablet Touch Controls' : 'کنترل‌های لمسی موبایل و تبلت'}
                </p>
                <p className="mt-1 text-[#b7cde0]">
                  {isEn
                    ? 'A semi-transparent 4-way D-pad on the left handles Left/Right movement, Down to Crouch (or Down + Jump to drop through platforms), and Up to Stand up or climb. Right-hand icon buttons control Jump, Attack, Shield/Parry, Dash, Simurgh Surge, Weapon Swap, and slide-to-aim Bow.'
                    : 'صفحه‌کلید چهارجهتهٔ نیمه‌شفاف در سمت چپ برای حرکت چپ و راست، نشستن (کلید پایین)، بلند شدن (کلید بالا) و نزول از سکو (پایین + پرش) طراحی شده است. دکمه‌های آیکون‌دار سمت راست نیز پرش، ضربه، سپر، دَش، فرّ سیمرغ، تعویض سلاح و نشانه‌گیری کمان را کنترل می‌کنند.'}
                </p>
              </div>
            </div>
          )}

          {/* TAB 4: GAMEPLAY, SAVE, LOAD & FULL RESET */}
          {activeTab === 'game' && (
            <div className="space-y-4">
              {/* Save & Load Slot Management */}
              <div className="rounded-xl border border-[#d9a441]/25 bg-[#1d1435] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-[#f6d98a] sm:text-sm">
                    {isEn ? 'Save & Load Campaign Progress' : 'ذخیره و بارگذاری پیشرفت بازی'}
                  </h3>
                  {saveSummary.exists && formattedSaveDate && (
                    <span className="text-[11px] text-[#7fe8ff]">
                      {isEn ? `Last saved: ${formattedSaveDate}` : `آخرین ذخیره: ${formattedSaveDate}`}
                    </span>
                  )}
                </div>

                <div className="mt-2.5 rounded-lg border border-[#d9a441]/15 bg-[#140d26] p-3 text-xs text-[#dfd1b2]">
                  {saveSummary.exists ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-[#ffe6a8]">
                          {isEn
                            ? `Saved Stage: ${saveSummary.levelName} (${saveSummary.progressPct}% complete)`
                            : `خوان ذخیره شده: ${saveSummary.levelName} (${formatNumber(saveSummary.progressPct, lang)}٪ مسیر)`}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#cbb894]">
                          {isEn
                            ? `Ancient Shards: ${saveSummary.shards} · Weapon Tier: ${saveSummary.weaponTier + 1} · Hero Lv.: ${saveSummary.heroLevel ?? 1}`
                            : `قطعات باستانی: ${formatNumber(saveSummary.shards, lang)} · سطح سلاح: ${formatNumber(saveSummary.weaponTier + 1, lang)} · سطح رزمنده: ${formatNumber(saveSummary.heroLevel ?? 1, lang)}`}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[#cbb894]">
                      {isEn
                        ? 'Save braziers are limited per stage (1–2 mid-stage checkpoints). After defeat, you can watch a 10-second break ad to resume from your last checkpoint or restart.'
                        : 'نقاط ذخیره در هر خوان محدود شده‌اند (۱ تا ۲ آتشدان میانی). پس از شکست در نبرد، با تماشای یک آگهی ۱۰ ثانیه‌ای می‌توانید از آخرین ذخیره بازگردید یا نبرد را از نو آغاز کنید.'}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleManualSave}
                    disabled={!canSaveCurrentRun}
                    className="flex items-center gap-1.5 rounded-lg bg-[#d9a441] px-4 py-2 text-xs font-bold text-[#170e28] transition-colors hover:bg-[#eab956] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Save Game' : 'ذخیرهٔ بازی'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleManualLoad}
                    disabled={!saveSummary.exists}
                    className="flex items-center gap-1.5 rounded-lg border border-[#7fe8ff]/40 bg-[#1a2944] px-4 py-2 text-xs font-bold text-[#c7f5ff] transition-colors hover:bg-[#24395e] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Load Last Save' : 'بارگذاری آخرین ذخیره'}</span>
                  </button>
                </div>

                {saveMessage && (
                  <p className="mt-2.5 rounded-lg bg-black/25 px-3 py-1.5 text-xs text-[#9ef7c8]">
                    {saveMessage}
                  </p>
                )}
              </div>

              {/* Gameplay & Difficulty */}
              <div className="rounded-xl border border-[#d9a441]/20 bg-[#1c1333] p-4 space-y-3">
                <h3 className="text-xs font-bold text-[#f6d98a]">
                  {isEn ? 'Gameplay & Combat Challenge' : 'تنظیمات گیم‌پلی و کنترل'}
                </h3>

                {/* Difficulty Mode Selector (Beginner vs Advanced) */}
                <div className="rounded-lg border border-[#d9a441]/25 bg-[#140d26] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-[#f5e6c4] sm:text-sm">
                        {isEn ? 'Combat Difficulty' : 'درجهٔ سختی نبرد'}
                      </span>
                      <p className="mt-0.5 text-[11px] text-[#cbb894]">
                        {isEn
                          ? 'Choose between a balanced adventure or a demanding challenge with smarter AI and bonus XP/score.'
                          : 'بین تجربهٔ متعادل و همراه با فرصت واکنش یا نبرد سخت با دشمنان باهوش‌تر و امتیاز بیشتر انتخاب کنید.'}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onUpdate({ difficulty: 'beginner' })}
                      className={`flex min-h-[44px] flex-col items-start rounded-lg border px-3.5 py-2.5 text-start transition-colors ${
                        (settings.difficulty ?? 'beginner') === 'beginner'
                          ? 'border-[#7fe8a8] bg-[#142d26] text-[#eafff4]'
                          : 'border-[#d9a441]/20 bg-[#1b1230] text-[#cbb894] hover:bg-[#24193f]'
                      }`}
                    >
                      <span className="text-xs font-extrabold text-[#7fe8a8] sm:text-sm">
                        {isEn ? 'Beginner Mode' : 'حالت مبتدی'}
                      </span>
                      <span className="mt-0.5 text-[11px] leading-4 text-[#d8eadf]/90">
                        {isEn
                          ? 'Balanced enemies & bosses, longer parry timing window, and clearer attack telegraphs.'
                          : 'دشمنان و باس‌های متعادل‌تر، پنجرهٔ دفع طولانی‌تر و هشدار حملهٔ آهسته‌تر'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onUpdate({ difficulty: 'advanced' })}
                      className={`flex min-h-[44px] flex-col items-start rounded-lg border px-3.5 py-2.5 text-start transition-colors ${
                        settings.difficulty === 'advanced'
                          ? 'border-[#ff8e53] bg-[#301622] text-[#fff1ea]'
                          : 'border-[#d9a441]/20 bg-[#1b1230] text-[#cbb894] hover:bg-[#24193f]'
                      }`}
                    >
                      <span className="text-xs font-extrabold text-[#ff9f6a] sm:text-sm">
                        {isEn ? 'Advanced (Challenging)' : 'حالت پیشرفته (چالش‌برانگیز)'}
                      </span>
                      <span className="mt-0.5 text-[11px] leading-4 text-[#f0d3c7]/90">
                        {isEn
                          ? 'Stronger enemies & bosses with swift combos, heavier strikes, and +25% XP & score.'
                          : 'دشمنان و باس‌های قدرتمندتر با الگوهای ترکیبی سریع، ضربات سنگین‌تر و +۲۵٪ تجربه و امتیاز'}
                      </span>
                    </button>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-4 py-1 text-xs sm:text-sm">
                  <span className="text-[#e7d7b4]">
                    {isEn ? 'Show cinematic intro on new start' : 'نمایش مقدمهٔ سینمایی هنگام شروع بازی'}
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.intro)}
                    onChange={(e) => onUpdate({ intro: e.target.checked ? 1 : 0 })}
                    className="h-4 w-4 accent-[#d9a441]"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d9a441]/10 pt-3">
                  <label htmlFor="touchModeSelect" className="text-xs sm:text-sm text-[#f5e6c4]">
                    {isEn ? 'On-Screen Touch Controls' : 'نمایش دکمه‌های لمسی روی صفحه'}
                  </label>
                  <select
                    id="touchModeSelect"
                    value={settings.touchMode ?? 'auto'}
                    onChange={(e) => onUpdate({ touchMode: e.target.value as 'auto' | 'on' | 'off' })}
                    className="min-h-[38px] max-w-full rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-3 py-1.5 text-xs text-[#f6d98a]"
                  >
                    <option value="auto">
                      {isEn ? 'Auto (Mobile & Touch Screens)' : 'خودکار (موبایل و نمایشگر لمسی)'}
                    </option>
                    <option value="on">{isEn ? 'Always On' : 'همیشه روشن'}</option>
                    <option value="off">{isEn ? 'Off' : 'خاموش'}</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onReplayIntro}
                    className="rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-3.5 py-2 text-xs font-bold text-[#f6d98a] transition-colors hover:bg-[#312154]"
                  >
                    {isEn ? 'Replay Cinematic Intro' : 'پخش مجدد مقدمهٔ سینمایی'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('controls')}
                    className="flex items-center gap-1.5 rounded-lg border border-[#7fe8ff]/35 bg-[#152440] px-3.5 py-2 text-xs font-bold text-[#9ceeff] transition-colors hover:bg-[#1e345c]"
                  >
                    <Keyboard className="h-3.5 w-3.5" />
                    <span>{isEn ? 'View Full Controls Guide' : 'مشاهدهٔ راهنمای کامل کلیدها'}</span>
                  </button>
                </div>
              </div>

              {/* Full Game Reset Section */}
              <div className="rounded-xl border border-[#e05252]/35 bg-[#25101e] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold text-[#ff9f9f] sm:text-sm">
                      {isEn ? 'Reset Game & Start Fresh' : 'بازنشانی بازی و شروع از ابتدا (Reset Game)'}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#dfc0c5]">
                      {isEn
                        ? 'A full reset erases unlocked stages, forged weapon tiers, ancient shards, solved puzzles, and previous saves.'
                        : 'با بازنشانی کامل، تمام مراحل، سلاح‌های ارتقایافته، قطعات باستانی، معماهای حل‌شده و ذخیرهٔ قبلی پاک شده و بازی به حالت نخست بازمی‌گردد.'}
                    </p>
                  </div>
                </div>

                {!confirmResetOpen ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetOpen(true)}
                    className="mt-3 flex items-center gap-1.5 rounded-lg border border-[#e05252]/50 bg-[#3a1626] px-4 py-2 text-xs font-bold text-[#ffb4b4] transition-colors hover:bg-[#4e1d32]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Full Reset & Start Over' : 'ریست کامل بازی و شروع از نو'}</span>
                  </button>
                ) : (
                  <div className="mt-3 rounded-lg border border-[#ff6b6b]/50 bg-[#1a0a14] p-3.5 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#ffb4b4]">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-[#ff6b6b]" />
                      <span>
                        {isEn
                          ? 'Are you sure you want to reset all game progress?'
                          : 'آیا مطمئن هستید که می‌خواهید کل بازی به حالت اولیه بازگردد؟'}
                      </span>
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 text-xs text-[#e7d7b4]">
                      <input
                        type="checkbox"
                        checked={resetSettingsToo}
                        onChange={(e) => setResetSettingsToo(e.target.checked)}
                        className="h-4 w-4 accent-[#ff6b6b]"
                      />
                      <span>
                        {isEn
                          ? 'Also reset audio & display settings to defaults'
                          : 'تنظیمات صدا و تصویر نیز به حالت پیش‌فرض بازنشانی شوند'}
                      </span>
                    </label>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleConfirmReset}
                        className="rounded-lg bg-[#d63e4a] px-4 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#eb4b57]"
                      >
                        {isEn ? 'Confirm Full Reset' : 'تأیید و بازنشانی کامل'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetOpen(false)}
                        className="rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-3.5 py-1.5 text-xs font-medium text-[#e7d7b4] hover:bg-[#312154]"
                      >
                        {isEn ? 'Cancel' : 'انصراف'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          </div>
        </div>

        {/* Desktop Footer (Hidden in Mobile Landscape since Resume is in top bar) */}
        {!isMobileLandscape && (
          <div className="flex items-center justify-end gap-3 border-t border-[#d9a441]/15 bg-[#120b22] px-6 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#d9a441] px-5 py-2 text-xs font-bold text-[#170e28] transition-colors hover:bg-[#eab956]"
            >
              {isEn ? 'Return to Game' : 'بازگشت به بازی'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
