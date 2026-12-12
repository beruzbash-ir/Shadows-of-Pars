import * as THREE from 'three';
import { disposeObject3D } from './threeModels';

export type ShowcaseLightingPreset = 'dawn' | 'night' | 'forge';

export interface Persian3DBackdropTheme {
  levelIndex: number;
  name: string;
  zenith: string;
  mid: string;
  horizon: string;
  fog: string;
  fogDensity: number;
  sunColor: string;
  glowColor: string;
  nearMountain: string;
  farMountain: string;
  terraceStone: string;
  accentHex: string;
  sunDir: [number, number, number];
  auroraStrength: number;
  eclipseStrength: number;
  emberGlow: number;
  cloudIntensity: number;
  starVisibility: number;
  ridgeStyle: 'persepolis' | 'hyrcania' | 'lut' | 'alborz' | 'damavand' | 'pasargadae' | 'ecbatana';
}

export const PERSIAN_3D_BACKDROPS: ReadonlyArray<Persian3DBackdropTheme> = [
  {
    levelIndex: 0,
    name: 'تخت جمشید',
    zenith: '#100d28',
    mid: '#3b2048',
    horizon: '#b86a42',
    fog: '#2c1938',
    fogDensity: 0.011,
    sunColor: '#ffe7ad',
    glowColor: '#ffad52',
    nearMountain: '#2f1c3a',
    farMountain: '#4c2b48',
    terraceStone: '#4d3a4f',
    accentHex: '#f5be4f',
    sunDir: [-0.22, 0.24, -0.94],
    auroraStrength: 0.0,
    eclipseStrength: 0.22,
    emberGlow: 0.08,
    cloudIntensity: 0.55,
    starVisibility: 0.52,
    ridgeStyle: 'persepolis',
  },
  {
    levelIndex: 1,
    name: 'جنگل‌های هیرکانی',
    zenith: '#07171f',
    mid: '#123a39',
    horizon: '#3c7a64',
    fog: '#132e2c',
    fogDensity: 0.0125,
    sunColor: '#d9fff0',
    glowColor: '#58d69f',
    nearMountain: '#142f2b',
    farMountain: '#234a43',
    terraceStone: '#273c33',
    accentHex: '#5be8a8',
    sunDir: [0.24, 0.34, -0.91],
    auroraStrength: 0.28,
    eclipseStrength: 0.0,
    emberGlow: 0.0,
    cloudIntensity: 0.68,
    starVisibility: 0.65,
    ridgeStyle: 'hyrcania',
  },
  {
    levelIndex: 2,
    name: 'کویر لوت و آتشکده',
    zenith: '#180c1c',
    mid: '#5a2422',
    horizon: '#cc7436',
    fog: '#3b1d1a',
    fogDensity: 0.0115,
    sunColor: '#fff0b8',
    glowColor: '#ff8e38',
    nearMountain: '#3d1f1b',
    farMountain: '#663526',
    terraceStone: '#5a3b29',
    accentHex: '#ffd060',
    sunDir: [-0.14, 0.2, -0.97],
    auroraStrength: 0.0,
    eclipseStrength: 0.55,
    emberGlow: 0.16,
    cloudIntensity: 0.45,
    starVisibility: 0.38,
    ridgeStyle: 'lut',
  },
  {
    levelIndex: 3,
    name: 'رشته‌کوه البرز',
    zenith: '#081126',
    mid: '#163459',
    horizon: '#559ec4',
    fog: '#142644',
    fogDensity: 0.011,
    sunColor: '#e4f8ff',
    glowColor: '#7be3ff',
    nearMountain: '#1a2d4c',
    farMountain: '#2e4c73',
    terraceStone: '#2c3d5e',
    accentHex: '#7fe8ff',
    sunDir: [0.18, 0.31, -0.93],
    auroraStrength: 0.88,
    eclipseStrength: 0.0,
    emberGlow: 0.0,
    cloudIntensity: 0.42,
    starVisibility: 0.85,
    ridgeStyle: 'alborz',
  },
  {
    levelIndex: 4,
    name: 'آتشفشان دماوند',
    zenith: '#12070e',
    mid: '#3f1016',
    horizon: '#b83c1c',
    fog: '#290d14',
    fogDensity: 0.0125,
    sunColor: '#ffc285',
    glowColor: '#ff4e22',
    nearMountain: '#240c12',
    farMountain: '#42161b',
    terraceStone: '#321b22',
    accentHex: '#ff6f3c',
    sunDir: [-0.1, 0.22, -0.97],
    auroraStrength: 0.0,
    eclipseStrength: 0.4,
    emberGlow: 0.92,
    cloudIntensity: 0.72,
    starVisibility: 0.35,
    ridgeStyle: 'damavand',
  },
  {
    levelIndex: 5,
    name: 'پاسارگاد',
    zenith: '#0b0922',
    mid: '#29204e',
    horizon: '#765f94',
    fog: '#1e1634',
    fogDensity: 0.0105,
    sunColor: '#fff1c9',
    glowColor: '#c9a6ff',
    nearMountain: '#231a3d',
    farMountain: '#3d3061',
    terraceStone: '#463b58',
    accentHex: '#f6d472',
    sunDir: [0.16, 0.36, -0.92],
    auroraStrength: 0.16,
    eclipseStrength: 0.18,
    emberGlow: 0.0,
    cloudIntensity: 0.58,
    starVisibility: 0.95,
    ridgeStyle: 'pasargadae',
  },
  {
    levelIndex: 6,
    name: 'حصار هفت‌رنگ هگمتانه',
    zenith: '#0f0620',
    mid: '#34134a',
    horizon: '#9c4e5c',
    fog: '#1c0d30',
    fogDensity: 0.0115,
    sunColor: '#ffe4b8',
    glowColor: '#d47cff',
    nearMountain: '#24113a',
    farMountain: '#441e59',
    terraceStone: '#2e1d44',
    accentHex: '#d88cff',
    sunDir: [0.0, 0.28, -0.96],
    auroraStrength: 0.24,
    eclipseStrength: 0.95,
    emberGlow: 0.14,
    cloudIntensity: 0.62,
    starVisibility: 0.88,
    ridgeStyle: 'ecbatana',
  },
];

export interface Persian3DBackgroundOptions {
  levelIndex: number;
  variant: 'puzzle' | 'showcase' | 'relic';
  lightingPreset?: ShowcaseLightingPreset;
  accentOverride?: string;
  isSoftwareGl: boolean;
}

export interface Persian3DBackgroundHandle {
  group: THREE.Group;
  fogColor: THREE.Color;
  fogDensity: number;
  skyShaderMat: THREE.ShaderMaterial;
  update: (elapsedSec: number, dt: number) => void;
  setTheme: (levelIndex: number, lightingPreset?: ShowcaseLightingPreset, accentOverride?: string) => void;
  dispose: () => void;
}

function createStarSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.26, 'rgba(255,248,228,0.85)');
  grad.addColorStop(0.58, 'rgba(205,232,255,0.22)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHorizonHazeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.34)');
  grad.addColorStop(0.74, 'rgba(255,255,255,0.52)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSanctuaryFloorTexture(stoneHex: string, accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = stoneHex;
  ctx.fillRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;

  // Radial shaded stone slabs
  for (let i = 0; i < 420; i++) {
    const px = (i * 97) % 512;
    const py = (i * 173) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(px, py, 10 + (i % 18), 6 + (i % 12));
  }

  // Concentric Achaemenid compass rings
  ctx.strokeStyle = `${accentHex}44`;
  ctx.lineWidth = 3;
  for (const r of [96, 154, 212, 242]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 16-ray rosette lines
  ctx.strokeStyle = `${accentHex}30`;
  ctx.lineWidth = 2;
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI * 2) / 16;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60);
    ctx.lineTo(cx + Math.cos(a) * 242, cy + Math.sin(a) * 242);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPersianSkyShader(theme: Persian3DBackdropTheme): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenithColor: { value: new THREE.Color(theme.zenith) },
      uMidColor: { value: new THREE.Color(theme.mid) },
      uHorizonColor: { value: new THREE.Color(theme.horizon) },
      uSunColor: { value: new THREE.Color(theme.sunColor) },
      uGlowColor: { value: new THREE.Color(theme.glowColor) },
      uSunDir: { value: new THREE.Vector3(...theme.sunDir).normalize() },
      uTime: { value: 0 },
      uAuroraStrength: { value: theme.auroraStrength },
      uEclipseStrength: { value: theme.eclipseStrength },
      uEmberGlow: { value: theme.emberGlow },
      uCloudIntensity: { value: theme.cloudIntensity },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uGlowColor;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uAuroraStrength;
      uniform float uEclipseStrength;
      uniform float uEmberGlow;
      uniform float uCloudIntensity;
      varying vec3 vDir;

      float hash31(vec3 p) {
        p = fract(p * vec3(0.1031, 0.1030, 0.0973));
        p += dot(p, p.yxz + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);

        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

        float nx00 = mix(n000, n100, f.x);
        float nx10 = mix(n010, n110, f.x);
        float nx01 = mix(n001, n101, f.x);
        float nx11 = mix(n011, n111, f.x);

        float nxy0 = mix(nx00, nx10, f.y);
        float nxy1 = mix(nx01, nx11, f.y);
        return mix(nxy0, nxy1, f.z);
      }

      float fbm(vec3 p) {
        float sum = 0.0;
        float amp = 0.52;
        for (int i = 0; i < 4; i++) {
          sum += amp * noise3(p);
          p = p * 2.03 + vec3(0.7, -0.4, 0.5);
          amp *= 0.5;
        }
        return sum;
      }

      void main() {
        vec3 dir = normalize(vDir);
        float y = clamp(dir.y, -0.35, 1.0);

        // 1. Multi-layer atmospheric twilight gradient
        vec3 col = mix(uHorizonColor * 0.52, uHorizonColor, smoothstep(-0.22, 0.04, y));
        col = mix(col, uMidColor, smoothstep(0.02, 0.34, y));
        col = mix(col, uZenithColor, smoothstep(0.28, 0.88, y));

        // Directional Mie horizon warmth toward celestial sun/moon axis
        vec3 sunDir = normalize(uSunDir);
        float sunDot = max(dot(dir, sunDir), 0.0);
        float horizAzimuth = max(dot(normalize(vec3(dir.x, 0.0, dir.z)), normalize(vec3(sunDir.x, 0.0, sunDir.z))), 0.0);
        float horizonBand = exp(-abs(y - 0.03) * 7.5);
        col += uGlowColor * pow(horizAzimuth, 2.5) * horizonBand * 0.42;

        // 2. Ethereal FBM nebula clouds & mythic wind streaks
        vec3 cloudCoord = vec3(dir.x * 2.4 + uTime * 0.012, dir.y * 5.2, dir.z * 2.4 - uTime * 0.008);
        float cloud = fbm(cloudCoord);
        float cloudDetail = fbm(cloudCoord * 2.3 + vec3(uTime * 0.018, 0.0, 0.0));
        float cloudMask = smoothstep(0.42, 0.82, cloud * 0.72 + cloudDetail * 0.32) * smoothstep(-0.04, 0.25, y) * (1.0 - smoothstep(0.65, 0.96, y));
        vec3 cloudColor = mix(uMidColor * 1.35, uGlowColor * 0.92, pow(sunDot, 2.0) * 0.7 + 0.15);
        col = mix(col, cloudColor, cloudMask * uCloudIntensity * 0.55);

        // 3. Subtle Persian celestial astrolabe arc lines high in the dome
        float azim = atan(dir.z, dir.x);
        float elev = asin(clamp(dir.y, -1.0, 1.0));
        float ringArc = exp(-abs(elev - 0.52) * 85.0) + exp(-abs(elev - 0.92) * 95.0);
        float meridian = exp(-abs(sin(azim * 6.0)) * 75.0) * smoothstep(0.28, 0.7, y);
        col += uGlowColor * (ringArc * 0.075 + meridian * 0.045);

        // 4. Optional Alborz celestial aurora ribbon
        if (uAuroraStrength > 0.01) {
          float wave = sin(azim * 3.0 + uTime * 0.25 + cloud * 3.5) * 0.12;
          float band = exp(-abs(y - (0.38 + wave)) * 12.0);
          float shimmer = 0.55 + 0.45 * sin(azim * 9.0 - uTime * 0.55 + cloudDetail * 4.0);
          col += mix(uGlowColor, vec3(0.32, 0.95, 0.72), shimmer) * band * uAuroraStrength * 0.48;
        }

        // 5. Optional Damavand volcanic ember underglow near lower clouds
        if (uEmberGlow > 0.01) {
          float emberBand = exp(-max(y + 0.02, 0.0) * 6.8) * (0.45 + 0.55 * cloudDetail);
          col += vec3(1.0, 0.3, 0.08) * emberBand * uEmberGlow * 0.58;
        }

        // 6. Celestial focal disc (Khorshid Solar Corona / Ringed Eclipse / Crescent Halo)
        float angularDist = acos(clamp(dot(dir, sunDir), -1.0, 1.0));
        float halo = exp(-angularDist * 5.2) * 0.42 + exp(-angularDist * 16.0) * 0.55;
        col += uGlowColor * halo * 0.72;

        float coronaRing = smoothstep(0.068, 0.052, angularDist) - smoothstep(0.052, 0.036, angularDist);
        float disc = smoothstep(0.045, 0.037, angularDist);
        vec3 discCol = mix(uSunColor, uZenithColor * 0.35, uEclipseStrength * 0.92);
        col = mix(col, discCol, disc * 0.92);
        col += uSunColor * coronaRing * (0.55 + uEclipseStrength * 0.85);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function sampleRidgeHeight(
  angle: number,
  style: Persian3DBackdropTheme['ridgeStyle'],
  layerSeed: number
): number {
  const a = angle + layerSeed * 1.37;
  const baseWave = Math.sin(a * 3.0) * 0.45 + Math.cos(a * 5.0 + 0.8) * 0.32;
  const fineWave = Math.sin(a * 11.0 + 1.4) * 0.16 + Math.cos(a * 17.0 - 0.5) * 0.09;

  switch (style) {
    case 'lut': {
      // Flat-topped stepped sandstone Kaluts & desert mesas
      const mesaRaw = Math.sin(a * 4.0) * 0.55 + Math.cos(a * 7.0) * 0.35;
      return Math.max(0.15, Math.round((mesaRaw + 0.85) * 3.2) / 3.2 + fineWave * 0.25);
    }
    case 'alborz': {
      // Sharp jagged alpine ridges & pyramidal glacial crags
      const jagged = Math.abs(Math.sin(a * 5.0)) * 0.85 + Math.abs(Math.cos(a * 9.0 + 0.6)) * 0.45;
      return 0.35 + jagged + Math.abs(fineWave) * 0.6;
    }
    case 'damavand': {
      // Tall central volcanic cone behind north (-PI/2) + jagged caldera shoulders
      const northDist = Math.abs(Math.atan2(Math.sin(angle + Math.PI * 0.5), Math.cos(angle + Math.PI * 0.5)));
      const cone = Math.max(0, 1 - northDist / 0.65) * 1.45;
      return 0.28 + cone + Math.abs(baseWave) * 0.42 + Math.abs(fineWave) * 0.4;
    }
    case 'hyrcania': {
      // Soft rolling forested foothills
      return 0.45 + (baseWave + 0.9) * 0.38 + fineWave * 0.28;
    }
    case 'ecbatana': {
      // Stepped geometric mountain rim with citadel terrace breaks
      const terrace = Math.floor((Math.sin(a * 6.0) + 1.2) * 2.5) * 0.22;
      return 0.32 + terrace + Math.abs(baseWave) * 0.34;
    }
    case 'pasargadae':
    case 'persepolis':
    default: {
      // Kuh-e Rahmat stepped limestone cliffs behind Persepolis/Pasargadae
      const cliff = Math.tanh(Math.sin(a * 3.0) * 1.8) * 0.42 + 0.65;
      return 0.28 + cliff + baseWave * 0.24 + fineWave * 0.22;
    }
  }
}

function buildMountainRidgeRing(params: {
  innerRadius: number;
  baseY: number;
  heightScale: number;
  segments: number;
  colorHex: string;
  fogResponsive: boolean;
  style: Persian3DBackdropTheme['ridgeStyle'];
  layerSeed: number;
}): { mesh: THREE.Mesh; geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial } {
  const { innerRadius, baseY, heightScale, segments, colorHex, fogResponsive, style, layerSeed } = params;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const ang = u * Math.PI * 2;
    const rJitter = innerRadius + Math.sin(ang * 7.0 + layerSeed) * 1.4;
    const x = Math.cos(ang) * rJitter;
    const z = Math.sin(ang) * rJitter;
    const h = sampleRidgeHeight(ang, style, layerSeed) * heightScale;

    // Bottom skirt vertex & ridge crest vertex
    positions.push(x, baseY - 5.5, z);
    positions.push(x, baseY + h, z);
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b);
    indices.push(b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.94,
    metalness: 0.04,
    side: THREE.DoubleSide,
    fog: fogResponsive,
  });

  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, geo, mat };
}

function buildDistantSilhouetteLandmarks(
  style: Persian3DBackdropTheme['ridgeStyle'],
  radius: number,
  colorHex: string,
  accentHex: string
): THREE.Group {
  const group = new THREE.Group();
  const silMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.88,
    metalness: 0.1,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.55,
    roughness: 0.35,
  });

  if (style === 'persepolis' || style === 'pasargadae') {
    // Distant Apadana ruined colonnade clusters on flanks (-Z northern arc)
    const angles = [-Math.PI * 0.72, -Math.PI * 0.58, -Math.PI * 0.42, -Math.PI * 0.28];
    const colGeo = new THREE.CylinderGeometry(0.28, 0.34, 4.2, 8);
    const lintelGeo = new THREE.BoxGeometry(2.6, 0.42, 0.6);
    for (let i = 0; i < angles.length; i++) {
      const a = angles[i];
      const cx = Math.cos(a) * radius;
      const cz = Math.sin(a) * radius;
      const cluster = new THREE.Group();
      cluster.position.set(cx, -0.8, cz);
      cluster.rotation.y = -a + Math.PI / 2;

      for (const ox of [-0.9, 0.9]) {
        const col = new THREE.Mesh(colGeo, silMat);
        col.position.set(ox, 2.1, 0);
        cluster.add(col);
      }
      if (i % 2 === 0) {
        const lintel = new THREE.Mesh(lintelGeo, silMat);
        lintel.position.set(0, 4.3, 0);
        cluster.add(lintel);
      }
      group.add(cluster);
    }
  } else if (style === 'ecbatana') {
    // Distant seven-ring citadel watchtowers with glowing signal beacons
    const towerGeo = new THREE.CylinderGeometry(0.62, 0.84, 5.2, 8);
    const beaconGeo = new THREE.SphereGeometry(0.28, 8, 8);
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI * 0.88 + (i / 7) * Math.PI * 0.76;
      const tw = new THREE.Mesh(towerGeo, silMat);
      tw.position.set(Math.cos(a) * radius, 1.4, Math.sin(a) * radius);
      group.add(tw);
      const beacon = new THREE.Mesh(beaconGeo, glowMat);
      beacon.position.set(Math.cos(a) * radius, 4.25, Math.sin(a) * radius);
      group.add(beacon);
    }
  } else if (style === 'lut') {
    // Eroded desert obelisks / sandstone towers
    const spireGeo = new THREE.CylinderGeometry(0.42, 1.15, 5.0, 6);
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.9 + (i / 6) * Math.PI * 0.8;
      const spire = new THREE.Mesh(spireGeo, silMat);
      spire.position.set(Math.cos(a) * radius, 1.3, Math.sin(a) * radius);
      spire.rotation.y = i * 0.9;
      group.add(spire);
    }
  } else if (style === 'hyrcania') {
    // Tall cypress & beech silhouette grove along horizon ridge
    const treeGeo = new THREE.ConeGeometry(1.1, 4.8, 7);
    const trees = new THREE.InstancedMesh(treeGeo, silMat, 18);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 18; i++) {
      const a = (i * Math.PI * 2) / 18;
      const r = radius + (i % 3) * 1.5;
      const sc = 0.8 + (i % 4) * 0.25;
      dummy.position.set(Math.cos(a) * r, 1.1 * sc, Math.sin(a) * r);
      dummy.scale.set(sc, sc * 1.15, sc);
      dummy.updateMatrix();
      trees.setMatrixAt(i, dummy.matrix);
    }
    trees.instanceMatrix.needsUpdate = true;
    group.add(trees);
  } else if (style === 'alborz' || style === 'damavand') {
    // High alpine / volcanic obsidian spires flanking the distant ridge
    const cragGeo = new THREE.ConeGeometry(1.25, 6.2, 5);
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI * 0.92 + (i / 7) * Math.PI * 0.84;
      const crag = new THREE.Mesh(cragGeo, silMat);
      crag.position.set(Math.cos(a) * radius, 1.6, Math.sin(a) * radius);
      crag.rotation.y = i * 1.1;
      crag.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
      group.add(crag);
    }
  }

  return group;
}

function buildShowcaseSanctuaryTerrace(
  theme: Persian3DBackdropTheme,
  isSoftwareGl: boolean
): { group: THREE.Group; floorTex: THREE.CanvasTexture } {
  const group = new THREE.Group();

  const floorTex = createSanctuaryFloorTexture(theme.terraceStone, theme.accentHex);
  const terraceMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.76,
    metalness: 0.14,
  });
  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.8, 0.32, 48), terraceMat);
  terrace.position.set(0, -0.32, 0);
  terrace.receiveShadow = !isSoftwareGl;
  group.add(terrace);

  // Subtle recessed golden astrolabe ring on terrace floor (with polygonOffset, zero Z-fighting)
  const floorRingMat = new THREE.MeshStandardMaterial({
    color: theme.accentHex,
    emissive: theme.accentHex,
    emissiveIntensity: 0.35,
    metalness: 0.82,
    roughness: 0.26,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.35, 48), floorRingMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.set(0, -0.155, 0);
  group.add(outerRing);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: theme.nearMountain,
    roughness: 0.78,
    metalness: 0.1,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: theme.accentHex,
    emissive: theme.accentHex,
    emissiveIntensity: 0.22,
    metalness: 0.85,
    roughness: 0.25,
  });

  // Back & flank sanctuary pillars framing the 3D showcase subject (camera sits around +Z)
  const pillarAngles = [
    -Math.PI * 0.82,
    -Math.PI * 0.64,
    -Math.PI * 0.36,
    -Math.PI * 0.18,
    Math.PI * 0.08,
    Math.PI * 0.92,
  ];
  const shaftGeo = new THREE.CylinderGeometry(0.24, 0.3, 3.6, 12);
  const baseGeo = new THREE.BoxGeometry(0.84, 0.28, 0.84);
  const capGeo = new THREE.CylinderGeometry(0.42, 0.24, 0.26, 12);

  for (const ang of pillarAngles) {
    const px = Math.cos(ang) * 5.8;
    const pz = Math.sin(ang) * 5.8;

    const base = new THREE.Mesh(baseGeo, stoneMat);
    base.position.set(px, -0.02, pz);
    group.add(base);

    const shaft = new THREE.Mesh(shaftGeo, stoneMat);
    shaft.position.set(px, 1.85, pz);
    group.add(shaft);

    const cap = new THREE.Mesh(capGeo, goldMat);
    cap.position.set(px, 3.74, pz);
    group.add(cap);
  }

  return { group, floorTex };
}

function getEffectiveTheme(
  levelIndex: number,
  lightingPreset?: ShowcaseLightingPreset,
  accentOverride?: string
): Persian3DBackdropTheme {
  const idx = Math.max(0, Math.min(PERSIAN_3D_BACKDROPS.length - 1, levelIndex));
  const base = PERSIAN_3D_BACKDROPS[idx];
  const theme: Persian3DBackdropTheme = { ...base, sunDir: [...base.sunDir] as [number, number, number] };

  if (lightingPreset === 'night') {
    theme.zenith = '#050412';
    theme.mid = new THREE.Color(base.mid).lerp(new THREE.Color('#0c102e'), 0.65).getStyle();
    theme.horizon = new THREE.Color(base.horizon).lerp(new THREE.Color('#1d2e5c'), 0.68).getStyle();
    theme.fog = '#0d0c22';
    theme.sunColor = '#dceeff';
    theme.glowColor = '#7fe8ff';
    theme.starVisibility = Math.max(0.88, base.starVisibility);
    theme.eclipseStrength = Math.max(0.4, base.eclipseStrength);
  } else if (lightingPreset === 'forge') {
    theme.zenith = '#16070d';
    theme.mid = new THREE.Color(base.mid).lerp(new THREE.Color('#471316'), 0.65).getStyle();
    theme.horizon = new THREE.Color(base.horizon).lerp(new THREE.Color('#d44d1e'), 0.62).getStyle();
    theme.fog = '#240f15';
    theme.sunColor = '#ffd08a';
    theme.glowColor = '#ff6a2e';
    theme.emberGlow = Math.max(0.58, base.emberGlow);
    theme.starVisibility = Math.min(0.45, base.starVisibility);
  }

  if (accentOverride) {
    theme.accentHex = accentOverride;
    theme.glowColor = new THREE.Color(theme.glowColor).lerp(new THREE.Color(accentOverride), 0.45).getStyle();
  }
  return theme;
}

export function buildPersian3DBackground(options: Persian3DBackgroundOptions): Persian3DBackgroundHandle {
  const { levelIndex, variant, lightingPreset, accentOverride, isSoftwareGl } = options;
  const isCompactArena = variant !== 'puzzle';
  const group = new THREE.Group();

  let currentLevel = levelIndex;
  let currentPreset = lightingPreset;
  let currentAccent = accentOverride;
  let activeTheme = getEffectiveTheme(currentLevel, currentPreset, currentAccent);

  const fogColor = new THREE.Color(activeTheme.fog);
  const skyRadius = isCompactArena ? 36 : 62;

  // 1. Custom GLSL Celestial Persian Sky Dome
  const skyShaderMat = createPersianSkyShader(activeTheme);
  const skyGeo = new THREE.SphereGeometry(skyRadius, 56, 32);
  const skyMesh = new THREE.Mesh(skyGeo, skyShaderMat);
  group.add(skyMesh);

  // 2. Non-grid Fibonacci-spherical Starfield
  const starCount = isSoftwareGl ? 170 : 320;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const starRadius = skyRadius - 3.5;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const palette = [
    new THREE.Color('#fff5d8'),
    new THREE.Color('#b8e4ff'),
    new THREE.Color('#ffd68a'),
  ];

  for (let i = 0; i < starCount; i++) {
    const t = (i + 0.5) / starCount;
    const yNorm = 0.08 + t * 0.9;
    const rHoriz = Math.sqrt(Math.max(0.001, 1 - yNorm * yNorm));
    const theta = i * goldenAngle;

    starPos[i * 3] = Math.cos(theta) * rHoriz * starRadius;
    starPos[i * 3 + 1] = yNorm * starRadius;
    starPos[i * 3 + 2] = Math.sin(theta) * rHoriz * starRadius;

    const c = palette[i % palette.length];
    starCol[i * 3] = c.r;
    starCol[i * 3 + 1] = c.g;
    starCol[i * 3 + 2] = c.b;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starTex = createStarSpriteTexture();
  const starMat = new THREE.PointsMaterial({
    size: isCompactArena ? 0.55 : 0.95,
    map: starTex,
    vertexColors: true,
    transparent: true,
    opacity: activeTheme.starVisibility * 0.85,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  group.add(starPoints);

  // 3. Soft Aerial Horizon Mist Band
  const hazeTex = createHorizonHazeTexture();
  const hazeMat = new THREE.MeshBasicMaterial({
    map: hazeTex,
    color: activeTheme.glowColor,
    transparent: true,
    opacity: 0.24,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  });
  const hazeCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(skyRadius - 6.5, skyRadius - 6.5, isCompactArena ? 10 : 18, 48, 1, true),
    hazeMat
  );
  hazeCylinder.position.y = isCompactArena ? 1.2 : 2.6;
  group.add(hazeCylinder);

  // 4. Procedural Layered 3D Mountain Rings + Persian Silhouette Landmarks + Showcase Sanctuary Terrace
  const dynamicLayerGroup = new THREE.Group();
  group.add(dynamicLayerGroup);

  const disposableTextures: THREE.Texture[] = [starTex, hazeTex];
  let terraceFloorTex: THREE.CanvasTexture | null = null;

  const rebuildThemeLayers = (theme: Persian3DBackdropTheme) => {
    while (dynamicLayerGroup.children.length > 0) {
      const child = dynamicLayerGroup.children[0];
      dynamicLayerGroup.remove(child);
      disposeObject3D(child);
    }
    if (terraceFloorTex) {
      terraceFloorTex.dispose();
      terraceFloorTex = null;
    }

    const farRing = buildMountainRidgeRing({
      innerRadius: isCompactArena ? 24 : 44,
      baseY: isCompactArena ? -1.4 : -2.6,
      heightScale: isCompactArena ? 3.8 : 6.4,
      segments: 72,
      colorHex: theme.farMountain,
      fogResponsive: true,
      style: theme.ridgeStyle,
      layerSeed: 2.4,
    });
    dynamicLayerGroup.add(farRing.mesh);

    const nearRing = buildMountainRidgeRing({
      innerRadius: isCompactArena ? 17.5 : 35,
      baseY: isCompactArena ? -1.1 : -2.0,
      heightScale: isCompactArena ? 2.5 : 4.2,
      segments: 64,
      colorHex: theme.nearMountain,
      fogResponsive: true,
      style: theme.ridgeStyle,
      layerSeed: 0.7,
    });
    dynamicLayerGroup.add(nearRing.mesh);

    const landmarks = buildDistantSilhouetteLandmarks(
      theme.ridgeStyle,
      isCompactArena ? 15.2 : 31.5,
      theme.nearMountain,
      theme.accentHex
    );
    dynamicLayerGroup.add(landmarks);

    if (isCompactArena) {
      const terrace = buildShowcaseSanctuaryTerrace(theme, isSoftwareGl);
      terraceFloorTex = terrace.floorTex;
      dynamicLayerGroup.add(terrace.group);
    }
  };

  rebuildThemeLayers(activeTheme);

  const applyUniforms = (theme: Persian3DBackdropTheme) => {
    skyShaderMat.uniforms.uZenithColor.value.set(theme.zenith);
    skyShaderMat.uniforms.uMidColor.value.set(theme.mid);
    skyShaderMat.uniforms.uHorizonColor.value.set(theme.horizon);
    skyShaderMat.uniforms.uSunColor.value.set(theme.sunColor);
    skyShaderMat.uniforms.uGlowColor.value.set(theme.glowColor);
    skyShaderMat.uniforms.uSunDir.value.set(...theme.sunDir).normalize();
    skyShaderMat.uniforms.uAuroraStrength.value = theme.auroraStrength;
    skyShaderMat.uniforms.uEclipseStrength.value = theme.eclipseStrength;
    skyShaderMat.uniforms.uEmberGlow.value = theme.emberGlow;
    skyShaderMat.uniforms.uCloudIntensity.value = theme.cloudIntensity;

    hazeMat.color.set(theme.glowColor);
    starMat.opacity = theme.starVisibility * 0.85;
    fogColor.set(theme.fog);
  };

  return {
    group,
    fogColor,
    fogDensity: activeTheme.fogDensity,
    skyShaderMat,
    update: (elapsedSec: number, dt: number) => {
      skyShaderMat.uniforms.uTime.value = elapsedSec;
      starPoints.rotation.y += dt * 0.0045;
      starMat.opacity =
        activeTheme.starVisibility * (0.76 + 0.14 * Math.sin(elapsedSec * 1.15));
    },
    setTheme: (nextLevelIndex: number, nextPreset?: ShowcaseLightingPreset, nextAccent?: string) => {
      const prevStyle = activeTheme.ridgeStyle;
      currentLevel = nextLevelIndex;
      currentPreset = nextPreset;
      currentAccent = nextAccent;
      activeTheme = getEffectiveTheme(currentLevel, currentPreset, currentAccent);
      applyUniforms(activeTheme);
      if (prevStyle !== activeTheme.ridgeStyle || nextPreset !== undefined || nextAccent !== undefined) {
        rebuildThemeLayers(activeTheme);
      }
    },
    dispose: () => {
      while (dynamicLayerGroup.children.length > 0) {
        const child = dynamicLayerGroup.children[0];
        dynamicLayerGroup.remove(child);
        disposeObject3D(child);
      }
      if (terraceFloorTex) {
        terraceFloorTex.dispose();
        terraceFloorTex = null;
      }
      for (const tex of disposableTextures) tex.dispose();
      disposeObject3D(skyMesh);
      disposeObject3D(starPoints);
      disposeObject3D(hazeCylinder);
    },
  };
}
