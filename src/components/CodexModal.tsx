import React from 'react';
import { Volume2, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { REGIONS, STONES_OF_LORE } from '../game/story';
import type { MetaProgress } from '../game/types';
import {
  formatNumber,
  getLocalizedBossDialogue,
  getLocalizedRegion,
  getLocalizedStele,
  useLanguage,
} from '../i18n';

interface CodexModalProps {
  open: boolean;
  meta: MetaProgress;
  onClose: () => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({ open, meta, onClose }) => {
  const lang = useLanguage();
  const isEn = lang === 'en';

  if (!open) return null;

  const discovered = new Set(meta.discoveredSteles);

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-label={isEn ? 'Steles & Myths of Persia' : 'کتیبه‌ها و اسطوره‌های پارس'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#d9a441]/35 bg-[#160f28] p-6 text-[#f5e6c4] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#d9a441]/15 pb-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#f6d98a]">
              {isEn ? 'Steles & Myths of Persia' : 'کتیبه‌های پارس و اسطوره‌ها'}
            </h2>
            <p className="mt-1 text-xs text-[#cbb894]">
              {isEn ? 'Discovered Steles:' : 'کتیبه‌های کشف‌شده:'}{' '}
              <span className="tabular-nums font-semibold">
                {formatNumber(discovered.size, lang)}
              </span>{' '}
              {isEn ? 'of' : 'از'}{' '}
              <span className="tabular-nums font-semibold">
                {formatNumber(STONES_OF_LORE.length, lang)}
              </span>{' '}
              · {isEn ? 'Achievements:' : 'دستاوردها:'}{' '}
              <span className="tabular-nums font-semibold">
                {formatNumber(meta.achievements.length, lang)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close Steles Codex' : 'بستن کتیبه‌ها'}
            className="rounded-lg p-1.5 text-[#cbb894] transition-colors hover:bg-white/5 hover:text-[#f6d98a]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          <section>
            <h3 className="text-sm font-bold text-[#f6c453]">
              {isEn ? 'Ancient Cuneiform Steles' : 'کتیبه‌های میخی باستانی'}
            </h3>
            <p className="mt-1 text-xs text-[#cbb894]">
              {isEn
                ? 'Pass beside the glowing stone pillars across the trials to unlock their inscriptions and voice narration.'
                : 'در طول مراحل از کنار ستون‌های سنگی درخشان بگذرید تا متن و نریشن آن‌ها گشوده شود.'}
            </p>

            <div className="mt-3 divide-y divide-[#d9a441]/10">
              {STONES_OF_LORE.map((rawSt) => {
                const st = getLocalizedStele(rawSt, lang);
                const isFound = discovered.has(st.id);
                const rawReg = REGIONS[st.levelIndex];
                const regionName = rawReg ? getLocalizedRegion(rawReg, lang).name : '';
                return (
                  <div key={st.id} className="py-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <span className="text-sm font-bold text-[#f6d98a]">
                          {isFound ? st.title : isEn ? 'Undiscovered Stele' : 'کتیبه‌ی ناشناخته'}
                        </span>
                        <span className="ms-2 text-xs text-[#cbb894]">· {regionName}</span>
                      </div>
                      {isFound && (
                        <button
                          type="button"
                          onClick={() =>
                            soundEngine.say(st.text, st.speaker, true, { interrupt: true })
                          }
                          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-2.5 py-1 text-xs font-medium text-[#f6d98a] hover:bg-[#312154]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>{isEn ? 'Play Voice' : 'پخش صدا'}</span>
                        </button>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-6 text-[#e7d7b4]/85">
                      {isFound
                        ? st.text
                        : isEn
                          ? 'This stele has not yet been discovered in Persia.'
                          : 'این کتیبه هنوز در سرزمین‌های پارس کشف نشده است.'}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="border-t border-[#d9a441]/15 pt-5">
            <h3 className="text-sm font-bold text-[#f6c453]">
              {isEn ? 'Lords of Darkness (Seven Trial Bosses)' : 'فرمانروایان تاریکی (باس‌های هفت‌خوان)'}
            </h3>
            <div className="mt-3 divide-y divide-[#d9a441]/10">
              {[0, 3, 4, 5, 1, 6, 2].map((bt) => {
                const b = getLocalizedBossDialogue(bt, lang);
                const defeated = meta.achievements.includes(`boss-defeat-${bt}`);
                const seen = defeated || meta.achievements.includes(`boss-awaken-${bt}`);
                return (
                  <div key={bt} className="py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-bold text-[#f6d98a]">
                        {b.name} ·{' '}
                        <span className="text-xs font-normal text-[#cbb894]">
                          {defeated
                            ? isEn
                              ? 'Defeated'
                              : 'شکست‌خورده'
                            : seen
                              ? isEn
                                ? 'Encountered'
                                : 'دیدار شده'
                              : isEn
                                ? 'In the Shadows'
                                : 'در سایه'}
                        </span>
                      </span>
                      {seen && (
                        <button
                          type="button"
                          onClick={() =>
                            soundEngine.say(b.intro, b.speaker, true, { interrupt: true })
                          }
                          className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-2.5 py-1 text-xs font-medium text-[#f6d98a] hover:bg-[#312154]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>{isEn ? 'War Cry' : 'صدای مبارز'}</span>
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-6 text-[#e7d7b4]/80">
                      {seen
                        ? b.intro
                        : isEn
                          ? 'You have not yet faced this foe in battle.'
                          : 'هنوز در میدان نبرد با این اهریمن روبه‌رو نشده‌اید.'}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
