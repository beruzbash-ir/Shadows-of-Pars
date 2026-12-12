import * as THREE from 'three';
import type { AncientRelicDef } from './types';

export interface ShardBiomeMotif {
  levelIndex: number;
  motifName: string;
  materialLabel: string;
  primaryColor: string;
  secondaryColor: string;
  gemColor: string;
  glowColor: string;
}

export const SHARD_BIOME_MOTIFS: Record<number, ShardBiomeMotif> = {
  0: {
    levelIndex: 0,
    motifName: 'سنگ‌تراش نیلوفر پارسه',
    materialLabel: 'سنگ مرمرین و زر هخامنشی',
    primaryColor: '#d9ccb2',
    secondaryColor: '#c9933b',
    gemColor: '#48d6f0',
    glowColor: 'rgba(220, 198, 140, 0.36)',
  },
  1: {
    levelIndex: 1,
    motifName: 'پَر مفرغی سیمرغ هیرکان',
    materialLabel: 'مفرغ کهن و کهربای جنگل',
    primaryColor: '#c99a44',
    secondaryColor: '#6d4c26',
    gemColor: '#48eba2',
    glowColor: 'rgba(84, 224, 152, 0.34)',
  },
  2: {
    levelIndex: 2,
    motifName: 'مُهر خورشید مفرغی شهداد',
    materialLabel: 'مس کویر و عقیق سرخ',
    primaryColor: '#df8c3c',
    secondaryColor: '#7a3f18',
    gemColor: '#ff5d42',
    glowColor: 'rgba(255, 134, 62, 0.36)',
  },
  3: {
    levelIndex: 3,
    motifName: 'کنگرهٔ فیروزه‌ای کیانی',
    materialLabel: 'نقرهٔ کوهستان و فیروزه',
    primaryColor: '#cfdcf0',
    secondaryColor: '#d8aa4c',
    gemColor: '#5ae0ff',
    glowColor: 'rgba(110, 225, 255, 0.38)',
  },
  4: {
    levelIndex: 4,
    motifName: 'نشان ابسیدین و اخگر کاوه',
    materialLabel: 'سنگ آتشفشانی و زر گداخته',
    primaryColor: '#3f3548',
    secondaryColor: '#f09436',
    gemColor: '#ff643c',
    glowColor: 'rgba(255, 110, 52, 0.38)',
  },
  5: {
    levelIndex: 5,
    motifName: 'استوانهٔ خط میخی پاسارگاد',
    materialLabel: 'لاجورد بدخشان و سفال پخته',
    primaryColor: '#254a8a',
    secondaryColor: '#e2b96d',
    gemColor: '#8cb8ff',
    glowColor: 'rgba(118, 168, 255, 0.35)',
  },
  6: {
    levelIndex: 6,
    motifName: 'قرص فلزی هفت‌حصار هگمتانه',
    materialLabel: 'زر ناب ماد و نقرهٔ قلم‌زنی',
    primaryColor: '#ffe074',
    secondaryColor: '#9fb4d8',
    gemColor: '#7fe8ff',
    glowColor: 'rgba(255, 224, 116, 0.42)',
  },
};

export function getShardBiomeMotif(levelIndex: number): ShardBiomeMotif {
  return SHARD_BIOME_MOTIFS[levelIndex] ?? SHARD_BIOME_MOTIFS[0];
}

export const ANCIENT_RELICS: AncientRelicDef[] = [
  {
    id: 'relic-persepolis-akinakes',
    levelIndex: 0,
    title: 'سنگ‌نگارهٔ پارسه و خنجر زرین آکیناکه',
    era: 'سدهٔ پنجم پیش از میلاد · سنگ‌تراشی تخت جمشید',
    kind: 'akinakes',
    lore: 'لوح سنگی حکاکی‌شده با گل نیلوفر دوازده‌پر و سرستون گاوبالدار پارسه که خنجر آئینی آکیناکهٔ فرماندهان گارد جاویدان در دل سنگ آن جای گرفته است.',
    rewardText: '+۴۵ تجربه · +۱ قطعه باستانی · بازیابی کامل جان',
    xpReward: 45,
    shardReward: 1,
    primaryColor: '#e6d3ad',
    gemColor: '#4be8ff',
  },
  {
    id: 'relic-hyrcania-simorgh-medal',
    levelIndex: 1,
    title: 'لوح مفرغی و بازوبند زرین سیمرغ',
    era: 'عصر اساطیر · جنگل‌های هیرکانی',
    kind: 'simorgh_plaque',
    lore: 'پلاک سینهٔ مفرغی و زرکوب حکاکی‌شده با دو بال گشودهٔ سیمرغ و نگین زمرد بیشه‌های شمال که پهلوانان بر زره می‌آویختند.',
    rewardText: '+۵۵ تجربه · +۱ قطعه باستانی · بازیابی کامل جان',
    xpReward: 55,
    shardReward: 1,
    primaryColor: '#ffd15c',
    gemColor: '#48eba2',
  },
  {
    id: 'relic-lut-sun-disc',
    levelIndex: 2,
    title: 'درفش مفرغی شهداد و خورشید لوت',
    era: 'هزارهٔ سوم پیش از میلاد · تمدن شهداد و کویر لوت',
    kind: 'shahdad_standard',
    lore: 'درفش آئینی پرآوازهٔ شهداد با صفحهٔ مفرغی حکاکی‌شدهٔ نخلستان و خورشید، عقابِ نشسته بر نیزه و طوقهٔ عقیق سرخ کویر.',
    rewardText: '+۶۵ تجربه · +۱ قطعه باستانی · بازیابی کامل جان',
    xpReward: 65,
    shardReward: 1,
    primaryColor: '#d98c36',
    gemColor: '#ff6b47',
  },
  {
    id: 'relic-alborz-kiani-crown',
    levelIndex: 3,
    title: 'تاج کنگره‌دار فرّ کیانی و بلور البرز',
    era: 'سلسلهٔ کیانیان · قلل برف‌گیر البرز',
    kind: 'kiani_crown',
    lore: 'تاج شاهانهٔ کنگره‌دار مرصع به یاقوت کبود، فیروزهٔ نیشابور و بلور کوهستان که یادگار پاسداران آتشکده‌های بلند البرز است.',
    rewardText: '+۷۵ تجربه · +۲ قطعه باستانی · بازیابی کامل جان',
    xpReward: 75,
    shardReward: 2,
    primaryColor: '#ffcf54',
    gemColor: '#67d8ff',
  },
  {
    id: 'relic-damavand-rhyton',
    levelIndex: 4,
    title: 'تکوک زرین قوچِ بالدار دماوند',
    era: 'روزگار ماد و هخامنشی · قلهٔ دماوند',
    kind: 'damavand_rhyton',
    lore: 'جام تکوک خمیدهٔ طلای ناب با سردیس قوچ کوهی، شاخ‌های پیچ‌درپیچ و پایهٔ سنگ آتشفشانی سیاه که در سرداب‌های دماوند محفوظ مانده بود.',
    rewardText: '+۸۵ تجربه · +۲ قطعه باستانی · بازیابی کامل جان',
    xpReward: 85,
    shardReward: 2,
    primaryColor: '#f5b841',
    gemColor: '#ff7a59',
  },
  {
    id: 'relic-pasargad-immortal-seal',
    levelIndex: 5,
    title: 'منشور استوانه‌ایِ داد و مُهر پاسارگاد',
    era: 'دوران کورش بزرگ · پاسارگاد',
    kind: 'cyrus_cylinder',
    lore: 'استوانهٔ منقوشِ خط میخی بر پایهٔ سنگی بالدار با طوقه‌های طلا و کلاهک لاجوردی که پیمان دادگری و آزادی مردمان را بر سینهٔ خاک نگه داشته است.',
    rewardText: '+۹۵ تجربه · +۲ قطعه باستانی · بازیابی کامل جان',
    xpReward: 95,
    shardReward: 2,
    primaryColor: '#e2b96d',
    gemColor: '#6e9eff',
  },
  {
    id: 'relic-ecbatana-jamshid-blade',
    levelIndex: 6,
    title: 'جام و قرص قلم‌زنیِ هفت‌حصار هگمتانه',
    era: 'گنجینهٔ هگمتانه · پایتخت هفت‌دیوار ماد',
    kind: 'ecbatana_goblet',
    lore: 'اثر فلزکاری شاهانهٔ هگمتانه با هفت حلقهٔ هم‌مرکز به نشان هفت دیوار رنگین شهر ماد، نقوش بز کوهی زرکوب و گوهر شب‌چراغ.',
    rewardText: '+۱۲۰ تجربه · +۲ قطعه باستانی · بازیابی کامل جان',
    xpReward: 120,
    shardReward: 2,
    primaryColor: '#ffe074',
    gemColor: '#7fe8ff',
  },
];

export function getAncientRelicById(id: string): AncientRelicDef | undefined {
  return ANCIENT_RELICS.find((r) => r.id === id);
}

export function getAncientRelicForLevel(levelIndex: number): AncientRelicDef {
  return ANCIENT_RELICS.find((r) => r.levelIndex === levelIndex) ?? ANCIENT_RELICS[0];
}

function createEngravedBumpTexture(kind: 'cuneiform' | 'rosette' | 'hammered'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  if (kind === 'cuneiform') {
    ctx.strokeStyle = '#383838';
    ctx.fillStyle = '#2d2d2d';
    for (let y = 16; y < 248; y += 22) {
      ctx.beginPath();
      ctx.moveTo(8, y - 5);
      ctx.lineTo(248, y - 5);
      ctx.stroke();
      for (let x = 14; x < 242; x += 18) {
        const w = 6 + ((x * 7 + y * 3) % 7);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y + 3);
        ctx.lineTo(x, y + 6);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (kind === 'rosette') {
    ctx.translate(128, 128);
    ctx.strokeStyle = '#c8c8c8';
    ctx.lineWidth = 4;
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((i / 12) * Math.PI * 2);
      ctx.beginPath();
      ctx.ellipse(54, 0, 28, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    for (let i = 0; i < 180; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(210,210,210,0.22)' : 'rgba(55,55,55,0.22)';
      ctx.beginPath();
      ctx.arc(x, y, 5 + (i % 6), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function build3DAncientRelicGroup(relic: AncientRelicDef): THREE.Group {
  const root = new THREE.Group();

  const hammeredBump = createEngravedBumpTexture('hammered');
  const rosetteBump = createEngravedBumpTexture('rosette');
  const cuneiformBump = createEngravedBumpTexture('cuneiform');

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: relic.levelIndex === 0 ? '#f3c14b' : relic.primaryColor,
    metalness: 0.94,
    roughness: 0.16,
    bumpMap: hammeredBump,
    bumpScale: 0.014,
    clearcoat: 0.55,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.45,
  });

  const antiqueGoldMat = new THREE.MeshPhysicalMaterial({
    color: '#b67d22',
    metalness: 0.88,
    roughness: 0.28,
    bumpMap: hammeredBump,
    bumpScale: 0.018,
    clearcoat: 0.32,
    envMapIntensity: 1.15,
  });

  const limestoneMat = new THREE.MeshStandardMaterial({
    color: '#d8cbb0',
    metalness: 0.06,
    roughness: 0.72,
    bumpMap: rosetteBump,
    bumpScale: 0.032,
  });

  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: '#4e4857',
    metalness: 0.12,
    roughness: 0.76,
    bumpMap: hammeredBump,
    bumpScale: 0.025,
  });

  const bronzeMat = new THREE.MeshPhysicalMaterial({
    color: '#9c6230',
    metalness: 0.82,
    roughness: 0.34,
    bumpMap: hammeredBump,
    bumpScale: 0.02,
    clearcoat: 0.22,
    envMapIntensity: 1.1,
  });

  const clayMat = new THREE.MeshStandardMaterial({
    color: '#c29b6b',
    metalness: 0.08,
    roughness: 0.78,
    bumpMap: cuneiformBump,
    bumpScale: 0.04,
  });

  const steelMat = new THREE.MeshPhysicalMaterial({
    color: '#dce8f5',
    metalness: 0.95,
    roughness: 0.14,
    clearcoat: 0.6,
    envMapIntensity: 1.5,
  });

  const silverMat = new THREE.MeshPhysicalMaterial({
    color: '#dbe6f5',
    metalness: 0.94,
    roughness: 0.18,
    bumpMap: hammeredBump,
    bumpScale: 0.015,
    clearcoat: 0.45,
  });

  const lapisMat = new THREE.MeshPhysicalMaterial({
    color: '#1b3e78',
    metalness: 0.18,
    roughness: 0.25,
    clearcoat: 0.65,
  });

  const obsidianMat = new THREE.MeshPhysicalMaterial({
    color: '#201928',
    metalness: 0.28,
    roughness: 0.22,
    clearcoat: 0.85,
  });

  const velvetMat = new THREE.MeshPhysicalMaterial({
    color: '#5a1026',
    metalness: 0.08,
    roughness: 0.85,
    sheen: 0.9,
    sheenColor: new THREE.Color('#c83c5e'),
  });

  const gemMat = new THREE.MeshPhysicalMaterial({
    color: relic.gemColor,
    emissive: relic.gemColor,
    emissiveIntensity: 0.42,
    metalness: 0.1,
    roughness: 0.08,
    clearcoat: 1,
    ior: 1.85,
    envMapIntensity: 1.5,
  });

  const model = new THREE.Group();

  if (relic.kind === 'akinakes') {
    // 1. Persepolis Carved Limestone Relief Tablet + Twin-Bull Capital + Inlaid Ceremonial Akinakes
    const tabletBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.38, 0.11), darkStoneMat);
    tabletBase.position.set(0, 0.0, -0.14);
    model.add(tabletBase);

    const carvedFace = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.3, 0.05), limestoneMat);
    carvedFace.position.set(0, 0.0, -0.07);
    model.add(carvedFace);

    // 12-petal Persepolis stone lotus rosette medallion behind the blade
    const rosetteDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.04, 24), limestoneMat);
    rosetteDisc.rotation.x = Math.PI / 2;
    rosetteDisc.position.set(0, 0.18, -0.04);
    model.add(rosetteDisc);

    for (let p = 0; p < 12; p++) {
      const ang = (p / 12) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 0.03), antiqueGoldMat);
      petal.position.set(Math.cos(ang) * 0.23, 0.18 + Math.sin(ang) * 0.23, -0.02);
      petal.rotation.z = ang + Math.PI / 2;
      model.add(petal);
    }

    // Twin-bull protome capital crest crowning the Persepolis stele
    for (const dir of [-1, 1]) {
      const bullHead = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.14), limestoneMat);
      bullHead.position.set(dir * 0.26, 0.72, -0.08);
      bullHead.rotation.z = dir * -0.12;
      model.add(bullHead);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 8), goldMat);
      horn.position.set(dir * 0.36, 0.79, -0.07);
      horn.rotation.z = dir * -0.55;
      model.add(horn);
    }

    // Ceremonial Achaemenid Akinakes Dagger mounted in front of the carved stone relief
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, -0.74);
    bladeShape.quadraticCurveTo(0.14, -0.22, 0.12, 0.12);
    bladeShape.lineTo(-0.12, 0.12);
    bladeShape.quadraticCurveTo(-0.14, -0.22, 0, -0.74);

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.015,
      bevelThickness: 0.015,
    });
    bladeGeo.center();
    const bladeMesh = new THREE.Mesh(bladeGeo, steelMat);
    bladeMesh.position.set(0, -0.22, 0.05);
    model.add(bladeMesh);

    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.68, 0.064), goldMat);
    fuller.position.set(0, -0.17, 0.05);
    model.add(fuller);

    for (const dir of [-1, 1]) {
      const lobe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.072, 16), goldMat);
      lobe.rotation.x = Math.PI / 2;
      lobe.position.set(dir * 0.095, 0.2, 0.05);
      model.add(lobe);
    }
    const centerSeal = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 1), gemMat);
    centerSeal.position.set(0, 0.2, 0.1);
    model.add(centerSeal);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.054, 0.32, 16), antiqueGoldMat);
    grip.position.set(0, 0.39, 0.05);
    model.add(grip);

    const pommelBar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.072, 0.082), goldMat);
    pommelBar.position.set(0, 0.58, 0.05);
    model.add(pommelBar);
    for (const dir of [-1, 1]) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 14), goldMat);
      orb.position.set(dir * 0.17, 0.6, 0.05);
      model.add(orb);
      const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 1), gemMat);
      jewel.position.set(dir * 0.17, 0.6, 0.1);
      model.add(jewel);
    }

    model.position.y = 0.98;
  } else if (relic.kind === 'simorgh_plaque') {
    // 2. Winged Simorgh Bronze & Gold Forest Pectoral Plaque
    const plaque = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.058, 24), bronzeMat);
    plaque.rotation.x = Math.PI / 2;
    model.add(plaque);

    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.034, 10, 32), goldMat);
    frame.position.z = 0.025;
    model.add(frame);

    // Sculpted Simorgh eagle-head crest at top of plaque
    const crestHead = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 10), goldMat);
    crestHead.position.set(0, 0.44, 0.03);
    model.add(crestHead);

    // Two-tiered sweeping Simorgh wings left & right
    for (const dir of [-1, 1]) {
      for (let f = 0; f < 6; f++) {
        const feather = new THREE.Mesh(
          new THREE.BoxGeometry(0.5 - f * 0.045, 0.072, 0.034),
          f % 2 === 0 ? goldMat : antiqueGoldMat
        );
        feather.position.set(dir * (0.44 - f * 0.022), 0.17 - f * 0.088, 0.02 - f * 0.005);
        feather.rotation.z = dir * (0.48 - f * 0.14);
        model.add(feather);
      }
      const shoulderPin = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 1), gemMat);
      shoulderPin.position.set(dir * 0.21, 0.08, 0.055);
      model.add(shoulderPin);
    }

    for (let t = -2; t <= 2; t++) {
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.3, 4), antiqueGoldMat);
      tail.position.set(t * 0.072, -0.44, 0.01);
      tail.rotation.z = Math.PI + t * 0.18;
      model.add(tail);
    }

    const heartGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 2), gemMat);
    heartGem.position.set(0, 0.02, 0.065);
    model.add(heartGem);

    model.position.y = 1.04;
  } else if (relic.kind === 'shahdad_standard') {
    // 3. Shahdad Bronze Solar Standard (Polearm Flag-Staff)
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 1.4, 16), bronzeMat);
    shaft.position.y = -0.05;
    model.add(shaft);

    const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.25, 6), goldMat);
    spearTip.position.y = 0.74;
    model.add(spearTip);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.66, 0.042), bronzeMat);
    plate.position.set(0.37, 0.2, 0);
    model.add(plate);

    const borderFrame = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.7, 0.028), goldMat);
    borderFrame.position.set(0.37, 0.2, -0.01);
    model.add(borderFrame);

    const sunRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.026, 10, 24), goldMat);
    sunRing.position.set(0.37, 0.2, 0.032);
    model.add(sunRing);

    for (let ray = 0; ray < 8; ray++) {
      const a = (ray / 8) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.14, 0.02), goldMat);
      spoke.position.set(0.37 + Math.cos(a) * 0.24, 0.2 + Math.sin(a) * 0.24, 0.032);
      spoke.rotation.z = a + Math.PI / 2;
      model.add(spoke);
    }

    const sunCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 2), gemMat);
    sunCore.position.set(0.37, 0.2, 0.05);
    model.add(sunCore);

    const birdBody = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 8), goldMat);
    birdBody.position.set(0.37, 0.68, 0);
    model.add(birdBody);
    for (const dir of [-1, 1]) {
      const birdWing = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.03), goldMat);
      birdWing.position.set(0.37 + dir * 0.12, 0.7, 0);
      birdWing.rotation.z = dir * 0.42;
      model.add(birdWing);
    }

    model.position.set(-0.15, 0.96, 0);
  } else if (relic.kind === 'kiani_crown') {
    // 4. Kiani Royal Stepped Crown + Alborz Quartz Crystal Finial
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
      velvetMat
    );
    cap.position.y = 0.06;
    model.add(cap);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.47, 0.26, 32, 1, true), goldMat);
    band.material.side = THREE.DoubleSide;
    band.position.y = 0.0;
    model.add(band);

    const lowerRim = new THREE.Mesh(new THREE.TorusGeometry(0.475, 0.032, 10, 36), antiqueGoldMat);
    lowerRim.rotation.x = Math.PI / 2;
    lowerRim.position.y = -0.12;
    model.add(lowerRim);

    const upperRim = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.032, 10, 36), antiqueGoldMat);
    upperRim.rotation.x = Math.PI / 2;
    upperRim.position.y = 0.12;
    model.add(upperRim);

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const mx = Math.cos(ang) * 0.5;
      const mz = Math.sin(ang) * 0.5;

      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.06), goldMat);
      merlon.position.set(mx, 0.22, mz);
      merlon.rotation.y = -ang + Math.PI / 2;
      model.add(merlon);

      const merlonTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.06), silverMat);
      merlonTop.position.set(mx, 0.36, mz);
      merlonTop.rotation.y = -ang + Math.PI / 2;
      model.add(merlonTop);

      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 1), gemMat);
      gem.position.set(Math.cos(ang) * 0.52, 0.0, Math.sin(ang) * 0.52);
      model.add(gem);
    }

    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 2), gemMat);
    finial.position.y = 0.6;
    model.add(finial);

    model.position.y = 0.92;
  } else if (relic.kind === 'damavand_rhyton') {
    // 5. Golden Winged Ram-Horn Rhyton Drinking Vessel on Volcanic Basalt Plinth
    const upperHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.16, 0.68, 24), goldMat);
    upperHorn.position.set(0.08, 0.22, 0);
    upperHorn.rotation.z = -0.22;
    model.add(upperHorn);

    const lipRim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.034, 10, 32), antiqueGoldMat);
    lipRim.rotation.x = Math.PI / 2;
    lipRim.rotation.y = -0.22;
    lipRim.position.set(0.15, 0.55, 0);
    model.add(lipRim);

    for (let r = 0; r < 3; r++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.21 + r * 0.045, 0.017, 8, 28), antiqueGoldMat);
      band.rotation.x = Math.PI / 2;
      band.rotation.y = -0.22;
      band.position.set(0.04 + r * 0.04, 0.06 + r * 0.16, 0);
      model.add(band);
    }

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 16), goldMat);
    elbow.position.set(-0.02, -0.14, 0);
    model.add(elbow);

    const ramHead = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.36, 12), antiqueGoldMat);
    ramHead.rotation.z = -Math.PI * 0.55;
    ramHead.position.set(-0.24, -0.2, 0);
    model.add(ramHead);

    for (const dir of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.028, 8, 20, Math.PI * 1.4), goldMat);
      horn.position.set(-0.14, -0.1, dir * 0.13);
      horn.rotation.z = 0.6;
      model.add(horn);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), gemMat);
      eye.position.set(-0.24, -0.16, dir * 0.09);
      model.add(eye);
    }

    const volcanicStand = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.13, 8), obsidianMat);
    volcanicStand.position.set(-0.08, -0.4, 0);
    model.add(volcanicStand);

    model.position.y = 0.96;
  } else if (relic.kind === 'cyrus_cylinder') {
    // 6. Pasargadae Barrel-Shaped Inscribed Charter Cylinder with Winged Limestone Cradle
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.94, 28),
      clayMat
    );
    barrel.rotation.z = Math.PI / 2;
    model.add(barrel);

    for (const xOff of [-0.45, -0.22, 0, 0.22, 0.45]) {
      const rScale = xOff === 0 ? 0.355 : Math.abs(xOff) < 0.3 ? 0.342 : 0.32;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rScale, 0.022, 10, 32), goldMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = xOff;
      model.add(ring);
    }

    for (let row = -1; row <= 1; row++) {
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 0.025), antiqueGoldMat);
        wedge.position.set(row * 0.13, Math.cos(ang) * 0.325, Math.sin(ang) * 0.325);
        wedge.rotation.x = ang;
        model.add(wedge);
      }
    }

    for (const dir of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.06, 24), lapisMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = dir * 0.49;
      model.add(cap);

      const endGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 1), gemMat);
      endGem.position.x = dir * 0.54;
      model.add(endGem);

      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.38, 0.42), limestoneMat);
      leg.position.set(dir * 0.26, -0.28, 0);
      model.add(leg);
    }

    model.rotation.y = 0.28;
    model.position.y = 0.98;
  } else {
    // 7. Ecbatana Seven-Ringed Chased Gold & Silver Median Chalice + 7-Wall Metalwork Disc
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.38, 0.14, 24), antiqueGoldMat);
    base.position.y = -0.52;
    model.add(base);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.34, 16), silverMat);
    stem.position.y = -0.28;
    model.add(stem);

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.15, 0.64, 28), goldMat);
    bowl.position.y = 0.2;
    model.add(bowl);

    // 7 concentric rings symbolizing the 7 colored walls of Ecbatana
    for (let ringIdx = 0; ringIdx < 7; ringIdx++) {
      const t = ringIdx / 6;
      const rRadius = 0.19 + t * 0.26;
      const rY = -0.05 + t * 0.52;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(rRadius, 0.018, 8, 32),
        ringIdx % 3 === 0 ? lapisMat : ringIdx % 3 === 1 ? silverMat : antiqueGoldMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = rY;
      model.add(ring);
    }

    // Back Median chased solar halo disc behind chalice
    const haloDisc = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.022, 10, 42), silverMat);
    haloDisc.position.set(0, 0.24, -0.28);
    model.add(haloDisc);

    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.054, 1), gemMat);
      jewel.position.set(Math.cos(ang) * 0.4, 0.34, Math.sin(ang) * 0.4);
      model.add(jewel);
    }

    const heartOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 2), gemMat);
    heartOrb.position.y = 0.65;
    model.add(heartOrb);

    model.position.y = 0.98;
  }

  root.add(model);
  return root;
}
