import React, { useEffect, useRef, useState } from 'react';
import type { Language } from '../game/types';
import { formatNumber, useLanguage } from '../i18n';

interface ComboHudProps {
  comboCount: number;
  comboTimer: number;
  maxTimer?: number;
  stacked?: boolean;
  shakeEnabled?: boolean;
}

interface ComboTierVisual {
  label: string;
  accent: string;
  textGradient: string;
  borderColor: string;
  bgStyle: string;
  glowShadow: string;
  barGradient: string;
  crestCount: 1 | 2 | 3 | 4 | 5;
  particlePalette: readonly string[];
}

interface ComboBurstParticle {
  id: number;
  tx: number;
  ty: number;
  size: number;
  color: string;
  rot: number;
  durMs: number;
  kind: 'diamond' | 'spark' | 'star';
}

interface ComboBurstEvent {
  id: number;
  intensity: 'normal' | 'high' | 'mega';
  milestoneLabel: string | null;
  ringColor: string;
  particles: ComboBurstParticle[];
}

function getComboTierVisual(count: number, lang: Language): ComboTierVisual {
  const isEn = lang === 'en';
  if (count >= 20) {
    return {
      label: isEn ? 'Mythic Cataclysm' : 'طوفانِ رستخیز',
      accent: '#fff5c8',
      textGradient: 'linear-gradient(180deg, #ffffff 0%, #ffe680 38%, #ff7a36 82%, #ff3b5c 100%)',
      borderColor: 'rgba(255, 214, 102, 0.98)',
      bgStyle:
        'radial-gradient(circle at 82% 28%, rgba(255, 118, 56, 0.36), rgba(48, 12, 52, 0.94) 55%, rgba(16, 8, 28, 0.96) 100%)',
      glowShadow:
        '0 0 32px rgba(255, 152, 56, 0.85), 0 0 68px rgba(255, 76, 98, 0.55), inset 0 0 22px rgba(255, 226, 128, 0.35)',
      barGradient: 'linear-gradient(90deg, #ef4444 0%, #f59e0b 45%, #fde047 80%, #ffffff 100%)',
      crestCount: 5,
      particlePalette: ['#ffffff', '#ffe57a', '#ff8c3a', '#7fe8ff', '#ff4d6d'],
    };
  }
  if (count >= 15) {
    return {
      label: isEn ? 'Eternal Glory' : 'شکوهِ جاویدان',
      accent: '#fff3b8',
      textGradient: 'linear-gradient(180deg, #ffffff 0%, #ffe885 45%, #f59e0b 100%)',
      borderColor: 'rgba(255, 232, 130, 0.95)',
      bgStyle: 'radial-gradient(circle at 85% 30%, rgba(255, 208, 66, 0.28), rgba(22, 12, 36, 0.94) 72%)',
      glowShadow:
        '0 0 28px rgba(255, 218, 88, 0.78), 0 0 58px rgba(245, 158, 11, 0.48), inset 0 0 18px rgba(255, 224, 112, 0.28)',
      barGradient: 'linear-gradient(90deg, #f59e0b 0%, #fde047 60%, #ffffff 100%)',
      crestCount: 4,
      particlePalette: ['#ffffff', '#fde047', '#f59e0b', '#fb923c'],
    };
  }
  if (count >= 10) {
    return {
      label: isEn ? 'Kiani Tempest' : 'تندبادِ کیانی',
      accent: '#ffe58f',
      textGradient: 'linear-gradient(180deg, #fff9d6 0%, #ffd24c 55%, #d97706 100%)',
      borderColor: 'rgba(255, 212, 82, 0.88)',
      bgStyle: 'radial-gradient(circle at 85% 30%, rgba(245, 179, 53, 0.24), rgba(20, 12, 34, 0.92) 74%)',
      glowShadow:
        '0 0 24px rgba(255, 200, 65, 0.68), 0 0 46px rgba(217, 119, 6, 0.4), inset 0 0 14px rgba(255, 210, 90, 0.24)',
      barGradient: 'linear-gradient(90deg, #d97706 0%, #fbbf24 55%, #fef08a 100%)',
      crestCount: 3,
      particlePalette: ['#fff4b8', '#ffd24c', '#f59e0b', '#7fe8ff'],
    };
  }
  if (count >= 5) {
    return {
      label: isEn ? 'Divine Wrath' : 'خشمِ فرّ ایزدی',
      accent: '#ffd670',
      textGradient: 'linear-gradient(180deg, #fff4c4 0%, #f6c453 65%, #c2781a 100%)',
      borderColor: 'rgba(246, 196, 83, 0.72)',
      bgStyle: 'radial-gradient(circle at 85% 30%, rgba(217, 164, 65, 0.16), rgba(18, 11, 32, 0.9) 76%)',
      glowShadow: '0 0 18px rgba(246, 196, 83, 0.42), inset 0 0 8px rgba(246, 196, 83, 0.12)',
      barGradient: 'linear-gradient(90deg, #b45309 0%, #f59e0b 60%, #fde68a 100%)',
      crestCount: 2,
      particlePalette: ['#fff4c4', '#f6c453', '#d97706'],
    };
  }
  return {
    label: isEn ? 'Combo Chain' : 'ضربه‌ی متوالی',
    accent: '#f6d98a',
    textGradient: 'linear-gradient(180deg, #fff5d6 0%, #e7ba5a 100%)',
    borderColor: 'rgba(217, 164, 65, 0.45)',
    bgStyle: 'linear-gradient(135deg, rgba(24, 15, 42, 0.88) 0%, rgba(15, 9, 28, 0.92) 100%)',
    glowShadow: '0 0 12px rgba(217, 164, 65, 0.24)',
    barGradient: 'linear-gradient(90deg, #92400e 0%, #d9a441 75%, #fde68a 100%)',
    crestCount: 1,
    particlePalette: ['#fff5d6', '#e7ba5a'],
  };
}

function buildParticles(
  burstId: number,
  count: number,
  minDist: number,
  maxDist: number,
  palette: readonly string[],
  includeStars: boolean
): ComboBurstParticle[] {
  const out: ComboBurstParticle[] = [];
  for (let i = 0; i < count; i++) {
    const baseAngle = (i / count) * Math.PI * 2;
    const jitter = (((burstId * 17 + i * 31) % 100) / 100 - 0.5) * 0.42;
    const angle = baseAngle + jitter;
    const distFactor = ((burstId * 29 + i * 53) % 100) / 100;
    const dist = minDist + distFactor * (maxDist - minDist);
    const kindRoll = (burstId + i) % (includeStars ? 3 : 2);
    out.push({
      id: i,
      tx: Math.round(Math.cos(angle) * dist),
      ty: Math.round(Math.sin(angle) * dist),
      size: 5 + ((i + burstId) % 4) * 2.2,
      color: palette[(i + burstId) % palette.length],
      rot: ((i % 2 === 0 ? 1 : -1) * (90 + ((i * 37) % 140))),
      durMs: 420 + ((i * 47) % 240),
      kind: kindRoll === 2 ? 'star' : kindRoll === 1 ? 'diamond' : 'spark',
    });
  }
  return out;
}

export const ComboHud: React.FC<ComboHudProps> = ({
  comboCount,
  comboTimer,
  maxTimer = 210,
  stacked = false,
  shakeEnabled = true,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const prevComboRef = useRef<number>(comboCount);
  const burstSeqRef = useRef<number>(0);
  const [burstEvent, setBurstEvent] = useState<ComboBurstEvent | null>(null);

  useEffect(() => {
    const prev = prevComboRef.current;
    prevComboRef.current = comboCount;
    if (comboCount < 2 || comboTimer <= 0 || comboCount <= prev) return;

    const tier = getComboTierVisual(comboCount, lang);
    const crossed20 = (prev < 20 && comboCount >= 20) || (comboCount >= 20 && comboCount % 10 === 0);
    const crossed10 = (prev < 10 && comboCount >= 10) || comboCount === 15;
    const crossed5 = prev < 5 && comboCount >= 5;

    let intensity: 'normal' | 'high' | 'mega' = 'normal';
    let particleCount = 6;
    let minDist = 26;
    let maxDist = 54;
    let milestoneLabel: string | null = null;

    if (crossed20) {
      intensity = 'mega';
      particleCount = 30;
      minDist = 44;
      maxDist = 112;
      milestoneLabel = isEn
        ? `${formatNumber(comboCount, lang)}× UNSTOPPABLE!`
        : `${formatNumber(comboCount, lang)}× توقف‌ناپذیر!`;
    } else if (crossed10) {
      intensity = 'high';
      particleCount = 22;
      minDist = 36;
      maxDist = 90;
      milestoneLabel = isEn
        ? `${formatNumber(comboCount, lang)}× SURGE!`
        : `${formatNumber(comboCount, lang)}× خیزش!`;
    } else if (comboCount >= 20) {
      intensity = 'high';
      particleCount = 14;
      minDist = 32;
      maxDist = 78;
    } else if (comboCount >= 10) {
      intensity = 'high';
      particleCount = 11;
      minDist = 28;
      maxDist = 66;
    } else if (crossed5) {
      particleCount = 12;
      minDist = 28;
      maxDist = 62;
    }

    burstSeqRef.current += 1;
    const id = burstSeqRef.current;
    setBurstEvent({
      id,
      intensity,
      milestoneLabel,
      ringColor: crossed20 ? '#ff8a3d' : tier.accent,
      particles: buildParticles(id, particleCount, minDist, maxDist, tier.particlePalette, comboCount >= 10),
    });

    const timeout = window.setTimeout(() => {
      setBurstEvent((cur) => (cur && cur.id === id ? null : cur));
    }, 880);
    return () => window.clearTimeout(timeout);
  }, [comboCount, comboTimer, isEn, lang]);

  if (comboCount < 2 || comboTimer <= 0) return null;

  const ratio = Math.max(0, Math.min(1, comboTimer / maxTimer));
  const tier = getComboTierVisual(comboCount, lang);
  const animClass = !shakeEnabled
    ? 'combo-pop'
    : burstEvent?.intensity === 'mega'
      ? 'combo-shake-mega'
      : burstEvent?.intensity === 'high'
        ? 'combo-shake-high'
        : 'combo-pop';

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className={
        stacked
          ? 'pointer-events-none relative select-none overflow-visible'
          : 'pointer-events-none absolute top-[20%] right-3 z-10 select-none overflow-visible'
      }
      aria-live="polite"
    >
      {burstEvent && (
        <div
          key={`burst-${burstEvent.id}`}
          className="pointer-events-none absolute inset-0 z-20 overflow-visible"
          aria-hidden="true"
        >
          {(burstEvent.intensity === 'high' || burstEvent.intensity === 'mega') && (
            <>
              <span
                className="combo-ring-expand absolute left-1/2 top-1/2 block h-20 w-20 rounded-full border-2"
                style={
                  {
                    borderColor: burstEvent.ringColor,
                    boxShadow: `0 0 18px ${burstEvent.ringColor}`,
                    '--ring-dur': burstEvent.intensity === 'mega' ? '560ms' : '460ms',
                  } as React.CSSProperties
                }
              />
              {burstEvent.intensity === 'mega' && (
                <span
                  className="combo-ring-expand absolute left-1/2 top-1/2 block h-24 w-24 rounded-full border"
                  style={
                    {
                      borderColor: '#7fe8ff',
                      boxShadow: '0 0 22px rgba(127, 232, 255, 0.75)',
                      '--ring-dur': '660ms',
                    } as React.CSSProperties
                  }
                />
              )}
            </>
          )}

          {burstEvent.particles.map((pt) => (
            <span
              key={pt.id}
              className="combo-particle-burst absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2"
              style={
                {
                  width: `${pt.size}px`,
                  height: `${pt.size}px`,
                  '--tx': `${pt.tx}px`,
                  '--ty': `${pt.ty}px`,
                  '--rot': `${pt.rot}deg`,
                  '--dur': `${pt.durMs}ms`,
                  filter: `drop-shadow(0 0 4px ${pt.color})`,
                } as React.CSSProperties
              }
            >
              {pt.kind === 'star' ? (
                <svg viewBox="0 0 12 12" className="h-full w-full" fill={pt.color}>
                  <path d="M6 0.4L7.7 4.3L11.6 6L7.7 7.7L6 11.6L4.3 7.7L0.4 6L4.3 4.3Z" />
                </svg>
              ) : pt.kind === 'diamond' ? (
                <svg viewBox="0 0 10 10" className="h-full w-full" fill={pt.color}>
                  <polygon points="5,0 10,5 5,10 0,5" />
                </svg>
              ) : (
                <span
                  className="block h-full w-full rounded-full"
                  style={{ backgroundColor: pt.color }}
                />
              )}
            </span>
          ))}

          {burstEvent.milestoneLabel && (
            <div
              className="combo-milestone-flash absolute -top-5 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-md border px-2 py-0.5 text-[10px] font-black tracking-wide shadow-lg"
              style={{
                backgroundColor: 'rgba(18, 9, 32, 0.92)',
                borderColor: burstEvent.ringColor,
                color: '#fff6cc',
                textShadow: `0 0 10px ${burstEvent.ringColor}`,
              }}
            >
              {burstEvent.milestoneLabel}
            </div>
          )}
        </div>
      )}

      <div
        key={comboCount}
        className={`${animClass} relative min-w-[140px] overflow-hidden rounded-xl border px-3 py-2 sm:min-w-[160px] sm:px-3.5 sm:py-2.5`}
        style={{
          background: tier.bgStyle,
          borderColor: tier.borderColor,
          boxShadow: tier.glowShadow,
        }}
      >
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex flex-col">
            <span
              className="text-[10px] font-bold tracking-wide sm:text-[11px]"
              style={{ color: tier.accent }}
            >
              {tier.label}
            </span>
            <div className="mt-0.5 flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: 5 }, (_, idx) => (
                <svg
                  key={idx}
                  viewBox="0 0 12 12"
                  className="h-2.5 w-2.5"
                  fill={idx < tier.crestCount ? tier.accent : 'rgba(255, 255, 255, 0.14)'}
                >
                  <path d="M6 0.6L8.2 4.8L11.4 6L8.2 7.2L6 11.4L3.8 7.2L0.6 6L3.8 4.8Z" />
                </svg>
              ))}
            </div>
          </div>

          <div className="flex items-baseline gap-0.5 leading-none" dir="ltr">
            <span
              className="bg-clip-text text-2xl font-black tabular-nums text-transparent sm:text-3xl"
              style={{ backgroundImage: tier.textGradient }}
            >
              {formatNumber(comboCount, lang)}
            </span>
            <span
              className="text-sm font-extrabold sm:text-base"
              style={{ color: tier.accent }}
            >
              ×
            </span>
          </div>
        </div>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/55">
          <div
            className={`h-full w-full ${isEn ? 'origin-left' : 'origin-right'} transition-transform duration-75 ease-linear`}
            style={{
              background: tier.barGradient,
              transform: `scaleX(${ratio})`,
            }}
          />
        </div>
      </div>
    </div>
  );
};
