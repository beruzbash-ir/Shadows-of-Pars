/**
 * High-craft painterly 2D foreground & midground illustration generator.
 * Pre-bakes high-resolution alpha-transparent offscreen canvases per biome theme (th = 0..6)
 * with cylindrical shading, carved ashlar masonry, Persian reliefs, bark grain, gnarled roots,
 * and multi-pass dappled botanical leaf clusters — eliminating flat amateur vector shapes.
 */

export interface BiomeThemeColors {
  stoneDark: string;
  stoneMid: string;
  stoneLight: string;
  stoneRim: string;
  mortar: string;
  accentGold: string;
  accentSecondary: string;
  barkDark: string;
  barkMid: string;
  barkHighlight: string;
  leafShadow: string;
  leafMid: string;
  leafLight: string;
  leafRim: string;
  blossom: string;
  lanternGlowRgb: string;
}

export interface ForegroundStampAsset {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  /** Optional local attachment point for a live flickering flame/lantern */
  lanternAnchor?: { x: number; y: number };
  /** True if foliage gently sways */
  swayable?: boolean;
}

export interface BiomeForegroundArt {
  farTreeStrip: HTMLCanvasElement;
  farTreeW: number;
  farTreeH: number;
  midgroundStrip: HTMLCanvasElement;
  midgroundW: number;
  midgroundH: number;
  stamps: ForegroundStampAsset[];
  canopyStrip: HTMLCanvasElement;
  canopyW: number;
  canopyH: number;
  colors: BiomeThemeColors;
}

const TREE_HAZE_RGB: ReadonlyArray<string> = [
  '92,48,68',    // 0: Persepolis
  '64,104,154',  // 1: Alborz
  '56,108,82',   // 2: Hyrcanian
  '164,96,52',   // 3: Lut Desert
  '96,36,34',    // 4: Damavand
  '140,126,118', // 5: Pasargadae
  '78,48,128',   // 6: Ecbatana
];

const THEME_COLORS: ReadonlyArray<BiomeThemeColors> = [
  // 0: Persepolis (Warm limestone, royal crimson & Achaemenid gold)
  {
    stoneDark: '#261425',
    stoneMid: '#4c2c3f',
    stoneLight: '#7d4d58',
    stoneRim: '#f3c173',
    mortar: 'rgba(18,7,20,0.52)',
    accentGold: '#e9b756',
    accentSecondary: '#a3243b',
    barkDark: '#2f1c14',
    barkMid: '#5a3826',
    barkHighlight: '#9a6845',
    leafShadow: '#163522',
    leafMid: '#265934',
    leafLight: '#498249',
    leafRim: '#a9bf66',
    blossom: '#e95367',
    lanternGlowRgb: '255,186,88',
  },
  // 1: Alborz (Deep slate granite, frost cyan & snow)
  {
    stoneDark: '#121f3d',
    stoneMid: '#233b69',
    stoneLight: '#43699f',
    stoneRim: '#d7f3ff',
    mortar: 'rgba(8,14,34,0.55)',
    accentGold: '#95e2ff',
    accentSecondary: '#e8f8ff',
    barkDark: '#231a21',
    barkMid: '#45353c',
    barkHighlight: '#7c6b74',
    leafShadow: '#102b36',
    leafMid: '#1d4956',
    leafLight: '#33717d',
    leafRim: '#d8f4ff',
    blossom: '#8ae8ff',
    lanternGlowRgb: '140,228,255',
  },
  // 2: Hyrcanian Forest (Mossy ruin stone, gnarled oak & emerald canopy)
  {
    stoneDark: '#13261d',
    stoneMid: '#234434',
    stoneLight: '#3c684e',
    stoneRim: '#a5db85',
    mortar: 'rgba(8,20,14,0.56)',
    accentGold: '#8dc66b',
    accentSecondary: '#4c8e4d',
    barkDark: '#261810',
    barkMid: '#4a3120',
    barkHighlight: '#7d593d',
    leafShadow: '#11361c',
    leafMid: '#21612e',
    leafLight: '#458e40',
    leafRim: '#a8de6e',
    blossom: '#f4d975',
    lanternGlowRgb: '188,248,132',
  },
  // 3: Lut Desert (Carved terracotta sandstone, turquoise glaze & oasis palms)
  {
    stoneDark: '#3c1c0f',
    stoneMid: '#6e371b',
    stoneLight: '#a65c2d',
    stoneRim: '#ffd086',
    mortar: 'rgba(34,14,6,0.5)',
    accentGold: '#f2b85f',
    accentSecondary: '#2d9398',
    barkDark: '#3f2213',
    barkMid: '#6e3f22',
    barkHighlight: '#a86a3e',
    leafShadow: '#2b4a1e',
    leafMid: '#48742c',
    leafLight: '#769f40',
    leafRim: '#d9c868',
    blossom: '#37b4b8',
    lanternGlowRgb: '255,196,105',
  },
  // 4: Damavand (Obsidian basalt, volcanic ash & molten ember fissures)
  {
    stoneDark: '#160910',
    stoneMid: '#2c131d',
    stoneLight: '#4c222a',
    stoneRim: '#ff8a46',
    mortar: 'rgba(10,3,8,0.72)',
    accentGold: '#ff6e2e',
    accentSecondary: '#ffb854',
    barkDark: '#190c0f',
    barkMid: '#33181a',
    barkHighlight: '#783424',
    leafShadow: '#241013',
    leafMid: '#3e1a1b',
    leafLight: '#6b2820',
    leafRim: '#ff8f44',
    blossom: '#ff5d28',
    lanternGlowRgb: '255,112,44',
  },
  // 5: Pasargadae (Sunlit ivory travertine, cypresses & Chahar-Bagh gardens)
  {
    stoneDark: '#3d333b',
    stoneMid: '#6d5e64',
    stoneLight: '#a69693',
    stoneRim: '#fff0c4',
    mortar: 'rgba(42,32,36,0.42)',
    accentGold: '#ecc466',
    accentSecondary: '#4b8f68',
    barkDark: '#372318',
    barkMid: '#603e2a',
    barkHighlight: '#9b6d4b',
    leafShadow: '#1d4628',
    leafMid: '#316e3c',
    leafLight: '#5a9c52',
    leafRim: '#cde082',
    blossom: '#f46d7a',
    lanternGlowRgb: '255,224,142',
  },
  // 6: Ecbatana (Median indigo-violet glazed stone, imperial gold & turquoise tile)
  {
    stoneDark: '#1a0e32',
    stoneMid: '#311a5a',
    stoneLight: '#55318a',
    stoneRim: '#e3b2ff',
    mortar: 'rgba(12,5,26,0.58)',
    accentGold: '#f2c35e',
    accentSecondary: '#48b8c9',
    barkDark: '#20132e',
    barkMid: '#3a2450',
    barkHighlight: '#6f4e8e',
    leafShadow: '#1a193d',
    leafMid: '#2d2d66',
    leafLight: '#514f99',
    leafRim: '#c598ff',
    blossom: '#ffd46d',
    lanternGlowRgb: '220,145,255',
  },
];

function makeRng(seed: number): () => number {
  let s = (seed + 13) * 1664525 + 1013904223;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function disposeCanvas(c: HTMLCanvasElement): void {
  c.width = 0;
  c.height = 0;
}

function drawWrapped(tileW: number, fn: (ox: number) => void): void {
  fn(0);
  fn(-tileW);
  fn(tileW);
}

/**
 * Adds organic mineral / weathered stone micro-grain clipped inside the last drawn region or rect.
 */
function paintStoneWeave(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  c: BiomeThemeColors,
  rng: () => number,
  rows = 6,
  cols = 4
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Horizontal ashlar courses & staggered vertical joints with bevel highlights
  const rowH = h / rows;
  const colW = w / cols;
  for (let r = 0; r < rows; r++) {
    const ry = y + r * rowH;
    ctx.strokeStyle = c.mortar;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, ry);
    ctx.lineTo(x + w, ry);
    ctx.stroke();

    // Subtle sunlit top bevel under mortar seam
    ctx.strokeStyle = 'rgba(255,244,214,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, ry + 1.5);
    ctx.lineTo(x + w, ry + 1.5);
    ctx.stroke();

    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let k = 0; k <= cols; k++) {
      const rx = x + k * colW + offset;
      if (rx <= x || rx >= x + w) continue;
      ctx.strokeStyle = c.mortar;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx, ry + rowH);
      ctx.stroke();
    }
  }

  // Natural weathered stone speckles & hairline cracks
  const speckCount = Math.min(90, Math.round((w * h) / 260));
  for (let i = 0; i < speckCount; i++) {
    const sx = x + rng() * w;
    const sy = y + rng() * h;
    const sr = 0.8 + rng() * 2.1;
    ctx.fillStyle = rng() < 0.55 ? 'rgba(0,0,0,0.16)' : 'rgba(255,245,220,0.1)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 4; i++) {
    let cx = x + rng() * w;
    let cy = y + rng() * h;
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 4; s++) {
      cx += (rng() - 0.5) * 18;
      cy += 4 + rng() * 11;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws an ornamental carved Persian rosette medallion (12-petal lotus).
 */
function drawPersianRosette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fillCol: string,
  rimCol: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.arc(0, 1.5, radius + 2, 0, Math.PI * 2);
  ctx.fill();

  const petals = 12;
  for (let i = 0; i < petals; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / petals);
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.ellipse(0, -radius * 0.55, radius * 0.22, radius * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = rimCol;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a sculpted, fluted Persian column with cylindrical multi-stop light shading,
 * stepped plinth, lotus/bull capital, and weathered stone texture.
 */
function drawSculptedColumn(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  botY: number,
  shaftW: number,
  th: number,
  c: BiomeThemeColors,
  rng: () => number,
  brokenTop = false
): void {
  const h = botY - topY;
  const x = cx - shaftW * 0.5;

  // Cylindrical 3D radial-feel shading across shaft width
  const cyl = ctx.createLinearGradient(x, 0, x + shaftW, 0);
  cyl.addColorStop(0, c.stoneRim);
  cyl.addColorStop(0.14, c.stoneLight);
  cyl.addColorStop(0.54, c.stoneMid);
  cyl.addColorStop(0.86, c.stoneDark);
  cyl.addColorStop(1, c.stoneMid);

  ctx.save();
  ctx.beginPath();
  if (brokenTop) {
    ctx.moveTo(x, topY + 18);
    ctx.lineTo(x + shaftW * 0.28, topY);
    ctx.lineTo(x + shaftW * 0.62, topY + 22);
    ctx.lineTo(x + shaftW, topY + 6);
    ctx.lineTo(x + shaftW, botY);
    ctx.lineTo(x, botY);
  } else {
    ctx.rect(x, topY, shaftW, h);
  }
  ctx.closePath();
  ctx.fillStyle = cyl;
  ctx.fill();
  ctx.clip();

  // Deep vertical fluting grooves with sunlit inner ridge
  const flutes = Math.max(4, Math.round(shaftW / 9));
  const fluteStep = shaftW / flutes;
  for (let f = 1; f < flutes; f++) {
    const fx = x + f * fluteStep;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(fx - 1.5, topY, 3, h);
    ctx.fillStyle = 'rgba(255,244,215,0.16)';
    ctx.fillRect(fx + 1.5, topY, 1.4, h);
  }

  // Horizontal stone drums & micro-grain
  paintStoneWeave(ctx, x, topY, shaftW, h, c, rng, Math.max(5, Math.round(h / 56)), 1);

  // Damavand glowing lava fissures
  if (th === 4) {
    ctx.strokeStyle = 'rgba(255,112,42,0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + shaftW * 0.3, topY + h * 0.25);
    ctx.lineTo(x + shaftW * 0.52, topY + h * 0.42);
    ctx.lineTo(x + shaftW * 0.36, topY + h * 0.65);
    ctx.stroke();
  }
  ctx.restore();

  // Base torus & stepped plinth
  const baseW = shaftW * 1.52;
  const baseH = 26;
  const bg = ctx.createLinearGradient(cx - baseW * 0.5, botY - baseH, cx + baseW * 0.5, botY);
  bg.addColorStop(0, c.stoneLight);
  bg.addColorStop(0.55, c.stoneMid);
  bg.addColorStop(1, c.stoneDark);
  ctx.fillStyle = bg;
  ctx.fillRect(cx - shaftW * 0.65, botY - baseH - 10, shaftW * 1.3, 11);
  ctx.fillRect(cx - baseW * 0.5, botY - baseH, baseW, baseH);
  ctx.fillStyle = c.stoneRim;
  ctx.fillRect(cx - baseW * 0.5, botY - baseH, baseW, 2.5);
  ctx.fillRect(cx - shaftW * 0.65, botY - baseH - 10, shaftW * 1.3, 2);

  if (!brokenTop) {
    // Ornate Persian lotus + bull-scroll capital
    const capW = shaftW * 1.72;
    const capY = topY - 4;
    const cg = ctx.createLinearGradient(cx - capW * 0.5, capY, cx + capW * 0.5, capY + 46);
    cg.addColorStop(0, c.stoneLight);
    cg.addColorStop(0.5, c.stoneMid);
    cg.addColorStop(1, c.stoneDark);
    ctx.fillStyle = cg;
    // Lower lotus collar
    ctx.beginPath();
    ctx.moveTo(cx - shaftW * 0.56, capY + 38);
    ctx.quadraticCurveTo(cx - capW * 0.44, capY + 24, cx - capW * 0.46, capY + 12);
    ctx.lineTo(cx + capW * 0.46, capY + 12);
    ctx.quadraticCurveTo(cx + capW * 0.44, capY + 24, cx + shaftW * 0.56, capY + 38);
    ctx.closePath();
    ctx.fill();
    // Upper lintel abacus
    ctx.fillRect(cx - capW * 0.52, capY - 6, capW * 1.04, 18);
    ctx.fillStyle = c.stoneRim;
    ctx.fillRect(cx - capW * 0.52, capY - 6, capW * 1.04, 3);
    ctx.fillStyle = c.accentGold;
    ctx.fillRect(cx - capW * 0.44, capY + 11, capW * 0.88, 3);

    // Carved gold/lapis rosette on capital center
    drawPersianRosette(ctx, cx, capY + 25, Math.min(11, shaftW * 0.2), c.accentGold, c.stoneRim);
  }
}

/**
 * Draws sculpted painterly botanical foliage clusters with cohesive light-to-shadow massing
 * and crisp sunlit silhouette edges (avoiding noisy scattered speckles).
 */
function paintLeafCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radiusX: number,
  radiusY: number,
  c: BiomeThemeColors,
  rng: () => number,
  leafCount: number,
  snowCapped = false,
  blossoms = false
): void {
  // 1. Cohesive shaded foliage mass base
  const bodyG = ctx.createRadialGradient(
    cx - radiusX * 0.28,
    cy - radiusY * 0.28,
    radiusX * 0.12,
    cx,
    cy + radiusY * 0.14,
    Math.max(radiusX, radiusY) * 1.05
  );
  bodyG.addColorStop(0, c.leafLight);
  bodyG.addColorStop(0.55, c.leafMid);
  bodyG.addColorStop(1, c.leafShadow);

  ctx.fillStyle = bodyG;
  const lobes = 5;
  for (let l = 0; l < lobes; l++) {
    const a = (l / lobes) * Math.PI * 2 + 0.3;
    const ox = Math.cos(a) * radiusX * 0.28;
    const oy = Math.sin(a) * radiusY * 0.24;
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy + oy, radiusX * 0.72, radiusY * 0.7, a * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Sculpted sunlit rim highlight cluster on upper-left crown
  const rimG = ctx.createRadialGradient(
    cx - radiusX * 0.3,
    cy - radiusY * 0.35,
    2,
    cx - radiusX * 0.22,
    cy - radiusY * 0.24,
    radiusX * 0.78
  );
  rimG.addColorStop(0, c.leafRim);
  rimG.addColorStop(0.55, c.leafLight);
  rimG.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rimG;
  ctx.beginPath();
  ctx.ellipse(cx - radiusX * 0.2, cy - radiusY * 0.22, radiusX * 0.68, radiusY * 0.56, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // 3. Delicate outer botanical leaf tips along perimeter for organic silhouette
  const tipCount = Math.max(10, Math.round(leafCount * 0.55));
  for (let i = 0; i < tipCount; i++) {
    const a = (i / tipCount) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const dist = 0.68 + rng() * 0.34;
    const lx = cx + Math.cos(a) * radiusX * dist;
    const ly = cy + Math.sin(a) * radiusY * dist;
    const lw = 5 + rng() * 5.5;
    const lh = 2.6 + rng() * 2.4;
    const isSun = Math.cos(a + 0.75) < 0 || Math.sin(a) < -0.2;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(a);
    ctx.fillStyle = isSun ? (rng() < 0.45 ? c.leafRim : c.leafLight) : c.leafShadow;
    ctx.beginPath();
    ctx.moveTo(-lw, 0);
    ctx.quadraticCurveTo(0, -lh, lw, 0);
    ctx.quadraticCurveTo(0, lh, -lw, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (snowCapped && ly < cy && rng() < 0.38) {
      ctx.fillStyle = 'rgba(232,248,255,0.85)';
      ctx.beginPath();
      ctx.ellipse(lx, ly - 1.5, lw * 0.52, lh * 0.55, a * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (blossoms && rng() < 0.14) {
      ctx.fillStyle = c.blossom;
      ctx.beginPath();
      ctx.arc(lx, ly, 2.2 + rng() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Paints an ancient gnarled organic tree with bark grooves, flared roots, branching limbs,
 * and rich biome-specific botanical foliage.
 */
function drawPainterlyBiomeTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  height: number,
  th: number,
  c: BiomeThemeColors,
  rng: () => number,
  scale = 1
): void {
  const h = height * scale;
  ctx.save();

  if (th === 0 || th === 5 || th === 6) {
    // Royal Persian Cypress (Sarv) or Pomegranate/Garden Tree
    const trunkW = 18 * scale;
    const tg = ctx.createLinearGradient(cx - trunkW, groundY - h * 0.45, cx + trunkW, groundY);
    tg.addColorStop(0, c.barkHighlight);
    tg.addColorStop(0.45, c.barkMid);
    tg.addColorStop(1, c.barkDark);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(cx - trunkW * 1.1, groundY + 12);
    ctx.quadraticCurveTo(cx - trunkW * 0.45, groundY - h * 0.16, cx - trunkW * 0.32, groundY - h * 0.45);
    ctx.lineTo(cx + trunkW * 0.32, groundY - h * 0.45);
    ctx.quadraticCurveTo(cx + trunkW * 0.48, groundY - h * 0.16, cx + trunkW * 1.15, groundY + 12);
    ctx.closePath();
    ctx.fill();

    // Bark vertical striations
    ctx.strokeStyle = 'rgba(0,0,0,0.34)';
    ctx.lineWidth = 1.4;
    for (let b = -2; b <= 2; b++) {
      ctx.beginPath();
      ctx.moveTo(cx + b * 3.2 * scale, groundY + 4);
      ctx.quadraticCurveTo(cx + b * 2 * scale, groundY - h * 0.2, cx + b * 1.5 * scale, groundY - h * 0.42);
      ctx.stroke();
    }

    // Flame-shaped tiered cypress foliage composed of dense overlapping leaf plumes
    const tiers = 6;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const ty = groundY - h * (0.24 + frac * 0.68);
      const rx = (46 - frac * 28) * scale;
      const ry = (34 - frac * 10) * scale;
      paintLeafCluster(ctx, cx, ty, rx, ry, c, rng, Math.round(44 - frac * 18), false, th === 0 || th === 5);
    }
  } else if (th === 2) {
    // Colossal Hyrcanian Beech/Oak with twisted boughs, moss & dappled canopy
    const baseW = 34 * scale;
    const tg = ctx.createLinearGradient(cx - baseW, 0, cx + baseW, 0);
    tg.addColorStop(0, c.barkHighlight);
    tg.addColorStop(0.42, c.barkMid);
    tg.addColorStop(1, c.barkDark);

    // Gnarled trunk & roots
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(cx - baseW * 1.45, groundY + 14);
    ctx.quadraticCurveTo(cx - baseW * 0.72, groundY - h * 0.18, cx - baseW * 0.48, groundY - h * 0.58);
    ctx.lineTo(cx + baseW * 0.46, groundY - h * 0.58);
    ctx.quadraticCurveTo(cx + baseW * 0.72, groundY - h * 0.18, cx + baseW * 1.45, groundY + 14);
    ctx.closePath();
    ctx.fill();

    // Spreading main boughs
    const boughs = [
      { tx: -72 * scale, ty: -h * 0.76, w: 13 * scale },
      { tx: 68 * scale, ty: -h * 0.72, w: 12 * scale },
      { tx: -12 * scale, ty: -h * 0.88, w: 11 * scale },
    ];
    for (const bg of boughs) {
      ctx.strokeStyle = c.barkMid;
      ctx.lineWidth = bg.w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, groundY - h * 0.52);
      ctx.quadraticCurveTo(cx + bg.tx * 0.42, groundY - h * 0.65, cx + bg.tx, groundY + bg.ty);
      ctx.stroke();
    }

    // Velvety emerald moss patches clinging to trunk bark
    for (let m = 0; m < 5; m++) {
      ctx.fillStyle = m % 2 === 0 ? c.leafMid : c.leafLight;
      ctx.beginPath();
      ctx.ellipse(
        cx - 10 * scale + m * 5 * scale,
        groundY - h * (0.14 + m * 0.08),
        10 * scale,
        5.5 * scale,
        0.25,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Multi-crown dappled forest canopy
    paintLeafCluster(ctx, cx - 68 * scale, groundY - h * 0.74, 58 * scale, 42 * scale, c, rng, 56, false, true);
    paintLeafCluster(ctx, cx + 64 * scale, groundY - h * 0.71, 56 * scale, 40 * scale, c, rng, 54, false, false);
    paintLeafCluster(ctx, cx, groundY - h * 0.86, 68 * scale, 48 * scale, c, rng, 72, false, true);
  } else if (th === 1) {
    // Alborz Snow-Clad Mountain Pine (layered organic evergreen boughs with ice/snow shelves)
    const trunkW = 16 * scale;
    const tg = ctx.createLinearGradient(cx - trunkW, 0, cx + trunkW, 0);
    tg.addColorStop(0, c.barkHighlight);
    tg.addColorStop(0.5, c.barkMid);
    tg.addColorStop(1, c.barkDark);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(cx - trunkW * 1.1, groundY + 12);
    ctx.lineTo(cx - trunkW * 0.3, groundY - h * 0.85);
    ctx.lineTo(cx + trunkW * 0.3, groundY - h * 0.85);
    ctx.lineTo(cx + trunkW * 1.1, groundY + 12);
    ctx.closePath();
    ctx.fill();

    for (let tier = 0; tier < 5; tier++) {
      const frac = tier / 4;
      const ty = groundY - h * (0.24 + frac * 0.64);
      const rx = (68 - frac * 42) * scale;
      const ry = (26 - frac * 6) * scale;
      paintLeafCluster(ctx, cx, ty, rx, ry, c, rng, Math.round(48 - frac * 18), true, false);
    }
  } else if (th === 3) {
    // Lut Desert Oasis Date Palm with diamond-ringed trunk & arched feather fronds
    const topX = cx + 22 * scale;
    const topY = groundY - h;
    ctx.strokeStyle = c.barkMid;
    ctx.lineWidth = 18 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, groundY + 12);
    ctx.quadraticCurveTo(cx + 24 * scale, groundY - h * 0.52, topX, topY);
    ctx.stroke();

    // Sunlit bark rim & diamond palm trunk rings
    ctx.strokeStyle = c.barkHighlight;
    ctx.lineWidth = 4 * scale;
    ctx.beginPath();
    ctx.moveTo(cx - 6 * scale, groundY + 10);
    ctx.quadraticCurveTo(cx + 16 * scale, groundY - h * 0.52, topX - 6 * scale, topY);
    ctx.stroke();

    for (let s = 1; s < 14; s++) {
      const u = s / 14;
      const bx = (1 - u) * (1 - u) * cx + 2 * (1 - u) * u * (cx + 24 * scale) + u * u * topX;
      const by = (1 - u) * (1 - u) * (groundY + 12) + 2 * (1 - u) * u * (groundY - h * 0.52) + u * u * topY;
      ctx.strokeStyle = c.barkDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx - 8 * scale, by - 3 * scale);
      ctx.lineTo(bx + 8 * scale, by + 3 * scale);
      ctx.stroke();
    }

    // Date clusters under crown
    ctx.fillStyle = '#d48636';
    ctx.beginPath();
    ctx.arc(topX - 8 * scale, topY + 12 * scale, 6 * scale, 0, Math.PI * 2);
    ctx.arc(topX + 8 * scale, topY + 13 * scale, 6 * scale, 0, Math.PI * 2);
    ctx.fill();

    // 7 Arched pinnate palm fronds with individual feather leaflets
    const frondAngles = [-2.55, -2.15, -1.75, -1.25, -0.82, -0.42, 0.05];
    for (let f = 0; f < frondAngles.length; f++) {
      const ang = frondAngles[f];
      const len = (72 + (f % 2) * 14) * scale;
      const ex = topX + Math.cos(ang) * len;
      const ey = topY + Math.sin(ang) * len + 26 * scale;
      const ctrlX = topX + Math.cos(ang) * len * 0.55;
      const ctrlY = topY + Math.sin(ang) * len * 0.55 - 16 * scale;

      ctx.strokeStyle = f % 2 === 0 ? c.leafMid : c.leafLight;
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
      ctx.stroke();

      // Feather leaflets along spine
      for (let lf = 2; lf <= 12; lf++) {
        const u = lf / 13;
        const px = (1 - u) * (1 - u) * topX + 2 * (1 - u) * u * ctrlX + u * u * ex;
        const py = (1 - u) * (1 - u) * topY + 2 * (1 - u) * u * ctrlY + u * u * ey;
        const leafLen = (1 - Math.abs(u - 0.45)) * 22 * scale;
        ctx.strokeStyle = u < 0.35 ? c.leafRim : f % 2 === 0 ? c.leafLight : c.leafShadow;
        ctx.lineWidth = 1.8 * scale;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(ang + 1.15) * leafLen, py + Math.sin(ang + 1.15) * leafLen + 8 * scale);
        ctx.stroke();
      }
    }
  } else {
    // Damavand Scorched Cliff Ironwood with glowing ember-lit boughs
    const baseW = 24 * scale;
    const tg = ctx.createLinearGradient(cx - baseW, 0, cx + baseW, 0);
    tg.addColorStop(0, c.barkHighlight);
    tg.addColorStop(0.45, c.barkMid);
    tg.addColorStop(1, c.barkDark);
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(cx - baseW * 1.25, groundY + 12);
    ctx.quadraticCurveTo(cx - baseW * 0.4, groundY - h * 0.32, cx - 8 * scale, groundY - h * 0.72);
    ctx.lineTo(cx + 8 * scale, groundY - h * 0.72);
    ctx.quadraticCurveTo(cx + baseW * 0.5, groundY - h * 0.3, cx + baseW * 1.25, groundY + 12);
    ctx.closePath();
    ctx.fill();

    // Glowing magma fissure up trunk
    ctx.strokeStyle = 'rgba(255,112,44,0.68)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 4 * scale, groundY);
    ctx.lineTo(cx + 3 * scale, groundY - h * 0.25);
    ctx.lineTo(cx - 2 * scale, groundY - h * 0.48);
    ctx.stroke();

    paintLeafCluster(ctx, cx - 34 * scale, groundY - h * 0.74, 42 * scale, 26 * scale, c, rng, 34, false, true);
    paintLeafCluster(ctx, cx + 30 * scale, groundY - h * 0.78, 40 * scale, 25 * scale, c, rng, 32, false, true);
    paintLeafCluster(ctx, cx, groundY - h * 0.88, 46 * scale, 28 * scale, c, rng, 38, false, true);
  }

  ctx.restore();
}

/**
 * Applies pre-baked optical Depth-of-Field blur to an offscreen canvas with zero
 * runtime frame cost. Preserves horizontal tileability when `tileSeamless` is true.
 */
function bakeSoftDofCanvas(
  src: HTMLCanvasElement,
  blurPx: number,
  tileSeamless = false
): HTMLCanvasElement {
  const [out, octx] = createCanvas(src.width, src.height);
  if (blurPx <= 0.1) {
    octx.drawImage(src, 0, 0);
    return out;
  }

  let supportsFilter = false;
  try {
    octx.filter = `blur(${blurPx.toFixed(1)}px)`;
    supportsFilter = octx.filter.includes('blur');
  } catch {
    supportsFilter = false;
  }

  if (supportsFilter) {
    octx.save();
    octx.filter = `blur(${blurPx.toFixed(1)}px)`;
    if (tileSeamless) {
      octx.drawImage(src, -src.width, 0);
      octx.drawImage(src, 0, 0);
      octx.drawImage(src, src.width, 0);
    } else {
      octx.drawImage(src, 0, 0);
    }
    octx.restore();
    return out;
  }

  // Fallback multi-tap soft blur when CanvasRenderingContext2D.filter is unavailable
  const taps: ReadonlyArray<readonly [number, number, number]> = [
    [0, 0, 0.32],
    [-blurPx * 0.7, 0, 0.14],
    [blurPx * 0.7, 0, 0.14],
    [0, -blurPx * 0.7, 0.14],
    [0, blurPx * 0.7, 0.14],
    [-blurPx * 0.5, -blurPx * 0.5, 0.06],
    [blurPx * 0.5, blurPx * 0.5, 0.06],
  ];
  for (const [dx, dy, a] of taps) {
    octx.globalAlpha = a;
    if (tileSeamless) {
      octx.drawImage(src, dx - src.width, dy);
      octx.drawImage(src, dx, dy);
      octx.drawImage(src, dx + src.width, dy);
    } else {
      octx.drawImage(src, dx, dy);
    }
  }
  octx.globalAlpha = 1;
  return out;
}

/**
 * Draws windswept out-of-focus foreground reed / grass silhouettes in the style of
 * Prince of Persia: The Lost Crown peripheral foliage framing.
 */
function paintForegroundReeds(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  spreadW: number,
  maxH: number,
  c: BiomeThemeColors,
  rng: () => number,
  count: number
): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1) - 0.5;
    const rx = baseX + t * spreadW + (rng() - 0.5) * 6;
    const bh = maxH * (0.45 + rng() * 0.55);
    const lean = t * 24 + (rng() - 0.5) * 14;
    ctx.strokeStyle = i % 3 === 0 ? c.leafMid : c.leafShadow;
    ctx.lineWidth = 2.4 + rng() * 2.2;
    ctx.beginPath();
    ctx.moveTo(rx, baseY);
    ctx.quadraticCurveTo(rx + lean * 0.45, baseY - bh * 0.58, rx + lean, baseY - bh);
    ctx.stroke();
  }
  ctx.restore();
}

export class ForegroundArtCache {
  private cache = new Map<number, BiomeForegroundArt>();

  public get(th: number): BiomeForegroundArt {
    const safeTh = Math.max(0, Math.min(THEME_COLORS.length - 1, th));
    const existing = this.cache.get(safeTh);
    if (existing) {
      this.cache.delete(safeTh);
      this.cache.set(safeTh, existing);
      return existing;
    }

    const built = this.buildForTheme(safeTh);
    this.cache.set(safeTh, built);
    while (this.cache.size > 3) {
      const oldestKey = this.cache.keys().next().value as number | undefined;
      if (oldestKey === undefined || oldestKey === safeTh) break;
      const old = this.cache.get(oldestKey);
      this.cache.delete(oldestKey);
      if (old) {
        disposeCanvas(old.farTreeStrip);
        disposeCanvas(old.midgroundStrip);
        disposeCanvas(old.canopyStrip);
        for (const st of old.stamps) disposeCanvas(st.canvas);
      }
    }
    return built;
  }

  private buildForTheme(th: number): BiomeForegroundArt {
    const c = THEME_COLORS[th] || THEME_COLORS[0];
    const rng = makeRng(th * 313 + 41);

    const treeHazeRgb = TREE_HAZE_RGB[th] || TREE_HAZE_RGB[0];

    // =========================================================================
    // 1. PRE-BAKED BACKGROUND BIOME TREES (1440 x 250) — Soft DOF atmospheric blur
    // Widely spaced behind hero & enemies so silhouettes never clutter combat
    // =========================================================================
    const farTreeW = 1440;
    const farTreeH = 250;
    const [rawFarTreeStrip, ftctx] = createCanvas(farTreeW, farTreeH);
    const farTreeBaseY = farTreeH - 14;
    const treeSlots = [240, 760, 1240];
    for (let i = 0; i < treeSlots.length; i++) {
      const tx = treeSlots[i];
      const thgt = 136 + (i % 2) * 24;
      const tscale = 0.62 + (i % 2) * 0.1;
      drawWrapped(farTreeW, (ox) => {
        drawPainterlyBiomeTree(ftctx, tx + ox, farTreeBaseY, thgt, th, c, rng, tscale);
      });
    }
    // Atmospheric perspective veil + optical distance blur (1.6px)
    ftctx.save();
    ftctx.globalCompositeOperation = 'source-atop';
    ftctx.fillStyle = `rgba(${treeHazeRgb},0.42)`;
    ftctx.fillRect(0, 0, farTreeW, farTreeH);
    ftctx.restore();
    const farTreeStrip = bakeSoftDofCanvas(rawFarTreeStrip, 1.6, true);
    disposeCanvas(rawFarTreeStrip);

    // =========================================================================
    // 2. PRE-BAKED MIDGROUND RUINED COLONNADE (1440 x 260)
    // Open-air spaced pillars & hanging censers (NO continuous horizontal wall!)
    // so pits & terrain elevation read cleanly and >85% of scene stays open.
    // =========================================================================
    const midW = 1440;
    const midH = 260;
    const [rawMidStrip, mctx] = createCanvas(midW, midH);
    const midGroundY = midH - 14;

    const midSlots = [210, 940];
    for (let i = 0; i < midSlots.length; i++) {
      const sx = midSlots[i];
      drawWrapped(midW, (ox) => {
        // Slender weathered Persian column & broken drum pair
        drawSculptedColumn(mctx, sx + ox, 62 + i * 28, midGroundY + 8, 22, th, c, rng, i === 1);
        // Distant low broken stone pier
        drawSculptedColumn(mctx, sx + 360 + ox, 156, midGroundY + 8, 16, th, c, rng, true);
      });
    }
    // Gentle atmospheric veil + 2.0px optical depth-of-field blur
    mctx.save();
    mctx.globalCompositeOperation = 'source-atop';
    mctx.fillStyle = `rgba(${treeHazeRgb},0.34)`;
    mctx.fillRect(0, 0, midW, midH);
    mctx.restore();
    const midgroundStrip = bakeSoftDofCanvas(rawMidStrip, 2.0, true);
    disposeCanvas(rawMidStrip);

    // =========================================================================
    // 3. LOST-CROWN OUT-OF-FOCUS PERIPHERAL FOREGROUND STAMPS
    // Strictly edge/ground-anchored, pre-blurred (3.4px lens bokeh), compact,
    // and never placed continuously over chasms!
    // =========================================================================
    const stamps: ForegroundStampAsset[] = [];

    // STAMP A: Out-of-Focus Broken Column Corner & Windswept Reeds (156 x 114)
    {
      const sw = 156;
      const sh = 114;
      const [raw, sctx] = createCanvas(sw, sh);
      const cx = sw * 0.44;
      drawSculptedColumn(sctx, cx, 34, sh - 6, 22, th, c, rng, true);
      paintForegroundReeds(sctx, cx + 24, sh - 4, 42, 48, c, rng, 9);

      // Subtle wrought iron lantern hook on low broken pier
      const lx = cx + 22;
      const ly = 56;
      sctx.strokeStyle = c.stoneDark;
      sctx.lineWidth = 2.6;
      sctx.beginPath();
      sctx.moveTo(cx + 10, 48);
      sctx.quadraticCurveTo(lx, 44, lx, ly);
      sctx.stroke();
      sctx.fillStyle = c.accentGold;
      sctx.fillRect(lx - 5, ly, 10, 11);
      sctx.fillStyle = '#fff3be';
      sctx.fillRect(lx - 2.5, ly + 2.5, 5, 6);

      // Darken slightly into camera-near silhouette & apply 3.4px DOF lens blur
      sctx.save();
      sctx.globalCompositeOperation = 'source-atop';
      sctx.fillStyle = 'rgba(8,4,16,0.38)';
      sctx.fillRect(0, 0, sw, sh);
      sctx.restore();

      stamps.push({
        canvas: bakeSoftDofCanvas(raw, 3.4, false),
        width: sw,
        height: sh,
        lanternAnchor: { x: lx, y: ly + 5 },
      });
    }

    // STAMP B: Low Carved Stone Corner Plinth & Smoldering Brazier (144 x 102)
    {
      const sw = 144;
      const sh = 102;
      const [raw, sctx] = createCanvas(sw, sh);
      const cx = sw * 0.5;
      const pg = sctx.createLinearGradient(cx - 22, 0, cx + 22, 0);
      pg.addColorStop(0, c.stoneRim);
      pg.addColorStop(0.24, c.stoneLight);
      pg.addColorStop(0.7, c.stoneMid);
      pg.addColorStop(1, c.stoneDark);
      sctx.fillStyle = pg;
      sctx.fillRect(cx - 20, 40, 40, sh - 40);
      sctx.fillStyle = c.stoneLight;
      sctx.fillRect(cx - 26, 33, 52, 8);
      paintStoneWeave(sctx, cx - 20, 44, 40, sh - 44, c, rng, 2, 2);

      // Bronze brazier bowl
      sctx.fillStyle = c.accentGold;
      sctx.beginPath();
      sctx.arc(cx, 25, 11, 0, Math.PI);
      sctx.fill();
      sctx.fillStyle = '#fff3be';
      sctx.beginPath();
      sctx.arc(cx, 22, 5, 0, Math.PI * 2);
      sctx.fill();
      paintForegroundReeds(sctx, cx - 28, sh - 4, 24, 34, c, rng, 6);

      sctx.save();
      sctx.globalCompositeOperation = 'source-atop';
      sctx.fillStyle = 'rgba(8,4,16,0.36)';
      sctx.fillRect(0, 0, sw, sh);
      sctx.restore();

      stamps.push({
        canvas: bakeSoftDofCanvas(raw, 3.4, false),
        width: sw,
        height: sh,
        lanternAnchor: { x: cx, y: 20 },
      });
    }

    // STAMP C: Foreground Botanical Outcrop, Gnarled Root & Stone Edge (162 x 106)
    {
      const sw = 162;
      const sh = 106;
      const [raw, sctx] = createCanvas(sw, sh);
      const cx = sw * 0.5;
      sctx.fillStyle = c.stoneDark;
      sctx.beginPath();
      sctx.moveTo(cx - 48, sh);
      sctx.lineTo(cx - 34, 48);
      sctx.lineTo(cx + 12, 42);
      sctx.lineTo(cx + 46, sh);
      sctx.closePath();
      sctx.fill();
      paintLeafCluster(sctx, cx - 4, 38, 36, 18, c, rng, 18, th === 1, th === 0 || th === 5 || th === 2);
      paintForegroundReeds(sctx, cx + 18, sh - 2, 46, 54, c, rng, 10);

      sctx.save();
      sctx.globalCompositeOperation = 'source-atop';
      sctx.fillStyle = 'rgba(8,4,16,0.42)';
      sctx.fillRect(0, 0, sw, sh);
      sctx.restore();

      stamps.push({
        canvas: bakeSoftDofCanvas(raw, 1.6, false),
        width: sw,
        height: sh,
        swayable: true,
      });
      disposeCanvas(raw);
    }

    // =========================================================================
    // 4. SLIM BLURRED UPPER ARCHWAY CORBELS & HANGING FOLIAGE (960 x 62)
    // =========================================================================
    const canW = 960;
    const canH = 62;
    const [rawCanopyStrip, cctx] = createCanvas(canW, canH);
    for (let x = 160; x < canW; x += 320) {
      drawWrapped(canW, (ox) => {
        const px = x + ox;
        if (th === 0 || th === 5 || th === 6) {
          cctx.fillStyle = c.stoneDark;
          cctx.fillRect(px - 24, 0, 48, 16);
          cctx.fillStyle = c.stoneMid;
          cctx.fillRect(px - 30, 14, 60, 7);
          cctx.fillStyle = c.accentGold;
          cctx.fillRect(px - 30, 19, 60, 2);
          paintLeafCluster(cctx, px + 54, 8, 38, 14, c, rng, 16, false, th !== 6);
        } else if (th === 1) {
          cctx.fillStyle = c.stoneDark;
          cctx.beginPath();
          cctx.moveTo(px - 44, 0);
          cctx.lineTo(px + 44, 0);
          cctx.lineTo(px + 26, 14);
          cctx.lineTo(px - 24, 12);
          cctx.closePath();
          cctx.fill();
          for (let ic = -1; ic <= 1; ic++) {
            const ix = px + ic * 14;
            const ih = 15 + (ic === 0 ? 10 : 0);
            cctx.fillStyle = '#bfefff';
            cctx.beginPath();
            cctx.moveTo(ix - 3.5, 11);
            cctx.lineTo(ix, 11 + ih);
            cctx.lineTo(ix + 3.5, 11);
            cctx.closePath();
            cctx.fill();
          }
        } else if (th === 2 || th === 3) {
          paintLeafCluster(cctx, px, 7, 56, 17, c, rng, 20, false, th === 2);
          cctx.strokeStyle = c.leafMid;
          cctx.lineWidth = 2;
          cctx.beginPath();
          cctx.moveTo(px - 16, 15);
          cctx.quadraticCurveTo(px - 10, 32, px - 16, 44);
          cctx.stroke();
        } else {
          cctx.fillStyle = c.stoneDark;
          cctx.beginPath();
          cctx.moveTo(px - 38, 0);
          cctx.lineTo(px - 16, 24);
          cctx.lineTo(px + 4, 11);
          cctx.lineTo(px + 20, 28);
          cctx.lineTo(px + 38, 0);
          cctx.closePath();
          cctx.fill();
        }
      });
    }
    const canopyStrip = bakeSoftDofCanvas(rawCanopyStrip, 3.0, true);
    disposeCanvas(rawCanopyStrip);

    return {
      farTreeStrip,
      farTreeW,
      farTreeH,
      midgroundStrip,
      midgroundW: midW,
      midgroundH: midH,
      stamps,
      canopyStrip,
      canopyW: canW,
      canopyH: canH,
      colors: c,
    };
  }
}

export const foregroundArtCache = new ForegroundArtCache();
