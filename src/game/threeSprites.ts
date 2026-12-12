/**
 * 3D showcase versions of the hero and his weapons, built from the character design sheet.
 * The hero is a set of view planes (front / back / two profiles) that cross-fade with the camera angle,
 * so orbiting the camera shows the real painted art from the matching side.
 * Weapons are stacks of thin layers cut from the sheet, which gives them some depth while they spin.
 */
import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import type { AnimatedRigRefs } from './threeModels';
import { HERO_BOW_ART, HERO_VIEWS, HERO_WEAPONS } from './heroSpriteData';

const loader = new THREE.TextureLoader();
const cache: Record<string, THREE.Texture> = {};

function tex(src: string): THREE.Texture {
  if (!cache[src]) {
    const t = loader.load(src);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.generateMipmaps = true;
    cache[src] = t;
  }
  return cache[src];
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

interface PixelView {
  data: Uint8ClampedArray;
  w: number;
  h: number;
  canvas: HTMLCanvasElement;
}

function loadPixels(src: string): Promise<PixelView> {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas');
      c.width = im.naturalWidth;
      c.height = im.naturalHeight;
      const g = c.getContext('2d', { willReadFrequently: true })!;
      g.drawImage(im, 0, 0);
      resolve({ data: g.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height, canvas: c });
    };
    im.onerror = () => reject(new Error('hero view failed to load'));
    im.src = src;
  });
}

/** Texture whose transparent edge pixels are filled with nearby colours (no dark fringes on the 3D body). */
function bledTexture(v: PixelView): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = v.w;
  c.height = v.h;
  const g = c.getContext('2d')!;
  const img = g.createImageData(v.w, v.h);
  img.data.set(v.data);
  const d = img.data;
  const solid = new Uint8Array(v.w * v.h);
  for (let i = 0; i < solid.length; i++) solid[i] = d[i * 4 + 3] > 100 ? 1 : 0;
  for (let pass = 0; pass < 7; pass++) {
    const next = solid.slice();
    for (let y = 0; y < v.h; y++) {
      for (let x = 0; x < v.w; x++) {
        const i = y * v.w + x;
        if (solid[i]) continue;
        let r = 0;
        let gg = 0;
        let b = 0;
        let n = 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= v.w || yy >= v.h) continue;
          const j = yy * v.w + xx;
          if (!solid[j]) continue;
          r += d[j * 4];
          gg += d[j * 4 + 1];
          b += d[j * 4 + 2];
          n++;
        }
        if (n) {
          d[i * 4] = r / n;
          d[i * 4 + 1] = gg / n;
          d[i * 4 + 2] = b / n;
          next[i] = 1;
        }
      }
    }
    solid.set(next);
  }
  for (let i = 0; i < solid.length; i++) d[i * 4 + 3] = 255;
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const HULL_VERT = `
varying vec3 vP;
varying vec3 vN;
uniform float uS;
void main() {
  vP = vec3(position.x * uS, position.y * uS + uS, position.z * uS);
  vN = normalize(normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const HULL_FRAG = `
uniform sampler2D tF;
uniform sampler2D tB;
uniform sampler2D tS;
uniform float uWf;
uniform float uWb;
uniform float uWp;
uniform float uH;
uniform float uZc;
varying vec3 vP;
varying vec3 vN;
void main() {
  vec3 n = normalize(vN);
  vec2 uF = vec2(vP.x / uWf + 0.5, vP.y / uH);
  vec2 uB = vec2(0.5 - vP.x / uWb, vP.y / uH);
  vec2 uS2 = vec2(vP.z / uWp + uZc, vP.y / uH);
  vec3 cF = texture2D(tF, uF).rgb;
  vec3 cB = texture2D(tB, uB).rgb;
  vec3 cS = texture2D(tS, uS2).rgb;
  float wF = pow(max(n.z, 0.0), 9.0);
  float wB = pow(max(-n.z, 0.0), 9.0);
  float wS = pow(abs(n.x), 9.0) * 1.15;
  float wT = pow(max(n.y, 0.0), 6.0);
  float sum = wF + wB + wS + wT + 0.0001;
  vec3 c = (cF * (wF + wT) + cB * wB + cS * wS) / sum;
  float light = 0.74 + 0.26 * dot(n, normalize(vec3(0.3, 0.6, 0.7)));
  gl_FragColor = vec4(c * light, 1.0);
  #include <colorspace_fragment>
}`;

const ZC = 0.64; // where the body centre sits inside the profile view (0..1)

function buildHull(F: PixelView, B: PixelView, S: PixelView, H: number): THREE.Object3D {
  const N = 96;
  const s = H / 2;
  const Wf = (F.w / F.h) * H;
  const Wb = (B.w / B.h) * H;
  const Wp = (S.w / S.h) * H;
  const inside = (v: PixelView, u: number, vv: number): number => {
    if (u < 0 || u >= 1 || vv < 0 || vv >= 1) return 0;
    const x = Math.floor(u * v.w);
    const y = Math.floor(vv * v.h);
    return v.data[(y * v.w + x) * 4 + 3] > 110 ? 1 : 0;
  };
  const vol = new Float32Array(N * N * N);
  // per-row extents of the front and side silhouettes -> rounded (super-elliptic) body cross-sections
  const rowExt = (v: PixelView, vv: number, toWorld: (u: number) => number): [number, number] | null => {
    if (vv < 0 || vv >= 1) return null;
    const y = Math.floor(vv * v.h);
    let lo = -1;
    let hi = -1;
    for (let x = 0; x < v.w; x++) {
      if (v.data[(y * v.w + x) * 4 + 3] > 110) {
        if (lo < 0) lo = x;
        hi = x;
      }
    }
    return lo < 0 ? null : [toWorld(lo / v.w), toWorld((hi + 1) / v.w)];
  };
  for (let j = 0; j < N; j++) {
    const Y = ((j - N / 2) / (N / 2)) * s + s;
    const vv = 1 - Y / H;
    const fx = rowExt(F, vv, (u) => (u - 0.5) * Wf);
    const sz = rowExt(S, vv, (u) => (u - ZC) * Wp);
    if (!fx || !sz) continue;
    const xc = (fx[0] + fx[1]) / 2;
    const rx = Math.max(0.02, (fx[1] - fx[0]) / 2);
    const depth = Math.min(0.34, sz[1] - sz[0]);
    const zc = sz[1] - depth / 2;
    const rz = Math.max(0.02, depth / 2);
    for (let k = 0; k < N; k++) {
      const Z = ((k - N / 2) / (N / 2)) * s;
      if (!inside(S, Z / Wp + ZC, vv)) continue;
      const dz = (Z - zc) / rz;
      for (let i = 0; i < N; i++) {
        const X = ((i - N / 2) / (N / 2)) * s;
        if (!inside(F, X / Wf + 0.5, vv)) continue;
        const dx = (X - xc) / rx;
        const round = Math.pow(Math.abs(dx), 2.6) + Math.pow(Math.abs(dz), 2.6) <= 1;
        if (round || dz < -1) vol[i + j * N + k * N * N] = 1; // body is rounded, the cape behind it stays a slab
      }
    }
  }
  // soften the blocky visual hull (separable box blur, two rounds)
  const tmp = new Float32Array(vol.length);
  const blur = (src: Float32Array, dst: Float32Array, stride: number, len: number, outer: Array<[number, number]>) => {
    for (const [o1, o2] of outer) {
      for (let a = 0; a < len; a++) {
        const base = o1 + o2 + a * stride;
        const m = a === 0 ? 0 : -stride;
        const p = a === len - 1 ? 0 : stride;
        dst[base] = (src[base + m] + src[base] + src[base + p]) / 3;
      }
    }
  };
  const axes: Array<{ stride: number; outer: Array<[number, number]> }> = [];
  const mk = (sa: number, sb: number, sc: number) => {
    const o: Array<[number, number]> = [];
    for (let b = 0; b < N; b++) for (let c = 0; c < N; c++) o.push([b * sb, c * sc]);
    axes.push({ stride: sa, outer: o });
  };
  mk(1, N, N * N);
  mk(N, 1, N * N);
  mk(N * N, 1, N);
  let a = vol;
  let b = tmp;
  for (let round = 0; round < 1; round++) {
    for (const ax of axes) {
      blur(a, b, ax.stride, N, ax.outer);
      const t = a;
      a = b;
      b = t;
    }
  }
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tF: { value: bledTexture(F) },
      tB: { value: bledTexture(B) },
      tS: { value: bledTexture(S) },
      uWf: { value: Wf },
      uWb: { value: Wb },
      uWp: { value: Wp },
      uH: { value: H },
      uZc: { value: ZC },
      uS: { value: s },
    },
    vertexShader: HULL_VERT,
    fragmentShader: HULL_FRAG,
    side: THREE.DoubleSide,
  });
  const mc = new MarchingCubes(N, mat, false, false, 160000);
  mc.field.set(a);
  mc.isolation = 0.5;
  mc.update();
  mc.scale.setScalar(s);
  mc.position.y = s;
  mc.frustumCulled = false;
  return mc;
}

export function buildSpriteHero3D(): AnimatedRigRefs {
  const root = new THREE.Group();
  const torso = new THREE.Group(); // animate3DModel bobs this group
  const body = new THREE.Group();
  body.position.y = -0.92;
  torso.add(body);
  root.add(torso);
  const H = 2.05;
  const tmpV = new THREE.Vector3();
  const cards = new THREE.Group(); // quick view-planes shown until the solid body is ready (and as a fallback)
  body.add(cards);
  const planes: Array<{ key: 'front' | 'back' | 'profile'; yaw: number; flip: boolean }> = [
    { key: 'front', yaw: 0, flip: false },
    { key: 'back', yaw: Math.PI, flip: false },
    { key: 'profile', yaw: Math.PI / 2, flip: true },
    { key: 'profile', yaw: -Math.PI / 2, flip: false },
  ];
  for (const p of planes) {
    const v = HERO_VIEWS[p.key];
    const w = (v.w / v.h) * H;
    const mat = new THREE.MeshBasicMaterial({
      map: tex(v.d),
      transparent: true,
      alphaTest: 0.05,
      side: THREE.DoubleSide,
      depthWrite: true,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, H), mat);
    mesh.position.y = H / 2;
    mesh.rotation.y = p.yaw;
    if (p.flip) mesh.scale.x = -1;
    const nx = Math.sin(p.yaw);
    const nz = Math.cos(p.yaw);
    mesh.onBeforeRender = (_r, _s, camera) => {
      root.updateWorldMatrix(true, false);
      tmpV.copy(camera.position);
      root.worldToLocal(tmpV);
      tmpV.y = 0;
      tmpV.normalize();
      const d = tmpV.x * nx + tmpV.z * nz;
      mat.opacity = smooth(0.28, 0.72, d);
    };
    cards.add(mesh);
  }
  // Solid 3D body: front + side silhouettes carve a volume, the three painted views are projected onto it.
  Promise.all([loadPixels(HERO_VIEWS.front.d), loadPixels(HERO_VIEWS.back.d), loadPixels(HERO_VIEWS.profile.d)])
    .then(([f, b, p]) => {
      const hull = buildHull(f, b, p, H);
      body.add(hull);
      cards.visible = false;
    })
    .catch(() => {
      /* keep the view-planes */
    });
  return { root, kind: 'character', torso, explodeParts: [] };
}

function layeredSprite(
  src: string,
  w: number,
  h: number,
  cx: number,
  cy: number,
  k: number,
  rotZ: number,
  layers: number,
  depth: number
): THREE.Group {
  const g = new THREE.Group();
  const t = tex(src);
  for (let i = 0; i < layers; i++) {
    const edge = i === 0 || i === layers - 1;
    const mat = new THREE.MeshBasicMaterial({
      map: t,
      transparent: true,
      alphaTest: 0.1,
      side: THREE.DoubleSide,
      color: edge ? 0xffffff : new THREE.Color(0.55, 0.5, 0.45),
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * k, h * k), mat);
    m.position.set((w / 2 - cx) * k, -(h / 2 - cy) * k, (i / (layers - 1) - 0.5) * depth);
    g.add(m);
  }
  g.rotation.z = rotZ;
  return g;
}

export function buildSpriteWeapon3D(kind: 'sword' | 'mace' | 'bow'): AnimatedRigRefs {
  const root = new THREE.Group();
  const rig: AnimatedRigRefs = { root, kind: 'weapon', explodeParts: [] };
  const holder = new THREE.Group();
  holder.position.y = 1.05;
  root.add(holder);
  let g: THREE.Group;
  if (kind === 'bow') {
    const b = HERO_BOW_ART.bow;
    const k = 1.75 / b.h;
    g = layeredSprite(b.d, b.w, b.h, b.gx, b.gy, k, 0, 7, 0.07);
  } else {
    const w = HERO_WEAPONS[kind];
    const len = kind === 'sword' ? 1.55 : 1.6;
    const k = len / w.len;
    // the art's axis runs from its lower end to the hilt / head; stand it upright
    g = layeredSprite(w.d, w.w, w.h, w.cx, w.cy, k, Math.PI / 2 + w.ang, 7, 0.07);
  }
  holder.add(g);
  return rig;
}
