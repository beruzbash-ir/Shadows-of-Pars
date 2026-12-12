import { GY, H, W, getGroundYAt, hasWalkableGroundAt } from './levels';

export interface BiomeArtSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
}

export interface LevelArtAvoidZone {
  x: number;
  pad: number;
  y?: number;
}

export type LevelArtPlacementLayer = 'back' | 'mid' | 'overhang';

export interface LevelArtPropInstance {
  spriteKey: string;
  x: number;
  y: number;
  scale: number;
  alpha: number;
  flipX: boolean;
  swayAmp: number;
  swayFreq: number;
  seed: number;
  layer: LevelArtPlacementLayer;
}

export interface BiomeArtBundle {
  biomeIndex: number;
  sprites: Record<string, BiomeArtSprite>;
}

const MAX_CACHED_BIOMES = 3;

function createRng(seedInit: number): () => number {
  let s = (seedInit >>> 0) || 1337;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeSpriteCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Failed to create LevelArt offscreen 2D context');
  return [c, ctx];
}

function disposeSpriteCanvas(c: HTMLCanvasElement): void {
  c.width = 0;
  c.height = 0;
}

function drawPersianRosette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  petals: number,
  petalCol: string,
  centerCol: string,
  strokeCol: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < petals; i++) {
    const ang = (i / petals) * Math.PI * 2;
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = petalCol;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(outerR * 0.42, -outerR * 0.34, outerR, 0);
    ctx.quadraticCurveTo(outerR * 0.42, outerR * 0.34, 0, 0);
    ctx.fill();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = centerCol;
  ctx.beginPath();
  ctx.arc(0, 0, outerR * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawTwinBullColumnSprite(
  w: number,
  h: number,
  opts: {
    dark: string;
    mid: string;
    light: string;
    collar: string;
    gold: string;
    broken?: boolean;
  }
): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const cx = w * 0.5;
  const shaftW = Math.round(w * 0.4);
  const left = cx - shaftW * 0.5;
  const baseY = h - 4;
  const plinthTop = baseY - 20;
  const capY = opts.broken ? Math.round(h * 0.42) : 52;

  // Stepped Achaemenid bell-shaped & square torus plinth
  ctx.fillStyle = opts.dark;
  ctx.fillRect(cx - shaftW * 0.95, baseY - 9, shaftW * 1.9, 9);
  ctx.fillStyle = opts.mid;
  ctx.fillRect(cx - shaftW * 0.78, plinthTop, shaftW * 1.56, 11);
  ctx.fillStyle = opts.gold;
  ctx.fillRect(cx - shaftW * 0.78, plinthTop, shaftW * 1.56, 2);

  // Cylindrical fluted shaft
  const sg = ctx.createLinearGradient(left, 0, left + shaftW, 0);
  sg.addColorStop(0, opts.dark);
  sg.addColorStop(0.28, opts.light);
  sg.addColorStop(0.68, opts.mid);
  sg.addColorStop(1, opts.dark);
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(left, plinthTop);
  if (opts.broken) {
    ctx.lineTo(left, capY + 8);
    ctx.lineTo(left + shaftW * 0.25, capY - 12);
    ctx.lineTo(left + shaftW * 0.54, capY + 5);
    ctx.lineTo(left + shaftW * 0.82, capY - 8);
    ctx.lineTo(left + shaftW, capY + 10);
  } else {
    ctx.lineTo(left, capY);
    ctx.lineTo(left + shaftW, capY);
  }
  ctx.lineTo(left + shaftW, plinthTop);
  ctx.closePath();
  ctx.fill();

  // Deep vertical flutes
  ctx.strokeStyle = 'rgba(14,6,20,0.42)';
  ctx.lineWidth = 1.6;
  for (let fx = 6; fx < shaftW - 4; fx += 6.5) {
    ctx.beginPath();
    ctx.moveTo(left + fx, plinthTop - 2);
    ctx.lineTo(left + fx, capY + (opts.broken ? 12 : 4));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,236,192,0.16)';
    ctx.beginPath();
    ctx.moveTo(left + fx + 1.5, plinthTop - 2);
    ctx.lineTo(left + fx + 1.5, capY + (opts.broken ? 12 : 4));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(14,6,20,0.42)';
  }

  if (!opts.broken) {
    // Volute lotus scroll collar
    ctx.fillStyle = opts.collar;
    ctx.fillRect(cx - shaftW * 0.62, capY - 9, shaftW * 1.24, 9);
    ctx.fillStyle = opts.gold;
    ctx.fillRect(cx - shaftW * 0.68, capY - 12, shaftW * 1.36, 3);

    // Double-volute saddle
    ctx.fillStyle = opts.mid;
    ctx.fillRect(cx - shaftW * 0.72, capY - 22, shaftW * 1.44, 10);
    for (const dir of [-1, 1]) {
      ctx.fillStyle = opts.light;
      ctx.beginPath();
      ctx.arc(cx + dir * shaftW * 0.7, capY - 17, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = opts.gold;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Sculpted Twin-Bull Protome Capital
    const bullY = capY - 28;
    for (const dir of [-1, 1]) {
      ctx.fillStyle = opts.mid;
      ctx.beginPath();
      ctx.ellipse(cx + dir * shaftW * 0.66, bullY, 15, 10, dir * -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = opts.light;
      ctx.beginPath();
      ctx.ellipse(cx + dir * shaftW * 0.88, bullY + 2, 8, 6, dir * 0.3, 0, Math.PI * 2);
      ctx.fill();
      // Curved bull horns
      ctx.strokeStyle = opts.gold;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(cx + dir * shaftW * 0.78, bullY - 6);
      ctx.quadraticCurveTo(cx + dir * shaftW * 0.96, bullY - 18, cx + dir * shaftW * 0.74, bullY - 22);
      ctx.stroke();
      // Folded foreleg relief under bull chest
      ctx.fillStyle = opts.dark;
      ctx.beginPath();
      ctx.arc(cx + dir * shaftW * 0.56, bullY + 9, 5, 0, Math.PI);
      ctx.fill();
    }
    // Abacus beam block
    ctx.fillStyle = opts.dark;
    ctx.fillRect(cx - shaftW * 0.56, bullY - 14, shaftW * 1.12, 8);
    ctx.fillStyle = opts.gold;
    ctx.fillRect(cx - shaftW * 0.56, bullY - 15, shaftW * 1.12, 2);
  } else {
    // Fallen drum beside broken shaft
    ctx.save();
    ctx.translate(cx + shaftW * 0.96, baseY - 10);
    ctx.rotate(0.24);
    ctx.fillStyle = opts.mid;
    ctx.fillRect(-14, -10, 28, 20);
    ctx.fillStyle = opts.light;
    ctx.beginPath();
    ctx.ellipse(-14, 0, 5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawAchaemenidReliefPanelSprite(
  w: number,
  h: number,
  variant: 'faravahar' | 'immortals' | 'median'
): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const cx = w * 0.5;
  const cy = h * 0.52;

  // Carved stone slab base with stepped bevel
  const slabG = ctx.createLinearGradient(0, 0, 0, h);
  if (variant === 'median') {
    slabG.addColorStop(0, '#5a3a7a');
    slabG.addColorStop(0.5, '#3b2458');
    slabG.addColorStop(1, '#221336');
  } else {
    slabG.addColorStop(0, '#8d6844');
    slabG.addColorStop(0.5, '#5a3d2a');
    slabG.addColorStop(1, '#332018');
  }
  ctx.fillStyle = slabG;
  ctx.fillRect(4, 6, w - 8, h - 8);

  // Inner recessed bas-relief frame
  ctx.fillStyle = 'rgba(18,8,20,0.42)';
  ctx.fillRect(12, 16, w - 24, h - 26);
  ctx.strokeStyle = variant === 'median' ? '#cf9cff' : '#ecc167';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 16, w - 24, h - 26);

  // Top lotus rosette frieze
  const rosetteStep = 24;
  for (let rx = 24; rx <= w - 24; rx += rosetteStep) {
    drawPersianRosette(
      ctx,
      rx,
      11,
      6.5,
      8,
      variant === 'median' ? '#c89bff' : '#f2c76e',
      variant === 'median' ? '#58e8df' : '#9c2c3c',
      'rgba(24,10,16,0.65)'
    );
  }

  if (variant === 'faravahar' || variant === 'median') {
    const reliefCol = variant === 'median' ? '#e1c2ff' : '#e6be74';
    const reliefDark = variant === 'median' ? '#6d459e' : '#735032';

    // Winged Faravahar emblem etched in high relief
    ctx.save();
    ctx.translate(cx, cy);
    for (const dir of [-1, 1]) {
      // Three-tiered spread falcon wings
      for (let tier = 0; tier < 3; tier++) {
        ctx.fillStyle = tier === 0 ? reliefCol : reliefDark;
        ctx.beginPath();
        ctx.moveTo(dir * 12, -8 + tier * 5);
        ctx.quadraticCurveTo(dir * (38 - tier * 4), -16 + tier * 6, dir * (56 - tier * 7), -12 + tier * 8);
        ctx.lineTo(dir * (48 - tier * 7), -4 + tier * 8);
        ctx.quadraticCurveTo(dir * 26, -4 + tier * 6, dir * 12, -2 + tier * 5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(20,10,18,0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      // Curved scroll tendrils underneath wings
      ctx.strokeStyle = reliefCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(dir * 10, 10);
      ctx.quadraticCurveTo(dir * 22, 24, dir * 32, 18);
      ctx.stroke();
    }
    // Tail feather fan
    ctx.fillStyle = reliefCol;
    ctx.beginPath();
    ctx.moveTo(-11, 8);
    ctx.lineTo(11, 8);
    ctx.lineTo(17, 26);
    ctx.lineTo(-17, 26);
    ctx.closePath();
    ctx.fill();

    // Central covenant ring & figure bust
    ctx.strokeStyle = reliefCol;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 2, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = reliefCol;
    ctx.fillRect(-5, -16, 10, 14);
    ctx.beginPath();
    ctx.arc(0, -21, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-6, -28, 12, 5);
    ctx.restore();
  } else {
    // Immortal spearmen bas-relief silhouettes standing in procession
    const reliefCol = '#deb46c';
    const positions = [cx - 28, cx, cx + 28];
    for (let i = 0; i < positions.length; i++) {
      const ix = positions[i];
      const by = h - 18;
      ctx.fillStyle = reliefCol;
      // Pleated Persian robe
      ctx.beginPath();
      ctx.moveTo(ix - 8, by);
      ctx.lineTo(ix - 6, by - 38);
      ctx.lineTo(ix + 6, by - 38);
      ctx.lineTo(ix + 8, by);
      ctx.closePath();
      ctx.fill();
      // Fluted tiara & bearded profile
      ctx.beginPath();
      ctx.arc(ix, by - 45, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(ix - 5, by - 54, 10, 7);
      // Tall ceremonial spear with apple butt
      ctx.strokeStyle = '#f4d38c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ix + 10, by - 2);
      ctx.lineTo(ix + 10, by - 58);
      ctx.stroke();
      ctx.fillStyle = '#f4d38c';
      ctx.beginPath();
      ctx.arc(ix + 10, by - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sunlit top bevel lip
  ctx.fillStyle = 'rgba(255,240,196,0.32)';
  ctx.fillRect(4, 6, w - 8, 4);

  return { canvas, width: w, height: h, anchorX: cx, anchorY: h - 2 };
}

function drawHyrcanianTrunkSprite(w: number, h: number, seed: number, withBoughs: boolean): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const rng = createRng(seed);
  const cx = w * 0.5;
  const baseY = h - 4;
  const trunkW = withBoughs ? 42 : 34;

  // Flared gnarled buttress roots gripping the earth
  ctx.fillStyle = '#24150d';
  ctx.beginPath();
  ctx.moveTo(cx - trunkW * 1.25, baseY);
  ctx.quadraticCurveTo(cx - trunkW * 0.55, baseY - 34, cx - trunkW * 0.45, 34);
  ctx.lineTo(cx + trunkW * 0.45, 34);
  ctx.quadraticCurveTo(cx + trunkW * 0.55, baseY - 34, cx + trunkW * 1.25, baseY);
  ctx.closePath();
  ctx.fill();

  // Warm cylindrical bark shading
  const bg = ctx.createLinearGradient(cx - trunkW * 0.6, 0, cx + trunkW * 0.6, 0);
  bg.addColorStop(0, '#1f120b');
  bg.addColorStop(0.32, '#5a3a24');
  bg.addColorStop(0.66, '#3a2416');
  bg.addColorStop(1, '#1a0f09');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(cx - trunkW * 0.96, baseY);
  ctx.quadraticCurveTo(cx - trunkW * 0.48, baseY - 46, cx - trunkW * 0.44, 24);
  ctx.lineTo(cx + trunkW * 0.44, 24);
  ctx.quadraticCurveTo(cx + trunkW * 0.48, baseY - 46, cx + trunkW * 0.96, baseY);
  ctx.closePath();
  ctx.fill();

  // Longitudinal bark ridges & knots
  ctx.strokeStyle = 'rgba(15,8,5,0.52)';
  ctx.lineWidth = 1.8;
  for (let b = -2; b <= 2; b++) {
    const bx = cx + b * 6.5;
    ctx.beginPath();
    ctx.moveTo(bx - b * 2, baseY - 6);
    ctx.bezierCurveTo(bx + (rng() - 0.5) * 8, baseY * 0.66, bx + (rng() - 0.5) * 8, baseY * 0.33, bx, 28);
    ctx.stroke();
  }

  // Moss patches clinging to damp trunk side
  ctx.fillStyle = 'rgba(72,140,66,0.72)';
  for (let m = 0; m < 6; m++) {
    const my = 48 + rng() * (baseY - 70);
    const mx = cx - trunkW * 0.35 + rng() * (trunkW * 0.45);
    ctx.beginPath();
    ctx.ellipse(mx, my, 6 + rng() * 5, 10 + rng() * 12, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (withBoughs) {
    // Sweeping upper tree branches
    for (const dir of [-1, 1]) {
      ctx.strokeStyle = '#332014';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, 66);
      ctx.quadraticCurveTo(cx + dir * (w * 0.24), 48, cx + dir * (w * 0.44), 26);
      ctx.stroke();

      ctx.strokeStyle = '#68472e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, 62);
      ctx.quadraticCurveTo(cx + dir * (w * 0.24), 44, cx + dir * (w * 0.42), 23);
      ctx.stroke();
    }

    // Dappled multi-pass botanical canopy leaf clusters
    const clusters = [
      { x: cx - w * 0.28, y: 34, rx: 46, ry: 22 },
      { x: cx + w * 0.28, y: 34, rx: 46, ry: 22 },
      { x: cx, y: 24, rx: 58, ry: 26 },
    ];
    for (const cl of clusters) {
      for (let i = 0; i < 24; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng());
        const lx = cl.x + Math.cos(ang) * cl.rx * rad;
        const ly = cl.y + Math.sin(ang) * cl.ry * rad;
        ctx.fillStyle = ly < cl.y - 6 ? '#60a84e' : ly > cl.y + 5 ? '#153b1e' : '#2b6b33';
        ctx.beginPath();
        ctx.ellipse(lx, ly, 7 + rng() * 6, 4 + rng() * 4, ang, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Rope-like hanging lianas & creepers cascading off the branches
    const vineXs = [cx - w * 0.34, cx - w * 0.16, cx + w * 0.2, cx + w * 0.37];
    for (let vi = 0; vi < vineXs.length; vi++) {
      const vx = vineXs[vi];
      const vLen = 54 + rng() * 62;
      ctx.strokeStyle = '#2d592c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(vx, 42);
      ctx.quadraticCurveTo(vx + (vi % 2 === 0 ? 7 : -7), 42 + vLen * 0.5, vx, 42 + vLen);
      ctx.stroke();
      for (let ly = 54; ly < 42 + vLen; ly += 15) {
        const side = Math.floor(ly) % 2 === 0 ? 1 : -1;
        ctx.fillStyle = '#4e9643';
        ctx.beginPath();
        ctx.ellipse(vx + side * 4, ly, 4.5, 2.3, side * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawHyrcanianFernSprite(w: number, h: number, seed: number): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const rng = createRng(seed);
  const cx = w * 0.5;
  const baseY = h - 3;

  // Mossy root mound
  ctx.fillStyle = '#1f3622';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 6, w * 0.38, 12, 0, Math.PI, 0);
  ctx.fill();

  // Arched fern fronds fanning outward
  const frondCount = 9;
  for (let i = 0; i < frondCount; i++) {
    const t = i / (frondCount - 1) - 0.5;
    const tipX = cx + t * (w * 0.84);
    const tipY = baseY - (26 + (1 - Math.abs(t) * 1.3) * (h * 0.48)) + rng() * 6;
    ctx.strokeStyle = i % 2 === 0 ? '#3f853b' : '#265929';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + t * 14, baseY - 4);
    ctx.quadraticCurveTo(cx + t * w * 0.45, tipY - 8, tipX, tipY);
    ctx.stroke();
    // Tiny leaflets along frond
    for (let s = 0.25; s <= 0.9; s += 0.16) {
      const fx = cx + t * 14 + (tipX - (cx + t * 14)) * s;
      const fy = baseY - 4 + (tipY - (baseY - 4)) * s - Math.sin(s * Math.PI) * 7;
      ctx.fillStyle = s > 0.65 ? '#82c860' : '#3a7a38';
      ctx.beginPath();
      ctx.ellipse(fx, fy, 4.2, 2.1, t * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawLutSandDuneSprite(w: number, h: number, seed: number): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const cx = w * 0.5;
  const baseY = h - 2;
  const peakX = cx + (seed % 2 === 0 ? -w * 0.08 : w * 0.08);
  const peakY = 12;

  // Windward golden-lit dune slope
  const duneG = ctx.createLinearGradient(0, peakY, w, baseY);
  duneG.addColorStop(0, '#f4c275');
  duneG.addColorStop(0.55, '#d69044');
  duneG.addColorStop(1, '#8c4c1f');
  ctx.fillStyle = duneG;
  ctx.beginPath();
  ctx.moveTo(4, baseY);
  ctx.quadraticCurveTo(peakX * 0.55, baseY - h * 0.42, peakX, peakY);
  ctx.quadraticCurveTo(peakX + (w - peakX) * 0.42, baseY - h * 0.55, w - 4, baseY);
  ctx.closePath();
  ctx.fill();

  // Sharp wind-carved S-curve slipface shadow dividing sunlit & shaded faces
  const shadowG = ctx.createLinearGradient(peakX, peakY, w, baseY);
  shadowG.addColorStop(0, '#9e5725');
  shadowG.addColorStop(0.55, '#6a3113');
  shadowG.addColorStop(1, 'rgba(54,22,8,0.85)');
  ctx.fillStyle = shadowG;
  ctx.beginPath();
  ctx.moveTo(peakX, peakY);
  ctx.bezierCurveTo(peakX + 18, baseY * 0.48, peakX - 6, baseY * 0.72, cx + 16, baseY);
  ctx.lineTo(w - 4, baseY);
  ctx.quadraticCurveTo(peakX + (w - peakX) * 0.42, baseY - h * 0.55, peakX, peakY);
  ctx.closePath();
  ctx.fill();

  // Crisp crest rim highlight
  ctx.strokeStyle = 'rgba(255,235,175,0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(peakX, peakY);
  ctx.bezierCurveTo(peakX + 18, baseY * 0.48, peakX - 6, baseY * 0.72, cx + 16, baseY);
  ctx.stroke();

  // Subtle wind-blown sand ripples
  ctx.strokeStyle = 'rgba(255,222,158,0.24)';
  ctx.lineWidth = 1.2;
  for (let ry = peakY + 22; ry < baseY - 8; ry += 12) {
    ctx.beginPath();
    ctx.moveTo(22, ry);
    ctx.quadraticCurveTo(peakX * 0.65, ry - 4, peakX - 10, ry + 2);
    ctx.stroke();
  }

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawLutKalutRockSprite(w: number, h: number, seed: number): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const rng = createRng(seed);
  const cx = w * 0.5;
  const baseY = h - 3;

  // Stratified Kalut sandstone rock spire & flanking desert boulders
  const rockG = ctx.createLinearGradient(0, 8, w, baseY);
  rockG.addColorStop(0, '#dba05c');
  rockG.addColorStop(0.45, '#a86430');
  rockG.addColorStop(1, '#582912');

  ctx.fillStyle = rockG;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.42, baseY);
  ctx.lineTo(cx - w * 0.34, h * 0.52);
  ctx.lineTo(cx - w * 0.22, h * 0.34);
  ctx.lineTo(cx - w * 0.14, 12);
  ctx.lineTo(cx + w * 0.08, 8);
  ctx.lineTo(cx + w * 0.22, h * 0.28);
  ctx.lineTo(cx + w * 0.32, h * 0.55);
  ctx.lineTo(cx + w * 0.44, baseY);
  ctx.closePath();
  ctx.fill();

  // Sunlit left rock face highlight
  ctx.fillStyle = 'rgba(255,216,144,0.34)';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.42, baseY);
  ctx.lineTo(cx - w * 0.34, h * 0.52);
  ctx.lineTo(cx - w * 0.14, 12);
  ctx.lineTo(cx - w * 0.02, 16);
  ctx.lineTo(cx - w * 0.1, baseY);
  ctx.closePath();
  ctx.fill();

  // Wind-carved horizontal sandstone strata grooves
  for (let sy = 26; sy < baseY - 10; sy += 14) {
    const t = sy / baseY;
    const span = w * (0.2 + t * 0.56);
    ctx.strokeStyle = sy % 28 === 0 ? 'rgba(62,24,10,0.45)' : 'rgba(255,216,154,0.26)';
    ctx.lineWidth = 1.6 + rng();
    ctx.beginPath();
    ctx.moveTo(cx - span * 0.5, sy);
    ctx.lineTo(cx + span * 0.5, sy + (rng() - 0.5) * 3);
    ctx.stroke();
  }

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawAlborzIceMonolithSprite(w: number, h: number): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const cx = w * 0.5;
  const baseY = h - 3;

  const g = ctx.createLinearGradient(0, 6, w, baseY);
  g.addColorStop(0, '#eefaff');
  g.addColorStop(0.45, '#72c4ec');
  g.addColorStop(1, '#1d3c6e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.38, baseY);
  ctx.lineTo(cx - w * 0.28, h * 0.45);
  ctx.lineTo(cx - w * 0.04, 8);
  ctx.lineTo(cx + w * 0.24, h * 0.36);
  ctx.lineTo(cx + w * 0.38, baseY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(240,252,255,0.46)';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.38, baseY);
  ctx.lineTo(cx - w * 0.04, 8);
  ctx.lineTo(cx + 2, h * 0.58);
  ctx.lineTo(cx - w * 0.14, baseY);
  ctx.closePath();
  ctx.fill();

  // Luminous turquoise & gold covenant halo
  ctx.strokeStyle = 'rgba(225,248,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawAlborzSnowyRockSprite(w: number, h: number, seed: number): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const rng = createRng(seed);
  const cx = w * 0.5;
  const baseY = h - 3;

  // Multi-tiered granite crag body
  const rockG = ctx.createLinearGradient(0, 12, w, baseY);
  rockG.addColorStop(0, '#6a7f9e');
  rockG.addColorStop(0.5, '#3b4e6e');
  rockG.addColorStop(1, '#1d283f');
  ctx.fillStyle = rockG;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.44, baseY);
  ctx.lineTo(cx - w * 0.36, h * 0.54);
  ctx.lineTo(cx - w * 0.14, 16);
  ctx.lineTo(cx + w * 0.08, 10);
  ctx.lineTo(cx + w * 0.28, h * 0.38);
  ctx.lineTo(cx + w * 0.44, h * 0.64);
  ctx.lineTo(cx + w * 0.46, baseY);
  ctx.closePath();
  ctx.fill();

  // Dark facet shading on right slope
  ctx.fillStyle = 'rgba(14,22,40,0.45)';
  ctx.beginPath();
  ctx.moveTo(cx + w * 0.08, 10);
  ctx.lineTo(cx + w * 0.28, h * 0.38);
  ctx.lineTo(cx + w * 0.46, baseY);
  ctx.lineTo(cx + w * 0.04, baseY);
  ctx.closePath();
  ctx.fill();

  // Thick sunlit snow cap & drifted snow ledges
  const snowG = ctx.createLinearGradient(0, 8, 0, h * 0.58);
  snowG.addColorStop(0, '#ffffff');
  snowG.addColorStop(0.65, '#ddf2ff');
  snowG.addColorStop(1, '#9cc7e8');
  ctx.fillStyle = snowG;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.34, h * 0.48);
  ctx.lineTo(cx - w * 0.14, 16);
  ctx.lineTo(cx + w * 0.08, 10);
  ctx.lineTo(cx + w * 0.28, h * 0.38);
  ctx.quadraticCurveTo(cx + w * 0.16, h * 0.46, cx + w * 0.06, h * 0.34);
  ctx.quadraticCurveTo(cx - w * 0.06, h * 0.5, cx - w * 0.2, h * 0.39);
  ctx.quadraticCurveTo(cx - w * 0.28, h * 0.54, cx - w * 0.34, h * 0.48);
  ctx.closePath();
  ctx.fill();

  // Subtle base snow drift & hanging icicle tips
  ctx.fillStyle = '#cbe8fa';
  ctx.beginPath();
  ctx.ellipse(cx - w * 0.12, baseY - 4, w * 0.34, 8, 0, Math.PI, 0);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    const ix = cx - w * 0.18 + i * (w * 0.12) + (rng() - 0.5) * 4;
    const iy = h * 0.39 + (i % 2) * 5;
    ctx.fillStyle = '#dff6ff';
    ctx.beginPath();
    ctx.moveTo(ix - 3, iy);
    ctx.lineTo(ix + 3, iy);
    ctx.lineTo(ix, iy + 9 + rng() * 5);
    ctx.closePath();
    ctx.fill();
  }

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawHyrcanianBushSprite(w: number, h: number, seed: number): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const rng = createRng(seed);
  const cx = w * 0.5;
  const baseY = h - 3;

  // Woody base stems
  ctx.strokeStyle = '#332014';
  ctx.lineWidth = 3;
  for (const dir of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + dir * 6, baseY);
    ctx.quadraticCurveTo(cx + dir * 12, baseY - 14, cx + dir * 20, baseY - 28);
    ctx.stroke();
  }

  // Layered lush forest shrub lobes
  const lobes = [
    { x: cx - w * 0.2, y: baseY - 22, rx: 24, ry: 18, c: '#1b4722' },
    { x: cx + w * 0.2, y: baseY - 20, rx: 23, ry: 17, c: '#1f5226' },
    { x: cx, y: baseY - 30, rx: 28, ry: 22, c: '#296830' },
    { x: cx - w * 0.1, y: baseY - 34, rx: 20, ry: 15, c: '#418a3f' },
    { x: cx + w * 0.12, y: baseY - 28, rx: 18, ry: 14, c: '#54a24a' },
  ];
  for (const lb of lobes) {
    ctx.fillStyle = lb.c;
    ctx.beginPath();
    ctx.ellipse(lb.x, lb.y, lb.rx, lb.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp sunlit leaf flecks & wild forest blossoms
  for (let i = 0; i < 18; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng());
    const lx = cx + Math.cos(ang) * (w * 0.34) * rad;
    const ly = baseY - 26 + Math.sin(ang) * (h * 0.34) * rad;
    ctx.fillStyle = i % 5 === 0 ? '#d84a42' : i % 2 === 0 ? '#74bf5a' : '#2e7234';
    ctx.beginPath();
    ctx.arc(lx, ly, i % 5 === 0 ? 2.4 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawLutPalmTreeSprite(w: number, h: number, seed: number): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const cx = w * 0.5;
  const baseY = h - 3;
  const curveDir = seed % 2 === 0 ? 1 : -1;
  const crownX = cx + curveDir * 16;
  const crownY = 44;

  // Curved segmented date-palm trunk
  const segments = 14;
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    const x0 = cx + curveDir * Math.sin(t0 * Math.PI * 0.55) * 18;
    const y0 = baseY - t0 * (baseY - crownY);
    const x1 = cx + curveDir * Math.sin(t1 * Math.PI * 0.55) * 18;
    const y1 = baseY - t1 * (baseY - crownY);
    const halfW = 10 - t0 * 4.5;

    ctx.fillStyle = i % 2 === 0 ? '#784826' : '#5e3418';
    ctx.beginPath();
    ctx.moveTo(x0 - halfW, y0);
    ctx.lineTo(x1 - halfW * 0.92, y1);
    ctx.lineTo(x1 + halfW * 0.92, y1);
    ctx.lineTo(x0 + halfW, y0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,204,132,0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Hanging golden date clusters under crown
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#c87e22';
    ctx.beginPath();
    ctx.ellipse(crownX + side * 9, crownY + 12, 5, 8, side * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sweeping arched pinnate date palm fronds
  const frondAngles = [-2.55, -2.05, -1.55, -0.95, -0.45, 0.25];
  for (let fi = 0; fi < frondAngles.length; fi++) {
    const a = frondAngles[fi];
    const len = 46 + (fi % 2) * 10;
    const ex = crownX + Math.cos(a) * len;
    const ey = crownY + Math.sin(a) * len + 18;
    const ctrlX = crownX + Math.cos(a) * (len * 0.58);
    const ctrlY = crownY + Math.sin(a) * (len * 0.58) - 10;

    ctx.strokeStyle = fi % 2 === 0 ? '#467a32' : '#5e963d';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(crownX, crownY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
    ctx.stroke();

    // Pinnate leaflets along stem
    for (let s = 0.2; s <= 0.95; s += 0.11) {
      const lx = (1 - s) * (1 - s) * crownX + 2 * (1 - s) * s * ctrlX + s * s * ex;
      const ly = (1 - s) * (1 - s) * crownY + 2 * (1 - s) * s * ctrlY + s * s * ey;
      ctx.fillStyle = s > 0.6 ? '#76b04a' : '#3d6e2c';
      ctx.beginPath();
      ctx.ellipse(lx, ly + 4, 2.2, 7.5 * (1 - s * 0.3), a + 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawLutDesertReedsSprite(w: number, h: number, seed: number): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const rng = createRng(seed);
  const cx = w * 0.5;
  const baseY = h - 3;

  // Small desert oasis sand tuft
  ctx.fillStyle = '#9c622c';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 3, w * 0.34, 6, 0, Math.PI, 0);
  ctx.fill();

  const stalks = 9;
  for (let i = 0; i < stalks; i++) {
    const t = i / (stalks - 1) - 0.5;
    const sx = cx + t * (w * 0.44);
    const topX = cx + t * (w * 0.72) + (rng() - 0.5) * 6;
    const topY = 12 + Math.abs(t) * 26 + rng() * 10;
    ctx.strokeStyle = i % 2 === 0 ? '#74863c' : '#9aa64e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx, baseY - 2);
    ctx.quadraticCurveTo(sx + t * 14, (baseY + topY) * 0.5, topX, topY);
    ctx.stroke();

    // Silky golden reed plume at top
    if (i % 2 === 0) {
      ctx.fillStyle = '#ebd294';
      ctx.beginPath();
      ctx.ellipse(topX, topY, 3.4, 9, t * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawDamavandBasaltPillarSprite(w: number, h: number): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const cx = w * 0.5;
  const baseY = h - 3;

  const g = ctx.createLinearGradient(0, 8, w, baseY);
  g.addColorStop(0, '#5a2c26');
  g.addColorStop(0.5, '#2b1314');
  g.addColorStop(1, '#120709');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.34, baseY);
  ctx.lineTo(cx - w * 0.3, h * 0.32);
  ctx.lineTo(cx - w * 0.06, 10);
  ctx.lineTo(cx + w * 0.26, 24);
  ctx.lineTo(cx + w * 0.34, baseY);
  ctx.closePath();
  ctx.fill();

  // Glowing magma fissure
  ctx.strokeStyle = '#ff7b2e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx - 4, 24);
  ctx.lineTo(cx + 8, h * 0.42);
  ctx.lineTo(cx - 6, h * 0.72);
  ctx.lineTo(cx + 4, baseY - 6);
  ctx.stroke();
  ctx.strokeStyle = '#ffe588';
  ctx.lineWidth = 1;
  ctx.stroke();

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawDamavandMoltenLavaSprite(w: number, h: number, variant: 'pool' | 'vent'): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const cx = w * 0.5;
  const baseY = h - 2;

  if (variant === 'pool') {
    // Low volcanic basalt rim & glowing bubbling magma basin
    ctx.fillStyle = '#240f12';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 9, w * 0.46, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    const magmaG = ctx.createRadialGradient(cx, baseY - 10, 4, cx, baseY - 10, w * 0.38);
    magmaG.addColorStop(0, '#fff29c');
    magmaG.addColorStop(0.45, '#ff8528');
    magmaG.addColorStop(0.85, '#c92e14');
    magmaG.addColorStop(1, '#3b1210');
    ctx.fillStyle = magmaG;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 10, w * 0.38, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Floating cooled obsidian crust islands
    ctx.fillStyle = '#2b1314';
    ctx.beginPath();
    ctx.ellipse(cx - 16, baseY - 10, 9, 3.4, 0.15, 0, Math.PI * 2);
    ctx.ellipse(cx + 18, baseY - 9, 7, 2.8, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Volcanic slag mound with glowing magma cascade veins
    const moundG = ctx.createLinearGradient(0, 10, w, baseY);
    moundG.addColorStop(0, '#4d221c');
    moundG.addColorStop(0.55, '#261011');
    moundG.addColorStop(1, '#14080a');
    ctx.fillStyle = moundG;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.44, baseY);
    ctx.lineTo(cx - w * 0.28, h * 0.42);
    ctx.lineTo(cx - w * 0.12, 14);
    ctx.lineTo(cx + w * 0.14, 14);
    ctx.lineTo(cx + w * 0.3, h * 0.46);
    ctx.lineTo(cx + w * 0.46, baseY);
    ctx.closePath();
    ctx.fill();

    // Glowing crater mouth & molten magma streams down the rock
    ctx.fillStyle = '#ff9836';
    ctx.beginPath();
    ctx.ellipse(cx, 15, w * 0.13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff7224';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx - 3, 17);
    ctx.quadraticCurveTo(cx - 14, h * 0.45, cx - 8, baseY - 5);
    ctx.moveTo(cx + 5, 17);
    ctx.quadraticCurveTo(cx + 16, h * 0.52, cx + 12, baseY - 4);
    ctx.stroke();
    ctx.strokeStyle = '#ffeb8c';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawEcbatanaSteleSprite(w: number, h: number): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const cx = w * 0.5;
  const baseY = h - 3;

  // Stepped amethyst-basalt plinth
  ctx.fillStyle = '#291744';
  ctx.fillRect(cx - w * 0.42, baseY - 11, w * 0.84, 11);
  ctx.fillStyle = '#f2c45e';
  ctx.fillRect(cx - w * 0.42, baseY - 12, w * 0.84, 2);

  // Tapered royal inscription stele
  const sg = ctx.createLinearGradient(0, 10, 0, baseY - 11);
  sg.addColorStop(0, '#7856a8');
  sg.addColorStop(0.5, '#472d6e');
  sg.addColorStop(1, '#261442');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.34, baseY - 11);
  ctx.lineTo(cx - w * 0.3, 24);
  ctx.quadraticCurveTo(cx, 6, cx + w * 0.3, 24);
  ctx.lineTo(cx + w * 0.34, baseY - 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e8b95c';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Top winged rosette crest & glowing engraved cuneiform inscription bands
  drawPersianRosette(ctx, cx, 26, 7.5, 8, '#f6ca68', '#56d8f8', '#261442');
  ctx.strokeStyle = 'rgba(255,220,136,0.75)';
  ctx.lineWidth = 1.3;
  for (let row = 44; row < baseY - 22; row += 10) {
    for (let col = -14; col <= 12; col += 7) {
      ctx.beginPath();
      ctx.moveTo(cx + col, row);
      ctx.lineTo(cx + col + 4, row);
      ctx.moveTo(cx + col + 2, row - 2);
      ctx.lineTo(cx + col + 2, row + 2);
      ctx.stroke();
    }
  }

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawEcbatanaTreeSprite(w: number, h: number): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const rng = createRng(709);
  const cx = w * 0.5;
  const baseY = h - 4;

  // Ground contact shadow
  ctx.fillStyle = 'rgba(14,7,28,0.42)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 1, 22, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ancient gnarled silver-violet bark trunk with flared roots
  const tg = ctx.createLinearGradient(cx - 12, 0, cx + 12, 0);
  tg.addColorStop(0, '#5a3e72');
  tg.addColorStop(0.45, '#3b2550');
  tg.addColorStop(1, '#1d102c');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(cx - 14, baseY);
  ctx.quadraticCurveTo(cx - 6, baseY - 34, cx - 5, 56);
  ctx.lineTo(cx + 5, 56);
  ctx.quadraticCurveTo(cx + 6, baseY - 34, cx + 14, baseY);
  ctx.closePath();
  ctx.fill();

  // Twisting upper limbs
  ctx.strokeStyle = '#2d1c40';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 2, 74);
  ctx.quadraticCurveTo(cx - 14, 62, cx - 26, 52);
  ctx.moveTo(cx + 2, 72);
  ctx.quadraticCurveTo(cx + 14, 60, cx + 25, 50);
  ctx.stroke();

  // Dappled multi-pass sacred twilight-teal & amethyst foliage canopy
  const crowns = [
    { x: cx - 22, y: 56, rx: 24, ry: 17 },
    { x: cx + 22, y: 54, rx: 24, ry: 17 },
    { x: cx, y: 38, rx: 32, ry: 24 },
  ];
  for (const cr of crowns) {
    for (let i = 0; i < 28; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng());
      const lx = cr.x + Math.cos(ang) * cr.rx * rad;
      const ly = cr.y + Math.sin(ang) * cr.ry * rad;
      ctx.fillStyle =
        ly < cr.y - 7 ? '#54ab8a' : ly > cr.y + 6 ? '#15343c' : i % 3 === 0 ? '#2f6d6c' : '#225256';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 5.5 + rng() * 4.5, 3.6 + rng() * 3, ang, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle golden sanctuary blossom flecks
  for (let b = 0; b < 9; b++) {
    const bx = cx + (rng() - 0.5) * 54;
    const by = 22 + rng() * 40;
    ctx.fillStyle = b % 2 === 0 ? 'rgba(248,210,116,0.85)' : 'rgba(132,248,236,0.75)';
    ctx.beginPath();
    ctx.arc(bx, by, 1.8 + rng() * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawCypressSprite(w: number, h: number, seed: number, warmSunset: boolean): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const rng = createRng(seed * 97 + 413);
  const cx = w * 0.5;
  const baseY = h - 5;

  // Ground contact shadow & stone-garden moss mound so tree sits firmly planted
  ctx.fillStyle = warmSunset ? 'rgba(28,12,24,0.48)' : 'rgba(14,16,32,0.46)';
  ctx.beginPath();
  ctx.ellipse(cx + 2, baseY + 1, 20, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = warmSunset ? '#274223' : '#1b3529';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 2, 16, 4.8, 0, Math.PI, 0);
  ctx.fill();

  // Organic tapered trunk with flared roots & bark texture
  const trunkTop = baseY - h * 0.36;
  const tg = ctx.createLinearGradient(cx - 9, 0, cx + 9, 0);
  tg.addColorStop(0, warmSunset ? '#7d5033' : '#6e5c52');
  tg.addColorStop(0.45, '#462a1a');
  tg.addColorStop(1, '#1e110c');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(cx - 9.5, baseY);
  ctx.quadraticCurveTo(cx - 5, baseY - 14, cx - 4, trunkTop);
  ctx.lineTo(cx + 4, trunkTop);
  ctx.quadraticCurveTo(cx + 5, baseY - 14, cx + 9.5, baseY);
  ctx.closePath();
  ctx.fill();

  // Bark vertical crevices
  ctx.strokeStyle = 'rgba(16,8,6,0.52)';
  ctx.lineWidth = 1.2;
  for (let b = -1; b <= 1; b++) {
    ctx.beginPath();
    ctx.moveTo(cx + b * 2.6, baseY - 2);
    ctx.quadraticCurveTo(cx + b * 1.8, baseY - 16, cx + b * 1.2, trunkTop + 4);
    ctx.stroke();
  }

  // Painterly Persian cypress ("Sarv") built from 8 organic needle tiers with deep interior shadow
  // and warm sunset / moonlit left-side rim lighting (zero flat vector outline!)
  const crownBaseY = baseY - 19;
  const crownTopY = 10;
  const crownH = crownBaseY - crownTopY;

  const shadowCol = warmSunset ? '#112217' : '#0d2022';
  const deepCol = warmSunset ? '#1b3822' : '#163830';
  const midCol = warmSunset ? '#2c552d' : '#265842';
  const litCol = warmSunset ? '#547b36' : '#4a7f5b';
  const rimCol = warmSunset ? '#9e8f48' : '#7ea888';
  const blossomRim = warmSunset ? 'rgba(232,164,84,0.45)' : 'rgba(176,220,204,0.34)';

  // Deep interior silhouette core so no sky gaps leak awkwardly through the center
  const coreG = ctx.createLinearGradient(cx - 22, crownTopY, cx + 22, crownBaseY);
  coreG.addColorStop(0, deepCol);
  coreG.addColorStop(0.55, shadowCol);
  coreG.addColorStop(1, shadowCol);
  ctx.fillStyle = coreG;
  ctx.beginPath();
  ctx.moveTo(cx - 1.5, crownTopY + 6);
  ctx.bezierCurveTo(cx + 18, crownTopY + crownH * 0.34, cx + 22, crownBaseY - 10, cx, crownBaseY);
  ctx.bezierCurveTo(cx - 22, crownBaseY - 10, cx - 18, crownTopY + crownH * 0.34, cx - 1.5, crownTopY + 6);
  ctx.closePath();
  ctx.fill();

  const tiers = 9;
  for (let t = 0; t < tiers; t++) {
    const frac = t / (tiers - 1); // 0 bottom -> 1 spire tip
    const ty = crownBaseY - frac * (crownH - 12);
    const swayTip = Math.pow(frac, 1.8) * (seed % 2 === 0 ? -3.5 : 3.5);
    const tierW = (24 * Math.sin(Math.pow(1 - frac, 0.72) * Math.PI * 0.5) + 5) * (0.94 + rng() * 0.14);
    const tierH = 14 + (1 - frac) * 11;

    const tufts = Math.max(7, Math.round(18 - frac * 10));
    for (let i = 0; i < tufts; i++) {
      const pxNorm = (rng() - 0.5) * 2;
      const pyNorm = (rng() - 0.5) * 2;
      const lx = cx + swayTip + pxNorm * tierW * 0.85;
      const ly = ty + pyNorm * tierH * 0.58;
      const rx = (5.2 + rng() * 4.8) * (1 - frac * 0.36);
      const ry = (3.4 + rng() * 3.4) * (1 - frac * 0.3);
      const tilt = pxNorm * 0.42 - 0.28 + (rng() - 0.5) * 0.3;

      // Directional sunset/moonlight shading: sunlit left-upper side, cool deep shadow right-bottom
      if (pxNorm > 0.28 || pyNorm > 0.42) {
        ctx.fillStyle = shadowCol;
      } else if (pxNorm < -0.35 && pyNorm < 0.2) {
        ctx.fillStyle = rng() < 0.38 ? rimCol : litCol;
      } else if (pxNorm < 0.08) {
        ctx.fillStyle = rng() < 0.4 ? litCol : midCol;
      } else {
        ctx.fillStyle = deepCol;
      }

      ctx.beginPath();
      ctx.ellipse(lx, ly, rx, ry, tilt, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine upward-sweeping cypress needle sprigs breaking the outer contour
    for (const side of [-1, 1]) {
      const sx = cx + swayTip + side * tierW * (0.76 + rng() * 0.22);
      const sy = ty + (rng() - 0.5) * 8;
      ctx.fillStyle = side < 0 ? (frac > 0.45 ? rimCol : litCol) : shadowCol;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 3.6 - frac * 1.4, 6.2 - frac * 2.2, side * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Delicate feathered cypress spire tuft + soft warm atmospheric rim highlight
  const tipX = cx + (seed % 2 === 0 ? -3.5 : 3.5);
  ctx.fillStyle = litCol;
  ctx.beginPath();
  ctx.ellipse(tipX, crownTopY + 7, 3.2, 8.5, (seed % 2 === 0 ? -0.14 : 0.14), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = blossomRim;
  ctx.beginPath();
  ctx.ellipse(tipX - 1.5, crownTopY + 10, 2, 6, -0.12, 0, Math.PI * 2);
  ctx.fill();

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawCarvedIwanSprite(
  w: number,
  h: number,
  opts: {
    dark: string;
    mid: string;
    light: string;
    collar: string;
    gold: string;
  }
): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const cx = w * 0.5;
  const baseY = h - 3;
  const archW = w - 16;
  const archH = h - 18;
  const halfW = archW * 0.5;
  const topY = baseY - archH;
  const pilasterW = Math.max(10, archW * 0.15);

  const frameGrad = ctx.createLinearGradient(0, topY, 0, baseY);
  frameGrad.addColorStop(0, opts.light);
  frameGrad.addColorStop(0.32, opts.mid);
  frameGrad.addColorStop(1, opts.dark);
  ctx.fillStyle = frameGrad;
  ctx.fillRect(cx - halfW, topY, archW, archH);

  // Recessed pointed Persian iwan alcove
  const innerHalf = halfW - pilasterW;
  const springY = topY + archH * 0.42;
  const alcoveGrad = ctx.createLinearGradient(0, topY + 8, 0, baseY);
  alcoveGrad.addColorStop(0, 'rgba(14,7,24,0.88)');
  alcoveGrad.addColorStop(1, 'rgba(30,15,46,0.52)');
  ctx.fillStyle = alcoveGrad;
  ctx.beginPath();
  ctx.moveTo(cx - innerHalf, baseY);
  ctx.lineTo(cx - innerHalf, springY);
  ctx.quadraticCurveTo(cx - innerHalf * 0.72, topY + 14, cx, topY + 8);
  ctx.quadraticCurveTo(cx + innerHalf * 0.72, topY + 14, cx + innerHalf, springY);
  ctx.lineTo(cx + innerHalf, baseY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = opts.gold;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Top entablature & lapis/turquoise dentil frieze
  ctx.fillStyle = opts.collar;
  ctx.fillRect(cx - halfW - 3, topY - 6, archW + 6, 7);
  ctx.fillStyle = opts.light;
  ctx.fillRect(cx - halfW - 5, topY - 11, archW + 10, 5);
  ctx.fillStyle = opts.gold;
  for (let rx = -halfW + 8; rx < halfW - 6; rx += 15) {
    ctx.fillRect(cx + rx, topY - 4, 4, 3);
  }

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function drawPersianRosettePlaqueSprite(
  w: number,
  h: number,
  palette: { light: string; mid: string; dark: string; gold: string; lapis: string }
): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const cx = w * 0.5;
  const cy = h * 0.5;

  const g = ctx.createLinearGradient(0, 6, 0, h - 4);
  g.addColorStop(0, palette.light);
  g.addColorStop(0.5, palette.mid);
  g.addColorStop(1, palette.dark);
  ctx.fillStyle = g;
  ctx.fillRect(6, 6, w - 12, h - 10);
  ctx.strokeStyle = palette.gold;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(10, 10, w - 20, h - 18);

  drawPersianRosette(ctx, cx, cy, Math.min(w, h) * 0.27, 12, palette.gold, palette.lapis, palette.dark);
  return { canvas, width: w, height: h, anchorX: cx, anchorY: h - 3 };
}

function drawDamavandEmberBoulderSprite(w: number, h: number, seed: number): BiomeArtSprite {
  const [canvas, ctx] = makeSpriteCanvas(w, h);
  const rng = createRng(seed);
  const cx = w * 0.5;
  const baseY = h - 3;

  const bg = ctx.createLinearGradient(0, 10, w, baseY);
  bg.addColorStop(0, '#4f241f');
  bg.addColorStop(0.55, '#251013');
  bg.addColorStop(1, '#12070a');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.42, baseY);
  ctx.lineTo(cx - w * 0.34, h * 0.45);
  ctx.lineTo(cx - w * 0.1, 12);
  ctx.lineTo(cx + w * 0.2, 18);
  ctx.lineTo(cx + w * 0.4, h * 0.52);
  ctx.lineTo(cx + w * 0.44, baseY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#ff7b28';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 10, 22 + rng() * 6);
  ctx.lineTo(cx + 4, h * 0.58);
  ctx.lineTo(cx + 12, baseY - 6);
  ctx.stroke();
  ctx.strokeStyle = '#ffe588';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  return { canvas, width: w, height: h, anchorX: cx, anchorY: baseY };
}

function buildBiomeBundle(biomeIndex: number): BiomeArtBundle {
  const sprites: Record<string, BiomeArtSprite> = {};

  if (biomeIndex === 0) {
    // Persepolis: Twin-bull limestone columns, crisp Achaemenid bas-relief panels & spaced royal cypresses
    sprites.col_full = drawTwinBullColumnSprite(84, 214, {
      dark: '#3b2421',
      mid: '#876040',
      light: '#d1aa70',
      collar: '#254a8e',
      gold: '#f5c763',
    });
    sprites.col_broken = drawTwinBullColumnSprite(92, 148, {
      dark: '#3b2421',
      mid: '#876040',
      light: '#d1aa70',
      collar: '#254a8e',
      gold: '#f5c763',
      broken: true,
    });
    sprites.iwan_arch = drawCarvedIwanSprite(110, 130, {
      dark: '#442b23',
      mid: '#85603c',
      light: '#c7a069',
      collar: '#26448a',
      gold: '#f6c453',
    });
    sprites.relief_faravahar = drawAchaemenidReliefPanelSprite(146, 94, 'faravahar');
    sprites.relief_guard = drawAchaemenidReliefPanelSprite(130, 88, 'immortals');
    sprites.relief_medallion = drawPersianRosettePlaqueSprite(86, 72, {
      light: '#b88d58',
      mid: '#6f4c32',
      dark: '#35211a',
      gold: '#f4c76a',
      lapis: '#284a8e',
    });
    sprites.cypress = drawCypressSprite(88, 168, 0, true);
  } else if (biomeIndex === 1) {
    // Alborz: Snow-capped alpine rocks & glacial ice monoliths
    sprites.snowy_rock = drawAlborzSnowyRockSprite(118, 108, 101);
    sprites.snowy_crag = drawAlborzSnowyRockSprite(94, 86, 203);
    sprites.snowy_boulder = drawAlborzSnowyRockSprite(72, 62, 307);
    sprites.ice_spire = drawAlborzIceMonolithSprite(84, 174);
  } else if (biomeIndex === 2) {
    // Hyrcanian Forest: Gnarled canopy trees, leafy bushes & forest ferns
    sprites.trunk_canopy = drawHyrcanianTrunkSprite(214, 252, 202, true);
    sprites.trunk_tall = drawHyrcanianTrunkSprite(114, 232, 404, false);
    sprites.hyrcanian_bush = drawHyrcanianBushSprite(112, 74, 606);
    sprites.fern_cluster = drawHyrcanianFernSprite(112, 64, 808);
    sprites.fern_alt = drawHyrcanianFernSprite(98, 56, 909);
  } else if (biomeIndex === 3) {
    // Lut Desert: Desert date palms, swaying reeds, dunes & Kalut sandstone formations
    sprites.palm_tree = drawLutPalmTreeSprite(138, 196, 311);
    sprites.desert_reeds = drawLutDesertReedsSprite(94, 92, 419);
    sprites.sand_dune = drawLutSandDuneSprite(204, 84, 303);
    sprites.sand_dune_alt = drawLutSandDuneSprite(168, 66, 304);
    sprites.kalut_rock = drawLutKalutRockSprite(112, 142, 505);
    sprites.kalut_small = drawLutKalutRockSprite(88, 92, 707);
  } else if (biomeIndex === 4) {
    // Damavand: Molten lava pools & vents + basalt spires & ember rocks
    sprites.lava_pool = drawDamavandMoltenLavaSprite(128, 42, 'pool');
    sprites.lava_vent = drawDamavandMoltenLavaSprite(104, 112, 'vent');
    sprites.basalt_spire = drawDamavandBasaltPillarSprite(92, 180);
    sprites.ember_boulder = drawDamavandEmberBoulderSprite(78, 66, 613);
  } else if (biomeIndex === 5) {
    // Pasargadae & Alamut: Bas-reliefs, royal cypress trees & travertine columns
    sprites.pasargadae_relief = drawAchaemenidReliefPanelSprite(142, 90, 'faravahar');
    sprites.pasargadae_guard_relief = drawAchaemenidReliefPanelSprite(128, 86, 'immortals');
    sprites.pasargadae_medallion = drawPersianRosettePlaqueSprite(84, 70, {
      light: '#dcd2be',
      mid: '#8f847c',
      dark: '#2e293c',
      gold: '#f5d27a',
      lapis: '#269492',
    });
    sprites.cypress = drawCypressSprite(92, 176, 2, false);
    sprites.travertine_col = drawTwinBullColumnSprite(84, 208, {
      dark: '#2e293c',
      mid: '#8f847c',
      light: '#e6dcc8',
      collar: '#269492',
      gold: '#f5d27a',
    });
  } else {
    // Ecbatana: Carved cuneiform inscription steles, sacred trees & enameled pillars
    sprites.ecbatana_stele = drawEcbatanaSteleSprite(82, 128);
    sprites.ecbatana_tree = drawEcbatanaTreeSprite(112, 162);
    sprites.median_relief = drawAchaemenidReliefPanelSprite(140, 90, 'median');
    sprites.ecbatana_col = drawTwinBullColumnSprite(84, 210, {
      dark: '#261442',
      mid: '#5a3a82',
      light: '#a47cd6',
      collar: '#2982c8',
      gold: '#f6ca68',
    });
  }

  return { biomeIndex, sprites };
}

/**
 * LevelArtSystem
 * Manages biome-indexed architectural, botanical, and geological asset bundles
 * plus deterministic per-path decoration placement and foreground/midground rendering.
 */
export class LevelArtSystem {
  private cache = new Map<number, BiomeArtBundle>();
  private cacheOrder: number[] = [];
  private activeBiomeIndex = 0;
  private props: LevelArtPropInstance[] = [];
  private canopyOverhangs: LevelArtPropInstance[] = [];

  public getBiomeIndex(): number {
    return this.activeBiomeIndex;
  }

  public getProps(): readonly LevelArtPropInstance[] {
    return this.props;
  }

  public getBundle(biomeIndex = this.activeBiomeIndex): BiomeArtBundle {
    const idx = ((biomeIndex % 7) + 7) % 7;
    const existing = this.cache.get(idx);
    if (existing) {
      this.cacheOrder = this.cacheOrder.filter((k) => k !== idx);
      this.cacheOrder.push(idx);
      return existing;
    }

    const bundle = buildBiomeBundle(idx);
    this.cache.set(idx, bundle);
    this.cacheOrder.push(idx);

    while (this.cacheOrder.length > MAX_CACHED_BIOMES) {
      const oldest = this.cacheOrder.shift();
      if (oldest !== undefined) {
        const evicted = this.cache.get(oldest);
        if (evicted) {
          for (const spr of Object.values(evicted.sprites)) {
            disposeSpriteCanvas(spr.canvas);
          }
        }
        this.cache.delete(oldest);
      }
    }
    return bundle;
  }

  public loadForBiome(
    biomeIndex: number,
    solids: number[][],
    levelLength: number,
    avoidZones: LevelArtAvoidZone[] = []
  ): void {
    const idx = ((biomeIndex % 7) + 7) % 7;
    this.activeBiomeIndex = idx;
    const bundle = this.getBundle(idx);
    this.props = [];
    this.canopyOverhangs = [];

    const grounds = solids.filter((s) => s.length === 4 && s[3] >= 75 && s[2] >= 180);
    const decks = solids.filter(
      (s) => s.length === 4 && s[1] > 40 && s[1] < 395 && s[3] >= 18 && s[3] <= 75 && s[2] >= 130
    );

    const getFootprint = (spriteKey: string, scale: number): { halfW: number; height: number } => {
      const spr = bundle.sprites[spriteKey];
      if (!spr) return { halfW: 44 * scale, height: 140 * scale };
      // Tree canopies overhang broadly overhead, so use trunk/ground footprint width for spacing
      const visualW = spriteKey === 'trunk_canopy' ? 116 : spr.width;
      return {
        halfW: visualW * 0.5 * scale,
        height: spr.height * scale,
      };
    };

    const isSpotClear = (
      wx: number,
      surfaceY: number,
      spriteKey: string,
      scale: number,
      minPropGap: number,
      requireFlatGround: boolean
    ): boolean => {
      const { halfW, height } = getFootprint(spriteKey, scale);
      const checkPad = Math.max(24, halfW * 0.72);

      if (requireFlatGround) {
        if (
          !hasWalkableGroundAt(solids, wx - checkPad) ||
          !hasWalkableGroundAt(solids, wx) ||
          !hasWalkableGroundAt(solids, wx + checkPad)
        ) {
          return false;
        }
        if (
          Math.abs(getGroundYAt(solids, wx - checkPad) - surfaceY) > 3 ||
          Math.abs(getGroundYAt(solids, wx) - surfaceY) > 3 ||
          Math.abs(getGroundYAt(solids, wx + checkPad) - surfaceY) > 3
        ) {
          return false;
        }
      }

      // Prevent props from intersecting walls, stair risers, bridges, or low overhead lintels
      for (let si = 0; si < solids.length; si++) {
        const s = solids[si];
        if (s.length !== 4) continue;
        const sx = s[0];
        const sy = s[1];
        const sw = s[2];
        const sh = s[3];
        if (sy >= surfaceY - 4) continue; // ground slab beneath prop
        const horizOverlap = sx < wx + halfW + 24 && sx + sw > wx - halfW - 24;
        const vertOverlap = sy < surfaceY - 4 && sy + sh > surfaceY - height - 8;
        if (horizOverlap && vertOverlap) return false;
      }

      // Avoid interactive gameplay props (fountains, chests, braziers, doors, NPCs, steles, reactive pillars, etc.)
      for (let ai = 0; ai < avoidZones.length; ai++) {
        const az = avoidZones[ai];
        if (az.y !== undefined && Math.abs(az.y - surfaceY) > 150) continue;
        if (Math.abs(wx - az.x) < az.pad + halfW) return false;
      }

      // Prevent neighboring LevelArt props from tangling/overlapping each other
      for (let pi = 0; pi < this.props.length; pi++) {
        const existing = this.props[pi];
        if (Math.abs(existing.y - surfaceY) > 135) continue;
        const existingHalf = getFootprint(existing.spriteKey, existing.scale).halfW;
        if (Math.abs(wx - existing.x) < halfW + existingHalf + minPropGap) {
          return false;
        }
      }

      return true;
    };

    const tryPlaceGroundProp = (
      preferredX: number,
      gy: number,
      gx: number,
      gw: number,
      spriteKey: string,
      opts: {
        scale: number;
        alpha: number;
        flipX: boolean;
        swayAmp: number;
        swayFreq: number;
        seed: number;
        layer: LevelArtPlacementLayer;
        minPropGap: number;
      }
    ): boolean => {
      const { halfW } = getFootprint(spriteKey, opts.scale);
      const minX = gx + halfW + 28;
      const maxX = gx + gw - halfW - 28;
      if (maxX <= minX) return false;
      const offsets = [0, 48, -48, 96, -96];
      for (const off of offsets) {
        const candX = Math.round(preferredX + off);
        if (candX < minX || candX > maxX) continue;
        if (isSpotClear(candX, gy, spriteKey, opts.scale, opts.minPropGap, true)) {
          this.props.push({
            spriteKey,
            x: candX,
            y: gy,
            scale: opts.scale,
            alpha: opts.alpha,
            flipX: opts.flipX,
            swayAmp: opts.swayAmp,
            swayFreq: opts.swayFreq,
            seed: opts.seed,
            layer: opts.layer,
          });
          return true;
        }
      }
      return false;
    };

    // Deterministic biome props placed strictly over clear walkable grounds with balanced breathing room
    for (let gi = 0; gi < grounds.length; gi++) {
      const g = grounds[gi];
      const gx = g[0];
      const gy = g[1];
      const gw = g[2];
      const step =
        idx === 0
          ? 262
          : idx === 2
            ? 222
            : idx === 3
              ? 240
              : idx === 5 || idx === 6
                ? 250
                : 242;
      for (let wx = gx + 88, seq = 0; wx < gx + gw - 88; wx += step, seq++) {
        const seed = Math.abs(Math.round(wx * 7 + gi * 31 + seq * 17));
        if (idx === 0) {
          // Persepolis: crisp non-overlapping rhythm with bas-reliefs, spaced columns, medallions & cypresses
          const cycle = [
            'relief_faravahar',
            'col_full',
            'relief_guard',
            'cypress',
            'relief_medallion',
            'col_broken',
            'iwan_arch',
          ] as const;
          const spriteKey = cycle[(gi + seq) % cycle.length];
          const isRelief =
            spriteKey === 'relief_faravahar' ||
            spriteKey === 'relief_guard' ||
            spriteKey === 'relief_medallion';
          const isCypress = spriteKey === 'cypress';
          const placed = tryPlaceGroundProp(wx, gy, gx, gw, spriteKey, {
            scale: isRelief ? 0.92 : isCypress ? 0.92 : 0.9,
            alpha: isCypress ? 0.92 : isRelief ? 0.86 : 0.78,
            flipX: !isCypress && seq % 2 === 1,
            swayAmp: isCypress ? 1.8 : 0,
            swayFreq: isCypress ? 0.024 : 0,
            seed,
            layer: 'back',
            minPropGap: 84,
          });
          if (placed && seq % 2 === 0 && spriteKey !== 'cypress') {
            tryPlaceGroundProp(wx + 128, gy, gx, gw, 'relief_medallion', {
              scale: 0.78,
              alpha: 0.8,
              flipX: seq % 3 === 0,
              swayAmp: 0,
              swayFreq: 0,
              seed: seed + 19,
              layer: 'back',
              minPropGap: 72,
            });
          }
        } else if (idx === 1) {
          // Alborz: Snowy alpine rocks, boulders & spaced glacial spires
          const cycle = ['snowy_rock', 'ice_spire', 'snowy_crag', 'snowy_boulder'] as const;
          const spriteKey = cycle[(gi + seq) % cycle.length];
          const placed = tryPlaceGroundProp(wx, gy + 2, gx, gw, spriteKey, {
            scale: 0.92 + (seq % 2) * 0.06,
            alpha: 0.88,
            flipX: seq % 2 === 1,
            swayAmp: 0,
            swayFreq: 0,
            seed,
            layer: 'back',
            minPropGap: 70,
          });
          if (placed && spriteKey !== 'snowy_boulder') {
            tryPlaceGroundProp(wx + 114, gy + 2, gx, gw, 'snowy_boulder', {
              scale: 0.84,
              alpha: 0.85,
              flipX: seq % 2 === 0,
              swayAmp: 0,
              swayFreq: 0,
              seed: seed + 17,
              layer: 'mid',
              minPropGap: 58,
            });
          }
        } else if (idx === 2) {
          // Hyrcanian Forest: ancient beech trees, lush forest bushes & swaying ferns
          const mainKey = seq % 2 === 0 ? 'trunk_canopy' : 'trunk_tall';
          const placedTree = tryPlaceGroundProp(wx, gy, gx, gw, mainKey, {
            scale: 0.94,
            alpha: 0.88,
            flipX: seq % 2 === 1,
            swayAmp: seq % 2 === 0 ? 1.4 : 0.6,
            swayFreq: 0.02,
            seed,
            layer: 'back',
            minPropGap: 66,
          });
          const bushKey = seq % 3 === 1 ? 'fern_cluster' : seq % 3 === 2 ? 'fern_alt' : 'hyrcanian_bush';
          tryPlaceGroundProp(wx + (placedTree ? 116 : 16), gy + 2, gx, gw, bushKey, {
            scale: 0.92,
            alpha: 0.9,
            flipX: seq % 3 === 0,
            swayAmp: 1.9,
            swayFreq: 0.036,
            seed: seed + 13,
            layer: 'mid',
            minPropGap: 54,
          });
        } else if (idx === 3) {
          // Lut Desert: Date palms, swaying desert reeds, dunes & Kalut formations
          const cycle = ['palm_tree', 'sand_dune', 'desert_reeds', 'kalut_rock', 'kalut_small'] as const;
          const spriteKey = cycle[(gi + seq) % cycle.length];
          const isPalm = spriteKey === 'palm_tree';
          const isReeds = spriteKey === 'desert_reeds';
          const placed = tryPlaceGroundProp(wx, gy + 2, gx, gw, spriteKey, {
            scale: isPalm ? 0.96 : isReeds ? 0.95 : 0.92,
            alpha: isPalm || isReeds ? 0.9 : 0.85,
            flipX: seq % 2 === 1,
            swayAmp: isPalm ? 1.6 : isReeds ? 2.6 : 0,
            swayFreq: isPalm ? 0.024 : isReeds ? 0.038 : 0,
            seed,
            layer: isReeds ? 'mid' : 'back',
            minPropGap: 68,
          });
          if (placed && !isReeds) {
            tryPlaceGroundProp(wx + 114, gy + 2, gx, gw, 'desert_reeds', {
              scale: 0.82,
              alpha: 0.88,
              flipX: seq % 2 === 0,
              swayAmp: 2.3,
              swayFreq: 0.038,
              seed: seed + 23,
              layer: 'mid',
              minPropGap: 54,
            });
          }
        } else if (idx === 4) {
          // Damavand: Molten lava pools & vents + volcanic basalt spires + ember boulders
          const cycle = ['lava_pool', 'basalt_spire', 'lava_vent', 'ember_boulder'] as const;
          const spriteKey = cycle[(gi + seq) % cycle.length];
          const placed = tryPlaceGroundProp(wx, gy + 2, gx, gw, spriteKey, {
            scale: spriteKey === 'lava_pool' ? 0.96 : 0.92,
            alpha: 0.92,
            flipX: seq % 2 === 1,
            swayAmp: 0,
            swayFreq: 0,
            seed,
            layer: 'back',
            minPropGap: 68,
          });
          if (placed && spriteKey !== 'lava_pool') {
            tryPlaceGroundProp(wx + 116, gy + 2, gx, gw, seq % 2 === 0 ? 'lava_pool' : 'ember_boulder', {
              scale: 0.8,
              alpha: 0.9,
              flipX: seq % 3 === 0,
              swayAmp: 0,
              swayFreq: 0,
              seed: seed + 29,
              layer: 'mid',
              minPropGap: 56,
            });
          }
        } else if (idx === 5) {
          // Pasargadae: Achaemenid bas-reliefs, royal cypresses, medallions & travertine columns
          const cycle = [
            'pasargadae_relief',
            'cypress',
            'pasargadae_guard_relief',
            'travertine_col',
            'pasargadae_medallion',
          ] as const;
          const spriteKey = cycle[(gi + seq) % cycle.length];
          const isCypress = spriteKey === 'cypress';
          const placed = tryPlaceGroundProp(wx, gy, gx, gw, spriteKey, {
            scale: 0.92,
            alpha: isCypress ? 0.92 : 0.86,
            flipX: !isCypress && seq % 2 === 1,
            swayAmp: isCypress ? 1.9 : 0,
            swayFreq: isCypress ? 0.024 : 0,
            seed,
            layer: 'back',
            minPropGap: 76,
          });
          if (placed && !isCypress) {
            tryPlaceGroundProp(wx + 116, gy, gx, gw, seq % 2 === 0 ? 'cypress' : 'pasargadae_medallion', {
              scale: 0.86,
              alpha: seq % 2 === 0 ? 0.9 : 0.82,
              flipX: seq % 3 === 0,
              swayAmp: seq % 2 === 0 ? 1.7 : 0,
              swayFreq: seq % 2 === 0 ? 0.024 : 0,
              seed: seed + 31,
              layer: 'back',
              minPropGap: 62,
            });
          }
        } else {
          // Ecbatana: Cuneiform inscription steles, Median trees & gilded reliefs
          const cycle = ['ecbatana_stele', 'ecbatana_tree', 'median_relief', 'ecbatana_col'] as const;
          const spriteKey = cycle[(gi + seq) % cycle.length];
          const isTree = spriteKey === 'ecbatana_tree';
          const placed = tryPlaceGroundProp(wx, gy, gx, gw, spriteKey, {
            scale: 0.94,
            alpha: 0.88,
            flipX: !isTree && seq % 2 === 1,
            swayAmp: isTree ? 1.8 : 0,
            swayFreq: isTree ? 0.024 : 0,
            seed,
            layer: 'back',
            minPropGap: 74,
          });
          if (placed && spriteKey !== 'ecbatana_stele') {
            tryPlaceGroundProp(wx + 116, gy, gx, gw, 'ecbatana_stele', {
              scale: 0.8,
              alpha: 0.84,
              flipX: seq % 2 === 0,
              swayAmp: 0,
              swayFreq: 0,
              seed: seed + 37,
              layer: 'back',
              minPropGap: 62,
            });
          }
        }
      }
    }

    // Elevated platform accents (clean, non-overlapping deck embellishments)
    for (let di = 0; di < decks.length; di++) {
      const d = decks[di];
      const cx = d[0] + d[2] * 0.5;
      if (idx === 2 && d[2] >= 165) {
        const key = di % 3 === 0 ? 'hyrcanian_bush' : di % 3 === 1 ? 'fern_cluster' : 'fern_alt';
        if (isSpotClear(cx, d[1] + 2, key, 0.74, 34, false)) {
          this.props.push({
            spriteKey: key,
            x: cx,
            y: d[1] + 2,
            scale: 0.74,
            alpha: 0.85,
            flipX: di % 2 === 1,
            swayAmp: 1.8,
            swayFreq: 0.036,
            seed: di * 29 + 7,
            layer: 'mid',
          });
        }
      } else if (idx === 3 && d[2] >= 175) {
        const key = di % 2 === 0 ? 'desert_reeds' : 'kalut_small';
        if (isSpotClear(cx, d[1] + 2, key, 0.74, 34, false)) {
          this.props.push({
            spriteKey: key,
            x: cx,
            y: d[1] + 2,
            scale: 0.74,
            alpha: 0.84,
            flipX: di % 2 === 0,
            swayAmp: key === 'desert_reeds' ? 2.1 : 0,
            swayFreq: key === 'desert_reeds' ? 0.036 : 0,
            seed: di * 29 + 7,
            layer: 'back',
          });
        }
      } else if (idx === 1 && d[2] >= 170) {
        const key = di % 2 === 0 ? 'snowy_crag' : 'snowy_boulder';
        if (isSpotClear(cx, d[1] + 2, key, 0.7, 34, false)) {
          this.props.push({
            spriteKey: key,
            x: cx,
            y: d[1] + 2,
            scale: 0.7,
            alpha: 0.82,
            flipX: di % 2 === 1,
            swayAmp: 0,
            swayFreq: 0,
            seed: di * 29 + 7,
            layer: 'back',
          });
        }
      } else if (idx === 4 && d[2] >= 175) {
        const key = di % 2 === 0 ? 'lava_pool' : 'ember_boulder';
        if (isSpotClear(cx, d[1] + 2, key, 0.74, 34, false)) {
          this.props.push({
            spriteKey: key,
            x: cx,
            y: d[1] + 2,
            scale: 0.74,
            alpha: 0.86,
            flipX: di % 2 === 1,
            swayAmp: 0,
            swayFreq: 0,
            seed: di * 29 + 7,
            layer: 'back',
          });
        }
      } else if ((idx === 0 || idx === 5) && d[2] >= 195) {
        const key =
          idx === 5
            ? di % 2 === 0
              ? 'pasargadae_medallion'
              : 'cypress'
            : di % 2 === 0
              ? 'relief_medallion'
              : 'relief_guard';
        if (isSpotClear(cx, d[1], key, 0.66, 44, false)) {
          this.props.push({
            spriteKey: key,
            x: cx,
            y: d[1],
            scale: 0.66,
            alpha: 0.78,
            flipX: di % 2 === 1,
            swayAmp: key === 'cypress' ? 1.6 : 0,
            swayFreq: key === 'cypress' ? 0.024 : 0,
            seed: di * 29 + 7,
            layer: 'back',
          });
        }
      } else if (idx === 6 && d[2] >= 190) {
        const key = di % 2 === 0 ? 'ecbatana_stele' : 'median_relief';
        if (isSpotClear(cx, d[1], key, 0.66, 44, false)) {
          this.props.push({
            spriteKey: key,
            x: cx,
            y: d[1],
            scale: 0.66,
            alpha: 0.8,
            flipX: di % 2 === 1,
            swayAmp: 0,
            swayFreq: 0,
            seed: di * 29 + 7,
            layer: 'back',
          });
        }
      }
    }

    // Hyrcanian overhead foreground framing boughs & creepers
    if (idx === 2) {
      const span = 520;
      for (let wx = 260; wx < levelLength - 180; wx += span) {
        this.canopyOverhangs.push({
          spriteKey: 'fern_cluster',
          x: wx,
          y: 12,
          scale: 1.18,
          alpha: 0.34,
          flipX: (Math.floor(wx / span) % 2) === 1,
          swayAmp: 3.5,
          swayFreq: 0.028,
          seed: wx,
          layer: 'overhang',
        });
      }
    }
  }

  public renderMidgroundArt(
    ctx: CanvasRenderingContext2D,
    cam: number,
    tick: number,
    cullPadX = 0
  ): void {
    const bundle = this.getBundle(this.activeBiomeIndex);
    for (let i = 0; i < this.props.length; i++) {
      const p = this.props[i];
      const sx = p.x - cam;
      if (sx < -220 - cullPadX || sx > W + 220 + cullPadX) continue;
      const spr = bundle.sprites[p.spriteKey];
      if (!spr) continue;

      const dw = spr.width * p.scale;
      const dh = spr.height * p.scale;
      const sway = p.swayAmp > 0 ? Math.sin(tick * p.swayFreq + p.seed * 0.07) * p.swayAmp : 0;

      // Subtle molten ember glow for Damavand lava pools and vents
      if (p.spriteKey === 'lava_pool' || p.spriteKey === 'lava_vent') {
        const pulse = 0.55 + 0.45 * Math.sin(tick * 0.08 + p.seed);
        const gy = p.spriteKey === 'lava_pool' ? p.y - 12 : p.y - dh * 0.52;
        const rad = p.spriteKey === 'lava_pool' ? 68 : 60;
        const lg = ctx.createRadialGradient(sx, gy, 4, sx, gy, rad);
        lg.addColorStop(0, `rgba(255, 148, 42, ${(0.28 + pulse * 0.14).toFixed(2)})`);
        lg.addColorStop(0.55, `rgba(255, 68, 22, ${(0.12 + pulse * 0.08).toFixed(2)})`);
        lg.addColorStop(1, 'rgba(255, 48, 12, 0)');
        ctx.save();
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(sx, gy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(sx + sway, p.y);
      if (p.flipX) ctx.scale(-1, 1);
      ctx.drawImage(
        spr.canvas,
        -spr.anchorX * p.scale,
        -spr.anchorY * p.scale,
        dw,
        dh
      );
      ctx.restore();
    }
  }

  public renderForegroundFraming(
    ctx: CanvasRenderingContext2D,
    cam: number,
    camY: number,
    tick: number,
    heroScreenX?: number,
    heroScreenY?: number
  ): void {
    if (this.activeBiomeIndex !== 2 && this.activeBiomeIndex !== 0 && this.activeBiomeIndex !== 3) {
      return;
    }

    const bundle = this.getBundle(this.activeBiomeIndex);
    ctx.save();

    if (this.activeBiomeIndex === 2) {
      // Hyrcanian Forest: overhead parallax leafy boughs + hanging swaying rope-like lianas framing top canopy
      const period = 480;
      const shiftX = -(cam * 1.2);
      let startX = ((shiftX % period) + period) % period;
      if (startX > -period) startX -= period;
      const spr = bundle.sprites.fern_cluster;
      for (let sx = startX, idx = 0; sx < W + period; sx += period, idx++) {
        const sway = Math.sin(tick * 0.025 + idx * 1.4) * 5;
        let alpha = 0.42;
        if (heroScreenX !== undefined && heroScreenY !== undefined) {
          const dist = Math.hypot(sx + 100 - heroScreenX, 34 - heroScreenY);
          if (dist < 190) alpha = Math.max(0.1, alpha * (dist / 190));
        }
        ctx.globalAlpha = alpha;
        // Soft overhead foliage cluster hanging from top canopy
        if (spr) {
          ctx.save();
          ctx.translate(sx + 100 + sway, -camY * 0.2 + 34);
          ctx.scale(idx % 2 === 0 ? 1.35 : -1.35, -1.1);
          ctx.drawImage(spr.canvas, -spr.anchorX, -spr.anchorY, spr.width, spr.height);
          ctx.restore();
        }
        // Dangling out-of-focus foreground rope creeper
        const vineX = sx + 220 + sway * 1.3;
        const vineH = 74 + (idx % 3) * 26;
        ctx.strokeStyle = 'rgba(26,58,30,0.62)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(vineX, -8);
        ctx.quadraticCurveTo(vineX + sway * 1.2, vineH * 0.55, vineX + sway * 1.9, vineH);
        ctx.stroke();
        for (let ly = 14; ly < vineH - 6; ly += 18) {
          const side = Math.floor(ly + idx) % 2 === 0 ? 1 : -1;
          ctx.fillStyle = 'rgba(54,116,46,0.58)';
          ctx.beginPath();
          ctx.ellipse(vineX + sway * (ly / vineH) + side * 5, ly, 5.5, 2.8, side * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (this.activeBiomeIndex === 3) {
      // Lut Desert: warm bottom-edge drifting sand dune silhouette crest (auto-fades near hero)
      const period = 560;
      const shiftX = -(cam * 1.15);
      let startX = ((shiftX % period) + period) % period;
      if (startX > -period) startX -= period;
      const spr = bundle.sprites.sand_dune_alt;
      if (spr) {
        for (let sx = startX, idx = 0; sx < W + period; sx += period, idx++) {
          const cx = sx + 180;
          let alpha = 0.22;
          if (heroScreenX !== undefined && heroScreenY !== undefined) {
            if (Math.abs(cx - heroScreenX) < 220 && heroScreenY > H - 200) {
              alpha = 0.06;
            }
          }
          ctx.globalAlpha = alpha;
          ctx.drawImage(spr.canvas, cx - spr.width * 0.5, H + 12 - spr.height * 0.72 - camY * 0.24, spr.width, spr.height);
        }
      }
    }

    ctx.restore();
  }

  public dispose(): void {
    for (const bundle of this.cache.values()) {
      for (const spr of Object.values(bundle.sprites)) {
        disposeSpriteCanvas(spr.canvas);
      }
    }
    this.cache.clear();
    this.cacheOrder = [];
    this.props = [];
    this.canopyOverhangs = [];
  }
}
