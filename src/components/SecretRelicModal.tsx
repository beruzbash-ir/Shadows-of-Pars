import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Mouse, RotateCcw, Sparkles, X } from 'lucide-react';
import { build3DAncientRelicGroup } from '../game/ancientRelics';
import { buildPersian3DBackground } from '../game/threeBackgrounds';
import { disposeObject3D, getPersianMarblePBR } from '../game/threeModels';
import {
  detectSoftwareWebGL,
  disposeWebGLRendererSafely,
  getSafe3DPixelRatio,
} from '../utils/webglDetect';
import type { AncientRelicDef } from '../game/types';
import { getLocalizedRelic, useLanguage } from '../i18n';
import { AncientRelicIcon } from './RelicArtwork';

interface SecretRelicModalProps {
  relic: AncientRelicDef | null;
  onClaim: () => void;
}

function createSparkleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,250,210,1)');
  grad.addColorStop(0.35, 'rgba(255,216,105,0.85)');
  grad.addColorStop(1, 'rgba(255,200,70,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const SecretRelicModal: React.FC<SecretRelicModalProps> = ({ relic, onClaim }) => {
  const lang = useLanguage();
  const isEn = lang === 'en';
  const locRelic = relic ? getLocalizedRelic(relic, lang) : null;

  const mountRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [vpSize, setVpSize] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined' ? { w: window.innerWidth, h: window.innerHeight } : { w: 1280, h: 720 }
  );

  useEffect(() => {
    const syncVp = () => {
      setVpSize({
        w: Math.round(window.visualViewport?.width ?? window.innerWidth),
        h: Math.round(window.visualViewport?.height ?? window.innerHeight),
      });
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

  useEffect(() => {
    if (!relic) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        onClaim();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [relic, onClaim]);

  useEffect(() => {
    if (!relic || !mountRef.current) return;
    const container = mountRef.current;
    const width = Math.max(240, container.clientWidth || 640);
    const height = Math.max(180, container.clientHeight || 380);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setContextLost(true);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL();
    renderer.setPixelRatio(getSafe3DPixelRatio(isSoftwareGl));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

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

    const scene = new THREE.Scene();
    const backdrop = buildPersian3DBackground({
      levelIndex: relic.levelIndex,
      variant: 'relic',
      accentOverride: relic.gemColor,
      isSoftwareGl,
    });
    scene.add(backdrop.group);
    scene.background = backdrop.fogColor.clone();
    scene.fog = new THREE.FogExp2(backdrop.fogColor, backdrop.fogDensity);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const initAspect = Math.max(0.35, width / Math.max(1, height));
    const initFov = initAspect < 0.9 ? THREE.MathUtils.clamp(40 / Math.pow(initAspect, 0.3), 40, 56) : 40;
    const camera = new THREE.PerspectiveCamera(initFov, initAspect, 0.1, 80);
    camera.position.set(0.35, 1.55, 3.05);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 0.96, 0);
    controls.minDistance = 1.4;
    controls.maxDistance = 5.2;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.update();
    controlsRef.current = controls;

    // 3-point golden museum lighting
    const keyLight = new THREE.DirectionalLight('#ffe5ac', 2.8);
    keyLight.position.set(2.5, 4.2, 3.1);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight('#9edbff', '#26143b', 0.9);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(relic.gemColor, 2.1);
    rimLight.position.set(-2.4, 2.5, -2.8);
    scene.add(rimLight);

    const chestBounceLight = new THREE.PointLight('#ffd25a', 2.2, 6, 1.6);
    chestBounceLight.position.set(0, 0.25, 0.9);
    scene.add(chestBounceLight);

    // Ornate Pedestal
    const marblePBR = getPersianMarblePBR();
    const pedestalMat = new THREE.MeshPhysicalMaterial({
      color: '#342254',
      map: marblePBR.map,
      normalMap: marblePBR.normalMap,
      roughnessMap: marblePBR.roughnessMap,
      metalnessMap: marblePBR.metalnessMap,
      metalness: 0.78,
      roughness: 0.42,
      clearcoat: 0.65,
    });
    const goldTrimMat = new THREE.MeshPhysicalMaterial({
      color: '#f2c14e',
      metalness: 0.95,
      roughness: 0.16,
      clearcoat: 0.4,
    });

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.12, 0.16, 32), pedestalMat);
    pedestal.position.set(0, -0.08, 0);
    scene.add(pedestal);

    const pedestalRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.025, 10, 48), goldTrimMat);
    pedestalRing.rotation.x = Math.PI / 2;
    scene.add(pedestalRing);

    // 3D Ancient Relic Model
    const relicGroup = build3DAncientRelicGroup(relic);
    scene.add(relicGroup);

    // Celebratory 3D Glowing Particle Cloud orbiting and rising around the artifact
    const particleCount = isSoftwareGl ? 60 : 140;
    const positions = new Float32Array(particleCount * 3);
    const velocities = new Float32Array(particleCount);
    const radii = new Float32Array(particleCount);
    const angles = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.42 + Math.random() * 1.15;
      const y = 0.05 + Math.random() * 2.15;
      angles[i] = ang;
      radii[i] = rad;
      velocities[i] = 0.004 + Math.random() * 0.009;
      positions[i * 3] = Math.cos(ang) * rad;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(ang) * rad;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const sparkleTex = createSparkleTexture();
    const particleMat = new THREE.PointsMaterial({
      size: 0.12,
      map: sparkleTex,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      color: '#ffe68c',
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const syncSize = (rawW: number, rawH: number) => {
      const w = Math.max(220, Math.floor(rawW));
      const h = Math.max(160, Math.floor(rawH));
      const aspect = Math.max(0.35, w / h);
      camera.aspect = aspect;
      camera.fov = aspect < 0.9 ? THREE.MathUtils.clamp(40 / Math.pow(aspect, 0.3), 40, 56) : 40;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        syncSize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    resizeObserver.observe(container);

    const onWinResize = () => {
      syncSize(container.clientWidth || 320, container.clientHeight || 220);
    };
    window.addEventListener('resize', onWinResize);
    window.addEventListener('orientationchange', onWinResize);

    let rafId = 0;
    let lastTime = performance.now();
    const clock = new THREE.Clock();
    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = clock.getElapsedTime();
      backdrop.update(t, dt);
      relicGroup.rotation.y = t * 0.65;
      relicGroup.position.y = Math.sin(t * 2.1) * 0.06;
      chestBounceLight.intensity = 1.9 + Math.sin(t * 3.5) * 0.45;

      const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        angles[i] += 0.009;
        let y = posAttr.getY(i) + velocities[i];
        if (y > 2.3) y = 0.05;
        const r = radii[i] + Math.sin(t * 1.8 + i) * 0.08;
        posAttr.setXYZ(i, Math.cos(angles[i]) * r, y, Math.sin(angles[i]) * r);
      }
      posAttr.needsUpdate = true;

      controls.update();
      if (!isGlLost) {
        renderer.render(scene, camera);
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', onWinResize);
      window.removeEventListener('orientationchange', onWinResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      backdrop.dispose();
      disposeObject3D(relicGroup);
      disposeObject3D(pedestal);
      disposeObject3D(pedestalRing);
      particleGeo.dispose();
      particleMat.dispose();
      sparkleTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      disposeWebGLRendererSafely(renderer);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      controlsRef.current = null;
      cameraRef.current = null;
    };
  }, [relic]);

  if (!relic || !locRelic) return null;

  const handleResetView = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(0.35, 1.55, 3.05);
      controlsRef.current.target.set(0, 0.96, 0);
      controlsRef.current.update();
    }
  };

  const isShortLandscape = vpSize.h <= 520 && vpSize.w >= 540;
  const isNarrow = vpSize.w <= 640;

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-2 sm:p-4"
      style={{
        paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.5rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.5rem, env(safe-area-inset-right))',
      }}
      role="dialog"
      aria-label={isEn ? 'Ancient Artifact Discovered' : 'گنجینهٔ باستانی کشف‌شده'}
    >
      <div className="flex max-h-[95dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#f2c14e]/50 bg-[#140c26] text-[#f5e6c4] shadow-[0_28px_90px_rgba(0,0,0,0.88)]">
        {/* Always-visible compact sticky header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#f2c14e]/20 bg-[#1a1032] px-3.5 py-2.5 sm:px-6 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border bg-[#130b24] sm:h-11 sm:w-11"
              style={{ borderColor: relic.primaryColor }}
            >
              <AncientRelicIcon
                kind={relic.kind}
                primaryColor={relic.primaryColor}
                gemColor={relic.gemColor}
                className="h-6 w-6 sm:h-8 sm:w-8"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#ffd966] sm:gap-2 sm:text-xs">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#f2c14e] sm:h-4 sm:w-4" />
                <span>{isEn ? 'Artifact Discovered' : 'گنجینهٔ کشف‌شده'}</span>
                {!isShortLandscape && (
                  <>
                    <span className="text-[#cbb894]">·</span>
                    <span className="truncate text-[#9ceeff]">{locRelic.era}</span>
                  </>
                )}
              </div>
              <h2 className="mt-0.5 truncate text-base font-extrabold text-[#fff2c4] sm:text-xl">
                {locRelic.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClaim}
            aria-label={isEn ? 'Close and return to game' : 'بستن و بازگشت به بازی'}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#f2c14e]/55 bg-[#261742] px-2.5 py-1.5 text-xs font-extrabold text-[#ffe28a] transition-colors hover:bg-[#35215c]"
          >
            <X className="h-4 w-4 shrink-0" />
            <span>{isEn ? 'Close' : 'بستن'}</span>
          </button>
        </div>

        {/* Responsive content area */}
        <div
          className={`min-h-0 flex-1 overflow-y-auto ${
            isShortLandscape ? 'grid grid-cols-[1.15fr_1fr]' : 'flex flex-col'
          }`}
        >
          {/* Interactive 3D Artifact Viewport */}
          <div
            className={`game-viewport-wrapper relative w-full ${
              isShortLandscape ? 'h-full min-h-[200px]' : 'h-[min(42dvh,350px)] min-h-[190px] shrink-0'
            }`}
          >
            <div ref={mountRef} className="h-full w-full cursor-grab touch-none active:cursor-grabbing" />
            {contextLost && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#120a24] text-xs text-[#f6d98a]">
                {isEn ? 'Recovering 3D viewer...' : 'در حال بازیابی نمایشگر سه‌بعدی...'}
              </div>
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex items-center justify-between gap-2 px-3 sm:px-4">
              {!isNarrow && !isShortLandscape ? (
                <div className="flex items-center gap-1.5 rounded-lg border border-[#d9a441]/30 bg-[#140c26]/90 px-3 py-1.5 text-[11px] text-[#e7d7b4]">
                  <Mouse className="h-3.5 w-3.5 text-[#f2c14e]" />
                  <span>
                    {isEn
                      ? 'Drag to rotate and inspect in 3D'
                      : 'برای چرخش و بررسی سه‌بعدی، تصویر را بکشید'}
                  </span>
                </div>
              ) : (
                <div />
              )}
              <button
                type="button"
                onClick={handleResetView}
                className="pointer-events-auto flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#d9a441]/35 bg-[#1a1032]/92 px-2.5 py-1.5 text-[11px] font-bold text-[#f6d98a] hover:bg-[#2a1b4f]"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                <span>{isEn ? 'Reset View' : 'زاویه نخست'}</span>
              </button>
            </div>
          </div>

          {/* Lore & Rewards */}
          <div
            className={`flex flex-col justify-between gap-3 bg-[#180f2c] p-3.5 sm:p-5 ${
              isShortLandscape
                ? 'overflow-y-auto border-s border-[#f2c14e]/20'
                : 'border-t border-[#f2c14e]/20'
            }`}
          >
            <p className="text-xs leading-relaxed text-[#e6d5b2] sm:text-sm">{locRelic.lore}</p>
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#f2c14e]/25 bg-[#120a22] p-3">
              <div className="text-xs font-bold text-[#7fe8a8]">{locRelic.rewardText}</div>
              <button
                type="button"
                onClick={onClaim}
                className="w-full shrink-0 whitespace-nowrap rounded-lg bg-[#f2c14e] px-4 py-2 text-xs font-extrabold text-[#170e28] shadow-lg transition-colors hover:bg-[#ffd56b] sm:w-auto sm:px-5 sm:text-sm"
              >
                {isEn ? 'Claim & Continue Battle' : 'ثبت در گنجینه و ادامه نبرد'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
