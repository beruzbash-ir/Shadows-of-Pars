import React, { useEffect, useRef, useState } from 'react';

interface StartHeroEntranceProps {
  heroName: string;
  active: boolean;
  onSettled?: () => void;
}

interface SimurghParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  orbitAngle: number;
  orbitRadius: number;
  swirlSpeed: number;
}

const GOLD_PALETTE = ['#ffe9a8', '#f6c858', '#e8b84b', '#d495ff', '#b95cf7', '#fff4d4'];

export const StartHeroEntrance: React.FC<StartHeroEntranceProps> = ({
  heroName,
  active,
  onSettled,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stage, setStage] = useState<'center' | 'morph' | 'settled'>('center');

  useEffect(() => {
    if (!active) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setStage('settled');
      onSettled?.();
      return;
    }

    setStage('center');
    const tMorph = window.setTimeout(() => setStage('morph'), 480);
    const tDone = window.setTimeout(() => {
      setStage('settled');
      onSettled?.();
    }, 820);

    return () => {
      window.clearTimeout(tMorph);
      window.clearTimeout(tDone);
    };
  }, [active, onSettled]);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    const startTs = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(320, w);
      height = Math.max(240, h);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: SimurghParticle[] = [];
    const spawnBurst = (count: number, radiusMax: number, outwardSpeed: number) => {
      const cx = width * 0.5;
      const cy = height * 0.49;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const r = 12 + Math.random() * radiusMax;
        const speed = (0.35 + Math.random() * 0.9) * outwardSpeed;
        particles.push({
          x: cx + Math.cos(angle) * r * 0.5,
          y: cy + Math.sin(angle) * r * 0.5,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.35,
          size: 1.5 + Math.random() * 2.8,
          alpha: 0.72 + Math.random() * 0.28,
          life: 0,
          maxLife: 46 + Math.random() * 48,
          color: GOLD_PALETTE[Math.floor(Math.random() * GOLD_PALETTE.length)],
          orbitAngle: angle,
          orbitRadius: r,
          swirlSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.02 + Math.random() * 0.03),
        });
      }
    };

    // Initial grand Simurgh vortex burst
    spawnBurst(40, 140, 2.0);

    const handleResize = () => resize();
    window.addEventListener('resize', handleResize);

    const draw = (now: number) => {
      const elapsed = now - startTs;
      const cx = width * 0.5;
      const cy = height * 0.49;

      ctx.clearRect(0, 0, width, height);

      // Expanding royal Simurgh halo ring during first 1.2s
      if (elapsed < 1200) {
        const p = Math.min(1, elapsed / 1150);
        const ringRadius = 42 + p * Math.min(width, height) * 0.36;
        const ringAlpha = Math.max(0, (1 - p) * 0.55);

        const aura = ctx.createRadialGradient(cx, cy, 8, cx, cy, ringRadius * 1.12);
        aura.addColorStop(0, `rgba(255, 226, 138, ${0.28 * (1 - p)})`);
        aura.addColorStop(0.48, `rgba(185, 92, 247, ${0.22 * (1 - p)})`);
        aura.addColorStop(1, 'rgba(90, 24, 116, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(cx, cy, ringRadius * 1.12, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(246, 208, 112, ${ringAlpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(199, 125, 255, ${ringAlpha * 0.68})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(cx, cy, ringRadius * 0.76, elapsed * 0.002, elapsed * 0.002 + Math.PI * 1.55);
        ctx.stroke();
      }

      // Gentle ambient Simurgh motes around screen
      if (elapsed < 900 && particles.length < 62 && Math.random() < 0.55) {
        spawnBurst(2, 115, 1.35);
      } else if (particles.length < 18 && Math.random() < 0.2) {
        particles.push({
          x: Math.random() * width,
          y: height * (0.35 + Math.random() * 0.6),
          vx: (Math.random() - 0.5) * 0.32,
          vy: -0.22 - Math.random() * 0.36,
          size: 1.1 + Math.random() * 1.5,
          alpha: 0.4 + Math.random() * 0.28,
          life: 0,
          maxLife: 110 + Math.random() * 90,
          color: Math.random() > 0.35 ? '#f6d274' : '#d49eff',
          orbitAngle: 0,
          orbitRadius: 0,
          swirlSpeed: 0,
        });
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += 1;
        if (pt.life >= pt.maxLife) {
          particles[i] = particles[particles.length - 1];
          particles.pop();
          continue;
        }
        if (pt.orbitRadius > 0 && elapsed < 1100) {
          pt.orbitAngle += pt.swirlSpeed;
          pt.x += pt.vx + Math.cos(pt.orbitAngle + Math.PI / 2) * 0.5;
          pt.y += pt.vy + Math.sin(pt.orbitAngle + Math.PI / 2) * 0.32;
          pt.vx *= 0.982;
          pt.vy *= 0.982;
        } else {
          pt.x += pt.vx;
          pt.y += pt.vy;
        }

        const lifePct = pt.life / pt.maxLife;
        const fade = lifePct < 0.2 ? lifePct / 0.2 : Math.max(0, 1 - (lifePct - 0.2) / 0.8);
        const curAlpha = pt.alpha * fade;

        ctx.fillStyle = pt.color;
        ctx.globalAlpha = curAlpha * 0.24;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * 2.0, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = curAlpha;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-10 overflow-hidden transition-opacity duration-500 ${
        stage === 'settled' ? 'opacity-85' : 'opacity-100'
      }`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="h-full w-full" data-hero={heroName} />
    </div>
  );
};
