import React, { useEffect, useRef, useState } from 'react';
import { Volume2, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import {
  CHARACTERS,
  ENDINGS,
  SHADOW_PACT_FLAGS,
  SIDE_QUESTS,
  resolveEnding,
} from '../game/characters';
import { renderCharacterPortrait } from '../game/portrait';
import { BOSS_DIALOGUES, REGIONS, STONES_OF_LORE } from '../game/story';
import type { CharacterId, FacialMood, MetaProgress, QuestStatus } from '../game/types';
import {
  formatNumber,
  getLocalizedBossDialogue,
  getLocalizedCharacter,
  getLocalizedEnding,
  getLocalizedRegion,
  getLocalizedSideQuest,
  getLocalizedStele,
  useLanguage,
} from '../i18n';

interface CompanionsModalProps {
  open: boolean;
  meta: MetaProgress;
  heroMood: FacialMood;
  onClose: () => void;
}

const FEATURED_CHARACTERS: CharacterId[] = [
  'arsham',
  'mobed',
  'gordafarid',
  'mehrnaz',
  'qaren',
  'simorgh',
  'div',
  'haman',
  'aqrab',
  'bahman',
  'zahhak',
  'sepahbod',
  'ahriman',
];

const QUEST_STATUS_LABELS_FA: Record<QuestStatus, string> = {
  locked: 'آغاز نشده',
  active: 'در جریان',
  completed: 'تکمیل‌شده',
};

const QUEST_STATUS_LABELS_EN: Record<QuestStatus, string> = {
  locked: 'Not Started',
  active: 'In Progress',
  completed: 'Completed',
};

const PortraitCanvas: React.FC<{
  characterId: CharacterId;
  mood: FacialMood;
}> = ({ characterId, mood }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let tick = 0;
    const loop = () => {
      tick++;
      if (ref.current) {
        renderCharacterPortrait(ref.current, characterId, mood, tick, false);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [characterId, mood]);

  return (
    <canvas
      ref={ref}
      width={96}
      height={96}
      className="h-16 w-16 shrink-0 rounded-xl border border-[#d9a441]/30 bg-[#0d0719]"
    />
  );
};

export const CompanionsModal: React.FC<CompanionsModalProps> = ({
  open,
  meta,
  heroMood,
  onClose,
}) => {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const [tab, setTab] = useState<'characters' | 'quests' | 'steles' | 'endings'>('characters');

  if (!open) return null;

  const discoveredSteles = new Set(meta.discoveredSteles);
  const completedQuests = SIDE_QUESTS.filter(
    (q) => meta.questStatus[q.id] === 'completed'
  ).length;
  const storyFlags = meta.storyFlags ?? [];
  const choiceHistory = meta.choiceHistory ?? [];
  const shadowPactsCount = SHADOW_PACT_FLAGS.filter((f) => storyFlags.includes(f)).length;
  const projectedEnding = resolveEnding(meta.trust, meta.questStatus, meta.alignment, storyFlags);
  const currentEnding = meta.achievedEnding ?? projectedEnding;
  const currentEndingLoc = getLocalizedEnding(ENDINGS[currentEnding], lang);
  const questStatusLabels = isEn ? QUEST_STATUS_LABELS_EN : QUEST_STATUS_LABELS_FA;

  const getCharMood = (id: CharacterId): FacialMood => {
    if (id === 'arsham') return heroMood;
    if (
      id === 'div' ||
      id === 'haman' ||
      id === 'aqrab' ||
      id === 'bahman' ||
      id === 'zahhak' ||
      id === 'sepahbod' ||
      id === 'ahriman'
    )
      return 'angry';
    if (id === 'simorgh' || id === 'mehrnaz') return 'mystic';
    const t = meta.trust[id] ?? 0;
    if (t >= 40) return 'joyful';
    if (t < 10) return 'worried';
    return 'calm';
  };

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-label={isEn ? 'Companions, Side Quests & Destiny' : 'یاران، مأموریت‌های فرعی و سرنوشت'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="persian-scroll-frame max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#d9a441]/35 bg-[#160f28] p-6 text-[#f5e6c4]">
        <div className="flex items-start justify-between gap-4 border-b border-[#d9a441]/15 pb-4">
          <div>
            <h2 className="font-epic-display epic-gold-relief text-xl text-[#f6d98a] sm:text-2xl">
              {isEn ? 'Companions, Side Quests & Fate of Persia' : 'یاران، داستان‌های فرعی و سرنوشت پارس'}
            </h2>
            <p className="mt-1 text-xs text-[#cbb894]">
              {isEn ? 'Completed Quests:' : 'مأموریت‌های تکمیل‌شده:'}{' '}
              <span className="tabular-nums font-semibold text-[#f5e6c4]">
                {formatNumber(completedQuests, lang)}
              </span>{' '}
              {isEn ? 'of' : 'از'}{' '}
              <span className="tabular-nums font-semibold text-[#f5e6c4]">
                {formatNumber(SIDE_QUESTS.length, lang)}
              </span>{' '}
              · {isEn ? 'Honor:' : 'شرافت:'}{' '}
              <span className="tabular-nums font-semibold text-[#f6d98a]">
                {formatNumber(meta.alignment.honor, lang)}
              </span>{' '}
              · {isEn ? 'Wisdom:' : 'خرد:'}{' '}
              <span className="tabular-nums font-semibold text-[#a29bfe]">
                {formatNumber(meta.alignment.wisdom, lang)}
              </span>{' '}
              · {isEn ? 'Fury:' : 'خشم:'}{' '}
              <span className="tabular-nums font-semibold text-[#ff9f6a]">
                {formatNumber(meta.alignment.fury, lang)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'بستن'}
            className="rounded-lg p-1.5 text-[#cbb894] transition-colors hover:bg-white/5 hover:text-[#f6d98a]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-b border-[#d9a441]/15 pb-3 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('characters')}
            className={`rounded-lg px-3.5 py-1.5 transition-colors ${
              tab === 'characters'
                ? 'bg-[#d9a441] text-[#170e28]'
                : 'bg-[#23173e] text-[#cbb894] hover:text-[#f6d98a]'
            }`}
          >
            {isEn
              ? `Characters & Lore (${FEATURED_CHARACTERS.length})`
              : `چهره‌ها و پیشینه (${formatNumber(FEATURED_CHARACTERS.length, lang)})`}
          </button>
          <button
            type="button"
            onClick={() => setTab('quests')}
            className={`rounded-lg px-3.5 py-1.5 transition-colors ${
              tab === 'quests'
                ? 'bg-[#d9a441] text-[#170e28]'
                : 'bg-[#23173e] text-[#cbb894] hover:text-[#f6d98a]'
            }`}
          >
            {isEn
              ? `Side Quests (${completedQuests}/${SIDE_QUESTS.length})`
              : `داستان‌های فرعی (${formatNumber(completedQuests, lang)}/${formatNumber(SIDE_QUESTS.length, lang)})`}
          </button>
          <button
            type="button"
            onClick={() => setTab('steles')}
            className={`rounded-lg px-3.5 py-1.5 transition-colors ${
              tab === 'steles'
                ? 'bg-[#d9a441] text-[#170e28]'
                : 'bg-[#23173e] text-[#cbb894] hover:text-[#f6d98a]'
            }`}
          >
            {isEn
              ? `Steles & Bosses (${discoveredSteles.size}/${STONES_OF_LORE.length})`
              : `کتیبه‌ها و باس‌ها (${formatNumber(discoveredSteles.size, lang)}/${formatNumber(STONES_OF_LORE.length, lang)})`}
          </button>
          <button
            type="button"
            onClick={() => setTab('endings')}
            className={`rounded-lg px-3.5 py-1.5 transition-colors ${
              tab === 'endings'
                ? 'bg-[#d9a441] text-[#170e28]'
                : 'bg-[#23173e] text-[#cbb894] hover:text-[#f6d98a]'
            }`}
          >
            {isEn
              ? `Fate & Six Endings (${choiceHistory.length})`
              : `سرنوشت و پایان‌های شش‌گانه (${formatNumber(choiceHistory.length, lang)})`}
          </button>
        </div>

        {tab === 'characters' && (
          <div className="mt-4 divide-y divide-[#d9a441]/12">
            {FEATURED_CHARACTERS.map((id) => {
              const char = getLocalizedCharacter(CHARACTERS[id], lang);
              const isHostile =
                id === 'div' ||
                id === 'haman' ||
                id === 'aqrab' ||
                id === 'bahman' ||
                id === 'zahhak' ||
                id === 'sepahbod' ||
                id === 'ahriman';
              const trustVal = meta.trust[id] ?? char.initialTrust;
              return (
                <div key={id} className="flex items-start gap-4 py-4 first:pt-1">
                  <PortraitCanvas characterId={id} mood={getCharMood(id)} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-extrabold text-[#f6d98a]">
                          {char.name}{' '}
                          <span className="font-normal text-[#cbb894]">· {char.title}</span>
                        </h3>
                        <p className="mt-0.5 text-xs text-[#cbb894]/85">
                          {isEn ? 'Origin:' : 'خاستگاه:'} {char.regionLabel}
                          {!isHostile && id !== 'arsham' ? (
                            <>
                              {' '}
                              · {isEn ? 'Bond:' : 'میزان پیوند:'}{' '}
                              <span className="tabular-nums font-bold text-[#f5e6c4]">
                                {formatNumber(trustVal, lang)}
                              </span>
                            </>
                          ) : null}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          soundEngine.say(
                            `${char.name}, ${char.title}. ${char.backstory}`,
                            char.speaker,
                            true,
                            { interrupt: true }
                          )
                        }
                        className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d9a441]/30 bg-[#23173e] px-2.5 py-1 text-xs font-medium text-[#f6d98a] hover:bg-[#312154]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>{isEn ? 'Hear Lore' : 'شنیدن پیشینه'}</span>
                      </button>
                    </div>
                    <p className="mt-2 text-xs leading-6 text-[#e7d7b4]/90">
                      {char.backstory}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#f6c453]/90">
                      {isEn ? 'Main Story Role:' : 'پیوند با داستان اصلی:'} {char.mainPlotRole}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'quests' && (
          <div className="mt-4 space-y-4">
            {(meta.activeBlessings ?? []).length > 0 && (
              <div className="rounded-xl border border-[#7fe8a8]/30 bg-[#132520]/80 p-3.5">
                <p className="text-xs font-extrabold text-[#7fe8a8]">
                  {isEn
                    ? `Active Ancient Blessings (${meta.activeBlessings.length})`
                    : `برکت‌های باستانی فعال (${formatNumber(meta.activeBlessings.length, lang)})`}
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {SIDE_QUESTS.filter(
                    (q) => q.blessingId && meta.activeBlessings.includes(q.blessingId)
                  ).map((rawQ) => {
                    const q = getLocalizedSideQuest(rawQ, lang);
                    return (
                      <div
                        key={q.blessingId}
                        className="rounded-lg border border-[#7fe8a8]/20 bg-[#0d1917]/80 px-2.5 py-2"
                      >
                        <div className="text-xs font-bold text-[#f6d98a]">{q.blessingName}</div>
                        <div className="mt-0.5 text-[11px] leading-4 text-[#d8ece3]/85">
                          {q.blessingDesc}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="divide-y divide-[#d9a441]/12">
              {SIDE_QUESTS.map((rawQuest) => {
                const quest = getLocalizedSideQuest(rawQuest, lang);
                const status: QuestStatus = meta.questStatus[quest.id] ?? 'locked';
                const giver = getLocalizedCharacter(CHARACTERS[quest.giverId], lang);
                const rawRegion = REGIONS[quest.levelIndex];
                const region = rawRegion ? getLocalizedRegion(rawRegion, lang) : null;
                const sourceLabel =
                  quest.giverKind === 'stele'
                    ? isEn
                      ? 'Ancient Stele'
                      : 'کتیبهٔ باستانی'
                    : giver.name;
                const progress = Math.min(
                  quest.targetCount,
                  status === 'completed'
                    ? quest.targetCount
                    : (meta.questProgress?.[quest.id] ?? 0)
                );
                const pct = Math.round((progress / Math.max(1, quest.targetCount)) * 100);

                return (
                  <div key={quest.id} className="py-4 first:pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-[#f6d98a]">
                        {quest.title}
                      </h3>
                      <span
                        className={`text-xs font-bold ${
                          status === 'completed'
                            ? 'text-[#7fe8a8]'
                            : status === 'active'
                              ? 'text-[#f6d98a]'
                              : 'text-[#cbb894]/70'
                        }`}
                      >
                        {isEn ? 'Status:' : 'وضعیت:'} {questStatusLabels[status]}
                        {status === 'active' && quest.targetCount > 1 && (
                          <span className="ms-1.5 tabular-nums text-[#9ceeff]">
                            ({formatNumber(progress, lang)}/{formatNumber(quest.targetCount, lang)})
                          </span>
                        )}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#cbb894]">
                      {isEn ? 'Given by:' : 'محول‌شده از:'} {sourceLabel} ·{' '}
                      {isEn ? 'Region:' : 'منطقه:'} {region?.name || ''} ·{' '}
                      {isEn ? 'Objective:' : 'هدف:'} {quest.relicTitle}
                    </p>
                    {status === 'active' && quest.targetCount > 1 && (
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-[#23173e]">
                        <div
                          className="h-full bg-[#f6d98a] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                    <p className="mt-2 text-xs leading-6 text-[#e7d7b4]/90">
                      {quest.summary}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#f6c453]">
                      {isEn ? 'Story Impact:' : 'تأثیر بر داستان اصلی:'} {quest.mainStoryImpact}
                    </p>
                    <p className="mt-1 text-xs text-[#7fe8a8]/90">
                      {isEn ? 'Reward:' : 'پاداش:'} {quest.rewardText}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'steles' && (
          <div className="mt-4 space-y-6">
            <section>
              <h3 className="text-sm font-bold text-[#f6c453]">
                {isEn ? 'Ancient Cuneiform Steles' : 'کتیبه‌های میخی باستانی'}
              </h3>
              <div className="mt-2 divide-y divide-[#d9a441]/10">
                {STONES_OF_LORE.map((rawSt) => {
                  const st = getLocalizedStele(rawSt, lang);
                  const isFound = discoveredSteles.has(st.id);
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

            <section className="border-t border-[#d9a441]/15 pt-4">
              <h3 className="text-sm font-bold text-[#f6c453]">
                {isEn ? 'Lords of Darkness (Seven Trial Bosses)' : 'فرمانروایان تاریکی (باس‌های هفت‌خوان)'}
              </h3>
              <div className="mt-2 divide-y divide-[#d9a441]/10">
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
        )}

        {tab === 'endings' && (
          <div className="mt-4 space-y-5">
            <div className="rounded-xl border border-[#d9a441]/25 bg-[#1e1438] p-4">
              <p className="text-xs font-bold text-[#f6c453]">
                {meta.achievedEnding
                  ? isEn
                    ? 'Ending Achieved in This Campaign:'
                    : 'پایان رقم‌خورده در این نبرد:'
                  : isEn
                    ? 'Current Destiny Trajectory Based on Your Choices & Quests:'
                    : 'مسیر کنونی سرنوشت بر پایهٔ انتخاب‌ها و مأموریت‌های شما:'}
              </p>
              <h3 className="mt-1 text-base font-extrabold text-[#f6d98a]">
                {currentEndingLoc.title}
              </h3>
              <p className="mt-1 text-xs text-[#cbb894]">
                {currentEndingLoc.subtitle}
                {shadowPactsCount > 0 && (
                  <>
                    {' '}
                    · {isEn ? 'Shadow Pacts Accepted:' : 'پیمان‌های سایه پذیرفته‌شده:'}{' '}
                    <strong className="tabular-nums text-[#c084fc]">
                      {formatNumber(shadowPactsCount, lang)}
                    </strong>
                  </>
                )}
              </p>
            </div>

            <div className="divide-y divide-[#d9a441]/12">
              {Object.values(ENDINGS).map((rawEnding) => {
                const ending = getLocalizedEnding(rawEnding, lang);
                const isSelected = ending.id === currentEnding;
                const requirement = isEn
                  ? ending.id === 'united_dawn'
                    ? 'High Honor, strong bonds with companions (Mobed, Gordafarid, Qaren), and unity quests completed.'
                    : ending.id === 'eternal_stars'
                      ? 'Dominant Wisdom, bond with Mehrnaz and Simorgh, and sealing the Astral Mirror Pact.'
                      : ending.id === 'phoenix_rebirth'
                        ? 'Honor & Wisdom (≥4 each), Mobed’s trust, and merciful or sacrificial deeds (Persepolis, Lut, or Alborz Beacon).'
                        : ending.id === 'iron_sovereign'
                          ? 'Fury & Wisdom mastery (Fury ≥4, Wisdom ≥3), Qaren’s bond, and tactical siege operations.'
                          : ending.id === 'shadow_crown'
                            ? 'Accepting at least 2 Shadow Pacts across the Seven Trials or claiming the Crown of Eclipse at Ecbatana.'
                            : 'Dominant solitary Fury or keeping companions distant and fighting the final duel alone.'
                  : ending.id === 'united_dawn'
                    ? 'شرافت بالا، اعتماد به یاران (موبد، گردآفرید، قارن) و تکمیل مأموریت‌های همبستگی.'
                    : ending.id === 'eternal_stars'
                      ? 'برتری گرایش خرد، همراهی با مهرناز و سیمرغ و بستن پیمان آینهٔ اختران.'
                      : ending.id === 'phoenix_rebirth'
                        ? 'هم‌نشینی شرافت و خرد (دست‌کم ۴ در هر دو)، اعتماد موبد و انتخاب‌های بخشش یا ایثار در پارسه، لوت یا مشعل البرز.'
                        : ending.id === 'iron_sovereign'
                          ? 'برتری تاکتیکی (خشم ≥۴ و خرد ≥۳)، پیوند با قارن و اجرای عملیات محاصره در هیرکان، دماوند یا پاسارگاد.'
                          : ending.id === 'shadow_crown'
                            ? 'پذیرش دست‌کم ۲ پیمان سایه در طول هفت‌خوان یا تصرف تاج کسوف در دوراهی هگمتانه.'
                            : 'برتری خشمِ فردی یا دوری از یاران و اتکا به نبرد تنهایی در هگمتانه.';

                return (
                  <div
                    key={ending.id}
                    className={`py-4 ${isSelected ? 'bg-[#d9a441]/8 px-3 -mx-3 rounded-xl' : ''}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-epic-display text-base" style={{ color: ending.color }}>
                        {ending.title}
                      </h4>
                      {isSelected && (
                        <span className="rounded border border-[#f6d98a]/40 bg-[#271b42] px-2 py-0.5 text-[11px] font-bold text-[#f6d98a]">
                          {meta.achievedEnding
                            ? isEn
                              ? 'Achieved'
                              : 'تکمیل‌شده'
                            : isEn
                              ? 'Current Path'
                              : 'مسیر فعلی'}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#cbb894]">
                      {isEn ? 'Requirement:' : 'شرط دستیابی:'} {requirement}
                    </p>
                    <p className="font-epic-literary mt-2 text-xs leading-6 text-[#e7d7b4]/95 sm:text-[13px]">
                      {ending.narration}
                    </p>
                    <p className="font-epic-literary mt-1.5 text-xs text-[#cbb894]/90">
                      {ending.epilogue}
                    </p>
                  </div>
                );
              })}
            </div>

            <section className="border-t border-[#d9a441]/15 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#f6c453]">
                  {isEn ? 'Chronicle of Choices & Consequences' : 'کارنامهٔ انتخاب‌ها و پیامدهای داستانی'}
                </h3>
                <span className="tabular-nums text-xs text-[#cbb894]">
                  {isEn
                    ? `${choiceHistory.length} decisions recorded`
                    : `${formatNumber(choiceHistory.length, lang)} تصمیم ثبت‌شده`}
                </span>
              </div>
              {choiceHistory.length === 0 ? (
                <p className="mt-2 text-xs leading-6 text-[#cbb894]/80">
                  {isEn
                    ? 'You have not yet made a decision at any moral or strategic crossroad. Your choices across each Trial and with companions shape this chronicle and the final ending.'
                    : 'هنوز در دوراهی‌های اخلاقی یا استراتژیک هفت‌خوان تصمیمی نگرفته‌اید. انتخاب‌های شما در طول هر خوان و در گفتگو با یاران، این کارنامه و فرجام نهایی را شکل می‌دهند.'}
                </p>
              ) : (
                <div className="mt-3 divide-y divide-[#d9a441]/10">
                  {choiceHistory.map((rec) => {
                    const rawReg = REGIONS[rec.levelIndex];
                    const regionName = rawReg
                      ? getLocalizedRegion(rawReg, lang).name
                      : isEn
                        ? `Trial ${rec.levelIndex + 1}`
                        : `خوان ${formatNumber(rec.levelIndex + 1, lang)}`;
                    const catLabel =
                      rec.category === 'strategic'
                        ? isEn
                          ? 'Strategic Choice'
                          : 'تصمیم استراتژیک'
                        : isEn
                          ? 'Moral Dilemma'
                          : 'دوراهی اخلاقی';
                    const steeredEnding =
                      rec.resultingEndingId && ENDINGS[rec.resultingEndingId]
                        ? getLocalizedEnding(ENDINGS[rec.resultingEndingId], lang)
                        : null;
                    const deltaParts: string[] = [];
                    if (rec.alignmentDelta?.honor) {
                      deltaParts.push(
                        `${isEn ? 'Honor' : 'شرافت'} +${formatNumber(rec.alignmentDelta.honor, lang)}`
                      );
                    }
                    if (rec.alignmentDelta?.wisdom) {
                      deltaParts.push(
                        `${isEn ? 'Wisdom' : 'حکمت'} +${formatNumber(rec.alignmentDelta.wisdom, lang)}`
                      );
                    }
                    if (rec.alignmentDelta?.fury) {
                      deltaParts.push(
                        `${isEn ? 'Fury' : 'خشم'} +${formatNumber(rec.alignmentDelta.fury, lang)}`
                      );
                    }
                    return (
                      <div key={rec.eventId} className="py-3 first:pt-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#f6d98a]">{rec.eventTitle}</span>
                          <span className="text-[#cbb894]">
                            {regionName} · {catLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[#e7d7b4]">
                          {isEn ? 'Your Choice:' : 'انتخاب شما:'} {rec.choiceLabel}
                        </p>
                        <p className="font-epic-literary mt-0.5 text-xs leading-relaxed text-[#7fe8a8]/90">
                          {isEn ? 'Consequence:' : 'پیامد داستانی:'} {rec.consequenceSummary}
                        </p>
                        {(steeredEnding || deltaParts.length > 0 || rec.unlockedByFlag) && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                            {steeredEnding && (
                              <span
                                className="rounded border border-white/15 bg-black/25 px-2 py-0.5 font-semibold"
                                style={{ color: steeredEnding.color }}
                              >
                                ◆ {isEn ? 'Path:' : 'مسیر:'} {steeredEnding.title}
                              </span>
                            )}
                            {deltaParts.length > 0 && (
                              <span className="rounded border border-[#d9a441]/25 bg-[#201538] px-2 py-0.5 tabular-nums text-[#f6d98a]">
                                {deltaParts.join(' · ')}
                              </span>
                            )}
                            {rec.unlockedByFlag && (
                              <span className="rounded border border-[#7fe8ff]/35 bg-[#10263f] px-2 py-0.5 font-semibold text-[#9ceeff]">
                                ✦ {isEn ? 'Unlocked via Prior Synergy' : 'گشوده‌شده با پیوند پیشین'}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
