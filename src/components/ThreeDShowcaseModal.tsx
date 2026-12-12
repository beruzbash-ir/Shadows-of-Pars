import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ChevronDown, ChevronUp, Hammer, Mouse, RotateCcw, X } from 'lucide-react';
import { CHARACTERS } from '../game/characters';
import { KHAN_TILE_BLUEPRINTS } from '../game/panoramas';
import {
  buildPersian3DBackground,
  type Persian3DBackgroundHandle,
  type ShowcaseLightingPreset,
} from '../game/threeBackgrounds';
import {
  animate3DModel,
  build3DBow,
  build3DCharacter,
  build3DMace,
  build3DSword,
  disposeObject3D,
  getPersianMarblePBR,
  type AnimatedRigRefs,
} from '../game/threeModels';
import type { CharacterId, CustomHeroProfile, SwordStyleId } from '../game/types';
import {
  BOW_TIERS,
  MACE_TIERS,
  WEAPON_TIERS,
  getBowTierByLevel,
  getMaceTierByLevel,
  getTierByLevel,
} from '../game/weapons';
import {
  detectSoftwareWebGL,
  disposeWebGLRendererSafely,
  getSafe3DPixelRatio,
} from '../utils/webglDetect';
import {
  formatNumber,
  getLocalizedBowTier,
  getLocalizedCharacter,
  getLocalizedMaceTier,
  getLocalizedTileBlueprint,
  getLocalizedWeaponTier,
  useLanguage,
} from '../i18n';

export type ShowcaseMode = 'characters' | 'weapons';
export type WeaponShowcaseKind = 'sword' | 'mace' | 'bow';

interface ThreeDShowcaseModalProps {
  open: boolean;
  initialMode?: ShowcaseMode;
  currentLevel?: number;
  weaponTier: number;
  maceTier?: number;
  bowTier?: number;
  equippedSwordStyle: SwordStyleId;
  customHero?: CustomHeroProfile | null;
  onOpenCustomHero?: () => void;
  onOpenForge: () => void;
  onClose: () => void;
}

type LightingPreset = ShowcaseLightingPreset;

const SHOWCASE_CHARACTERS: CharacterId[] = [
  'arsham',
  'mobed',
  'gordafarid',
  'mehrnaz',
  'qaren',
  'simorgh',
  'div',
  'haman',
  'aqrab',
  'bahman',
  'zahhak',
  'sepahbod',
  'ahriman',
];

const LIGHTING_CONFIGS: Record<
  LightingPreset,
  {
    label: string;
    labelEn: string;
    bg: string;
    fog: string;
    key: string;
    sky: string;
    ground: string;
    rim: string;
  }
> = {
  dawn: {
    label: 'طلوع پارسه',
    labelEn: 'Parsa Dawn',
    bg: '#1c1230',
    fog: '#1e1435',
    key: '#ffe3a8',
    sky: '#b5d4ff',
    ground: '#2d1c3d',
    rim: '#ffbe6b',
  },
  night: {
    label: 'شب هگمتانه',
    labelEn: 'Ecbatana Night',
    bg: '#0c0818',
    fog: '#0e091b',
    key: '#cfe2ff',
    sky: '#5b72c9',
    ground: '#160d28',
    rim: '#7fe8ff',
  },
  forge: {
    label: 'کوره دماوند',
    labelEn: 'Damavand Forge',
    bg: '#1e0e18',
    fog: '#24101a',
    key: '#ffb070',
    sky: '#ffd39b',
    ground: '#3a1414',
    rim: '#ff5e3a',
  },
};

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.68)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGoldDustTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,236,176,0.65)');
  g.addColorStop(1, 'rgba(255,236,176,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const ThreeDShowcaseModal: React.FC<ThreeDShowcaseModalProps> = ({
  open,
  initialMode = 'characters',
  currentLevel = 0,
  weaponTier,
  maceTier = 0,
  bowTier = 0,
  equippedSwordStyle,
  customHero = null,
  onOpenCustomHero,
  onOpenForge,
  onClose,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [mode, setMode] = useState<ShowcaseMode>(initialMode);
  const [selectedChar, setSelectedChar] = useState<CharacterId>('arsham');
  const [weaponKind, setWeaponKind] = useState<WeaponShowcaseKind>('sword');
  const [previewSwordLevel, setPreviewSwordLevel] = useState<number>(weaponTier);
  const [previewMaceTier, setPreviewMaceTier] = useState<number>(maceTier);
  const [previewBowTier, setPreviewBowTier] = useState<number>(bowTier);
  const [pose, setPose] = useState<'idle' | 'combat'>('idle');
  const [lightPreset, setLightPreset] = useState<LightingPreset>('dawn');
  const [bgKhanIndex, setBgKhanIndex] = useState<number>(currentLevel);
  const [explodeTarget, setExplodeTarget] = useState(0);
  const [vpSize, setVpSize] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined' ? { w: window.innerWidth, h: window.innerHeight } : { w: 1280, h: 720 }
  );
  const [dockOpen, setDockOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight > 540 : true
  );
  const [contextLost, setContextLost] = useState(false);

  const previewStyle: SwordStyleId = getTierByLevel(previewSwordLevel).styleId;

  // Refs read by Three.js render loop without recreating the WebGLRenderer
  const stateRef = useRef({
    pose,
    explodeTarget,
    resetRequested: false,
  });
  stateRef.current.pose = pose;
  stateRef.current.explodeTarget = explodeTarget;

  const sceneRefs = useRef<{
    scene: THREE.Scene;
    rig: AnimatedRigRefs | null;
    backdrop: Persian3DBackgroundHandle;
    keyLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    rimLight: THREE.DirectionalLight;
    bounceLight: THREE.PointLight;
    areaLight: THREE.RectAreaLight | null;
    controls: OrbitControls;
    camera: THREE.PerspectiveCamera;
  } | null>(null);

  useEffect(() => {
    const syncVp = () => {
      const w = Math.round(window.visualViewport?.width ?? window.innerWidth);
      const h = Math.round(window.visualViewport?.height ?? window.innerHeight);
      setVpSize({ w, h });
      if (h <= 500) {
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

  // Sync props when opened
  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setPreviewSwordLevel(weaponTier);
      setPreviewMaceTier(maceTier);
      setPreviewBowTier(bowTier);
      setBgKhanIndex(Math.max(0, Math.min(KHAN_TILE_BLUEPRINTS.length - 1, currentLevel)));
      setExplodeTarget(0);
      if (window.innerHeight <= 540) {
        setDockOpen(false);
      }
    }
  }, [open, initialMode, weaponTier, maceTier, bowTier, currentLevel]);

  // Keyboard shortcut 'H' to toggle bottom dock, Escape to close
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') {
        setDockOpen((prev) => !prev);
      } else if (e.code === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Main Three.js setup & teardown
  useEffect(() => {
    if (!open) return;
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
    renderer.toneMappingExposure = 0.88;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initLight = LIGHTING_CONFIGS.dawn;
    const backdrop = buildPersian3DBackground({
      levelIndex: bgKhanIndex,
      variant: 'showcase',
      lightingPreset: lightPreset,
      isSoftwareGl,
    });
    scene.add(backdrop.group);
    scene.background = backdrop.fogColor.clone();
    scene.fog = new THREE.FogExp2(backdrop.fogColor, backdrop.fogDensity);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.45;
    pmrem.dispose();

    const initAspect = Math.max(0.35, width / Math.max(1, height));
    const initFov = initAspect < 0.9 ? THREE.MathUtils.clamp(42 / Math.pow(initAspect, 0.32), 42, 60) : 42;
    const camera = new THREE.PerspectiveCamera(initFov, initAspect, 0.1, 90);
    camera.position.set(0.5, 1.8, 3.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 1.05, 0);
    controls.minDistance = 1.4;
    controls.maxDistance = 6.2;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.update();

    // Balanced 3-Point Studio + Rim + Pedestal Bounce Lighting Rig
    const keyLight = new THREE.DirectionalLight(initLight.key, 1.15);
    keyLight.position.set(2.8, 4.6, 3.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(initLight.sky, initLight.ground, 0.34);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(initLight.rim, 0.72);
    rimLight.position.set(-2.6, 2.9, -3.1);
    scene.add(rimLight);

    const bounceLight = new THREE.PointLight(initLight.rim, 0.48, 6, 1.8);
    bounceLight.position.set(0, 0.35, 1.35);
    scene.add(bounceLight);

    let areaLight: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      areaLight = new THREE.RectAreaLight(initLight.key, 1.1, 2.4, 2.4);
      areaLight.position.set(-2.2, 2.2, 1.5);
      areaLight.lookAt(0, 1.0, 0);
      scene.add(areaLight);
    }

    // Grounded Persian Marble Pedestal + Radial Contact Shadow
    const marblePBR = getPersianMarblePBR();
    const pedestalMat = new THREE.MeshPhysicalMaterial({
      color: '#4a3868',
      map: marblePBR.map,
      normalMap: marblePBR.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: marblePBR.roughnessMap,
      metalnessMap: marblePBR.metalnessMap,
      roughness: 0.85,
      metalness: 0.92,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.55,
    });
    const pedestalTrimMat = new THREE.MeshPhysicalMaterial({
      color: '#e6b24d',
      metalness: 0.94,
      roughness: 0.2,
      anisotropy: 0.8,
      clearcoat: 0.3,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.72,
    });
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.32, 0.16, 32), pedestalMat);
    pedestal.position.set(0, -0.08, 0);
    pedestal.receiveShadow = !isSoftwareGl;
    scene.add(pedestal);

    const pedestalRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.025, 10, 48), pedestalTrimMat);
    pedestalRing.rotation.x = Math.PI / 2;
    pedestalRing.position.set(0, 0.0, 0);
    scene.add(pedestalRing);

    const contactShadowTex = createContactShadowTexture();
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 1.8),
      new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0, 0.005, 0);
    scene.add(contactShadow);

    // Subtle floating golden sanctuary dust motes (pre-allocated)
    const DUST_COUNT = 90;
    const dustPositions = new Float32Array(DUST_COUNT * 3);
    const dustPhases = new Float32Array(DUST_COUNT);
    for (let i = 0; i < DUST_COUNT; i++) {
      const ang = ((i * 137.5) % 360) * (Math.PI / 180);
      const rad = 0.65 + ((i * 23) % 100) * 0.022;
      dustPositions[i * 3] = Math.cos(ang) * rad;
      dustPositions[i * 3 + 1] = 0.25 + ((i * 37) % 100) * 0.026;
      dustPositions[i * 3 + 2] = Math.sin(ang) * rad;
      dustPhases[i] = i * 0.7;
    }
    const dustGeo = new THREE.BufferGeometry();
    const dustPosAttr = new THREE.BufferAttribute(dustPositions, 3);
    dustPosAttr.setUsage(THREE.DynamicDrawUsage);
    dustGeo.setAttribute('position', dustPosAttr);
    const dustTex = createGoldDustTexture();
    const dustMat = new THREE.PointsMaterial({
      size: 0.062,
      map: dustTex,
      color: '#ffe8a8',
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // GPU-only Selective Bloom Postprocessing (threshold > 1.08 prevents white glare on highlights)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let outputPass: OutputPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(safeDpr);
      composer.setSize(width, height);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.16, 0.35, 1.12);
      composer.addPass(bloomPass);
      outputPass = new OutputPass();
      composer.addPass(outputPass);
    }

    sceneRefs.current = {
      scene,
      rig: null,
      backdrop,
      keyLight,
      hemiLight,
      rimLight,
      bounceLight,
      areaLight,
      controls,
      camera,
    };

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

    const syncSize = (rawW: number, rawH: number) => {
      const w = Math.max(240, Math.floor(rawW));
      const h = Math.max(180, Math.floor(rawH));
      const aspect = Math.max(0.35, w / h);
      camera.aspect = aspect;
      camera.fov = aspect < 0.9 ? THREE.MathUtils.clamp(42 / Math.pow(aspect, 0.32), 42, 60) : 42;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer && bloomPass) {
        composer.setSize(w, h);
        bloomPass.resolution.set(w, h);
      }
    };

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        syncSize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    ro.observe(container);

    const onWinResize = () => {
      syncSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    };
    window.addEventListener('resize', onWinResize);
    window.addEventListener('orientationchange', onWinResize);

    const glCtx = renderer.getContext() as WebGL2RenderingContext;
    const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && glCtx instanceof WebGL2RenderingContext;
    let explodeCurrent = 0;
    let rafId = 0;
    let disposed = false;
    let lastClock = performance.now();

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

      explodeCurrent = THREE.MathUtils.damp(explodeCurrent, stateRef.current.explodeTarget, 8, dt);

      if (stateRef.current.resetRequested) {
        stateRef.current.resetRequested = false;
        camera.position.set(0.5, 1.8, 3.6);
        controls.target.set(0, 1.05, 0);
      }

      const tSec = now * 0.001;
      backdrop.update(tSec, dt);
      const dArr = dustPosAttr.array as Float32Array;
      for (let i = 0; i < DUST_COUNT; i++) {
        const i3 = i * 3;
        dArr[i3 + 1] += dt * (0.14 + (i % 4) * 0.04);
        dArr[i3] += Math.sin(tSec + dustPhases[i]) * dt * 0.09;
        if (dArr[i3 + 1] > 2.95) dArr[i3 + 1] = 0.18;
      }
      dustPosAttr.needsUpdate = true;

      if (sceneRefs.current?.rig) {
        animate3DModel(sceneRefs.current.rig, stateRef.current.pose, tSec, explodeCurrent);
      }
      controls.update();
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

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', onWinResize);
      window.removeEventListener('orientationchange', onWinResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (sceneRefs.current?.rig) {
        scene.remove(sceneRefs.current.rig.root);
        disposeObject3D(sceneRefs.current.rig.root);
      }
      disposeObject3D(pedestal);
      disposeObject3D(pedestalRing);
      disposeObject3D(contactShadow);
      disposeObject3D(dustPoints);
      backdrop.dispose();
      dustTex.dispose();
      contactShadowTex.dispose();
      envTarget.dispose();
      bloomPass?.dispose();
      outputPass?.dispose();
      composer?.dispose();
      controls.dispose();
      disposeWebGLRendererSafely(renderer);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRefs.current = null;
    };
  }, [open]);

  // Apply selected Khan 3D atmosphere + lighting preset dynamically
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!open || !refs) return;
    refs.backdrop.setTheme(bgKhanIndex, lightPreset);
    const cfg = LIGHTING_CONFIGS[lightPreset];
    refs.scene.background = refs.backdrop.fogColor.clone();
    refs.scene.fog = new THREE.FogExp2(refs.backdrop.fogColor, refs.backdrop.fogDensity);
    refs.keyLight.color.set(cfg.key);
    refs.hemiLight.color.set(cfg.sky);
    refs.hemiLight.groundColor.set(cfg.ground);
    refs.rimLight.color.set(cfg.rim);
    refs.bounceLight.color.set(cfg.rim);
    if (refs.areaLight) {
      refs.areaLight.color.set(cfg.key);
    }
  }, [open, bgKhanIndex, lightPreset]);

  // Rebuild displayed 3D model when selection changes
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!open || !refs) return;

    if (refs.rig) {
      refs.scene.remove(refs.rig.root);
      disposeObject3D(refs.rig.root);
      refs.rig = null;
    }

    let nextRig: AnimatedRigRefs;
    if (mode === 'characters') {
      nextRig = build3DCharacter(
        selectedChar,
        equippedSwordStyle,
        false,
        maceTier,
        weaponTier,
        customHero
      );
      refs.controls.target.set(0, 1.05, 0);
    } else {
      if (weaponKind === 'sword') nextRig = build3DSword(previewStyle, previewSwordLevel);
      else if (weaponKind === 'mace') nextRig = build3DMace(previewMaceTier);
      else nextRig = build3DBow(previewBowTier);
      refs.controls.target.set(0, 1.05, 0);
    }

    refs.scene.add(nextRig.root);
    refs.rig = nextRig;
  }, [open, mode, selectedChar, weaponKind, previewStyle, previewSwordLevel, previewMaceTier, previewBowTier, weaponTier, maceTier, equippedSwordStyle, customHero]);

  const lang = useLanguage();
  const isEn = lang === 'en';

  if (!open) return null;

  const activeCharProf = getLocalizedCharacter(CHARACTERS[selectedChar], lang);
  const usingCustomArsham = selectedChar === 'arsham' && Boolean(customHero);
  const activeCharName = usingCustomArsham
    ? isEn
      ? customHero!.nameEn
      : customHero!.nameFa
    : activeCharProf.name;
  const activeCharTitle = usingCustomArsham
    ? isEn
      ? customHero!.titleEn
      : customHero!.titleFa
    : activeCharProf.title;
  const activeCharRole = usingCustomArsham
    ? isEn
      ? customHero!.summaryEn
      : customHero!.summaryFa
    : activeCharProf.mainPlotRole;
  const activeSwordTier = getLocalizedWeaponTier(getTierByLevel(previewSwordLevel), lang);
  const activeMaceTier = getLocalizedMaceTier(getMaceTierByLevel(previewMaceTier), lang);
  const activeBowTier = getLocalizedBowTier(getBowTierByLevel(previewBowTier), lang);
  const titleText =
    mode === 'characters'
      ? `${activeCharName} — ${activeCharTitle}`
      : weaponKind === 'sword'
        ? activeSwordTier.name
        : weaponKind === 'mace'
          ? activeMaceTier.name
          : activeBowTier.name;

  const subtitleText =
    mode === 'characters'
      ? activeCharRole
      : weaponKind === 'sword'
        ? activeSwordTier.description
        : weaponKind === 'mace'
          ? activeMaceTier.description
          : activeBowTier.description;

  const isShortViewport = vpSize.h <= 520;
  const isNarrowViewport = vpSize.w <= 640;

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-hidden bg-[#0d0818] text-[#f5e6c4]"
      role="dialog"
      aria-label={isEn ? '3D Hall of Persepolis' : 'تالار سه‌بعدی پارسه'}
    >
      {/* Safe-area top bar without backdrop-filter over WebGL */}
      <div
        className="z-20 flex shrink-0 items-center justify-between gap-2 border-b border-[#d9a441]/25 bg-[#120b22] px-3 py-2 sm:gap-4 sm:px-6 sm:py-2.5"
        style={{
          paddingTop: 'max(0.45rem, env(safe-area-inset-top))',
          paddingLeft: 'max(0.65rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.65rem, env(safe-area-inset-right))',
        }}
      >
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-extrabold text-[#f6d98a] sm:text-lg">
            {isEn ? `3D Hall of Persepolis · ${titleText}` : `تالار سه‌بعدی پارسه · ${titleText}`}
          </h2>
          {!isShortViewport && (
            <p className="hidden truncate text-xs text-[#cbb894] sm:block">{subtitleText}</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              stateRef.current.resetRequested = true;
            }}
            aria-label={isEn ? 'Reset Camera' : 'بازنشانی دوربین'}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d9a441]/35 bg-[#1d1336] px-2.5 py-1.5 text-xs font-bold text-[#f6d98a] hover:bg-[#2b1d4d] sm:px-3"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            {!isNarrowViewport && (
              <span>{isEn ? 'Reset Camera' : 'بازنشانی دوربین'}</span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenForge}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#d9a441] px-2.5 py-1.5 text-xs font-bold text-[#170e28] hover:bg-[#eab956] sm:px-3"
          >
            <Hammer className="h-3.5 w-3.5 shrink-0" />
            <span>
              {isNarrowViewport
                ? isEn
                  ? 'Forge'
                  : 'آهنگری'
                : isEn
                  ? 'Kiani Forge'
                  : 'آهنگری کیانی'}
            </span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close 3D Viewer' : 'بستن نمای سه‌بعدی'}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#f2c14e]/55 bg-[#241540] px-2.5 py-1.5 text-xs font-extrabold text-[#ffe49c] hover:bg-[#34205b]"
          >
            <X className="h-4 w-4 shrink-0" />
            <span>{isEn ? 'Close' : 'بستن'}</span>
          </button>
        </div>
      </div>

      {/* Fullscreen WebGL viewport (no backdrop-blur over canvas) */}
      <div className="game-viewport-wrapper relative min-h-0 flex-1 overflow-hidden">
        <div ref={mountRef} className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" />

        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0d0818]/90 text-sm font-bold text-[#f6d98a]">
            {isEn ? 'Recovering 3D scene...' : 'زمینهٔ سه‌بعدی در حال بازیابی است...'}
          </div>
        )}

        {/* Desktop Mouse Camera Rotation Guide */}
        {!isShortViewport && !isNarrowViewport && (
          <aside className="pointer-events-none absolute top-4 end-4 z-10 max-w-[190px] rounded-xl border border-[#d9a441]/30 bg-[#120b22]/90 px-3 py-2 text-[11px] leading-relaxed text-[#e7d7b4] shadow-lg">
            <div className="flex items-center gap-1.5 font-bold text-[#9ceeff]">
              <Mouse className="h-3.5 w-3.5 shrink-0" />
              <span>{isEn ? 'Camera Guide' : 'راهنمای دوربین'}</span>
            </div>
            <p className="mt-0.5 text-[10px] text-[#dfd1b2]">
              {isEn
                ? 'Drag to orbit the camera and use the scroll wheel to zoom.'
                : 'با کشیدن ماوس زاویهٔ دوربین را تغییر دهید و با چرخ ماوس بزرگ‌نمایی کنید.'}
            </p>
          </aside>
        )}

        {/* Dock toggle button */}
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          style={{
            bottom: 'max(0.6rem, env(safe-area-inset-bottom))',
            left: 'max(0.75rem, env(safe-area-inset-left))',
          }}
          className="absolute z-20 flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d9a441]/45 bg-[#140d26]/95 px-3 py-1.5 text-xs font-bold text-[#f6d98a] shadow-lg hover:bg-[#23173f]"
        >
          {dockOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          <span>
            {dockOpen
              ? isEn
                ? 'Hide Tools'
                : 'بستن ابزارها'
              : isEn
                ? 'Show Tools'
                : 'نمایش ابزارها'}
          </span>
        </button>

        {/* Collapsible Bottom Control Dock */}
        {dockOpen && (
          <div
            style={{
              bottom: 'max(3.15rem, calc(env(safe-area-inset-bottom) + 2.65rem))',
              left: 'max(0.6rem, env(safe-area-inset-left))',
              right: 'max(0.6rem, env(safe-area-inset-right))',
            }}
            className="absolute z-10 mx-auto max-h-[min(56dvh,360px)] max-w-5xl overflow-y-auto rounded-2xl border border-[#d9a441]/30 bg-[#120b22]/95 p-2.5 shadow-2xl sm:p-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9a441]/15 pb-3">
              {/* Mode switcher */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMode('characters')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    mode === 'characters'
                      ? 'bg-[#d9a441] text-[#170e28]'
                      : 'bg-[#21153b] text-[#cbb894] hover:text-[#f6d98a]'
                  }`}
                >
                  {isEn
                    ? `Story Characters (${SHOWCASE_CHARACTERS.length})`
                    : `شخصیت‌های داستان (${formatNumber(SHOWCASE_CHARACTERS.length, lang)})`}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('weapons')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    mode === 'weapons'
                      ? 'bg-[#d9a441] text-[#170e28]'
                      : 'bg-[#21153b] text-[#cbb894] hover:text-[#f6d98a]'
                  }`}
                >
                  {isEn ? 'Armory & Weapons' : 'زرادخانه و سلاح‌ها'}
                </button>
              </div>

              {/* Exploded-view slider + Pose + Lighting */}
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-xs text-[#e7d7b4]">
                  <span>{isEn ? 'Exploded View:' : 'نمای انفجاری اجزا:'}</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={explodeTarget}
                    onChange={(e) => setExplodeTarget(Number(e.target.value))}
                    className="w-24 accent-[#d9a441]"
                  />
                </label>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPose('idle')}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                      pose === 'idle' ? 'bg-[#f6d98a] text-[#170e28]' : 'bg-[#21153b] text-[#cbb894]'
                    }`}
                  >
                    {isEn ? 'Idle' : 'ایستاده'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPose('combat')}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                      pose === 'combat' ? 'bg-[#f6d98a] text-[#170e28]' : 'bg-[#21153b] text-[#cbb894]'
                    }`}
                  >
                    {isEn ? 'Combat' : 'رزم'}
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  {(Object.keys(LIGHTING_CONFIGS) as LightingPreset[]).map((lk) => (
                    <button
                      key={lk}
                      type="button"
                      onClick={() => setLightPreset(lk)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                        lightPreset === lk
                          ? 'bg-[#7fe8ff] text-[#120b22]'
                          : 'bg-[#21153b] text-[#cbb894]'
                      }`}
                    >
                      {isEn ? LIGHTING_CONFIGS[lk].labelEn : LIGHTING_CONFIGS[lk].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Item selector row */}
            {mode === 'characters' ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {SHOWCASE_CHARACTERS.map((cid) => {
                  const prof = getLocalizedCharacter(CHARACTERS[cid], lang);
                  const active = selectedChar === cid;
                  const label =
                    cid === 'arsham' && customHero
                      ? isEn
                        ? customHero.nameEn
                        : customHero.nameFa
                      : prof.name;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setSelectedChar(cid)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                        active
                          ? 'border-[#f6d98a] bg-[#d9a441] text-[#170e28]'
                          : 'border-[#d9a441]/25 bg-[#1d1336] text-[#e7d7b4] hover:border-[#f6d98a]/60'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
                {onOpenCustomHero && (
                  <button
                    type="button"
                    onClick={onOpenCustomHero}
                    className="rounded-lg border border-[#7fe8ff]/50 bg-[#152845] px-2.5 py-1.5 text-xs font-extrabold text-[#9ceeff] transition-colors hover:bg-[#1f3b64]"
                  >
                    {isEn ? '+ Custom Hero (AI)' : '+ قهرمان سفارشی (AI)'}
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setWeaponKind('sword')}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      weaponKind === 'sword'
                        ? 'border-[#f6d98a] bg-[#d9a441] text-[#170e28]'
                        : 'border-[#d9a441]/25 bg-[#1d1336] text-[#e7d7b4]'
                    }`}
                  >
                    {isEn ? 'Sword of Parsa' : 'شمشیر پارسه'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeaponKind('mace')}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      weaponKind === 'mace'
                        ? 'border-[#f6d98a] bg-[#d9a441] text-[#170e28]'
                        : 'border-[#d9a441]/25 bg-[#1d1336] text-[#e7d7b4]'
                    }`}
                  >
                    {isEn ? 'Ox-Head Mace' : 'گرز گاوسار'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeaponKind('bow')}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      weaponKind === 'bow'
                        ? 'border-[#f6d98a] bg-[#d9a441] text-[#170e28]'
                        : 'border-[#d9a441]/25 bg-[#1d1336] text-[#e7d7b4]'
                    }`}
                  >
                    {isEn ? 'Kiani Bow' : 'کمان کیانی'}
                  </button>
                </div>

                {weaponKind === 'sword' && (
                  <div className="flex max-h-24 flex-wrap items-center gap-1.5 overflow-y-auto">
                    <span className="text-xs text-[#cbb894]">
                      {isEn ? 'Sword Tier:' : 'سطح شمشیر:'}
                    </span>
                    {WEAPON_TIERS.map((rawTier) => {
                      const tier = getLocalizedWeaponTier(rawTier, lang);
                      const unlocked = tier.level <= weaponTier;
                      const active = previewSwordLevel === tier.level;
                      return (
                        <button
                          key={tier.level}
                          type="button"
                          onClick={() => setPreviewSwordLevel(tier.level)}
                          className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
                            active
                              ? 'border-[#7fe8ff] bg-[#29204d] text-[#ffffff]'
                              : 'border-[#d9a441]/25 bg-[#1b1232] text-[#cbb894] hover:text-[#f6d98a]'
                          }`}
                        >
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: tier.bladeColor }}
                          />
                          <span>{tier.name}</span>
                          {!unlocked && (
                            <span className="text-[10px] text-[#cbb894]/70">
                              {isEn ? '(Preview)' : '(پیش‌نمایش)'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {weaponKind === 'mace' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-[#cbb894]">
                      {isEn ? 'Mace Tier:' : 'سطح گرز:'}
                    </span>
                    {MACE_TIERS.map((rawTier) => {
                      const tier = getLocalizedMaceTier(rawTier, lang);
                      const unlocked = tier.level <= maceTier;
                      const active = previewMaceTier === tier.level;
                      return (
                        <button
                          key={tier.level}
                          type="button"
                          onClick={() => setPreviewMaceTier(tier.level)}
                          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                            active
                              ? 'border-[#7fe8ff] bg-[#29204d] text-[#ffffff]'
                              : 'border-[#d9a441]/25 bg-[#1b1232] text-[#cbb894] hover:text-[#f6d98a]'
                          }`}
                        >
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: tier.headColor }}
                          />
                          <span>{tier.name}</span>
                          {!unlocked && (
                            <span className="text-[10px] text-[#cbb894]/70">
                              {isEn ? '(Preview)' : '(پیش‌نمایش)'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {weaponKind === 'bow' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-[#cbb894]">
                      {isEn ? 'Bow Tier:' : 'سطح کمان:'}
                    </span>
                    {BOW_TIERS.map((rawTier) => {
                      const tier = getLocalizedBowTier(rawTier, lang);
                      const unlocked = tier.level <= bowTier;
                      const active = previewBowTier === tier.level;
                      return (
                        <button
                          key={tier.level}
                          type="button"
                          onClick={() => setPreviewBowTier(tier.level)}
                          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                            active
                              ? 'border-[#7fe8ff] bg-[#29204d] text-[#ffffff]'
                              : 'border-[#d9a441]/25 bg-[#1b1232] text-[#cbb894] hover:text-[#f6d98a]'
                          }`}
                        >
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: tier.arrowColor }}
                          />
                          <span>{tier.name}</span>
                          {!unlocked && (
                            <span className="text-[10px] text-[#cbb894]/70">
                              {isEn ? '(Preview)' : '(پیش‌نمایش)'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Khan Panoramic Backdrop Switcher */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#d9a441]/15 pt-2.5">
              <span className="text-[11px] font-bold text-[#cbb894]">
                {isEn ? 'Trial Backdrop:' : 'پس‌زمینهٔ خوان:'}
              </span>
              {KHAN_TILE_BLUEPRINTS.map((bp) => {
                const active = bgKhanIndex === bp.levelIndex;
                const bpTitle = getLocalizedTileBlueprint(bp, lang).title;
                return (
                  <button
                    key={bp.levelIndex}
                    type="button"
                    onClick={() => setBgKhanIndex(bp.levelIndex)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-bold transition-colors ${
                      active
                        ? 'border-[#7fe8ff] bg-[#1e314f] text-[#ffffff]'
                        : 'border-[#d9a441]/20 bg-[#1b1232] text-[#cbb894] hover:text-[#f6d98a]'
                    }`}
                  >
                    {bpTitle}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
