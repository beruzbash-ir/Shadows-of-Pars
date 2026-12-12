import { useSyncExternalStore } from 'react';
import type {
  AbilityKey,
  AchievementCategory,
  AchievementDef,
  AchievementRarity,
  AncientRelicDef,
  BowUpgradeTier,
  CharacterId,
  CharacterProfile,
  DialogueNarrativeStep,
  DialogueNode,
  EndingId,
  EndingInfo,
  FacialMood,
  Language,
  MaceUpgradeTier,
  QuiverUpgradeTier,
  RegionInfo,
  SideQuestDef,
  SpeakerRole,
  StageUpgradeKey,
  SteleEntry,
  WeaponUpgradeTier,
} from '../game/types';
import type { SkillBranchId, SkillNodeDef } from '../game/skills';
import { getSkillById } from '../game/skills';
import type { StageUpgradeDef } from '../game/upgrades';
import type { ShardBiomeMotif } from '../game/ancientRelics';
import type { SevenTrialPuzzleDef } from '../game/puzzles';
import type { KhanEncyclopediaEntry } from '../game/encyclopedia';
import type { BiomeUiTheme } from '../game/biomeThemes';
import type { KhanTileBlueprint } from '../game/panoramas';
import {
  ABILITY_LORE,
  ABILITY_NAMES,
  BOSS_DIALOGUES,
  INTRO_BEATS,
  LEVEL_STORY_BEATS,
  PUZZLE_SPELL_BREAK_NARRATION,
  REGIONS,
  SPEAKER_LABELS,
  getEndingVideoBeats,
  type EndingVideoBeat,
} from '../game/story';
import {
  DIALOGUE_NODES,
  SHADOW_PACT_FLAGS,
} from '../game/characters';
import {
  ABILITY_LORE_EN,
  ABILITY_NAMES_EN,
  ACHIEVEMENTS_EN,
  ACHIEVEMENT_CATEGORIES_EN,
  ACHIEVEMENT_RARITIES_EN,
  ANCIENT_RELICS_EN,
  ANCIENT_SHARDS_EN,
  BIOME_UI_THEMES_EN,
  BOSS_DIALOGUES_EN,
  BOW_TIERS_EN,
  CHARACTERS_EN,
  DIALOGUE_NODES_EN,
  ENDINGS_EN,
  INTRO_BEATS_EN,
  KHAN_ENCYCLOPEDIA_EN,
  KHAN_TILE_BLUEPRINTS_EN,
  LEVELS_META_EN,
  LEVEL_STORY_BEATS_EN,
  MACE_TIERS_EN,
  PERSIAN_3D_BACKDROPS_EN,
  PUZZLE_SPELL_BREAK_NARRATION_EN,
  QUIVER_TIERS_EN,
  REACTIVE_NOTES_EN,
  REGIONS_EN,
  SEVEN_TRIAL_PUZZLES_EN,
  SHARD_BIOME_MOTIFS_EN,
  SIDE_QUESTS_EN,
  SKILL_BRANCH_INFO_EN,
  SKILL_TREE_NODES_EN,
  SPEAKER_LABELS_EN,
  STAGE_UPGRADE_DEFS_EN,
  STONES_OF_LORE_EN,
  STORY_ECHO_EN,
  TRIAL_EVENTS_EN,
  WEAPON_TIERS_EN,
  getEndingVideoBeatsEn,
} from './gameContentEn';

const LANG_STORAGE_KEY = 'shadows_lang_v1';

const PAGE_META: Record<Language, { title: string; description: string }> = {
  fa: {
    title: 'سایه‌های پارس · آخرین نگهبان نور',
    description:
      'بازی اکشن-پلتفرمر اسطوره‌ای سایه‌های پارس با روایت صوتی فارسی، داستان حماسی هفت‌خوان و گرافیک سینمایی.',
  },
  en: {
    title: 'Shadows of Persia · Last Guardian of Light',
    description:
      'Mythic Persian action-platformer across the Seven Trials with interactive storytelling, companions, and branching endings.',
  },
};

function readInitialLanguage(): Language {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'fa') return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'fa';
}

let currentLang: Language = readInitialLanguage();
const listeners = new Set<() => void>();

export function applyDocumentLanguage(lang: Language): void {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === 'en' ? 'ltr' : 'rtl';
  document.title = PAGE_META[lang].title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', PAGE_META[lang].description);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', PAGE_META[lang].title);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', PAGE_META[lang].description);
}

// Sync DOM immediately on initial module load
applyDocumentLanguage(currentLang);

export function getLanguage(): Language {
  return currentLang;
}

export function setLanguage(lang: Language): void {
  const next: Language = lang === 'en' ? 'en' : 'fa';
  const changed = next !== currentLang;
  currentLang = next;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    }
  } catch {
    // ignore storage errors
  }
  applyDocumentLanguage(next);
  if (changed) {
    listeners.forEach((cb) => cb());
  }
}

export function subscribeLanguage(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useLanguage(): Language {
  return useSyncExternalStore(subscribeLanguage, getLanguage, () => 'fa');
}

export function formatNumber(n: number, lang: Language = getLanguage()): string {
  const safe = Number.isFinite(n) ? n : 0;
  try {
    return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'fa-IR').format(safe);
  } catch {
    return String(safe);
  }
}

export function formatDateTime(
  ts: number,
  options?: Intl.DateTimeFormatOptions,
  lang: Language = getLanguage()
): string {
  try {
    return new Intl.DateTimeFormat(
      lang === 'en' ? 'en-US' : 'fa-IR',
      options ?? {
        hour: '2-digit',
        minute: '2-digit',
        day: 'numeric',
        month: 'short',
      }
    ).format(ts);
  } catch {
    return new Date(ts).toLocaleString();
  }
}

export function getLocalizedSpeakerLabel(
  role: SpeakerRole,
  lang: Language = getLanguage()
): string {
  if (lang === 'en') {
    return SPEAKER_LABELS_EN[role] || SPEAKER_LABELS_EN.narrator;
  }
  return SPEAKER_LABELS[role] || SPEAKER_LABELS.narrator;
}

export function getLocalizedAbilityName(
  key: AbilityKey,
  lang: Language = getLanguage()
): string {
  return lang === 'en' ? ABILITY_NAMES_EN[key] : ABILITY_NAMES[key];
}

export function getLocalizedAbilityLore(
  key: AbilityKey,
  lang: Language = getLanguage()
): string {
  return lang === 'en' ? ABILITY_LORE_EN[key] : ABILITY_LORE[key];
}

export function getLocalizedIntroBeats(lang: Language = getLanguage()) {
  return lang === 'en' ? INTRO_BEATS_EN : INTRO_BEATS;
}

export function getLocalizedPuzzleSpellBreakNarration(
  lang: Language = getLanguage()
): string {
  return lang === 'en' ? PUZZLE_SPELL_BREAK_NARRATION_EN : PUZZLE_SPELL_BREAK_NARRATION;
}

export function getLocalizedEndingVideoBeats(
  endingId: EndingId,
  lang: Language = getLanguage()
): EndingVideoBeat[] {
  return lang === 'en' ? getEndingVideoBeatsEn(endingId) : getEndingVideoBeats(endingId);
}

export function getLocalizedRegion(
  region: RegionInfo,
  lang: Language = getLanguage()
): RegionInfo {
  if (lang !== 'en') return region;
  const tr = REGIONS_EN[region.id];
  if (!tr) return region;
  return {
    ...region,
    name: tr.name,
    shortDesc: tr.shortDesc,
    chronicle: tr.chronicle,
    atmosphereMood: tr.atmosphereMood,
    epicAtmosphere: tr.epicAtmosphere,
    biomeLabel: tr.biomeLabel,
    bossName: tr.bossName,
  };
}

export function getLocalizedRegions(lang: Language = getLanguage()): RegionInfo[] {
  return REGIONS.map((r) => getLocalizedRegion(r, lang));
}

export function getLocalizedLevelStoryBeats(
  levelIndex: number,
  lang: Language = getLanguage()
): string[] {
  if (lang === 'en') {
    return LEVEL_STORY_BEATS_EN[levelIndex] || LEVEL_STORY_BEATS_EN[0];
  }
  return LEVEL_STORY_BEATS[levelIndex] || LEVEL_STORY_BEATS[0];
}

export function getLocalizedStele(
  stele: SteleEntry,
  lang: Language = getLanguage()
): SteleEntry {
  if (lang !== 'en') return stele;
  const tr = STONES_OF_LORE_EN[stele.id];
  if (!tr) return stele;
  return {
    ...stele,
    title: tr.title,
    text: tr.text,
  };
}

export function getLocalizedBossDialogue(
  bossType: number,
  lang: Language = getLanguage()
) {
  const base = BOSS_DIALOGUES[bossType] || BOSS_DIALOGUES[0];
  if (lang !== 'en') return base;
  const tr = BOSS_DIALOGUES_EN[bossType] || BOSS_DIALOGUES_EN[0];
  return {
    ...base,
    name: tr.name,
    intro: tr.intro,
    phase2: tr.phase2,
    defeat: tr.defeat,
  };
}

export function getLocalizedCharacter(
  char: CharacterProfile,
  lang: Language = getLanguage()
): CharacterProfile {
  if (lang !== 'en') return char;
  const tr = CHARACTERS_EN[char.id];
  if (!tr) return char;
  return {
    ...char,
    name: tr.name,
    title: tr.title,
    regionLabel: tr.regionLabel,
    backstory: tr.backstory,
    mainPlotRole: tr.mainPlotRole,
  };
}

export function getLocalizedSideQuest(
  quest: SideQuestDef,
  lang: Language = getLanguage()
): SideQuestDef {
  if (lang !== 'en') return quest;
  const tr = SIDE_QUESTS_EN[quest.id];
  if (!tr) return quest;
  return {
    ...quest,
    title: tr.title,
    relicTitle: tr.relicTitle,
    relicDesc: tr.relicDesc,
    summary: tr.summary,
    mainStoryImpact: tr.mainStoryImpact,
    rewardText: tr.rewardText,
    blessingName: tr.blessingName,
    blessingDesc: tr.blessingDesc,
  };
}

export function getLocalizedDialogueNode(
  node: DialogueNode,
  lang: Language = getLanguage()
): DialogueNode {
  if (lang !== 'en') return node;
  const tr = DIALOGUE_NODES_EN[node.id];
  if (!tr) return node;
  return {
    ...node,
    dilemmaTitle: tr.dilemmaTitle ?? node.dilemmaTitle,
    contextNote: tr.contextNote ?? node.contextNote,
    text: tr.text,
    choices: node.choices.map((ch) => {
      const chTr = tr.choices[ch.id];
      if (!chTr) return ch;
      return {
        ...ch,
        label: chTr.label,
        consequenceHint: chTr.consequenceHint,
        consequenceSummary: chTr.consequenceSummary ?? ch.consequenceSummary,
        outcomeMessage: chTr.outcomeMessage,
      };
    }),
  };
}

const ENCOUNTER_REGION_MAP: Record<string, number> = {
  'mobed-l0': 0,
  'crossroad-0': 0,
  'gordafarid-l1': 1,
  'crossroad-1': 1,
  'mobed-l2': 2,
  'crossroad-2': 2,
  'mehrnaz-l3': 3,
  'crossroad-3': 3,
  'qaren-l4': 4,
  'crossroad-4': 4,
  'gordafarid-l5': 5,
  'crossroad-5': 5,
  'simorgh-l6': 6,
  'council-l6': 6,
  'crossroad-6': 6,
};

export function getLocalizedInteractiveStorySteps(
  encounterId: string,
  storyFlags: string[],
  trust: Record<CharacterId, number>,
  baseSpeaker: SpeakerRole,
  baseMood: FacialMood,
  dilemmaText: string,
  lang: Language = getLanguage()
): DialogueNarrativeStep[] {
  const has = (flag: string) => storyFlags.includes(flag);
  const regionIdx = ENCOUNTER_REGION_MAP[encounterId] ?? 0;
  const baseRegion = REGIONS[regionIdx] || REGIONS[0];
  const region = getLocalizedRegion(baseRegion, lang);
  const isEn = lang === 'en';
  const steps: DialogueNarrativeStep[] = [];

  if (encounterId.startsWith('crossroad-')) {
    steps.push({
      speaker: 'narrator',
      speakerName: isEn ? STORY_ECHO_EN.narratorLabel : 'راوی حماسه‌سرا',
      mood: 'mystic',
      atmosphereTag: `${region.name} · ${region.atmosphereMood}`,
      text: region.epicAtmosphere,
    });
  }

  const shadowPacts = SHADOW_PACT_FLAGS.filter((f) => has(f)).length;
  const echoParts: string[] = [];

  if (has('saved-persepolis-captives')) {
    echoParts.push(
      isEn
        ? STORY_ECHO_EN.savedPersepolis
        : 'پژواکِ رهایی اسیران تخت جمشید، امید را در دل مردم شهرها زنده کرده است.'
    );
  } else if (has('abandoned-persepolis-captives')) {
    echoParts.push(
      isEn
        ? STORY_ECHO_EN.abandonedPersepolis
        : 'سایهٔ خاموشی از تالار صدستون و چشمان اشکبارِ جاماندگان هنوز در یادها سنگینی می‌کند.'
    );
  } else if (has('persepolis-fire-trap')) {
    echoParts.push(
      isEn
        ? STORY_ECHO_EN.fireTrapPersepolis
        : 'داستانِ آتش‌بند هوشمندانهٔ تو در دهلیزهای پارسه زبانزد دیده‌بانان شده است.'
    );
  }

  if (has('rescued-hyrcanian-caravan')) {
    echoParts.push(
      isEn
        ? STORY_ECHO_EN.rescuedCaravan
        : 'کاروانِ نجات‌یافتهٔ هیرکان پیمان بسته‌اند در نبرد سرنوشت کنار تو شمشیر بزنند.'
    );
  } else if (has('sabotaged-akvan-depot')) {
    echoParts.push(
      isEn
        ? STORY_ECHO_EN.sabotagedAkvan
        : 'انهدام تدارکات دیو اکوان، خطوط سپاه سایه را در سراسر مسیر آشفته ساخته است.'
    );
  }

  if (has('spared-lut-scout')) {
    echoParts.push(
      isEn
        ? STORY_ECHO_EN.sparedLut
        : 'گذشتِ تو از دیده‌بان تشنهٔ کویر لوت نشان داد که دادگری از شمشیر برّان‌تر است.'
    );
  }

  if (has('embraced-simorgh-wisdom')) {
    echoParts.push(
      isEn
        ? STORY_ECHO_EN.simorghWisdom
        : 'فروغِ پرِ سیمرغ و خرد ستاره‌شمار، رمزهای کهن هفت‌حصار را پیش رویت گشوده است.'
    );
  } else if (has('alborz-persepolis-beacon')) {
    echoParts.push(
      isEn
        ? STORY_ECHO_EN.alborzBeacon
        : 'مشعلِ پارسه بر قلهٔ البرز همچنان می‌سوزد و پیوند آتش و ستارگان را زنده نگاه داشته است.'
    );
  } else if (has('sacrificed-farr-for-chains')) {
    echoParts.push(
      isEn
        ? STORY_ECHO_EN.farrChains
        : 'ایثارِ فرّ ایزدی برای بستن دوبارهٔ بندهای کاوه، پهلوانان البرز و دماوند را به وجد آورد.'
    );
  } else if (has('diverted-damavand-lava')) {
    echoParts.push(
      isEn
        ? STORY_ECHO_EN.divertedLava
        : 'تدبیر تو در انحراف گدازه‌های دماوند راه سپاه دشمن را بست و آوازهٔ هوش رزم‌ات را پراکند.'
    );
  }

  if (has('extracted-ecbatana-blueprint')) {
    echoParts.push(
      isEn
        ? STORY_ECHO_EN.ecbatanaBlueprint
        : 'نقشهٔ رخنه در هفت‌حصارِ هگمتانه در دستان توست و آمادهٔ ضربهٔ نهایی است.'
    );
  }

  if (shadowPacts >= 1) {
    echoParts.push(
      shadowPacts >= 2
        ? isEn
          ? STORY_ECHO_EN.shadowTwoPlus
          : 'شعلهٔ بنفشِ پیمان‌های سایه در زرهت شعله‌ور است؛ سیمرغ و موبدان نگرانِ سرنوشت روح تو هستند.'
        : isEn
          ? STORY_ECHO_EN.shadowOne
          : 'طعمِ تلخ و نیرومند پیمانِ سایه در خونت جاری است و مرز نور و تاریکی را لرزان کرده است.'
    );
  }

  if (echoParts.length > 0) {
    steps.push({
      speaker: shadowPacts >= 2 ? 'simorgh' : baseSpeaker,
      mood:
        shadowPacts >= 2
          ? 'worried'
          : (trust.gordafarid ?? 0) >= 35
            ? 'joyful'
            : 'determined',
      atmosphereTag: isEn
        ? STORY_ECHO_EN.echoTag
        : 'پژواکِ انتخاب‌های پیشین در مسیر داستان',
      text: echoParts.slice(0, 2).join(' '),
    });
  }

  steps.push({
    speaker: baseSpeaker,
    mood: baseMood,
    atmosphereTag: encounterId.startsWith('crossroad-')
      ? isEn
        ? STORY_ECHO_EN.crossroadTag
        : 'لحظهٔ تصمیم سرنوشت‌ساز'
      : isEn
        ? `${region.name} · ${STORY_ECHO_EN.companionTag}`
        : `${region.name} · گفت‌وگوی هم‌پیمانان`,
    text: dilemmaText,
  });

  return steps;
}

export function buildLocalizedReactiveDialogueNode(
  encounterId: string,
  storyFlags: string[],
  trust: Record<CharacterId, number>,
  lang: Language = getLanguage()
): DialogueNode | undefined {
  const raw = DIALOGUE_NODES[encounterId];
  if (!raw) return undefined;
  const base = getLocalizedDialogueNode(raw, lang);
  const has = (flag: string) => storyFlags.includes(flag);
  const shadowCount = SHADOW_PACT_FLAGS.filter((f) => has(f)).length;
  const isEn = lang === 'en';
  let contextNote = base.contextNote;
  let text = base.text;

  if (encounterId === 'gordafarid-l1') {
    if (has('saved-persepolis-captives')) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.gordL1SavedNote
        : 'پژواک انتخاب پیشین: شهرتِ جوانمردی در پارسه';
      text =
        (isEn
          ? REACTIVE_NOTES_EN.gordL1SavedPrefix
          : 'پیکی که از تخت جمشید گریخت خبر رهایی اسیران را به بیشه آورد؛ دل یاران به نام تو گرم است! ') +
        base.text;
    } else if (has('abandoned-persepolis-captives')) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.gordL1AbandonedNote
        : 'پژواک انتخاب پیشین: شتاب خونین در پارسه';
      text =
        (isEn
          ? REACTIVE_NOTES_EN.gordL1AbandonedPrefix
          : 'می‌گویند در پارسه بی‌درنگ تاختی و درنگ نکردی… امیدوارم در هیرکان برای پرچممان وقت بگذاری. ') +
        base.text;
    }
  } else if (encounterId === 'mobed-l2') {
    if (has('saved-persepolis-captives')) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.mobedL2SavedNote
        : 'پژواک انتخاب پیشین: نجات اسیران تخت جمشید';
      text =
        (isEn
          ? REACTIVE_NOTES_EN.mobedL2SavedPrefix
          : 'نامت پیش از تو به کویر رسیده، هامان! بازماندگانی که در تالار صدستون رهانیدی، دعای خیرشان را بدرقهٔ راهت کرده‌اند. ') +
        base.text;
    } else if (has('abandoned-persepolis-captives')) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.mobedL2AbandonedNote
        : 'پژواک انتخاب پیشین: رها کردن اسیران پارسه';
      text =
        (isEn
          ? REACTIVE_NOTES_EN.mobedL2AbandonedPrefix
          : 'سایهٔ اندوهی از تخت جمشید همراهت آمده است… آنانی که در تالار صدستون جا ماندند هنوز در یادهایند. ') +
        base.text;
    }
  } else if (encounterId === 'crossroad-2') {
    if (has('drank-hyrcanian-shadow')) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.cr2ShadowNote
        : 'پژواک پیمان سایه: طنین تاریکی از بیشهٔ هیرکانی';
    } else if (has('rescued-hyrcanian-caravan')) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.cr2CaravanNote
        : 'پژواک همدلی: سپاس سواران هیرکانی در دل کویر';
    }
  } else if (encounterId === 'mehrnaz-l3') {
    if (has('spared-lut-scout')) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.mehrnazL3SparedNote
        : 'پژواک کویر لوت: نور بخشش در آینهٔ اختران';
      text =
        (isEn
          ? REACTIVE_NOTES_EN.mehrnazL3SparedPrefix
          : 'ستاره‌ها خبر از جوانمردی تو در کلوت‌های لوت داده‌اند، پهلوان. ') + base.text;
    } else if (has('lut-mirage-pact')) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.mehrnazL3MirageNote
        : 'هشدار اختران: لرزش سایه از پیمان سراب لوت';
      text =
        (isEn
          ? REACTIVE_NOTES_EN.mehrnazL3MiragePrefix
          : 'شعلهٔ سرخی در هالهٔ ستاره‌ات پدیدار شده… مراقب تاریکی درونت باش. ') + base.text;
    }
  } else if (encounterId === 'qaren-l4') {
    if (has('opened-alborz-pass')) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.qarenL4PassNote
        : 'پژواک البرز: پیوستن آهنگران قارن از گذرگاه';
      text =
        (isEn
          ? REACTIVE_NOTES_EN.qarenL4PassPrefix
          : 'پسران کاوه از گذرگاهی که در البرز گشودی به پای دماوند رسیده‌اند و چشم‌انتظار فرمان تو هستند! ') +
        base.text;
    } else if (has('sabotaged-akvan-depot')) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.qarenL4SabotageNote
        : 'پژواک تاکتیکی: شهرت ضربه‌های دقیق تو';
      text =
        (isEn
          ? REACTIVE_NOTES_EN.qarenL4SabotagePrefix
          : 'شنیدم انبار اکوان را با تدبیر درهم کوبیدی؛ این هوش رزم، در کورهٔ دماوند هم به کارمان می‌آید! ') +
        base.text;
    }
  } else if (encounterId === 'crossroad-4') {
    if (has('alborz-persepolis-beacon')) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.cr4BeaconNote
        : 'نور مشعل البرز بر فراز دهانهٔ آتشفشان دماوند می‌تابد';
    } else if (shadowCount >= 2) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.cr4ShadowWarning(shadowCount)
        : `هشدار کورهٔ کاوه: سایه در خون تو ریشه دوانده (${shadowCount} پیمان)`;
    }
  } else if (encounterId === 'gordafarid-l5') {
    if (has('rescued-hyrcanian-caravan')) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.gordL5SavedNote
        : 'پژواک انتخاب پیشین: نجات کاروان هیرکانی';
      text =
        (isEn
          ? REACTIVE_NOTES_EN.gordL5SavedPrefix
          : 'سوارانی که در مه هیرکانی نجات دادی، اکنون کنار آرامگاه کورش سنگر بسته‌اند و به فرمان تو چشم دوخته‌اند. ') +
        base.text;
    } else if (has('drank-hyrcanian-shadow')) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.gordL5ShadowNote
        : 'پژواک انتخاب پیشین: پیمان چشمهٔ سایه';
      text =
        (isEn
          ? REACTIVE_NOTES_EN.gordL5ShadowPrefix
          : 'در نگاهت جرقهٔ بنفشِ سایه‌های بیشه را می‌بینم، هامان… مراقب باش قدرت اهریمن تو را از یارانت جدا نکند. ') +
        base.text;
    }
  } else if (encounterId === 'crossroad-6') {
    const alliesReady: string[] = [];
    if (has('saved-persepolis-captives')) {
      alliesReady.push(isEn ? REACTIVE_NOTES_EN.cr6Allies.savedPersepolis : 'بازماندگان پارسه');
    }
    if (has('rescued-hyrcanian-caravan')) {
      alliesReady.push(isEn ? REACTIVE_NOTES_EN.cr6Allies.rescuedHyrcania : 'سواران هیرکانی');
    }
    if (has('redeemed-pasargadae-knight')) {
      alliesReady.push(
        isEn ? REACTIVE_NOTES_EN.cr6Allies.redeemedPasargadae : 'سردار رهاشدهٔ پاسارگاد'
      );
    }
    if (has('sacrificed-farr-for-chains')) {
      alliesReady.push(isEn ? REACTIVE_NOTES_EN.cr6Allies.kavehSmiths : 'آهنگران کاوه');
    }

    if (shadowCount >= 2) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.cr6ShadowThreshold(shadowCount)
        : `آستانهٔ دگرگونی تاریک (${shadowCount} پیمان سایه پذیرفته شده)`;
    } else if (alliesReady.length > 0) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.cr6AlliesReady(alliesReady)
        : `هم‌پیمانان حاضر در پشت دروازه: ${alliesReady.join('، ')}`;
    } else if ((trust.mehrnaz ?? 0) >= 35) {
      contextNote = isEn
        ? REACTIVE_NOTES_EN.cr6StarsAligned
        : 'اختران هگمتانه در هم‌ترازی با خرد مهرناز می‌درخشند';
    }
  }

  const storySteps = getLocalizedInteractiveStorySteps(
    encounterId,
    storyFlags,
    trust,
    base.speaker,
    base.mood,
    text,
    lang
  );

  return {
    ...base,
    text,
    contextNote,
    storySteps,
  };
}

export function getLocalizedEnding(
  ending: EndingInfo,
  lang: Language = getLanguage()
): EndingInfo {
  if (lang !== 'en') return ending;
  const tr = ENDINGS_EN[ending.id];
  if (!tr) return ending;
  return {
    ...ending,
    title: tr.title,
    subtitle: tr.subtitle,
    narration: tr.narration,
    epilogue: tr.epilogue,
  };
}

export function getLocalizedWeaponTier(
  tier: WeaponUpgradeTier,
  lang: Language = getLanguage()
): WeaponUpgradeTier {
  if (lang !== 'en') return tier;
  const tr = WEAPON_TIERS_EN[tier.level];
  if (!tr) return tier;
  return {
    ...tier,
    name: tr.name,
    maceName: tr.maceName,
    subtitle: tr.subtitle,
    description: tr.description,
  };
}

export function getLocalizedMaceTier(
  tier: MaceUpgradeTier,
  lang: Language = getLanguage()
): MaceUpgradeTier {
  if (lang !== 'en') return tier;
  const tr = MACE_TIERS_EN[tier.level];
  if (!tr) return tier;
  return {
    ...tier,
    name: tr.name,
    subtitle: tr.subtitle,
    description: tr.description,
  };
}

export function getLocalizedBowTier(
  tier: BowUpgradeTier,
  lang: Language = getLanguage()
): BowUpgradeTier {
  if (lang !== 'en') return tier;
  const tr = BOW_TIERS_EN[tier.level];
  if (!tr) return tier;
  return {
    ...tier,
    name: tr.name,
    subtitle: tr.subtitle,
    description: tr.description,
  };
}

export function getLocalizedQuiverTier(
  tier: QuiverUpgradeTier,
  lang: Language = getLanguage()
): QuiverUpgradeTier {
  if (lang !== 'en') return tier;
  const tr = QUIVER_TIERS_EN[tier.level];
  if (!tr) return tier;
  return {
    ...tier,
    name: tr.name,
    subtitle: tr.subtitle,
    description: tr.description,
  };
}

export function getLocalizedShardName(
  shardId: string,
  fallbackName: string,
  lang: Language = getLanguage()
): string {
  if (lang !== 'en') return fallbackName;
  return ANCIENT_SHARDS_EN[shardId] || fallbackName;
}

export function getLocalizedShardMotif(
  motif: ShardBiomeMotif,
  lang: Language = getLanguage()
): ShardBiomeMotif {
  if (lang !== 'en') return motif;
  const tr = SHARD_BIOME_MOTIFS_EN[motif.levelIndex];
  if (!tr) return motif;
  return {
    ...motif,
    motifName: tr.motifName,
    materialLabel: tr.materialLabel,
  };
}

export function getLocalizedSkillBranch<
  T extends { id: SkillBranchId; title: string; subtitle: string }
>(branch: T, lang: Language = getLanguage()): T {
  if (lang !== 'en') return branch;
  const tr = SKILL_BRANCH_INFO_EN[branch.id];
  if (!tr) return branch;
  return { ...branch, title: tr.title, subtitle: tr.subtitle };
}

export function getLocalizedSkillNode(
  node: SkillNodeDef,
  lang: Language = getLanguage()
): SkillNodeDef {
  if (lang !== 'en') return node;
  const tr = SKILL_TREE_NODES_EN[node.id];
  if (!tr) return node;
  return {
    ...node,
    name: tr.name,
    subtitle: tr.subtitle,
    effectSummary: tr.effectSummary,
    description: tr.description,
  };
}

export function getLocalizedSkillUnlockStatus(
  skillId: string,
  unlockedSkills: readonly string[],
  skillXp: number,
  heroLevel = 1,
  lang: Language = getLanguage()
): { ok: boolean; reason?: string } {
  const node = getSkillById(skillId);
  if (!node) {
    return {
      ok: false,
      reason: lang === 'en' ? 'Skill not found' : 'مهارت یافت نشد',
    };
  }
  if (unlockedSkills.includes(skillId)) {
    return { ok: false, reason: lang === 'en' ? 'Unlocked' : 'آموخته شده' };
  }
  for (const req of node.requires) {
    if (!unlockedSkills.includes(req)) {
      const reqNode = getSkillById(req);
      const reqName = reqNode ? getLocalizedSkillNode(reqNode, lang).name : req;
      return {
        ok: false,
        reason:
          lang === 'en' ? `Requires "${reqName}"` : `نیازمند مهارت «${reqName}»`,
      };
    }
  }
  const reqHeroLv = node.minHeroLevel ?? 1;
  if (heroLevel < reqHeroLv) {
    return {
      ok: false,
      reason:
        lang === 'en'
          ? `Requires Hero Lv. ${reqHeroLv}`
          : `نیازمند سطح رزمنده ${formatNumber(reqHeroLv, lang)}`,
    };
  }
  if (skillXp < node.costXp) {
    return {
      ok: false,
      reason:
        lang === 'en'
          ? `Requires ${node.costXp} XP`
          : `نیازمند ${formatNumber(node.costXp, lang)} امتیاز تجربه`,
    };
  }
  return { ok: true };
}

export function getLocalizedStageUpgradeDef(
  def: StageUpgradeDef,
  lang: Language = getLanguage()
): StageUpgradeDef {
  if (lang !== 'en') return def;
  const tr = STAGE_UPGRADE_DEFS_EN[def.key as StageUpgradeKey];
  if (!tr) return def;
  return {
    ...def,
    title: tr.title,
    subtitle: tr.subtitle,
    effectPerRank: tr.effectPerRank,
  };
}

export function getLocalizedAchievementCategoryLabel(
  cat: AchievementCategory,
  fallbackLabel: string,
  lang: Language = getLanguage()
): string {
  if (lang !== 'en') return fallbackLabel;
  return ACHIEVEMENT_CATEGORIES_EN[cat] || fallbackLabel;
}

export function getLocalizedRarityLabel(
  rarity: AchievementRarity,
  fallbackLabel: string,
  lang: Language = getLanguage()
): string {
  if (lang !== 'en') return fallbackLabel;
  return ACHIEVEMENT_RARITIES_EN[rarity] || fallbackLabel;
}

export function getLocalizedAchievement(
  ach: AchievementDef,
  lang: Language = getLanguage()
): AchievementDef {
  if (lang !== 'en') return ach;
  const tr = ACHIEVEMENTS_EN[ach.id];
  if (!tr) return ach;
  return {
    ...ach,
    title: tr.title,
    description: tr.description,
  };
}

export function getLocalizedRelic(
  relic: AncientRelicDef,
  lang: Language = getLanguage()
): AncientRelicDef {
  if (lang !== 'en') return relic;
  const tr = ANCIENT_RELICS_EN[relic.id];
  if (!tr) return relic;
  return {
    ...relic,
    title: tr.title,
    era: tr.era,
    lore: tr.lore,
    rewardText: tr.rewardText,
  };
}

export function getLocalizedPuzzle(
  puzzle: SevenTrialPuzzleDef,
  lang: Language = getLanguage()
): SevenTrialPuzzleDef {
  if (lang !== 'en') return puzzle;
  const tr = SEVEN_TRIAL_PUZZLES_EN[puzzle.levelIndex];
  if (!tr) return puzzle;
  return {
    ...puzzle,
    title: tr.title,
    subtitle: tr.subtitle,
    difficultyLabel: tr.difficultyLabel,
    objectiveHint: tr.objectiveHint,
    controlHint: tr.controlHint,
    completionLine: tr.completionLine,
  };
}

export function getLocalizedEncyclopediaEntry(
  entry: KhanEncyclopediaEntry,
  lang: Language = getLanguage()
): KhanEncyclopediaEntry {
  if (lang !== 'en') return entry;
  const tr = KHAN_ENCYCLOPEDIA_EN[entry.levelIndex];
  if (!tr) return entry;
  return {
    ...entry,
    khanTitle: tr.khanTitle,
    eraLabel: tr.eraLabel,
    landmarkName: tr.landmarkName,
    historicalFacts: tr.historicalFacts,
    mythicLegend: tr.mythicLegend,
    guardiansLore: tr.guardiansLore,
    architecturalSecret: tr.architecturalSecret,
  };
}

export function getLocalizedBiomeTheme(
  theme: BiomeUiTheme,
  lang: Language = getLanguage()
): BiomeUiTheme {
  if (lang !== 'en') return theme;
  const tr = BIOME_UI_THEMES_EN[theme.id];
  if (!tr) return theme;
  return {
    ...theme,
    name: tr.name,
    moodLabel: tr.moodLabel,
  };
}

export function getLocalizedBackdropName(
  levelIndex: number,
  fallbackName: string,
  lang: Language = getLanguage()
): string {
  if (lang !== 'en') return fallbackName;
  return PERSIAN_3D_BACKDROPS_EN[levelIndex] || fallbackName;
}

export function getLocalizedLevelName(
  levelIndex: number,
  fallbackName: string,
  lang: Language = getLanguage()
): string {
  if (lang !== 'en') return fallbackName;
  return LEVELS_META_EN[levelIndex]?.name || fallbackName;
}

export function getLocalizedLevelSub(
  levelIndex: number,
  fallbackSub: string,
  lang: Language = getLanguage()
): string {
  if (lang !== 'en') return fallbackSub;
  return LEVELS_META_EN[levelIndex]?.sub || fallbackSub;
}

export function getLocalizedCombatGateTitle(
  levelIndex: number,
  gateId: string,
  gateIdx: number,
  fallbackTitle: string,
  lang: Language = getLanguage()
): string {
  if (lang !== 'en') return fallbackTitle;
  const meta = LEVELS_META_EN[levelIndex];
  if (!meta) return fallbackTitle;
  return (
    meta.combatGateTitles[gateId] ||
    meta.combatGateTitles[`default${gateIdx}`] ||
    (gateIdx === 0
      ? 'First Citadel Gate'
      : gateIdx === 2
        ? 'Mid-Rampart Gate'
        : gateIdx === 3
          ? 'Watchtower Gate'
          : 'Final Crossing Gate')
  );
}

export function getLocalizedColumnOpensWay(
  levelIndex: number,
  fallbackText: string,
  lang: Language = getLanguage()
): string {
  if (lang !== 'en') return fallbackText;
  return LEVELS_META_EN[levelIndex]?.opensWayDefault || 'The stone column toppled and opened the way!';
}

export function getLocalizedSecretHint(
  levelIndex: number,
  fallbackText: string,
  lang: Language = getLanguage()
): string {
  if (lang !== 'en') return fallbackText;
  return LEVELS_META_EN[levelIndex]?.secretHint || fallbackText;
}

export function getLocalizedTileBlueprint(
  bp: KhanTileBlueprint,
  lang: Language = getLanguage()
): { title: string; progressionBeats: readonly [string, string, string, string, string, string] } {
  if (lang !== 'en') {
    return { title: bp.titleFa, progressionBeats: bp.progressionBeats };
  }
  return (
    KHAN_TILE_BLUEPRINTS_EN[bp.levelIndex] ?? {
      title: bp.titleFa,
      progressionBeats: bp.progressionBeats,
    }
  );
}

export function getLocalizedTrialEvent(
  eventId: string,
  fallbackTitle: string,
  fallbackHint: string,
  lang: Language = getLanguage()
): { title: string; hint: string } {
  if (lang !== 'en') return { title: fallbackTitle, hint: fallbackHint };
  return TRIAL_EVENTS_EN[eventId] ?? { title: fallbackTitle, hint: fallbackHint };
}

export function getLocalizedHeroUpgradeNote(
  level: number,
  _maxHp: number,
  attackBonus: number,
  fallbackNote: string,
  lang: Language = getLanguage()
): string {
  if (lang !== 'en') return fallbackNote;
  if (level === 3 || level === 7 || level === 12 || level === 16) {
    return 'Resilience & +10% Energy Surge';
  }
  if (level === 4 || level === 8 || level === 13 || level === 17) {
    return `+1 Attack Power (+${attackBonus})`;
  }
  if (level > 1) {
    return 'Combat harmony & endurance surge';
  }
  return 'Starting Guardian strength';
}

export function getLocalizedBreakableWallLabel(
  levelIndex: number,
  fallbackLabel?: string,
  lang: Language = getLanguage()
): string {
  if (lang !== 'en') return fallbackLabel || 'گذرگاه نهان گشوده شد!';
  if (!fallbackLabel) return 'Hidden passage opened!';
  if (fallbackLabel.includes('مخفی') || fallbackLabel.includes('گنج')) {
    return 'Secret chamber passage opened!';
  }
  if (fallbackLabel.includes('میانبر') || fallbackLabel.includes('بالایی')) {
    return 'Upper shortcut opened!';
  }
  return LEVELS_META_EN[levelIndex]?.opensWayDefault || 'Stone barrier shattered!';
}
