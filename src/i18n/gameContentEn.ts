import type {
  AbilityKey,
  AchievementCategory,
  AchievementRarity,
  CharacterId,
  DialogueNarrativeStep,
  EndingId,
  FacialMood,
  SpeakerRole,
  StageUpgradeKey,
} from '../game/types';
import type { SkillBranchId } from '../game/skills';

export const SPEAKER_LABELS_EN: Record<SpeakerRole, string> = {
  narrator: 'Storyteller',
  arsham: 'Haman',
  simorgh: 'Simurgh of Alborz',
  gordafarid: 'Gordafarid',
  mobed: 'Mobed Azargoshnasp',
  mehrnaz: 'Mehrnaz the Stargazer',
  qaren: 'Qaren, Son of Kaveh',
  div: 'White Div (Div-e Sepid)',
  haman: 'Akvan Div',
  aqrab: 'Scorpion King of the Mirage',
  bahman: 'Bahman-Div of Alborz',
  zahhak: 'Zahhak the Serpent-Shouldered',
  sepahbod: 'Dark Commander of Pasargadae',
  ahriman: 'Ahriman',
};

export const ABILITY_NAMES_EN: Record<AbilityKey, string> = {
  dash: 'Dash (Swift Wind): Shift or L',
  wj: 'Wall Jump: Jump while pressed against a wall',
  dj: 'Double Jump & Spin: Jump again mid-air',
  bow: 'Kiani Bow & Arrows: Hold & release I',
  gz: 'Ox-Headed Mace (Gorz): Press G or Tab to switch',
};

export const ABILITY_LORE_EN: Record<AbilityKey, string> = {
  dash: 'Swiftness of the winds of Pars; slip unscathed through swinging blades and enemy strikes.',
  wj: 'Grip of mountain stone; sheer palace walls will no longer bar your path.',
  dj: 'Wings of Divine Farr; soar with a second mid-air leap and spinning strike.',
  bow: 'Golden bow of Arash; radiant arrows shatter enchanted stone seals from afar.',
  gz: 'Legendary mace of Fereydun; heavy and crushing to shatter demonic shields and armor.',
};

export const INTRO_BEATS_EN: Array<{
  start: number;
  end: number;
  text: string;
  speaker: SpeakerRole;
}> = [
  {
    start: 0.4,
    end: 10.2,
    text: 'In an age when the marble columns of Parsa shone upon the roof of the world, the eternal flame of Farr illuminated the land of Iran…',
    speaker: 'narrator',
  },
  {
    start: 10.4,
    end: 20.4,
    text: 'Above the golden fire altars of Persepolis, the Kaviani Banner danced in peaceful breezes, and no shadow dared cross the threshold of light.',
    speaker: 'simorgh',
  },
  {
    start: 20.6,
    end: 30.8,
    text: 'Until that dawnless night when the sky of Pars split beneath a blood eclipse; the sacred braziers froze, and Ahriman’s tempest howled from Mount Qaf!',
    speaker: 'narrator',
  },
  {
    start: 31.0,
    end: 41.2,
    text: 'From cinder and molten chains, the White Div, Zahhak, and the legions of darkness arose… Now the crown of this realm lies captive to the night!',
    speaker: 'ahriman',
  },
  {
    start: 41.4,
    end: 51.4,
    text: 'Yet amid the silent ruins of the Hundred Columns Hall, one sworn sentinel drew a fiery blade: Haman, the last guardian of the light!',
    speaker: 'narrator',
  },
  {
    start: 51.6,
    end: 61.6,
    text: 'I swear by Divine Farr and the soil of Parsa; I shall cross the Seven Trials of fire and blizzard! Shadows of Persia—the battle for dawn begins.',
    speaker: 'arsham',
  },
];

export const PUZZLE_SPELL_BREAK_NARRATION_EN =
  'The ancient seal shatters, and the radiance of Divine Farr opens the way!';

export function getEndingVideoBeatsEn(endingId: EndingId): Array<{
  id: string;
  start: number;
  end: number;
  sceneTitle: string;
  text: string;
  speaker: SpeakerRole;
  sfxCue?: string;
}> {
  const epilogueBeatText: Record<EndingId, string> = {
    united_dawn:
      'Gordafarid raised the Kaviani Banner atop the Seven Walls, and the companions of Pars lifted Persepolis’s eternal flame back into the heavens.',
    eternal_stars:
      'The Mirror of Stars and Simurgh’s feather united in Mehrnaz’s hands, and the seven ramparts of Ecbatana glowed with timeless wisdom.',
    phoenix_rebirth:
      'Adur Farnbagh’s immortal fire soared atop phoenix wings while Mobed Azargoshnasp kindled Parsa’s rebirth out of the Seven Trials’ ash.',
    iron_sovereign:
      'Qaren of Kaveh and the forged legions raised iron bastions across Ecbatana, securing Persia’s borders behind unyielding shields and vigilant thunder.',
    lone_guardian:
      'The lone sentinel bore the salvation of Iran upon his own shoulders, enduring the scars of victory within the silent stone hall.',
    shadow_crown:
      'Haman placed the Crown of Eclipse upon his brow to imprison every dark shadow within his soul; Iran was freed, yet a crowned specter remained atop Mount Qaf.',
  };

  const dawnBeatText: Record<EndingId, string> = {
    united_dawn:
      'Dawn broke across Parsa, Hyrcania, and the peaks of Alborz… side by side, the people of Pars celebrated their triumph.',
    eternal_stars:
      'Simurgh’s light settled across the stars of Alborz and Parsa… as though ancient wisdom had embraced the world forever.',
    phoenix_rebirth:
      'Golden phoenix embers settled softly over scarred plains, awakening green life and sunlit renewal out of ancient ash.',
    iron_sovereign:
      'Victory’s thunder rolled above forged iron citadels as unbroken order and resolute security sheltered the Persian realm.',
    lone_guardian:
      'Sunlight warmed the quiet ruins… the homeland was saved, though the names of lost companions lingered only in distant memory.',
    shadow_crown:
      'Golden dawn spread over the plains, while none knew what dark price was paid high upon the summit of Qaf.',
  };

  return [
    {
      id: `ev-1-${endingId}`,
      start: 0.4,
      end: 7.4,
      sceneTitle: 'Shattering of the Eclipse in Ecbatana',
      text: 'The spell of darkness broke… and after Seven Trials of blood and fire, Ahriman’s final crown crumbled into the ashes of Ecbatana.',
      speaker: 'narrator',
      sfxCue: 'ending_shatter',
    },
    {
      id: `ev-2-${endingId}`,
      start: 7.6,
      end: 15.2,
      sceneTitle: 'Fate of the Seven Walls',
      text: epilogueBeatText[endingId],
      speaker: 'narrator',
      sfxCue: 'ending_dawn_chime',
    },
    {
      id: `ev-3-${endingId}`,
      start: 15.5,
      end: 22.8,
      sceneTitle: 'Deceptive Dawn of the Homeland',
      text: dawnBeatText[endingId],
      speaker: 'simorgh',
    },
    {
      id: `ev-4-${endingId}`,
      start: 23.1,
      end: 31.8,
      sceneTitle: 'Tremor of Qaf & the Ancient Rift',
      text: 'Suddenly, the earth of Mount Qaf shook! Beyond the Seven Walls, a rift tore open the dawn sky—and an older shadow opened its eyes!',
      speaker: 'narrator',
      sfxCue: 'ending_rift_open',
    },
    {
      id: `ev-5-${endingId}`,
      start: 32.1,
      end: 40.6,
      sceneTitle: 'Dawn of the True Legend',
      text: 'What we defeated was merely the vanguard of night… Keep your blade ready, hero; this is not the end—the true legend has only just begun!',
      speaker: 'arsham',
      sfxCue: 'ending_cliffhanger_gong',
    },
  ];
}

export const REGIONS_EN: Record<
  number,
  {
    name: string;
    shortDesc: string;
    chronicle: string;
    atmosphereMood: string;
    epicAtmosphere: string;
    biomeLabel: string;
    bossName: string;
  }
> = {
  0: {
    name: 'Persepolis (Takht-e Jamshid)',
    shortDesc: 'Origin of the curse; the White Div lurks within the Hall of a Hundred Columns.',
    chronicle:
      'In the scorched halls of Persepolis, Haman reclaims the first sparks of Divine Farr. Shadows rise beneath the bull-headed capitals while the White Div, guardian of the first gate, awaits at hall’s end.',
    atmosphereMood: 'Dimming embers & mourning colonnades',
    epicAtmosphere:
      'Ash settles on Persian bas-reliefs and the torches of the Hundred Columns flicker low. In the heavy silence of the ruins, the beat of the daf and ring of steel herald the first step of liberation from the White Div.',
    biomeLabel: 'Palace of Parsa',
    bossName: 'White Div',
  },
  1: {
    name: 'Hyrcanian Forests',
    shortDesc: 'Through mist and ancient woods, confront Akvan Div and his spiked iron flail.',
    chronicle:
      'Thick northern fog shrouds the trail. Shadow wolves prowl among moss-bound roots, and at forest’s end heavy-handed Akvan Div bars the desert road with his spiked iron ball.',
    atmosphereMood: 'Enchanted mist & forest roar',
    epicAtmosphere:
      'Ancient moss-draped trees breathe inside rolling cloud and mist as trembling moonlight slips between boughs. Footfalls of shadow wolves and the crash of iron test the hero’s patience and keen sight.',
    biomeLabel: 'Grove of Mist',
    bossName: 'Akvan Div',
  },
  2: {
    name: 'Lut Desert',
    shortDesc: 'Cross the scorching yardangs and defeat the Scorpion King of the Mirage.',
    chronicle:
      'Across the parched plain of Lut, mirages shatter the line between truth and illusion. Crisp shield parries and swift dashes hold the key past ambushes to face the Scorpion King.',
    atmosphereMood: 'Sandstorm & crimson mirage',
    epicAtmosphere:
      'Hot desert winds swirl embers of forgotten battles over towering kaluts. Amid shimmering heat and blinding sun, every fountain of life sparks hope against the venomous sting of the Scorpion King.',
    biomeLabel: 'Mirage Plain',
    bossName: 'Scorpion King of the Mirage',
  },
  3: {
    name: 'Alborz Mountains',
    shortDesc: 'Upon frozen summits, face Bahman-Div of Alborz.',
    chronicle:
      'High upon Alborz beneath cold aurora, Simurgh watches from its ancient aerie. Across glaciers you must overcome Bahman-Div to open the ascent to Damavand.',
    atmosphereMood: 'Silver blizzard & Simurgh’s shadow',
    epicAtmosphere:
      'Ice-bound crests gleam in blue moonlight while mountain gales echo ney flutes and Simurgh’s wings down the valleys. Fallen columns bridge abysses as Bahman-Div’s frost axe guards the ridge.',
    biomeLabel: 'Simurgh’s Aerie',
    bossName: 'Bahman-Div of Alborz',
  },
  4: {
    name: 'Damavand & Mount Qaf',
    shortDesc: 'Floating crags, sky lightning, and Zahhak the Serpent-Shouldered.',
    chronicle:
      'Atop Damavand and the mythic slopes of Mount Qaf, boulders drift amid thunderbolts while Simurgh feathers illuminate the sky. Zahhak has broken his bonds and awaits on the peak.',
    atmosphereMood: 'Smoldering magma & Qaf thunder',
    epicAtmosphere:
      'Surging lava erupts from Damavand’s heart while mythic crags of Mount Qaf float amid lightning strikes. Here Kaveh’s millennia-old chains shuddered loose, staining the sky crimson with Zahhak’s fury.',
    biomeLabel: 'Peak of Qaf & Fire',
    bossName: 'Zahhak',
  },
  5: {
    name: 'Alamut Castle & Pasargadae',
    shortDesc: 'Moonlit obsidian ramparts, archer towers, and the Dark Commander.',
    chronicle:
      'Passing the stone keeps of Alamut and the sacred precinct of Pasargadae, wall sconces cast shadows of swinging blades and high archers while the Dark Commander guards the road to Ecbatana.',
    atmosphereMood: 'Obsidian ramparts & covenant of justice',
    epicAtmosphere:
      'Alamut’s stone towers stand against silver night beside precipices, and torches warm the courtyard of Cyrus’s Tomb. Blade meets shield in the sanctuary of justice before the Seven-Walled citadel.',
    biomeLabel: 'Alamut Fortress',
    bossName: 'Dark Commander',
  },
  6: {
    name: 'Simurgh Aerie & Ecbatana',
    shortDesc: 'Summit of Qaf, turquoise skies, and the final battle against Ahriman.',
    chronicle:
      'From the floating crags of Simurgh’s Aerie to the Seven Walls of Ecbatana; beneath lightning storms and golden feathers, the final clash of light against Ahriman begins.',
    atmosphereMood: 'Dawn of Farr & the Seven Walls',
    epicAtmosphere:
      'Across the turquoise heights of Ecbatana amidst golden Simurgh plumes, seven royal ramparts pierce the heavens. All epic instruments swell to a crescendo as the final spark of dawn cleaves Ahriman’s night.',
    biomeLabel: 'Summit of Qaf',
    bossName: 'Ahriman',
  },
};

export const LEVEL_STORY_BEATS_EN: Array<[string, string, string]> = [
  [
    'Welcome to Persepolis, Haman. Parsa’s columns tremble beneath shadow—dash swiftly past ancient traps.',
    'Midway through the hall, old inscriptions still glow. Open a path through the Shadow Guard with blade and shield.',
    'A thunderous roar shakes the final chamber; the White Div blocks the exit.',
  ],
  [
    'The Hyrcanian forests are veiled in mist and shadow. Dark wolves lie in ambush on every side.',
    'Amid the Hyrcanian mist, ancient steles and the forest spring await; shatter dark shields with the Ox-Headed Mace.',
    'Forest roots shudder beneath Akvan Div’s heavy stride; evade his spiked iron ball!',
  ],
  [
    'The Lut Desert burns beneath a crimson sun. Shifting sands and venomous scorpions await.',
    'Mirages seek to deceive your eyes; cross the fiery gales with shield and precise dash.',
    'Sands split at plain’s end; the Scorpion King of the Mirage rises with venom dripping!',
  ],
  [
    'You have reached the soaring slopes of Alborz, domain watched over by the Simurgh.',
    'Scale icy cliffs using Wall Jump and air Dash; mountain majesty strengthens your resolve.',
    'Avalanches rumble; Bahman-Div of Alborz raises his frost axe for battle!',
  ],
  [
    'Mount Damavand seethes; the earth quakes beneath Zahhak’s unbound steps.',
    'Lava and dark sorcerers encircle the crest. Guard your Divine Energy for the decisive clash.',
    'The chains are shattered; Zahhak the Serpent-Shouldered stands before you in full fury!',
  ],
  [
    'Pasargadae—Tomb of Cyrus, where the charter of freedom and light was carved in stone.',
    'Armored knights of shadow have invaded this sacred precinct; shatter their shields with the Ox-Headed Mace.',
    'Before the tomb, the Dark Commander of Pasargadae raises his steel shield!',
  ],
  [
    'Ecbatana, city of seven colors, is besieged by eternal night. This is the final fight to free Iran.',
    'All legions of darkness gather within this citadel; wield dash, bow, and mace as one.',
    'The sky tears open; Ahriman has emerged. May Divine Farr stand beside you!',
  ],
];

export const STONES_OF_LORE_EN: Record<string, { title: string; text: string }> = {
  'stele-0-1': {
    title: 'First Stele: Oath of the Guardians',
    text: 'I am Haman, last sentinel of Parsa’s fire altar; I swore with my final breath never to let darkness erase the name of Iran.',
  },
  'stele-0-2': {
    title: 'Second Stele: Divine Farr',
    text: 'When shadow overwhelms time itself, Divine Farr can turn moments backward and snatch the hero from the jaws of death.',
  },
  'stele-0-3': {
    title: 'Third Stele: Roar of Mazandaran',
    text: 'The White Div emerged from dark peaks to lurk at the end of the Hundred Columns Hall; his blows are heavy, yet readable.',
  },
  'stele-1-1': {
    title: 'Fourth Stele: Mace of Fereydun',
    text: 'The Ox-Headed Mace is the relic of light’s triumph over tyranny; one resolute strike shatters steel enemy shields.',
  },
  'stele-1-2': {
    title: 'Fifth Stele: Shelter of the Grove',
    text: 'Ancient Hyrcanian oaks have witnessed battles of good and evil for millennia; their mist shelters friends of light.',
  },
  'stele-2-1': {
    title: 'Sixth Stele: Secret of the Kaluts',
    text: 'Lut Desert winds carry ashes of ancient wars, yet living springs still well up through sands for those who keep hope.',
  },
  'stele-2-2': {
    title: 'Seventh Stele: Blade & Shield',
    text: 'Raising your shield the instant the Scorpion King’s stinger strikes not only spares your life—it surges Divine Farr.',
  },
  'stele-3-1': {
    title: 'Eighth Stele: Feather of Simurgh',
    text: 'Child of Iran, when the road grows steep and wings grow weary, remember that light dwells within you, not merely in the sky.',
  },
  'stele-3-2': {
    title: 'Ninth Stele: Peak of Simurgh',
    text: 'Once you shatter ice-bound Bahman-Div of Alborz, Simurgh’s wings shall open the path toward Damavand’s crest.',
  },
  'stele-4-1': {
    title: 'Tenth Stele: Kaveh’s Bonds',
    text: 'Fereydun bound Zahhak inside Damavand’s caverns; now Ahriman’s fiery breath has melted those iron chains.',
  },
  'stele-4-2': {
    title: 'Eleventh Stele: Wrath of the Serpents',
    text: 'Once Zahhak drops to half health, his shoulder serpents awaken fiercer and swifter; time your jumps and dashes cleanly.',
  },
  'stele-5-1': {
    title: 'Twelfth Stele: Charter of Justice',
    text: 'The Tomb of Cyrus attests that true sovereignty is built upon justice, freedom, and safeguarding the lives of all people.',
  },
  'stele-5-2': {
    title: 'Thirteenth Stele: Threshold of Seven Walls',
    text: 'The Dark Commander stands at the end of the royal garden; beyond him rise the seven colored ramparts of Ecbatana.',
  },
  'stele-6-1': {
    title: 'Fourteenth Stele: Seven Colors of Ecbatana',
    text: 'White, black, crimson, blue, orange, silver, and gold—each wall marks a step from earth to heaven and a monument of Kiani wisdom.',
  },
  'stele-6-2': {
    title: 'Fifteenth Stele: Dawn Draws Near',
    text: 'Ahriman feeds on darkness, yet a single spark of sacred fire suffices to shatter a thousand years of night.',
  },
  'stele-0-high': {
    title: 'High Stele of Parsa’s Balcony',
    text: 'The lofty brazier of Parsa teaches that with each tier you ascend toward heaven, deeper secrets of Iranian wisdom unfold.',
  },
  'stele-1-high': {
    title: 'Ancient Stele of the Forest Crown',
    text: 'High atop the Hyrcanian canopy is carved Fereydun’s crest: a heavy mace blow or charged strike shatters demonic shields.',
  },
  'stele-2-high': {
    title: 'Ancient Stele of Lut Watchtower',
    text: 'From the desert lookout, shadows fear wind and flame alike; dash cleanly behind shielded guards at the right instant.',
  },
  'stele-3-high': {
    title: 'Ancient Stele of Alborz Glacier',
    text: 'You gain speed across Alborz’s slick ice—timed leaps and precise air dashes carry you safely past every abyss.',
  },
  'stele-4-high': {
    title: 'Ancient Stele of Qaf Crag',
    text: 'At Mount Qaf’s brink, sky lightning sparks right before striking; keep your eyes fixed on the flashing clouds.',
  },
  'stele-5-high': {
    title: 'Ancient Stele of Alamut Tower',
    text: 'Alamut’s spires hide in moon-shadow; wall torches illuminate archers and swinging blades guarding the ramparts.',
  },
  'stele-6-high': {
    title: 'Ancient Stele of Simurgh’s Aerie',
    text: 'Every golden feather swirling in the wind heralds pure fire strong enough to shatter the final darkness.',
  },
};

export const BOSS_DIALOGUES_EN: Record<
  number,
  { name: string; intro: string; phase2: string; defeat: string }
> = {
  0: {
    name: 'White Div',
    intro: 'This ruined palace is the graveyard of heroes! You take not one step beyond here, Haman!',
    phase2: 'You wounded me… yet mountain and stone still tremble at my command!',
    defeat: 'The White Div crumbled, and the first brazier of Persepolis blazed anew.',
  },
  1: {
    name: 'Zahhak the Serpent-Shouldered',
    intro: 'Not even Fereydun’s chains could hold me! I shall pour a thousand years of wrath upon your head!',
    phase2: 'The serpents on my shoulders thirst for blood; no fetter can stay me now!',
    defeat: 'Zahhak plunged once more into dark depths, and Damavand’s sky grew calm.',
  },
  2: {
    name: 'Ahriman',
    intro: 'So you reached the heart of darkness at last, little guardian; here light dies forever!',
    phase2: 'I devour the glow of Divine Farr; despair is my eternal crown!',
    defeat: 'Ahriman shattered in the blaze of Divine Farr; Iran was liberated and dawn broke above Ecbatana!',
  },
  3: {
    name: 'Akvan Div',
    intro: 'The forest floor splits beneath my spiked iron ball! None survive my steel impact!',
    phase2: 'The wrath of black oaks surges through my arm! Now the entire forest crashes down on you!',
    defeat: 'Akvan Div fell alongside his spiked flail, and heavy fog lifted from the Hyrcanian woods.',
  },
  4: {
    name: 'Scorpion King of the Mirage',
    intro: 'In this blazing desert even shadows burn from my venom! Lut’s sands shall be your grave!',
    phase2: 'Sandstorm and poison erupt from below—there is no escape from my sting!',
    defeat: 'The Scorpion King dissolved among dunes as cool Alborz winds swept across Lut.',
  },
  5: {
    name: 'Bahman-Div of Alborz',
    intro: 'Frozen peaks rest calm beneath my crystal shield! What warmth do you bring to shatter my ice?',
    phase2: 'An avalanche of fury descends from Alborz crest—let your bones freeze in the blizzard!',
    defeat: 'Bahman-Div’s icy hull split apart, and Simurgh’s golden plume lit the path to Damavand.',
  },
  6: {
    name: 'Dark Commander of Pasargadae',
    intro: 'Before my immortal shield and cursed spear, Cyrus’s legacy is naught but a silenced tale!',
    phase2: 'Ecbatana’s Seven Walls begin on this plain—endure a storm of shadow spears!',
    defeat: 'The Dark Commander knelt upon Pasargadae earth, freeing the splendor of Cyrus’s Tomb from shadow.',
  },
};

export const CHARACTERS_EN: Record<
  CharacterId,
  { name: string; title: string; regionLabel: string; backstory: string; mainPlotRole: string }
> = {
  arsham: {
    name: 'Haman',
    title: 'Simurgh Knight · Last Guardian of Light',
    regionLabel: 'Parsa',
    backstory:
      'A valiant warrior clad in royal purple mantle and golden Simurgh armor who raised his amethyst-pommeled blade and Phoenix kite shield during the night of Ahriman’s assault.',
    mainPlotRole: 'Main protagonist of the Seven Trials journey from Persepolis to Ecbatana.',
  },
  mobed: {
    name: 'Mobed Azargoshnasp',
    title: 'Elder of the Silent Braziers',
    regionLabel: 'Persepolis & Lut Desert',
    backstory:
      'Oldest keeper of Parsa’s fire temple who hid the sacred Farnbagh ember inside his chest when pillars collapsed. Half-weathered by Lut’s curse, he guards the secret of eternal flame.',
    mainPlotRole: 'Rekindles sacred fire, empowers Haman’s Divine Energy, and breaks early shadow spells.',
  },
  gordafarid: {
    name: 'Gordafarid',
    title: 'Wandering Warden of White Borders',
    regionLabel: 'Hyrcania & Pasargadae',
    backstory:
      'Valiant commander of the northern border fortress who sheltered survivors inside Hyrcania’s mists when shadow wolves seized the road. She swore to reclaim the stolen Kaviani Banner before reaching Cyrus’s Tomb.',
    mainPlotRole: 'Reclaims the Kaviani Banner, weakens Pasargadae’s dark host, and anchors the United Dawn ending.',
  },
  mehrnaz: {
    name: 'Mehrnaz the Stargazer',
    title: 'Confidante of Simurgh’s Aerie',
    regionLabel: 'Alborz & Ecbatana',
    backstory:
      'Astronomer of Alborz Observatory and companion to Simurgh who perceives rifts in time and Divine Farr. She believes darkness dies not by blade alone, but by awakened wisdom and star alignment above Ecbatana.',
    mainPlotRole: 'Unlocks time-Farr harmony, discovers the Mirror of Stars, and opens the Eternal Stars ending.',
  },
  qaren: {
    name: 'Qaren, Son of Kaveh',
    title: 'Keeper of Damavand’s Forge & Chains',
    regionLabel: 'Damavand & Ecbatana',
    backstory:
      'Descendant of Kaveh the Blacksmith; for years he watched over Zahhak’s iron fetters on fiery Damavand slopes. When Ahriman melted the chains, he lifted his forebear’s steel hammer to bind the tyrant once more.',
    mainPlotRole: 'Rebuilds Kaveh’s Anvil to weaken Zahhak and forces open the gate to Seven-Walled Ecbatana.',
  },
  simorgh: {
    name: 'Simurgh of Alborz',
    title: 'Bird of Wisdom & Divine Farr',
    regionLabel: 'Summit of Alborz',
    backstory:
      'Mythic guardian of Alborz whose golden feather shelters Iran’s champions in darkest hours and reveals the skyward path to pure hearts.',
    mainPlotRole: 'Spiritual guide to Haman and final witness of the Covenant of Light.',
  },
  div: {
    name: 'White Div',
    title: 'First Warlord of the Night',
    regionLabel: 'Hall of a Hundred Columns',
    backstory:
      'Ruthless giant of northern peaks who barricaded the Hundred Columns Hall once Persepolis’s torches went dark, vowing no hero leaves Parsa alive.',
    mainPlotRole: 'First major boss at the close of Stage 1.',
  },
  haman: {
    name: 'Akvan Div',
    title: 'Flail-Wielding Demon of Hyrcania',
    regionLabel: 'Deep Hyrcanian Woods',
    backstory:
      'Towering demon of northern thickets swinging a chained spiked sphere of black iron whose impact shakes ancient oaks and boulders alike.',
    mainPlotRole: 'Guardian and boss of Stage 2 at the end of the Hyrcanian Forests.',
  },
  aqrab: {
    name: 'Scorpion King of the Mirage',
    title: 'Lord of Venom & Shifting Sands',
    regionLabel: 'Edge of Lut Desert',
    backstory:
      'Armored monstrosity within Lut’s kaluts bearing glowing pincers and a venomous stinger, sustained by desert mirages while ambushing from beneath dunes.',
    mainPlotRole: 'Guardian and boss of Stage 3 in the Lut Desert.',
  },
  bahman: {
    name: 'Bahman-Div of Alborz',
    title: 'Frost Giant of Mount Qaf’s Ridge',
    regionLabel: 'Frozen Peaks of Alborz',
    backstory:
      'Sculptor of eternal frost and Alborz blizzards whose crystalline armor and ice axe seal off the ascent to Simurgh’s Aerie.',
    mainPlotRole: 'Guardian and boss of Stage 4 atop the Alborz range.',
  },
  zahhak: {
    name: 'Zahhak the Serpent-Shouldered',
    title: 'Tyrant Unchained',
    regionLabel: 'Volcanic Crest of Damavand',
    backstory:
      'Serpent-shouldered despot whom Fereydun and Kaveh bound deep inside Damavand’s cavern—now risen anew as his chains melt away.',
    mainPlotRole: 'Fifth boss and supreme trial of resolve upon Damavand’s summit.',
  },
  sepahbod: {
    name: 'Dark Commander of Pasargadae',
    title: 'Captain of the Cursed Guard',
    regionLabel: 'Royal Garden of Pasargadae',
    backstory:
      'An ancient general ensnared by night’s sorcery; bearing a massive iron shield and dark spear, he guards Ecbatana’s approach.',
    mainPlotRole: 'Guardian and boss of Stage 6 beside the Tomb of Cyrus.',
  },
  ahriman: {
    name: 'Ahriman',
    title: 'Sovereign of Eternal Night',
    regionLabel: 'Seven Walls of Ecbatana',
    backstory:
      'Fount of all shadows whose horned, dark-winged form coils over Ecbatana’s seven ramparts to blot out the very name of light.',
    mainPlotRole: 'Final nemesis in Ecbatana deciding the fate of Persia.',
  },
};

export const SIDE_QUESTS_EN: Record<
  string,
  {
    title: string;
    relicTitle: string;
    relicDesc: string;
    summary: string;
    mainStoryImpact: string;
    rewardText: string;
    blessingName: string;
    blessingDesc: string;
  }
> = {
  'quest-farnbagh': {
    title: 'Ember of Adur Farnbagh',
    relicTitle: 'Extinguished Brazier of Farnbagh',
    relicDesc: 'An ancient brazier in Persepolis’s eastern hall awaiting ignition before facing the White Div.',
    summary:
      'Mobed Azargoshnasp asks you to relight the forgotten Farnbagh brazier midway through Persepolis to restore Divine Farr’s warmth.',
    mainStoryImpact:
      'Kindling this brazier weakens the White Div’s dark armor and aids Mobed’s survival in the Lut Desert.',
    rewardText: '+1 Ancient Shard · +55 XP · Blessing "Glow of Farnbagh" (+20% energy gain)',
    blessingName: 'Glow of Farnbagh',
    blessingDesc: 'Divine Energy accumulates 20% faster from strikes and parries.',
  },
  'quest-persepolis-guards': {
    title: 'Purge the Shadow Guard',
    relicTitle: '5 Shadow Soldiers & Guards in Persepolis',
    relicDesc: 'The first stele bids you defeat at least 5 shadow sentinels inside the Hundred Columns Hall.',
    summary:
      'The Oath Stele echoes: until five warriors of darkness fall in Persepolis, the palace’s glory cannot return.',
    mainStoryImpact:
      'Breaking the enemy vanguard in Parsa fortifies Haman’s resolve before confronting the White Div.',
    rewardText: '+1 Ancient Shard · +65 XP · +2 Arrows · Blessing "Edge of Parsa"',
    blessingName: 'Edge of Parsa',
    blessingDesc: 'Deals +1 bonus damage whenever your hit combo reaches 4 or higher.',
  },
  'quest-derafsh': {
    title: 'Reclaim the Kaviani Banner',
    relicTitle: 'Stolen Kaviani Banner',
    relicDesc: 'Iran’s emblem of unity hidden deep inside the Hyrcanian forest by shadow wolves.',
    summary:
      'Recover the Kaviani Banner from the shadow ambush deep in Hyrcania so survivors in Pasargadae keep hope alive.',
    mainStoryImpact:
      'Raising the banner in Pasargadae cements Gordafarid’s bond and unlocks the United Dawn ending.',
    rewardText: '+1 Ancient Shard · +85 XP · +2 HP · Blessing "Kaviani Standard"',
    blessingName: 'Kaviani Standard',
    blessingDesc: 'Increases passive regeneration speed of Divine Farr by 15%.',
  },
  'quest-hyrcanian-wolves': {
    title: 'Hunt the Mist Wolf Pack',
    relicTitle: '6 Ambush Beasts in Hyrcanian Woods',
    relicDesc: 'The Mace Stele commands clearing 6 shadow predators from the grove before facing Akvan Div.',
    summary:
      'The fourth stele warns at Hyrcania’s gate: slay 6 mist lurkers before Akvan Div to secure the survivors’ supply road.',
    mainStoryImpact:
      'Clearing the northern woods spares caravan lives and hones Haman’s combat instincts.',
    rewardText: '+1 Ancient Shard · +95 XP · +3 Arrows · Blessing "Grove Fang"',
    blessingName: 'Grove Fang',
    blessingDesc: 'Increases critical hit chance across all weapons by 6%.',
  },
  'quest-lut-mirage': {
    title: 'Break the Lut Ambush',
    relicTitle: '6 Mirage Guards & Scorpions in Lut',
    relicDesc: 'The sixth stele ties lifting the desert curse to eliminating 6 agents of darkness.',
    summary:
      'The Kalut Stele reveals Lut’s ancient secret: slay 6 foes across these scorching dunes to shatter the mirage curse.',
    mainStoryImpact:
      'Collapsing Lut’s ambush restores communication between Parsa and the Alborz range.',
    rewardText: '+1 Ancient Shard · +110 XP · +35 Farr & Energy · Blessing "Desert Gem"',
    blessingName: 'Desert Gem',
    blessingDesc: 'Steadily restores Divine Farr in combat and grants +20 starting Energy.',
  },
  'quest-simorgh-mirror': {
    title: 'Mirror of Stars & Simurgh Feather',
    relicTitle: 'Altar of the Mirror of Stars',
    relicDesc: 'An observatory plinth atop Alborz linking Simurgh’s radiance with time itself.',
    summary:
      'Mehrnaz asks you to align the Mirror of Stars in the Alborz pass before climbing Damavand to stabilize Divine Farr’s time rift.',
    mainStoryImpact:
      'Completing this rite deepens Kiani wisdom and clears the way to the Eternal Stars ending.',
    rewardText: '+1 Ancient Shard · +130 XP · +100 Farr · Blessing "Simurgh Wing" (+25% Farr Regen)',
    blessingName: 'Simurgh Wing',
    blessingDesc: 'Increases Haman’s Divine Farr and combat energy recovery by +25%.',
  },
  'quest-alborz-icegates': {
    title: 'Topple Alborz Ice Pillars',
    relicTitle: '2 Bridge-Forming Ice Pillars in Alborz',
    relicDesc: 'The eighth stele bids you fell two ancient glacial columns to bridge the chasms of Alborz.',
    summary:
      'Simurgh’s Stele carries ancient counsel: Alborz’s chasm bridges open only when 2 frost-hewn pillars fall.',
    mainStoryImpact:
      'Opening Alborz’s ancient bridges lets Persian scouts reach Damavand’s foothills.',
    rewardText: '+1 Ancient Shard · +120 XP · +4 Arrows · Blessing "Stonebreaker"',
    blessingName: 'Stonebreaker',
    blessingDesc: '+1 bonus damage against armored foes and bridge-forming columns.',
  },
  'quest-kaveh-chain': {
    title: 'Anvil & Chains of Kaveh',
    relicTitle: 'Steel Anvil of Kaveh',
    relicDesc: 'Mythic forge in Damavand’s heart to strike the seal nail before facing Zahhak.',
    summary:
      'Qaren needs your arm amid Damavand’s lava flows to strike the Oath Nail upon Kaveh’s Anvil and reawaken Zahhak’s chains.',
    mainStoryImpact:
      'Striking the seal breaks much of Zahhak’s strength and unites Kaveh’s kin at Ecbatana.',
    rewardText: '+1 Ancient Shard · +150 XP · Weakens Zahhak · Blessing "Kaveh’s Hammer"',
    blessingName: "Kaveh's Hammer",
    blessingDesc: 'Heavy mace swings and 3rd sword combo finishers deal +1 base damage.',
  },
  'quest-pasargadae-oath': {
    title: 'Defend the Precinct of Cyrus',
    relicTitle: '7 Armored Invaders in Pasargadae',
    relicDesc: 'The Charter Stele bids you drive 7 agents of Ahriman from Cyrus’s Tomb.',
    summary:
      'The twelfth stele cries out for justice: defeat 7 shadow soldiers and knights to purify Pasargadae before marching on Ecbatana.',
    mainStoryImpact:
      'Clearing Pasargadae’s precinct lifts allied morale to its peak prior to confronting Ahriman.',
    rewardText: '+2 Ancient Shards · +180 XP · +2 HP · Blessing "Cyrus’s Justice"',
    blessingName: "Cyrus's Justice",
    blessingDesc: 'Successful parries grant +10 bonus Divine Energy and extra Farr recovery.',
  },
};

export interface DialogueNodeEnTranslation {
  dilemmaTitle?: string;
  contextNote?: string;
  text: string;
  choices: Record<
    string,
    {
      label: string;
      consequenceHint: string;
      consequenceSummary?: string;
      outcomeMessage: string;
    }
  >;
}

export const DIALOGUE_NODES_EN: Record<string, DialogueNodeEnTranslation> = {
  'mobed-l0': {
    text: 'Haman, you rose from the ashes of the pillars! The White Div snuffed out the great Farnbagh brazier mid-hall. Charge blindly on rage alone and his shadow will overwhelm you.',
    choices: {
      'mobed-l0-pledge': {
        label: 'I swear to rekindle the Farnbagh brazier before facing the White Div.',
        consequenceHint: 'Mobed Trust +25 · Starts "Ember of Adur Farnbagh" · +3 Arrows · Honor focus',
        outcomeMessage: 'Mobed pressed a hand to his heart with a calm smile: "Farnbagh’s light awaits you mid-hall!"',
      },
      'mobed-l0-fury': {
        label: 'There is no time for ritual—pour every last spark into my blade so I cleave him now!',
        consequenceHint: 'Mobed Trust -10 · Instant +45 Divine Energy · Solitary Fury focus',
        outcomeMessage: 'Mobed sighed and breathed his final ember into your steel: "You gained power, yet the temple fire stays dark."',
      },
    },
  },
  'mobed-l0-after-pledge': {
    text: 'When you reach the golden brazier at the hall’s heart, awaken it with the interact key. Its heat will melt the White Div’s shield.',
    choices: {
      'mobed-l0-close': {
        label: 'I ride toward the Farnbagh brazier.',
        consequenceHint: 'Return to combat with Mobed’s blessing',
        outcomeMessage: 'Your side quest path in Persepolis is marked.',
      },
    },
  },
  'gordafarid-l1': {
    text: 'Haman?! Then tales of your survival were true! I am Gordafarid; shadow wolves stole the Kaviani Banner and hid it deep within Hyrcania. Without it, our allies at Pasargadae will lose heart.',
    choices: {
      'gord-l1-accept': {
        label: 'Iran cannot unite without the Kaviani Banner—I will bring it back from the mist.',
        consequenceHint: 'Gordafarid Trust +25 · Starts "Reclaim the Kaviani Banner" · +1 HP · Unity focus',
        outcomeMessage: 'Gordafarid planted her spear firmly: "At forest’s end and then Pasargadae, I await our standard!"',
      },
      'gord-l1-supplies': {
        label: 'The road is long and enemies numerous—give me those arrows and rations and hold this post.',
        consequenceHint: 'Gordafarid Trust -5 · +6 Arrows & +25 Energy · Skips banner quest',
        outcomeMessage: 'Gordafarid handed over her quiver with a cool gaze: "May your sword serve in place of a banner…"',
      },
    },
  },
  'gordafarid-l1-after': {
    text: 'Watch the hanging vines and shadow spring deeper in the grove; Akvan Div has posted scouts and even the ancient roots whisper.',
    choices: {
      'gord-l1-after-go': {
        label: 'I will tear the banner free of the mist and clear the path.',
        consequenceHint: 'Enter forest combat with allied resolve',
        outcomeMessage: 'Hyrcania’s standard-bearers moved forward.',
      },
    },
  },
  'mobed-l2': {
    text: 'Ah, Haman… Lut’s desert curse has stolen my breath. Share a spark of your Divine Farr to calm the gale, and I shall teach you how to turn scorpion venom aside.',
    choices: {
      'mobed-l2-share': {
        label: 'Take part of my Divine Farr; a sage’s life outweighs my haste.',
        consequenceHint: 'Mobed Trust +30 · -30 Current Farr · +2 HP & +4 Arrows · Wisdom & Unity',
        outcomeMessage: 'Peace lit Mobed’s face: "Your Farr fell like rain on parched earth—raise your shield to deflect venom!"',
      },
      'mobed-l2-keep': {
        label: 'This heat leaves no room for delay; I must guard my Farr for Alborz and Damavand.',
        consequenceHint: 'Mobed Trust -15 · Refills Farr (+40) · Solitary path',
        outcomeMessage: 'Mobed closed his eyes in the rock’s shadow, answered only by hot desert wind.',
      },
    },
  },
  'mehrnaz-l3': {
    text: 'Hail, Guardian of Light! I am Mehrnaz, stargazer of Alborz. Last night Simurgh wept above the Mirror of Stars—align it mid-range and Ahriman’s cycle of shadow will crack forever.',
    choices: {
      'mehrnaz-l3-align': {
        label: 'I will awaken the star-rite so truth’s radiance triumphs, not bloodshed alone.',
        consequenceHint: 'Mehrnaz Trust +25, Simurgh +15 · Starts "Mirror of Stars" · Wisdom +3 · +20 Farr',
        outcomeMessage: 'Mehrnaz’s eyes shone: "The stars speak your name; the Mirror altar waits upon the Alborz pass."',
      },
      'mehrnaz-l3-blade': {
        label: 'Stars do not write destiny—our swords and maces decide it!',
        consequenceHint: 'Mehrnaz Trust -10 · +40 Divine Energy · Warrior Fury focus',
        outcomeMessage: 'Mehrnaz lowered her astrolabe: "A hero deaf to heaven carries a far heavier burden."',
      },
    },
  },
  'qaren-l4': {
    text: 'Welcome to Damavand, comrade! I am Qaren, blood of Kaveh the Smith. Zahhak melted his ancient chains—yet strike the Oath Nail upon Kaveh’s Anvil in the volcano’s heart and those fetters snap shut anew!',
    choices: {
      'qaren-l4-forge': {
        label: 'I will pull Kaveh’s Anvil from fire and hammer the Oath Nail home!',
        consequenceHint: 'Qaren Trust +30 · Starts "Anvil & Chains of Kaveh" (Weakens Zahhak) · Honor +2',
        outcomeMessage: 'Qaren raised his hammer: "The bellows roar mid-mountain; your strikes will rattle Zahhak’s bones!"',
      },
      'qaren-l4-rush': {
        label: 'No chains needed—I will shatter Zahhak here and now at full strength!',
        consequenceHint: 'Qaren Trust -5 · +5 Arrows & +35 Energy · Face Zahhak unweakened',
        outcomeMessage: 'Qaren nodded grimly: "Then watch those shoulder serpents, hero; his rage knows no bounds!"',
      },
    },
  },
  'qaren-l4-after': {
    text: 'Our smiths await your first hammer blow on Kaveh’s Anvil. Once the links glow red, Zahhak’s scale armor cannot endure your mace.',
    choices: {
      'qaren-l4-after-go': {
        label: 'I advance toward Damavand’s volcanic crater.',
        consequenceHint: 'Begin the Damavand ascent with Kaveh’s quest',
        outcomeMessage: 'Forge sparks shimmered along your weapon.',
      },
    },
  },
  'gordafarid-l5': {
    text: 'Pasargadae stands before the Tomb of Cyrus! Whether you recovered the banner or not, at Ecbatana’s threshold you must decide upon what foundation freed Persia shall endure.',
    choices: {
      'gord-l5-freedom': {
        label: 'Upon justice, unity of all peoples, and defense of liberty—summon our companions!',
        consequenceHint: 'Gordafarid +20, Qaren +10 · +2 HP & +25 Farr · Strong "United Dawn" step',
        outcomeMessage: 'Gordafarid drew her sword proudly: "Allies from every corner of Pars will stand behind you at Ecbatana’s gate!"',
      },
      'gord-l5-vigil': {
        label: 'After all this bloodshed, only thick walls and a vigilant blade can keep Iran safe.',
        consequenceHint: 'Gordafarid Trust -10 · +50 Energy & +4 Arrows · "Lone Guardian" focus',
        outcomeMessage: 'Heavy silence fell across Cyrus’s Tomb; Gordafarid stared toward Ecbatana’s crimson horizon.',
      },
    },
  },
  'council-l6': {
    dilemmaTitle: 'Final Council of Ecbatana: Formation for the Last Assault',
    text: 'The Seven Walls of Ecbatana stand before you, and Ahriman breathes within the final sanctum. How will you turn this thousand-year night into dawn, Haman?',
    choices: {
      'council-l6-union': {
        label: 'Beside Gordafarid, Qaren, and Mobed—together we shatter the wall of night!',
        consequenceHint: 'Allies Trust +15 · +2 HP & +40 Energy · Weakens Ahriman · Boosts "United Dawn"',
        consequenceSummary: 'Final pact with allies at Ecbatana, cracking Ahriman’s outer shield.',
        outcomeMessage: 'The torches of the Seven Walls flared to your united battle cry, shaking Ahriman’s shadow!',
      },
      'council-l6-stars': {
        label: 'Fuse Divine Farr with Simurgh’s wisdom and the Mirror of Stars to seal darkness forever.',
        consequenceHint: 'Mehrnaz & Simurgh +20 · +100 Farr & +5 Arrows · Boosts "Eternal Stars"',
        consequenceSummary: 'Aligned the Mirror of Stars over Ecbatana, opening the path of Wisdom.',
        outcomeMessage: 'Constellations wheeled into alignment above Ecbatana as Simurgh’s luminous feather shone in your hand.',
      },
      'council-l6-alone': {
        label: 'This final fight is mine alone; stand back while I rain Parsa’s wrath upon Ahriman!',
        consequenceHint: '+70 Divine Energy · +4 Arrows · "Lone Guardian Sacrifice" path',
        consequenceSummary: 'Parted from companions at Ahriman’s gate to rely on solitary combat.',
        outcomeMessage: 'The Seven-Walled gate slammed shut behind you alone; your blade burned white with fury.',
      },
    },
  },
  'crossroad-0': {
    dilemmaTitle: 'Moral Dilemma of Trial I: Captives of the Hundred Columns',
    text: 'Behind Parsa’s fallen pillars, wounded guards and townsfolk sit surrounded as the White Div’s vanguard charges in. Stopping costs the element of surprise, yet abandoning them leaves eternal shame!',
    choices: {
      'cr0-save-captives': {
        label: 'Carve open an escape route and hold off the Div’s host until every captive hides.',
        consequenceHint: 'Honor +3 · Mobed +20 · -15 Farr · Survivors aid you in Ecbatana',
        consequenceSummary: 'Rescued the Hundred Columns captives; earned survivor gratitude and weakened White Div guards.',
        outcomeMessage: 'Freed townsfolk fled with tears and blessings; hope spread swiftly through Persia’s resistance.',
      },
      'cr0-oil-trap': {
        label: 'Shatter the portico oil braziers to seal pursuit with flame while captives slip out a hidden passage.',
        consequenceHint: 'Wisdom +3 · +35 Energy · +1 Ancient Shard · Fire-wall tactic in Parsa',
        consequenceSummary: 'Detonated Parsa oil vats, blocking enemy reinforcements and uncovering 1 Ancient Shard.',
        outcomeMessage: 'Roaring fire tore through the colonnade, severing the enemy flank and revealing an ancient shard in the ash.',
      },
      'cr0-rush-div': {
        label: 'There is no time to hesitate—charge straight into the White Div’s army in full fury!',
        consequenceHint: 'Fury +3 · Mobed -15 · +60 Energy & +4 Arrows · Bitter companion reaction later',
        consequenceSummary: 'Pressed an immediate assault, leaving Parsa’s captives behind to preserve momentum.',
        outcomeMessage: 'Your steel carved a bloody road forward, though cries of those left behind faded into darkness.',
      },
    },
  },
  'crossroad-1': {
    dilemmaTitle: 'Strategic Choice of Trial II: Ambush in the Hyrcanian Grove',
    text: 'Two urgent reports echo through Hyrcania’s fog: Gordafarid’s allied caravan is cornered by shadow wolves, while Akvan Div’s supply depot sits unguarded beside a dark fountain welling up among the roots.',
    choices: {
      'cr1-rescue-caravan': {
        label: 'Leave the enemy depot and rush to rescue Gordafarid’s trapped caravan.',
        consequenceHint: 'Honor +3 · Gordafarid +25 · +2 HP & +3 Arrows · Steadfast bond at Pasargadae',
        consequenceSummary: 'Saved the Hyrcanian caravan; Gordafarid’s riders stand loyal until the final hour.',
        outcomeMessage: 'Mist wolves scattered beneath your blows while Hyrcanian banner-bearers shared battle provisions.',
      },
      'cr1-sabotage-akvan': {
        label: 'Infiltrate and wreck Akvan Div’s traps and supply cache to weaken the looming boss fight.',
        consequenceHint: 'Wisdom +3 · Weakens Akvan Div’s armor · +1 Ancient Shard & +30 Energy',
        consequenceSummary: 'Sabotaged Akvan Div’s depot, directly weakening the Trial II boss.',
        outcomeMessage: 'Akvan Div’s war cache collapsed in flames, leaving his heavy armor cracked before battle.',
      },
      'cr1-drink-shadow': {
        label: 'Drink from the grove’s shadow spring to unleash forbidden dark strength and speed in my veins!',
        consequenceHint: 'Fury +3 · Shadow Pact (1 of 3) · Gordafarid -15 · -1 HP for +85 surging Energy',
        consequenceSummary: 'Accepted the first Shadow Pact in Hyrcania; instant power at an inner cost.',
        outcomeMessage: 'Icy shadow coursed through your blood as violet flame wrapped your blade—one step closer to the Ashen Crown.',
      },
    },
  },
  'crossroad-2': {
    dilemmaTitle: 'Moral Dilemma of Trial III: Last Spring of the Lut Kaluts',
    text: 'Beneath Lut’s merciless sun, a wounded enemy scout begs before the last waterskin of living spring water. Keeping it secures your stamina against the Scorpion King—yet mercy or mirage-sorcery weaves another fate.',
    choices: {
      'cr2-spare-scout': {
        label: 'Share half the water with the parched captive in exchange for the Scorpion King’s secret ambush flank.',
        consequenceHint: 'Honor +2, Wisdom +2 · Mobed +15 · +35 Farr, +1 Shard & weakens Scorpion King',
        consequenceSummary: 'Spared the Lut scout; uncovered the Scorpion King’s weak spot and forged desert mercy.',
        outcomeMessage: 'Stunned by mercy, the scout drank deeply and revealed the chink in the Scorpion King’s carapace before fleeing.',
      },
      'cr2-keep-water': {
        label: 'Water of life belongs to Iran’s saviors; I conserve it to endure the battle ahead.',
        consequenceHint: 'Wisdom +2 · +2 HP & +4 Arrows · Peak physical readiness in Lut',
        consequenceSummary: 'Preserved vital water reserves to confront Lut’s storms and scorpions head-on.',
        outcomeMessage: 'Refreshed and steadied, you crossed the towering kaluts with measured resolve.',
      },
      'cr2-mirage-pact': {
        label: 'Pour the water into crimson dust and bind Lut’s mirage fire straight into my blade!',
        consequenceHint: 'Fury +4 · Shadow Pact (2 of 3) · Mobed -15 · +80 Energy & +1 Light Orb',
        consequenceSummary: 'Sealed the Crimson Mirage Pact; fierce dark flame in steel at Mobed’s sorrow.',
        outcomeMessage: 'Desert heat flared into your sword hilt as distant sorrow darkened Mobed’s eyes.',
      },
    },
  },
  'crossroad-3': {
    dilemmaTitle: 'Kiani Dilemma of Trial IV: Witness of Simurgh’s Wisdom',
    text: 'Upon Alborz’s gale-swept ridge, Mehrnaz and Simurgh’s feather point toward the glacial observatory: patiently study the Scroll of Stars, clear the mountain pass for comrades, or shatter the glacier to seize power by force.',
    choices: {
      'cr3-simorgh-wisdom': {
        label: 'Embrace the star-rite and Simurgh’s counsel to unveil the root of Ahriman’s curse.',
        consequenceHint: 'Wisdom +4 · Mehrnaz & Simurgh +25 · +45 Farr & +1 Light Orb · Major step toward Eternal Stars',
        consequenceSummary: 'Aligned with Simurgh’s wisdom and uncovered the time-rift secret atop Alborz.',
        outcomeMessage: 'Golden Simurgh plumes circled your brow as the celestial blueprint flashed clear inside your mind.',
      },
      'cr3-open-pass': {
        label: 'Clear the frozen pass so Qaren and our allies can march swiftly across Alborz.',
        consequenceHint: 'Honor +3 · Qaren +20, Gordafarid +15 · +2 HP & +3 Arrows',
        consequenceSummary: 'Opened the mountain pass for reinforcements and allied vanguard.',
        outcomeMessage: 'Cheerful horns echoed across the valley as the road to Damavand opened for your comrades.',
      },
      'cr3-shatter-glacier': {
        label: 'Shatter Alborz’s glacier with thunderous fury—no mountain stands before my blade!',
        consequenceHint: 'Fury +3 · Simurgh -15 · +65 Energy & +1 Ancient Shard',
        consequenceSummary: 'Blasted apart Alborz’s sacred ice by brute wrath, distancing yourself from Simurgh.',
        outcomeMessage: 'A thunderous avalanche cleared an Ancient Shard, while Simurgh vanished high behind storm clouds.',
      },
      'cr3-persepolis-beacon': {
        label: 'Kindle Parsa’s flame atop Alborz’s ridge so survivors and stars recognize the path together!',
        consequenceHint: 'Honor +3, Wisdom +2 · Mobed & Mehrnaz +20 · +50 Farr & +2 HP · "Phoenix Rebirth" path',
        consequenceSummary: 'Lit Parsa’s beacon atop Alborz, uniting sacred fire and starlight.',
        outcomeMessage: 'A golden pillar of fire blazed over Alborz snows, carrying hope across Persia’s plains!',
      },
    },
  },
  'crossroad-4': {
    dilemmaTitle: 'Strategic Choice of Trial V: Price of Zahhak’s Chains',
    text: 'Inside Damavand’s crater, Zahhak’s millennia-old fetters glow molten. Qaren shouts he needs part of your Divine Farr to forge Kaveh’s chains shut—yet diverting lava or drinking Mount Qaf’s dark flame lies open as well.',
    choices: {
      'cr4-seal-chains': {
        label: 'Sacrifice part of my Divine Farr to hammer Kaveh’s chains back onto Zahhak’s shoulders!',
        consequenceHint: 'Honor +4 · Qaren +25 · -35 Farr · Heavily weakens Zahhak & +1 Shard',
        consequenceSummary: 'Sacrificed Farr to reforge Kaveh’s fetters and cripple Zahhak’s might.',
        outcomeMessage: 'Steel links flared in divine light as Zahhak’s agonized roar shook the volcanic rim!',
      },
      'cr4-divert-lava': {
        label: 'Shatter basalt pillars to channel magma straight beneath Zahhak’s vanguard.',
        consequenceHint: 'Wisdom +3 · +45 Energy & +5 Arrows · Tactical advantage on Damavand',
        consequenceSummary: 'Redirected Damavand’s lava flow tactically while preserving full hero stamina.',
        outcomeMessage: 'Molten currents sealed enemy approaches, leaving the crater clear for your duel.',
      },
      'cr4-absorb-qaf': {
        label: 'Devour Mount Qaf’s black flame inside my heart and burn Zahhak with his own hellfire!',
        consequenceHint: 'Fury +4 · Shadow Pact (3 of 3) · Qaren -20 · -1 HP for +90 Energy & +1 Light Orb',
        consequenceSummary: 'Embraced Qaf’s dark flame in full; terrifying transformation grieving your allies.',
        outcomeMessage: 'Dark fire armored your limbs and violet sparks lit your eyes—the Shadow Pact is complete!',
      },
    },
  },
  'crossroad-5': {
    dilemmaTitle: 'Moral Trial VI: Judgment of the Enchanted Captain at Pasargadae',
    text: 'In the shadow of Cyrus’s Tomb, an ancient captain of Pasargadae’s guard breaks free of mind-sorcery, kneels, and begs mercy. Will you pardon him by Cyrus’s justice, extract Ecbatana’s blueprint, or execute him?',
    choices: {
      'cr5-redeem-knight': {
        label: 'By Cyrus’s Charter of Justice, I pardon him so his curse breaks and he stands with free Persia.',
        consequenceHint: 'Honor +4 · Gordafarid +20 · +2 HP & weakens Dark Commander · Aids you at Ecbatana',
        consequenceSummary: 'Pardoned the Pasargadae captain, shattering the garrison’s spell and gaining an ally.',
        outcomeMessage: 'Weeping in relief, the captain cast off his dark oath and swore to guard Ecbatana’s approach.',
      },
      'cr5-extract-blueprint': {
        label: 'Use the Stargazer’s seal to pull Ecbatana’s Seven-Wall weak points from his memory.',
        consequenceHint: 'Wisdom +4 · Mehrnaz +20 · +40 Farr & +1 Ancient Shard',
        consequenceSummary: 'Secured Ecbatana’s defensive blueprint to pierce Ahriman’s sanctum.',
        outcomeMessage: 'Maps of the seven colored walls etched across your vision alongside an unearthed relic shard.',
      },
      'cr5-execute-knight': {
        label: 'Whoever drew steel against Iran forfeits mercy—let iron judgment fall!',
        consequenceHint: 'Fury +4 · Gordafarid -15 · +75 Energy & +4 Arrows',
        consequenceSummary: 'Executed the enchanted captain mercilessly, cementing the Lone Guardian’s harsh path.',
        outcomeMessage: 'Cold silence settled over Cyrus’s flagstones as stunned allies stepped back in dread.',
      },
      'cr5-vanguard-march': {
        label: 'Summon Hyrcanian riders and Alborz pathfinders to lead our vanguard storming Ecbatana!',
        consequenceHint: 'Honor +3, Wisdom +2 · Qaren & Gordafarid +20 · +2 HP, +3 Arrows & weakens Commander',
        consequenceSummary: 'Marshaled an allied vanguard at Pasargadae and broke Ecbatana’s outer defense.',
        outcomeMessage: 'Allied war drums echoed before Cyrus’s Tomb as Persia’s vanguard surged forward!',
      },
    },
  },
  'crossroad-6': {
    dilemmaTitle: 'Judgment of Destiny at the Seven Walls: Crown of Eclipse & Price of Dawn',
    text: 'At Ecbatana’s final sanctum, Ahriman’s voice reverberates through the pillars: "Haman, strike me down and ruin alone remains—unless you claim the Eclipse Crown yourself and lock the night inside your own breast!" What final choice do you make?',
    choices: {
      'cr6-united-oath': {
        label: 'Shatter your crown! With our allies’ oath and Iran’s light, I raise the Dawn of Unity!',
        consequenceHint: 'Honor +4 · All Allies +15 · +2 HP & weakens Ahriman · "United Dawn" path',
        consequenceSummary: 'Refused the dark crown and raised the banner of unity alongside Persia’s champions.',
        outcomeMessage: 'Allied war-cries echoed over the Seven Walls as Ahriman’s outer armor cracked before the dawn!',
      },
      'cr6-cosmic-seal': {
        label: 'With Mehrnaz’s wisdom and Simurgh’s feather, stitch the Eclipse Crown to the Mirror of Stars forever.',
        consequenceHint: 'Wisdom +4 · Mehrnaz & Simurgh +20 · +100 Farr & +6 Arrows · "Eternal Stars" path',
        consequenceSummary: 'Sealed the rift of darkness forever through Simurgh’s wisdom and the Mirror of Stars.',
        outcomeMessage: 'Ecbatana’s sky blossomed in sapphire and gold stars as Simurgh’s luminous wings enfolded you.',
      },
      'cr6-phoenix-flame': {
        label: 'With Farnbagh’s immortal fire and past sacrifice, awaken the Phoenix wings from the ash of Seven Trials!',
        consequenceHint: 'Honor +3, Wisdom +3 · Mobed +25, Gordafarid +15 · +2 HP, +65 Farr & weakens Ahriman · "Phoenix Rebirth" path',
        consequenceSummary: 'Kindled the immortal Phoenix and Adur Farnbagh flame atop Ecbatana’s shattered ramparts.',
        outcomeMessage: 'Golden Phoenix fire roared across the Seven Walls, burning away Ahriman’s thousand-year frost!',
      },
      'cr6-iron-command': {
        label: 'With Ecbatana’s blueprint and Qaren’s siege craft, bring an iron wall of victory crashing onto Ahriman!',
        consequenceHint: 'Fury +3, Wisdom +2 · Qaren +25, Gordafarid +10 · +85 Energy, +6 Arrows & weakens Ahriman · "Iron Sovereign" path',
        consequenceSummary: 'Executed a tactical siege across the Seven Walls to crush Ahriman under iron discipline.',
        outcomeMessage: 'Qaren’s siege engines and iron phalanx shattered the sanctum gates as your steel shone ready!',
      },
      'cr6-solitary-wrath': {
        label: 'I ask no pact and no aid—I shall burn Ahriman to ash alone in Parsa’s fury!',
        consequenceHint: 'Fury +4 · +80 Energy & +4 Arrows · "Lone Guardian Sacrifice" path',
        consequenceSummary: 'Stepped into Ahriman’s arena alone at the price of total isolation.',
        outcomeMessage: 'The sanctum doors boomed shut behind you as the wrath of all Seven Trials ignited your steel.',
      },
      'cr6-seize-crown': {
        label: 'Tear the Eclipse Crown from Ahriman and imprison every shadow inside my own soul so Iran lives free!',
        consequenceHint: 'Ashen Crown Pact · +100 Energy, +1 HP, weakens Ahriman · "Crown of Ash" path',
        consequenceSummary: 'Donned the Eclipse Crown to bind darkness forever inside Haman for Persia’s freedom.',
        outcomeMessage: 'The dark crown settled upon your brow amid violet chains—for the very first time, Ahriman recoiled in fear!',
      },
    },
  },
};

export const REACTIVE_NOTES_EN = {
  gordL1SavedNote: 'Echo of Prior Choice: Fame of Chivalry in Parsa',
  gordL1SavedPrefix:
    'A courier fleeing Persepolis brought word of your captive rescue—our fighters’ hearts burn warmer at your name! ',
  gordL1AbandonedNote: 'Echo of Prior Choice: Bloody Haste in Parsa',
  gordL1AbandonedPrefix:
    'Word says you charged straight ahead in Parsa without pausing… I pray you make time for our banner here in Hyrcania. ',
  mobedL2SavedNote: 'Echo of Prior Choice: Rescued Persepolis Captives',
  mobedL2SavedPrefix:
    'Your name reached the desert ahead of you, Haman! The survivors you freed in the Hundred Columns Hall sent prayers to speed your journey. ',
  mobedL2AbandonedNote: 'Echo of Prior Choice: Abandoned Persepolis Captives',
  mobedL2AbandonedPrefix:
    'A shadow of grief followed you out of Persepolis… those left behind in the Hundred Columns Hall are not forgotten. ',
  cr2ShadowNote: 'Echo of Shadow Pact: Dark resonance from the Hyrcanian Grove',
  cr2CaravanNote: 'Echo of Solidarity: Gratitude of Hyrcanian riders in the desert',
  mehrnazL3SparedNote: 'Echo of Lut Desert: Light of mercy in the Mirror of Stars',
  mehrnazL3SparedPrefix:
    'The stars already foretold your mercy among Lut’s kaluts, champion. ',
  mehrnazL3MirageNote: 'Warning of the Stars: Shadow tremor from the Lut Mirage Pact',
  mehrnazL3MiragePrefix:
    'A crimson flicker trembles around your star aura… beware the darkness within. ',
  qarenL4PassNote: 'Echo of Alborz: Qaren’s smiths arrived via the opened pass',
  qarenL4PassPrefix:
    'Sons of Kaveh marched to Damavand’s foot through the pass you cleared in Alborz, awaiting your command! ',
  qarenL4SabotageNote: 'Tactical Echo: Renown of your precision strikes',
  qarenL4SabotagePrefix:
    'I heard how cleanly you wrecked Akvan’s depot—that sharp battle mind will serve us well at Damavand’s forge! ',
  cr4BeaconNote: 'Parsa’s beacon atop Alborz gleams high above Damavand’s crater',
  cr4ShadowWarning: (n: number) => `Forge Warning: Shadow takes root in your blood (${n} pacts)`,
  gordL5SavedNote: 'Echo of Prior Choice: Rescued Hyrcanian Caravan',
  gordL5SavedPrefix:
    'The riders you saved inside Hyrcania’s mist now hold the line beside Cyrus’s Tomb, awaiting your command. ',
  gordL5ShadowNote: 'Echo of Prior Choice: Shadow Spring Pact',
  gordL5ShadowPrefix:
    'I see a violet spark of forest shadows in your eyes, Haman… beware lest Ahriman’s power sever you from your friends. ',
  cr6Allies: {
    savedPersepolis: 'Parsa Survivors',
    rescuedHyrcania: 'Hyrcanian Riders',
    redeemedPasargadae: 'Redeemed Captain',
    kavehSmiths: 'Kaveh’s Smiths',
  },
  cr6ShadowThreshold: (n: number) => `Brink of Dark Transformation (${n} Shadow Pacts accepted)`,
  cr6AlliesReady: (list: string[]) => `Allies standing ready beyond the gate: ${list.join(', ')}`,
  cr6StarsAligned: 'Stars above Ecbatana gleam in alignment with Mehrnaz’s wisdom',
};

export const STORY_ECHO_EN = {
  narratorLabel: 'Epic Storyteller',
  savedPersepolis: 'Echoes of freeing the Persepolis captives keep hope alive across the cities.',
  abandonedPersepolis: 'Silence from the Hundred Columns and tear-stained eyes still weigh upon memory.',
  fireTrapPersepolis: 'Word of your clever fire-trap in Parsa’s halls has spread among every scout.',
  rescuedCaravan: 'The rescued Hyrcanian caravan swore to fight beside you in the final battle.',
  sabotagedAkvan: 'Destroying Akvan Div’s depot has thrown shadow supply lines into chaos.',
  sparedLut: 'Mercy shown to the parched desert scout proved justice cuts deeper than steel.',
  simorghWisdom: 'Simurgh’s glow and stargazer wisdom unlocked ancient ciphers of the Seven Walls.',
  alborzBeacon: 'Parsa’s beacon still burns atop Alborz, binding sacred fire and starlight.',
  farrChains: 'Sacrificing Divine Farr to reforge Kaveh’s chains rallied champions across Alborz and Damavand.',
  divertedLava: 'Your tactic diverting Damavand’s magma sealed off enemy flanks and spread renown of your battlecraft.',
  ecbatanaBlueprint: 'Ecbatana’s Seven-Wall weak points lie clear in your hands before the final blow.',
  shadowTwoPlus: 'Violet shadow-pact flames blaze along your armor; Simurgh and the Mobeds fear for your soul.',
  shadowOne: 'Bitter, potent shadow-pact energy courses in your veins, blurring light and dark.',
  echoTag: 'Echo of prior choices along the tale',
  trialOf: (name: string) => `Trial of ${name}`,
  crossroadTag: 'Fateful Moment of Choice',
  companionTag: 'Companion Counsel',
};

export const ENDINGS_EN: Record<
  EndingId,
  { title: string; subtitle: string; narration: string; epilogue: string }
> = {
  united_dawn: {
    title: 'Ending I: Dawn of Unity',
    subtitle: 'Alliance of Persia’s Champions & Raising the Banner of Light',
    narration:
      'When Ahriman shattered inside Ecbatana, Haman did not stand alone: Gordafarid raised the Kaviani Banner atop the Seven Walls, Qaren drove eternal iron bonds into the dark ash, and Mobed Azargoshnasp rekindled Parsa’s great fire. Iran was freed not by one warrior’s wrath, but by the unity of its children!',
    epilogue:
      'Your deep bond with allies, rescue of captives, and shared quests ushered in a lasting peace brimming with hope across the land.',
  },
  eternal_stars: {
    title: 'Ending II: Covenant of Stars & Eternal Farr',
    subtitle: 'Alignment of Kiani Wisdom & Simurgh’s Glory',
    narration:
      'At the instant Ahriman collapsed, the Mirror of Stars and Divine Farr fused at Mehrnaz’s and Simurgh’s word. The rift of night sealed forever, transforming Ecbatana’s seven walls into mirrors of radiance and wisdom so darkness might never return.',
    epilogue:
      'Choosing wisdom, star-alignment, and balance at decisive crossroads forged a timeless legacy of knowledge for ages to come.',
  },
  phoenix_rebirth: {
    title: 'Ending III: Rebirth of the Phoenix & Sacred Flame',
    subtitle: 'Union of Mercy, Sacrifice & Adur Farnbagh’s Eternal Ember',
    narration:
      'Out of your mercy and sacrifice across the Seven Trials, Farnbagh’s ember alighted upon Simurgh’s wing and birthed a crimson-gold Phoenix above Ecbatana! Mobed Azargoshnasp rekindled the Great Fire Temple as ruined cities bloomed anew overnight.',
    epilogue:
      'Harmonizing honor with wisdom and spending Divine Farr to save others ignited a healing flame that rebuilt Persia from ash.',
  },
  iron_sovereign: {
    title: 'Ending IV: Sovereign of Iron & Thunder',
    subtitle: 'Rule of Tactical Mastery, Steel Order & Unbreakable Bastions',
    narration:
      'Guided by Ecbatana’s blueprint, sabotaged enemy depots, and Qaren’s thunderous hammer, Haman not only crushed Ahriman but forged an invincible iron citadel from the ruins. Battle standards rose along every tower so no shadow might ever near Persia’s borders again.',
    epilogue:
      'Calculated strategy, battlefield sabotage, and unyielding command forged a formidable order guarded by vigilant steel.',
  },
  lone_guardian: {
    title: 'Ending V: Sacrifice of the Lone Guardian',
    subtitle: 'Bloody Victory Over Darkness at the Price of Solitude',
    narration:
      'Beneath relentless strikes of Haman’s blade and mace, Ahriman crumbled and night fled Persia’s skies. Yet inside Ecbatana’s hushed sanctum echoed only the footfalls of a scarred hero who bore the realm’s salvation alone.',
    epilogue:
      'Fury and solitary defiance seized victory, though bonds with companions remained unfinished and rebuilding the realm fell on quiet shoulders.',
  },
  shadow_crown: {
    title: 'Ending VI: Crown of Ash & Shadow Pact',
    subtitle: 'Eternal Imprisonment of Darkness Within a Silent Sentinel',
    narration:
      'As Ahriman fell, rather than shattering the Eclipse Crown, Haman placed it upon his own brow and bound every wandering shadow inside his chest. Iran breathed free in daylight—while atop Mount Qaf, a crowned specter with violet eyes kept eternal watch between night and dawn.',
    epilogue:
      'Accepting the shadow pacts and seizing the Eclipse Crown spared the realm from ruin, forever binding the hero’s fate to imprisoned darkness.',
  },
};

export const WEAPON_TIERS_EN: Record<
  number,
  { name: string; maceName: string; subtitle: string; description: string }
> = {
  0: {
    name: 'Silver Amethyst Sword of Simurgh',
    maceName: 'Golden Sun-Disc Mace',
    subtitle: 'Tier 1 · Starter blade of the Simurgh Knight',
    description: 'Double-edged silver broadsword with winged golden crossguard and purple amethyst pommel.',
  },
  1: {
    name: 'Tempered Blade of Parsa',
    maceName: 'Tempered Royal Purple Mace',
    subtitle: 'Tier 2 · +1 Attack · +3% Speed · +3 Reach',
    description: 'Twice-quenched silver steel set with amethyst grip for keener edge and finer balance.',
  },
  2: {
    name: 'Royal Brass Shamshir',
    maceName: 'Royal Brass Mace',
    subtitle: 'Tier 3 · +1 Attack · +6% Speed · +5 Reach',
    description: 'Forged with gilded Immortal Guard hilt for brisk slashes against shadow soldiers.',
  },
  3: {
    name: 'Golden Achaemenid Blade',
    maceName: 'Golden Achaemenid Mace',
    subtitle: 'Tier 4 · +2 Attack · +9% Speed · +8 Reach',
    description: 'Inlaid with Persian gold and griffin guard; pierces heavy armor and draws Farr.',
  },
  4: {
    name: 'Imperial Shamshir of Parsa',
    maceName: 'Imperial Mace of Parsa',
    subtitle: 'Tier 5 · +2 Attack · +12% Speed · +11 Reach',
    description: 'Watered-steel blade of Immortal commanders leaving golden arcs in every swing.',
  },
  5: {
    name: 'Emberblade of Azargoshnasp',
    maceName: 'Ember Mace of Azargoshnasp',
    subtitle: 'Tier 6 · +3 Attack · +15% Speed · +13 Reach',
    description: 'Kindled in Azargoshnasp’s forge; fiery veins scorch Alborz demonic mail.',
  },
  6: {
    name: 'Blazing Sword of Damavand',
    maceName: 'Blazing Mace of Damavand',
    subtitle: 'Tier 7 · +3 Attack · +18% Speed · +16 Reach',
    description: 'Tempered in Damavand magma—swift crimson sweeps topple armored brutes.',
  },
  7: {
    name: 'Radiance of Farnbagh',
    maceName: 'Mace of Farnbagh Radiance',
    subtitle: 'Tier 8 · +4 Attack · +21% Speed · +18 Reach',
    description: 'Set with a sacred temple ember jewel; each strike unleashes shattering sparks.',
  },
  8: {
    name: 'Azure Blade of Simurgh',
    maceName: 'Azure Mace of Simurgh',
    subtitle: 'Tier 9 · +4 Attack · +24% Speed · +20 Reach',
    description: 'Adorned with lapis lazuli and Simurgh plumes for blinding speed and Farr flow.',
  },
  9: {
    name: 'Immortal Kiani Blade',
    maceName: 'Immortal Kiani Mace',
    subtitle: 'Tier 10 (Max) · +5 Attack · +27% Speed · +22 Reach',
    description: 'Supreme sword of the Seven Trials, forged with royal Farr and Ecbatana gems to shatter Ahriman.',
  },
};

export const MACE_TIERS_EN: Record<number, { name: string; subtitle: string; description: string }> = {
  0: {
    name: 'Simurgh Sun-Disc Mace',
    subtitle: 'Tier 1 · Royal purple & 8-spiked gold halo',
    description: 'Purple-medallion mace ringed with an 8-spiked golden halo and Phoenix crest built to shatter shields.',
  },
  1: {
    name: 'Tempered Simurgh Mace',
    subtitle: 'Tier 2 · +1 Strike · +3% Speed · +2 Reach',
    description: 'Reinforced golden halo around a royal purple core that fractures shielded guards far quicker.',
  },
  2: {
    name: 'Battle Brass Mace',
    subtitle: 'Tier 3 · +1 Strike · +5% Speed · +4 Reach',
    description: 'Banded with hammered brass rings for smoother arcs and heavier impact.',
  },
  3: {
    name: 'Golden Mace of Fereydun',
    subtitle: 'Tier 4 · +2 Strike · +8% Speed · +6 Reach',
    description: 'Adorned in Pishdadi gold with stronger shockwaves on every downward slam.',
  },
  4: {
    name: 'Heroic Ox-Headed Gorz',
    subtitle: 'Tier 5 · +2 Strike · +10% Speed · +8 Reach',
    description: 'Crafted in Rostam’s tradition; reverberating strikes stagger surrounding foes.',
  },
  5: {
    name: 'Ember Gorz of Azargoshnasp',
    subtitle: 'Tier 6 · +3 Strike · +13% Speed · +10 Reach',
    description: 'Headed with fire-temple coal that splits stone shields in an instant.',
  },
  6: {
    name: 'Fiery Mace of Kaveh',
    subtitle: 'Tier 7 · +3 Strike · +15% Speed · +12 Reach',
    description: 'Heated at Kaveh’s anvil, spraying white-hot sparks across demonic armor.',
  },
  7: {
    name: 'Volcanic Mace of Damavand',
    subtitle: 'Tier 8 · +4 Strike · +18% Speed · +14 Reach',
    description: 'Cast in molten Damavand ore whose impact shakes the very stone beneath.',
  },
  8: {
    name: 'Turquoise Mace of Alborz',
    subtitle: 'Tier 9 · +4 Strike · +20% Speed · +16 Reach',
    description: 'Carved from celestial Alborz stone with turquoise aura to shatter ice armor.',
  },
  9: {
    name: 'Immortal Kiani Gorz',
    subtitle: 'Tier 10 (Max) · +5 Strike · +23% Speed · +18 Reach',
    description: 'Holiest mace of the Seven Trials, sending Divine Farr shockwaves through Ahriman’s host.',
  },
};

export const BOW_TIERS_EN: Record<number, { name: string; subtitle: string; description: string }> = {
  0: {
    name: 'Purple-Gold Simurgh Bow',
    subtitle: 'Tier 1 · Starter recurve bow',
    description: 'Gilded purple recurve bow firing amethyst-fletched shafts for crystal seals and airborne foes.',
  },
  1: {
    name: 'Walnut Recurve of Parsa',
    subtitle: 'Tier 2 · +1 Arrow Power · +1 Velocity',
    description: 'Phoenix-tipped violet limbs for smoother draw and steadier arrow flight.',
  },
  2: {
    name: 'Hyrcanian Curved Bow',
    subtitle: 'Tier 3 · +1 Arrow Power · +2 Velocity',
    description: 'Shaped from ancient Hyrcanian maple to fly true through mist and gale.',
  },
  3: {
    name: 'Achaemenid Horn Bow',
    subtitle: 'Tier 4 · +2 Arrow Power · +3 Velocity',
    description: 'Composite horn and twisted bowstring delivering faster, deeper-piercing shots.',
  },
  4: {
    name: 'Golden Archers’ Bow',
    subtitle: 'Tier 5 · +2 Arrow Power · +4 Velocity',
    description: 'Insignia bow of the Immortal Archers with gilded grip and golden arrowheads.',
  },
  5: {
    name: 'Lut Mirage Bow',
    subtitle: 'Tier 6 · +3 Arrow Power · +5 Velocity',
    description: 'Sandstorm-proof cord firing scorching shafts that pierce distant armor.',
  },
  6: {
    name: 'Blazing Bow of Arash',
    subtitle: 'Tier 7 · +3 Arrow Power · +6 Velocity',
    description: 'Inspired by Arash the Archer; glowing arrows burst into sparks on impact.',
  },
  7: {
    name: 'Lightning Bow of Damavand',
    subtitle: 'Tier 8 · +4 Arrow Power · +7 Velocity',
    description: 'Lava-tempered limbs and fire-spun string built for blistering release speed.',
  },
  8: {
    name: 'Azure Bow of Simurgh',
    subtitle: 'Tier 9 · +4 Arrow Power · +8 Velocity',
    description: 'Luminous bowstring with sapphire shafts for lethal aerial accuracy.',
  },
  9: {
    name: 'Immortal Kiani Bow',
    subtitle: 'Tier 10 (Max) · +5 Arrow Power · +9 Velocity',
    description: 'Pinnacle of Persian bowcraft, channeling supreme range and full Divine Farr.',
  },
};

export const QUIVER_TIERS_EN: Record<number, { name: string; subtitle: string; description: string }> = {
  0: {
    name: 'Royal Purple Phoenix Quiver',
    subtitle: 'Tier 1 · Capacity: 5 Arrows',
    description: 'Embossed purple leather quiver with golden Simurgh crest holding 5 purple-fletched arrows.',
  },
  1: {
    name: 'Gilded Purple Quiver',
    subtitle: 'Tier 2 · Capacity: 7 Arrows',
    description: 'Reinforced with golden filigree and purple stitching for 7 consecutive arrows.',
  },
  2: {
    name: 'Hyrcanian Ranger Quiver',
    subtitle: 'Tier 3 · Capacity: 9 Arrows',
    description: 'Supple northern forest hide fitted with partitions for 9 arrows.',
  },
  3: {
    name: 'Immortal Guard Quiver',
    subtitle: 'Tier 4 · Capacity: 12 Arrows',
    description: 'Official Achaemenid court quiver carrying 12 steel-tipped shafts.',
  },
  4: {
    name: 'Shahdad Desert Quiver',
    subtitle: 'Tier 5 · Capacity: 15 Arrows',
    description: 'Dual shoulder straps with sand-sealed flap housing 15 arrows.',
  },
  5: {
    name: 'Alborz Frost Quiver',
    subtitle: 'Tier 6 · Capacity: 18 Arrows',
    description: 'Insulated highland quiver keeping up to 18 shafts ice-free.',
  },
  6: {
    name: 'Damavand Forge Quiver',
    subtitle: 'Tier 7 · Capacity: 21 Arrows',
    description: 'Fireproof hide strapped with iron bands carrying 21 blazing arrows.',
  },
  7: {
    name: 'Simurgh Quiver of Pasargadae',
    subtitle: 'Tier 8 · Capacity: 24 Arrows',
    description: 'Feather-blessed quiver lightening load across 24 arrows.',
  },
  8: {
    name: 'Azure Quiver of Ecbatana',
    subtitle: 'Tier 9 · Capacity: 27 Arrows',
    description: 'Double-tiered royal case of Ecbatana holding 27 radiant arrows.',
  },
  9: {
    name: 'Immortal Quiver of Arash',
    subtitle: 'Tier 10 (Max) · Capacity: 30 Arrows',
    description: 'Mythic Persian quiver holding 30 arrows for relentless volleys.',
  },
};

export const ANCIENT_SHARDS_EN: Record<string, string> = {
  'shard-0-1': 'Achaemenid Column Shard',
  'shard-0-2': 'Lapis Gem Shard',
  'shard-0-3': 'Immortal Shield Shard',
  'shard-1-1': 'Ancient Root Shard',
  'shard-1-2': 'Hyrcanian Mist Shard',
  'shard-1-3': 'White Grove Shard',
  'shard-2-1': 'Desert Sun Shard',
  'shard-2-2': 'Golden Sandstone Shard',
  'shard-2-3': 'Lut Mirage Shard',
  'shard-3-1': 'Alborz Glacier Shard',
  'shard-3-2': 'Qaf Crystal Shard',
  'shard-3-3': 'Simurgh Plume Shard',
  'shard-4-1': 'Damavand Lava Shard',
  'shard-4-2': 'Kaveh Steel Shard',
  'shard-4-3': 'Fire-Bond Shard',
  'shard-5-1': 'Stone of Cyrus Shard',
  'shard-5-2': 'Crown of Parsa Shard',
  'shard-5-3': 'Pasargadae Garden Shard',
  'shard-6-1': 'Seven-Wall Shard',
  'shard-6-2': 'Ecbatana Star Shard',
  'shard-6-3': 'Kiani Radiance Shard',
};

export const SHARD_BIOME_MOTIFS_EN: Record<
  number,
  { motifName: string; materialLabel: string }
> = {
  0: { motifName: 'Parsa Carved Lotus', materialLabel: 'Persepolis Marble & Gold' },
  1: { motifName: 'Hyrcanian Bronze Plume', materialLabel: 'Ancient Bronze & Forest Amber' },
  2: { motifName: 'Shahdad Bronze Sun Seal', materialLabel: 'Desert Copper & Red Carnelian' },
  3: { motifName: 'Kiani Turquoise Merlon', materialLabel: 'Highland Silver & Turquoise' },
  4: { motifName: 'Kaveh Obsidian Ember Crest', materialLabel: 'Volcanic Stone & Molten Gold' },
  5: { motifName: 'Pasargadae Cuneiform Seal', materialLabel: 'Badakhshan Lapis & Fired Clay' },
  6: { motifName: 'Ecbatana Seven-Wall Disc', materialLabel: 'Pure Median Gold & Chased Silver' },
};

export const SKILL_BRANCH_INFO_EN: Record<
  SkillBranchId,
  { title: string; subtitle: string }
> = {
  sword: {
    title: 'Path of Parsa’s Blade',
    subtitle: 'Swift slashes, radiant waves & life-steal',
  },
  mace: {
    title: 'Path of the Ox-Headed Mace',
    subtitle: 'Armor shatter, ember bursts & Alborz quakes',
  },
  bow: {
    title: 'Path of the Kiani Bow',
    subtitle: 'Twin arrows, chain lightning & eternal quiver',
  },
  defense: {
    title: 'Path of Shield & Divine Farr',
    subtitle: 'Fiery parries, wind dash, fortitude & revival',
  },
};

export const SKILL_TREE_NODES_EN: Record<
  string,
  { name: string; subtitle: string; effectSummary: string; description: string }
> = {
  sw_swift: {
    name: 'Gale Blade',
    subtitle: 'Attack speed & smoother combos',
    effectSummary: '+16% sword swing speed & tighter combo linking',
    description:
      'Immortal Guard discipline that lightens the blade in hand and shortens recovery between strikes.',
  },
  sw_crit: {
    name: 'Parsa Critical Strike',
    subtitle: 'Double damage in the golden moment',
    effectSummary: '16% critical strike chance (double damage + golden flash)',
    description:
      'Finding gaps in shadow armor, your blade lands with blinding flash for doubled impact.',
  },
  sw_farr: {
    name: 'Flame of Divine Farr',
    subtitle: 'Blade reach & energy infusion',
    effectSummary: '+3 Energy & +3 Farr per hit · +8 blade reach',
    description:
      'Sacred temple fire rides your edge, awakening Divine Energy and Farr with every cut.',
  },
  sw_vamp: {
    name: 'Blade’s Blood-Tithe',
    subtitle: 'Sustain health amid hordes',
    effectSummary: 'Sword kills grant +8 Farr · heal +1 HP every 5 kills',
    description:
      'Infused with royal Farr, your shamshir draws strength from felled demons to mend combat wounds.',
  },
  sw_wave: {
    name: 'Crescent Wave Slash',
    subtitle: 'Projectile arc on 3rd & heavy hits',
    effectSummary: '3rd combo & heavy strikes launch a luminous crescent wave',
    description:
      'Your finishing spin cleaves air, sending a golden crescent forward to slice distant foes and columns.',
  },
  sw_master: {
    name: 'Master of Simurgh’s Edge',
    subtitle: 'Pinnacle swordsmanship',
    effectSummary: '+14% crit (30% total) · +2 finisher damage · +10 reach · +6% speed',
    description:
      'Master technique of the Seven Trials sharpening your third combo strike to cut down armored foes swiftly.',
  },
  mc_tempo: {
    name: 'Agile Gorz Swing',
    subtitle: 'Mace speed & balance',
    effectSummary: '+18% mace swing speed & shorter post-hit recovery',
    description:
      'Harness Fereydun’s heavy steel through shoulder pivot so crushing blows fall in rapid rhythm.',
  },
  mc_shatter: {
    name: 'Shattering Shockwave',
    subtitle: 'Radial impact & armor crack',
    effectSummary: 'Creates a golden shockwave damaging nearby enemies on hit',
    description:
      'Each impact rings outward through stone, staggering and bruising surrounding enemies.',
  },
  mc_stun: {
    name: 'Heavy Tremor of Fereydun',
    subtitle: 'Stagger & mace criticals',
    effectSummary: '26% stun chance + 16% mace critical strike chance',
    description:
      'Resonant mace blows knock ordinary foes off balance, opening them to devastating follow-ups.',
  },
  mc_crush: {
    name: 'Ox-Headed Armor Crusher',
    subtitle: 'Bane of knights & bosses',
    effectSummary: '+2 bonus damage vs armored/tough foes & bosses · instant shield break',
    description:
      'Direct mace strikes punch clean through steel shields, tearing apart knight and boss defenses.',
  },
  mc_slam: {
    name: 'Fire-Temple Eruption',
    subtitle: 'Fiery splash & energy surge',
    effectSummary: '2nd & heavy mace hits erupt in fire (+1 AoE damage) & grant +5 Energy',
    description:
      'Kaveh’s forge sparks burst from the mace head on impact, rapidly charging Simurgh Surge.',
  },
  mc_quake: {
    name: 'Alborz Earthquake',
    subtitle: 'Apex power of the Gorz',
    effectSummary: '+2 base mace damage · +10% stun (36% total) · twin quake wave',
    description:
      'Your final smash splits the ground, driving a roaring seismic wave across the battlefield.',
  },
  bw_draw: {
    name: 'Thunder String of Arash',
    subtitle: 'Faster draw & arrow speed',
    effectSummary: '+20% bow draw rate & +4 arrow flight speed',
    description:
      'Seasoned fingers draw swiftly and loose shafts with blistering velocity.',
  },
  bw_crit: {
    name: 'Lethal Arrowhead',
    subtitle: 'Bow critical precision',
    effectSummary: '22% arrow critical chance (double damage)',
    description:
      'Pinpoint aim strikes demonic weak spots with golden sparks for doubled impact.',
  },
  bw_pierce: {
    name: 'Kiani Piercing Shot',
    subtitle: 'Multi-target pierce & energy',
    effectSummary: 'Each arrow pierces +2 enemies & grants +3 Energy on hit',
    description:
      'Arcane string tension drives arrows straight through ranks to skewer targets behind.',
  },
  bw_twin: {
    name: 'Heroic Twin Shot',
    subtitle: 'Simultaneous double volley',
    effectSummary: 'Fires two parallel arrows while consuming only 1 arrow',
    description:
      'Ancient Sassanian archery art doubling horizontal and aerial coverage against birds and mages.',
  },
  bw_lightning: {
    name: 'Lightning Arrow',
    subtitle: 'Chained storm spark',
    effectSummary: 'Arrow hits arc lightning (+1 damage & +3 Farr) to nearest foe',
    description:
      'Points carry Mount Qaf storm charge that leaps between adjacent enemies on impact.',
  },
  bw_quiver: {
    name: 'Immortal Quiver',
    subtitle: 'Apex Kiani archery',
    effectSummary: 'Rapid arrow recharge · +5 arrow capacity · +1 arrow damage',
    description:
      'Blessed with Divine Farr, the quiver continually materializes radiant shafts mid-fight.',
  },
  df_parry: {
    name: 'Achaemenid Sentinel',
    subtitle: 'Parry timing & recovery',
    effectSummary: '+5 ticks parry window · -5 parry cooldown · +8 Farr on parry',
    description:
      'Persepolis shield-bearer training extending deflect timing and steadying defense under pressure.',
  },
  df_dash: {
    name: 'Passage of the Wind',
    subtitle: 'Agile dash & enemy stun',
    effectSummary: '-4 dash cooldown · dashing through enemies stuns them & grants +4 Energy',
    description:
      'Bolt like desert wind straight through enemy ranks, dazzling foes for backstab openings.',
  },
  df_fortitude: {
    name: 'Steadfast Body & Soul',
    subtitle: 'Resilience & Farr regen',
    effectSummary: '+30% passive Divine Farr recovery & resilience surge',
    description:
      'Heroic endurance steadies your stance while your inner wellspring of Farr refills faster.',
  },
  df_counter: {
    name: 'Fiery Counter-Nova',
    subtitle: 'Reflective blast & healing',
    effectSummary: 'Successful parries unleash a blast (2 AoE damage) · every 3 parries heal +1 HP',
    description:
      'Enemy steel meeting your shield sparks an explosive wave that blasts foes back and mends wounds.',
  },
  df_simurgh: {
    name: 'Simurgh’s Radiance',
    subtitle: 'Starting energy & stronger surge',
    effectSummary: '+30% Simurgh Surge power · start every stage with 35 Energy',
    description:
      'Simurgh’s feather shines upon your breastplate, fueling longer and fiercer golden blasts.',
  },
  df_immortal: {
    name: 'Immortal Invulnerability',
    subtitle: 'Final defiance of death',
    effectSummary: 'Survive a fatal blow once per stage with a golden burst',
    description:
      'Spirit of the Immortals intervenes in mortal peril: upon a lethal hit, survive with 1 HP and a golden burst.',
  },
};

export const STAGE_UPGRADE_DEFS_EN: Record<
  StageUpgradeKey,
  { title: string; subtitle: string; effectPerRank: string }
> = {
  health: {
    title: 'Heroic Resilience',
    subtitle: 'Boost combat recovery and fortitude across trials',
    effectPerRank: '+20% Energy recovery & +1 Heal on upgrade',
  },
  damage: {
    title: 'Farr-Forged Edge',
    subtitle: 'Empower sword, mace, and shield-breaking heavy strikes',
    effectPerRank: '+1 Base Damage per rank',
  },
  dash: {
    title: 'Swift Wind Stride',
    subtitle: 'Shorten Dash cooldown to slip rapidly past traps',
    effectPerRank: '12% faster Dash cooldown per rank',
  },
  simurgh: {
    title: 'Simurgh’s Farr',
    subtitle: 'Boost Simurgh’s golden blast and charge rate',
    effectPerRank: '+25% Simurgh wave power & charge',
  },
};

export const ACHIEVEMENT_CATEGORIES_EN: Record<AchievementCategory, string> = {
  combat: 'Combat & Valor',
  exploration: 'Exploration & Lore',
  mastery: 'Mastery & Forge',
  story: 'Myth & Destiny',
};

export const ACHIEVEMENT_RARITIES_EN: Record<AchievementRarity, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
  mythic: 'Kiani Farr',
};

export const ACHIEVEMENTS_EN: Record<string, { title: string; description: string }> = {
  'untouched-warrior': {
    title: 'Untouched Warrior',
    description: 'Defeat 6 enemies in a row without taking a single hit.',
  },
  'flawless-stage': {
    title: 'Pure of the Seven Trials',
    description: 'Complete an entire stage without taking any damage or falling.',
  },
  'flawless-boss': {
    title: 'Unscathed Lion',
    description: 'Defeat any lord of darkness (Boss) without taking damage.',
  },
  'combo-master': {
    title: 'Storm of Steel',
    description: 'Reach a combat hit combo of 7 or higher.',
  },
  'parry-master': {
    title: 'Shield of Divine Farr',
    description: 'Deflect 5 enemy attacks with timed parries.',
  },
  'shadow-slayer': {
    title: 'Shadow Legion Hunter',
    description: 'Defeat 25 enemies of the shadow forces across Persia.',
  },
  'first-shard': {
    title: 'Seeker of Ancient Shards',
    description: 'Discover your first ancient shard hidden in Persia’s ruins.',
  },
  'shard-collector-5': {
    title: 'Treasurer of Parsa',
    description: 'Collect 5 hidden ancient shards across different regions.',
  },
  'shard-collector-all': {
    title: 'Keeper of Kiani Heritage',
    description: 'Discover and collect all 21 ancient shards across Iran.',
  },
  'first-wall-break': {
    title: 'Architect of Ancient Bridges',
    description: 'Fell your first bridge-forming ancient column to span a chasm.',
  },
  'wall-breaker-3': {
    title: 'Breaker of Canyon Pillars',
    description: 'Topple 3 ancient bridge columns across mountain gorges.',
  },
  'lore-scholar': {
    title: 'Scribe of Cuneiform Steles',
    description: 'Discover and read at least 4 ancient steles across Persia.',
  },
  'weapon-tier-1': {
    title: 'Apprentice of Qaren’s Forge',
    description: 'Perform your first sword upgrade at the Kiani Forge.',
  },
  'weapon-max': {
    title: 'Immortal Blade',
    description: 'Upgrade your sword to its supreme mythic tier (Immortal Kiani Blade).',
  },
  'boss-defeat-0': {
    title: 'Conqueror of Hundred Columns',
    description: 'Defeat the White Div within the ruins of Persepolis.',
  },
  'boss-defeat-4': {
    title: 'Hunter of the Lut Mirage',
    description: 'Defeat the Scorpion King at the end of the Lut Desert.',
  },
  'boss-defeat-5': {
    title: 'Icebreaker of Alborz',
    description: 'Shatter Bahman-Div atop the frozen peaks of Alborz.',
  },
  'boss-defeat-6': {
    title: 'Warden of Cyrus’s Tomb',
    description: 'Defeat the Dark Commander and liberate Pasargadae.',
  },
  'first-puzzle': {
    title: 'Sanctum Solver',
    description: 'Solve your first 3D third-person trial puzzle.',
  },
  'seven-puzzles-master': {
    title: 'Sage of the Seven Trials',
    description: 'Solve all 7 3D puzzles across Persia from novice to advanced.',
  },
  'campaign-finished': {
    title: 'Last Guardian of Light',
    description: 'Vanquish Ahriman and shape the final destiny of Persia.',
  },
};

export const ANCIENT_RELICS_EN: Record<
  string,
  { title: string; era: string; lore: string; rewardText: string }
> = {
  'relic-persepolis-akinakes': {
    title: 'Parsa Stone Relief & Golden Akinakes Dagger',
    era: '5th Century BCE · Persepolis Masonry',
    lore: 'Carved limestone relief bearing the 12-petal lotus and winged bull capital of Parsa, enshrining the ceremonial golden akinakes dagger of Immortal Guard commanders.',
    rewardText: '+45 XP · +1 Ancient Shard · Full Health Restore',
  },
  'relic-hyrcania-simorgh-medal': {
    title: 'Bronze Plaque & Golden Simurgh Armlet',
    era: 'Mythic Age · Hyrcanian Forests',
    lore: 'Gilded bronze breast-plaque engraved with Simurgh’s twin outstretched wings and northern forest emerald, worn by ancient champions into battle.',
    rewardText: '+55 XP · +1 Ancient Shard · Full Health Restore',
  },
  'relic-lut-sun-disc': {
    title: 'Bronze Standard of Shahdad & Lut Sun',
    era: '3rd Millennium BCE · Shahdad & Lut Desert',
    lore: 'Renowned ceremonial bronze standard of Shahdad engraved with palm groves and radiant sun, crowned with a perched eagle and carnelian sun-stone.',
    rewardText: '+65 XP · +1 Ancient Shard · Full Health Restore',
  },
  'relic-alborz-kiani-crown': {
    title: 'Stepped Kiani Crown & Alborz Crystal',
    era: 'Kiani Dynasty · Snowy Peaks of Alborz',
    lore: 'Royal crenelated crown inlaid with sapphire, Nishapur turquoise, and highland quartz—emblem of guardians watching Alborz’s mountain fire temples.',
    rewardText: '+75 XP · +2 Ancient Shards · Full Health Restore',
  },
  'relic-damavand-rhyton': {
    title: 'Golden Winged Ram Rhyton of Damavand',
    era: 'Median & Achaemenid Era · Mount Damavand',
    lore: 'Curved pure gold ceremonial rhyton sculpted as a horned mountain ram resting upon black volcanic basalt, preserved inside Damavand vaults.',
    rewardText: '+85 XP · +2 Ancient Shards · Full Health Restore',
  },
  'relic-pasargad-immortal-seal': {
    title: 'Cylinder of Justice & Pasargadae Seal',
    era: 'Reign of Cyrus the Great · Pasargadae',
    lore: 'Cuneiform-inscribed clay cylinder mounted on winged limestone with gold bands and lapis caps, preserving the covenant of justice and human liberty.',
    rewardText: '+95 XP · +2 Ancient Shards · Full Health Restore',
  },
  'relic-ecbatana-jamshid-blade': {
    title: 'Chalice & Chased Disc of Ecbatana’s Seven Walls',
    era: 'Treasury of Ecbatana · Median Capital',
    lore: 'Royal Median metalwork featuring seven concentric rings symbolizing the seven colored walls of Ecbatana, golden ibex motifs, and luminous gems.',
    rewardText: '+120 XP · +2 Ancient Shards · Full Health Restore',
  },
};

export const SEVEN_TRIAL_PUZZLES_EN: Record<
  number,
  {
    title: string;
    subtitle: string;
    difficultyLabel: string;
    objectiveHint: string;
    controlHint: string;
    completionLine: string;
  }
> = {
  0: {
    title: 'Twin Fire Braziers of Parsa',
    subtitle: 'Trial I Puzzle · Persepolis',
    difficultyLabel: 'Difficulty 1 of 7 · Simple',
    objectiveHint: 'Approach both bronze braziers and press [E] or strike them to ignite both flames and open the Faravahar gate.',
    controlHint: 'Move: WASD / Arrows · Rotate camera: Drag mouse · Interact: E or Space',
    completionLine: 'Well done, Haman! Both Parsa braziers blazed together and the gate swung open.',
  },
  1: {
    title: 'Three Totems of the Ancient Grove',
    subtitle: 'Trial II Puzzle · Hyrcanian Forests',
    difficultyLabel: 'Difficulty 2 of 7 · Easy–Medium',
    objectiveHint: 'Activate the three carved stones in true order: 1) Golden Sun → 2) Forest Leaf → 3) Silver Moon.',
    controlHint: 'Numbers glow on each pedestal; walk close in sequence and press [E].',
    completionLine: 'The green spell of Hyrcania yielded, and the ancient stones parted the path.',
  },
  2: {
    title: 'Sun Mirrors of Lut',
    subtitle: 'Trial III Puzzle · Lut Desert',
    difficultyLabel: 'Difficulty 3 of 7 · Medium',
    objectiveHint: 'Rotate the three bronze mirrors with [E] so the sunbeam reflects from Mirror 1 → 2 → 3 into the gate orb.',
    controlHint: 'Each press of [E] turns a mirror 90°, updating the live golden beam path.',
    completionLine: 'The searing sunbeam pierced the desert and melted the crystal seal.',
  },
  3: {
    title: 'Linked Crystals of Alborz',
    subtitle: 'Trial IV Puzzle · Alborz Mountains',
    difficultyLabel: 'Difficulty 4 of 7 · Medium–Hard',
    objectiveHint: 'Toggling any ice pillar flips itself and its two neighbors. Illuminate all 4 crystals simultaneously!',
    controlHint: 'Circle the frozen courtyard and press [E] to find the combination (Reset is always available).',
    completionLine: 'Simurgh’s turquoise resonance echoed across the peaks, shattering the frozen gate.',
  },
  4: {
    title: 'Fiery Dragon Gears of Damavand',
    subtitle: 'Trial V Puzzle · Damavand & Mount Qaf',
    difficultyLabel: 'Difficulty 5 of 7 · Hard',
    objectiveHint: 'All 3 dragon pillars must face North (the golden gate). Turning Pillar 1 also turns 2; turning 2 also turns 3!',
    controlHint: 'Chain rule: 1 → (1 & 2) · 2 → (2 & 3) · 3 → (3 only). Each [E] rotates 90°.',
    completionLine: 'The volcanic locks of Mount Qaf snapped open, clearing the way to Zahhak’s peak.',
  },
  5: {
    title: 'Cipher of Four Elements of Cyrus',
    subtitle: 'Trial VI Puzzle · Pasargadae',
    difficultyLabel: 'Difficulty 6 of 7 · Hard–Advanced',
    objectiveHint: 'Turn each altar pillar with [E] to its true cardinal element: North = Fire · East = Wind · South = Water · West = Earth.',
    controlHint: 'Orb hue & emblem atop each column indicate its active element; align all 4.',
    completionLine: 'The covenant of four elements stood firm at Pasargadae, and the light chose you.',
  },
  6: {
    title: 'Seven-Wall Lock of Ecbatana',
    subtitle: 'Trial VII Puzzle · Ecbatana (Advanced)',
    difficultyLabel: 'Difficulty 7 of 7 · Master',
    objectiveHint: 'Seven crystals of Ecbatana’s ramparts form a linked ring—each toggle flips the crystal and both neighbors. Light all 7!',
    controlHint: 'Use the Reset button anytime along the bottom bar to test combinations cleanly.',
    completionLine: 'All seven ramparts of Ecbatana blazed as one, shattering the final seal before Ahriman!',
  },
};

export const KHAN_ENCYCLOPEDIA_EN: Record<
  number,
  {
    khanTitle: string;
    eraLabel: string;
    landmarkName: string;
    historicalFacts: string;
    mythicLegend: string;
    guardiansLore: string;
    architecturalSecret: string;
  }
> = {
  0: {
    khanTitle: 'Trial I: Persepolis (Parsa)',
    eraLabel: '6th–5th Century BCE · Achaemenid Empire',
    landmarkName: 'Hall of a Hundred Columns & Gate of All Nations',
    historicalFacts:
      'Known to ancient Persians as "Parsa," Persepolis was built by Darius the Great atop a stone terrace at Mount Rahmat. Fluted columns with bull-and-lion capitals and Immortal Guard reliefs celebrated unity across the realm.',
    mythicLegend:
      'Ancient lore tells that Parsa’s golden brazier was lit from Divine Farr itself; whenever Ahriman’s shadow fell across the throne, cuneiform stones glowed secretly to guide the last guardian.',
    guardiansLore:
      'The Ten Thousand Immortals wore golden akinakes daggers at their belts and watched over sacred fire altars on the darkest nights.',
    architecturalSecret:
      'Parsa’s terrace concealed subterranean stone drains and star-locked stone gates that opened only to radiant Kiani arrows or twin brazier rites.',
  },
  1: {
    khanTitle: 'Trial II: Hyrcanian Forests',
    eraLabel: 'Ancient Northern Heritage · Heroic Age',
    landmarkName: 'Ironwood Grove & Forest Shrine',
    historicalFacts:
      'The Hyrcanian Forests along the southern Caspian shore are living relics of the Ice Age—ancient oak, beech, and ironwood trees rising through perpetual mist on northern Alborz slopes.',
    mythicLegend:
      'In the Shahnameh, the dim forests of Mazandaran and Hyrcania sheltered demons and tested champions. Shadow wolves crept from mossy roots while Akvan Div barred caravan trails with his iron ball.',
    guardiansLore:
      'Hidden mid-forest lay Fereydun’s Ox-Headed Mace to shatter demonic shields, while Simurgh dropped golden feathers from high boughs to true warriors.',
    architecturalSecret:
      'Moss-covered monoliths are carved in sequence—sunrise, forest leaf, and silver moon—and waking them out of order rouses grove sentinels.',
  },
  2: {
    khanTitle: 'Trial III: Lut Desert & Shahdad Civilization',
    eraLabel: '3rd Millennium BCE · Standard of Shahdad',
    landmarkName: 'Millennia-Old Kaluts & Mirage Caravanserai',
    historicalFacts:
      'On the edge of the Lut plain, ancient Shahdad thrived as one of antiquity’s earliest centers of metallurgy and trade. The bronze Standard of Shahdad depicts palms, lions, and solar goddesses.',
    mythicLegend:
      'Old caravan drivers told that in Lut’s red gales, the Mirage Demon leads the thirsty astray while the Golden Scorpion King guards buried solar relics beneath the kaluts.',
    guardiansLore:
      'The sixteen-rayed bronze solar disc set with carnelian served as ceremonial compass for desert travelers seeking springs of life.',
    architecturalSecret:
      'Bronze observatory mirrors channel noon sunlight across three geometric angles onto the gate prism to melt the stone seal.',
  },
  3: {
    khanTitle: 'Trial IV: Alborz Mountains',
    eraLabel: 'Kiani Dynasty · Simurgh’s Aerie',
    landmarkName: 'Frozen Crests & Blizzard Pass',
    historicalFacts:
      'The Alborz mountain range rises like an unbroken rampart dividing the Iranian plateau from northern lands, crowned with highland fire temples and cloud-wrapped watchtowers.',
    mythicLegend:
      'In Persian myth, immortal wise Simurgh nested atop Alborz and raised Zal beneath golden wings. When darkness struck, frost-giant Bahman-Div sealed the ridges in blizzard with his ice axe.',
    guardiansLore:
      'The stepped Kiani crown adorned with sapphire and Nishapur turquoise sealed the pact between just rulers and mountain fire keepers.',
    architecturalSecret:
      'Four ice crystals upon the summit are tuned in harmony—activating one flips both adjacent pillars until glacial resonance completes.',
  },
  4: {
    khanTitle: 'Trial V: Damavand & Mount Qaf',
    eraLabel: 'Myth of Kaveh & Fereydun · Sacred Volcano',
    landmarkName: 'Floating Crags of Qaf & Zahhak’s Chains',
    historicalFacts:
      'Volcanic Mount Damavand, rising with sulfur vents and black basalt cliffs, is Iran’s highest peak and an enduring poetic symbol of quiet defiance against tyranny.',
    mythicLegend:
      'When Kaveh the Smith raised the standard of justice and Fereydun vanquished Zahhak, the thousand-year despot was chained inside a deep Damavand cavern. Thunder atop Qaf echoes the roar of his bound serpents.',
    guardiansLore:
      'Golden mountain-ram rhytons rested inside volcanic vaults honoring the triumph of light and the blacksmith who turned a leather apron into the Kaviani Banner.',
    architecturalSecret:
      'Three obsidian dragon pillars link beneath magma channels on the floor—turning one rotates its downstream neighbor toward true North.',
  },
  5: {
    khanTitle: 'Trial VI: Alamut Castle & Pasargadae',
    eraLabel: 'Era of Cyrus the Great & Stone Ramparts',
    landmarkName: 'Tomb of Pasargadae & Eagle Fortress',
    historicalFacts:
      'Pasargadae in the Morghab plain was the first Achaemenid capital and resting place of Cyrus the Great, uniting the Charter of Justice and the classical fourfold Persian garden.',
    mythicLegend:
      'On moonlit nights across Alamut and Pasargadae, the Dark Commander’s shadow falls over stone flagstones—yet the charter carved in stone endures through the four elements: fire, wind, water, and earth.',
    guardiansLore:
      'Twelve-petal lotus bronze medallions were awarded solely to captains who conquered anger and darkness with wisdom and justice.',
    architecturalSecret:
      'The four shrines—North, East, South, and West—resonate with earth and sky once each holds its true element (Fire, Wind, Water, Earth).',
  },
  6: {
    khanTitle: 'Trial VII: Ecbatana & Final Dawn',
    eraLabel: 'Median Capital · City of Seven Walls',
    landmarkName: 'Seven Colored Ramparts of Ecbatana',
    historicalFacts:
      'According to Herodotus, Ecbatana (ancient Hamadan) rose on a fortified hill behind seven concentric walls painted white, black, crimson, blue, orange, silver, and gold under King Deioces.',
    mythicLegend:
      'The decisive clash between Divine Farr and Ahriman unfolds above Ecbatana’s seven walls. The watered-steel blade gathers radiance from all seven heavens to cleave long night into eternal dawn.',
    guardiansLore:
      'Mehrnaz and your Seven Trials allies gather inside the heptagonal Sanctum of Fate to break Ahriman’s last seal in unison.',
    architecturalSecret:
      'Seven crystals form the outer lock ring linked by threads of Farr; switching any crystal toggles its two neighbors until all seven glow as one.',
  },
};

export const BIOME_UI_THEMES_EN: Record<number, { name: string; moodLabel: string }> = {
  0: { name: 'Persepolis', moodLabel: 'Ancient embers & marble columns' },
  1: { name: 'Alborz Mountains', moodLabel: 'Snowy starfall & ice crystals' },
  2: { name: 'Hyrcanian Forests', moodLabel: 'Emerald mist & firefly glow' },
  3: { name: 'Lut Desert', moodLabel: 'Golden sandstorm & solar mirage' },
  4: { name: 'Damavand & Mount Qaf', moodLabel: 'Molten embers & lightning storm' },
  5: { name: 'Alamut & Pasargadae', moodLabel: 'Silver moonlight & ancient torches' },
  6: { name: 'Seven Walls of Ecbatana', moodLabel: 'Violet eclipse & Simurgh dawn' },
};

export const PERSIAN_3D_BACKDROPS_EN: Record<number, string> = {
  0: 'Persepolis',
  1: 'Hyrcanian Forests',
  2: 'Lut Desert & Fire Temple',
  3: 'Alborz Mountains',
  4: 'Mount Damavand',
  5: 'Pasargadae',
  6: 'Seven-Colored Walls of Ecbatana',
};

export const LEVELS_META_EN: Record<
  number,
  {
    name: string;
    sub: string;
    combatGateTitles: Record<string, string>;
    opensWayDefault: string;
    secretHint: string;
  }
> = {
  0: {
    name: 'Stage 1: Persepolis',
    sub: 'At hall’s end, the White Div lies in wait',
    combatGateTitles: {
      'cg-0-0': 'First Gate of Parsa',
      'cg-0-1': 'Courtyard Gate of Parsa',
      'cg-0-2': 'Crypt Gate of the Guards',
      'cg-0-3': 'Final Bridge Gate',
    },
    opensWayDefault: 'The Persepolis pillar fell and bridged the chasm!',
    secretHint: 'A hidden east shaft above the Ziggurat leads into a spinning-blade treasury vault',
  },
  1: {
    name: 'Stage 2: Hyrcanian Forests',
    sub: 'Mist, shadow wolves, and battle with Akvan Div',
    combatGateTitles: {
      default0: 'First Fortress Gate',
      default2: 'Mid-Rampart Gate',
      default3: 'Watchtower Gate',
      default5: 'Final Crossing Gate',
    },
    opensWayDefault: 'The high tower column fell, opening the sky bridge!',
    secretHint: 'A crystal-sealed tower waits atop the obscure eastern climbing pole',
  },
  2: {
    name: 'Stage 3: Lut Desert',
    sub: 'Scorching heat and battle with the Scorpion King',
    combatGateTitles: {},
    opensWayDefault: 'The sandstone column fell, bridging the canyon!',
    secretHint: 'A hidden subterranean maze waits beneath your feet—drop through the crumbling trapdoor',
  },
  3: {
    name: 'Stage 4: Alborz Mountains',
    sub: 'Atop the crest, Bahman-Div of Alborz bars the way',
    combatGateTitles: {
      'cg-3-1': 'Snowy Pass Gate',
      'cg-3-mid': 'Alborz Ridge Gate',
      'cg-3-2': 'Glacial Lookout Gate',
      'cg-3-3': 'Bahman-Div Summit Gate',
    },
    opensWayDefault: 'The ice pillar shattered downward, opening the Alborz bridge!',
    secretHint: 'Climb the hidden eastern ice pole and shatter the crystal seal with your bow',
  },
  4: {
    name: 'Stage 5: Damavand & Mount Qaf',
    sub: 'Zahhak the Serpent-Shouldered awaits atop the peak',
    combatGateTitles: {},
    opensWayDefault: 'The basalt column fell, bridging the molten gorge!',
    secretHint: 'Ascend the obscure outer climbing pole and shatter the crystal lock with your bow',
  },
  5: {
    name: 'Stage 6: Alamut Castle & Pasargadae',
    sub: 'Obsidian towers of Alamut and the Dark Commander',
    combatGateTitles: {},
    opensWayDefault: 'The castle pillar toppled, bridging the moat!',
    secretHint: 'A subterranean trap maze lies below—drop through the crumbling hatch and shimmy across the pit',
  },
  6: {
    name: 'Stage 7: Simurgh Aerie & Ecbatana',
    sub: 'Summit of Qaf, lightning storm, and final clash with Ahriman',
    combatGateTitles: {},
    opensWayDefault: 'The high citadel column fell, opening the sky bridge!',
    secretHint: 'Seek the eastern climbing pole and break the sky vault crystal lock with your bow',
  },
};

export const KHAN_TILE_BLUEPRINTS_EN: Record<
  number,
  { title: string; progressionBeats: readonly [string, string, string, string, string, string] }
> = {
  0: {
    title: 'Trial I: Persepolis',
    progressionBeats: [
      'Gate of All Nations & sunlit colonnades',
      'Hall of a Hundred Columns & carved porticoes',
      'Corridor of steles & sentinel torches',
      'Bas-relief terrace & rock-cut tombs',
      'Bull-capital bridge & pomegranate gardens',
      'Final circular altar & royal pavilion',
    ],
  },
  1: {
    title: 'Trial II: Hyrcanian Forests',
    progressionBeats: [
      'Morning mist & ancient beech woods',
      'Dense ferns & sunbeams filtering through canopy',
      'Moss-grown ruins amid the thicket',
      'Turquoise waterfall & forest shrine',
      'Mossy stone bridge above river gorge',
      'Sacred firefly pond & standing stones',
    ],
  },
  2: {
    title: 'Trial III: Lut Desert',
    progressionBeats: [
      'Golden dunes & shimmering horizon mirage',
      'Wind-carved kalut formations',
      'Sand-buried ancient caravanserai',
      'Stone arch & Desert Citadel of the Sun',
      'Plain of towering kaluts & sunken obelisks',
      'Hidden oasis gorge & sandy final gate',
    ],
  },
  3: {
    title: 'Trial IV: Alborz Mountains',
    progressionBeats: [
      'Misty foothills & snow-capped summits',
      'Glacial pass & alpine stone pillars',
      'Sheer cliffs & Simurgh’s precipice',
      'Simurgh’s Aerie beneath the aurora',
      'Frozen mountain keep & glacier bridge',
      'Ice-crystal plateau & Simurgh carvings',
    ],
  },
  4: {
    title: 'Trial V: Damavand & Mount Qaf',
    progressionBeats: [
      'Rocky plain beneath the volcanic crest',
      'Lava veins & jagged basalt cliffs',
      'Smoldering wall & ancient rock reliefs',
      'Black keep of Qaf above magma lake',
      'Scorched obelisks & molten chasm',
      'Basalt crater arches & final battleground',
    ],
  },
  5: {
    title: 'Trial VI: Pasargadae',
    progressionBeats: [
      'Royal garden & fourfold Chaharbagh channels',
      'Audience palace & pale limestone columns',
      'Pasargadae plain & ancient monuments',
      'Winged gate & fire-temple portico',
      'Lotus pools & turquoise waterworks',
      'Six-stepped Tomb of Cyrus in golden light',
    ],
  },
  6: {
    title: 'Trial VII: Ecbatana',
    progressionBeats: [
      'Outer bastions & seven-colored ramparts',
      'Inner golden & lapis lazuli enclosure',
      'Royal throne hall in violet twilight',
      'Seventh citadel & Ahriman’s star-gate',
      'Arched mountain bridge & bronze towers',
      'Circular arena of the Seven Walls at midnight',
    ],
  },
};

export const TRIAL_EVENTS_EN: Record<string, { title: string; hint: string }> = {
  persepolis_collapse: {
    title: 'Persepolis Tremor',
    hint: 'Watch for red circles on the ground — columns and masonry are falling!',
  },
  hyrcanian_mist_vines: {
    title: 'Curse of Forest Roots',
    hint: 'Dodge erupting thorns from the earth; green mist obscures distant vision.',
  },
  lut_sandstorm: {
    title: 'Red Sandstorm of Lut',
    hint: 'Gales push you sideways — dash against the wind and guard your balance!',
  },
  alborz_blizzard: {
    title: 'Avalanche & Ice Storm of Alborz',
    hint: 'Heavy wind chills the air and ice spikes drop from above — watch floor markers!',
  },
  damavand_eruption: {
    title: 'Damavand Crater Eruption',
    hint: 'Volcanic magma & embers erupt beneath your feet — keep moving!',
  },
  pasargadae_farr: {
    title: 'Gale & Beams of Pasargadae',
    hint: 'Ancient light pillars blaze down from the sky — step clear of golden beams!',
  },
  ecbatana_eclipse: {
    title: 'Eclipse Storm of Ahriman',
    hint: 'Tempest winds & shadow blasts rain from the Seven Walls — fight through the storm!',
  },
};
