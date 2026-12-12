import {
  getLanguage,
  getLocalizedAbilityName,
  getLocalizedBossDialogue,
  getLocalizedBowTier,
  getLocalizedCharacter,
  getLocalizedDialogueNode,
  getLocalizedEnding,
  getLocalizedEndingVideoBeats,
  getLocalizedIntroBeats,
  getLocalizedLevelStoryBeats,
  getLocalizedMaceTier,
  getLocalizedPuzzle,
  getLocalizedQuiverTier,
  getLocalizedRegion,
  getLocalizedRelic,
  getLocalizedShardName,
  getLocalizedSideQuest,
  getLocalizedStele,
  getLocalizedWeaponTier,
} from '../i18n';
import { ANCIENT_RELICS } from './ancientRelics';
import { CHARACTERS, DIALOGUE_NODES, ENDINGS, SIDE_QUESTS } from './characters';
import { SEVEN_TRIAL_PUZZLES } from './puzzles';
import {
  ABILITY_NAMES,
  BOSS_DIALOGUES,
  INTRO_BEATS,
  LEVEL_STORY_BEATS,
  PUZZLE_SPELL_BREAK_NARRATION,
  REGIONS,
  STONES_OF_LORE,
  getEndingVideoBeats,
} from './story';
import type { AbilityKey, Language, SpeakerRole } from './types';
import { ANCIENT_SHARDS, BOW_TIERS, MACE_TIERS, QUIVER_TIERS, WEAPON_TIERS } from './weapons';

export interface NarrationCatalogEntry {
  id: string;
  key: string;
  category:
    | 'intro'
    | 'region'
    | 'story'
    | 'stele'
    | 'boss'
    | 'dialogue'
    | 'quest'
    | 'ending'
    | 'character'
    | 'shard'
    | 'forge'
    | 'system';
  speaker: SpeakerRole;
  text: string;
}

export function buildNarrationKey(
  speaker: SpeakerRole,
  text: string,
  lang: Language = 'fa'
): string {
  const clean = text.trim();
  return lang === 'en' ? `en:${speaker}:${clean}` : `${speaker}:${clean}`;
}

function buildCatalogForLang(lang: Language): NarrationCatalogEntry[] {
  const isEn = lang === 'en';
  const entries: NarrationCatalogEntry[] = [];
  const seenKeys = new Set<string>();

  const push = (
    id: string,
    category: NarrationCatalogEntry['category'],
    speaker: SpeakerRole,
    rawText: string
  ) => {
    const text = rawText.trim();
    if (!text) return;
    const key = buildNarrationKey(speaker, text, lang);
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    entries.push({ id, key, category, speaker, text });
  };

  // 1. Cinematic Intro
  const introBeats = isEn ? getLocalizedIntroBeats('en') : INTRO_BEATS;
  introBeats.forEach((beat, idx) => {
    push(`intro-${idx}`, 'intro', beat.speaker, beat.text);
  });

  // 2. Regions (Atlas narration & Travel to region)
  REGIONS.forEach((rawReg) => {
    const reg = getLocalizedRegion(rawReg, lang);
    push(`region-atlas-${reg.id}`, 'region', 'narrator', `${reg.name}. ${reg.chronicle}`);
    push(
      `region-travel-${reg.id}`,
      'region',
      'narrator',
      isEn ? `Returned to ${reg.name}. ${reg.chronicle}` : `بازگشت به ${reg.name}. ${reg.chronicle}`
    );
    push(`region-epic-${reg.id}`, 'story', 'narrator', reg.epicAtmosphere);
  });

  // 3. Level Story Beats
  LEVEL_STORY_BEATS.forEach((_beats, lv) => {
    const beats = isEn ? getLocalizedLevelStoryBeats(lv, 'en') : LEVEL_STORY_BEATS[lv];
    beats.forEach((line, idx) => {
      push(`story-${lv}-${idx}`, 'story', 'narrator', line);
    });
  });

  // 4. Stones of Lore
  STONES_OF_LORE.forEach((rawSt) => {
    const st = getLocalizedStele(rawSt, lang);
    push(`stele-${st.id}`, 'stele', st.speaker, st.text);
  });

  // 5. Boss Dialogues
  Object.keys(BOSS_DIALOGUES).forEach((btKey) => {
    const bt = Number(btKey);
    const dlg = getLocalizedBossDialogue(bt, lang);
    push(`boss-${bt}-intro`, 'boss', dlg.speaker, dlg.intro);
    push(`boss-${bt}-phase2`, 'boss', dlg.speaker, dlg.phase2);
    push(`boss-${bt}-defeat`, 'boss', 'narrator', dlg.defeat);
  });

  // 6. Branching NPC Dialogues, Choice Outcomes & Revisit variations
  Object.values(DIALOGUE_NODES).forEach((rawNode) => {
    const node = getLocalizedDialogueNode(rawNode, lang);
    push(`dlg-${node.id}`, 'dialogue', node.speaker, node.text);
    node.choices.forEach((ch) => {
      push(`dlg-out-${ch.id}`, 'dialogue', 'narrator', ch.outcomeMessage);
    });
  });

  SIDE_QUESTS.forEach((rawQ) => {
    const qDef = getLocalizedSideQuest(rawQ, lang);
    const speaker = CHARACTERS[qDef.giverId]?.speaker || 'narrator';
    push(
      `dlg-revisit-active-${qDef.id}`,
      'dialogue',
      speaker,
      isEn
        ? `"${qDef.title}" still awaits you in this realm; seek out the "${qDef.relicTitle}" and awaken it with Interact.`
        : `${qDef.title} هنوز در همین منطقه چشم‌انتظار توست؛ نشانِ «${qDef.relicTitle}» را بیاب و با کلید تعامل بیدار کن.`
    );
    push(
      `dlg-revisit-done-${qDef.id}`,
      'dialogue',
      speaker,
      isEn
        ? `Well done, hero! You completed "${qDef.title}" with honor. The strength of our bond rides with you to the heart of Ecbatana.`
        : `آفرین پهلوان! «${qDef.title}» را با شکوه به پایان رساندی. نیروی پیوند ما تا قلب هگمتانه همراه تو خواهد بود.`
    );
    push(
      `quest-complete-${qDef.id}`,
      'quest',
      speaker,
      isEn
        ? `${qDef.title} completed! ${qDef.mainStoryImpact}`
        : `${qDef.title} به انجام رسید! ${qDef.mainStoryImpact}`
    );
  });

  (['mobed', 'gordafarid', 'mehrnaz', 'qaren'] as const).forEach((cid) => {
    const sp = CHARACTERS[cid]?.speaker || 'narrator';
    push(
      `dlg-revisit-generic-${cid}`,
      'dialogue',
      sp,
      isEn
        ? 'Our pact is sealed, Haman. Ride onward through this trial with all your strength, for Persia’s fate rests in your hands.'
        : 'پیمان ما بسته شده است، هامان. با تمام توان در این خوان پیش بتاز که سرنوشت پارس در دستان توست.'
    );
  });

  // 7. Endings & Ending Video Narration
  Object.values(ENDINGS).forEach((rawEnding) => {
    const ending = getLocalizedEnding(rawEnding, lang);
    push(`ending-${ending.id}`, 'ending', 'narrator', ending.narration);
    const vBeats = isEn ? getLocalizedEndingVideoBeats(ending.id, 'en') : getEndingVideoBeats(ending.id);
    vBeats.forEach((beat) => {
      push(`ending-video-${beat.id}`, 'ending', beat.speaker, beat.text);
    });
  });

  // 8. Character Backstories (Companions Modal)
  Object.values(CHARACTERS).forEach((rawChar) => {
    const char = getLocalizedCharacter(rawChar, lang);
    push(
      `char-bio-${char.id}`,
      'character',
      char.speaker,
      isEn ? `${char.name}, ${char.title}. ${char.backstory}` : `${char.name}، ${char.title}. ${char.backstory}`
    );
  });

  // 9. Ancient Shards, Secret Relics & Forge Upgrades
  ANCIENT_SHARDS.forEach((sh) => {
    const name = getLocalizedShardName(sh.id, sh.name, lang);
    push(
      `shard-${sh.id}`,
      'shard',
      'qaren',
      isEn
        ? `You found ${name}! Upgrade your weapons at Qaren's Kayanian Forge.`
        : `${name} را یافتی! در آهنگری کیانی می‌توانی شمشیرت را ارتقا دهی.`
    );
  });

  ANCIENT_RELICS.forEach((rawRelic) => {
    const relic = getLocalizedRelic(rawRelic, lang);
    push(
      `relic-${relic.id}`,
      'shard',
      'narrator',
      isEn
        ? `You discovered the ancient relic "${relic.title}" inside the hidden vault!`
        : `گنجینهٔ باستانی «${relic.title}» را از تالار پنهان کشف کردی!`
    );
  });

  WEAPON_TIERS.forEach((rawTier) => {
    const tier = getLocalizedWeaponTier(rawTier, lang);
    push(
      `forge-tier-${tier.level}`,
      'forge',
      'qaren',
      isEn
        ? `Your blade has been forged into ${tier.name} at the Kayanian Forge!`
        : `سلاح تو در کورهٔ کیانی به ${tier.name} ارتقا یافت!`
    );
  });

  MACE_TIERS.forEach((rawTier) => {
    const tier = getLocalizedMaceTier(rawTier, lang);
    push(
      `forge-mace-${tier.level}`,
      'forge',
      'qaren',
      isEn
        ? `Your mace has been upgraded to ${tier.name} at the Kayanian Forge!`
        : `گرز تو در آهنگری کیانی به ${tier.name} ارتقا یافت!`
    );
  });

  BOW_TIERS.forEach((rawTier) => {
    const tier = getLocalizedBowTier(rawTier, lang);
    push(
      `forge-bow-${tier.level}`,
      'forge',
      'qaren',
      isEn
        ? `Your bow has been upgraded to ${tier.name} at the Kayanian Forge!`
        : `کمان تو در آهنگری کیانی به ${tier.name} ارتقا یافت!`
    );
  });

  QUIVER_TIERS.forEach((rawTier) => {
    const tier = getLocalizedQuiverTier(rawTier, lang);
    push(
      `forge-quiver-${tier.level}`,
      'forge',
      'qaren',
      isEn
        ? `Your quiver has been upgraded to ${tier.name}! Arrow capacity is now ${tier.maxArrows}.`
        : `تیردان تو در آهنگری کیانی به ${tier.name} ارتقا یافت! ظرفیت تیر اکنون ${tier.maxArrows} عدد است.`
    );
  });

  // 10. Abilities & System Notices
  (Object.keys(ABILITY_NAMES) as AbilityKey[]).forEach((k) => {
    const label = getLocalizedAbilityName(k, lang);
    push(
      `ability-${k}`,
      'system',
      'narrator',
      isEn ? `You awakened the ability: ${label}.` : `توانایی ${label} به تو پیوست.`
    );
  });

  push(
    'sys-checkpoint',
    'system',
    'narrator',
    isEn
      ? 'The Sanctuary Brazier is lit; you will return here if you fall.'
      : 'آتشدان پناه روشن شد؛ در صورت سقوط از اینجا بازمی‌گردی.'
  );
  push(
    'sys-respawn',
    'system',
    'narrator',
    isEn
      ? 'Farr-e Izadi carried you back to the last safe hearth.'
      : 'فرّ ایزدی تو را به آخرین نقطه‌ی امن بازگرداند.'
  );
  push(
    'sys-resume',
    'system',
    'narrator',
    isEn
      ? 'Your adventure resumed from the last saved checkpoint.'
      : 'ماجراجویی تو از آخرین نقطهٔ ذخیره از سر گرفته شد.'
  );
  push(
    'sys-heal',
    'system',
    'narrator',
    isEn ? 'Water of Life consumed; your strength returns.' : 'آب حیات نوشیده شد؛ جان تو بازگشت.'
  );
  push(
    'sys-lowhp-1',
    'system',
    'narrator',
    isEn
      ? 'Warning! Only one heart remains. Rely on your shield and Divine Farr.'
      : 'هشدار! آخرین جان تو باقی است. از سپر و فرّ ایزدی بهره ببر.'
  );
  push(
    'sys-lowhp-2',
    'system',
    'narrator',
    isEn
      ? 'Your vitality is fading; advance with precision and timing.'
      : 'جانت رو به کاهش است؛ با دقت و زمان‌بندی پیش برو.'
  );
  push(
    'sys-gameover',
    'system',
    'narrator',
    isEn
      ? 'Darkness prevailed in this battle; rise again after a short intermission.'
      : 'تاریکی بر این نبرد چیره شد؛ پس از تماشای آگهی کوتاه دوباره برخیز.'
  );

  push(
    'puzzle-spell-break',
    'system',
    'narrator',
    isEn ? 'The ancient spell shattered, and the glow of Divine Farr opened the way!' : PUZZLE_SPELL_BREAK_NARRATION
  );
  SEVEN_TRIAL_PUZZLES.forEach((rawPuz) => {
    const puz = getLocalizedPuzzle(rawPuz, lang);
    push(`puzzle-complete-${puz.id}`, 'system', 'narrator', puz.completionLine);
  });

  return entries;
}

const CATALOG_CACHE: Partial<Record<Language, NarrationCatalogEntry[]>> = {};
const CATALOG_MAP_CACHE: Partial<Record<Language, Map<string, NarrationCatalogEntry>>> = {};

export function getNarrationCatalog(lang: Language = getLanguage()): NarrationCatalogEntry[] {
  const norm: Language = lang === 'en' ? 'en' : 'fa';
  if (!CATALOG_CACHE[norm]) {
    const list = buildCatalogForLang(norm);
    CATALOG_CACHE[norm] = list;
    CATALOG_MAP_CACHE[norm] = new Map(list.map((entry) => [entry.key, entry]));
  }
  return CATALOG_CACHE[norm]!;
}

export const NARRATION_CATALOG: NarrationCatalogEntry[] = getNarrationCatalog('fa');

export function findCatalogEntry(
  speaker: SpeakerRole,
  text: string,
  lang: Language = getLanguage()
): NarrationCatalogEntry | undefined {
  const norm: Language = lang === 'en' ? 'en' : 'fa';
  getNarrationCatalog(norm);
  return CATALOG_MAP_CACHE[norm]!.get(buildNarrationKey(speaker, text, norm));
}
