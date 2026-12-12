import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Compass, LogOut, Mouse, RotateCcw, Sparkles } from 'lucide-react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { soundEngine } from '../game/audio';
import { getPuzzleForLevel } from '../game/puzzles';
import {
  getLanguage,
  getLocalizedPuzzle,
  getLocalizedPuzzleSpellBreakNarration,
  useLanguage,
} from '../i18n';
import {
  animateFlameHandle,
  buildAchaemenidColumn,
  buildFaravaharWingedSun,
  buildMirrorOpticsRig,
  buildPuzzleBiomeEnvironment,
  buildPuzzleFloorCouplings,
  buildPuzzleNodeSculpture,
  buildSculptedFlameGroup,
  type MirrorBeamHandles,
  type PuzzleNodeVisual,
  type SculptedFlameHandle,
} from '../game/puzzle3dModels';
import { buildPersian3DBackground } from '../game/threeBackgrounds';
import {
  detectSoftwareWebGL,
  disposeWebGLRendererSafely,
  getSafe3DPixelRatio,
} from '../utils/webglDetect';
import { animate3DModel, build3DCharacter, disposeObject3D } from '../game/threeModels';
import type { CustomHeroProfile, Language, SwordStyleId } from '../game/types';

interface ThirdPersonPuzzleViewProps {
  levelIndex: number;
  equippedSwordStyle: SwordStyleId;
  customHero?: CustomHeroProfile | null;
  touchVisible: boolean;
  onSolved: () => void;
  onExit: () => void;
}

interface PuzzleNodeDef {
  id: number;
  x: number;
  z: number;
  label: string;
}

interface PuzzleRuntimeState {
  braziers: boolean[];
  sequenceStep: number;
  mirrors: number[]; // 0=N, 1=E, 2=S, 3=W
  iceLit: boolean[];
  linkedDirs: number[]; // 0=N, 1=E, 2=S, 3=W
  elements: number[]; // 0=Fire, 1=Wind, 2=Water, 3=Earth
  heptagon: boolean[];
  solved: boolean;
}

const ELEMENT_META = [
  { name: 'آتش', nameEn: 'Fire', color: '#ff6a30', emissive: '#ff4212' },
  { name: 'باد', nameEn: 'Wind', color: '#7fe8ff', emissive: '#22c7f0' },
  { name: 'آب', nameEn: 'Water', color: '#4da6ff', emissive: '#1e66ff' },
  { name: 'خاک', nameEn: 'Earth', color: '#f2c14e', emissive: '#b57b16' },
];

const COMPASS_LABELS = ['شمال', 'شرق', 'جنوب', 'غرب'];
const COMPASS_LABELS_EN = ['North', 'East', 'South', 'West'];

function createInitialPuzzleState(): PuzzleRuntimeState {
  return {
    braziers: [false, false],
    sequenceStep: 0,
    mirrors: [2, 2, 1], // Target: [1 (East), 0 (North), 3 (West to central prism)]
    iceLit: [true, false, true, true], // Target: all true (flipping i toggles {i-1,i,i+1} mod 4)
    linkedDirs: [2, 3, 1], // Target: [0, 0, 0]
    elements: [2, 3, 0, 1], // Target: [0 (N=Fire), 1 (E=Wind), 2 (S=Water), 3 (W=Earth)]
    heptagon: [false, true, false, true, true, true, true], // Target: all 7 true
    solved: false,
  };
}

function getNodesForLevel(levelIndex: number, lang: Language = getLanguage()): PuzzleNodeDef[] {
  const puz = getPuzzleForLevel(levelIndex);
  const isEn = lang === 'en';
  switch (puz.mechanic) {
    case 'braziers':
      return [
        { id: 0, x: -2.8, z: -0.8, label: isEn ? 'West Brazier' : 'مشعل غربی' },
        { id: 1, x: 2.8, z: -0.8, label: isEn ? 'East Brazier' : 'مشعل شرقی' },
      ];
    case 'sequence':
      return [
        { id: 0, x: -3.2, z: 0.4, label: isEn ? '1) Sun Sigil' : '۱) نشان خورشید' },
        { id: 1, x: 3.2, z: 0.4, label: isEn ? '2) Forest Leaf Sigil' : '۲) نشان برگ جنگل' },
        { id: 2, x: 0, z: -2.8, label: isEn ? '3) Silver Moon Sigil' : '۳) نشان ماه نقره‌ای' },
      ];
    case 'mirrors':
      return [
        { id: 0, x: -3.6, z: 1.0, label: isEn ? 'Mirror 1 (Sun Entry)' : 'آیینهٔ ۱ (ورودی خورشید)' },
        { id: 1, x: 3.4, z: 1.0, label: isEn ? 'Mirror 2 (Relay)' : 'آیینهٔ ۲ (میانی)' },
        { id: 2, x: 3.4, z: -2.6, label: isEn ? 'Mirror 3 (Gate Prism)' : 'آیینهٔ ۳ (منشور دروازه)' },
      ];
    case 'ice_toggle':
      return [
        { id: 0, x: 0, z: -3.2, label: isEn ? 'North Crystal (1)' : 'بلور شمالی (۱)' },
        { id: 1, x: 3.2, z: 0, label: isEn ? 'East Crystal (2)' : 'بلور شرقی (۲)' },
        { id: 2, x: 0, z: 3.2, label: isEn ? 'South Crystal (3)' : 'بلور جنوبی (۳)' },
        { id: 3, x: -3.2, z: 0, label: isEn ? 'West Crystal (4)' : 'بلور غربی (۴)' },
      ];
    case 'linked_rings':
      return [
        { id: 0, x: -3.2, z: -0.8, label: isEn ? 'Dragon Pillar 1 → (1 & 2)' : 'ستون اژدهای ۱ ← (۱ و ۲)' },
        { id: 1, x: 0, z: -0.8, label: isEn ? 'Dragon Pillar 2 → (2 & 3)' : 'ستون اژدهای ۲ ← (۲ و ۳)' },
        { id: 2, x: 3.2, z: -0.8, label: isEn ? 'Dragon Pillar 3 → (Only 3)' : 'ستون اژدهای ۳ ← (فقط ۳)' },
      ];
    case 'elements':
      return [
        { id: 0, x: 0, z: -3.3, label: isEn ? 'North Altar (Needs: Fire)' : 'محراب شمال (نیاز: آتش)' },
        { id: 1, x: 3.3, z: 0, label: isEn ? 'East Altar (Needs: Wind)' : 'محراب شرق (نیاز: باد)' },
        { id: 2, x: 0, z: 3.3, label: isEn ? 'South Altar (Needs: Water)' : 'محراب جنوب (نیاز: آب)' },
        { id: 3, x: -3.3, z: 0, label: isEn ? 'West Altar (Needs: Earth)' : 'محراب غرب (نیاز: خاک)' },
      ];
    case 'heptagon':
      return Array.from({ length: 7 }, (_, i) => {
        const ang = -Math.PI / 2 + (i * Math.PI * 2) / 7;
        return {
          id: i,
          x: Math.cos(ang) * 4.0,
          z: Math.sin(ang) * 4.0,
          label: isEn ? `Citadel Crystal ${i + 1}` : `بلور حصار ${i + 1}`,
        };
      });
  }
}

function createCourtyardTextures(
  floorHex: string,
  accentHex: string,
  maxAnisotropy: number
): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const c = document.createElement('canvas');
  const hC = document.createElement('canvas');
  const rC = document.createElement('canvas');
  const mC = document.createElement('canvas');
  for (const cv of [c, hC, rC, mC]) {
    cv.width = size;
    cv.height = size;
  }
  const ctx = c.getContext('2d')!;
  const hctx = hC.getContext('2d')!;
  const rctx = rC.getContext('2d')!;
  const mctx = mC.getContext('2d')!;

  // Base stone gradient (matte flagstone: roughness ~0.82, metalness ~0.05)
  const rad = ctx.createRadialGradient(512, 512, 40, 512, 512, 512);
  rad.addColorStop(0, floorHex);
  rad.addColorStop(0.7, floorHex);
  rad.addColorStop(1, '#181026');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, size, size);

  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#d1d1d1'; // ~0.82 roughness for carved limestone
  rctx.fillRect(0, 0, size, size);
  mctx.fillStyle = '#0d0d0d'; // ~0.05 metalness on bare stone
  mctx.fillRect(0, 0, size, size);

  // Subtle carved limestone grain, chiseled speckles & mineral veining
  for (let i = 0; i < 1600; i++) {
    const x = (i * 173) % size;
    const y = (i * 317) % size;
    const w = 4 + (i % 7);
    const h = 3 + (i % 5);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(x, y, w, h);
    hctx.fillStyle = i % 2 === 0 ? '#989898' : '#646464';
    hctx.fillRect(x, y, w, h);
    rctx.fillStyle = i % 3 === 0 ? '#c6c6c6' : '#dedede';
    rctx.fillRect(x, y, w, h);
  }

  // Concentric radial flagstone rings & joints
  const ringRadii = [96, 178, 268, 356, 444, 496];
  for (let rIdx = 0; rIdx < ringRadii.length; rIdx++) {
    const r = ringRadii[rIdx];
    const isGoldInlay = rIdx % 2 === 1;
    ctx.strokeStyle = isGoldInlay ? `${accentHex}cc` : 'rgba(0,0,0,0.38)';
    ctx.lineWidth = isGoldInlay ? 6 : 4;
    ctx.beginPath();
    ctx.arc(512, 512, r, 0, Math.PI * 2);
    ctx.stroke();

    hctx.strokeStyle = isGoldInlay ? '#dcdcdc' : '#323232';
    hctx.lineWidth = isGoldInlay ? 6 : 5;
    hctx.beginPath();
    hctx.arc(512, 512, r, 0, Math.PI * 2);
    hctx.stroke();

    if (isGoldInlay) {
      rctx.strokeStyle = '#333333'; // ~0.20 glossy inlaid metal
      rctx.lineWidth = 6;
      rctx.beginPath();
      rctx.arc(512, 512, r, 0, Math.PI * 2);
      rctx.stroke();

      mctx.strokeStyle = '#e0e0e0'; // ~0.88 metalness on gold ring
      mctx.lineWidth = 6;
      mctx.beginPath();
      mctx.arc(512, 512, r, 0, Math.PI * 2);
      mctx.stroke();
    } else {
      rctx.strokeStyle = '#ebebeb'; // rough mortar joint
      rctx.lineWidth = 5;
      rctx.beginPath();
      rctx.arc(512, 512, r, 0, Math.PI * 2);
      rctx.stroke();
    }

    const segs = 12 + rIdx * 6;
    const innerR = rIdx === 0 ? 48 : ringRadii[rIdx - 1];
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 3;
    hctx.strokeStyle = '#3c3c3c';
    hctx.lineWidth = 3;
    rctx.strokeStyle = '#e8e8e8';
    rctx.lineWidth = 3;
    for (let s = 0; s < segs; s++) {
      const a = (s * Math.PI * 2) / segs + rIdx * 0.14;
      const x1 = 512 + Math.cos(a) * innerR;
      const y1 = 512 + Math.sin(a) * innerR;
      const x2 = 512 + Math.cos(a) * r;
      const y2 = 512 + Math.sin(a) * r;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      hctx.beginPath();
      hctx.moveTo(x1, y1);
      hctx.lineTo(x2, y2);
      hctx.stroke();

      rctx.beginPath();
      rctx.moveTo(x1, y1);
      rctx.lineTo(x2, y2);
      rctx.stroke();
    }
  }

  // Compass inlaid gold rays
  ctx.strokeStyle = `${accentHex}99`;
  ctx.lineWidth = 4.5;
  hctx.strokeStyle = '#d4d4d4';
  hctx.lineWidth = 4.5;
  rctx.strokeStyle = '#333333';
  rctx.lineWidth = 4.5;
  mctx.strokeStyle = '#e0e0e0';
  mctx.lineWidth = 4.5;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const x1 = 512 + Math.cos(a) * 58;
    const y1 = 512 + Math.sin(a) * 58;
    const x2 = 512 + Math.cos(a) * 488;
    const y2 = 512 + Math.sin(a) * 488;
    for (const g of [ctx, hctx, rctx, mctx]) {
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
    }
  }

  // Central octagonal Achaemenid sun star (burnished gold inlay)
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  hctx.strokeStyle = '#e6e6e6';
  hctx.lineWidth = 5;
  rctx.strokeStyle = '#2e2e2e';
  rctx.lineWidth = 5;
  mctx.strokeStyle = '#eaeaea';
  mctx.lineWidth = 5;
  for (const offset of [0, Math.PI / 8]) {
    for (const g of [ctx, hctx, rctx, mctx]) {
      g.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 + offset;
        const rx = 512 + Math.cos(a) * 92;
        const ry = 512 + Math.sin(a) * 92;
        if (k === 0) g.moveTo(rx, ry);
        else g.lineTo(rx, ry);
      }
      g.closePath();
      g.stroke();
    }
  }

  // Convert height canvas to tangent-space RGB normal map via 3x3 Sobel filter
  const hData = hctx.getImageData(0, 0, size, size).data;
  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nctx = nCanvas.getContext('2d')!;
  const nImg = nctx.createImageData(size, size);
  const dst = nImg.data;
  const strength = 2.4;
  const sampleH = (px: number, py: number): number => {
    const cx = Math.max(0, Math.min(size - 1, px));
    const cy = Math.max(0, Math.min(size - 1, py));
    return hData[(cy * size + cx) * 4] / 255;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sampleH(x - 1, y - 1);
      const t = sampleH(x, y - 1);
      const tr = sampleH(x + 1, y - 1);
      const l = sampleH(x - 1, y);
      const r = sampleH(x + 1, y);
      const bl = sampleH(x - 1, y + 1);
      const b = sampleH(x, y + 1);
      const br = sampleH(x + 1, y + 1);
      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const invLen = 1 / Math.hypot(dX, dY, 1);
      const idx = (y * size + x) * 4;
      dst[idx] = Math.round((-dX * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dY * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  nctx.putImageData(nImg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rC);
  roughnessMap.anisotropy = maxAnisotropy;

  const metalnessMap = new THREE.CanvasTexture(mC);
  metalnessMap.anisotropy = maxAnisotropy;

  return { map, normalMap, roughnessMap, metalnessMap };
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,245,215,0.65)');
  g.addColorStop(1, 'rgba(255,245,215,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(6, 2, 16, 0.72)');
  g.addColorStop(0.55, 'rgba(6, 2, 16, 0.3)');
  g.addColorStop(1, 'rgba(6, 2, 16, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGatePortalShader(accentHex: string, rimHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSolved: { value: 0 },
      uAccent: { value: new THREE.Color(accentHex) },
      uRim: { value: new THREE.Color(rimHex) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uSolved;
      uniform vec3 uAccent;
      uniform vec3 uRim;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);

        float speed = mix(1.4, 4.2, uSolved);
        float spiral = sin(ang * 8.0 + r * 12.0 - uTime * speed) * 0.5 + 0.5;
        float mandala = cos(ang * 12.0 - r * 8.0 + uTime * (speed * 0.65)) * 0.5 + 0.5;
        float rings = sin(r * 22.0 - uTime * (speed * 1.4)) * 0.5 + 0.5;

        float edgeFade = smoothstep(1.0, 0.28, r);
        float coreGlow = smoothstep(0.55, 0.0, r);

        vec3 baseCol = mix(uAccent, uRim, spiral * 0.65);
        vec3 col = mix(baseCol, vec3(0.88, 0.98, 1.0), coreGlow * (0.45 + uSolved * 0.55));
        col += vec3(1.0, 0.88, 0.55) * mandala * rings * (0.35 + uSolved * 0.65);

        float alpha = edgeFade * (0.34 + uSolved * 0.58) * (0.65 + 0.35 * spiral);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
      }
    `,
  });
}

export function ThirdPersonPuzzleView({
  levelIndex,
  equippedSwordStyle,
  customHero,
  touchVisible,
  onSolved,
  onExit,
}: ThirdPersonPuzzleViewProps) {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const langRef = useRef(lang);
  langRef.current = lang;

  const puzzleDef = useMemo(() => getLocalizedPuzzle(getPuzzleForLevel(levelIndex), lang), [levelIndex, lang]);
  const nodes = useMemo(() => getNodesForLevel(levelIndex, lang), [levelIndex, lang]);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const [puzzleState, setPuzzleState] = useState<PuzzleRuntimeState>(createInitialPuzzleState);
  const [nearbyNodeId, setNearbyNodeId] = useState<number | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string>('');
  const [vpSize, setVpSize] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined' ? { w: window.innerWidth, h: window.innerHeight } : { w: 1280, h: 720 }
  );
  const [dockOpen, setDockOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight > 540 && window.innerWidth > 768 : true
  );
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const syncVp = () => {
      const nextW = window.visualViewport?.width ?? window.innerWidth;
      const nextH = window.visualViewport?.height ?? window.innerHeight;
      setVpSize({ w: Math.round(nextW), h: Math.round(nextH) });
      if (nextH <= 500) {
        setDockOpen(false);
      }
    };
    window.addEventListener('resize', syncVp);
    window.addEventListener('orientationchange', syncVp);
    window.visualViewport?.addEventListener('resize', syncVp);
    return () => {
      window.removeEventListener('resize', syncVp);
      window.removeEventListener('orientationchange', syncVp);
      window.visualViewport?.removeEventListener('resize', syncVp);
    };
  }, []);

  const puzzleStateRef = useRef<PuzzleRuntimeState>(puzzleState);
  puzzleStateRef.current = puzzleState;
  const nearbyNodeRef = useRef<number | null>(nearbyNodeId);
  nearbyNodeRef.current = nearbyNodeId;

  const keysRef = useRef<Record<string, boolean>>({});
  const interactQueuedRef = useRef(false);
  const solvedTriggeredRef = useRef(false);
  const onSolvedRef = useRef(onSolved);
  onSolvedRef.current = onSolved;
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;

  const spawnBurstRef = useRef<
    ((x: number, y: number, z: number, colorHex: string, count?: number, isPortal?: boolean) => void) | null
  >(null);
  const pulseNodeLightRef = useRef<((x: number, y: number, z: number, colorHex: string) => void) | null>(null);
  const triggerSpellBreakRef = useRef<(() => void) | null>(null);
  const solvedTimeoutRef = useRef<number | null>(null);

  const resetPuzzle = useCallback(() => {
    if (solvedTimeoutRef.current !== null) {
      window.clearTimeout(solvedTimeoutRef.current);
      solvedTimeoutRef.current = null;
    }
    solvedTriggeredRef.current = false;
    setPuzzleState(createInitialPuzzleState());
    setStatusFeedback(langRef.current === 'en' ? 'Puzzle reset.' : 'معما بازنشانی شد.');
    soundEngine.sfx('puzzle_stone_grind');
  }, []);

  const applyInteraction = useCallback(
    (nodeId: number) => {
      if (solvedTriggeredRef.current) return;
      const cur = puzzleStateRef.current;
      if (cur.solved) return;
      const curEn = langRef.current === 'en';

      let next: PuzzleRuntimeState = {
        ...cur,
        braziers: [...cur.braziers],
        mirrors: [...cur.mirrors],
        iceLit: [...cur.iceLit],
        linkedDirs: [...cur.linkedDirs],
        elements: [...cur.elements],
        heptagon: [...cur.heptagon],
      };

      let msg = '';
      let isSeqError = false;
      switch (puzzleDef.mechanic) {
        case 'braziers': {
          next.braziers[nodeId] = true;
          const litCount = next.braziers.filter(Boolean).length;
          msg =
            litCount === 2
              ? curEn
                ? 'Both braziers of Parsa ignited!'
                : 'هر دو مشعل پارسه برافروخت!'
              : curEn
                ? `Brazier ${nodeId + 1} lit (${litCount} of 2)`
                : `مشعل ${nodeId + 1} روشن شد (${litCount} از ۲)`;
          if (litCount === 2) next.solved = true;
          break;
        }
        case 'sequence': {
          if (nodeId === next.sequenceStep) {
            next.sequenceStep++;
            msg =
              next.sequenceStep === 3
                ? curEn
                  ? 'All three ancient sigils awakened in sequence!'
                  : 'هر سه نشان باستانی به ترتیب بیدار شدند!'
                : curEn
                  ? `Sigil ${nodeId + 1} awakened; next: Sigil ${next.sequenceStep + 1}`
                  : `نشان ${nodeId + 1} روشن شد؛ گام بعد: نشان ${next.sequenceStep + 1}`;
            if (next.sequenceStep === 3) next.solved = true;
          } else if (nodeId < next.sequenceStep) {
            msg = curEn
              ? `Sigil ${nodeId + 1} is already lit; head to Sigil ${next.sequenceStep + 1}.`
              : `نشان ${nodeId + 1} پیش‌تر روشن شده است؛ سراغ نشان ${next.sequenceStep + 1} برو.`;
          } else {
            next.sequenceStep = 0;
            msg = curEn
              ? 'Wrong order! All stone sigils went dark — begin again at Sigil 1.'
              : 'ترتیب نادرست بود! سنگ‌نشان‌ها خاموش شدند؛ از نشان ۱ آغاز کن.';
            isSeqError = true;
          }
          break;
        }
        case 'mirrors': {
          next.mirrors[nodeId] = (next.mirrors[nodeId] + 1) % 4;
          const ok = next.mirrors[0] === 1 && next.mirrors[1] === 0 && next.mirrors[2] === 3;
          msg = ok
            ? curEn
              ? 'Sunlight streams gloriously into the Gate Orb!'
              : 'پرتو خورشید با شکوه به گوی دروازه رسید!'
            : curEn
              ? `Mirror ${nodeId + 1} rotated to face ${COMPASS_LABELS_EN[next.mirrors[nodeId]]}.`
              : `آیینهٔ ${nodeId + 1} به سمت ${COMPASS_LABELS[next.mirrors[nodeId]]} چرخید.`;
          if (ok) next.solved = true;
          break;
        }
        case 'ice_toggle': {
          const prev = (nodeId + 3) % 4;
          const nextIdx = (nodeId + 1) % 4;
          next.iceLit[prev] = !next.iceLit[prev];
          next.iceLit[nodeId] = !next.iceLit[nodeId];
          next.iceLit[nextIdx] = !next.iceLit[nextIdx];
          const litCount = next.iceLit.filter(Boolean).length;
          msg =
            litCount === 4
              ? curEn
                ? 'All 4 Alborz crystals ring in harmony!'
                : 'هم‌نوایی ۴ بلور البرز کامل شد!'
              : curEn
                ? `${litCount} of 4 crystals are lit`
                : `${litCount} از ۴ بلور روشن هستند`;
          if (litCount === 4) next.solved = true;
          break;
        }
        case 'linked_rings': {
          next.linkedDirs[nodeId] = (next.linkedDirs[nodeId] + 1) % 4;
          if (nodeId === 0) next.linkedDirs[1] = (next.linkedDirs[1] + 1) % 4;
          if (nodeId === 1) next.linkedDirs[2] = (next.linkedDirs[2] + 1) % 4;
          const ok = next.linkedDirs.every((d) => d === 0);
          msg = ok
            ? curEn
              ? 'All three dragon pillars aligned North!'
              : 'هر سه ستون اژدها رو به شمال هم‌تراز شدند!'
            : curEn
              ? `Pillar ${nodeId + 1} and its linked pillars turned (${next.linkedDirs.filter((d) => d === 0).length} of 3 facing North)`
              : `ستون ${nodeId + 1} و پیوندهایش چرخیدند (${next.linkedDirs.filter((d) => d === 0).length} از ۳ رو به شمال)`;
          if (ok) next.solved = true;
          break;
        }
        case 'elements': {
          next.elements[nodeId] = (next.elements[nodeId] + 1) % 4;
          const ok = next.elements.every((el, idx) => el === idx);
          msg = ok
            ? curEn
              ? 'All four primal elements rest in their true shrines!'
              : 'چهار عنصر آفرینش در جایگاه حقیقی خود نشستند!'
            : curEn
              ? `${COMPASS_LABELS_EN[nodeId]} Shrine: ${ELEMENT_META[next.elements[nodeId]].nameEn}`
              : `${nodes[nodeId].label.split(' ')[1] ?? ''}: عنصر ${ELEMENT_META[next.elements[nodeId]].name}`;
          if (ok) next.solved = true;
          break;
        }
        case 'heptagon': {
          const prev = (nodeId + 6) % 7;
          const nextIdx = (nodeId + 1) % 7;
          next.heptagon[prev] = !next.heptagon[prev];
          next.heptagon[nodeId] = !next.heptagon[nodeId];
          next.heptagon[nextIdx] = !next.heptagon[nextIdx];
          const litCount = next.heptagon.filter(Boolean).length;
          msg =
            litCount === 7
              ? curEn
                ? 'All seven ramparts of Ecbatana blaze as one!'
                : 'هفت حصار هگمتانه یکپارچه درخشید!'
              : curEn
                ? `${litCount} of 7 ring crystals are lit`
                : `${litCount} از ۷ بلور حلقه روشن است`;
          if (litCount === 7) next.solved = true;
          break;
        }
      }

      if (isSeqError) {
        soundEngine.sfx('puzzle_error');
      } else {
        const mechanicSfx: Record<typeof puzzleDef.mechanic, string> = {
          braziers: 'puzzle_brazier_ignite',
          sequence: 'puzzle_stone_grind',
          mirrors: 'puzzle_mirror_turn',
          ice_toggle: 'puzzle_crystal_chime',
          linked_rings: 'puzzle_gear_lock',
          elements: 'puzzle_element_shift',
          heptagon: 'puzzle_crystal_chime',
        };
        soundEngine.sfx(mechanicSfx[puzzleDef.mechanic] ?? 'puzzle_stone_grind');
        if (next.solved) {
          soundEngine.sfx('puzzle_portal_open');
        }
      }

      const nd = nodes[nodeId];
      if (nd) {
        const burstColor = isSeqError
          ? '#ff4d4d'
          : puzzleDef.mechanic === 'elements'
            ? ELEMENT_META[next.elements[nodeId]].color
            : puzzleDef.biomeTheme.accent;
        spawnBurstRef.current?.(nd.x, 1.45, nd.z, burstColor, isSeqError ? 38 : 42, false);
        pulseNodeLightRef.current?.(nd.x, 1.8, nd.z, burstColor);
      }

      if (next.solved) {
        spawnBurstRef.current?.(0, 2.35, -6.0, '#ffd45e', 110, true);
        pulseNodeLightRef.current?.(0, 2.4, -5.6, '#ffd25c');
        triggerSpellBreakRef.current?.();
        soundEngine.say(getLocalizedPuzzleSpellBreakNarration(langRef.current), 'narrator', true, {
          targetDurationMs: 2800,
        });
      }

      setPuzzleState(next);
      setStatusFeedback(msg);

      if (next.solved) {
        solvedTriggeredRef.current = true;
        if (solvedTimeoutRef.current !== null) {
          window.clearTimeout(solvedTimeoutRef.current);
        }
        solvedTimeoutRef.current = window.setTimeout(() => {
          solvedTimeoutRef.current = null;
          onSolvedRef.current();
        }, 2950);
      }
    },
    [nodes, puzzleDef.biomeTheme.accent, puzzleDef.mechanic]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (e.code === 'KeyE' || e.code === 'KeyF' || e.code === 'Space') {
        e.preventDefault();
        interactQueuedRef.current = true;
      } else if (e.code === 'KeyH') {
        e.preventDefault();
        setDockOpen((prev) => !prev);
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        resetPuzzle();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        onExitRef.current();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [resetPuzzle]);

  // Reset local state whenever level changes
  useEffect(() => {
    if (solvedTimeoutRef.current !== null) {
      window.clearTimeout(solvedTimeoutRef.current);
      solvedTimeoutRef.current = null;
    }
    solvedTriggeredRef.current = false;
    setPuzzleState(createInitialPuzzleState());
    setStatusFeedback('');
    setNearbyNodeId(null);
    return () => {
      if (solvedTimeoutRef.current !== null) {
        window.clearTimeout(solvedTimeoutRef.current);
        solvedTimeoutRef.current = null;
      }
    };
  }, [levelIndex]);

  useEffect(() => {
    soundEngine.prefetch(getLocalizedPuzzleSpellBreakNarration(lang), 'narrator');
  }, [levelIndex, lang]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(240, container.clientHeight);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }
    const safeDpr = getSafe3DPixelRatio(isSoftwareGl);
    renderer.setPixelRatio(safeDpr);
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.80;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const persianBackdrop = buildPersian3DBackground({
      levelIndex,
      variant: 'puzzle',
      isSoftwareGl,
    });
    scene.add(persianBackdrop.group);
    scene.background = persianBackdrop.fogColor.clone();
    const baseFogDensity = persianBackdrop.fogDensity;
    const sceneFog = new THREE.FogExp2(persianBackdrop.fogColor, baseFogDensity);
    scene.fog = sceneFog;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.22;
    pmrem.dispose();

    const initAspect = Math.max(0.35, width / Math.max(1, height));
    const initFov = initAspect < 1.0 ? THREE.MathUtils.clamp(48 / Math.pow(initAspect, 0.36), 48, 68) : 48;
    const camera = new THREE.PerspectiveCamera(initFov, initAspect, 0.1, 140);
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    // Post-Processing: EffectComposer + RenderPass + UnrealBloomPass + OutputPass (Strictly !isSoftwareGl)
    // High threshold (1.85) & ultra-low idle strength (0.03) preserve crisp stonework & readable puzzle beams.
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let outputPass: OutputPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(safeDpr);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.03,
        0.25,
        1.85
      );
      composer.addPass(bloomPass);
      outputPass = new OutputPass();
      composer.addPass(outputPass);
    }

    // 2. Clean Steady 3-Point Atmospheric Biome Lighting (crisp silhouettes, zero glare)
    const hemi = new THREE.HemisphereLight(puzzleDef.biomeTheme.keyLight, puzzleDef.biomeTheme.floor, 0.34);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(puzzleDef.biomeTheme.keyLight, 1.05);
    keyLight.position.set(6, 11, 7);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 30;
      keyLight.shadow.camera.left = -9;
      keyLight.shadow.camera.right = 9;
      keyLight.shadow.camera.top = 9;
      keyLight.shadow.camera.bottom = -9;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(puzzleDef.biomeTheme.rimLight, 0.52);
    rimLight.position.set(-7, 6, -8);
    scene.add(rimLight);

    // 3. Courtyard PBR Stone & Gold Materials + Biome Amphitheater Environment
    const {
      map: floorTex,
      normalMap: floorNormalTex,
      roughnessMap: floorRoughnessTex,
      metalnessMap: floorMetalnessTex,
    } = createCourtyardTextures(
      puzzleDef.biomeTheme.floor,
      puzzleDef.biomeTheme.accent,
      maxAnisotropy
    );
    const floorMat = new THREE.MeshPhysicalMaterial({
      map: floorTex,
      normalMap: floorNormalTex,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: floorRoughnessTex,
      metalnessMap: floorMetalnessTex,
      roughness: 1.0,
      metalness: 1.0,
      clearcoat: 0.22,
      clearcoatRoughness: 0.4,
      envMapIntensity: 0.45,
    });
    const arenaDisc = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 7.8, 0.46, 56), floorMat);
    arenaDisc.position.set(0, -0.23, 0);
    arenaDisc.receiveShadow = !isSoftwareGl;
    scene.add(arenaDisc);

    const stoneMat = new THREE.MeshPhysicalMaterial({
      color: puzzleDef.biomeTheme.stoneTint,
      normalMap: floorNormalTex,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.7,
      metalness: 0.1,
      clearcoat: 0.1,
      clearcoatRoughness: 0.5,
      envMapIntensity: 0.36,
    });
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: puzzleDef.biomeTheme.accent,
      metalness: 0.92,
      roughness: 0.22,
      anisotropy: 0.75,
      clearcoat: 0.28,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.72,
    });

    const outerPlinth = new THREE.Mesh(new THREE.CylinderGeometry(8.1, 8.6, 0.55, 56), stoneMat);
    outerPlinth.position.set(0, -0.68, 0);
    scene.add(outerPlinth);

    const rimTrim = new THREE.Mesh(new THREE.TorusGeometry(7.32, 0.06, 10, 64), goldMat);
    rimTrim.rotation.x = Math.PI / 2;
    rimTrim.position.set(0, 0.01, 0);
    scene.add(rimTrim);

    const biomeEnv = buildPuzzleBiomeEnvironment({
      levelIndex,
      biomeTheme: puzzleDef.biomeTheme,
      stoneMat,
      goldMat,
      isSoftwareGl,
      maxAnisotropy,
    });
    scene.add(biomeEnv.group);

    // 5. Fluted Achaemenid Perimeter Columns + 4 Sculpted Fire Braziers (no noisy flickering point lights)
    const perimeterGroup = new THREE.Group();
    const brazierFlames: SculptedFlameHandle[] = [...biomeEnv.brazierFlames];
    const flameMat = new THREE.MeshStandardMaterial({
      color: '#ffcf6b',
      emissive: puzzleDef.biomeTheme.rimLight,
      emissiveIntensity: 0.9,
      roughness: 0.32,
    });
    const flameInnerMat = new THREE.MeshStandardMaterial({
      color: '#fff7cc',
      emissive: '#ffd25c',
      emissiveIntensity: 1.05,
      roughness: 0.25,
    });

    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI * 2) / 12;
      if (Math.abs(Math.sin(a) + 1) < 0.22) continue; // keep North Gate corridor open
      // Keep South ceremonial causeway entry open as well
      if (Math.sin(a) > 0.85 && Math.abs(Math.cos(a)) < 0.35) continue;
      const cx = Math.cos(a) * 6.9;
      const cz = Math.sin(a) * 6.9;

      const column = buildAchaemenidColumn(stoneMat, goldMat, 3.85, !isSoftwareGl);
      column.position.set(cx, 0, cz);
      column.rotation.y = -a + Math.PI / 2;
      perimeterGroup.add(column);

      // Place sculpted fire braziers on 4 diagonal corners
      if (k === 1 || k === 5 || k === 7 || k === 11) {
        const bx = Math.cos(a) * 6.1;
        const bz = Math.sin(a) * 6.1;
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.85, 12), stoneMat);
        stand.position.set(bx, 0.425, bz);
        perimeterGroup.add(stand);

        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.16, 0.24, 14), goldMat);
        bowl.position.set(bx, 0.94, bz);
        perimeterGroup.add(bowl);

        const sculptedFlame = buildSculptedFlameGroup(flameMat, flameInnerMat, 0.88);
        sculptedFlame.group.position.set(bx, 1.02, bz);
        perimeterGroup.add(sculptedFlame.group);
        brazierFlames.push(sculptedFlame);
      }
    }
    scene.add(perimeterGroup);

    // 6. Monumental North Sanctuary Portal (Fluted Gate Columns + Winged Faravahar + Rune Vortex)
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, -6.2);

    // Stepped threshold
    for (let stIdx = 0; stIdx < 2; stIdx++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(4.2 - stIdx * 0.4, 0.14, 1.3 - stIdx * 0.35),
        stoneMat
      );
      step.position.set(0, 0.07 + stIdx * 0.14, 0.25 - stIdx * 0.15);
      step.receiveShadow = !isSoftwareGl;
      gateGroup.add(step);
    }

    for (const s of [-1, 1]) {
      const gateCol = buildAchaemenidColumn(stoneMat, goldMat, 4.35, !isSoftwareGl);
      gateCol.position.set(s * 1.52, 0.22, 0);
      gateGroup.add(gateCol);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.48, 0.92), stoneMat);
    lintel.position.set(0, 4.72, 0);
    gateGroup.add(lintel);

    const lintelTrim = new THREE.Mesh(new THREE.BoxGeometry(4.42, 0.14, 0.98), goldMat);
    lintelTrim.position.set(0, 5.0, 0);
    gateGroup.add(lintelTrim);

    // Multi-tiered beveled Faravahar Winged Solar Disc emblem over North Gate
    const lapisMat = new THREE.MeshPhysicalMaterial({
      color: '#1b3a72',
      emissive: puzzleDef.biomeTheme.accent,
      emissiveIntensity: 0.3,
      roughness: 0.24,
      metalness: 0.35,
      clearcoat: 0.7,
    });
    const faravahar = buildFaravaharWingedSun(goldMat, lapisMat);
    faravahar.position.set(0, 5.42, 0.32);
    gateGroup.add(faravahar);

    const gateRuneOuter = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 10, 36), goldMat);
    gateRuneOuter.position.set(0, 2.35, 0.08);
    gateGroup.add(gateRuneOuter);

    const gateRuneInner = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.036, 8, 28),
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        emissive: puzzleDef.biomeTheme.accent,
        emissiveIntensity: 0.85,
        metalness: 0.88,
        roughness: 0.16,
        iridescence: 0.55,
        iridescenceIOR: 1.45,
        clearcoat: 0.6,
      })
    );
    gateRuneInner.position.set(0, 2.35, 0.08);
    gateGroup.add(gateRuneInner);

    const portalShaderMat = createGatePortalShader(
      puzzleDef.biomeTheme.accent,
      puzzleDef.biomeTheme.rimLight
    );
    const portalDisc = new THREE.Mesh(new THREE.CircleGeometry(1.02, 40), portalShaderMat);
    portalDisc.position.set(0, 2.35, 0.03);
    gateGroup.add(portalDisc);
    scene.add(gateGroup);

    // Dynamic Interactive Pulse Light (uniform across GPU & software renderers, restrained intensity)
    const activeNodeLight = new THREE.PointLight(puzzleDef.biomeTheme.accent, 0, 4.4, 2);
    scene.add(activeNodeLight);
    let activeNodeLightIntensity = 0;
    pulseNodeLightRef.current = (lx, ly, lz, colorHex) => {
      activeNodeLight.position.set(lx, ly, lz);
      activeNodeLight.color.set(colorHex);
      activeNodeLightIntensity = 1.1;
    };

    // 7A. Calm Outer-Perimeter Ambient Biome Particles (kept outside central sightline)
    const PARTICLE_COUNT = 110;
    const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
    const particlePhases = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const ang = ((i * 137.5) % 360) * (Math.PI / 180);
      const radDist = 7.4 + ((i * 29) % 100) * 0.065;
      particlePositions[i * 3] = Math.cos(ang) * radDist;
      particlePositions[i * 3 + 1] = 0.35 + ((i * 43) % 100) * 0.065;
      particlePositions[i * 3 + 2] = Math.sin(ang) * radDist;
      particlePhases[i] = i * 0.61;
    }
    const particleGeo = new THREE.BufferGeometry();
    const particlePosAttr = new THREE.BufferAttribute(particlePositions, 3);
    particlePosAttr.setUsage(THREE.DynamicDrawUsage);
    particleGeo.setAttribute('position', particlePosAttr);
    const particleTex = createSoftParticleTexture();
    const ambientColorHex =
      levelIndex === 3
        ? '#e8f7ff'
        : levelIndex === 4
          ? '#ff9a48'
          : levelIndex === 2
            ? '#ffe09c'
            : puzzleDef.biomeTheme.accent;
    const particleMat = new THREE.PointsMaterial({
      size: 0.11,
      map: particleTex,
      color: ambientColorHex,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ambientParticles = new THREE.Points(particleGeo, particleMat);
    scene.add(ambientParticles);

    // 7B. Subtle Rising Rune Sparkles restricted to outer Cuneiform Steles (zero glare over pedestals)
    const RUNE_SPARKLE_COUNT = 72;
    const runeSparkPositions = new Float32Array(RUNE_SPARKLE_COUNT * 3);
    const runeSparkAnchors = new Float32Array(RUNE_SPARKLE_COUNT * 3);
    const runeSparkPhases = new Float32Array(RUNE_SPARKLE_COUNT);
    const anchorPool: Array<{ x: number; z: number }> = [...(biomeEnv.runeSteles ?? [])];
    for (let i = 0; i < RUNE_SPARKLE_COUNT; i++) {
      const anch = anchorPool.length > 0 ? anchorPool[i % anchorPool.length] : { x: 8.4, z: 0 };
      const ang = (i * 2.39996) % (Math.PI * 2);
      const offR = 0.35 + (i % 4) * 0.14;
      const ax = anch.x + Math.cos(ang) * offR;
      const az = anch.z + Math.sin(ang) * offR;
      const ay = 0.4 + ((i * 37) % 100) * 0.025;
      runeSparkAnchors[i * 3] = ax;
      runeSparkAnchors[i * 3 + 1] = ay;
      runeSparkAnchors[i * 3 + 2] = az;
      runeSparkPositions[i * 3] = ax;
      runeSparkPositions[i * 3 + 1] = ay;
      runeSparkPositions[i * 3 + 2] = az;
      runeSparkPhases[i] = i * 0.73;
    }
    const runeSparkGeo = new THREE.BufferGeometry();
    const runeSparkAttr = new THREE.BufferAttribute(runeSparkPositions, 3);
    runeSparkAttr.setUsage(THREE.DynamicDrawUsage);
    runeSparkGeo.setAttribute('position', runeSparkAttr);
    const runeSparkMat = new THREE.PointsMaterial({
      size: 0.09,
      map: particleTex,
      color: '#fff4c8',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const runeSparkles = new THREE.Points(runeSparkGeo, runeSparkMat);
    scene.add(runeSparkles);

    // 7C. Pooled Interactive Radial Burst Sparks (180 particles, zero per-frame allocations)
    const BURST_COUNT = 180;
    const burstPositions = new Float32Array(BURST_COUNT * 3);
    const burstVelocities = new Float32Array(BURST_COUNT * 3);
    const burstLife = new Float32Array(BURST_COUNT);
    const burstMaxLife = new Float32Array(BURST_COUNT);
    const burstColors = new Float32Array(BURST_COUNT * 3);
    for (let i = 0; i < BURST_COUNT; i++) {
      burstPositions[i * 3 + 1] = -999;
      burstLife[i] = 0;
      burstMaxLife[i] = 1;
    }
    const burstGeo = new THREE.BufferGeometry();
    const burstPosAttr = new THREE.BufferAttribute(burstPositions, 3);
    burstPosAttr.setUsage(THREE.DynamicDrawUsage);
    const burstColAttr = new THREE.BufferAttribute(burstColors, 3);
    burstColAttr.setUsage(THREE.DynamicDrawUsage);
    burstGeo.setAttribute('position', burstPosAttr);
    burstGeo.setAttribute('color', burstColAttr);
    const burstMat = new THREE.PointsMaterial({
      size: 0.22,
      map: particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const burstParticles = new THREE.Points(burstGeo, burstMat);
    burstParticles.frustumCulled = false;
    scene.add(burstParticles);

    let burstCursor = 0;
    const _burstTmpColor = new THREE.Color();
    spawnBurstRef.current = (bx, by, bz, colorHex, count = 40, isPortal = false) => {
      _burstTmpColor.set(colorHex);
      for (let i = 0; i < count; i++) {
        const idx = burstCursor;
        burstCursor = (burstCursor + 1) % BURST_COUNT;
        const idx3 = idx * 3;
        const theta = Math.random() * Math.PI * 2;
        const phi = isPortal ? (Math.random() - 0.5) * 1.4 : Math.random() * Math.PI * 0.7;
        const spd = isPortal ? 2.4 + Math.random() * 3.8 : 1.4 + Math.random() * 2.6;
        burstPositions[idx3] = bx + (Math.random() - 0.5) * (isPortal ? 0.8 : 0.25);
        burstPositions[idx3 + 1] = by + (Math.random() - 0.5) * (isPortal ? 0.8 : 0.25);
        burstPositions[idx3 + 2] = bz + (Math.random() - 0.5) * 0.25;
        burstVelocities[idx3] = Math.cos(theta) * Math.cos(phi) * spd;
        burstVelocities[idx3 + 1] = isPortal
          ? (Math.sin(phi) + 0.55) * spd * 0.9
          : (0.75 + Math.random() * 1.35) * spd * 0.6;
        burstVelocities[idx3 + 2] = Math.sin(theta) * Math.cos(phi) * spd;
        const life = isPortal ? 0.9 + Math.random() * 0.65 : 0.5 + Math.random() * 0.45;
        burstLife[idx] = life;
        burstMaxLife[idx] = life;
        burstColors[idx3] = _burstTmpColor.r;
        burstColors[idx3 + 1] = _burstTmpColor.g;
        burstColors[idx3 + 2] = _burstTmpColor.b;
      }
      burstPosAttr.needsUpdate = true;
      burstColAttr.needsUpdate = true;
    };

    // 7D. Chiaroscuro ("سایه‌روشن") Golden Spell-Breaking 3D VFX (Vortex + Shockwave Rings + Shamsa Seal)
    const spellBreakGroup = new THREE.Group();
    spellBreakGroup.visible = false;
    scene.add(spellBreakGroup);

    const spellBreakLight = new THREE.PointLight('#ffd25c', 0, 15, 1.5);
    spellBreakLight.position.set(0, 2.5, -1.8);
    scene.add(spellBreakLight);

    const spellRingOuterMat = new THREE.MeshBasicMaterial({
      color: '#ffd866',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const spellRingOuter = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.055, 10, 56), spellRingOuterMat);
    spellRingOuter.rotation.x = Math.PI / 2;
    spellRingOuter.position.set(0, 0.2, 0);
    spellBreakGroup.add(spellRingOuter);

    const spellRingInnerMat = new THREE.MeshBasicMaterial({
      color: '#fff4c2',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const spellRingInner = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.04, 8, 48), spellRingInnerMat);
    spellRingInner.position.set(0, 2.35, -5.85);
    spellBreakGroup.add(spellRingInner);

    const spellShamsaGroup = new THREE.Group();
    spellShamsaGroup.position.set(0, 2.35, -5.8);
    const spellShamsaMat = new THREE.MeshBasicMaterial({
      color: '#ffdf78',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const shamsaRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.032, 8, 36), spellShamsaMat);
    spellShamsaGroup.add(shamsaRing);
    for (let sp = 0; sp < 8; sp++) {
      const sa = (sp * Math.PI * 2) / 8;
      const ray = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), spellShamsaMat);
      ray.scale.set(0.65, 2.2, 0.4);
      ray.position.set(Math.cos(sa) * 1.15, Math.sin(sa) * 1.15, 0);
      ray.rotation.z = sa - Math.PI / 2;
      spellShamsaGroup.add(ray);
    }
    spellBreakGroup.add(spellShamsaGroup);

    const SPELL_PARTICLE_COUNT = 320;
    const spellPositions = new Float32Array(SPELL_PARTICLE_COUNT * 3);
    const spellVelocities = new Float32Array(SPELL_PARTICLE_COUNT * 3);
    const spellColors = new Float32Array(SPELL_PARTICLE_COUNT * 3);
    const spellMeta = new Float32Array(SPELL_PARTICLE_COUNT * 3); // [angle, radius, heightOffset]
    const goldPalette = ['#fff6cc', '#ffd24c', '#ff9e2c', '#f4c03c'];
    const _spellTmpColor = new THREE.Color();
    for (let i = 0; i < SPELL_PARTICLE_COUNT; i++) {
      spellPositions[i * 3 + 1] = -999;
      _spellTmpColor.set(goldPalette[i % goldPalette.length]);
      spellColors[i * 3] = _spellTmpColor.r;
      spellColors[i * 3 + 1] = _spellTmpColor.g;
      spellColors[i * 3 + 2] = _spellTmpColor.b;
    }
    const spellGeo = new THREE.BufferGeometry();
    const spellPosAttr = new THREE.BufferAttribute(spellPositions, 3);
    spellPosAttr.setUsage(THREE.DynamicDrawUsage);
    const spellColAttr = new THREE.BufferAttribute(spellColors, 3);
    spellColAttr.setUsage(THREE.DynamicDrawUsage);
    spellGeo.setAttribute('position', spellPosAttr);
    spellGeo.setAttribute('color', spellColAttr);
    const spellMat = new THREE.PointsMaterial({
      size: 0.28,
      map: particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const spellParticles = new THREE.Points(spellGeo, spellMat);
    spellParticles.frustumCulled = false;
    spellBreakGroup.add(spellParticles);

    let spellBreakActive = false;
    let spellBreakElapsed = 0;
    triggerSpellBreakRef.current = () => {
      spellBreakActive = true;
      spellBreakElapsed = 0;
      spellBreakGroup.visible = true;
      spellRingOuter.scale.setScalar(0.35);
      spellRingInner.scale.setScalar(0.4);
      spellShamsaGroup.scale.setScalar(0.5);

      for (let i = 0; i < SPELL_PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        if (i < 160) {
          // Ascending golden spiral vortex particles around center & nodes
          const anch = i % 3 === 0 && nodes.length > 0 ? nodes[i % nodes.length] : { x: 0, z: -1.6 };
          const ang = (i * 2.39996) % (Math.PI * 2);
          const rad = 0.45 + (i % 7) * 0.28;
          const h0 = 0.18 + ((i * 19) % 100) * 0.015;
          spellMeta[i3] = ang;
          spellMeta[i3 + 1] = rad;
          spellMeta[i3 + 2] = anch.x;
          spellVelocities[i3] = 2.6 + (i % 5) * 0.45; // angular speed
          spellVelocities[i3 + 1] = 1.65 + (i % 6) * 0.35; // upward rise speed
          spellVelocities[i3 + 2] = anch.z;
          spellPositions[i3] = anch.x + Math.cos(ang) * rad;
          spellPositions[i3 + 1] = h0;
          spellPositions[i3 + 2] = anch.z + Math.sin(ang) * rad;
        } else {
          // Radial golden shatter sparks erupting from North Gate seal & central threshold
          const fromGate = i % 2 === 0;
          const ox = 0;
          const oy = fromGate ? 2.35 : 0.85;
          const oz = fromGate ? -5.8 : 0.0;
          const theta = Math.random() * Math.PI * 2;
          const phi = (Math.random() - 0.35) * Math.PI * 0.75;
          const spd = 2.6 + Math.random() * 4.8;
          spellPositions[i3] = ox + (Math.random() - 0.5) * 0.5;
          spellPositions[i3 + 1] = oy + (Math.random() - 0.5) * 0.5;
          spellPositions[i3 + 2] = oz + (Math.random() - 0.5) * 0.5;
          spellVelocities[i3] = Math.cos(theta) * Math.cos(phi) * spd;
          spellVelocities[i3 + 1] = Math.sin(phi) * spd + 1.4;
          spellVelocities[i3 + 2] = Math.sin(theta) * Math.cos(phi) * spd;
          spellMeta[i3] = 0;
        }
      }
      spellPosAttr.needsUpdate = true;
    };

    // 8. Hero 3D Third-Person Character Rig
    const heroRig = build3DCharacter('arsham', equippedSwordStyle, false, undefined, undefined, customHero);
    heroRig.root.position.set(0, 0, 4.6);
    heroRig.root.rotation.y = Math.PI;
    scene.add(heroRig.root);

    const contactShadowTex = createContactShadowTexture();
    const heroShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false })
    );
    heroShadow.rotation.x = -Math.PI / 2;
    heroShadow.position.set(0, 0.018, 4.6);
    scene.add(heroShadow);

    // Sculpted Interactive Puzzle Nodes & Floor Couplings
    const nodeVisuals: PuzzleNodeVisual[] = nodes.map((nd) => {
      const nv = buildPuzzleNodeSculpture({
        id: nd.id,
        x: nd.x,
        z: nd.z,
        mechanic: puzzleDef.mechanic,
        biomeAccent: puzzleDef.biomeTheme.accent,
        stoneMat,
        goldMat,
        isSoftwareGl,
      });
      scene.add(nv.group);
      return nv;
    });

    const floorCouplings = buildPuzzleFloorCouplings(
      puzzleDef.mechanic,
      nodes,
      puzzleDef.biomeTheme.accent
    );
    scene.add(floorCouplings.group);

    // Special Mirror Puzzle Sun Emitter Astrolabe + Optical Gate Prism + Volumetric Beams
    let mirrorRig: MirrorBeamHandles | null = null;
    if (puzzleDef.mechanic === 'mirrors') {
      mirrorRig = buildMirrorOpticsRig(stoneMat, goldMat, isSoftwareGl);
      scene.add(mirrorRig.group);
    }

    // Orbit drag + Wheel Zoom + Raycast tap/click
    let camYaw = 0; // behind player looking North (-Z)
    let camPitch = 0.42;
    let camDistTarget = 5.4;
    let camDistSmooth = 5.4;
    let dragging = false;
    let dragDist = 0;
    let lastPtrX = 0;
    let lastPtrY = 0;
    const raycaster = new THREE.Raycaster();
    const ptrNdc = new THREE.Vector2();
    const hitboxes = nodeVisuals.map((v) => v.hitbox);

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      dragDist = 0;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      dragDist += Math.abs(dx) + Math.abs(dy);
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      camYaw -= dx * 0.0065;
      camPitch = Math.max(0.16, Math.min(0.95, camPitch + dy * 0.0045));
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (dragDist < 10) {
        const rect = renderer.domElement.getBoundingClientRect();
        ptrNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        ptrNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(ptrNdc, camera);
        const hits = raycaster.intersectObjects(hitboxes, false);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.nodeId as number;
          const nd = nodes[hitId];
          if (nd) {
            const d = Math.hypot(heroRig.root.position.x - nd.x, heroRig.root.position.z - nd.z);
            if (d < 3.0) {
              applyInteraction(hitId);
            } else {
              setStatusFeedback(
                langRef.current === 'en'
                  ? 'Move closer to this pedestal first, then press [E].'
                  : 'ابتدا با کلیدهای حرکت به این ستون نزدیک شو و سپس [E] بزن.'
              );
            }
          }
        }
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camDistTarget = Math.max(3.6, Math.min(8.2, camDistTarget + e.deltaY * 0.004));
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let isGlLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      isGlLost = true;
      setContextLost(true);
    };
    const onContextRestored = () => {
      isGlLost = false;
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const syncRendererSize = (rawW: number, rawH: number) => {
      const w = Math.max(240, Math.floor(rawW));
      const h = Math.max(200, Math.floor(rawH));
      const aspect = Math.max(0.35, w / h);
      camera.aspect = aspect;
      camera.fov = aspect < 1.0 ? THREE.MathUtils.clamp(48 / Math.pow(aspect, 0.36), 48, 68) : 48;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
      bloomPass?.resolution.set(w, h);
    };

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        syncRendererSize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    ro.observe(container);

    const onWindowResize = () => {
      syncRendererSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    };
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('orientationchange', onWindowResize);

    const glCtx = renderer.getContext() as WebGL2RenderingContext;
    const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && glCtx instanceof WebGL2RenderingContext;
    let rafId = 0;
    let disposed = false;
    let lastClock = performance.now();
    let px = 0;
    let pz = 4.6;
    let heroYaw = Math.PI;
    let camSmoothX = 0;
    let camSmoothY = 3.2;
    let camSmoothZ = 9.0;
    let lookSmoothX = 0;
    let lookSmoothY = 1.1;
    let lookSmoothZ = 3.0;
    let walkTime = 0;
    let lastStepHalfCycle = -1;
    let reportedNear: number | null = null;

    const afterDraw = (done: () => void) => {
      if (!isSoftwareGl || !isWebGL2) {
        done();
        return;
      }
      const sync = glCtx.fenceSync(glCtx.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        done();
        return;
      }
      glCtx.flush();
      const start = performance.now();
      const poll = () => {
        if (disposed) {
          glCtx.deleteSync(sync);
          return;
        }
        const status = glCtx.clientWaitSync(sync, 0, 0);
        if (
          status === glCtx.ALREADY_SIGNALED ||
          status === glCtx.CONDITION_SATISFIED ||
          performance.now() - start > 80
        ) {
          glCtx.deleteSync(sync);
          done();
        } else {
          setTimeout(poll, 4);
        }
      };
      poll();
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastClock) / 1000));
      lastClock = now;
      const tSec = now * 0.001;

      const k = keysRef.current;
      const forward = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
      const strafe = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
      const moving = forward !== 0 || strafe !== 0;

      if (moving && !puzzleStateRef.current.solved) {
        // Camera forward on XZ plane is (-sin(camYaw), -cos(camYaw)); right is (cos(camYaw), -sin(camYaw))
        const fx = -Math.sin(camYaw);
        const fz = -Math.cos(camYaw);
        const rx = Math.cos(camYaw);
        const rz = -Math.sin(camYaw);
        let vx = fx * forward + rx * strafe;
        let vz = fz * forward + rz * strafe;
        const len = Math.hypot(vx, vz) || 1;
        vx /= len;
        vz /= len;

        const speed = 4.5;
        px += vx * speed * dt;
        pz += vz * speed * dt;

        // Clamp within sanctuary circle
        const rad = Math.hypot(px, pz);
        if (rad > 6.1) {
          px = (px / rad) * 6.1;
          pz = (pz / rad) * 6.1;
        }

        // Solid collision pushout from puzzle pedestals
        for (const nd of nodes) {
          const dx = px - nd.x;
          const dz = pz - nd.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.88 && d > 0.001) {
            px = nd.x + (dx / d) * 0.88;
            pz = nd.z + (dz / d) * 0.88;
          }
        }

        const targetYaw = Math.atan2(vx, vz);
        const rawDiff = targetYaw - heroYaw;
        const diff = Number.isFinite(rawDiff) ? Math.atan2(Math.sin(rawDiff), Math.cos(rawDiff)) : 0;
        heroYaw += diff * Math.min(1, dt * 12);
        walkTime += dt * 7.8;
        const stepHalfCycle = Math.floor(walkTime / Math.PI);
        if (stepHalfCycle !== lastStepHalfCycle) {
          lastStepHalfCycle = stepHalfCycle;
          soundEngine.sfx(
            levelIndex === 3 ? 'step_ice' : levelIndex === 2 ? 'step_sand' : 'step_stone'
          );
        }
      }

      heroRig.root.position.set(px, 0, pz);
      heroRig.root.rotation.y = heroYaw;
      heroShadow.position.set(px, 0.018, pz);
      animate3DModel(
        heroRig,
        puzzleStateRef.current.solved ? 'combat' : moving ? 'walk' : 'idle',
        moving ? walkTime : tSec,
        0
      );

      // Nearest interactive pedestal check
      let bestId: number | null = null;
      let bestDist = 2.35;
      for (const nd of nodes) {
        const d = Math.hypot(px - nd.x, pz - nd.z);
        if (d < bestDist) {
          bestDist = d;
          bestId = nd.id;
        }
      }
      if (bestId !== reportedNear) {
        reportedNear = bestId;
        setNearbyNodeId(bestId);
      }

      if (interactQueuedRef.current) {
        interactQueuedRef.current = false;
        if (bestId !== null) {
          applyInteraction(bestId);
        }
      }

      // Sync visual states of sculpted pedestals
      const st = puzzleStateRef.current;
      for (let i = 0; i < nodeVisuals.length; i++) {
        const nv = nodeVisuals[i];
        const isNear = bestId === nv.id;
        nv.ringMat.emissiveIntensity = isNear ? 0.82 : 0.18;
        nv.ringMat.color.set(isNear ? '#ffffff' : puzzleDef.biomeTheme.accent);

        if (puzzleDef.mechanic === 'braziers') {
          const lit = st.braziers[i];
          nv.orbMat.color.set(lit ? '#ffae38' : '#4a435a');
          nv.orbMat.emissive.set(lit ? '#ff5c18' : '#000000');
          nv.orbMat.emissiveIntensity = lit ? 1.1 : 0;
          if (nv.emberMat) {
            nv.emberMat.emissiveIntensity = lit ? 1.15 : 0.16;
          }
          if (nv.flame) {
            nv.flame.group.visible = lit;
            if (lit) {
              animateFlameHandle(nv.flame, tSec, i * 2.1, 1.08);
            }
          }
        } else if (puzzleDef.mechanic === 'sequence') {
          const lit = i < st.sequenceStep;
          nv.orbMat.color.set(lit ? '#5be8a8' : '#536958');
          nv.orbMat.emissive.set(lit ? '#4fe0a0' : '#0d1f16');
          nv.orbMat.emissiveIntensity = lit ? 0.92 : 0.14;
          nv.rotator.rotation.y = tSec * (lit ? 1.7 : 0.45);
          nv.rotator.position.y = 1.46 + Math.sin(tSec * 2.6 + i) * 0.04;
        } else if (puzzleDef.mechanic === 'mirrors') {
          const dir = st.mirrors[i];
          const targetRotY = -dir * (Math.PI * 0.5);
          nv.rotator.rotation.y = THREE.MathUtils.damp(nv.rotator.rotation.y, targetRotY, 10, dt);
          nv.orbMat.color.set('#ffe4a8');
          nv.orbMat.emissive.set('#ffbe3d');
          nv.orbMat.emissiveIntensity = st.solved ? 0.85 : 0.34;
        } else if (puzzleDef.mechanic === 'ice_toggle') {
          const lit = st.iceLit[i];
          nv.orbMat.color.set(lit ? '#9be8ff' : '#32435e');
          nv.orbMat.emissive.set(lit ? '#39c6ff' : '#09182c');
          nv.orbMat.emissiveIntensity = lit ? 0.96 : 0.1;
          nv.rotator.rotation.y = tSec * (lit ? 1.4 : 0.25);
          if (nv.gyroOuter) {
            nv.gyroOuter.rotation.z = tSec * (lit ? 1.8 : 0.35);
          }
        } else if (puzzleDef.mechanic === 'linked_rings') {
          const dir = st.linkedDirs[i];
          const targetRotY = -dir * (Math.PI * 0.5);
          nv.rotator.rotation.y = THREE.MathUtils.damp(nv.rotator.rotation.y, targetRotY, 10, dt);
          if (nv.gear) {
            nv.gear.rotation.y = nv.rotator.rotation.y * 1.5;
          }
          const aligned = dir === 0;
          nv.orbMat.color.set(aligned ? '#f2ba58' : '#703834');
          nv.orbMat.emissive.set(aligned ? '#ff6f3c' : '#2e0c0a');
          nv.orbMat.emissiveIntensity = aligned ? 0.68 : 0.16;
          if (nv.dragonEyeMat) {
            nv.dragonEyeMat.emissiveIntensity = aligned ? 1.25 : 0.42;
          }
        } else if (puzzleDef.mechanic === 'elements') {
          const activeEl = st.elements[i];
          const el = ELEMENT_META[activeEl];
          const matched = activeEl === i;
          if (nv.emblemGroups) {
            for (let k = 0; k < nv.emblemGroups.length; k++) {
              nv.emblemGroups[k].visible = k === activeEl;
            }
          }
          nv.orbMat.color.set(el.color);
          nv.orbMat.emissive.set(el.emissive);
          nv.orbMat.emissiveIntensity = matched ? 0.96 : 0.4;
          nv.rotator.rotation.y = tSec * (matched ? 1.8 : 0.65);
        } else if (puzzleDef.mechanic === 'heptagon') {
          const lit = st.heptagon[i];
          nv.orbMat.color.set(lit ? '#e5b2ff' : '#3a2754');
          nv.orbMat.emissive.set(lit ? '#c25bff' : '#120820');
          nv.orbMat.emissiveIntensity = lit ? 0.96 : 0.12;
          nv.rotator.rotation.y = tSec * (lit ? 1.5 : 0.3);
          if (nv.gyroOuter) {
            nv.gyroOuter.rotation.x = tSec * (lit ? 1.4 : 0.25);
            nv.gyroOuter.rotation.y = tSec * 0.6;
          }
          if (nv.gyroInner) {
            nv.gyroInner.rotation.y = -tSec * (lit ? 1.9 : 0.35);
          }
        }
      }

      // Sync floor coupling conduit glow (Linked Rings & Heptagon)
      for (let l = 0; l < floorCouplings.links.length; l++) {
        const link = floorCouplings.links[l];
        const [aIdx, bIdx] = link.nodeIndices;
        let active = false;
        if (puzzleDef.mechanic === 'linked_rings') {
          active = st.linkedDirs[aIdx] === 0 && st.linkedDirs[bIdx] === 0;
        } else if (puzzleDef.mechanic === 'heptagon') {
          active = st.heptagon[aIdx] && st.heptagon[bIdx];
        }
        link.mat.emissiveIntensity = active ? 1.05 : 0.2 + Math.sin(tSec * 2.5 + l) * 0.06;
      }

      if (mirrorRig) {
        const b01On = st.mirrors[0] === 1;
        const b12On = b01On && st.mirrors[1] === 0;
        const b2pOn = b12On && st.mirrors[2] === 3;
        mirrorRig.segments.b01.core.visible = b01On;
        mirrorRig.segments.b01.halo.visible = b01On;
        mirrorRig.segments.b12.core.visible = b12On;
        mirrorRig.segments.b12.halo.visible = b12On;
        mirrorRig.segments.b2p.core.visible = b2pOn;
        mirrorRig.segments.b2p.halo.visible = b2pOn;
        mirrorRig.segments.gate.core.visible = b2pOn;
        mirrorRig.segments.gate.halo.visible = b2pOn;

        mirrorRig.emitterOuterRing.rotation.z = tSec * 0.9;
        mirrorRig.emitterInnerRing.rotation.y = -tSec * 1.25;
        mirrorRig.prismProngs.rotation.y = tSec * 0.55;
        mirrorRig.prismLens.rotation.y = -tSec * 0.9;
        const haloPulse = 1 + Math.sin(tSec * 7.5) * 0.14;
        mirrorRig.segments.emitter.halo.scale.set(haloPulse, 1, haloPulse);
        mirrorRig.segments.b01.halo.scale.set(haloPulse, 1, haloPulse);
        mirrorRig.segments.b12.halo.scale.set(haloPulse, 1, haloPulse);
        mirrorRig.segments.b2p.halo.scale.set(haloPulse, 1, haloPulse);
        mirrorRig.segments.gate.halo.scale.set(haloPulse, 1, haloPulse);
      }

      // Animate Celestial Sky, Mountain Horizon, Steles, Astrolabe Canopy & Chiaroscuro Spell-Break
      persianBackdrop.update(tSec, dt);
      if (biomeEnv.magmaMat) {
        biomeEnv.magmaMat.emissiveIntensity = 0.88 + Math.sin(tSec * 2.8) * 0.14;
      }
      if (biomeEnv.runeEmissiveMat) {
        biomeEnv.runeEmissiveMat.emissiveIntensity =
          (st.solved ? 0.78 : 0.42) + Math.sin(tSec * 1.8) * 0.08;
      }
      if (biomeEnv.astrolabeRings) {
        for (let rIdx = 0; rIdx < biomeEnv.astrolabeRings.length; rIdx++) {
          const ring = biomeEnv.astrolabeRings[rIdx];
          ring.rotation.z += dt * (0.18 + rIdx * 0.11) * (rIdx % 2 === 0 ? 1 : -1);
        }
      }

      for (let i = 0; i < brazierFlames.length; i++) {
        animateFlameHandle(brazierFlames[i], tSec, i * 1.8, 1.0);
      }
      activeNodeLightIntensity = THREE.MathUtils.damp(activeNodeLightIntensity, 0, 6.0, dt);
      activeNodeLight.intensity = activeNodeLightIntensity;

      // Chiaroscuro ("سایه‌روشن") Spell-Break Lighting & Golden Particle Choreography
      let targetHemi = 0.34;
      let targetKey = 1.05;
      let targetRim = 0.52;
      let targetFog = baseFogDensity;
      let targetBloom = 0.03;
      let targetSpellLight = 0;

      if (spellBreakActive) {
        spellBreakElapsed += dt;
        const et = spellBreakElapsed;
        if (et < 0.45) {
          // Deep shadow contraction around golden core
          const p = et / 0.45;
          targetHemi = THREE.MathUtils.lerp(0.34, 0.08, p);
          targetKey = THREE.MathUtils.lerp(1.05, 0.32, p);
          targetRim = THREE.MathUtils.lerp(0.52, 0.18, p);
          targetFog = THREE.MathUtils.lerp(baseFogDensity, 0.024, p);
          targetBloom = THREE.MathUtils.lerp(0.03, 0.18, p);
          targetSpellLight = THREE.MathUtils.lerp(0, 3.2, p);
          spellBreakLight.position.set(0, 2.2, -1.8);
        } else if (et < 1.45) {
          // Climax: radiant golden burst cutting through dark shadows
          const p = (et - 0.45) / 1.0;
          targetHemi = THREE.MathUtils.lerp(0.08, 0.28, p);
          targetKey = THREE.MathUtils.lerp(0.32, 0.98, p);
          targetRim = THREE.MathUtils.lerp(0.18, 0.62, p);
          targetFog = THREE.MathUtils.lerp(0.024, 0.012, p);
          targetBloom = 0.24 - p * 0.1;
          targetSpellLight = 3.8 * Math.sin(p * Math.PI * 0.85 + 0.2);
          spellBreakLight.position.set(0, 2.5, THREE.MathUtils.lerp(-1.8, -5.4, p));
        } else {
          // Dawn liberation settle
          const p = Math.min(1, (et - 1.45) / 1.5);
          targetHemi = THREE.MathUtils.lerp(0.28, 0.38, p);
          targetKey = THREE.MathUtils.lerp(0.98, 1.12, p);
          targetRim = THREE.MathUtils.lerp(0.62, 0.58, p);
          targetFog = THREE.MathUtils.lerp(0.012, 0.01, p);
          targetBloom = THREE.MathUtils.lerp(0.14, 0.04, p);
          targetSpellLight = THREE.MathUtils.lerp(1.3, 0.65, p);
        }

        const ringP = Math.min(1, et / 1.85);
        spellRingOuter.scale.setScalar(0.4 + ringP * 8.2);
        spellRingOuterMat.opacity = Math.max(0, (1 - ringP) * 0.85);

        const innerP = Math.min(1, Math.max(0, (et - 0.15) / 1.6));
        spellRingInner.scale.setScalar(0.4 + innerP * 6.8);
        spellRingInner.rotation.z = et * 1.8;
        spellRingInnerMat.opacity = innerP > 0 ? Math.max(0, (1 - innerP) * 0.82) : 0;

        const shamsaP = Math.min(1, et / 2.2);
        spellShamsaGroup.rotation.z = et * 2.4;
        spellShamsaGroup.scale.setScalar(0.65 + shamsaP * 2.8);
        spellShamsaMat.opacity = shamsaP < 0.25 ? (shamsaP / 0.25) * 0.9 : Math.max(0, (1 - (shamsaP - 0.25) / 0.75) * 0.9);

        const sArr = spellPosAttr.array as Float32Array;
        const sFade = et > 2.2 ? Math.max(0.15, 1 - (et - 2.2) / 0.9) : 1;
        spellMat.opacity = 0.94 * sFade;
        for (let i = 0; i < SPELL_PARTICLE_COUNT; i++) {
          const i3 = i * 3;
          if (i < 160) {
            spellMeta[i3] += spellVelocities[i3] * dt;
            const ang = spellMeta[i3];
            const rad = spellMeta[i3 + 1] + et * 0.42;
            const anchX = spellMeta[i3 + 2];
            const anchZ = spellVelocities[i3 + 2];
            sArr[i3] = anchX + Math.cos(ang) * rad;
            sArr[i3 + 1] += spellVelocities[i3 + 1] * dt;
            sArr[i3 + 2] = anchZ + Math.sin(ang) * rad;
          } else {
            spellVelocities[i3 + 1] -= dt * 1.35;
            sArr[i3] += spellVelocities[i3] * dt;
            sArr[i3 + 1] += spellVelocities[i3 + 1] * dt;
            sArr[i3 + 2] += spellVelocities[i3 + 2] * dt;
            if (sArr[i3 + 1] < 0.08) {
              sArr[i3 + 1] = 0.08;
              spellVelocities[i3 + 1] = Math.abs(spellVelocities[i3 + 1]) * 0.35;
              spellVelocities[i3] *= 0.85;
              spellVelocities[i3 + 2] *= 0.85;
            }
          }
        }
        spellPosAttr.needsUpdate = true;
      }

      hemi.intensity = THREE.MathUtils.damp(hemi.intensity, targetHemi, 6.5, dt);
      keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, targetKey, 6.5, dt);
      rimLight.intensity = THREE.MathUtils.damp(rimLight.intensity, targetRim, 6.5, dt);
      sceneFog.density = THREE.MathUtils.damp(sceneFog.density, targetFog, 6.0, dt);
      spellBreakLight.intensity = THREE.MathUtils.damp(spellBreakLight.intensity, targetSpellLight, 7.0, dt);
      if (bloomPass) {
        bloomPass.strength = THREE.MathUtils.damp(bloomPass.strength, targetBloom, 5.5, dt);
      }

      // Layer 1: Ambient biome particles (biome-specific drift motion)
      const posArr = particlePosAttr.array as Float32Array;
      const isSnow = levelIndex === 3;
      const isSand = levelIndex === 2;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const idx3 = i * 3;
        if (isSnow) {
          posArr[idx3 + 1] -= dt * (0.45 + (i % 4) * 0.12);
          posArr[idx3] += Math.sin(tSec * 1.2 + particlePhases[i]) * dt * 0.35;
          if (posArr[idx3 + 1] < 0.15) posArr[idx3 + 1] = 6.8;
        } else if (isSand) {
          posArr[idx3] += dt * (1.15 + (i % 4) * 0.22);
          posArr[idx3 + 1] += Math.sin(tSec * 2.0 + particlePhases[i]) * dt * 0.12;
          if (posArr[idx3] > 9.5) posArr[idx3] = -9.5;
        } else {
          posArr[idx3 + 1] += dt * (0.28 + (i % 5) * 0.06);
          posArr[idx3] += Math.sin(tSec * 0.9 + particlePhases[i]) * dt * 0.2;
          if (posArr[idx3 + 1] > 6.8) posArr[idx3 + 1] = 0.2;
        }
      }
      particlePosAttr.needsUpdate = true;

      // Layer 2: Rising mystical rune sparkles around perimeter steles & pedestals
      const runePosArr = runeSparkAttr.array as Float32Array;
      for (let i = 0; i < RUNE_SPARKLE_COUNT; i++) {
        const idx3 = i * 3;
        runePosArr[idx3 + 1] += dt * (0.42 + (i % 3) * 0.14);
        runePosArr[idx3] =
          runeSparkAnchors[idx3] + Math.sin(tSec * 1.8 + runeSparkPhases[i]) * 0.24;
        runePosArr[idx3 + 2] =
          runeSparkAnchors[idx3 + 2] + Math.cos(tSec * 1.6 + runeSparkPhases[i]) * 0.24;
        if (runePosArr[idx3 + 1] > 3.4) {
          runePosArr[idx3 + 1] = 0.25;
        }
      }
      runeSparkAttr.needsUpdate = true;

      // Layer 3: Pooled interactive burst sparks
      const burstArr = burstPosAttr.array as Float32Array;
      const bColArr = burstColAttr.array as Float32Array;
      let anyBurstMoved = false;
      for (let i = 0; i < BURST_COUNT; i++) {
        if (burstLife[i] <= 0) continue;
        anyBurstMoved = true;
        burstLife[i] -= dt;
        const idx3 = i * 3;
        if (burstLife[i] <= 0) {
          burstArr[idx3 + 1] = -999;
          continue;
        }
        burstVelocities[idx3 + 1] -= dt * 2.2;
        burstArr[idx3] += burstVelocities[idx3] * dt;
        burstArr[idx3 + 1] += burstVelocities[idx3 + 1] * dt;
        burstArr[idx3 + 2] += burstVelocities[idx3 + 2] * dt;
        const fade = Math.max(0.05, burstLife[i] / burstMaxLife[i]);
        bColArr[idx3] *= fade > 0.92 ? 1 : 0.985;
        bColArr[idx3 + 1] *= fade > 0.92 ? 1 : 0.985;
        bColArr[idx3 + 2] *= fade > 0.92 ? 1 : 0.985;
      }
      if (anyBurstMoved) {
        burstPosAttr.needsUpdate = true;
        burstColAttr.needsUpdate = true;
      }

      // Gate Portal flourish & counter-rotating rune rings + Mandala Shader
      gateRuneOuter.rotation.z = tSec * (st.solved ? 1.55 : 0.38);
      gateRuneInner.rotation.z = -tSec * (st.solved ? 2.25 : 0.58);
      portalShaderMat.uniforms.uTime.value = tSec;
      portalShaderMat.uniforms.uSolved.value = THREE.MathUtils.damp(
        portalShaderMat.uniforms.uSolved.value,
        st.solved ? 1.0 : 0.0,
        4.5,
        dt
      );

      // Damped 3rd-person chase camera with smooth scroll zoom & portrait framing compensation
      const portraitPull = camera.aspect < 0.85 ? 1.15 : 0;
      const targetDist = (st.solved ? 4.2 : camDistTarget) + portraitPull;
      camDistSmooth = THREE.MathUtils.damp(camDistSmooth, targetDist, 6, dt);
      const camTargetX = px + Math.sin(camYaw) * camDistSmooth * Math.cos(camPitch * 0.65);
      const camTargetZ = pz + Math.cos(camYaw) * camDistSmooth * Math.cos(camPitch * 0.65);
      const camTargetY = 1.65 + camDistSmooth * Math.sin(camPitch);

      camSmoothX = THREE.MathUtils.damp(camSmoothX, camTargetX, 7.5, dt);
      camSmoothY = THREE.MathUtils.damp(camSmoothY, camTargetY, 7.5, dt);
      camSmoothZ = THREE.MathUtils.damp(camSmoothZ, camTargetZ, 7.5, dt);
      camera.position.set(camSmoothX, camSmoothY, camSmoothZ);

      lookSmoothX = THREE.MathUtils.damp(lookSmoothX, px, 10, dt);
      lookSmoothY = THREE.MathUtils.damp(lookSmoothY, 1.32, 10, dt);
      lookSmoothZ = THREE.MathUtils.damp(lookSmoothZ, pz - Math.cos(camYaw) * 0.85, 10, dt);
      camera.lookAt(lookSmoothX, lookSmoothY, lookSmoothZ);

      if (!isGlLost) {
        if (composer) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }
      }

      afterDraw(() => {
        if (!disposed) rafId = requestAnimationFrame(tick);
      });
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      spawnBurstRef.current = null;
      pulseNodeLightRef.current = null;
      triggerSpellBreakRef.current = null;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', onWindowResize);
      window.removeEventListener('orientationchange', onWindowResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      disposeObject3D(heroRig.root);
      persianBackdrop.dispose();
      portalShaderMat.dispose();
      disposeObject3D(biomeEnv.group);
      for (const tex of biomeEnv.disposableTextures) tex.dispose();
      disposeObject3D(arenaDisc);
      disposeObject3D(outerPlinth);
      disposeObject3D(rimTrim);
      disposeObject3D(perimeterGroup);
      disposeObject3D(gateGroup);
      disposeObject3D(heroShadow);
      disposeObject3D(ambientParticles);
      disposeObject3D(runeSparkles);
      disposeObject3D(burstParticles);
      disposeObject3D(spellBreakGroup);
      disposeObject3D(floorCouplings.group);
      for (const nv of nodeVisuals) disposeObject3D(nv.group);
      if (mirrorRig) disposeObject3D(mirrorRig.group);
      floorTex.dispose();
      floorNormalTex.dispose();
      floorRoughnessTex.dispose();
      floorMetalnessTex.dispose();
      particleTex.dispose();
      contactShadowTex.dispose();
      envTarget.dispose();
      bloomPass?.dispose();
      outputPass?.dispose();
      composer?.dispose();
      disposeWebGLRendererSafely(renderer);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [applyInteraction, customHero, equippedSwordStyle, levelIndex, nodes, puzzleDef]);

  const holdKey = (code: string, down: boolean) => {
    keysRef.current[code] = down;
  };

  const nearbyNode = nearbyNodeId !== null ? nodes[nearbyNodeId] : null;
  const isShortViewport = vpSize.h <= 520;
  const isNarrowViewport = vpSize.w <= 640;

  return (
    <div dir={isEn ? 'ltr' : 'rtl'} className="game-viewport-wrapper fixed inset-0 z-40 h-dvh w-screen overflow-hidden">
      <div ref={mountRef} className="h-full w-full touch-none" />

      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0d0818] text-sm font-bold text-[#ffe27a]">
          {isEn ? 'Restoring 3D view...' : 'در حال بازیابی تصویر سه‌بعدی...'}
        </div>
      )}

      {/* Top safe-area header bar: Exit button is always pinned, prominent, and reachable */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 px-3 pt-2"
        style={{
          paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
          paddingLeft: 'max(0.65rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.65rem, env(safe-area-inset-right))',
        }}
      >
        <div className="pointer-events-auto min-w-0 max-w-[66%] rounded-xl border border-[#d9a441]/35 bg-[#120b22]/92 px-2.5 py-1.5 shadow-lg sm:max-w-md sm:px-3">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Compass className="h-3.5 w-3.5 shrink-0 text-[#7fe8ff] sm:h-4 sm:w-4" />
            <span className="truncate text-xs font-bold text-[#f6d98a] sm:text-sm">{puzzleDef.title}</span>
            {!isNarrowViewport && (
              <span className="shrink-0 rounded bg-[#251842] px-1.5 py-0.5 text-[10px] font-bold text-[#9ceeff]">
                {puzzleDef.difficultyLabel}
              </span>
            )}
          </div>
          {!isShortViewport && (
            <p className="mt-0.5 truncate text-[10px] text-[#d9cba8] sm:text-[11px]">{puzzleDef.subtitle}</p>
          )}
        </div>

        <button
          type="button"
          onClick={onExit}
          className="pointer-events-auto flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#f2c14e]/65 bg-[#23153f]/95 px-3 py-1.5 text-xs font-extrabold text-[#ffe49c] shadow-lg transition-colors hover:bg-[#33205a] active:scale-95"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          <span>{isEn ? 'Return to 2D' : 'بازگشت به دوبعدی'}</span>
        </button>
      </div>

      {/* Desktop Mouse Camera Guide (hidden on touch devices and short viewports) */}
      {!touchVisible && !isShortViewport && !isNarrowViewport && (
        <aside className="pointer-events-none absolute top-16 end-3 z-10 max-w-[185px] rounded-xl border border-[#d9a441]/30 bg-[#120b22]/90 px-2.5 py-2 text-[11px] leading-relaxed text-[#e7d7b4] shadow-lg">
          <div className="flex items-center gap-1.5 font-bold text-[#9ceeff]">
            <Mouse className="h-3.5 w-3.5 shrink-0" />
            <span>{isEn ? 'Camera View' : 'زاویهٔ دوربین'}</span>
          </div>
          <p className="mt-0.5 text-[10px] text-[#dfd1b2]">
            {isEn
              ? 'Drag with the mouse to orbit the camera, and scroll to zoom.'
              : 'با کشیدن ماوس زاویهٔ دوربین را بچرخانید و با چرخ ماوس زوم کنید.'}
          </p>
        </aside>
      )}

      {/* Solved Spell-Breaking Chiaroscuro Banner */}
      {puzzleState.solved && (
        <div
          className={`pointer-events-none absolute inset-x-0 z-20 flex flex-col items-center gap-1.5 px-3 ${
            isShortViewport ? 'top-13' : 'top-20'
          }`}
        >
          <div className="flex max-w-xl items-center gap-2 rounded-xl border border-[#ffd866]/70 bg-[#120b20]/95 px-3.5 py-2 text-xs font-bold text-[#ffeaa8] shadow-xl sm:px-4 sm:text-sm">
            <Sparkles className="h-4 w-4 shrink-0 text-[#ffd24c]" />
            <span>
              {isEn ? 'The spell is broken! ' : 'طلسم در هم شکست! '}
              {getLocalizedPuzzleSpellBreakNarration(lang)}
            </span>
          </div>
        </div>
      )}

      {/* Touch Directional Pad + Interact button: anchored cleanly with zero collision with bottom dock */}
      {touchVisible && !puzzleState.solved && (
        <div
          className={`pointer-events-none absolute inset-x-0 z-10 flex items-end justify-between px-3 ${
            isShortViewport ? 'bottom-12' : 'bottom-14'
          }`}
          style={{
            paddingLeft: 'max(0.65rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.65rem, env(safe-area-inset-right))',
          }}
        >
          <div
            dir="ltr"
            className={`pointer-events-auto grid grid-cols-3 rounded-xl border border-[#d9a441]/35 bg-[#120b22]/88 ${
              isShortViewport ? 'gap-1 p-1.5' : 'gap-1.5 p-2'
            }`}
          >
            <div />
            <button
              type="button"
              aria-label={isEn ? 'Move forward' : 'حرکت به جلو'}
              onPointerDown={() => holdKey('KeyW', true)}
              onPointerUp={() => holdKey('KeyW', false)}
              onPointerLeave={() => holdKey('KeyW', false)}
              onPointerCancel={() => holdKey('KeyW', false)}
              className={`${isShortViewport ? 'h-8 w-8' : 'h-10 w-10'} rounded-lg bg-[#251842] text-xs font-bold text-[#f6d98a] active:bg-[#3f2c6b]`}
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              aria-label={isEn ? 'Move left' : 'حرکت به چپ'}
              onPointerDown={() => holdKey('KeyA', true)}
              onPointerUp={() => holdKey('KeyA', false)}
              onPointerLeave={() => holdKey('KeyA', false)}
              onPointerCancel={() => holdKey('KeyA', false)}
              className={`${isShortViewport ? 'h-8 w-8' : 'h-10 w-10'} rounded-lg bg-[#251842] text-xs font-bold text-[#f6d98a] active:bg-[#3f2c6b]`}
            >
              ◀
            </button>
            <button
              type="button"
              aria-label={isEn ? 'Move backward' : 'حرکت به عقب'}
              onPointerDown={() => holdKey('KeyS', true)}
              onPointerUp={() => holdKey('KeyS', false)}
              onPointerLeave={() => holdKey('KeyS', false)}
              onPointerCancel={() => holdKey('KeyS', false)}
              className={`${isShortViewport ? 'h-8 w-8' : 'h-10 w-10'} rounded-lg bg-[#251842] text-xs font-bold text-[#f6d98a] active:bg-[#3f2c6b]`}
            >
              ▼
            </button>
            <button
              type="button"
              aria-label={isEn ? 'Move right' : 'حرکت به راست'}
              onPointerDown={() => holdKey('KeyD', true)}
              onPointerUp={() => holdKey('KeyD', false)}
              onPointerLeave={() => holdKey('KeyD', false)}
              onPointerCancel={() => holdKey('KeyD', false)}
              className={`${isShortViewport ? 'h-8 w-8' : 'h-10 w-10'} rounded-lg bg-[#251842] text-xs font-bold text-[#f6d98a] active:bg-[#3f2c6b]`}
            >
              ▶
            </button>
          </div>

          {nearbyNode && (
            <button
              type="button"
              onClick={() => applyInteraction(nearbyNode.id)}
              className={`pointer-events-auto max-w-[180px] rounded-xl border border-[#7fe8ff] bg-[#1a2944]/95 font-bold text-[#e6fbff] shadow-lg active:bg-[#273f69] ${
                isShortViewport ? 'px-3 py-2 text-[11px]' : 'px-4 py-3 text-xs'
              }`}
            >
              {isEn ? `Interact: ${nearbyNode.label}` : `تعامل: ${nearbyNode.label}`}
            </button>
          )}
        </div>
      )}

      {/* Single Collapsible Bottom HUD Dock (compact & safe-area aware) */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center px-2.5 pb-2"
        style={{
          paddingBottom: 'max(0.4rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(0.6rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.6rem, env(safe-area-inset-right))',
        }}
      >
        {nearbyNode && !touchVisible && !puzzleState.solved && (
          <button
            type="button"
            onClick={() => applyInteraction(nearbyNode.id)}
            className="pointer-events-auto mb-1.5 rounded-lg border border-[#7fe8ff] bg-[#16233b] px-3.5 py-1 text-xs font-bold text-[#e8fbff] shadow-md hover:bg-[#23375c]"
          >
            {isEn
              ? `[E] or [Space] Interact with ${nearbyNode.label}`
              : `[E] یا [Space] تعامل با ${nearbyNode.label}`}
          </button>
        )}

        <div className="pointer-events-auto w-full max-w-2xl rounded-xl border border-[#d9a441]/35 bg-[#120b22]/94 shadow-xl">
          <div className="flex items-center justify-between gap-2 px-2.5 py-1 sm:px-3 sm:py-1.5">
            <div className="min-w-0 flex-1 text-[11px] sm:text-xs">
              <span className="block truncate font-bold text-[#ffe27a]">
                {statusFeedback ||
                  (isEn
                    ? 'Approach the glowing pillars to solve the puzzle'
                    : 'به ستون‌های نورانی نزدیک شو و معما را بگشا')}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={resetPuzzle}
                className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-[#d9a441]/30 bg-[#22163b] px-2 py-0.5 text-[10px] font-bold text-[#f5e6c4] hover:bg-[#322156] sm:text-[11px]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{isEn ? 'Reset' : 'بازنشانی'}</span>
              </button>
              <button
                type="button"
                onClick={() => setDockOpen((prev) => !prev)}
                className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-[#d9a441]/30 bg-[#22163b] px-2 py-0.5 text-[10px] text-[#cbb894] hover:text-white sm:text-[11px]"
              >
                <span>{dockOpen ? (isEn ? 'Hide Guide' : 'بستن راهنما') : isEn ? 'Guide' : 'راهنما'}</span>
                {dockOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
              </button>
            </div>
          </div>

          {dockOpen && (
            <div className="max-h-[26dvh] overflow-y-auto border-t border-[#d9a441]/20 px-3 py-1.5 text-[11px] leading-relaxed text-[#dfd1b2]">
              <p>{puzzleDef.objectiveHint}</p>
              <p className="mt-0.5 text-[#9ceeff]">
                {touchVisible
                  ? isEn
                    ? 'Move with the touch pad, drag the screen to rotate the camera, and tap Interact near a pillar.'
                    : 'با پد لمسی حرکت کنید، با کشیدن صفحه زاویهٔ دوربین را بچرخانید و با دکمهٔ «تعامل» ستون‌ها را فعال کنید.'
                  : puzzleDef.controlHint}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
