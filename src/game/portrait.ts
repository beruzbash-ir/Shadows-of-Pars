import { CHARACTERS } from './characters';
import type { CharacterId, FacialMood } from './types';

function adjustHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

export function renderCharacterPortrait(
  canvas: HTMLCanvasElement,
  characterId: CharacterId,
  mood: FacialMood,
  tick: number,
  speaking: boolean
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const s = w / 112;
  const profile = CHARACTERS[characterId] || CHARACTERS.arsham;
  const cx = w * 0.5;
  const breath = Math.sin(tick * 0.055) * 1.1 * s;
  const blink = tick % 210 > 204;

  const isEvil =
    characterId === 'div' ||
    characterId === 'haman' ||
    characterId === 'aqrab' ||
    characterId === 'bahman' ||
    characterId === 'zahhak' ||
    characterId === 'sepahbod' ||
    characterId === 'ahriman';

  ctx.clearRect(0, 0, w, h);

  // 1. Painterly Dark-Fantasy Backdrop with atmospheric rim glow
  const bg = ctx.createRadialGradient(cx + 8 * s, h * 0.36, 3 * s, cx, h * 0.5, w * 0.8);
  bg.addColorStop(0, `${profile.accentColor}44`);
  bg.addColorStop(0.52, isEvil ? '#18091b' : '#141028');
  bg.addColorStop(1, '#06030d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle carved Persian geometric arch halo behind portrait
  ctx.save();
  ctx.strokeStyle = `${profile.accentColor}48`;
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.arc(cx, h * 0.43 + breath * 0.35, w * 0.34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `${profile.accentColor}22`;
  ctx.lineWidth = 0.8 * s;
  ctx.beginPath();
  ctx.arc(cx, h * 0.43 + breath * 0.35, w * 0.39, 0, Math.PI * 2);
  ctx.stroke();

  if (mood === 'mystic' || characterId === 'simorgh' || characterId === 'mehrnaz') {
    for (let i = 0; i < 8; i++) {
      const a = tick * 0.012 + (i * Math.PI) / 4;
      const sx = cx + Math.cos(a) * (w * 0.34);
      const sy = h * 0.43 + Math.sin(a) * (w * 0.34);
      ctx.fillStyle = 'rgba(255,233,168,0.72)';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 2. Heroic Broad Shoulders, Layered Cloak & Metallic Gorget/Pauldrons
  const sy = h * 0.78 + breath;
  const cloakG = ctx.createLinearGradient(cx - w * 0.42, sy - 14 * s, cx + w * 0.42, h);
  cloakG.addColorStop(0, adjustHex(profile.cloakColor, 1.05));
  cloakG.addColorStop(0.55, adjustHex(profile.cloakColor, 0.72));
  cloakG.addColorStop(1, '#07040e');
  ctx.fillStyle = cloakG;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.48, h + 4);
  ctx.lineTo(cx - w * 0.41, sy + 2 * s);
  ctx.quadraticCurveTo(cx - w * 0.32, sy - 11 * s, cx - w * 0.12, sy - 14 * s);
  ctx.lineTo(cx + w * 0.12, sy - 14 * s);
  ctx.quadraticCurveTo(cx + w * 0.32, sy - 11 * s, cx + w * 0.41, sy + 2 * s);
  ctx.lineTo(cx + w * 0.48, h + 4);
  ctx.closePath();
  ctx.fill();

  // Cloak vertical drapery fold shadows
  ctx.strokeStyle = 'rgba(5,2,12,0.52)';
  ctx.lineWidth = 2.2 * s;
  for (const fx of [-0.28, -0.18, 0.18, 0.28]) {
    ctx.beginPath();
    ctx.moveTo(cx + w * fx * 0.75, sy - 8 * s);
    ctx.quadraticCurveTo(cx + w * fx * 0.9, sy + 8 * s, cx + w * fx, h);
    ctx.stroke();
  }

  // Armored Pauldrons / Mantle plates
  if (
    characterId === 'arsham' ||
    characterId === 'qaren' ||
    characterId === 'gordafarid' ||
    characterId === 'sepahbod' ||
    characterId === 'zahhak' ||
    characterId === 'ahriman'
  ) {
    for (const side of [-1, 1]) {
      const px0 = cx + side * w * 0.26;
      const py0 = sy - 5 * s;
      const pG = ctx.createLinearGradient(px0 - 10 * s, py0 - 8 * s, px0 + 10 * s, py0 + 8 * s);
      if (characterId === 'arsham') {
        pG.addColorStop(0, '#f0c458');
        pG.addColorStop(0.42, '#5a1874');
        pG.addColorStop(1, '#1d132b');
      } else {
        pG.addColorStop(0, side < 0 ? adjustHex(profile.accentColor, 1.1) : adjustHex(profile.cloakColor, 0.9));
        pG.addColorStop(0.5, isEvil ? '#321b2d' : '#735a38');
        pG.addColorStop(1, '#120a18');
      }
      ctx.fillStyle = pG;
      ctx.beginPath();
      ctx.moveTo(cx + side * w * 0.13, sy - 12 * s);
      ctx.quadraticCurveTo(px0 + side * 6 * s, py0 - 7 * s, px0 + side * 14 * s, py0 + 9 * s);
      ctx.lineTo(cx + side * w * 0.18, sy + 9 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `${profile.accentColor}a8`;
      ctx.lineWidth = 1.2 * s;
      ctx.stroke();
    }
  }

  // Rim light on left shoulder
  ctx.strokeStyle = `${profile.accentColor}88`;
  ctx.lineWidth = 1.4 * s;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.41, sy + 2 * s);
  ctx.quadraticCurveTo(cx - w * 0.31, sy - 11 * s, cx - w * 0.12, sy - 14 * s);
  ctx.stroke();

  if (characterId === 'arsham') {
    // Obsidian chestplate panel + draped royal purple cowl folds + golden Simurgh pectoral crest
    const chestG = ctx.createLinearGradient(cx, sy - 11 * s, cx, h);
    chestG.addColorStop(0, '#2a1d3d');
    chestG.addColorStop(1, '#120b1e');
    ctx.fillStyle = chestG;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.21, sy - 11 * s);
    ctx.lineTo(cx + w * 0.21, sy - 11 * s);
    ctx.lineTo(cx + w * 0.17, h);
    ctx.lineTo(cx - w * 0.17, h);
    ctx.closePath();
    ctx.fill();

    // Draped royal purple shoulder cowl around neck
    const cowlG = ctx.createLinearGradient(cx - w * 0.25, sy - 15 * s, cx + w * 0.25, sy + 4 * s);
    cowlG.addColorStop(0, '#722396');
    cowlG.addColorStop(0.55, '#4b1366');
    cowlG.addColorStop(1, '#2d0a3e');
    ctx.fillStyle = cowlG;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.24, sy - 13 * s);
    ctx.quadraticCurveTo(cx, sy - 2 * s, cx + w * 0.24, sy - 13 * s);
    ctx.quadraticCurveTo(cx + w * 0.17, sy + 3 * s, cx, sy + 5 * s);
    ctx.quadraticCurveTo(cx - w * 0.17, sy + 3 * s, cx - w * 0.24, sy - 13 * s);
    ctx.fill();
    ctx.strokeStyle = '#e8b84b';
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();

    // Golden Phoenix chest emblem beneath neckline
    const pY = sy + 9 * s;
    ctx.fillStyle = '#f2c452';
    ctx.beginPath();
    ctx.moveTo(cx, pY - 5.5 * s);
    ctx.lineTo(cx + 1.8 * s, pY - 2 * s);
    ctx.lineTo(cx + 10.5 * s, pY - 5 * s);
    ctx.lineTo(cx + 6.5 * s, pY + 0.8 * s);
    ctx.lineTo(cx + 1.4 * s, pY + 3.5 * s);
    ctx.lineTo(cx, pY + 7.5 * s);
    ctx.lineTo(cx - 1.4 * s, pY + 3.5 * s);
    ctx.lineTo(cx - 6.5 * s, pY + 0.8 * s);
    ctx.lineTo(cx - 10.5 * s, pY - 5 * s);
    ctx.lineTo(cx - 1.8 * s, pY - 2 * s);
    ctx.closePath();
    ctx.fill();
  } else {
    // Embossed Gorget / Collar Trim
    ctx.strokeStyle = profile.accentColor;
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.15, sy - 11 * s);
    ctx.quadraticCurveTo(cx, sy + 2 * s, cx + w * 0.15, sy - 11 * s);
    ctx.stroke();
  }

  // 3. Anatomically Proportioned Neck + Under-chin Cast Shadow
  const hy = h * 0.42 + breath;
  const hr = w * 0.165; // realistic mature cranial proportion (not chibi!)
  const neckW = hr * 0.56;
  const neckG = ctx.createLinearGradient(cx, hy + hr * 0.72, cx, sy - 5 * s);
  neckG.addColorStop(0, '#1e0e14');
  neckG.addColorStop(0.32, adjustHex(profile.skinColor, 0.72));
  neckG.addColorStop(1, adjustHex(profile.skinColor, 0.88));
  ctx.fillStyle = neckG;
  ctx.beginPath();
  ctx.moveTo(cx - neckW, hy + hr * 0.65);
  ctx.lineTo(cx + neckW, hy + hr * 0.65);
  ctx.lineTo(cx + neckW * 1.18, sy - 4 * s);
  ctx.lineTo(cx - neckW * 1.18, sy - 4 * s);
  ctx.closePath();
  ctx.fill();

  // 4. Special Character: SIMORGH (Regal Persian Mythic Falcon-Eagle Profile)
  if (characterId === 'simorgh') {
    // Swept luminous royal plumage crest
    for (let k = -1; k <= 1; k++) {
      const fG = ctx.createLinearGradient(cx, hy - 8 * s, cx - 22 * s, hy - 38 * s);
      fG.addColorStop(0, '#ffd46a');
      fG.addColorStop(0.6, '#d97b24');
      fG.addColorStop(1, '#2a85b8');
      ctx.strokeStyle = fG;
      ctx.lineWidth = (2.8 - Math.abs(k) * 0.5) * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 2 * s + k * 2 * s, hy - 14 * s);
      ctx.quadraticCurveTo(cx - (12 - k * 5) * s, hy - (32 - k * 3) * s, cx - (25 - k * 4) * s, hy - (36 - k * 4) * s);
      ctx.stroke();
    }

    // Layered eagle head & ruff neck feathers
    const birdG = ctx.createLinearGradient(cx - hr, hy - hr, cx + hr * 1.1, hy + hr * 1.2);
    birdG.addColorStop(0, '#fff4cc');
    birdG.addColorStop(0.5, '#e8b654');
    birdG.addColorStop(1, '#7a4416');
    ctx.fillStyle = birdG;
    ctx.beginPath();
    ctx.moveTo(cx - hr * 0.92, hy + hr * 1.1);
    ctx.quadraticCurveTo(cx - hr * 1.02, hy - hr * 0.35, cx - hr * 0.2, hy - hr * 0.96);
    ctx.quadraticCurveTo(cx + hr * 0.62, hy - hr * 1.0, cx + hr * 0.88, hy - hr * 0.25);
    ctx.quadraticCurveTo(cx + hr * 0.78, hy + hr * 0.55, cx + hr * 0.45, hy + hr * 1.12);
    ctx.closePath();
    ctx.fill();

    // Hooked royal eagle beak
    const beakG = ctx.createLinearGradient(cx + 2 * s, hy - 4 * s, cx + 22 * s, hy + 10 * s);
    beakG.addColorStop(0, '#ffe494');
    beakG.addColorStop(0.6, '#c87c24');
    beakG.addColorStop(1, '#5c2f0c');
    ctx.fillStyle = beakG;
    ctx.beginPath();
    ctx.moveTo(cx + hr * 0.45, hy - 4 * s);
    ctx.quadraticCurveTo(cx + hr * 1.45, hy - 3 * s, cx + hr * 1.38, hy + 10 * s);
    ctx.quadraticCurveTo(cx + hr * 1.05, hy + 6 * s, cx + hr * 0.42, hy + 7 * s);
    ctx.closePath();
    ctx.fill();

    // Fierce raptor brow ridge & piercing lapis-gold eye
    ctx.fillStyle = '#381f0c';
    ctx.beginPath();
    ctx.moveTo(cx + 1 * s, hy - 5.5 * s);
    ctx.lineTo(cx + 10 * s, hy - 7.5 * s);
    ctx.lineTo(cx + 11 * s, hy - 4 * s);
    ctx.lineTo(cx + 2 * s, hy - 2.5 * s);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#7fe8ff';
    ctx.beginPath();
    ctx.ellipse(cx + 5.5 * s, hy - 3.6 * s, 2.8 * s, 1.7 * s, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#091420';
    ctx.beginPath();
    ctx.arc(cx + 5.8 * s, hy - 3.6 * s, 1.0 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx + 5 * s, hy - 4.2 * s, 0.55 * s, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // 5. Special Character: AHRIMAN (Baphomet Horned Goat-Demon Sovereign)
  if (characterId === 'ahriman') {
    // Swept pointed goat ears
    for (const side of [-1, 1]) {
      ctx.fillStyle = adjustHex(profile.skinColor, 0.85);
      ctx.beginPath();
      ctx.moveTo(cx + side * hr * 0.72, hy - 4 * s);
      ctx.lineTo(cx + side * hr * 1.85, hy - 9 * s);
      ctx.lineTo(cx + side * hr * 0.92, hy + 4 * s);
      ctx.closePath();
      ctx.fill();
    }

    // Spiraling ribbed obsidian ram horns curving back & down
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.strokeStyle = '#14040c';
      ctx.lineWidth = 6.2 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + side * hr * 0.52, hy - hr * 0.72);
      ctx.bezierCurveTo(
        cx + side * hr * 1.85,
        hy - hr * 1.95,
        cx + side * hr * 2.25,
        hy - hr * 0.5,
        cx + side * hr * 1.45,
        hy + hr * 0.48
      );
      ctx.stroke();

      ctx.strokeStyle = '#4f1e30';
      ctx.lineWidth = 3.2 * s;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(217,140,62,0.75)';
      ctx.lineWidth = 1.1 * s;
      ctx.setLineDash([2.2 * s, 3.4 * s]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Torch between Baphomet horns
    ctx.fillStyle = '#2d121c';
    ctx.fillRect(cx - 2.6 * s, hy - hr * 1.42, 5.2 * s, 7 * s);
    ctx.fillStyle = '#d99842';
    ctx.fillRect(cx - 3.6 * s, hy - hr * 1.46, 7.2 * s, 1.8 * s);
    const flPulse = Math.sin(tick * 0.25) * 1.4 * s;
    const fg = ctx.createRadialGradient(cx, hy - hr * 1.82, 1 * s, cx, hy - hr * 1.78, 8 * s);
    fg.addColorStop(0, '#fff4b8');
    fg.addColorStop(0.5, '#ff7728');
    fg.addColorStop(1, 'rgba(255,40,18,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(cx - 4.2 * s, hy - hr * 1.48);
    ctx.quadraticCurveTo(cx - 5 * s, hy - hr * 2.1, cx + flPulse * 0.5, hy - hr * 2.38 - flPulse);
    ctx.quadraticCurveTo(cx + 5 * s, hy - hr * 2.1, cx + 4.2 * s, hy - hr * 1.48);
    ctx.closePath();
    ctx.fill();

    // Sculpted angular caprine skull & elongated snout
    const skullG = ctx.createLinearGradient(cx - hr, hy - hr, cx + hr, hy + hr * 1.25);
    skullG.addColorStop(0, adjustHex(profile.skinColor, 1.2));
    skullG.addColorStop(0.55, profile.skinColor);
    skullG.addColorStop(1, '#120309');
    ctx.fillStyle = skullG;
    ctx.beginPath();
    ctx.moveTo(cx - hr * 0.92, hy - hr * 0.58);
    ctx.quadraticCurveTo(cx, hy - hr * 1.15, cx + hr * 0.92, hy - hr * 0.58);
    ctx.lineTo(cx + hr * 0.84, hy + hr * 0.18);
    ctx.lineTo(cx + hr * 0.42, hy + hr * 0.98);
    ctx.lineTo(cx, hy + hr * 1.12);
    ctx.lineTo(cx - hr * 0.42, hy + hr * 0.98);
    ctx.lineTo(cx - hr * 0.84, hy + hr * 0.18);
    ctx.closePath();
    ctx.fill();

    // Pointed dark goat beard
    ctx.fillStyle = '#0d0208';
    ctx.beginPath();
    ctx.moveTo(cx - hr * 0.36, hy + hr * 0.96);
    ctx.lineTo(cx, hy + hr * 1.85);
    ctx.lineTo(cx + hr * 0.36, hy + hr * 0.96);
    ctx.closePath();
    ctx.fill();

    // Forehead inverted pentagram star & horizontal goat-slit eyes
    ctx.fillStyle = '#ff9838';
    ctx.beginPath();
    ctx.arc(cx, hy - hr * 0.68, 1.7 * s, 0, Math.PI * 2);
    ctx.fill();

    for (const side of [-1, 1]) {
      const ex = cx + side * hr * 0.44;
      const ey = hy - hr * 0.14;
      ctx.fillStyle = '#120208';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 3.8 * s, 2.0 * s, side * -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff4238';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 3.1 * s, 1.45 * s, side * -0.25, 0, Math.PI * 2);
      ctx.fill();
      // Horizontal rectangular goat pupil slit
      ctx.fillStyle = '#ffe994';
      ctx.fillRect(ex - 2.0 * s, ey - 0.5 * s, 4.0 * s, 1.0 * s);
    }

    // Snout bridge + nostrils + snarling fangs
    ctx.strokeStyle = 'rgba(14,2,8,0.65)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 2 * s, hy - hr * 0.05);
    ctx.lineTo(cx - 2.8 * s, hy + hr * 0.58);
    ctx.moveTo(cx + 2 * s, hy - hr * 0.05);
    ctx.lineTo(cx + 2.8 * s, hy + hr * 0.58);
    ctx.stroke();

    const mouthOpen = speaking ? Math.abs(Math.sin(tick * 0.35)) * 2.5 * s : 0.8 * s;
    ctx.fillStyle = '#180208';
    ctx.beginPath();
    ctx.ellipse(cx, hy + hr * 0.82, 4.2 * s, Math.max(0.9 * s, mouthOpen), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2dec8';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * 2.5 * s, hy + hr * 0.78);
      ctx.lineTo(cx + side * 3.1 * s, hy + hr * 0.92);
      ctx.lineTo(cx + side * 1.7 * s, hy + hr * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  // 6. Humanoid / Titan Realistic Sculpted Head & Jawline
  if (characterId === 'gordafarid' || characterId === 'mehrnaz') {
    const hairG = ctx.createLinearGradient(cx - hr, hy - hr, cx + hr, hy + hr * 1.5);
    hairG.addColorStop(0, profile.hairColor);
    hairG.addColorStop(1, '#07040d');
    ctx.fillStyle = hairG;
    ctx.beginPath();
    ctx.moveTo(cx - hr * 1.08, hy - hr * 0.5);
    ctx.quadraticCurveTo(cx, hy - hr * 1.35, cx + hr * 1.08, hy - hr * 0.5);
    ctx.lineTo(cx + hr * 1.24, hy + hr * 1.5);
    ctx.quadraticCurveTo(cx, hy + hr * 1.75, cx - hr * 1.24, hy + hr * 1.5);
    ctx.closePath();
    ctx.fill();
  } else if (characterId === 'arsham') {
    // Back volume & tousled espresso waves framing neck/temples
    ctx.fillStyle = '#1b1110';
    ctx.beginPath();
    ctx.ellipse(cx, hy - hr * 0.3, hr * 1.15, hr * 1.02, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ears
  for (const side of [-1, 1]) {
    ctx.fillStyle = adjustHex(profile.skinColor, 0.82);
    ctx.beginPath();
    ctx.ellipse(cx + side * hr * 0.94, hy + hr * 0.08, 2.2 * s, 4.4 * s, side * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Angular Cranium, Cheekbones & Strong Chiseled Jaw (zero cartoon egg!)
  const skinG = ctx.createRadialGradient(
    cx - hr * 0.28,
    hy - hr * 0.28,
    hr * 0.12,
    cx + hr * 0.08,
    hy + hr * 0.1,
    hr * 1.32
  );
  skinG.addColorStop(0, characterId === 'arsham' ? '#fae0c2' : adjustHex(profile.skinColor, 1.08));
  skinG.addColorStop(0.58, profile.skinColor);
  skinG.addColorStop(1, characterId === 'arsham' ? '#b87c54' : adjustHex(profile.skinColor, 0.56));
  ctx.fillStyle = skinG;
  ctx.beginPath();
  ctx.moveTo(cx, hy - hr * 1.08);
  ctx.quadraticCurveTo(cx + hr * 0.94, hy - hr * 1.02, cx + hr * 0.96, hy - hr * 0.2);
  ctx.lineTo(cx + hr * 0.86, hy + hr * 0.32); // cheekbone
  ctx.lineTo(cx + hr * 0.62, hy + hr * 0.78); // jaw corner
  ctx.lineTo(cx + hr * 0.2, hy + hr * 1.08); // chin right
  ctx.lineTo(cx - hr * 0.2, hy + hr * 1.08); // chin left
  ctx.lineTo(cx - hr * 0.62, hy + hr * 0.78); // jaw corner
  ctx.lineTo(cx - hr * 0.86, hy + hr * 0.32); // cheekbone
  ctx.lineTo(cx - hr * 0.96, hy - hr * 0.2);
  ctx.quadraticCurveTo(cx - hr * 0.94, hy - hr * 1.02, cx, hy - hr * 1.08);
  ctx.closePath();
  ctx.fill();

  // Subtle Cheekbone & Jaw Rim Highlight (no comic black outline)
  ctx.strokeStyle = `${profile.accentColor}48`;
  ctx.lineWidth = 1.0 * s;
  ctx.beginPath();
  ctx.moveTo(cx - hr * 0.88, hy - hr * 0.18);
  ctx.lineTo(cx - hr * 0.82, hy + hr * 0.3);
  ctx.lineTo(cx - hr * 0.58, hy + hr * 0.76);
  ctx.stroke();

  // Subtle cheekbone & temple shadow planes
  ctx.fillStyle = 'rgba(28,12,24,0.16)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * hr * 0.86, hy + hr * 0.26);
    ctx.lineTo(cx + side * hr * 0.45, hy + hr * 0.46);
    ctx.lineTo(cx + side * hr * 0.62, hy + hr * 0.76);
    ctx.closePath();
    ctx.fill();
  }

  // Sculpted Nose Bridge, Tip & Wing Shadow
  const eyeY = hy - hr * 0.08;
  const eyeOff = hr * 0.41;
  const mouthY = hy + hr * 0.58;

  ctx.strokeStyle = adjustHex(profile.skinColor, 0.55);
  ctx.lineWidth = 1.2 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 0.6 * s, eyeY - 1.5 * s);
  ctx.lineTo(cx - 1.2 * s, hy + hr * 0.24);
  ctx.lineTo(cx + 1.5 * s, hy + hr * 0.28);
  ctx.stroke();
  ctx.fillStyle = 'rgba(32,12,18,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, hy + hr * 0.31, 2.5 * s, 1.0 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Recessed Almond Eyes under Brow Ridge Shadow (not huge round cartoon eyes!)
  for (const side of [-1, 1]) {
    const ex = cx + side * eyeOff;

    // Socket shadow
    ctx.fillStyle = 'rgba(20,8,24,0.32)';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY - 0.5 * s, 4.4 * s, 2.5 * s, side * -0.1, 0, Math.PI * 2);
    ctx.fill();

    if (blink && !speaking && mood !== 'angry') {
      ctx.strokeStyle = '#241420';
      ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      ctx.moveTo(ex - 3.2 * s, eyeY);
      ctx.lineTo(ex + 3.2 * s, eyeY);
      ctx.stroke();
    } else {
      const eyeCol =
        characterId === 'aqrab'
          ? '#b8e838'
          : characterId === 'bahman'
            ? '#74dcff'
            : characterId === 'sepahbod'
              ? '#ffd27a'
              : characterId === 'div' || characterId === 'zahhak'
                ? '#ff3d2c'
                : mood === 'mystic'
                  ? '#ffd27a'
                  : characterId === 'arsham'
                    ? '#351f16'
                    : '#221426';

      const eh = mood === 'wounded' ? 1.35 * s : mood === 'angry' || mood === 'determined' ? 1.55 * s : 1.8 * s;
      const ew = 3.55 * s;
      ctx.fillStyle = isEvil ? '#260c14' : '#f6efe6';
      ctx.beginPath();
      ctx.moveTo(ex - ew, eyeY);
      ctx.quadraticCurveTo(ex, eyeY - eh * 1.4, ex + ew, eyeY);
      ctx.quadraticCurveTo(ex, eyeY + eh * 1.2, ex - ew, eyeY);
      ctx.closePath();
      ctx.fill();

      // Iris + crisp dark pupil
      ctx.fillStyle = eyeCol;
      ctx.beginPath();
      ctx.arc(ex, eyeY, 1.55 * s, 0, Math.PI * 2);
      ctx.fill();
      if (!isEvil && mood !== 'mystic') {
        ctx.fillStyle = '#140908';
        ctx.beginPath();
        ctx.arc(ex, eyeY, 0.78 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Upper eyelid crease
      ctx.strokeStyle = 'rgba(18,8,24,0.85)';
      ctx.lineWidth = 1.15 * s;
      ctx.beginPath();
      ctx.moveTo(ex - ew - 0.4 * s, eyeY + 0.2 * s);
      ctx.quadraticCurveTo(ex, eyeY - eh * 1.55, ex + ew + 0.4 * s, eyeY + 0.2 * s);
      ctx.stroke();

      // Tiny crisp specular highlight
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(ex - 0.52 * s, eyeY - 0.52 * s, 0.48 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Defined Realistic Eyebrows
    ctx.strokeStyle = adjustHex(profile.hairColor, 0.9);
    ctx.lineWidth = characterId === 'arsham' ? 1.85 * s : 1.65 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'angry' || mood === 'determined') {
      ctx.moveTo(ex - side * 4.1 * s, eyeY - 4.7 * s);
      ctx.quadraticCurveTo(ex, eyeY - 4.4 * s, ex + side * 3.4 * s, eyeY - 3.1 * s);
    } else if (mood === 'worried' || mood === 'wounded') {
      ctx.moveTo(ex - side * 4.2 * s, eyeY - 3.0 * s);
      ctx.lineTo(ex + side * 3.4 * s, eyeY - 5.2 * s);
    } else if (mood === 'joyful') {
      ctx.moveTo(ex - 3.6 * s, eyeY - 4.0 * s);
      ctx.quadraticCurveTo(ex, eyeY - 5.6 * s, ex + 3.6 * s, eyeY - 4.0 * s);
    } else {
      ctx.moveTo(ex - 3.9 * s, eyeY - 4.1 * s);
      ctx.quadraticCurveTo(ex, eyeY - 5.0 * s, ex + 3.8 * s, eyeY - 4.2 * s);
    }
    ctx.stroke();
  }

  // Facial Hair (Mobed, Qaren, Arsham)
  if (characterId === 'mobed') {
    const bgG = ctx.createLinearGradient(cx, hy + 4 * s, cx, hy + hr * 1.85);
    bgG.addColorStop(0, '#eae3d6');
    bgG.addColorStop(1, '#8c837a');
    ctx.fillStyle = bgG;
    ctx.beginPath();
    ctx.moveTo(cx - hr * 0.72, hy + hr * 0.34);
    ctx.quadraticCurveTo(cx, hy + hr * 1.95, cx + hr * 0.72, hy + hr * 0.34);
    ctx.lineTo(cx + hr * 0.42, hy + hr * 0.96);
    ctx.quadraticCurveTo(cx, hy + hr * 1.2, cx - hr * 0.42, hy + hr * 0.96);
    ctx.closePath();
    ctx.fill();
  } else if (characterId === 'qaren') {
    const qgG = ctx.createLinearGradient(cx, hy + 4 * s, cx, hy + hr * 1.45);
    qgG.addColorStop(0, '#36211a');
    qgG.addColorStop(1, '#140b09');
    ctx.fillStyle = qgG;
    ctx.beginPath();
    ctx.moveTo(cx - hr * 0.78, hy + hr * 0.35);
    ctx.quadraticCurveTo(cx, hy + hr * 1.5, cx + hr * 0.78, hy + hr * 0.35);
    ctx.lineTo(cx + hr * 0.44, hy + hr * 0.86);
    ctx.quadraticCurveTo(cx, hy + hr * 1.02, cx - hr * 0.44, hy + hr * 0.86);
    ctx.closePath();
    ctx.fill();
  }
  // Note: Arsham (Haman) wears clean-shaven chiseled jawline matching the Simurgh Knight sheet.

  // Shaded Two-Tone Lips + Lip-Sync Speaking State
  const speakOpen = speaking ? Math.abs(Math.sin(tick * 0.34)) * 2.4 * s : 0;
  if (speaking && speakOpen > 0.75 * s) {
    ctx.fillStyle = '#2d0d14';
    ctx.beginPath();
    ctx.ellipse(cx, mouthY, 4.0 * s, speakOpen, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(170,95,90,0.45)';
    ctx.fillRect(cx - 2.6 * s, mouthY + speakOpen * 0.55, 5.2 * s, 1.0 * s);
  } else {
    const cornerDy =
      mood === 'joyful' ? -1.0 * s : mood === 'worried' || mood === 'wounded' || mood === 'angry' ? 0.9 * s : 0;
    // Upper lip (warm clay shadow)
    ctx.strokeStyle = characterId === 'arsham' ? '#9e5d4a' : adjustHex(profile.skinColor, 0.58);
    ctx.lineWidth = 1.35 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 4.3 * s, mouthY + cornerDy);
    ctx.quadraticCurveTo(cx, mouthY - 0.7 * s, cx + 4.3 * s, mouthY + cornerDy);
    ctx.stroke();
    // Subtle lower lip catchlight
    ctx.strokeStyle = characterId === 'arsham' ? '#f4cba7' : adjustHex(profile.skinColor, 0.94);
    ctx.lineWidth = 1.15 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 2.6 * s, mouthY + 1.45 * s + cornerDy * 0.5);
    ctx.lineTo(cx + 2.6 * s, mouthY + 1.45 * s + cornerDy * 0.5);
    ctx.stroke();
  }

  // 7. Authentic Persian Headgear & Monster Crowns / Horns
  if (characterId === 'arsham') {
    // Neat short wavy dark espresso hair framing open sculpted forehead (matching reference sheet)
    const hairG = ctx.createLinearGradient(cx - hr, hy - hr * 1.35, cx + hr, hy);
    hairG.addColorStop(0, '#3a241f');
    hairG.addColorStop(0.55, '#241614');
    hairG.addColorStop(1, '#120a0a');
    ctx.fillStyle = hairG;
    ctx.beginPath();
    ctx.moveTo(cx - hr * 1.02, hy - hr * 0.16);
    ctx.quadraticCurveTo(cx - hr * 1.12, hy - hr * 0.96, cx - hr * 0.42, hy - hr * 1.34);
    ctx.quadraticCurveTo(cx + hr * 0.08, hy - hr * 1.44, cx + hr * 0.58, hy - hr * 1.28);
    ctx.quadraticCurveTo(cx + hr * 1.1, hy - hr * 0.96, cx + hr * 1.01, hy - hr * 0.16);
    ctx.quadraticCurveTo(cx + hr * 0.88, hy - hr * 0.78, cx + hr * 0.36, hy - hr * 0.86);
    ctx.quadraticCurveTo(cx + hr * 0.02, hy - hr * 0.76, cx - hr * 0.36, hy - hr * 0.88);
    ctx.quadraticCurveTo(cx - hr * 0.88, hy - hr * 0.78, cx - hr * 1.02, hy - hr * 0.16);
    ctx.closePath();
    ctx.fill();

    // Subtle sculpted top wave sheen
    ctx.strokeStyle = 'rgba(138,95,74,0.48)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(cx - hr * 0.52, hy - hr * 1.16);
    ctx.quadraticCurveTo(cx - hr * 0.05, hy - hr * 1.04, cx + hr * 0.34, hy - hr * 0.92);
    ctx.moveTo(cx + hr * 0.14, hy - hr * 1.24);
    ctx.quadraticCurveTo(cx + hr * 0.62, hy - hr * 1.06, cx + hr * 0.82, hy - hr * 0.72);
    ctx.stroke();
  } else if (characterId === 'gordafarid') {
    const cirG = ctx.createLinearGradient(cx - hr, 0, cx + hr, 0);
    cirG.addColorStop(0, '#1f7a94');
    cirG.addColorStop(0.5, '#7ff3ff');
    cirG.addColorStop(1, '#1f7a94');
    ctx.fillStyle = cirG;
    ctx.fillRect(cx - hr * 1.0, hy - hr * 0.72, hr * 2.0, 4.2 * s);
    ctx.fillStyle = '#f6d98a';
    ctx.beginPath();
    ctx.moveTo(cx, hy - hr * 1.08);
    ctx.lineTo(cx + 4.5 * s, hy - hr * 0.65);
    ctx.lineTo(cx - 4.5 * s, hy - hr * 0.65);
    ctx.closePath();
    ctx.fill();
  } else if (characterId === 'mobed') {
    const turG = ctx.createRadialGradient(cx - 5 * s, hy - hr * 0.85, 2 * s, cx, hy - hr * 0.75, hr * 1.3);
    turG.addColorStop(0, '#f7f1e2');
    turG.addColorStop(0.68, '#d4c8ad');
    turG.addColorStop(1, '#7a6f59');
    ctx.fillStyle = turG;
    ctx.beginPath();
    ctx.ellipse(cx, hy - hr * 0.72, hr * 1.2, hr * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,154,56,0.75)';
    ctx.lineWidth = 1.4 * s;
    ctx.stroke();
    ctx.fillStyle = '#ff6b35';
    ctx.beginPath();
    ctx.arc(cx, hy - hr * 0.72, 2.2 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (characterId === 'mehrnaz') {
    ctx.strokeStyle = '#9b8ce8';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.arc(cx, hy - 2 * s, hr * 1.08, Math.PI * 0.92, Math.PI * 2.08);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(cx, hy - hr * 0.86, 2.8 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (characterId === 'qaren') {
    ctx.fillStyle = '#484056';
    ctx.fillRect(cx - hr * 1.02, hy - hr * 0.7, hr * 2.04, 5 * s);
    ctx.fillStyle = '#d9534f';
    ctx.beginPath();
    ctx.arc(cx, hy - hr * 0.56, 2.4 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (characterId === 'div' || characterId === 'haman' || characterId === 'bahman') {
    for (const side of [-1, 1]) {
      ctx.strokeStyle = characterId === 'bahman' ? '#7fe8ff' : characterId === 'haman' ? '#6a7852' : '#4a3d66';
      ctx.lineWidth = 4.2 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + side * hr * 0.62, hy - hr * 0.58);
      ctx.quadraticCurveTo(cx + side * hr * 1.45, hy - hr * 0.85, cx + side * hr * 1.15, hy - hr * 1.55);
      ctx.stroke();
    }
  } else if (characterId === 'aqrab') {
    ctx.fillStyle = '#b88b32';
    ctx.beginPath();
    ctx.moveTo(cx - hr * 0.88, hy - hr * 0.58);
    ctx.lineTo(cx - hr * 1.12, hy - hr * 1.18);
    ctx.lineTo(cx - hr * 0.35, hy - hr * 0.8);
    ctx.lineTo(cx, hy - hr * 1.25);
    ctx.lineTo(cx + hr * 0.35, hy - hr * 0.8);
    ctx.lineTo(cx + hr * 1.12, hy - hr * 1.18);
    ctx.lineTo(cx + hr * 0.88, hy - hr * 0.58);
    ctx.closePath();
    ctx.fill();
  } else if (characterId === 'sepahbod') {
    const shG = ctx.createLinearGradient(cx - hr, hy - hr * 1.3, cx + hr, hy);
    shG.addColorStop(0, '#443658');
    shG.addColorStop(1, '#161020');
    ctx.fillStyle = shG;
    ctx.beginPath();
    ctx.moveTo(cx - hr * 1.04, hy - hr * 0.2);
    ctx.quadraticCurveTo(cx, hy - hr * 1.4, cx + hr * 1.04, hy - hr * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d9ad56';
    ctx.lineWidth = 1.6 * s;
    ctx.stroke();
    ctx.fillStyle = '#d9ad56';
    ctx.fillRect(cx - 1.6 * s, hy - hr * 0.25, 3.2 * s, hr * 0.5);
  } else if (characterId === 'zahhak') {
    ctx.fillStyle = '#b88228';
    ctx.beginPath();
    ctx.moveTo(cx - hr * 0.95, hy - hr * 0.65);
    ctx.lineTo(cx - hr * 0.82, hy - hr * 1.28);
    ctx.lineTo(cx - hr * 0.38, hy - hr * 0.86);
    ctx.lineTo(cx, hy - hr * 1.36);
    ctx.lineTo(cx + hr * 0.38, hy - hr * 0.86);
    ctx.lineTo(cx + hr * 0.82, hy - hr * 1.28);
    ctx.lineTo(cx + hr * 0.95, hy - hr * 0.65);
    ctx.closePath();
    ctx.fill();
  }
}
