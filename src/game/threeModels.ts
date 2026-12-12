import * as THREE from 'three';
import { CHARACTERS } from './characters';
import type { CharacterId, CustomHeroProfile, SwordStyleId } from './types';
import { buildSpriteHero3D, buildSpriteWeapon3D } from './threeSprites';
import { getBowTierByLevel, getMaceTierByLevel, getTierByLevel, getTierByStyle } from './weapons';

export interface AnimatedRigRefs {
  root: THREE.Group;
  kind: 'character' | 'weapon';
  head?: THREE.Object3D;
  torso?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  cape?: THREE.Object3D;
  plume?: THREE.Object3D;
  shield?: THREE.Object3D;
  backShield?: THREE.Object3D;
  wingsLeft?: THREE.Object3D;
  wingsRight?: THREE.Object3D;
  astroRings?: THREE.Object3D[];
  serpents?: THREE.Object3D[];
  flameOrb?: THREE.Object3D;
  explodeParts: Array<{ obj: THREE.Object3D; basePos: THREE.Vector3; offset: THREE.Vector3 }>;
}

const textureCache: Record<string, THREE.CanvasTexture> = {};

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap?: THREE.CanvasTexture;
}

const pbrCache: Record<string, PBRTextureSet> = {};

function makeCanvasTexture(
  key: string,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  srgb = true,
  size = 256
): THREE.CanvasTexture {
  if (textureCache[key]) return textureCache[key];
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  textureCache[key] = tex;
  return tex;
}

function heightCanvasToNormalTexture(
  key: string,
  heightCanvas: HTMLCanvasElement,
  strength = 2.6
): THREE.CanvasTexture {
  if (textureCache[key]) return textureCache[key];
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hCtx = heightCanvas.getContext('2d')!;
  const src = hCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const oCtx = outCanvas.getContext('2d')!;
  const outImg = oCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const invLen = 1 / Math.hypot(dX, dY, 1);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round(((-dX * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round(((-dY * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  oCtx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  textureCache[key] = tex;
  return tex;
}

function buildPBRSet(
  cacheKey: string,
  size: number,
  normalStrength: number,
  painter: (
    albedo: CanvasRenderingContext2D,
    height: CanvasRenderingContext2D,
    rough: CanvasRenderingContext2D,
    metal: CanvasRenderingContext2D,
    w: number,
    h: number
  ) => void
): PBRTextureSet {
  if (pbrCache[cacheKey]) return pbrCache[cacheKey];

  const aC = document.createElement('canvas');
  const hC = document.createElement('canvas');
  const rC = document.createElement('canvas');
  const mC = document.createElement('canvas');
  for (const c of [aC, hC, rC, mC]) {
    c.width = size;
    c.height = size;
  }
  const aCtx = aC.getContext('2d')!;
  const hCtx = hC.getContext('2d')!;
  const rCtx = rC.getContext('2d')!;
  const mCtx = mC.getContext('2d')!;

  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#888888';
  rCtx.fillRect(0, 0, size, size);
  mCtx.fillStyle = '#181818';
  mCtx.fillRect(0, 0, size, size);

  painter(aCtx, hCtx, rCtx, mCtx, size, size);

  const map = new THREE.CanvasTexture(aC);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const normalMap = heightCanvasToNormalTexture(`${cacheKey}-norm`, hC, normalStrength);

  const roughnessMap = new THREE.CanvasTexture(rC);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 8;

  const metalnessMap = new THREE.CanvasTexture(mC);
  metalnessMap.wrapS = THREE.RepeatWrapping;
  metalnessMap.wrapT = THREE.RepeatWrapping;
  metalnessMap.anisotropy = 8;

  const set: PBRTextureSet = { map, normalMap, roughnessMap, metalnessMap };
  pbrCache[cacheKey] = set;
  return set;
}

export function getPersianMarblePBR(): PBRTextureSet {
  return buildPBRSet('marble-pbr-v2', 512, 2.2, (a, h, r, m, w, ht) => {
    const g = a.createLinearGradient(0, 0, w, ht);
    g.addColorStop(0, '#2a1f42');
    g.addColorStop(0.5, '#1a122c');
    g.addColorStop(1, '#31234a');
    a.fillStyle = g;
    a.fillRect(0, 0, w, ht);

    r.fillStyle = '#5c5c5c';
    r.fillRect(0, 0, w, ht);
    m.fillStyle = '#121212';
    m.fillRect(0, 0, w, ht);

    // Organic stone mineral blotches
    for (let i = 0; i < 420; i++) {
      const px = (i * 197) % w;
      const py = (i * 313) % ht;
      const rad = 6 + (i % 14);
      a.fillStyle = i % 2 === 0 ? 'rgba(255,244,225,0.03)' : 'rgba(6,2,14,0.09)';
      a.beginPath();
      a.arc(px, py, rad, 0, Math.PI * 2);
      a.fill();
      h.fillStyle = i % 2 === 0 ? '#8c8c8c' : '#747474';
      h.beginPath();
      h.arc(px, py, rad, 0, Math.PI * 2);
      h.fill();
    }

    // Golden inlaid veins (glossy & metallic)
    for (let i = 0; i < 18; i++) {
      const sx = (i * 61) % w;
      const ex = (i * 139) % w;
      a.strokeStyle = i % 3 === 0 ? 'rgba(246, 206, 108, 0.34)' : 'rgba(217, 164, 65, 0.16)';
      a.lineWidth = i % 3 === 0 ? 2.4 : 1.3;
      h.strokeStyle = '#a8a8a8';
      h.lineWidth = 2;
      r.strokeStyle = '#303030';
      r.lineWidth = 2.6;
      m.strokeStyle = i % 3 === 0 ? '#d8d8d8' : '#787878';
      m.lineWidth = 2.4;

      for (const ctx of [a, h, r, m]) {
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.bezierCurveTo(w * 0.28 + ((i * 29) % 120), (i * 87) % ht, w * 0.72, (i * 143) % ht, ex, ht);
        ctx.stroke();
      }
    }

    // Chiseled tile bevel border
    a.strokeStyle = 'rgba(232, 184, 78, 0.32)';
    a.lineWidth = 4;
    a.strokeRect(10, 10, w - 20, ht - 20);
    h.strokeStyle = '#404040';
    h.lineWidth = 5;
    h.strokeRect(10, 10, w - 20, ht - 20);
    m.strokeStyle = '#e0e0e0';
    m.lineWidth = 4;
    m.strokeRect(10, 10, w - 20, ht - 20);
  });
}

export function getPersianMarbleTexture(): THREE.CanvasTexture {
  return getPersianMarblePBR().map;
}

export function getDamascusBladePBR(tint: string): PBRTextureSet {
  return buildPBRSet(`damascus-pbr-${tint}`, 512, 2.4, (a, h, r, m, w, ht) => {
    a.fillStyle = tint;
    a.fillRect(0, 0, w, ht);
    r.fillStyle = '#363636';
    r.fillRect(0, 0, w, ht);
    m.fillStyle = '#ededed';
    m.fillRect(0, 0, w, ht);

    // Acid-etched Damascus fold layers
    for (let y = 0; y < ht; y += 9) {
      const dark = (y / 9) % 2 === 0;
      a.strokeStyle = dark ? 'rgba(255,255,255,0.28)' : 'rgba(22,18,32,0.18)';
      a.lineWidth = 2.0;
      h.strokeStyle = dark ? '#9a9a9a' : '#646464';
      h.lineWidth = 2.2;
      r.strokeStyle = dark ? '#262626' : '#585858';
      r.lineWidth = 2.2;

      for (const ctx of [a, h, r]) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 12) {
          const yy = y + Math.sin(x * 0.065 + y * 0.04) * 5.2 + Math.cos(x * 0.14 - y * 0.02) * 2.2;
          if (x === 0) ctx.moveTo(x, yy);
          else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
    }

    // Fine directional brushed polish micro-grooves
    a.strokeStyle = 'rgba(255,255,255,0.06)';
    a.lineWidth = 1;
    for (let x = 0; x < w; x += 6) {
      a.beginPath();
      a.moveTo(x, 0);
      a.lineTo(x, ht);
      a.stroke();
    }
  });
}

export function getDamascusBladeTexture(tint: string): THREE.CanvasTexture {
  return getDamascusBladePBR(tint).map;
}

export function getLamellarArmorPBR(baseHex: string): PBRTextureSet {
  return buildPBRSet(`lamellar-pbr-${baseHex}`, 512, 3.1, (a, h, r, m, w, ht) => {
    a.fillStyle = baseHex;
    a.fillRect(0, 0, w, ht);
    h.fillStyle = '#585858';
    h.fillRect(0, 0, w, ht);
    r.fillStyle = '#626262';
    r.fillRect(0, 0, w, ht);
    m.fillStyle = '#c8c8c8';
    m.fillRect(0, 0, w, ht);

    const rows = 10;
    const cols = 12;
    const cw = w / cols;
    const rh = ht / rows;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const px = (col * cw + ((row % 2) * cw) / 2) % w;
        const py = row * rh;
        a.fillStyle = (row + col) % 2 === 0 ? 'rgba(255,244,210,0.18)' : 'rgba(18,10,28,0.22)';
        a.fillRect(px + 2, py + 2, cw - 4, rh - 4);
        a.strokeStyle = 'rgba(255,220,130,0.42)';
        a.lineWidth = 2;
        a.strokeRect(px + 2, py + 2, cw - 4, rh - 4);

        // Embossed plate crown in height map + glossy edge in roughness map
        h.fillStyle = '#a2a2a2';
        h.fillRect(px + 3, py + 3, cw - 6, rh - 6);
        h.strokeStyle = '#303030';
        h.lineWidth = 3;
        h.strokeRect(px + 1, py + 1, cw - 2, rh - 2);

        r.fillStyle = (row + col) % 2 === 0 ? '#424242' : '#585858';
        r.fillRect(px + 3, py + 3, cw - 6, rh - 6);

        // Twin brass rivets per scale
        for (const rxOff of [cw * 0.3, cw * 0.7]) {
          a.fillStyle = '#ffe599';
          a.beginPath();
          a.arc(px + rxOff, py + rh * 0.32, 2.6, 0, Math.PI * 2);
          a.fill();
          h.fillStyle = '#dcdcdc';
          h.beginPath();
          h.arc(px + rxOff, py + rh * 0.32, 3, 0, Math.PI * 2);
          h.fill();
          m.fillStyle = '#f5f5f5';
          m.beginPath();
          m.arc(px + rxOff, py + rh * 0.32, 3, 0, Math.PI * 2);
          m.fill();
        }
      }
    }
  });
}

export function getLamellarArmorTexture(baseHex: string): THREE.CanvasTexture {
  return getLamellarArmorPBR(baseHex).map;
}

export function getPersianShieldPBR(): PBRTextureSet {
  return buildPBRSet('persian-shield-pbr', 512, 3.0, (a, h, r, m, w, ht) => {
    const cx = w / 2;
    const cy = ht / 2;
    a.fillStyle = '#2d173f';
    a.fillRect(0, 0, w, ht);
    h.fillStyle = '#606060';
    h.fillRect(0, 0, w, ht);
    r.fillStyle = '#383838';
    r.fillRect(0, 0, w, ht);
    m.fillStyle = '#909090';
    m.fillRect(0, 0, w, ht);

    const rad = a.createRadialGradient(cx, cy, 16, cx, cy, w * 0.48);
    rad.addColorStop(0, '#ffe394');
    rad.addColorStop(0.26, '#c48128');
    rad.addColorStop(0.56, '#841b28');
    rad.addColorStop(0.84, '#243c82');
    rad.addColorStop(1, '#e6b24a');
    a.fillStyle = rad;
    a.beginPath();
    a.arc(cx, cy, w * 0.48, 0, Math.PI * 2);
    a.fill();

    // Domed boss elevation
    const hRad = h.createRadialGradient(cx, cy, 12, cx, cy, w * 0.48);
    hRad.addColorStop(0, '#ededed');
    hRad.addColorStop(0.35, '#a8a8a8');
    hRad.addColorStop(0.95, '#686868');
    h.fillStyle = hRad;
    h.beginPath();
    h.arc(cx, cy, w * 0.48, 0, Math.PI * 2);
    h.fill();

    a.strokeStyle = '#ffebad';
    a.lineWidth = 4.5;
    h.strokeStyle = '#ffffff';
    h.lineWidth = 5;
    r.strokeStyle = '#282828';
    r.lineWidth = 5;
    m.strokeStyle = '#f2f2f2';
    m.lineWidth = 5;

    for (let k = 0; k < 16; k++) {
      const ang = (k * Math.PI * 2) / 16;
      for (const ctx of [a, h, r, m]) {
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * 44, cy + Math.sin(ang) * 44);
        ctx.lineTo(cx + Math.cos(ang) * (w * 0.45), cy + Math.sin(ang) * (w * 0.45));
        ctx.stroke();
      }
    }
    for (const radius of [w * 0.22, w * 0.34, w * 0.45]) {
      for (const ctx of [a, h, r, m]) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  });
}

export function getPersianShieldTexture(): THREE.CanvasTexture {
  return getPersianShieldPBR().map;
}

export function getRoyalSilkPBR(baseHex: string): PBRTextureSet {
  return buildPBRSet(`silk-pbr-${baseHex}`, 512, 1.9, (a, h, r, m, w, ht) => {
    a.fillStyle = baseHex;
    a.fillRect(0, 0, w, ht);
    h.fillStyle = '#7c7c7c';
    h.fillRect(0, 0, w, ht);
    r.fillStyle = '#b4b4b4';
    r.fillRect(0, 0, w, ht);
    m.fillStyle = '#0c0c0c';
    m.fillRect(0, 0, w, ht);

    // Fine warp/weft thread weave
    for (let y = 0; y < ht; y += 6) {
      a.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
      a.fillRect(0, y, w, 3);
      h.fillStyle = y % 12 === 0 ? '#8c8c8c' : '#6e6e6e';
      h.fillRect(0, y, w, 3);
    }
    for (let x = 0; x < w; x += 6) {
      h.fillStyle = x % 12 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)';
      h.fillRect(x, 0, 2, ht);
    }

    // Gold damask brocade diamonds
    a.strokeStyle = 'rgba(246, 217, 138, 0.3)';
    a.lineWidth = 2;
    h.strokeStyle = '#bcbcbc';
    h.lineWidth = 2.2;
    r.strokeStyle = '#484848';
    r.lineWidth = 2.4;
    m.strokeStyle = '#c8c8c8';
    m.lineWidth = 2.4;

    for (let y = 0; y < ht; y += 32) {
      for (let x = 0; x < w; x += 32) {
        for (const ctx of [a, h, r, m]) {
          ctx.beginPath();
          ctx.moveTo(x + 16, y + 4);
          ctx.lineTo(x + 28, y + 16);
          ctx.lineTo(x + 16, y + 28);
          ctx.lineTo(x + 4, y + 16);
          ctx.closePath();
          ctx.stroke();
        }
      }
    }

    // Gold trim hem
    a.fillStyle = 'rgba(224, 174, 72, 0.62)';
    a.fillRect(0, ht - 26, w, 16);
    a.fillRect(0, 0, 14, ht);
    a.fillRect(w - 14, 0, 14, ht);
    m.fillStyle = '#dcdcdc';
    m.fillRect(0, ht - 26, w, 16);
    r.fillStyle = '#3c3c3c';
    r.fillRect(0, ht - 26, w, 16);
  });
}

export function getRoyalSilkTexture(baseHex: string): THREE.CanvasTexture {
  return getRoyalSilkPBR(baseHex).map;
}

export function getCraftWoodPBR(baseHex: string): PBRTextureSet {
  return buildPBRSet(`wood-pbr-${baseHex}`, 256, 2.2, (a, h, r, m, w, ht) => {
    a.fillStyle = baseHex;
    a.fillRect(0, 0, w, ht);
    r.fillStyle = '#8c8c8c';
    r.fillRect(0, 0, w, ht);
    m.fillStyle = '#0a0a0a';
    m.fillRect(0, 0, w, ht);

    for (let x = 0; x < w; x += 5) {
      const shade = (x * 13) % 2 === 0;
      a.strokeStyle = shade ? 'rgba(255,220,180,0.08)' : 'rgba(15,8,4,0.22)';
      a.lineWidth = 2;
      h.strokeStyle = shade ? '#969696' : '#646464';
      h.lineWidth = 2;
      r.strokeStyle = shade ? '#767676' : '#a4a4a4';
      r.lineWidth = 2;
      for (const ctx of [a, h, r]) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + 8, ht * 0.35, x - 8, ht * 0.7, x, ht);
        ctx.stroke();
      }
    }
  });
}

function registerExplode(
  rig: AnimatedRigRefs,
  obj: THREE.Object3D,
  ox: number,
  oy: number,
  oz: number
): void {
  rig.explodeParts.push({
    obj,
    basePos: obj.position.clone(),
    offset: new THREE.Vector3(ox, oy, oz),
  });
}

function createShamshirShape(length = 1.65, curve = 0.24): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.04, 0);
  s.lineTo(0.04, 0);
  s.quadraticCurveTo(0.055 + curve * 0.35, length * 0.45, 0.035 + curve * 0.85, length * 0.86);
  s.quadraticCurveTo(0.015 + curve, length * 0.98, curve + 0.01, length);
  s.quadraticCurveTo(-0.02 + curve * 0.72, length * 0.82, -0.04, length * 0.38);
  s.closePath();
  return s;
}

// Original procedural model, kept for reference; the showcase now uses the design-sheet art below.
export function buildLegacy3DSword(styleId: SwordStyleId, tierLevel?: number): AnimatedRigRefs {

  const tier = typeof tierLevel === 'number' ? getTierByLevel(tierLevel) : getTierByStyle(styleId);
  const norm = tier.level / 9;
  const root = new THREE.Group();
  const rig: AnimatedRigRefs = { root, kind: 'weapon', explodeParts: [] };

  const bladeColor = new THREE.Color(tier.bladeColor);
  const guardColor = new THREE.Color(tier.guardColor);
  const emissive =
    styleId === 'simorgh'
      ? new THREE.Color('#35b8ff')
      : styleId === 'azargoshnasp'
        ? new THREE.Color('#ff5722')
        : styleId === 'golden'
          ? new THREE.Color('#a87412')
          : new THREE.Color('#000000');

  const bladePBR = getDamascusBladePBR(tier.bladeColor);
  const gripHex = styleId === 'simorgh' ? '#1c446e' : styleId === 'azargoshnasp' ? '#4f1818' : '#3d251e';
  const gripPBR = getCraftWoodPBR(gripHex);

  const bladeMat = new THREE.MeshPhysicalMaterial({
    color: bladeColor,
    map: bladePBR.map,
    normalMap: bladePBR.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: bladePBR.roughnessMap,
    metalnessMap: bladePBR.metalnessMap,
    metalness: 0.96,
    roughness: styleId === 'golden' ? 0.9 : 0.82,
    anisotropy: 0.84,
    clearcoat: 0.34,
    clearcoatRoughness: 0.14,
    emissive,
    emissiveIntensity:
      styleId === 'azargoshnasp'
        ? 0.28 + norm * 0.24
        : styleId === 'simorgh'
          ? 0.26 + norm * 0.26
          : styleId === 'golden'
            ? 0.08 + norm * 0.12
            : 0.04 + norm * 0.08,
  });
  const guardMat = new THREE.MeshPhysicalMaterial({
    color: guardColor,
    metalness: 0.94,
    roughness: 0.22,
    anisotropy: 0.72,
    clearcoat: 0.28,
    clearcoatRoughness: 0.18,
  });
  const gripMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: gripPBR.map,
    normalMap: gripPBR.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: gripPBR.roughnessMap,
    roughness: 0.95,
    metalness: 0.08,
    clearcoat: 0.16,
  });
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: styleId === 'simorgh' ? '#7fe8ff' : styleId === 'azargoshnasp' ? '#ff7034' : '#ffe082',
    emissive: styleId === 'simorgh' ? '#4cd3ff' : styleId === 'azargoshnasp' ? '#ff5114' : '#ffb300',
    emissiveIntensity: 0.7 + norm * 0.45,
    roughness: 0.08,
    metalness: 0.16,
    ior: 1.85,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    iridescence: 0.9,
    iridescenceIOR: 1.42,
  });

  const assembly = new THREE.Group();
  assembly.position.set(0, 0.55, 0);

  // 1. Curved Shamshir Blade (ExtrudeGeometry)
  const bladeGeo = new THREE.ExtrudeGeometry(createShamshirShape(1.52 + norm * 0.34, 0.24 + norm * 0.04), {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -0.011);
  const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
  bladeMesh.position.set(0, 0.08, 0);
  bladeMesh.castShadow = true;
  assembly.add(bladeMesh);
  registerExplode(rig, bladeMesh, 0, 0.45, 0);

  // 2. Central Fuller Inlay Spine
  const fullerGeo = new THREE.ExtrudeGeometry(createShamshirShape(1.15, 0.18), {
    depth: 0.03,
    bevelEnabled: false,
  });
  fullerGeo.scale(0.32, 0.92, 1);
  fullerGeo.translate(-0.005, 0.12, -0.015);
  const fullerMesh = new THREE.Mesh(fullerGeo, styleId === 'iron' ? guardMat : gemMat);
  assembly.add(fullerMesh);
  registerExplode(rig, fullerMesh, 0, 0.35, 0.25);

  // 3. Crossguard Core + Quillons (wings)
  const guardGroup = new THREE.Group();
  const guardBar = new THREE.Mesh(new THREE.BoxGeometry(0.34 + norm * 0.14, 0.055, 0.08), guardMat);
  guardBar.castShadow = true;
  guardGroup.add(guardBar);

  for (const side of [-1, 1]) {
    const quillon = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.16, 8), guardMat);
    quillon.position.set(side * (0.18 + norm * 0.07), styleId === 'simorgh' ? 0.03 : -0.01, 0);
    quillon.rotation.z = side * (styleId === 'simorgh' ? -0.9 : 1.15);
    guardGroup.add(quillon);
  }
  const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), gemMat);
  guardGem.position.set(0, 0, 0.042);
  guardGroup.add(guardGem);
  assembly.add(guardGroup);
  registerExplode(rig, guardGroup, 0, 0.05, 0);

  // 4. Lathe Grip
  const gripPoints = [
    new THREE.Vector2(0.022, 0),
    new THREE.Vector2(0.034, -0.07),
    new THREE.Vector2(0.026, -0.15),
    new THREE.Vector2(0.034, -0.23),
    new THREE.Vector2(0.024, -0.32),
  ];
  const gripGeo = new THREE.LatheGeometry(gripPoints, 14);
  const gripMesh = new THREE.Mesh(gripGeo, gripMat);
  gripMesh.castShadow = true;
  assembly.add(gripMesh);
  registerExplode(rig, gripMesh, 0, -0.22, 0);

  // 5. Ribbed Brass Collar & Pommel Finial
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 14), guardMat);
  collar.position.set(0, -0.03, 0);
  assembly.add(collar);
  registerExplode(rig, collar, 0, -0.12, 0);

  const pommelGroup = new THREE.Group();
  pommelGroup.position.set(0, -0.36, 0);
  const pommelCap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), guardMat);
  pommelGroup.add(pommelCap);
  const pommelGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), gemMat);
  pommelGem.position.set(0, -0.055, 0);
  pommelGroup.add(pommelGem);
  assembly.add(pommelGroup);
  registerExplode(rig, pommelGroup, 0, -0.45, 0);

  // 6. Tier-specific Ornamentation (Azargoshnasp flame-fins or Simorgh crest)
  if (styleId === 'azargoshnasp' || styleId === 'simorgh') {
    const ornamentGroup = new THREE.Group();
    ornamentGroup.position.set(0.04, 0.52, 0);
    for (let k = 0; k < 3; k++) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.14, 6), gemMat);
      fin.position.set(0.04 + k * 0.035, k * 0.28, 0);
      fin.rotation.z = -0.55;
      ornamentGroup.add(fin);
    }
    assembly.add(ornamentGroup);
    registerExplode(rig, ornamentGroup, 0.25, 0.35, 0);
  }

  root.add(assembly);
  return rig;
}

// Original procedural model, kept for reference; the showcase now uses the design-sheet art below.
export function buildLegacy3DMace(tierLevel: number): AnimatedRigRefs {

  const root = new THREE.Group();
  const rig: AnimatedRigRefs = { root, kind: 'weapon', explodeParts: [] };
  const tier = getMaceTierByLevel(tierLevel);
  const norm = tier.level / 9;

  const headColor = tier.headColor;
  const shaftPBR = getCraftWoodPBR('#5c3b24');
  const headPBR = getDamascusBladePBR(headColor);
  const shaftMat = new THREE.MeshPhysicalMaterial({
    map: shaftPBR.map,
    normalMap: shaftPBR.normalMap,
    roughnessMap: shaftPBR.roughnessMap,
    roughness: 0.95,
    metalness: 0.08,
    clearcoat: 0.18,
  });
  const bronzeMat = new THREE.MeshPhysicalMaterial({
    color: tier.trimColor,
    metalness: 0.92,
    roughness: 0.22,
    anisotropy: 0.74,
    clearcoat: 0.28,
  });
  const headMat = new THREE.MeshPhysicalMaterial({
    color: headColor,
    map: headPBR.map,
    normalMap: headPBR.normalMap,
    roughnessMap: headPBR.roughnessMap,
    metalness: 0.94,
    roughness: 0.85,
    anisotropy: 0.78,
    clearcoat: 0.35,
    emissive:
      tier.level >= 5
        ? new THREE.Color(headColor)
        : tier.level >= 2
          ? new THREE.Color(tier.trimColor)
          : new THREE.Color('#000000'),
    emissiveIntensity: tier.level >= 5 ? 0.18 + norm * 0.32 : tier.level >= 2 ? 0.08 + norm * 0.1 : 0,
  });

  const assembly = new THREE.Group();
  assembly.position.set(0, 0.72, 0);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 1.38, 12), shaftMat);
  shaft.castShadow = true;
  assembly.add(shaft);
  registerExplode(rig, shaft, 0, -0.15, 0);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.36, 12), bronzeMat);
  grip.position.set(0, -0.42, 0);
  assembly.add(grip);
  registerExplode(rig, grip, 0, -0.45, 0);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.022, 10, 18), bronzeMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.56, 0);
  assembly.add(collar);
  registerExplode(rig, collar, 0, 0.18, 0);

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.17 + norm * 0.035, 18, 14), headMat);
  core.position.set(0, 0.74, 0);
  core.castShadow = true;
  assembly.add(core);
  registerExplode(rig, core, 0, 0.38, 0);

  // 6 Persian flanged blades around the mace head
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const flange = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.16 + norm * 0.025), bronzeMat);
    flange.position.set(Math.cos(a) * (0.165 + norm * 0.02), 0.74, Math.sin(a) * (0.165 + norm * 0.02));
    flange.rotation.y = -a;
    flange.castShadow = true;
    assembly.add(flange);
    registerExplode(rig, flange, Math.cos(a) * 0.26, 0.45, Math.sin(a) * 0.26);
  }

  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22 + norm * 0.06, 10), bronzeMat);
  spike.position.set(0, 1.0, 0);
  assembly.add(spike);
  registerExplode(rig, spike, 0, 0.68, 0);

  root.add(assembly);
  return rig;
}

// Original procedural model, kept for reference; the showcase now uses the design-sheet art below.
export function buildLegacy3DBow(tierLevel = 0): AnimatedRigRefs {

  const root = new THREE.Group();
  const rig: AnimatedRigRefs = { root, kind: 'weapon', explodeParts: [] };
  const tier = getBowTierByLevel(tierLevel);
  const norm = tier.level / 9;

  const bowWoodPBR = getCraftWoodPBR(tier.woodColor);
  const woodMat = new THREE.MeshPhysicalMaterial({
    color: tier.woodColor,
    map: bowWoodPBR.map,
    normalMap: bowWoodPBR.normalMap,
    roughnessMap: bowWoodPBR.roughnessMap,
    roughness: 0.88,
    metalness: tier.level >= 5 ? 0.38 : tier.level >= 2 ? 0.24 : 0.14,
    clearcoat: 0.52,
    clearcoatRoughness: 0.2,
    emissive: tier.level >= 4 ? new THREE.Color(tier.trimColor) : new THREE.Color('#000000'),
    emissiveIntensity: tier.level >= 4 ? 0.1 + norm * 0.22 : 0,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: tier.trimColor,
    metalness: 0.94,
    roughness: 0.2,
    anisotropy: 0.76,
    clearcoat: 0.32,
  });
  const stringMat = new THREE.MeshPhysicalMaterial({
    color: tier.level >= 8 ? '#c8f8ff' : '#f8eed2',
    emissive: tier.level >= 8 ? '#7fe8ff' : tier.level >= 5 ? '#ff9d52' : '#000000',
    emissiveIntensity: tier.level >= 8 ? 0.48 : tier.level >= 5 ? 0.24 : 0,
    roughness: 0.44,
    sheen: 0.7,
  });
  const gemMat = new THREE.MeshPhysicalMaterial({
    color: tier.arrowColor,
    emissive: tier.level >= 5 ? tier.trimColor : tier.arrowColor,
    emissiveIntensity: 0.38 + norm * 0.65,
    roughness: 0.12,
    ior: 1.85,
    clearcoat: 1.0,
    iridescence: tier.level >= 8 ? 0.9 : 0.35 + norm * 0.35,
  });

  const assembly = new THREE.Group();
  assembly.position.set(0, 0.9, 0);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.28, -0.78, 0),
    new THREE.Vector3(-0.08, -0.52, 0),
    new THREE.Vector3(0.08, -0.22, 0),
    new THREE.Vector3(0.11, 0, 0),
    new THREE.Vector3(0.08, 0.22, 0),
    new THREE.Vector3(-0.08, 0.52, 0),
    new THREE.Vector3(-0.28, 0.78, 0),
  ]);
  const limbs = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.031 + norm * 0.008, 10, false), woodMat);
  limbs.castShadow = true;
  assembly.add(limbs);
  registerExplode(rig, limbs, 0.16, 0, 0);

  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.28, 12), goldMat);
  riser.position.set(0.11, 0, 0);
  assembly.add(riser);
  registerExplode(rig, riser, 0.34, 0, 0);

  for (const sy of [-0.78, 0.78]) {
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.036 + norm * 0.012, 0.12 + norm * 0.045, 8), goldMat);
    tip.position.set(-0.28, sy, 0);
    tip.rotation.z = sy > 0 ? 0.6 : Math.PI - 0.6;
    assembly.add(tip);
    registerExplode(rig, tip, -0.1, sy > 0 ? 0.2 : -0.2, 0);
  }

  const bowstring = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.56, 8), stringMat);
  bowstring.position.set(-0.28, 0, 0);
  assembly.add(bowstring);
  registerExplode(rig, bowstring, -0.32, 0, 0);

  // Nocked arrow matching tier
  const arrowGroup = new THREE.Group();
  const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.92, 8), goldMat);
  arrowShaft.rotation.z = Math.PI / 2;
  arrowShaft.position.set(0.16, 0, 0);
  arrowGroup.add(arrowShaft);
  const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 6), gemMat);
  arrowTip.rotation.z = -Math.PI / 2;
  arrowTip.position.set(0.65, 0, 0);
  arrowGroup.add(arrowTip);
  assembly.add(arrowGroup);
  registerExplode(rig, arrowGroup, 0.55, 0, 0.18);

  root.add(assembly);
  return rig;
}

export function build3DCharacter(
  charId: CharacterId,
  swordStyle: SwordStyleId = 'iron',
  useMace = false,
  maceTier?: number,
  swordTierLevel?: number,
  customHero?: CustomHeroProfile | null
): AnimatedRigRefs {
  // Default hero uses the painted views from the character design sheet; custom heroes render dynamically
  const spriteHero = charId === 'arsham' && !customHero ? buildSpriteHero3D() : null;
  if (spriteHero) return spriteHero;

  const prof = CHARACTERS[charId];
  const ch = charId === 'arsham' && customHero ? customHero : null;
  const cloakHex = ch ? ch.capeColor : prof.cloakColor;
  const accentHex = ch ? ch.accentColor : prof.accentColor;
  const skinHex = ch ? ch.skinColor : prof.skinColor;
  const hairHex = ch ? ch.hairColor : prof.hairColor;
  const eyeHex = ch ? ch.eyeColor : null;
  const armorBaseColor = ch
    ? ch.primaryColor
    : charId === 'arsham'
      ? '#d9aa55'
      : charId === 'qaren'
        ? '#706880'
        : prof.cloakColor;

  const root = new THREE.Group();
  const rig: AnimatedRigRefs = {
    root,
    kind: 'character',
    astroRings: [],
    serpents: [],
    explodeParts: [],
  };

  const isEvil =
    charId === 'div' ||
    charId === 'haman' ||
    charId === 'aqrab' ||
    charId === 'bahman' ||
    charId === 'sepahbod' ||
    charId === 'zahhak' ||
    charId === 'ahriman';
  const scaleH =
    charId === 'div' || charId === 'bahman'
      ? 1.24
      : charId === 'haman' || charId === 'aqrab'
        ? 1.2
        : charId === 'zahhak' || charId === 'sepahbod'
          ? 1.16
          : charId === 'ahriman'
            ? 1.22
            : 1.0;

  const silkPBR = getRoyalSilkPBR(cloakHex);
  const armorPBR =
    charId === 'arsham' || charId === 'qaren' || charId === 'gordafarid' || charId === 'sepahbod'
      ? getLamellarArmorPBR(armorBaseColor)
      : getPersianMarblePBR();

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinHex,
    roughness: 0.72,
    metalness: 0.02,
    sheen: 0.16,
    sheenRoughness: 0.72,
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: hairHex,
    roughness: 0.82,
    metalness: 0.05,
    sheen: 0.25,
  });
  const cloakMat = new THREE.MeshPhysicalMaterial({
    color: ch ? ch.capeColor : '#ffffff',
    map: silkPBR.map,
    normalMap: silkPBR.normalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: silkPBR.roughnessMap,
    metalnessMap: silkPBR.metalnessMap,
    roughness: 1.0,
    metalness: 0.78,
    sheen: 0.95,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(ch ? ch.accentColor : '#ffe5aa'),
    side: THREE.DoubleSide,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: accentHex,
    metalness: 0.92,
    roughness: 0.18,
    anisotropy: 0.72,
    clearcoat: 0.34,
    clearcoatRoughness: 0.14,
    emissive: isEvil ? new THREE.Color(accentHex) : ch ? new THREE.Color(ch.auraColor) : new THREE.Color('#000000'),
    emissiveIntensity: isEvil ? 0.38 : ch ? 0.12 : 0,
  });
  const armorMat = new THREE.MeshPhysicalMaterial({
    color: armorBaseColor,
    map: armorPBR.map,
    normalMap: armorPBR.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: armorPBR.roughnessMap,
    metalnessMap: armorPBR.metalnessMap,
    metalness: 0.94,
    roughness: 0.85,
    anisotropy: 0.48,
    clearcoat: 0.28,
    clearcoatRoughness: 0.18,
  });
  const darkMetalMat = new THREE.MeshPhysicalMaterial({
    color: ch ? ch.secondaryColor : '#271e38',
    metalness: 0.84,
    roughness: 0.3,
    clearcoat: 0.22,
  });

  const bodyRoot = new THREE.Group();
  bodyRoot.scale.setScalar(scaleH);

  // 1. Hip-pivoted Articulated Boots, Greaves & Thigh Armor (grounded at y = 0)
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(s * 0.14, 0.72, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.072, 0.3, 12), armorMat);
    thigh.position.set(0, -0.15, 0);
    thigh.castShadow = true;
    leg.add(thigh);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), accentMat);
    knee.position.set(0, -0.3, 0.05);
    leg.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.054, 0.34, 12), armorMat);
    shin.position.set(0, -0.48, 0);
    shin.castShadow = true;
    leg.add(shin);

    if (charId === 'ahriman') {
      const hoofL = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), darkMetalMat);
      hoofL.position.set(-0.036, -0.66, 0.08);
      hoofL.rotation.x = Math.PI * 0.65;
      leg.add(hoofL);
      const hoofR = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), darkMetalMat);
      hoofR.position.set(0.036, -0.66, 0.08);
      hoofR.rotation.x = Math.PI * 0.65;
      leg.add(hoofR);
    } else {
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.12, 0.24), darkMetalMat);
      boot.position.set(0, -0.66, 0.03);
      boot.castShadow = true;
      leg.add(boot);

      const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), accentMat);
      toeCap.scale.set(1, 0.65, 1.1);
      toeCap.position.set(0, -0.67, 0.13);
      leg.add(toeCap);
    }

    bodyRoot.add(leg);
    if (s < 0) rig.leftLeg = leg;
    else rig.rightLeg = leg;
    registerExplode(rig, leg, s * 0.15, -0.1, 0);
  }

  // 2. Flowing Royal Tunic Skirt, Lamellar Cuirass & Gorget
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.92, 0);

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 0.48, 14, 1, false), cloakMat);
  skirt.position.set(0, -0.22, 0);
  skirt.castShadow = true;
  torsoGroup.add(skirt);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.22, 0.08, 16), accentMat);
  belt.position.set(0, 0.0, 0);
  torsoGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), accentMat);
  buckle.position.set(0, 0.0, 0.225);
  torsoGroup.add(buckle);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.195, 0.56, 14), armorMat);
  chest.position.set(0, 0.29, 0);
  chest.castShadow = true;
  torsoGroup.add(chest);

  // Lamellar rib bands + collar gorget
  for (let r = 0; r < 2; r++) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.275 - r * 0.03, 0.25 - r * 0.03, 0.038, 14), accentMat);
    band.position.set(0, 0.35 - r * 0.13, 0);
    torsoGroup.add(band);
  }
  const gorget = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 8, 18), accentMat);
  gorget.rotation.x = Math.PI / 2;
  gorget.position.set(0, 0.55, 0);
  torsoGroup.add(gorget);

  const chestEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.082, 0), accentMat);
  chestEmblem.position.set(0, 0.34, 0.25);
  torsoGroup.add(chestEmblem);

  // Winged Faravahar pectoral relief + leather quiver + scabbard for Arsham
  if (charId === 'arsham') {
    for (const s of [-1, 1]) {
      const wingFin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.038, 0.03), accentMat);
      wingFin.position.set(s * 0.115, 0.345, 0.255);
      wingFin.rotation.z = s * 0.22;
      torsoGroup.add(wingFin);
    }

    const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.85, 10), darkMetalMat);
    scabbard.position.set(-0.24, -0.18, -0.06);
    scabbard.rotation.x = -0.58;
    scabbard.rotation.z = 0.22;
    torsoGroup.add(scabbard);

    const quiverGroup = new THREE.Group();
    quiverGroup.position.set(0.18, 0.3, -0.22);
    quiverGroup.rotation.z = -0.35;
    quiverGroup.rotation.x = -0.15;
    const quiverBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.05, 0.46, 10),
      new THREE.MeshStandardMaterial({ color: '#5c331e', roughness: 0.72, metalness: 0.15 })
    );
    quiverBody.castShadow = true;
    quiverGroup.add(quiverBody);
    const quiverRim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 6, 14), accentMat);
    quiverRim.rotation.x = Math.PI / 2;
    quiverRim.position.set(0, 0.22, 0);
    quiverGroup.add(quiverRim);
    const fletchMat = new THREE.MeshStandardMaterial({ color: '#c83232', roughness: 0.65 });
    for (let a = 0; a < 4; a++) {
      const ang = (a * Math.PI) / 2;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), accentMat);
      shaft.position.set(Math.cos(ang) * 0.024, 0.28, Math.sin(ang) * 0.024);
      quiverGroup.add(shaft);
      const fletch = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.07, 4), fletchMat);
      fletch.position.set(Math.cos(ang) * 0.024, 0.36, Math.sin(ang) * 0.024);
      quiverGroup.add(fletch);
    }
    torsoGroup.add(quiverGroup);
  }

  // Dual-tier Sculpted Pauldrons
  for (const s of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), accentMat);
    pauldron.position.set(s * 0.31, 0.49, 0);
    pauldron.rotation.z = -s * 0.35;
    pauldron.castShadow = true;
    torsoGroup.add(pauldron);
    const pauldronTrim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.016, 6, 14), darkMetalMat);
    pauldronTrim.position.set(s * 0.31, 0.45, 0);
    pauldronTrim.rotation.x = Math.PI / 2;
    pauldronTrim.rotation.y = -s * 0.35;
    torsoGroup.add(pauldronTrim);
  }

  // 3. Flowing Back Cape
  if (!ch || ch.capeStyle !== 'none') {
    const capeGeo = new THREE.PlaneGeometry(ch?.capeStyle === 'scarf' ? 0.46 : 0.74, ch?.capeStyle === 'scarf' ? 0.92 : 1.12, 6, 8);
    const cape = new THREE.Mesh(capeGeo, cloakMat);
    cape.position.set(0, 0.02, -0.27);
    cape.rotation.x = 0.18;
    cape.castShadow = true;
    torsoGroup.add(cape);
    rig.cape = cape;
    registerExplode(rig, cape, 0, 0, -0.45);
  }

  // 4. Head, Sculpted Facial Anatomy & Bespoke Headgear (realistic adult proportions)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.072, 0.15, 10), skinMat);
  neck.position.set(0, -0.12, 0);
  headGroup.add(neck);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.132, 18, 16), skinMat);
  headMesh.scale.set(0.88, 1.06, 0.94);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Sculpted angular jaw + Nose & Brow Ridge (for humanoid characters)
  if (charId !== 'simorgh') {
    const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.056, 0.09, 8), skinMat);
    jaw.position.set(0, -0.075, 0.025);
    jaw.scale.set(1, 1, 1.08);
    headGroup.add(jaw);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.056, 6), skinMat);
    nose.rotation.x = Math.PI * 0.42;
    nose.position.set(0, -0.012, 0.132);
    headGroup.add(nose);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.022, 0.038), hairMat);
    brow.position.set(0, 0.042, 0.114);
    headGroup.add(brow);
  }

  const eyeMat = new THREE.MeshStandardMaterial({
    color: eyeHex ?? (isEvil ? '#ff4444' : charId === 'simorgh' || charId === 'mehrnaz' ? '#70d8ff' : '#181020'),
    emissive: eyeHex ? eyeHex : isEvil ? '#e02828' : charId === 'simorgh' || charId === 'mehrnaz' ? '#38bdf8' : '#000000',
    emissiveIntensity: eyeHex ? 0.55 : 0.9,
    roughness: 0.25,
  });
  const scleraMat = new THREE.MeshStandardMaterial({ color: '#e8dfd4', roughness: 0.45 });
  for (const s of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), scleraMat);
    sclera.scale.set(1.25, 0.68, 0.55);
    sclera.position.set(s * 0.044, 0.016, 0.109);
    headGroup.add(sclera);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), eyeMat);
    eye.position.set(s * 0.044, 0.016, 0.116);
    headGroup.add(eye);
  }

  // Flowing back hair or sculpted beards
  if (charId === 'gordafarid' || charId === 'mehrnaz' || (ch && ch.headgear === 'hair')) {
    const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.175, 0.36, 12), hairMat);
    hairBack.position.set(0, -0.11, -0.075);
    headGroup.add(hairBack);
  }
  if (charId === 'mobed') {
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.084, 0.24, 10), new THREE.MeshStandardMaterial({ color: '#ede6d8', roughness: 0.85 }));
    beard.rotation.x = Math.PI;
    beard.position.set(0, -0.145, 0.078);
    headGroup.add(beard);
  } else if (charId === 'qaren') {
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.18, 10), hairMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, -0.12, 0.075);
    headGroup.add(beard);
  } else if (charId === 'arsham') {
    if (!ch || ch.beardStyle === 'short') {
      const beard = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.062, 0.075, 10), hairMat);
      beard.position.set(0, -0.088, 0.064);
      headGroup.add(beard);
    } else if (ch.beardStyle === 'royal') {
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.22, 10), hairMat);
      beard.rotation.x = Math.PI;
      beard.position.set(0, -0.13, 0.075);
      headGroup.add(beard);
    }
  }

  // Unique headgear per story character (or custom hero headgear)
  if (charId === 'arsham') {
    const hg = ch?.headgear ?? 'helmet';
    const wantPlume = ch ? ch.hasPlume : true;
    if (hg === 'helmet' || hg === 'crown') {
      if (hg === 'helmet') {
        const helm = new THREE.Mesh(new THREE.SphereGeometry(0.146, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), accentMat);
        helm.scale.set(0.92, 1.12, 0.96);
        helm.position.set(0, 0.018, 0);
        headGroup.add(helm);
        const crestArch = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.017, 8, 18, Math.PI), accentMat);
        crestArch.rotation.y = Math.PI / 2;
        crestArch.position.set(0, 0.032, 0);
        headGroup.add(crestArch);
        const nasalBar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.095, 0.026), accentMat);
        nasalBar.position.set(0, 0.016, 0.138);
        headGroup.add(nasalBar);
        for (const s of [-1, 1]) {
          const cheekGuard = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.1, 0.068), accentMat);
          cheekGuard.position.set(s * 0.118, -0.04, 0.038);
          headGroup.add(cheekGuard);
        }
      } else {
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.132, 0.11, 8), accentMat);
        crown.position.set(0, 0.12, 0);
        headGroup.add(crown);
      }
      const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.015, 8, 22), darkMetalMat);
      crownBand.rotation.x = Math.PI / 2;
      crownBand.position.set(0, 0.028, 0);
      headGroup.add(crownBand);
    } else if (hg === 'hood') {
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.68), cloakMat);
      hood.position.set(0, 0.012, -0.015);
      headGroup.add(hood);
    } else if (hg === 'turban') {
      const turban = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.058, 12, 20), cloakMat);
      turban.rotation.x = Math.PI / 2;
      turban.position.set(0, 0.085, 0);
      headGroup.add(turban);
      const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), accentMat);
      brooch.position.set(0, 0.09, 0.165);
      headGroup.add(brooch);
    } else if (hg === 'mask') {
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.095, 0.06), darkMetalMat);
      mask.position.set(0, -0.025, 0.112);
      headGroup.add(mask);
      const headband = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.016, 8, 20), cloakMat);
      headband.rotation.x = Math.PI / 2;
      headband.position.set(0, 0.04, 0);
      headGroup.add(headband);
    }
    if (wantPlume) {
      const plumeGroup = new THREE.Group();
      plumeGroup.position.set(0, 0.165, -0.02);
      const plumeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0.05),
        new THREE.Vector3(0, 0.1, -0.08),
        new THREE.Vector3(0, 0.03, -0.22),
        new THREE.Vector3(0, -0.14, -0.28),
      ]);
      const plumeMesh = new THREE.Mesh(
        new THREE.TubeGeometry(plumeCurve, 16, 0.036, 8, false),
        new THREE.MeshStandardMaterial({ color: ch ? ch.capeColor : '#9c1c24', roughness: 0.7, metalness: 0.05 })
      );
      plumeMesh.castShadow = true;
      plumeGroup.add(plumeMesh);
      headGroup.add(plumeGroup);
      rig.plume = plumeGroup;
    }
  } else if (charId === 'mobed') {
    const turban = new THREE.Mesh(
      new THREE.TorusGeometry(0.122, 0.06, 12, 20),
      new THREE.MeshStandardMaterial({ color: '#eee5cf', roughness: 0.85 })
    );
    turban.rotation.x = Math.PI / 2;
    turban.position.set(0, 0.085, 0);
    headGroup.add(turban);
    const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), accentMat);
    brooch.position.set(0, 0.09, 0.165);
    headGroup.add(brooch);
  } else if (charId === 'gordafarid') {
    const diadem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 14, 1, true), accentMat);
    diadem.position.set(0, 0.055, 0);
    headGroup.add(diadem);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), accentMat);
    gem.position.set(0, 0.072, 0.142);
    headGroup.add(gem);
  } else if (charId === 'mehrnaz') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.016, 8, 28), accentMat);
    halo.position.set(0, 0.08, -0.07);
    headGroup.add(halo);
  } else if (charId === 'qaren') {
    const browBand = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.05, 14), darkMetalMat);
    browBand.position.set(0, 0.05, 0);
    headGroup.add(browBand);
  } else if (charId === 'simorgh') {
    for (let c = 0; c < 3; c++) {
      const plumeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.12, 0.01 - c * 0.035),
        new THREE.Vector3(0, 0.28 - c * 0.03, -0.05 - c * 0.05),
        new THREE.Vector3(0, 0.32 - c * 0.04, -0.16 - c * 0.04),
      ]);
      const plume = new THREE.Mesh(
        new THREE.TubeGeometry(plumeCurve, 10, 0.02 - c * 0.003, 6, false),
        accentMat
      );
      headGroup.add(plume);
    }
    const upperBeakCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.024, 0.12),
      new THREE.Vector3(0, 0.015, 0.22),
      new THREE.Vector3(0, -0.04, 0.25),
    ]);
    const upperBeak = new THREE.Mesh(new THREE.TubeGeometry(upperBeakCurve, 10, 0.028, 7, false), accentMat);
    headGroup.add(upperBeak);
    const lowerBeak = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.022, 0.09), accentMat);
    lowerBeak.position.set(0, -0.03, 0.165);
    headGroup.add(lowerBeak);
  } else if (charId === 'div' || charId === 'haman' || charId === 'bahman') {
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.044, charId === 'haman' ? 0.3 : 0.36, 8),
        accentMat
      );
      horn.position.set(s * 0.125, 0.17, 0);
      horn.rotation.z = -s * 0.48;
      headGroup.add(horn);
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.068, 6), scleraMat);
      tusk.position.set(s * 0.05, -0.068, 0.125);
      headGroup.add(tusk);
    }
  } else if (charId === 'sepahbod') {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.148, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), darkMetalMat);
    helm.scale.set(0.92, 1.12, 0.96);
    helm.position.set(0, 0.018, 0);
    headGroup.add(helm);
    const crestArch = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.017, 8, 18, Math.PI), accentMat);
    crestArch.rotation.y = Math.PI / 2;
    crestArch.position.set(0, 0.032, 0);
    headGroup.add(crestArch);
    const nasalBar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.095, 0.026), accentMat);
    nasalBar.position.set(0, 0.016, 0.138);
    headGroup.add(nasalBar);
  } else if (charId === 'ahriman') {
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.088, 0.16), skinMat);
    muzzle.position.set(0, -0.042, 0.12);
    muzzle.rotation.x = 0.25;
    headGroup.add(muzzle);

    const goatBeard = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 7), hairMat);
    goatBeard.rotation.x = Math.PI;
    goatBeard.position.set(0, -0.175, 0.12);
    headGroup.add(goatBeard);

    const foreheadTorchBase = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.11, 8), accentMat);
    foreheadTorchBase.position.set(0, 0.18, 0.035);
    headGroup.add(foreheadTorchBase);

    const foreheadFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.052, 0.18, 8),
      new THREE.MeshStandardMaterial({
        color: '#ff9a3c',
        emissive: '#ff4218',
        emissiveIntensity: 1.85,
        roughness: 0.25,
      })
    );
    foreheadFlame.position.set(0, 0.3, 0.035);
    headGroup.add(foreheadFlame);

    const hornMat = new THREE.MeshPhysicalMaterial({
      color: '#1b0912',
      roughness: 0.35,
      metalness: 0.55,
      clearcoat: 0.4,
    });
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.15, 5), skinMat);
      ear.position.set(s * 0.16, 0.015, -0.02);
      ear.rotation.z = -s * 1.15;
      ear.rotation.x = -0.25;
      headGroup.add(ear);

      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.07, 0.11, 0.015),
        new THREE.Vector3(s * 0.2, 0.22, -0.05),
        new THREE.Vector3(s * 0.31, 0.15, -0.15),
        new THREE.Vector3(s * 0.27, 0.01, -0.02),
        new THREE.Vector3(s * 0.21, 0.05, 0.12),
      ]);
      const hornMesh = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 22, 0.035, 8, false), hornMat);
      hornMesh.castShadow = true;
      headGroup.add(hornMesh);
    }
  } else if (charId === 'zahhak' || charId === 'aqrab') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.13, 0.14, 6), accentMat);
    crown.position.set(0, 0.13, 0);
    headGroup.add(crown);
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.095, 5), accentMat);
      spike.position.set(Math.cos(a) * 0.14, 0.22, Math.sin(a) * 0.14);
      headGroup.add(spike);
    }
  }

  torsoGroup.add(headGroup);
  rig.head = headGroup;
  registerExplode(rig, headGroup, 0, 0.32, 0);

  // 5. Articulated Arms + Metallic Vambraces + Persian Sapar Shield + Handheld Prop
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 0.44, 0);
  const leftLimb = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.044, 0.48, 10), skinMat);
  leftLimb.position.set(0, -0.22, 0);
  leftArm.add(leftLimb);
  const leftVambrace = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.22, 10), armorMat);
  leftVambrace.position.set(0, -0.34, 0);
  leftArm.add(leftVambrace);

  if (charId === 'arsham') {
    const shieldPBR = getPersianShieldPBR();
    const shieldFaceMat = new THREE.MeshPhysicalMaterial({
      map: shieldPBR.map,
      normalMap: shieldPBR.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: shieldPBR.roughnessMap,
      metalnessMap: shieldPBR.metalnessMap,
      metalness: 0.92,
      roughness: 0.85,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1,
    });
    const makeAchaemenidShieldMesh = () => {
      const sg = new THREE.Group();
      const shieldDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.032, 24), shieldFaceMat);
      shieldDisc.rotation.x = Math.PI / 2;
      shieldDisc.castShadow = true;
      sg.add(shieldDisc);
      const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 28), accentMat);
      sg.add(shieldRim);
      const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), accentMat);
      shieldBoss.scale.set(1, 1, 0.58);
      shieldBoss.position.set(0, 0, 0.02);
      sg.add(shieldBoss);
      return sg;
    };

    // Off-hand shield (visible during combat guard)
    const handShield = makeAchaemenidShieldMesh();
    handShield.position.set(-0.04, -0.34, 0.14);
    handShield.rotation.y = -Math.PI * 0.28;
    handShield.visible = false;
    leftArm.add(handShield);
    rig.shield = handShield;

    // Back-slung Achaemenid shield (visible when idle/exploring)
    const backShield = makeAchaemenidShieldMesh();
    backShield.position.set(0.02, 0.14, -0.31);
    backShield.rotation.y = Math.PI;
    backShield.rotation.x = -0.14;
    torsoGroup.add(backShield);
    rig.backShield = backShield;
    registerExplode(rig, backShield, 0, 0.08, -0.42);
  }

  torsoGroup.add(leftArm);
  rig.leftArm = leftArm;
  registerExplode(rig, leftArm, -0.35, 0, 0);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 0.44, 0);
  const rightLimb = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.044, 0.48, 10), skinMat);
  rightLimb.position.set(0, -0.22, 0);
  rightArm.add(rightLimb);
  const rightVambrace = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.22, 10), armorMat);
  rightVambrace.position.set(0, -0.34, 0);
  rightArm.add(rightVambrace);

  // Attach unique character weapon/prop to rightArm (proportional 0.56 scale for Arsham)
  if (charId === 'arsham') {
    const resolvedMaceTier = maceTier ?? getMaceTierByLevel(getTierByStyle(swordStyle).level).level;
    const wRig = useMace ? build3DMace(resolvedMaceTier) : build3DSword(swordStyle, swordTierLevel);
    wRig.root.scale.setScalar(0.56);
    wRig.root.position.set(0.04, -0.44, 0.16);
    wRig.root.rotation.x = Math.PI * 0.36;
    rightArm.add(wRig.root);
  } else if (charId === 'mobed') {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 8), accentMat);
    staff.position.set(0.04, -0.1, 0.12);
    rightArm.add(staff);
    const orbGroup = new THREE.Group();
    orbGroup.position.set(0.04, 0.65, 0.12);
    const coreFlame = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#ffcf6b', emissive: '#ff6b2b', emissiveIntensity: 1.35 })
    );
    orbGroup.add(coreFlame);
    const armRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.015, 6, 20), accentMat);
    armRing1.rotation.x = Math.PI * 0.28;
    orbGroup.add(armRing1);
    const armRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.015, 6, 20), accentMat);
    armRing2.rotation.y = Math.PI * 0.45;
    orbGroup.add(armRing2);
    rightArm.add(orbGroup);
    rig.flameOrb = orbGroup;
  } else if (charId === 'gordafarid') {
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.7, 8), accentMat);
    spear.position.set(0.04, 0.05, 0.1);
    rightArm.add(spear);
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.45),
      new THREE.MeshStandardMaterial({ color: '#b3262b', roughness: 0.85, side: THREE.DoubleSide })
    );
    banner.position.set(0.18, 0.6, 0.1);
    rightArm.add(banner);
  } else if (charId === 'mehrnaz') {
    for (let k = 0; k < 2; k++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16 + k * 0.06, 0.014, 8, 20), accentMat);
      ring.position.set(0.08, -0.35, 0.25);
      rightArm.add(ring);
      rig.astroRings?.push(ring);
    }
  } else if (charId === 'qaren') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), darkMetalMat);
    handle.position.set(0.04, -0.38, 0.24);
    handle.rotation.x = Math.PI * 0.42;
    rightArm.add(handle);
    const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.34), accentMat);
    hammerHead.position.set(0.04, -0.52, 0.62);
    rightArm.add(hammerHead);
  } else if (charId === 'haman') {
    // Handleless chained spiked iron ball
    const ballGroup = new THREE.Group();
    ballGroup.position.set(0.06, -0.62, 0.28);
    for (let c = 0; c < 3; c++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 6, 12), darkMetalMat);
      link.position.set(0, 0.17 - c * 0.045, -0.06 + c * 0.02);
      link.rotation.y = (c % 2) * (Math.PI * 0.5);
      ballGroup.add(link);
    }
    const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.21, 1), darkMetalMat);
    sphere.castShadow = true;
    ballGroup.add(sphere);
    const spikeDirs: Array<[number, number, number]> = [
      [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
      [0.7, 0.7, 0], [-0.7, 0.7, 0], [0.7, -0.7, 0], [-0.7, -0.7, 0],
    ];
    for (const [dx, dy, dz] of spikeDirs) {
      const spk = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.15, 6), accentMat);
      spk.position.set(dx * 0.22, dy * 0.22, dz * 0.22);
      spk.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
      ballGroup.add(spk);
    }
    rightArm.add(ballGroup);
  } else if (charId === 'ahriman') {
    // Satanic Hellfire Trident Staff
    const tridentGroup = new THREE.Group();
    tridentGroup.position.set(0.04, -0.25, 0.18);
    tridentGroup.rotation.x = Math.PI * 0.18;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 1.55, 8), darkMetalMat);
    shaft.castShadow = true;
    tridentGroup.add(shaft);
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.036, 0.04), accentMat);
    crossBar.position.set(0, 0.72, 0);
    tridentGroup.add(crossBar);
    const centerProng = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.34, 6), accentMat);
    centerProng.position.set(0, 0.9, 0);
    tridentGroup.add(centerProng);
    for (const s of [-1, 1]) {
      const sideProng = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.25, 6), accentMat);
      sideProng.position.set(s * 0.12, 0.84, 0);
      sideProng.rotation.z = -s * 0.14;
      tridentGroup.add(sideProng);
    }
    rightArm.add(tridentGroup);
  } else if (isEvil) {
    // Sculpted curved dark scimitar blade + bronze crossguard
    const scimShape = new THREE.Shape();
    scimShape.moveTo(-0.028, 0);
    scimShape.lineTo(0.032, 0);
    scimShape.bezierCurveTo(0.05, 0.35, 0.09, 0.68, 0.02, 0.96);
    scimShape.bezierCurveTo(-0.03, 0.72, -0.02, 0.36, -0.028, 0);
    const scimGeo = new THREE.ExtrudeGeometry(scimShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    scimGeo.translate(0, 0, -0.012);
    const evilSword = new THREE.Group();
    evilSword.position.set(0.04, -0.42, 0.16);
    evilSword.rotation.x = Math.PI * 0.42;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.22, 8), darkMetalMat);
    hilt.position.y = -0.11;
    evilSword.add(hilt);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.05), accentMat);
    evilSword.add(guard);
    const blade = new THREE.Mesh(scimGeo, accentMat);
    evilSword.add(blade);
    rightArm.add(evilSword);
  }

  torsoGroup.add(rightArm);
  rig.rightArm = rightArm;
  registerExplode(rig, rightArm, 0.35, 0, 0);

  // 6. Special Back/Shoulder Features (Simorgh wings, Zahhak serpents with heads)
  if (charId === 'simorgh') {
    const featherShape = new THREE.Shape();
    featherShape.moveTo(0, -0.045);
    featherShape.bezierCurveTo(0.24, -0.07, 0.52, -0.05, 0.68, 0.02);
    featherShape.bezierCurveTo(0.48, 0.09, 0.2, 0.09, 0, 0.055);
    featherShape.closePath();
    const featherGeo = new THREE.ExtrudeGeometry(featherShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });

    for (const s of [-1, 1]) {
      const wingGroup = new THREE.Group();
      wingGroup.position.set(s * 0.2, 0.42, -0.18);
      const wingMirrorPivot = new THREE.Group();
      if (s < 0) wingMirrorPivot.rotation.y = Math.PI;
      wingGroup.add(wingMirrorPivot);
      for (let f = 0; f < 3; f++) {
        const feather = new THREE.Mesh(
          featherGeo,
          new THREE.MeshPhysicalMaterial({
            color: f === 0 ? '#ffe27a' : f === 1 ? '#5ad2a8' : '#5a9bff',
            metalness: 0.42,
            roughness: 0.28,
            sheen: 0.7,
            iridescence: 0.88,
            iridescenceIOR: 1.38,
            clearcoat: 0.4,
          })
        );
        const fScale = 1.0 - f * 0.16;
        feather.scale.setScalar(fScale);
        feather.position.set(0.04, 0.12 - f * 0.14, (s < 0 ? 1 : -1) * f * 0.04);
        feather.rotation.z = 0.28 - f * 0.17;
        wingMirrorPivot.add(feather);
      }
      torsoGroup.add(wingGroup);
      if (s < 0) rig.wingsLeft = wingGroup;
      else rig.wingsRight = wingGroup;
      registerExplode(rig, wingGroup, s * 0.38, 0.15, -0.35);
    }
  } else if (charId === 'zahhak') {
    const serpPBR = getLamellarArmorPBR('#214f2d');
    const serpMat = new THREE.MeshPhysicalMaterial({
      color: '#2c683c',
      map: serpPBR.map,
      normalMap: serpPBR.normalMap,
      roughnessMap: serpPBR.roughnessMap,
      roughness: 0.65,
      metalness: 0.3,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
      iridescence: 0.45,
    });
    for (const s of [-1, 1]) {
      const serpGroup = new THREE.Group();
      const serpCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.26, 0.48, 0),
        new THREE.Vector3(s * 0.42, 0.78, 0.05),
        new THREE.Vector3(s * 0.32, 0.96, 0.22),
      ]);
      const serpBody = new THREE.Mesh(new THREE.TubeGeometry(serpCurve, 14, 0.05, 8, false), serpMat);
      serpGroup.add(serpBody);

      // Sculpted armored serpent snout + lower jaw + brow crest
      const serpHeadGroup = new THREE.Group();
      serpHeadGroup.position.set(s * 0.32, 0.96, 0.22);
      const upperJaw = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.17), serpMat);
      upperJaw.position.set(0, 0.02, 0.08);
      serpHeadGroup.add(upperJaw);
      const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.032, 0.14), serpMat);
      lowerJaw.position.set(0, -0.03, 0.07);
      lowerJaw.rotation.x = 0.22;
      serpHeadGroup.add(lowerJaw);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.1), accentMat);
      crest.position.set(0, 0.06, 0.02);
      serpHeadGroup.add(crest);
      const serpEye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
      serpEye.position.set(s * 0.048, 0.035, 0.08);
      serpHeadGroup.add(serpEye);

      serpGroup.add(serpHeadGroup);
      torsoGroup.add(serpGroup);
      rig.serpents?.push(serpGroup);
      registerExplode(rig, serpGroup, s * 0.3, 0.28, 0);
    }
  } else if (charId === 'aqrab') {
    // Segmented curved scorpion stinger tail rising over back
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.05, -0.22),
      new THREE.Vector3(0, 0.38, -0.45),
      new THREE.Vector3(0, 0.88, -0.32),
      new THREE.Vector3(0, 1.04, 0.08),
    ]);
    const tailBody = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 18, 0.065, 8, false), armorMat);
    tailBody.castShadow = true;
    torsoGroup.add(tailBody);
    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 8), accentMat);
    stinger.position.set(0, 1.02, 0.18);
    stinger.rotation.x = Math.PI * 0.65;
    torsoGroup.add(stinger);
    registerExplode(rig, tailBody, 0, 0.2, -0.4);
  } else if (charId === 'ahriman') {
    // Sweeping Membranous Satanic Bat Wings
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(0.45, 0.46);
    wingShape.lineTo(0.86, 0.32);
    wingShape.quadraticCurveTo(0.66, 0.05, 0.76, -0.22);
    wingShape.quadraticCurveTo(0.45, -0.05, 0.42, -0.32);
    wingShape.quadraticCurveTo(0.22, -0.06, 0, -0.18);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    const wingMat = new THREE.MeshPhysicalMaterial({
      color: '#3a0b1d',
      roughness: 0.48,
      metalness: 0.25,
      emissive: '#380410',
      emissiveIntensity: 0.35,
      side: THREE.DoubleSide,
    });
    for (const s of [-1, 1]) {
      const wingGroup = new THREE.Group();
      wingGroup.position.set(s * 0.18, 0.42, -0.22);
      const wingPivot = new THREE.Group();
      if (s < 0) wingPivot.rotation.y = Math.PI;
      wingGroup.add(wingPivot);
      const wingMesh = new THREE.Mesh(wingGeo, wingMat);
      wingMesh.castShadow = true;
      wingPivot.add(wingMesh);
      torsoGroup.add(wingGroup);
      if (s < 0) rig.wingsLeft = wingGroup;
      else rig.wingsRight = wingGroup;
      registerExplode(rig, wingGroup, s * 0.4, 0.16, -0.38);
    }
  }

  rig.torso = torsoGroup;
  bodyRoot.add(torsoGroup);
  root.add(bodyRoot);
  return rig;
}

export function animate3DModel(
  rig: AnimatedRigRefs,
  pose: 'idle' | 'combat' | 'walk',
  t: number,
  explodeAmount: number
): void {
  // Apply exploded view offsets smoothly without per-frame allocations
  for (let i = 0; i < rig.explodeParts.length; i++) {
    const p = rig.explodeParts[i];
    p.obj.position.set(
      p.basePos.x + p.offset.x * explodeAmount,
      p.basePos.y + p.offset.y * explodeAmount,
      p.basePos.z + p.offset.z * explodeAmount
    );
  }

  if (rig.kind === 'weapon') {
    rig.root.rotation.y = t * 0.45;
    rig.root.position.y = Math.sin(t * 1.8) * 0.05;
    if (pose === 'combat') {
      rig.root.rotation.z = Math.sin(t * 2.4) * 0.16;
    } else {
      rig.root.rotation.z = 0.08;
    }
    return;
  }

  // Character idle / walk / combat animation
  const isWalk = pose === 'walk';
  const speed = isWalk ? 1.0 : pose === 'combat' ? 3.2 : 1.6;
  if (rig.torso) {
    rig.torso.position.y = 0.92 + (isWalk ? Math.abs(Math.sin(t)) * 0.042 : Math.sin(t * speed) * 0.025);
    rig.torso.rotation.x = isWalk ? 0.08 : 0;
  }
  if (rig.head) {
    rig.head.rotation.y = isWalk ? Math.sin(t * 0.5) * 0.06 : Math.sin(t * 0.9) * 0.12;
  }
  if (rig.plume) {
    rig.plume.rotation.x = isWalk ? 0.14 + Math.sin(t * 2) * 0.08 : Math.sin(t * 1.6) * 0.04;
  }
  if (rig.cape) {
    rig.cape.rotation.x = isWalk
      ? 0.28 + Math.sin(t * 2) * 0.1
      : 0.16 + Math.sin(t * speed * 1.1) * 0.07;
  }
  if (rig.leftLeg && rig.rightLeg) {
    if (isWalk) {
      const stride = Math.sin(t) * 0.56;
      rig.leftLeg.rotation.x = stride;
      rig.rightLeg.rotation.x = -stride;
    } else if (pose === 'combat') {
      rig.leftLeg.rotation.x = -0.14;
      rig.rightLeg.rotation.x = 0.16;
    } else {
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
    }
  }
  if (rig.rightArm) {
    rig.rightArm.rotation.x = isWalk
      ? -0.25 - Math.sin(t) * 0.38
      : pose === 'combat'
        ? -0.65 + Math.sin(t * 3.6) * 0.45
        : -0.15 + Math.sin(t * 1.4) * 0.08;
  }
  if (rig.leftArm) {
    rig.leftArm.rotation.x = isWalk
      ? -0.12 + Math.sin(t) * 0.32
      : pose === 'combat'
        ? -0.72 - Math.sin(t * 2.8) * 0.14
        : Math.sin(t * 1.4 + 1) * 0.06;
    rig.leftArm.rotation.y = pose === 'combat' ? 0.35 : 0;
  }
  if (rig.shield && rig.backShield) {
    const inCombat = pose === 'combat';
    rig.shield.visible = inCombat;
    rig.backShield.visible = !inCombat;
  }
  if (rig.wingsLeft && rig.wingsRight) {
    const flap = Math.sin(t * 2.4) * 0.18;
    rig.wingsLeft.rotation.y = -0.25 + flap;
    rig.wingsRight.rotation.y = 0.25 - flap;
  }
  if (rig.astroRings) {
    for (let i = 0; i < rig.astroRings.length; i++) {
      rig.astroRings[i].rotation.x = t * (1.2 + i * 0.6);
      rig.astroRings[i].rotation.y = t * (0.9 - i * 0.4);
    }
  }
  if (rig.flameOrb) {
    rig.flameOrb.rotation.y = t * 1.5;
    rig.flameOrb.position.y = 0.65 + Math.sin(t * 3.0) * 0.03;
  }
  if (rig.serpents) {
    for (let i = 0; i < rig.serpents.length; i++) {
      rig.serpents[i].rotation.z = Math.sin(t * 2.6 + i) * 0.08;
    }
  }
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
}

// Weapons from the character design sheet (see threeSprites.ts)
export function build3DSword(_styleId: SwordStyleId, _tierLevel?: number): AnimatedRigRefs {
  return buildSpriteWeapon3D('sword');
}
export function build3DMace(_tierLevel: number): AnimatedRigRefs {
  return buildSpriteWeapon3D('mace');
}
export function build3DBow(_tierLevel = 0): AnimatedRigRefs {
  return buildSpriteWeapon3D('bow');
}
