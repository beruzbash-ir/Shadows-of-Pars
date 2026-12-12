import React from 'react';

interface HeroAvatarMedallionProps {
  alt: string;
  sizeClassName?: string;
  variant?: 'sword' | 'mace' | 'bow';
}

const VARIANT_SHIFT: Record<'sword' | 'mace' | 'bow', string> = {
  sword: 'translate(-51.6%, -2.6%)',
  bow: 'translate(-17.8%, -2.8%)',
  mace: 'translate(-85.6%, -2.8%)',
};

export const HeroAvatarMedallion: React.FC<HeroAvatarMedallionProps> = ({
  alt,
  sizeClassName = 'h-12 w-12',
  variant = 'sword',
}) => {
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-xl border border-[#e8b84b]/65 shadow-[0_0_18px_rgba(185,92,247,0.3)] ${sizeClassName}`}
      style={{
        background:
          'radial-gradient(circle at 50% 38%, #fff6e2 0%, #f1d9a7 44%, #8244b8 84%, #240d42 100%)',
      }}
    >
      <img
        src="/assets/aistudio/Persian-Inspired_Warrior_Trio_57672cd1.webp"
        alt={alt}
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute top-0 left-1/2 max-w-none select-none mix-blend-multiply"
        style={{
          height: '460%',
          width: 'auto',
          transform: VARIANT_SHIFT[variant],
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 rounded-xl"
        style={{
          boxShadow: 'inset 0 0 10px rgba(34, 12, 58, 0.55)',
        }}
      />
    </div>
  );
};
