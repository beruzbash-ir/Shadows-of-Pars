import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crosshair,
  Flame,
  Hammer,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Shield,
  Sword,
  Wind,
} from 'lucide-react';
import type { AbilityKey, NearbyInteraction } from '../game/types';
import { formatNumber, useLanguage } from '../i18n';

interface TouchControlsProps {
  visible: boolean;
  overlayMode: boolean;
  isCompact?: boolean;
  isRotatedLandscape?: boolean;
  isPlaying: boolean;
  abilities: Partial<Record<AbilityKey, number>>;
  weapon: number;
  arrows: number;
  energy: number;
  nearbyInteraction: NearbyInteraction | null;
  onControl: (key: string, down: boolean) => void;
  onBowPitch?: (offset: number) => void;
}

type DirKey = 'up' | 'down' | 'left' | 'right';
type ActiveDirs = Record<DirKey, boolean>;

const EMPTY_DIRS: ActiveDirs = {
  up: false,
  down: false,
  left: false,
  right: false,
};

export const TouchControls: React.FC<TouchControlsProps> = ({
  visible,
  overlayMode,
  isCompact = false,
  isRotatedLandscape = false,
  isPlaying,
  abilities,
  weapon,
  arrows,
  energy,
  nearbyInteraction,
  onControl,
  onBowPitch,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const activeDirsRef = useRef<ActiveDirs>({ ...EMPTY_DIRS });
  const dpadPointerIdRef = useRef<number | null>(null);
  const dpadRef = useRef<HTMLDivElement | null>(null);
  const [activeDirsUI, setActiveDirsUI] = useState<ActiveDirs>({ ...EMPTY_DIRS });

  const bowPointerIdRef = useRef<number | null>(null);
  const bowStartAxisRef = useRef<number>(0);
  const [bowHeld, setBowHeld] = useState(false);
  const activeBtnPointersRef = useRef<Map<number, string>>(new Map());

  const applyDirs = (next: ActiveDirs) => {
    const prev = activeDirsRef.current;
    let changed = false;
    (['up', 'down', 'left', 'right'] as DirKey[]).forEach((k) => {
      if (prev[k] !== next[k]) {
        onControl(k, next[k]);
        changed = true;
      }
    });
    if (changed) {
      activeDirsRef.current = next;
      setActiveDirsUI(next);
    }
  };

  // Clear stuck held keys if controls hide during dialogue/pause/cutscene
  useEffect(() => {
    if (!visible || !isPlaying) {
      dpadPointerIdRef.current = null;
      if (bowPointerIdRef.current !== null) {
        bowPointerIdRef.current = null;
        onControl('bow', false);
      }
      setBowHeld(false);
      if (activeBtnPointersRef.current.size > 0) {
        const heldKeys = new Set(activeBtnPointersRef.current.values());
        activeBtnPointersRef.current.clear();
        heldKeys.forEach((k) => onControl(k, false));
      }
      applyDirs({ ...EMPTY_DIRS });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, isPlaying]);

  const resolveDirsFromPointer = (clientX: number, clientY: number): ActiveDirs => {
    const el = dpadRef.current;
    if (!el) return { ...EMPTY_DIRS };
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const rawDx = clientX - cx;
    const rawDy = clientY - cy;

    // Map physical screen delta into visual CSS-rotated 90deg-CW coordinates when needed
    const vx = isRotatedLandscape ? rawDy : rawDx;
    const vy = isRotatedLandscape ? -rawDx : rawDy;

    const absX = Math.abs(vx);
    const absY = Math.abs(vy);
    if (absX < 5 && absY < 5) {
      return { ...EMPTY_DIRS };
    }

    const horizPrimary = absX >= absY;
    const horizActive = horizPrimary || absX >= Math.max(10, absY * 0.82);
    const vertActive = !horizPrimary || absY >= Math.max(10, absX * 0.82);

    return {
      left: horizActive && vx < 0,
      right: horizActive && vx > 0,
      up: vertActive && vy < 0,
      down: vertActive && vy > 0,
    };
  };

  const handleDpadDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dpadPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
    applyDirs(resolveDirsFromPointer(e.clientX, e.clientY));
  };

  const handleDpadMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dpadPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    applyDirs(resolveDirsFromPointer(e.clientX, e.clientY));
  };

  const handleDpadUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dpadPointerIdRef.current !== e.pointerId) return;
    dpadPointerIdRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    applyDirs({ ...EMPTY_DIRS });
  };

  const handleBowDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    bowPointerIdRef.current = e.pointerId;
    bowStartAxisRef.current = isRotatedLandscape ? e.clientX : e.clientY;
    setBowHeld(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    onControl('bow', true);
  };

  const handleBowMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (bowPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    const dy = isRotatedLandscape
      ? -(e.clientX - bowStartAxisRef.current)
      : e.clientY - bowStartAxisRef.current;
    onBowPitch?.(Math.max(-1.25, Math.min(0.95, -0.04 + dy / 52)));
  };

  const handleBowUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (bowPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    bowPointerIdRef.current = null;
    setBowHeld(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    onControl('bow', false);
  };

  const releaseBtnPointer = (pointerId: number, fallbackKey: string) => {
    const key = activeBtnPointersRef.current.get(pointerId) ?? fallbackKey;
    const existed = activeBtnPointersRef.current.delete(pointerId);
    if (!existed) return;
    let stillHeld = false;
    activeBtnPointersRef.current.forEach((v) => {
      if (v === key) stillHeld = true;
    });
    if (!stillHeld) {
      onControl(key, false);
    }
  };

  const bindBtn = (key: string) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      activeBtnPointersRef.current.set(e.pointerId, key);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      onControl(key, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
      releaseBtnPointer(e.pointerId, key);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      releaseBtnPointer(e.pointerId, key);
    },
    onLostPointerCapture: (e: React.PointerEvent<HTMLButtonElement>) => {
      releaseBtnPointer(e.pointerId, key);
    },
    onContextMenu: (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
    },
  });

  if (!visible) {
    if (overlayMode) return null;
    return (
      <p
        dir={isEn ? 'ltr' : 'rtl'}
        className="mt-1.5 hidden text-center text-[11px] leading-relaxed text-[#cbb894]/75 md:block"
      >
        {isEn
          ? 'Move: A/D or ←/→ · Crouch/Stand: ↓/↑ (S/W) · Jump: Space / W · Drop: Ctrl or ↓+Space · Sword: L-Click or J/Z (Hold or ↓+Atk: Guard Break) · Shield: R-Click or K/X · Dash: Shift / L · Simurgh: Q / C · Bow: Hold M-Click or I & Release · Interact: E / F · Weapon: G / O / Tab · Rewind: R'
          : 'حرکت: A/D یا ←/→ · نشستن/بلند شدن: ↓/↑ (S/W) · پرش: فاصله / W · نزول از طبقه: Ctrl یا ↓+فاصله · شمشیر: کلیک چپ یا J/Z (نگه‌داشتن یا ↓+ضربه: شکننده) · سپر: راست‌کلیک یا K/X · دَش: Shift / L · فرّ سیمرغ: Q / C · تیر: کلیک وسط یا I · تعامل: E / F · سلاح: G / O / Tab · بازگشت زمان: R'}
      </p>
    );
  }

  if (!isPlaying) return null;

  const hasDash = Boolean(abilities.dash);
  const hasBow = Boolean(abilities.bow);
  const hasMace = Boolean(abilities.gz);
  const surgeReady = energy >= 100;
  const compactSize = overlayMode || isCompact;

  const dpadArmClass = (active: boolean) =>
    `pointer-events-none flex items-center justify-center rounded-xl border transition-colors ${
      active
        ? 'border-[#ffe27a]/75 bg-[#e8b84b]/42 text-[#fff9e2] shadow-[0_0_12px_rgba(246,196,83,0.35)]'
        : 'border-[#f6d98a]/25 bg-[#120b24]/42 text-[#f6d98a]/85'
    }`;

  return (
    <div
      dir="ltr"
      className={
        overlayMode
          ? 'pointer-events-none fixed inset-x-0 bottom-0 z-[35] flex touch-none items-end justify-between px-[max(0.65rem,env(safe-area-inset-left))] pr-[max(0.65rem,env(safe-area-inset-right))] pb-[max(0.55rem,env(safe-area-inset-bottom))] select-none'
          : 'mt-1.5 flex w-full shrink-0 touch-none items-end justify-between gap-2 px-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] select-none'
      }
    >
      {/* Left Thumb Zone: Utility Icons + Semi-Transparent 4-Way D-Pad (Up = Stand / Climb, Down = Crouch / Climb) */}
      <div className="pointer-events-auto flex touch-none flex-col items-start gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-label={isEn ? 'Divine Rewind (Farr)' : 'فرّ ایزدی (بازگشت زمان)'}
            {...bindBtn('rw')}
            className="flex h-10 min-w-[56px] touch-none items-center justify-center gap-1.5 rounded-xl border border-[#7fb4ff]/34 bg-[#14203c]/48 px-2.5 text-[11px] font-bold text-[#c2e0ff]/95 transition-transform active:scale-95 active:bg-[#243766]/68"
          >
            <RotateCcw className="pointer-events-none h-3.5 w-3.5 shrink-0 text-[#8ec2ff]" strokeWidth={2.3} />
            <span className="pointer-events-none">{isEn ? 'Farr' : 'فرّ'}</span>
          </button>
          {nearbyInteraction && (
            <button
              type="button"
              aria-label={nearbyInteraction.label}
              {...bindBtn('interact')}
              className="flex h-10 min-w-[64px] touch-none items-center justify-center gap-1.5 rounded-xl border border-[#ffe27a]/75 bg-[#3d2514]/75 px-3 text-xs font-extrabold text-[#ffecb2] shadow-[0_0_14px_rgba(246,196,83,0.38)] transition-transform active:scale-95"
            >
              <MessageCircle className="pointer-events-none h-3.5 w-3.5 shrink-0 text-[#ffe27a]" strokeWidth={2.3} />
              <span className="pointer-events-none">{isEn ? 'Talk' : 'گفتگو'}</span>
            </button>
          )}
        </div>

        {/* Semi-Transparent Left-Side 4-Way Cross Pad */}
        <div
          ref={dpadRef}
          onPointerDown={handleDpadDown}
          onPointerMove={handleDpadMove}
          onPointerUp={handleDpadUp}
          onPointerCancel={handleDpadUp}
          onLostPointerCapture={handleDpadUp}
          onContextMenu={(e) => e.preventDefault()}
          role="group"
          aria-label={isEn ? 'Four-way movement, crouch and stand controls' : 'کلیدهای چهارجهته حرکت، نشستن و بلند شدن'}
          className={`grid touch-none grid-cols-3 grid-rows-3 gap-1 rounded-2xl p-1 ${
            compactSize ? 'h-[128px] w-[128px]' : 'h-[138px] w-[138px]'
          }`}
        >
          <div aria-hidden="true" className="pointer-events-none" />
          <div className={dpadArmClass(activeDirsUI.up)} aria-label={isEn ? 'Stand Up / Climb Up' : 'بلند شدن / بالا'}>
            <ChevronUp className="pointer-events-none h-5 w-5" strokeWidth={2.8} />
          </div>
          <div aria-hidden="true" className="pointer-events-none" />

          <div className={dpadArmClass(activeDirsUI.left)} aria-label={isEn ? 'Left' : 'چپ'}>
            <ChevronLeft className="pointer-events-none h-5 w-5" strokeWidth={2.8} />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none flex items-center justify-center rounded-lg border border-[#d9a441]/18 bg-[#120b24]/26"
          >
            <span className="h-2 w-2 rounded-full bg-[#f6d98a]/40" />
          </div>
          <div className={dpadArmClass(activeDirsUI.right)} aria-label={isEn ? 'Right' : 'راست'}>
            <ChevronRight className="pointer-events-none h-5 w-5" strokeWidth={2.8} />
          </div>

          <div aria-hidden="true" className="pointer-events-none" />
          <div className={dpadArmClass(activeDirsUI.down)} aria-label={isEn ? 'Crouch / Climb Down' : 'نشستن / پایین'}>
            <ChevronDown className="pointer-events-none h-5 w-5" strokeWidth={2.8} />
          </div>
          <div aria-hidden="true" className="pointer-events-none" />
        </div>
      </div>

      {/* Right Thumb Zone: Icon + Label Semi-Transparent Utility & Combat Buttons (no backdrop-blur for 60fps mobile) */}
      <div className="pointer-events-auto flex touch-none flex-col items-end gap-1.5">
        {/* Top Utility Row: Weapon Swap & Simurgh Surge */}
        <div className="flex items-center justify-end gap-1.5">
          {hasMace && (
            <button
              type="button"
              aria-label={isEn ? 'Switch weapon' : 'تغییر سلاح'}
              {...bindBtn('wpn')}
              className="flex h-10 min-w-[54px] touch-none items-center justify-center gap-1.5 rounded-xl border border-[#d9a441]/34 bg-[#1e1435]/48 px-2.5 text-[11px] font-bold text-[#f6d98a]/95 transition-transform active:scale-95"
            >
              <RefreshCw className="pointer-events-none h-3.5 w-3.5 shrink-0 text-[#f6d98a]" strokeWidth={2.2} />
              <span className="pointer-events-none">{weapon ? (isEn ? 'Sword' : 'شمشیر') : isEn ? 'Mace' : 'گرز'}</span>
            </button>
          )}
          <button
            type="button"
            aria-label={isEn ? 'Simurgh Surge' : 'فرّ سیمرغ'}
            {...bindBtn('sur')}
            className={`flex h-10 min-w-[58px] touch-none items-center justify-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-bold transition-transform active:scale-95 ${
              surgeReady
                ? 'border-[#ffe27a]/80 bg-[#4b2b15]/72 text-[#ffedb3] shadow-[0_0_12px_rgba(255,205,90,0.4)]'
                : 'border-[#d9a441]/24 bg-[#150e26]/44 text-[#cbb894]/75'
            }`}
          >
            <Flame className={`pointer-events-none h-3.5 w-3.5 shrink-0 ${surgeReady ? 'text-[#ffd978]' : 'text-[#cbb894]/70'}`} strokeWidth={2.2} />
            <span className="pointer-events-none">{isEn ? 'Simurgh' : 'سیمرغ'}</span>
          </button>
        </div>

        {/* Middle Utility Row: Dash, Shield, Slide-to-Aim Bow */}
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            aria-label={isEn ? 'Quick Dash' : 'دَش سریع'}
            {...bindBtn('dash')}
            className={`flex h-10 min-w-[54px] touch-none items-center justify-center gap-1 rounded-xl border px-2.5 text-[11px] font-bold transition-transform active:scale-95 ${
              hasDash
                ? 'border-[#7fe8ff]/40 bg-[#16273f]/50 text-[#aceeff]/95'
                : 'border-[#d9a441]/18 bg-[#150e26]/40 text-[#cbb894]/50'
            }`}
          >
            <Wind className="pointer-events-none h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
            <span className="pointer-events-none">{isEn ? 'Dash' : 'دَش'}</span>
          </button>
          <button
            type="button"
            aria-label={isEn ? 'Shield & Parry' : 'سپر و بازتاب'}
            {...bindBtn('par')}
            className="flex h-10 min-w-[54px] touch-none items-center justify-center gap-1 rounded-xl border border-[#f6d98a]/38 bg-[#1e1435]/50 px-2.5 text-[11px] font-bold text-[#f6d98a]/95 transition-transform active:scale-95 active:bg-[#332259]/75"
          >
            <Shield className="pointer-events-none h-3.5 w-3.5 shrink-0 text-[#f6d98a]" strokeWidth={2.2} />
            <span className="pointer-events-none">{isEn ? 'Parry' : 'سپر'}</span>
          </button>
          <div className="relative">
            {bowHeld && hasBow && arrows > 0 && (
              <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded border border-[#ffe27a]/50 bg-[#140e24]/90 px-1.5 py-0.5 text-[10px] font-bold text-[#ffe9a8]">
                {isEn ? '↑↓ Aim' : '↑↓ نشانه'}
              </span>
            )}
            <button
              type="button"
              aria-label={
                isEn
                  ? 'Aim and fire arrow (hold, slide up/down, release)'
                  : 'نشانه و پرتاب تیر (نگه‌دار، بالا/پایین بکش و رها کن)'
              }
              title={
                isEn
                  ? 'Hold, slide up/down, and release'
                  : 'نگه‌دار، بالا/پایین بکش و رها کن'
              }
              onPointerDown={handleBowDown}
              onPointerMove={handleBowMove}
              onPointerUp={handleBowUp}
              onPointerCancel={handleBowUp}
              onLostPointerCapture={handleBowUp}
              onContextMenu={(e) => e.preventDefault()}
              className={`flex h-10 min-w-[58px] touch-none items-center justify-center gap-1 rounded-xl border px-2.5 text-[11px] font-bold transition-transform active:scale-95 ${
                bowHeld
                  ? 'border-[#ffe27a]/85 bg-[#3a2815]/75 text-[#fff1bf] shadow-[0_0_12px_rgba(246,196,83,0.4)]'
                  : hasBow && arrows > 0
                    ? 'border-[#d9a441]/40 bg-[#1e1435]/50 text-[#f6d98a]'
                    : 'border-[#d9a441]/18 bg-[#150e26]/40 text-[#cbb894]/50'
              }`}
            >
              <Crosshair className="pointer-events-none h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
              <span className="pointer-events-none">{isEn ? 'Bow' : 'تیر'}</span>
              {hasBow && (
                <span className="pointer-events-none tabular-nums text-[10px] text-[#7fe8ff]">
                  {formatNumber(arrows, lang)}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Bottom Primary Thumb Anchors: Attack & Jump with Prominent Icons */}
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            aria-label={isEn ? 'Weapon Strike' : 'ضربه با سلاح'}
            {...bindBtn('atk')}
            className={`flex touch-none flex-col items-center justify-center gap-0.5 rounded-2xl border border-[#ff8b6a]/55 bg-[#5c1925]/58 px-3 font-extrabold text-[#ffe8cc] transition-transform active:scale-95 active:bg-[#7d2431]/80 ${
              compactSize ? 'h-[56px] min-w-[66px]' : 'h-[60px] min-w-[72px]'
            }`}
          >
            {weapon ? (
              <Hammer className="pointer-events-none h-5 w-5 shrink-0 text-[#ffd2a6]" strokeWidth={2.3} />
            ) : (
              <Sword className="pointer-events-none h-5 w-5 shrink-0 text-[#ffd2a6]" strokeWidth={2.3} />
            )}
            <span className="pointer-events-none text-[11px] leading-none">
              {weapon ? (isEn ? 'Mace' : 'گرز') : isEn ? 'Sword' : 'شمشیر'}
            </span>
          </button>
          <button
            type="button"
            aria-label={isEn ? 'Jump' : 'پرش'}
            {...bindBtn('jump')}
            className={`flex touch-none flex-col items-center justify-center gap-0.5 rounded-2xl border border-[#f2c14e]/60 bg-[#372158]/58 px-3 font-extrabold text-[#fff2c6] transition-transform active:scale-95 active:bg-[#4e3278]/80 ${
              compactSize ? 'h-[56px] min-w-[66px]' : 'h-[60px] min-w-[72px]'
            }`}
          >
            <ArrowUp className="pointer-events-none h-5 w-5 shrink-0 text-[#ffe699]" strokeWidth={2.7} />
            <span className="pointer-events-none text-[11px] leading-none">{isEn ? 'Jump' : 'پرش'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
