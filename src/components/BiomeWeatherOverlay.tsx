import React, { useEffect, useRef } from 'react';

interface BiomeWeatherOverlayProps {
  biomeIndex: number;
  enabled?: boolean;
  paused?: boolean;
}

interface ViewportMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  tint: 'primary' | 'secondary';
  streak?: number;
}

interface BiomeOverlaySpec {
  count: number;
  primaryRgb: string;
  secondaryRgb: string;
  kind: 'mote' | 'firefly' | 'sand' | 'snow' | 'ember' | 'silver' | 'astral';
}

const BIOME_SPECS: Record<number, BiomeOverlaySpec> = {
  // 0: Persepolis — delicate sunlit dust motes
  0: { count: 10, primaryRgb: '246, 212, 120', secondaryRgb: '255, 242, 196', kind: 'mote' },
  // 1: Hyrcania — subtle canopy pollen drift
  1: { count: 12, primaryRgb: '140, 244, 176', secondaryRgb: '220, 255, 196', kind: 'firefly' },
  // 2: Lut Desert — subtle diagonal blowing sand dust
  2: { count: 16, primaryRgb: '255, 204, 126', secondaryRgb: '246, 178, 96', kind: 'sand' },
  // 3: Alborz — soft drifting alpine snowflakes
  3: { count: 18, primaryRgb: '230, 246, 255', secondaryRgb: '164, 232, 255', kind: 'snow' },
  // 4: Damavand — sparse rising volcanic embers
  4: { count: 12, primaryRgb: '255, 146, 78', secondaryRgb: '255, 212, 122', kind: 'ember' },
  // 5: Pasargadae / Alamut — cool silver breeze dust
  5: { count: 10, primaryRgb: '196, 222, 255', secondaryRgb: '255, 232, 178', kind: 'silver' },
  // 6: Ecbatana / Simurgh Nest — sparse royal astral specks
  6: { count: 12, primaryRgb: '196, 132, 255', secondaryRgb: '242, 200, 91', kind: 'astral' },
};

function spawnMote(spec: BiomeOverlaySpec, w: number, h: number, randomY: boolean): ViewportMote {
  const x = Math.random() * w;
  const y = randomY ? Math.random() * h : spec.kind === 'ember' ? h + 8 : -8;
  const tint: 'primary' | 'secondary' = Math.random() > 0.42 ? 'primary' : 'secondary';
  const phase = Math.random() * Math.PI * 2;

  switch (spec.kind) {
    case 'sand':
      return {
        x: randomY ? Math.random() * w : w + 12,
        y: Math.random() * h,
        vx: -(1.6 + Math.random() * 2.1),
        vy: 0.25 + Math.random() * 0.45,
        size: 1.0 + Math.random() * 1.4,
        alpha: 0.16 + Math.random() * 0.24,
        phase,
        tint,
        streak: 8 + Math.random() * 14,
      };
    case 'snow':
      return {
        x,
        y,
        vx: -(0.22 + Math.random() * 0.45),
        vy: 0.48 + Math.random() * 0.72,
        size: 1.3 + Math.random() * 2.1,
        alpha: 0.22 + Math.random() * 0.34,
        phase,
        tint,
      };
    case 'ember':
      return {
        x,
        y,
        vx: (Math.random() - 0.35) * 0.45,
        vy: -(0.55 + Math.random() * 0.8),
        size: 1.2 + Math.random() * 1.8,
        alpha: 0.24 + Math.random() * 0.36,
        phase,
        tint,
      };
    case 'firefly':
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.36,
        vy: -(0.12 + Math.random() * 0.25),
        size: 1.5 + Math.random() * 1.7,
        alpha: 0.22 + Math.random() * 0.34,
        phase,
        tint,
      };
    case 'astral':
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.28,
        vy: -(0.16 + Math.random() * 0.32),
        size: 1.3 + Math.random() * 1.9,
        alpha: 0.22 + Math.random() * 0.32,
        phase,
        tint,
      };
    case 'silver':
      return {
        x,
        y,
        vx: (Math.random() - 0.55) * 0.28,
        vy: 0.2 + Math.random() * 0.32,
        size: 1.1 + Math.random() * 1.6,
        alpha: 0.18 + Math.random() * 0.26,
        phase,
        tint,
      };
    default:
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: 0.14 + Math.random() * 0.28,
        vy: -(0.08 + Math.random() * 0.22),
        size: 1.1 + Math.random() * 1.5,
        alpha: 0.18 + Math.random() * 0.26,
        phase,
        tint,
      };
  }
}

export const BiomeWeatherOverlay: React.FC<BiomeWeatherOverlayProps> = ({
  biomeIndex,
  enabled = true,
  paused = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const spec = BIOME_SPECS[biomeIndex] ?? BIOME_SPECS[0];
    const W = 640;
    const H = 360;
    const isCoarse =
      typeof window !== 'undefined' &&
      (Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
        (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0));
    const moteCount = isCoarse ? Math.max(6, Math.round(spec.count * 0.65)) : spec.count;
    const motes: ViewportMote[] = Array.from({ length: moteCount }, () =>
      spawnMote(spec, W, H, true)
    );

    // Pre-bake static horizon haze + shafts buffer once per biome instead of creating 4 gradients every frame
    const staticCanvas = document.createElement('canvas');
    staticCanvas.width = W;
    staticCanvas.height = H;
    const sctx = staticCanvas.getContext('2d');
    if (sctx) {
      const hazeGrad = sctx.createLinearGradient(0, H * 0.55, 0, H);
      hazeGrad.addColorStop(0, `rgba(${spec.primaryRgb}, 0)`);
      hazeGrad.addColorStop(1, `rgba(${spec.primaryRgb}, 0.07)`);
      sctx.fillStyle = hazeGrad;
      sctx.fillRect(0, H * 0.55, W, H * 0.45);

      sctx.globalCompositeOperation = 'lighter';
      for (let b = 0; b < 3; b++) {
        const bx = W * (0.16 + b * 0.34);
        const beamGrad = sctx.createLinearGradient(bx - 30, 0, bx + 65, H * 0.88);
        beamGrad.addColorStop(0, `rgba(${spec.secondaryRgb}, 0.045)`);
        beamGrad.addColorStop(0.55, `rgba(${spec.primaryRgb}, 0.02)`);
        beamGrad.addColorStop(1, `rgba(${spec.primaryRgb}, 0)`);
        sctx.fillStyle = beamGrad;
        sctx.beginPath();
        sctx.moveTo(bx - 36, 0);
        sctx.lineTo(bx + 26, 0);
        sctx.lineTo(bx + 120, H * 0.92);
        sctx.lineTo(bx + 12, H * 0.92);
        sctx.closePath();
        sctx.fill();
      }
      sctx.globalCompositeOperation = 'source-over';
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawFrame = (timeSec: number, stepMotion: boolean) => {
      ctx.clearRect(0, 0, W, H);
      const shaftAlpha = stepMotion ? 0.85 + 0.15 * Math.sin(timeSec * 0.55) : 0.9;
      ctx.globalAlpha = shaftAlpha;
      ctx.drawImage(staticCanvas, 0, 0);
      ctx.globalAlpha = 1;

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        if (stepMotion) {
          m.phase += 0.036;
          const sway =
            spec.kind === 'snow'
              ? Math.sin(m.phase) * 0.38
              : spec.kind === 'firefly' || spec.kind === 'astral'
                ? Math.sin(m.phase * 0.8) * 0.24
                : 0;
          m.x += m.vx + sway;
          m.y += m.vy;

          if (m.x < -20) m.x = W + 16;
          if (m.x > W + 20) m.x = -16;
          if (m.y < -14) m.y = H + 10;
          if (m.y > H + 14) m.y = -10;
        }

        const rgb = m.tint === 'primary' ? spec.primaryRgb : spec.secondaryRgb;
        const pulse =
          spec.kind === 'firefly' || spec.kind === 'astral'
            ? 0.55 + 0.45 * Math.sin(timeSec * 2.3 + m.phase)
            : 1;
        const alpha = m.alpha * 0.58 * pulse;

        if (spec.kind === 'sand' && m.streak) {
          ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = Math.max(0.7, m.size * 0.65);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(m.x + m.streak, m.y - m.streak * 0.16);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, Math.min(1.8, m.size), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    if (prefersReducedMotion || paused) {
      drawFrame(0, false);
      return;
    }

    let rafId = 0;
    const startMs = performance.now();
    let lastDrawMs = 0;
    const minIntervalMs = isCoarse ? 32 : 24;
    const tick = (now: number) => {
      if (now - lastDrawMs >= minIntervalMs) {
        lastDrawMs = now;
        drawFrame((now - startMs) / 1000, true);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [biomeIndex, enabled, paused]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      width={640}
      height={360}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[4] h-full w-full"
    />
  );
};
