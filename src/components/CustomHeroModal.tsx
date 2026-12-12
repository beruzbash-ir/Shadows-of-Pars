import React, { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, RotateCcw, Sparkles, UserCheck, Wand2, X } from 'lucide-react';
import {
  normalizeCustomHeroProfile,
  prepareHeroImageUpload,
} from '../game/customHero';
import type { CustomHeroProfile } from '../game/types';
import { useLanguage } from '../i18n';

interface CustomHeroModalProps {
  open: boolean;
  activeHero: CustomHeroProfile | null;
  onApplyHero: (profile: CustomHeroProfile | null) => void;
  onClose: () => void;
}

function drawCustomHeroCanvasPreview(
  canvas: HTMLCanvasElement,
  profile: CustomHeroProfile | null,
  tick: number,
  pose: 'idle' | 'run' | 'attack'
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Studio backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#130b24');
  bg.addColorStop(0.65, '#1e1238');
  bg.addColorStop(1, '#0b0716');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const auraCol = profile?.auraColor ?? '#f7c85c';
  const radial = ctx.createRadialGradient(w * 0.5, h * 0.52, 10, w * 0.5, h * 0.52, w * 0.45);
  radial.addColorStop(0, `${auraCol}44`);
  radial.addColorStop(0.6, `${auraCol}15`);
  radial.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, w, h);

  // Pedestal floor
  ctx.fillStyle = '#251942';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.84, 72, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = profile?.accentColor ?? '#d9a441';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const primary = profile?.primaryColor ?? '#2a1d3d';
  const secondary = profile?.secondaryColor ?? '#5a1874';
  const accent = profile?.accentColor ?? '#e8b84b';
  const skin = profile?.skinColor ?? '#dca97e';
  const hair = profile?.hairColor ?? '#261816';
  const cape = profile?.capeColor ?? '#5a1874';
  const eye = profile?.eyeColor ?? '#ffe6a3';
  const blade = profile?.bladeColor ?? '#e4ecf7';
  const headgear = profile?.headgear ?? 'none';
  const armorStyle = profile?.armorStyle ?? 'lamellar';
  const capeStyle = profile?.capeStyle ?? 'royal';
  const beardStyle = profile?.beardStyle ?? 'none';
  const hasPlume = profile ? profile.hasPlume : false;

  const bob = pose === 'run' ? Math.abs(Math.sin(tick * 0.16)) * -5 : Math.sin(tick * 0.06) * 2;
  const stride = pose === 'run' ? Math.sin(tick * 0.16) * 14 : 0;
  const slashAngle = pose === 'attack' ? Math.sin(tick * 0.2) * 1.15 - 0.3 : -0.35 + Math.sin(tick * 0.05) * 0.08;

  ctx.save();
  ctx.translate(w * 0.5, h * 0.82 + bob);
  ctx.scale(2.15, 2.15);

  // Cape
  if (capeStyle !== 'none') {
    ctx.fillStyle = cape;
    ctx.beginPath();
    ctx.moveTo(-4, -36);
    const sway = Math.sin(tick * 0.09) * 5 + (pose === 'run' ? -10 : 0);
    if (capeStyle === 'scarf') {
      ctx.quadraticCurveTo(-18 + sway, -32, -32 + sway, -24);
      ctx.lineTo(-28 + sway, -18);
      ctx.quadraticCurveTo(-14 + sway, -25, -4, -30);
    } else {
      ctx.quadraticCurveTo(-17 + sway, -20, -22 + sway, -2);
      ctx.lineTo(-6 + sway * 0.4, -3);
      ctx.closePath();
    }
    ctx.fill();
    if (capeStyle === 'leopard') {
      ctx.fillStyle = accent;
      ctx.fillRect(-13 + sway * 0.5, -24, 3, 3);
      ctx.fillRect(-16 + sway * 0.7, -14, 3, 3);
    }
  }

  // Legs & boots
  ctx.fillStyle = secondary;
  ctx.fillRect(-7 + stride * 0.35, -18, 6, 17);
  ctx.fillRect(1 - stride * 0.35, -18, 6, 17);
  ctx.fillStyle = '#1b1428';
  ctx.fillRect(-8 + stride * 0.35, -5, 7, 5);
  ctx.fillRect(1 - stride * 0.35, -5, 7, 5);
  ctx.fillStyle = accent;
  ctx.fillRect(-7 + stride * 0.35, -8, 6, 2);
  ctx.fillRect(1 - stride * 0.35, -8, 6, 2);

  // Torso / Tunic / Armor
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.roundRect(-9, -38, 18, 22, 3);
  ctx.fill();

  if (armorStyle === 'lamellar' || armorStyle === 'royal') {
    ctx.fillStyle = accent;
    ctx.fillRect(-8, -36, 16, 2.5);
    ctx.fillRect(-7, -30, 14, 1.8);
    ctx.fillRect(-7, -25, 14, 1.8);
    // Golden pectoral Phoenix crest (or amethyst medallion)
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, -35);
    ctx.lineTo(5, -33);
    ctx.lineTo(2, -30);
    ctx.lineTo(0, -27);
    ctx.lineTo(-2, -30);
    ctx.lineTo(-5, -33);
    ctx.closePath();
    ctx.fill();
  } else if (armorStyle === 'robes') {
    ctx.fillStyle = secondary;
    ctx.fillRect(-3, -37, 6, 20);
    ctx.fillStyle = accent;
    ctx.fillRect(-9, -22, 18, 3);
  } else {
    // Shadow
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-7, -37);
    ctx.lineTo(7, -21);
    ctx.stroke();
  }

  // Belt
  ctx.fillStyle = accent;
  ctx.fillRect(-9, -20, 18, 3);

  // Head
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -45, 7.2, 0, Math.PI * 2);
  ctx.fill();

  // Beard
  if (beardStyle !== 'none') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-5, -42);
    ctx.quadraticCurveTo(0, beardStyle === 'royal' ? -33 : -36, 5, -42);
    ctx.lineTo(4, -40);
    ctx.lineTo(-4, -40);
    ctx.closePath();
    ctx.fill();
  }

  // Eyes
  ctx.fillStyle = eye;
  ctx.fillRect(2, -46, 3, 2);

  // Headgear
  if (headgear === 'helmet') {
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.arc(0, -47, 8, Math.PI, 0);
    ctx.lineTo(7, -43);
    ctx.lineTo(3, -43);
    ctx.lineTo(2, -47);
    ctx.lineTo(-7, -43);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-8, -48, 16, 2);
    if (hasPlume) {
      ctx.fillStyle = cape;
      ctx.beginPath();
      ctx.moveTo(-1, -55);
      ctx.quadraticCurveTo(-12, -62, -14, -48);
      ctx.quadraticCurveTo(-7, -50, 1, -53);
      ctx.fill();
    }
  } else if (headgear === 'hood') {
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(0, -46, 8.6, Math.PI * 0.85, Math.PI * 0.1);
    ctx.lineTo(-8, -38);
    ctx.closePath();
    ctx.fill();
  } else if (headgear === 'crown') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -47, 7.6, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-6, -50);
    ctx.lineTo(-4, -57);
    ctx.lineTo(-1, -52);
    ctx.lineTo(1, -58);
    ctx.lineTo(4, -52);
    ctx.lineTo(6, -57);
    ctx.lineTo(6, -50);
    ctx.closePath();
    ctx.fill();
  } else if (headgear === 'turban') {
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.ellipse(0, -50, 9.5, 5.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(3, -51, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (headgear === 'mask') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -47, 7.8, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = secondary;
    ctx.fillRect(-5, -45, 11, 5);
    ctx.fillStyle = eye;
    ctx.fillRect(2, -46, 3.2, 2);
  } else {
    // Hair
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(-1, -48, 8.2, Math.PI * 0.85, 0.15);
    ctx.lineTo(-8, -42);
    ctx.closePath();
    ctx.fill();
  }

  // Sword arm
  ctx.save();
  ctx.translate(6, -32);
  ctx.rotate(slashAngle);
  ctx.fillStyle = secondary;
  ctx.fillRect(-3, -2.5, 5, 4);
  ctx.fillStyle = accent;
  ctx.fillRect(1, -5, 2.5, 10);
  ctx.fillStyle = blade;
  ctx.beginPath();
  ctx.moveTo(3.5, -2.2);
  ctx.lineTo(28, -1.6);
  ctx.lineTo(31.5, 0);
  ctx.lineTo(28, 1.6);
  ctx.lineTo(3.5, 2.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = auraCol;
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export const CustomHeroModal: React.FC<CustomHeroModalProps> = ({
  open,
  activeHero,
  onApplyHero,
  onClose,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';

  const [preferredName, setPreferredName] = useState(activeHero?.nameEn || '');
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string>(activeHero?.portraitDataUrl || '');
  const [uploadPayload, setUploadPayload] = useState<{
    base64: string;
    mimeType: string;
    portraitDataUrl: string;
  } | null>(null);
  const [draftProfile, setDraftProfile] = useState<CustomHeroProfile | null>(activeHero);
  const [pose, setPose] = useState<'idle' | 'run' | 'attack'>('idle');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (open) {
      setDraftProfile(activeHero);
      setUploadPreviewUrl(activeHero?.portraitDataUrl || '');
      setPreferredName(isEn ? activeHero?.nameEn || '' : activeHero?.nameFa || '');
      setErrorMsg('');
    }
  }, [open, activeHero, isEn]);

  useEffect(() => {
    if (!open) return;
    let raf = 0;
    let tick = 0;
    const renderLoop = () => {
      tick += 1;
      if (previewCanvasRef.current) {
        drawCustomHeroCanvasPreview(previewCanvasRef.current, draftProfile, tick, pose);
      }
      raf = requestAnimationFrame(renderLoop);
    };
    raf = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(raf);
  }, [open, draftProfile, pose]);

  if (!open) return null;

  const handleFilePick = async (file: File) => {
    setErrorMsg('');
    try {
      const prepared = await prepareHeroImageUpload(file);
      setUploadPayload(prepared);
      setUploadPreviewUrl(prepared.portraitDataUrl);
    } catch {
      setErrorMsg(
        isEn
          ? 'Could not read that image. Please choose a valid PNG, JPG, or WebP picture.'
          : 'خواندن این تصویر ممکن نشد. لطفاً یک فایل معتبر PNG، JPG یا WebP انتخاب کنید.'
      );
    }
  };

  const handleGenerateWithAi = async () => {
    if (!uploadPayload) {
      setErrorMsg(
        isEn
          ? 'Upload a character image first so Gemini can forge your hero.'
          : 'ابتدا تصویر کارکتر دلخواه خود را بارگذاری کنید تا هوش مصنوعی قهرمان شما را بسازد.'
      );
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/character/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: uploadPayload.base64,
          mimeType: uploadPayload.mimeType,
          preferredName: preferredName.trim(),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        profile?: unknown;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.profile) {
        throw new Error(
          data.error ||
            (isEn
              ? 'Failed to analyze character image.'
              : 'تحلیل تصویر کارکتر انجام نشد.')
        );
      }
      const normalized = normalizeCustomHeroProfile(data.profile, uploadPayload.portraitDataUrl);
      if (!normalized) {
        throw new Error(isEn ? 'Invalid AI hero specification.' : 'خروجی نامعتبر از مدل هوش مصنوعی.');
      }
      setDraftProfile(normalized);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Network or AI service error while building custom hero.'
            : 'خطا در ارتباط با سرویس هوش مصنوعی.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    onApplyHero(draftProfile);
    onClose();
  };

  const handleRestoreDefault = () => {
    setDraftProfile(null);
    setUploadPayload(null);
    setUploadPreviewUrl('');
    onApplyHero(null);
    onClose();
  };

  const swatches = draftProfile
    ? [
        { label: isEn ? 'Primary' : 'اصلی', color: draftProfile.primaryColor },
        { label: isEn ? 'Armor' : 'زره', color: draftProfile.secondaryColor },
        { label: isEn ? 'Trim' : 'طلاکوب', color: draftProfile.accentColor },
        { label: isEn ? 'Cape' : 'شنل', color: draftProfile.capeColor },
        { label: isEn ? 'Aura' : 'هاله', color: draftProfile.auraColor },
      ]
    : [];

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06030f]/82 p-3 backdrop-blur-md sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEn ? 'Custom Hero Studio' : 'کارگاه قهرمان سفارشی'}
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#d9a441]/45 bg-[#120b22] text-[#f5e6c4] shadow-[0_32px_95px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#d9a441]/25 bg-gradient-to-l from-[#221442] via-[#170f2e] to-[#120b22] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#7fe8ff]/45 bg-[#162744] text-[#9ceeff]">
              <Wand2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#ffe28a] sm:text-lg">
                {isEn ? 'Custom Hero AI Studio (2D & 3D)' : 'کارگاه ساخت قهرمان سفارشی با هوش مصنوعی'}
              </h2>
              <p className="text-[11px] text-[#cbb894] sm:text-xs">
                {isEn
                  ? 'Upload any character image — AI extracts silhouette, armor & palette for both 2D gameplay and 3D halls.'
                  : 'تصویر کارکتر دلخواهتان را آپلود کنید تا هوش مصنوعی آن را به قهرمان دوبعدی و سه‌بعدی بازی تبدیل کند.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close Custom Hero Studio' : 'بستن'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#d9a441]/30 bg-[#1e1438] text-[#cbb894] hover:bg-[#2d1e52] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-12">
          {/* Left: Upload & AI Controls */}
          <div className="space-y-4 md:col-span-6">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) void handleFilePick(dropped);
              }}
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-[#d9a441]/40 bg-[#19102f] p-5 text-center transition-colors hover:border-[#7fe8ff]/70 hover:bg-[#21153e]"
            >
              {uploadPreviewUrl ? (
                <img
                  src={uploadPreviewUrl}
                  alt={isEn ? 'Uploaded character reference' : 'تصویر مرجع کارکتر'}
                  className="h-36 w-36 rounded-xl border border-[#d9a441]/50 object-cover shadow-lg"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#d9a441]/35 bg-[#251844] text-[#f6d98a]">
                  <ImagePlus className="h-7 w-7" />
                </div>
              )}
              <div>
                <p className="text-xs font-bold text-[#ffe28a] sm:text-sm">
                  {uploadPreviewUrl
                    ? isEn
                      ? 'Click or drop to replace image'
                      : 'برای تغییر تصویر کلیک کنید یا فایل را بکشید'
                    : isEn
                      ? 'Drop character image here or click to upload'
                      : 'تصویر کارکتر را اینجا رها کنید یا کلیک کنید'}
                </p>
                <p className="mt-1 text-[11px] text-[#a89878]">
                  PNG, JPG, WebP
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void handleFilePick(file);
                }}
                className="hidden"
              />
            </div>

            <div>
              <label
                htmlFor="customHeroNameInput"
                className="mb-1.5 block text-xs font-bold text-[#f6d98a]"
              >
                {isEn ? 'Hero Name (Optional)' : 'نام قهرمان (اختیاری)'}
              </label>
              <input
                id="customHeroNameInput"
                type="text"
                maxLength={36}
                value={preferredName}
                onChange={(e) => setPreferredName(e.target.value)}
                placeholder={isEn ? 'e.g., Rostam of Sistan' : 'مثلاً رستم دستان یا نام دلخواه'}
                className="w-full rounded-xl border border-[#d9a441]/30 bg-[#1c1333] px-3.5 py-2 text-xs text-[#fff2d2] placeholder:text-[#8f7f65] focus:border-[#7fe8ff] focus:outline-none sm:text-sm"
              />
            </div>

            <button
              type="button"
              onClick={handleGenerateWithAi}
              disabled={loading || !uploadPayload}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d9a441] via-[#f0c563] to-[#d9a441] px-4 py-3 text-xs font-extrabold text-[#170e28] shadow-lg transition-transform hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <Sparkles className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span>
                {loading
                  ? isEn
                    ? 'Forging 2D & 3D Hero with AI...'
                    : 'در حال تحلیل تصویر و ساخت قهرمان...'
                  : isEn
                    ? 'Forge Hero from Image (AI)'
                    : 'ساخت قهرمان از روی تصویر با هوش مصنوعی'}
              </span>
            </button>

            {errorMsg && (
              <div className="rounded-xl border border-[#ff6b6b]/45 bg-[#2e101c] px-3.5 py-2.5 text-xs text-[#ffb4b4]">
                {errorMsg}
              </div>
            )}
          </div>

          {/* Right: Live Animated 2D Preview & Specs */}
          <div className="flex flex-col justify-between space-y-4 rounded-xl border border-[#d9a441]/25 bg-[#18102d] p-4 md:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#9ceeff]">
                {isEn ? 'Live Engine Sprite Preview' : 'پیش‌نمایش زنده در موتور بازی'}
              </span>
              <div className="flex items-center gap-1">
                {(['idle', 'run', 'attack'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPose(p)}
                    className={`rounded-md px-2 py-1 text-[11px] font-bold ${
                      pose === p
                        ? 'bg-[#7fe8ff] text-[#0c1626]'
                        : 'bg-[#251942] text-[#cbb894] hover:text-white'
                    }`}
                  >
                    {p === 'idle'
                      ? isEn
                        ? 'Idle'
                        : 'ایستاده'
                      : p === 'run'
                        ? isEn
                          ? 'Run'
                          : 'دویدن'
                        : isEn
                          ? 'Slash'
                          : 'ضربه'}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative flex items-center justify-center overflow-hidden rounded-xl border border-[#d9a441]/25 bg-[#0b0716]">
              <canvas
                ref={previewCanvasRef}
                width={320}
                height={230}
                className="h-[210px] w-full object-contain"
              />
              {!draftProfile && (
                <span className="absolute bottom-2 rounded-md bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-[#f6d98a]">
                  {isEn ? 'Default Hero: Haman · Simurgh Knight' : 'قهرمان پیش‌فرض: هامان · شوالیهٔ سیمرغ'}
                </span>
              )}
            </div>

            {draftProfile ? (
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#ffe28a]">
                      {isEn ? draftProfile.nameEn : draftProfile.nameFa}
                    </h3>
                    <p className="text-xs text-[#9ceeff]">
                      {isEn ? draftProfile.titleEn : draftProfile.titleFa}
                    </p>
                  </div>
                  <span className="rounded-md border border-[#d9a441]/30 bg-[#241840] px-2 py-0.5 text-[11px] font-bold uppercase text-[#f6d98a]">
                    {draftProfile.armorStyle} · {draftProfile.headgear}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#dfd1b2]">
                  {isEn ? draftProfile.summaryEn : draftProfile.summaryFa}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {swatches.map((s) => (
                    <div
                      key={s.label}
                      className="flex items-center gap-1.5 rounded-md border border-white/10 bg-[#120b22] px-2 py-1 text-[10px] text-[#dfd1b2]"
                    >
                      <span
                        className="inline-block h-3 w-3 rounded-sm border border-white/20"
                        style={{ backgroundColor: s.color }}
                      />
                      <span>{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-[#cbb894]">
                {isEn
                  ? 'Upload an image and click Forge Hero to replace Arsham across 2D combat, cutscenes, and 3D puzzle chambers.'
                  : 'با آپلود تصویر و زدن دکمهٔ ساخت، کارکتر جدید جایگزین آرشام در تمام مراحل دوبعدی، میان‌پرده‌ها و تالار سه‌بعدی می‌شود.'}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d9a441]/20 bg-[#120b22] px-5 py-3.5">
          <button
            type="button"
            onClick={handleRestoreDefault}
            className="flex items-center gap-1.5 rounded-xl border border-[#d9a441]/30 bg-[#21153b] px-3.5 py-2 text-xs font-bold text-[#e7d7b4] hover:bg-[#312154]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isEn ? 'Restore Simurgh Haman' : 'بازگشت به هامان پیش‌فرض'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#d9a441]/25 bg-[#1b1232] px-4 py-2 text-xs font-semibold text-[#cbb894] hover:text-white"
            >
              {isEn ? 'Cancel' : 'انصراف'}
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="flex items-center gap-1.5 rounded-xl bg-[#7fe8a8] px-5 py-2 text-xs font-extrabold text-[#0c2218] transition-colors hover:bg-[#99f2bc]"
            >
              {draftProfile ? <Check className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
              <span>
                {draftProfile
                  ? isEn
                    ? 'Apply Hero to Game'
                    : 'اعمال قهرمان در بازی'
                  : isEn
                    ? 'Use Default Hero'
                    : 'تأیید قهرمان پیش‌فرض'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
