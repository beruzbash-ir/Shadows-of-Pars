import React from 'react';
import { Globe } from 'lucide-react';
import type { Language } from '../game/types';
import { setLanguage, useLanguage } from '../i18n';

interface LanguageSwitcherProps {
  value?: Language;
  onChange?: (lang: Language) => void;
  compact?: boolean;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  const activeLang = useLanguage();
  const current: Language = value ?? activeLang;

  const handleSelect = (next: Language) => {
    if (next === current) return;
    setLanguage(next);
    onChange?.(next);
  };

  return (
    <div
      className={`inline-flex items-center gap-2 ${compact ? '' : 'w-full flex-wrap justify-between'}`}
    >
      {!compact && (
        <span className="flex items-center gap-1.5 text-xs font-bold text-[#f5e6c4] sm:text-sm">
          <Globe className="h-4 w-4 shrink-0 text-[#d9a441]" />
          <span>{current === 'en' ? 'Language / زبان' : 'زبان بازی / Language'}</span>
        </span>
      )}

      <div
        role="group"
        aria-label={current === 'en' ? 'Select game language' : 'انتخاب زبان بازی'}
        className="inline-flex shrink-0 items-center rounded-lg border border-[#d9a441]/35 bg-[#120b22] p-0.5"
      >
        <button
          type="button"
          aria-pressed={current === 'fa'}
          onClick={() => handleSelect('fa')}
          className={`flex min-h-[34px] items-center justify-center whitespace-nowrap rounded-md px-3 text-xs font-bold transition-colors ${
            current === 'fa'
              ? 'bg-[#d9a441] text-[#170e28] shadow-sm'
              : 'text-[#cbb894] hover:text-[#f6d98a]'
          }`}
        >
          فارسی
        </button>
        <button
          type="button"
          aria-pressed={current === 'en'}
          onClick={() => handleSelect('en')}
          className={`flex min-h-[34px] items-center justify-center whitespace-nowrap rounded-md px-3 text-xs font-bold transition-colors ${
            current === 'en'
              ? 'bg-[#7fe8ff] text-[#0c1626] shadow-sm'
              : 'text-[#cbb894] hover:text-[#c7f5ff]'
          }`}
        >
          English
        </button>
      </div>
    </div>
  );
};
