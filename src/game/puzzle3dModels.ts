import * as THREE from 'three';
import { ensurePanoramaLoaded } from './panoramas';
import type { PuzzleMechanicKind, SevenTrialPuzzleDef } from './puzzles';

export interface SculptedFlameHandle {
  group: THREE.Group;
  outerFlame: THREE.Mesh;
  innerFlame: THREE.Mesh;
  sparks: THREE.Group;
}

export interface PuzzleNodeVisual {
  id: number;
  group: THREE.Group;
  rotator: THREE.Group;
  orb: THREE.Object3D;
  orbMat: THREE.MeshPhysicalMaterial;
  ringMat: THREE.MeshPhysicalMaterial;
  hitbox: THREE.Mesh;
  flame?: SculptedFlameHandle;
  emberMat?: THREE.MeshStandardMaterial;
  gear?: THREE.Mesh;
  gyroOuter?: THREE.Mesh;
  gyroInner?: THREE.Mesh;
  emblemGroups?: THREE.Group[];
  dragonEyeMat?: THREE.MeshStandardMaterial;
}

export interface FloorCouplingLink {
  mat: THREE.MeshStandardMaterial;
  nodeIndices: [number, number];
}

export interface MirrorBeamHandles {
  group: THREE.Group;
  emitterSun: THREE.Group;
  emitterOuterRing: THREE.Mesh;
  emitterInnerRing: THREE.Mesh;
  prismLens: THREE.Mesh;
  prismProngs: THREE.Group;
  segments: {
    emitter: { core: THREE.Mesh; halo: THREE.Mesh };
    b01: { core: THREE.Mesh; halo: THREE.Mesh };
    b12: { core: THREE.Mesh; halo: THREE.Mesh };
    b2p: { core: THREE.Mesh; halo: THREE.Mesh };
    gate: { core: THREE.Mesh; halo: THREE.Mesh };
  };
}

export interface BiomeEnvironmentHandles {
  group: THREE.Group;
  brazierFlames: SculptedFlameHandle[];
  brazierLights: THREE.PointLight[];
  magmaMat?: THREE.MeshStandardMaterial;
  runeEmissiveMat?: THREE.MeshStandardMaterial;
  runeSteles?: Array<{ x: number; z: number }>;
  lightShafts?: THREE.Mesh[];
  astrolabeRings?: THREE.Mesh[];
  disposableTextures: THREE.Texture[];
}

const ELEMENT_COLORS = [
  { color: '#ff6a30', emissive: '#ff4212' }, // 0 Fire
  { color: '#7fe8ff', emissive: '#22c7f0' }, // 1 Wind
  { color: '#4da6ff', emissive: '#1e66ff' }, // 2 Water
  { color: '#f2c14e', emissive: '#b57b16' }, // 3 Earth
];

// ---------------------------------------------------------------------------
// Reusable Procedural Geometry Builders (zero primitive cones/octahedrons)
// ---------------------------------------------------------------------------

/**
 * Multi-tongue Zoroastrian sculpted flame using LatheGeometry teardrop profiles
 * + inner bright incandescent core + orbiting spark motes.
 */
export function buildSculptedFlameGroup(
  outerMat: THREE.Material,
  innerMat: THREE.Material,
  scale = 1.0
): SculptedFlameHandle {
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  // Curved teardrop flame silhouette
  const outerPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.14, 0.06),
    new THREE.Vector2(0.2, 0.17),
    new THREE.Vector2(0.16, 0.3),
    new THREE.Vector2(0.08, 0.44),
    new THREE.Vector2(0.015, 0.56),
    new THREE.Vector2(0.0, 0.6),
  ];
  const outerGeo = new THREE.LatheGeometry(outerPts, 14);
  const outerFlame = new THREE.Mesh(outerGeo, outerMat);
  outerFlame.scale.set(1.0, 1.0, 0.88);
  group.add(outerFlame);

  // Side flame tongues for organic silhouette
  for (const s of [-1, 1]) {
    const tongue = new THREE.Mesh(outerGeo, outerMat);
    tongue.scale.set(0.54, 0.68, 0.54);
    tongue.position.set(s * 0.1, 0.04, 0);
    tongue.rotation.z = -s * 0.28;
    group.add(tongue);
  }

  const innerPts = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.085, 0.08),
    new THREE.Vector2(0.11, 0.18),
    new THREE.Vector2(0.055, 0.34),
    new THREE.Vector2(0.0, 0.42),
  ];
  const innerFlame = new THREE.Mesh(new THREE.LatheGeometry(innerPts, 12), innerMat);
  group.add(innerFlame);

  const sparks = new THREE.Group();
  const sparkGeo = new THREE.SphereGeometry(0.024, 6, 6);
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(sparkGeo, innerMat);
    const a = (i * Math.PI) / 2;
    sp.position.set(Math.cos(a) * 0.14, 0.36 + i * 0.07, Math.sin(a) * 0.14);
    sparks.add(sp);
  }
  group.add(sparks);

  return { group, outerFlame, innerFlame, sparks };
}

export function animateFlameHandle(
  handle: SculptedFlameHandle,
  tSec: number,
  phase: number,
  intensity = 1.0
): void {
  const pulseY = (0.9 + Math.sin(tSec * 9.5 + phase) * 0.14) * intensity;
  const pulseXZ = (0.96 + Math.cos(tSec * 7.2 + phase * 1.3) * 0.07) * intensity;
  handle.outerFlame.scale.set(pulseXZ, pulseY, pulseXZ * 0.9);
  handle.outerFlame.rotation.z = Math.sin(tSec * 5.8 + phase) * 0.08;
  handle.outerFlame.rotation.y = tSec * 1.4 + phase;

  handle.innerFlame.scale.set(
    (0.95 + Math.sin(tSec * 11.4 + phase) * 0.08) * intensity,
    (0.92 + Math.cos(tSec * 10.2 + phase) * 0.14) * intensity,
    0.95 * intensity
  );
  handle.sparks.rotation.y = tSec * 2.2 + phase;
  handle.sparks.position.y = Math.sin(tSec * 4.5 + phase) * 0.05;
}

/**
 * Beveled multi-tiered Persian Faravahar / Winged Solar Disc emblem for the North Gate.
 */
export function buildFaravaharWingedSun(goldMat: THREE.Material, lapisMat: THREE.Material): THREE.Group {
  const group = new THREE.Group();

  // Central carved ring + solar gem
  const outerSunRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 10, 28), goldMat);
  group.add(outerSunRing);
  const innerLapisCore = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 20), lapisMat);
  innerLapisCore.rotation.x = Math.PI / 2;
  group.add(innerLapisCore);
  const solarBoss = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), goldMat);
  solarBoss.scale.set(1, 1, 0.6);
  group.add(solarBoss);

  // Sculpted 3-tiered swept feather wing shape
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.2, 0.1);
  wingShape.bezierCurveTo(0.55, 0.22, 1.05, 0.24, 1.42, 0.16);
  wingShape.lineTo(1.26, 0.04);
  wingShape.lineTo(1.36, -0.02);
  wingShape.lineTo(1.12, -0.1);
  wingShape.lineTo(1.2, -0.16);
  wingShape.lineTo(0.86, -0.2);
  wingShape.bezierCurveTo(0.58, -0.18, 0.36, -0.12, 0.2, -0.04);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -0.03);

  const rightWing = new THREE.Mesh(wingGeo, goldMat);
  group.add(rightWing);

  const leftWing = new THREE.Mesh(wingGeo, goldMat);
  leftWing.rotation.y = Math.PI;
  group.add(leftWing);

  // Subtle lapis inlay rib along wings
  for (const s of [-1, 1]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.045, 0.08), lapisMat);
    rib.position.set(s * 0.68, 0.04, 0);
    rib.rotation.z = s * 0.04;
    group.add(rib);
  }

  // Fanned tail feathers below disc
  const tailShape = new THREE.Shape();
  tailShape.moveTo(-0.14, -0.18);
  tailShape.lineTo(0.14, -0.18);
  tailShape.lineTo(0.28, -0.48);
  tailShape.lineTo(0.08, -0.44);
  tailShape.lineTo(0.0, -0.52);
  tailShape.lineTo(-0.08, -0.44);
  tailShape.lineTo(-0.28, -0.48);
  tailShape.closePath();
  const tailMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    }),
    goldMat
  );
  tailMesh.position.z = -0.02;
  group.add(tailMesh);

  // Twin curved scroll tendrils
  for (const s of [-1, 1]) {
    const tendrilCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.14, -0.18, 0),
      new THREE.Vector3(s * 0.36, -0.32, 0.02),
      new THREE.Vector3(s * 0.56, -0.26, 0.02),
    ]);
    const tendril = new THREE.Mesh(new THREE.TubeGeometry(tendrilCurve, 10, 0.026, 6, false), goldMat);
    group.add(tendril);
  }

  return group;
}

/**
 * Architectural Achaemenid Persepolis column with stepped plinth,
 * bell-shaped lotus pedestal (LatheGeometry), 16-fluted shaft, and double-volute capital.
 */
export function buildAchaemenidColumn(
  stoneMat: THREE.Material,
  goldMat: THREE.Material,
  height = 3.8,
  castShadow = false
): THREE.Group {
  const group = new THREE.Group();

  // Stepped square plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.92), stoneMat);
  plinth.position.y = 0.12;
  group.add(plinth);

  // Inverted lotus bell base
  const bellPts = [
    new THREE.Vector2(0.0, 0.24),
    new THREE.Vector2(0.41, 0.24),
    new THREE.Vector2(0.38, 0.36),
    new THREE.Vector2(0.3, 0.48),
    new THREE.Vector2(0.33, 0.56),
    new THREE.Vector2(0.28, 0.62),
  ];
  const bellBase = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 16), stoneMat);
  group.add(bellBase);

  const goldBaseTorus = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 8, 20), goldMat);
  goldBaseTorus.rotation.x = Math.PI / 2;
  goldBaseTorus.position.y = 0.58;
  group.add(goldBaseTorus);

  // 16-flute shaft simulated via fluted radial ribs around core cylinder
  const shaftH = Math.max(1.4, height - 1.15);
  const shaftY = 0.62 + shaftH * 0.5;
  const coreShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.27, shaftH, 16), stoneMat);
  coreShaft.position.y = shaftY;
  coreShaft.castShadow = castShadow;
  coreShaft.receiveShadow = castShadow;
  group.add(coreShaft);

  // Subtle carved vertical flutes (8 opposing ridge cylinders around shaft)
  const fluteGeo = new THREE.CylinderGeometry(0.032, 0.038, shaftH * 0.96, 6);
  for (let f = 0; f < 10; f++) {
    const ang = (f * Math.PI * 2) / 10;
    const flute = new THREE.Mesh(fluteGeo, stoneMat);
    flute.position.set(Math.cos(ang) * 0.235, shaftY, Math.sin(ang) * 0.235);
    group.add(flute);
  }

  const neckY = 0.62 + shaftH;
  // Palm-leaf / lotus capital collar
  const lotusPts = [
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.33, 0.14),
    new THREE.Vector2(0.39, 0.28),
    new THREE.Vector2(0.29, 0.34),
  ];
  const lotusCap = new THREE.Mesh(new THREE.LatheGeometry(lotusPts, 16), goldMat);
  lotusCap.position.y = neckY;
  group.add(lotusCap);

  // Double-scroll volute + Persepolis twin-protome saddle capital
  const saddleY = neckY + 0.42;
  const voluteBox = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.52), stoneMat);
  voluteBox.position.y = saddleY;
  group.add(voluteBox);

  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.042, 8, 14), goldMat);
    horn.position.set(s * 0.46, saddleY + 0.02, 0);
    group.add(horn);
  }

  const abacus = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.16, 0.92), stoneMat);
  abacus.position.y = saddleY + 0.2;
  group.add(abacus);

  return group;
}

// ---------------------------------------------------------------------------
// Node Sculpture Builders (All 7 Khan Mechanics)
// ---------------------------------------------------------------------------

function buildSteppedPedestalBase(
  stoneMat: THREE.Material,
  goldMat: THREE.Material,
  castShadow: boolean
): THREE.Group {
  const baseGroup = new THREE.Group();

  // Octagonal lower plinth
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.66, 0.18, 8), stoneMat);
  lower.position.y = 0.09;
  lower.receiveShadow = castShadow;
  baseGroup.add(lower);

  // Lathe-turned tapered Zoroastrian / Achaemenid altar shaft
  const shaftPts = [
    new THREE.Vector2(0.0, 0.18),
    new THREE.Vector2(0.5, 0.18),
    new THREE.Vector2(0.43, 0.3),
    new THREE.Vector2(0.33, 0.48),
    new THREE.Vector2(0.31, 0.72),
    new THREE.Vector2(0.45, 0.88),
    new THREE.Vector2(0.52, 0.98),
    new THREE.Vector2(0.0, 0.98),
  ];
  const shaft = new THREE.Mesh(new THREE.LatheGeometry(shaftPts, 16), stoneMat);
  shaft.castShadow = castShadow;
  shaft.receiveShadow = castShadow;
  baseGroup.add(shaft);

  // Bronze waist collar & upper crown rim
  const waistRing = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.036, 8, 24), goldMat);
  waistRing.rotation.x = Math.PI / 2;
  waistRing.position.y = 0.58;
  baseGroup.add(waistRing);

  const topTrim = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.038, 8, 24), goldMat);
  topTrim.rotation.x = Math.PI / 2;
  topTrim.position.y = 0.98;
  baseGroup.add(topTrim);

  return baseGroup;
}

function buildSunMedallionGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const rays = 12;
  for (let i = 0; i < rays * 2; i++) {
    const a = (i * Math.PI) / rays;
    const r = i % 2 === 0 ? 0.36 : 0.21;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.04);
  return geo;
}

function buildHyrcanianLeafGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.36);
  s.bezierCurveTo(0.28, -0.22, 0.34, 0.14, 0, 0.42);
  s.bezierCurveTo(-0.34, 0.14, -0.28, -0.22, 0, -0.36);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.03);
  return geo;
}

function buildCrescentMoonGeo(): THREE.BufferGeometry {
  const outer = new THREE.Shape();
  outer.absarc(0, 0, 0.34, Math.PI * 0.32, Math.PI * 1.68, false);
  outer.absarc(0.16, 0, 0.26, Math.PI * 1.56, Math.PI * 0.44, true);
  outer.closePath();
  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.0375);
  return geo;
}

function buildStarGeo(points: number, outerR: number, innerR: number, depth = 0.06): THREE.BufferGeometry {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function buildGearCogwheelGeo(teeth = 12, outerR = 0.58, innerR = 0.46, holeR = 0.24): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.46;
    const a3 = a0 + step * 0.64;
    const pts: Array<[number, number]> = [
      [Math.cos(a0) * innerR, Math.sin(a0) * innerR],
      [Math.cos(a1) * outerR, Math.sin(a1) * outerR],
      [Math.cos(a2) * outerR, Math.sin(a2) * outerR],
      [Math.cos(a3) * innerR, Math.sin(a3) * innerR],
    ];
    for (let k = 0; k < pts.length; k++) {
      if (i === 0 && k === 0) shape.moveTo(pts[k][0], pts[k][1]);
      else shape.lineTo(pts[k][0], pts[k][1]);
    }
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0.045, 0);
  return geo;
}

function buildQuartzShardGeo(radius: number, height: number): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(radius, 0.02),
    new THREE.Vector2(radius * 0.92, height * 0.68),
    new THREE.Vector2(radius * 0.38, height * 0.88),
    new THREE.Vector2(0.0, height),
  ];
  return new THREE.LatheGeometry(pts, 6);
}

/**
 * Persian Azhdaha (Dragon) head pointer aimed along local -Z for Linked Rings puzzle.
 */
function buildPersianDragonHead(
  armorMat: THREE.Material,
  goldMat: THREE.Material,
  eyeMat: THREE.Material
): THREE.Group {
  const dragon = new THREE.Group();

  // Armored cranium & brow
  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.36), armorMat);
  cranium.position.set(0, 0.06, 0.06);
  dragon.add(cranium);

  // Tapered sculpted snout pointing along -Z
  const snoutShape = new THREE.Shape();
  snoutShape.moveTo(-0.14, 0);
  snoutShape.lineTo(0.14, 0);
  snoutShape.lineTo(0.08, 0.42);
  snoutShape.lineTo(0, 0.48);
  snoutShape.lineTo(-0.08, 0.42);
  snoutShape.closePath();
  const snoutGeo = new THREE.ExtrudeGeometry(snoutShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  snoutGeo.rotateX(-Math.PI / 2);
  const snout = new THREE.Mesh(snoutGeo, armorMat);
  snout.position.set(0, 0.02, -0.06);
  dragon.add(snout);

  // Lower jaw + gold fangs
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.32), goldMat);
  jaw.position.set(0, -0.05, -0.2);
  jaw.rotation.x = 0.12;
  dragon.add(jaw);

  // Nasal crest horn + two swept curved horns
  const crestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.12, -0.34),
    new THREE.Vector3(0, 0.22, -0.18),
    new THREE.Vector3(0, 0.28, 0.04),
  ]);
  const nasalCrest = new THREE.Mesh(new THREE.TubeGeometry(crestCurve, 10, 0.028, 6, false), goldMat);
  dragon.add(nasalCrest);

  for (const s of [-1, 1]) {
    const hornCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.13, 0.15, 0.06),
      new THREE.Vector3(s * 0.22, 0.28, 0.22),
      new THREE.Vector3(s * 0.26, 0.35, 0.38),
    ]);
    const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 10, 0.032, 6, false), goldMat);
    dragon.add(horn);

    // Brow ridge & glowing dragon eyes
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.18), goldMat);
    brow.position.set(s * 0.14, 0.13, -0.1);
    brow.rotation.z = s * 0.24;
    dragon.add(brow);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), eyeMat);
    eye.position.set(s * 0.14, 0.09, -0.14);
    dragon.add(eye);
  }

  return dragon;
}

/**
 * Builds an authentic, composite 3D sculpture for a puzzle node (zero raw cone/octahedron/dodecahedron nodes).
 */
export function buildPuzzleNodeSculpture(params: {
  id: number;
  x: number;
  z: number;
  mechanic: PuzzleMechanicKind;
  biomeAccent: string;
  stoneMat: THREE.Material;
  goldMat: THREE.Material;
  isSoftwareGl: boolean;
}): PuzzleNodeVisual {
  const { id, x, z, mechanic, biomeAccent, stoneMat, goldMat, isSoftwareGl } = params;

  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Common stepped altar pedestal
  const baseGroup = buildSteppedPedestalBase(stoneMat, goldMat, !isSoftwareGl);
  group.add(baseGroup);

  const ringMat = new THREE.MeshPhysicalMaterial({
    color: '#887c9a',
    emissive: biomeAccent,
    emissiveIntensity: 0.2,
    metalness: 0.86,
    roughness: 0.2,
    anisotropy: 0.6,
    clearcoat: 0.45,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.045, 8, 32), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0.03, 0);
  group.add(ring);

  const rotator = new THREE.Group();
  rotator.position.set(0, 1.3, 0);
  group.add(rotator);

  const isMirrorNode = mechanic === 'mirrors';
  const orbMat = new THREE.MeshPhysicalMaterial({
    color: '#6b657d',
    emissive: biomeAccent,
    emissiveIntensity: 0.18,
    roughness: mechanic === 'ice_toggle' ? 0.08 : 0.16,
    metalness: isMirrorNode ? 0.94 : mechanic === 'ice_toggle' ? 0.12 : 0.35,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
    iridescence: 0.62,
    iridescenceIOR: 1.45,
    transmission: isSoftwareGl || isMirrorNode ? 0 : mechanic === 'ice_toggle' ? 0.55 : 0.25,
    ior: 1.62,
    thickness: 0.7,
    transparent: !isSoftwareGl && !isMirrorNode && mechanic === 'ice_toggle',
    opacity: 0.94,
  });

  let orbObj: THREE.Object3D = new THREE.Group();
  let flame: SculptedFlameHandle | undefined;
  let emberMat: THREE.MeshStandardMaterial | undefined;
  let gear: THREE.Mesh | undefined;
  let gyroOuter: THREE.Mesh | undefined;
  let gyroInner: THREE.Mesh | undefined;
  let emblemGroups: THREE.Group[] | undefined;
  let dragonEyeMat: THREE.MeshStandardMaterial | undefined;

  if (mechanic === 'braziers') {
    // Atashkadeh bronze lotus fire bowl atop pedestal
    const bowlPts = [
      new THREE.Vector2(0.0, 0.96),
      new THREE.Vector2(0.24, 0.98),
      new THREE.Vector2(0.46, 1.12),
      new THREE.Vector2(0.54, 1.24),
      new THREE.Vector2(0.46, 1.26),
      new THREE.Vector2(0.28, 1.16),
      new THREE.Vector2(0.0, 1.14),
    ];
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 18), goldMat);
    bowl.castShadow = !isSoftwareGl;
    group.add(bowl);

    // Charcoal & glowing ember dome inside chalice
    emberMat = new THREE.MeshStandardMaterial({
      color: '#46221c',
      emissive: '#ff4810',
      emissiveIntensity: 0.18,
      roughness: 0.85,
    });
    const embers = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), emberMat);
    embers.scale.set(1, 0.42, 1);
    embers.position.y = 1.17;
    group.add(embers);

    const innerFlameMat = new THREE.MeshStandardMaterial({
      color: '#fff6be',
      emissive: '#ffd25c',
      emissiveIntensity: 1.32,
      roughness: 0.2,
    });
    flame = buildSculptedFlameGroup(orbMat, innerFlameMat, 1.15);
    rotator.position.set(0, 1.22, 0);
    rotator.add(flame.group);
    orbObj = flame.group;
  } else if (mechanic === 'sequence') {
    // Carved gold numeral bars (1..3) mounted on front plinth face
    for (let p = 0; p <= id; p++) {
      const pip = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.26, 0.06), goldMat);
      pip.position.set((p - id * 0.5) * 0.16, 0.55, 0.43);
      group.add(pip);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), goldMat);
      cap.position.set((p - id * 0.5) * 0.16, 0.7, 0.43);
      group.add(cap);
    }

    const relicGroup = new THREE.Group();
    // Ornate framing crescent cradle
    const cradle = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.028, 8, 28), goldMat);
    relicGroup.add(cradle);

    if (id === 0) {
      // 1) Achaemenid 12-Ray Sun Medallion
      const sunMesh = new THREE.Mesh(buildSunMedallionGeo(), orbMat);
      relicGroup.add(sunMesh);
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), goldMat);
      boss.scale.set(1, 1, 0.65);
      relicGroup.add(boss);
    } else if (id === 1) {
      // 2) Hyrcanian Sacred Leaf
      const leafMesh = new THREE.Mesh(buildHyrcanianLeafGeo(), orbMat);
      relicGroup.add(leafMesh);
      const midRib = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.62, 8), goldMat);
      relicGroup.add(midRib);
    } else {
      // 3) Silver Crescent Moon + Morning Star
      const moonMesh = new THREE.Mesh(buildCrescentMoonGeo(), orbMat);
      moonMesh.position.x = -0.05;
      relicGroup.add(moonMesh);
      const starMesh = new THREE.Mesh(buildStarGeo(8, 0.14, 0.06, 0.05), goldMat);
      starMesh.position.set(0.14, 0.0, 0.01);
      relicGroup.add(starMesh);
    }

    rotator.position.set(0, 1.46, 0);
    rotator.add(relicGroup);
    orbObj = relicGroup;
  } else if (mechanic === 'mirrors') {
    // Ornate Astrolabe bronze yoke + engraved azimuth collar + concave parabolic silver mirror
    const azimuthRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 8, 28), goldMat);
    azimuthRing.rotation.x = Math.PI / 2;
    azimuthRing.position.y = 1.02;
    group.add(azimuthRing);

    const yoke = new THREE.Group();
    const yokeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.16, 12), goldMat);
    yokeBase.position.y = -0.26;
    yoke.add(yokeBase);
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.09), goldMat);
      arm.position.set(s * 0.44, 0.0, 0);
      yoke.add(arm);
    }
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.1), goldMat);
    crossBar.position.y = -0.22;
    yoke.add(crossBar);

    // Tilted 45-deg parabolic mirror dish (reflecting surface + pointer aimed along -Z)
    const mirrorMount = new THREE.Group();
    const backPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.06, 24), goldMat);
    backPlate.rotation.x = Math.PI / 2;
    backPlate.position.z = 0.025;
    mirrorMount.add(backPlate);

    const frameRim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.042, 10, 28), goldMat);
    mirrorMount.add(frameRim);

    const mirrorFace = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.04, 24), orbMat);
    mirrorFace.rotation.x = Math.PI / 2;
    mirrorFace.position.z = -0.02;
    mirrorMount.add(mirrorFace);

    // Sculpted bronze sun-collimator arrow extending strictly along -Z so aim direction is unmistakable
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.32, 10), goldMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.0, -0.26);
    mirrorMount.add(barrel);

    const tipFin = new THREE.Mesh(buildStarGeo(4, 0.13, 0.05, 0.04), goldMat);
    tipFin.rotation.x = Math.PI / 2;
    tipFin.position.set(0, 0.0, -0.42);
    mirrorMount.add(tipFin);

    yoke.add(mirrorMount);
    rotator.position.set(0, 1.38, 0);
    rotator.add(yoke);
    orbObj = mirrorFace;
  } else if (mechanic === 'ice_toggle') {
    // Sculpted icicle frost collar around pedestal lip
    const frostCollar = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.32, 0.78),
          new THREE.Vector2(0.55, 0.96),
          new THREE.Vector2(0.46, 1.04),
          new THREE.Vector2(0.0, 1.04),
        ],
        12
      ),
      orbMat
    );
    group.add(frostCollar);

    // 5-shard asymmetric hexagonal alpine quartz crystal cluster
    const cluster = new THREE.Group();
    const centerShard = new THREE.Mesh(buildQuartzShardGeo(0.17, 0.72), orbMat);
    centerShard.position.y = -0.22;
    centerShard.castShadow = !isSoftwareGl;
    cluster.add(centerShard);

    const satellites: Array<[number, number, number, number, number]> = [
      [0.16, 0.08, 0.25, 0.11, 0.48],
      [-0.17, 0.04, -0.22, 0.1, 0.44],
      [0.06, -0.17, 0.24, 0.095, 0.42],
      [-0.08, 0.16, -0.2, 0.09, 0.38],
    ];
    for (const [sx, sz, tilt, rad, ht] of satellites) {
      const sh = new THREE.Mesh(buildQuartzShardGeo(rad, ht), orbMat);
      sh.position.set(sx, -0.2, sz);
      sh.rotation.z = -sx * 1.45;
      sh.rotation.x = sz * 1.45 + tilt * 0.25;
      cluster.add(sh);
    }

    gyroOuter = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.024, 8, 28), goldMat);
    gyroOuter.rotation.x = Math.PI * 0.35;
    cluster.add(gyroOuter);

    rotator.position.set(0, 1.32, 0);
    rotator.add(cluster);
    orbObj = cluster;
  } else if (mechanic === 'linked_rings') {
    // 12-tooth bronze interlocking gear cogwheel atop pedestal collar
    gear = new THREE.Mesh(buildGearCogwheelGeo(12, 0.62, 0.48, 0.22), goldMat);
    gear.position.y = 1.02;
    group.add(gear);

    dragonEyeMat = new THREE.MeshStandardMaterial({
      color: '#fff1a6',
      emissive: '#ff6224',
      emissiveIntensity: 0.95,
    });
    const dragonHead = buildPersianDragonHead(orbMat, goldMat, dragonEyeMat);
    rotator.position.set(0, 1.34, 0);
    rotator.add(dragonHead);
    orbObj = dragonHead;
  } else if (mechanic === 'elements') {
    // Fixed carved badge on front plinth showing the target element color for this altar (0=Fire,1=Wind,2=Water,3=Earth)
    const targetCol = ELEMENT_COLORS[id % 4];
    const badgeMat = new THREE.MeshStandardMaterial({
      color: targetCol.color,
      emissive: targetCol.emissive,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.35,
    });
    const badgeFrame = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.028, 8, 20), goldMat);
    badgeFrame.position.set(0, 0.6, 0.39);
    group.add(badgeFrame);
    const badgeGem = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 16), badgeMat);
    badgeGem.rotation.x = Math.PI / 2;
    badgeGem.position.set(0, 0.6, 0.38);
    group.add(badgeGem);

    // 4 distinct switchable 3D element emblem sub-groups
    emblemGroups = [];

    // 0: Fire (Chalice + Sculpted Flame)
    const fireGrp = new THREE.Group();
    const miniChalice = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.12, 0.16, 12), goldMat);
    miniChalice.position.y = -0.2;
    fireGrp.add(miniChalice);
    const fireHandle = buildSculptedFlameGroup(
      orbMat,
      new THREE.MeshStandardMaterial({ color: '#fff3a8', emissive: '#ffae38', emissiveIntensity: 1.2 }),
      0.85
    );
    fireHandle.group.position.y = -0.14;
    fireGrp.add(fireHandle.group);
    emblemGroups.push(fireGrp);

    // 1: Wind (Twin helical ribbon vortices + silver wind ring)
    const windGrp = new THREE.Group();
    for (let w = 0; w < 2; w++) {
      const helixPts: THREE.Vector3[] = [];
      for (let s = 0; s <= 16; s++) {
        const u = s / 16;
        const ang = u * Math.PI * 2.5 + w * Math.PI;
        const rad = 0.08 + Math.sin(u * Math.PI) * 0.22;
        helixPts.push(new THREE.Vector3(Math.cos(ang) * rad, -0.24 + u * 0.56, Math.sin(ang) * rad));
      }
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 20, 0.028, 6, false),
        orbMat
      );
      windGrp.add(tube);
    }
    const windRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.024, 8, 24), goldMat);
    windRing.rotation.x = Math.PI * 0.38;
    windGrp.add(windRing);
    emblemGroups.push(windGrp);

    // 2: Water (Lapis lotus saucer + suspended Lathe droplet + ripple torus)
    const waterGrp = new THREE.Group();
    const saucer = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, -0.26),
          new THREE.Vector2(0.28, -0.2),
          new THREE.Vector2(0.32, -0.14),
          new THREE.Vector2(0.22, -0.16),
        ],
        16
      ),
      goldMat
    );
    waterGrp.add(saucer);
    const dropPts = [
      new THREE.Vector2(0.0, -0.12),
      new THREE.Vector2(0.18, -0.04),
      new THREE.Vector2(0.2, 0.08),
      new THREE.Vector2(0.11, 0.22),
      new THREE.Vector2(0.0, 0.36),
    ];
    const droplet = new THREE.Mesh(new THREE.LatheGeometry(dropPts, 16), orbMat);
    waterGrp.add(droplet);
    const ripple = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 8, 24), orbMat);
    ripple.rotation.x = Math.PI / 2;
    ripple.position.y = -0.15;
    waterGrp.add(ripple);
    emblemGroups.push(waterGrp);

    // 3: Earth (Stepped Pasargadae Ziggurat monolith framed by bronze earth collar)
    const earthGrp = new THREE.Group();
    for (let t = 0; t < 4; t++) {
      const sz = 0.44 - t * 0.095;
      const tier = new THREE.Mesh(new THREE.BoxGeometry(sz, 0.11, sz), t % 2 === 0 ? orbMat : goldMat);
      tier.position.y = -0.18 + t * 0.11;
      earthGrp.add(tier);
    }
    const earthCrest = new THREE.Mesh(buildStarGeo(4, 0.14, 0.06, 0.05), goldMat);
    earthCrest.position.y = 0.28;
    earthGrp.add(earthCrest);
    emblemGroups.push(earthGrp);

    rotator.position.set(0, 1.34, 0);
    for (const eg of emblemGroups) {
      rotator.add(eg);
    }
    orbObj = emblemGroups[0];
  } else {
    // 'heptagon': Counter-rotating Median brass armillary rings cradling an 8-point Imperial Star-Lotus
    const starCore = new THREE.Mesh(buildStarGeo(8, 0.28, 0.13, 0.09), orbMat);
    rotator.position.set(0, 1.42, 0);
    rotator.add(starCore);

    gyroOuter = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.028, 8, 32), goldMat);
    gyroOuter.rotation.x = Math.PI * 0.25;
    rotator.add(gyroOuter);

    gyroInner = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.022, 8, 28), goldMat);
    gyroInner.rotation.y = Math.PI * 0.35;
    rotator.add(gyroInner);

    orbObj = starCore;
  }

  const hitbox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.88, 2.1, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.position.set(0, 1.05, 0);
  hitbox.userData.nodeId = id;
  group.add(hitbox);

  return {
    id,
    group,
    rotator,
    orb: orbObj,
    orbMat,
    ringMat,
    hitbox,
    flame,
    emberMat,
    gear,
    gyroOuter,
    gyroInner,
    emblemGroups,
    dragonEyeMat,
  };
}

/**
 * Inlaid floor bronze conduit lines linking interdependent puzzle pedestals
 * (Linked Rings chain 0->1->2, Heptagon closed 7-ring perimeter).
 */
export function buildPuzzleFloorCouplings(
  mechanic: PuzzleMechanicKind,
  nodes: Array<{ id: number; x: number; z: number }>,
  accentHex: string
): { group: THREE.Group; links: FloorCouplingLink[] } {
  const group = new THREE.Group();
  const links: FloorCouplingLink[] = [];

  const pairs: Array<[number, number]> = [];
  if (mechanic === 'linked_rings' && nodes.length >= 3) {
    pairs.push([0, 1], [1, 2]);
  } else if (mechanic === 'heptagon' && nodes.length >= 7) {
    for (let i = 0; i < nodes.length; i++) {
      pairs.push([i, (i + 1) % nodes.length]);
    }
  }

  for (const [aIdx, bIdx] of pairs) {
    const a = nodes[aIdx];
    const b = nodes[bIdx];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const mat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.75,
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, Math.max(0.2, len - 1.35)), mat);
    beam.position.set((a.x + b.x) * 0.5, 0.02, (a.z + b.z) * 0.5);
    beam.rotation.y = Math.atan2(dx, dz);
    group.add(beam);
    links.push({ mat, nodeIndices: [aIdx, bIdx] });
  }

  return { group, links };
}

/**
 * High-craft Sun Emitter Astrolabe + Optical Gate Prism Chalice + Dual-Layer Volumetric Beams
 * for the Khan 3 (Lut Desert) Mirror Puzzle.
 */
export function buildMirrorOpticsRig(
  stoneMat: THREE.Material,
  goldMat: THREE.Material,
  isSoftwareGl: boolean
): MirrorBeamHandles {
  const group = new THREE.Group();

  // Sun Emitter Monument at (-3.6, 4.4)
  const emitterBase = buildSteppedPedestalBase(stoneMat, goldMat, !isSoftwareGl);
  emitterBase.position.set(-3.6, 0, 4.4);
  group.add(emitterBase);

  const emitterSun = new THREE.Group();
  emitterSun.position.set(-3.6, 1.38, 4.4);
  const sunSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 16, 14),
    new THREE.MeshStandardMaterial({
      color: '#fff6c4',
      emissive: '#ffb833',
      emissiveIntensity: 1.25,
      roughness: 0.15,
    })
  );
  emitterSun.add(sunSphere);
  const emitterOuterRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 8, 28), goldMat);
  emitterSun.add(emitterOuterRing);
  const emitterInnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.022, 8, 24), goldMat);
  emitterInnerRing.rotation.x = Math.PI / 2;
  emitterSun.add(emitterInnerRing);
  group.add(emitterSun);

  // Gate Prism Chalice at (0, -2.6)
  const prismBase = buildSteppedPedestalBase(stoneMat, goldMat, !isSoftwareGl);
  prismBase.position.set(0, 0, -2.6);
  group.add(prismBase);

  const prismProngs = new THREE.Group();
  prismProngs.position.set(0, 1.05, -2.6);
  for (let p = 0; p < 4; p++) {
    const ang = (p * Math.PI) / 2 + Math.PI / 4;
    const prongCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 0.24, -0.05, Math.sin(ang) * 0.24),
      new THREE.Vector3(Math.cos(ang) * 0.34, 0.2, Math.sin(ang) * 0.34),
      new THREE.Vector3(Math.cos(ang) * 0.22, 0.45, Math.sin(ang) * 0.22),
    ]);
    const prong = new THREE.Mesh(new THREE.TubeGeometry(prongCurve, 10, 0.028, 6, false), goldMat);
    prismProngs.add(prong);
  }
  group.add(prismProngs);

  // Biconvex polished Lathe optical lens (no octahedral prism)
  const lensPts = [
    new THREE.Vector2(0.0, -0.24),
    new THREE.Vector2(0.18, -0.18),
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.18, 0.18),
    new THREE.Vector2(0.0, 0.24),
  ];
  const prismLens = new THREE.Mesh(
    new THREE.LatheGeometry(lensPts, 20),
    new THREE.MeshPhysicalMaterial({
      color: '#a8f2ff',
      emissive: '#ffd24c',
      emissiveIntensity: 0.45,
      roughness: 0.06,
      metalness: 0.08,
      iridescence: 0.9,
      clearcoat: 1.0,
      transmission: isSoftwareGl ? 0 : 0.62,
      ior: 1.68,
      thickness: 0.7,
      transparent: true,
      opacity: 0.92,
    })
  );
  prismLens.position.set(0, 1.38, -2.6);
  group.add(prismLens);

  const makeBeamPair = (ax: number, az: number, bx: number, bz: number) => {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, len, 10),
      new THREE.MeshBasicMaterial({ color: '#fff8c4' })
    );
    const halo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, len, 10),
      new THREE.MeshBasicMaterial({
        color: '#ffbe3d',
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    for (const m of [core, halo]) {
      m.position.set((ax + bx) * 0.5, 1.38, (az + bz) * 0.5);
      m.rotation.order = 'YXZ';
      m.rotation.y = Math.atan2(dx, dz);
      m.rotation.x = Math.PI / 2;
      group.add(m);
    }
    return { core, halo };
  };

  return {
    group,
    emitterSun,
    emitterOuterRing,
    emitterInnerRing,
    prismLens,
    prismProngs,
    segments: {
      emitter: makeBeamPair(-3.6, 4.4, -3.6, 1.0),
      b01: makeBeamPair(-3.6, 1.0, 3.4, 1.0),
      b12: makeBeamPair(3.4, 1.0, 3.4, -2.6),
      b2p: makeBeamPair(3.4, -2.6, 0, -2.6),
      gate: makeBeamPair(0, -2.6, 0, -6.0),
    },
  };
}

// ---------------------------------------------------------------------------
// Horizon-Aligned Stitched Panorama Cylinder Backdrop
// ---------------------------------------------------------------------------

const panoRingCache = new Map<number, HTMLCanvasElement>();

/**
 * Generates a vertically alpha-feathered 2048x512 stitched panorama horizon band
 * aligned for a CylinderGeometry around the third-person camera eye level.
 */
export async function getPanoramaHorizonCylinderCanvas(levelIndex: number): Promise<HTMLCanvasElement | null> {
  const idx = Math.max(0, Math.min(6, levelIndex));
  const cached = panoRingCache.get(idx);
  if (cached) return cached;

  const pano = await ensurePanoramaLoaded(idx);
  if (!pano) return null;

  const W = 2048;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const scaleX = W / Math.max(1, pano.width);
  for (const seg of pano.segments) {
    const dx = seg.offsetX * scaleX;
    const dw = seg.width * scaleX;
    ctx.drawImage(seg.canvas, 0, 0, seg.width, pano.height, dx, 0, dw + 1, H);
  }

  // Feather top & bottom alpha edges cleanly into the sky dome & outer abyss
  ctx.globalCompositeOperation = 'destination-in';
  const alphaMask = ctx.createLinearGradient(0, 0, 0, H);
  alphaMask.addColorStop(0.0, 'rgba(0,0,0,0)');
  alphaMask.addColorStop(0.18, 'rgba(0,0,0,0.92)');
  alphaMask.addColorStop(0.84, 'rgba(0,0,0,0.95)');
  alphaMask.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = alphaMask;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';

  panoRingCache.set(idx, canvas);
  return canvas;
}

// ---------------------------------------------------------------------------
// Grounded Sanctuary Causeway + Biome-Specific 3D Environment Amphitheater
// ---------------------------------------------------------------------------

function createRoughTerrainTexture(baseHex: string, veinHex: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const x = (i * 89) % 256;
    const y = (i * 151) % 256;
    const w = 6 + (i % 18);
    const h = 4 + (i % 12);
    ctx.fillStyle = i % 3 === 0 ? `${veinHex}22` : i % 2 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createCarvedRuneTextures(
  stoneHex: string,
  accentHex: string,
  maxAniso: number
): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  const e = document.createElement('canvas');
  c.width = w;
  c.height = h;
  e.width = w;
  e.height = h;
  const ctx = c.getContext('2d')!;
  const ectx = e.getContext('2d')!;

  ctx.fillStyle = stoneHex;
  ctx.fillRect(0, 0, w, h);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // Subtle carved stone grain
  for (let i = 0; i < 420; i++) {
    const px = (i * 73) % w;
    const py = (i * 139) % h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(px, py, 5 + (i % 8), 3 + (i % 5));
  }

  // Carved double border frame
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 16, w - 28, h - 32);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 26, w - 48, h - 52);

  ectx.strokeStyle = '#606060';
  ectx.lineWidth = 3;
  ectx.strokeRect(14, 16, w - 28, h - 32);

  // Top Achaemenid 12-petal rosette lotus medallion
  for (const g of [ctx, ectx]) {
    g.strokeStyle = g === ctx ? '#f8da86' : '#ffffff';
    g.lineWidth = 2.6;
    g.beginPath();
    g.arc(w / 2, 76, 26, 0, Math.PI * 2);
    g.stroke();
    for (let k = 0; k < 12; k++) {
      const ang = (k * Math.PI * 2) / 12;
      g.beginPath();
      g.moveTo(w / 2 + Math.cos(ang) * 8, 76 + Math.sin(ang) * 8);
      g.lineTo(w / 2 + Math.cos(ang) * 24, 76 + Math.sin(ang) * 24);
      g.stroke();
    }
  }

  // Geometric Old-Persian cuneiform wedge glyph rows
  const drawWedge = (g: CanvasRenderingContext2D, x: number, y: number, len: number, angle: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.beginPath();
    g.moveTo(0, -3.5);
    g.lineTo(len, 0);
    g.lineTo(0, 3.5);
    g.closePath();
    g.fill();
    g.restore();
  };

  for (let row = 0; row < 7; row++) {
    const ry = 138 + row * 48;
    for (let col = 0; col < 4; col++) {
      const cx = 56 + col * 48;
      const seed = row * 7 + col * 3;
      const angle = seed % 3 === 0 ? Math.PI / 2 : seed % 3 === 1 ? 0 : Math.PI / 4;
      ctx.fillStyle = '#ffe9a8';
      ectx.fillStyle = '#ffffff';
      drawWedge(ctx, cx - 8, ry - 6, 18, angle);
      drawWedge(ectx, cx - 8, ry - 6, 18, angle);
      drawWedge(ctx, cx + 6, ry + 5, 14, angle + Math.PI * 0.5);
      drawWedge(ectx, cx + 6, ry + 5, 14, angle + Math.PI * 0.5);
      if (seed % 2 === 0) {
        drawWedge(ctx, cx - 10, ry + 8, 12, 0);
        drawWedge(ectx, cx - 10, ry + 8, 12, 0);
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const emissiveMap = new THREE.CanvasTexture(e);
  emissiveMap.anisotropy = maxAniso;

  return { map, emissiveMap };
}

function createLightShaftTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255, 250, 225, 0)');
  grad.addColorStop(0.22, 'rgba(255, 246, 205, 0.72)');
  grad.addColorStop(0.7, 'rgba(255, 236, 180, 0.36)');
  grad.addColorStop(1, 'rgba(255, 230, 165, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  // Subtle vertical volumetric ray striations
  ctx.globalCompositeOperation = 'destination-in';
  const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
  hGrad.addColorStop(0, 'rgba(255,255,255,0.2)');
  hGrad.addColorStop(0.25, 'rgba(255,255,255,0.9)');
  hGrad.addColorStop(0.5, 'rgba(255,255,255,0.55)');
  hGrad.addColorStop(0.75, 'rgba(255,255,255,0.95)');
  hGrad.addColorStop(1, 'rgba(255,255,255,0.2)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildCelestialAstrolabeCanopy(
  goldMat: THREE.Material,
  accentHex: string
): { canopyGroup: THREE.Group; rings: THREE.Mesh[] } {
  const canopyGroup = new THREE.Group();
  const rings: THREE.Mesh[] = [];

  const starMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    emissive: accentHex,
    emissiveIntensity: 0.9,
    roughness: 0.16,
    metalness: 0.75,
    clearcoat: 0.6,
  });

  const radii = [3.1, 2.35, 1.6];
  const tilts: Array<[number, number, number]> = [
    [Math.PI / 2 - 0.14, 0.08, 0],
    [Math.PI / 2 + 0.22, -0.18, 0.2],
    [Math.PI / 2 - 0.3, 0.12, -0.15],
  ];

  for (let i = 0; i < radii.length; i++) {
    const r = radii[i];
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.045 - i * 0.008, 10, 48),
      goldMat
    );
    ring.rotation.set(tilts[i][0], tilts[i][1], tilts[i][2]);
    canopyGroup.add(ring);
    rings.push(ring);
  }

  for (let s = 0; s < 8; s++) {
    const ang = (s * Math.PI * 2) / 8;
    const pip = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 1), starMat);
    pip.position.set(Math.cos(ang) * 3.1, 0, Math.sin(ang) * 3.1);
    rings[0].add(pip);
  }

  const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 2), starMat);
  canopyGroup.add(coreOrb);

  return { canopyGroup, rings };
}

/**
 * Replaces the bare floating cylinder + 12 boxes with a grounded monumental causeway,
 * sculpted outer abyss/ridge terrain, carved cuneiform steles, celestial astrolabe,
 * volumetric light shafts, and biome-matched 3D architectural ruins/nature per Khan.
 */
export function buildPuzzleBiomeEnvironment(params: {
  levelIndex: number;
  biomeTheme: SevenTrialPuzzleDef['biomeTheme'];
  stoneMat: THREE.Material;
  goldMat: THREE.Material;
  isSoftwareGl: boolean;
  maxAnisotropy: number;
}): BiomeEnvironmentHandles {
  const { levelIndex, biomeTheme, stoneMat, goldMat, isSoftwareGl, maxAnisotropy } = params;
  const group = new THREE.Group();
  const brazierFlames: SculptedFlameHandle[] = [];
  const brazierLights: THREE.PointLight[] = [];
  const disposableTextures: THREE.Texture[] = [];

  const terrainTex = createRoughTerrainTexture(biomeTheme.fog, biomeTheme.stoneTint, maxAnisotropy);
  disposableTextures.push(terrainTex);

  const rockMat = new THREE.MeshStandardMaterial({
    map: terrainTex,
    color: new THREE.Color(biomeTheme.stoneTint).lerp(new THREE.Color(biomeTheme.fog), 0.35),
    roughness: 0.88,
    metalness: 0.08,
  });

  // 1. Stepped Southern Ceremonial Causeway (+Z from r = 7.45 to 26) & Northern Temple Approach (-Z from -7.45 to -23)
  const buildCauseway = (dirSign: number, length: number, startZ: number) => {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.55, length), stoneMat);
    deck.position.set(0, -0.32, startZ + dirSign * (length * 0.5));
    deck.receiveShadow = !isSoftwareGl;
    group.add(deck);

    // Carved gold/stone side balustrades
    for (const sx of [-2.02, 2.02]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, length), stoneMat);
      curb.position.set(sx, 0.05, startZ + dirSign * (length * 0.5));
      group.add(curb);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, length), goldMat);
      trim.position.set(sx, 0.25, startZ + dirSign * (length * 0.5));
      group.add(trim);
    }
  };

  buildCauseway(1, 18.0, 7.4);
  buildCauseway(-1, 16.0, -7.4);

  // Guarding Causeway Beacon Columns along Southern Approach (+Z)
  const flameOuterMat = new THREE.MeshStandardMaterial({
    color: '#ffcf6b',
    emissive: biomeTheme.rimLight,
    emissiveIntensity: 1.05,
    roughness: 0.3,
  });
  const flameInnerMat = new THREE.MeshStandardMaterial({
    color: '#fff7cc',
    emissive: '#ffd25c',
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });

  for (const bz of [10.6, 15.8]) {
    for (const bx of [-2.35, 2.35]) {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.35, 10), stoneMat);
      stand.position.set(bx, 0.62, bz);
      group.add(stand);

      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.18, 0.22, 12), goldMat);
      bowl.position.set(bx, 1.36, bz);
      group.add(bowl);

      const fl = buildSculptedFlameGroup(flameOuterMat, flameInnerMat, 0.85);
      fl.group.position.set(bx, 1.44, bz);
      group.add(fl.group);
      brazierFlames.push(fl);
    }
  }

  // 2. Outer Moat & Sculpted Valley Terrain Amphitheater (r = 8.4 -> 36)
  // Using LatheGeometry with realistic canyon dip around courtyard and rising outer rim ridge
  const terrainProfile = [
    new THREE.Vector2(7.8, -0.95),
    new THREE.Vector2(9.2, -2.05),
    new THREE.Vector2(13.8, -2.25),
    new THREE.Vector2(18.5, -1.35),
    new THREE.Vector2(25.0, -0.35),
    new THREE.Vector2(34.5, 0.85),
    new THREE.Vector2(41.5, -1.6),
  ];
  const amphitheater = new THREE.Mesh(new THREE.LatheGeometry(terrainProfile, 48), rockMat);
  group.add(amphitheater);

  let magmaMat: THREE.MeshStandardMaterial | undefined;

  // 3. Biome-Specific 3D Landmarks & Layered Scenery
  if (levelIndex === 0 || levelIndex === 5) {
    // PERSEPOLIS & PASARGADAE: Monumental outer ruined Achaemenid colonnades + Persian Cypress grove
    const outerColCount = 10;
    for (let i = 0; i < outerColCount; i++) {
      const a = -Math.PI * 0.85 + (i / (outerColCount - 1)) * Math.PI * 1.7;
      // Leave Southern causeway gap clear
      if (Math.sin(a) > 0.72 && Math.abs(Math.cos(a)) < 0.34) continue;
      const dist = 12.6 + (i % 2) * 3.4;
      const cx = Math.cos(a) * dist;
      const cz = Math.sin(a) * dist;
      const colH = 3.2 + (i % 3) * 0.9;
      const col = buildAchaemenidColumn(stoneMat, goldMat, colH, false);
      col.position.set(cx, -1.9, cz);
      col.rotation.y = -a;
      group.add(col);
    }

    // Broken stone architrave lintel spanning two northern outer ruins
    const archSpan = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.55, 0.92), stoneMat);
    archSpan.position.set(-7.6, 2.4, -10.8);
    archSpan.rotation.y = 0.55;
    group.add(archSpan);

    // Instanced Persian Cypress trees (Lathe teardrop canopies)
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#3b281c', roughness: 0.92 });
    const cypressMat = new THREE.MeshStandardMaterial({
      color: levelIndex === 0 ? '#1b4735' : '#245238',
      roughness: 0.84,
      metalness: 0.04,
    });
    const cypressPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.75, 0.8),
      new THREE.Vector2(0.95, 2.0),
      new THREE.Vector2(0.65, 3.8),
      new THREE.Vector2(0.28, 5.2),
      new THREE.Vector2(0.0, 6.0),
    ];
    const trunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 8), trunkMat, 16);
    const canopyInst = new THREE.InstancedMesh(new THREE.LatheGeometry(cypressPts, 10), cypressMat, 16);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16 + 0.2;
      const r = 16.5 + (i % 3) * 4.2;
      const tx = Math.cos(a) * r;
      const tz = Math.sin(a) * r;
      const sc = 0.85 + (i % 4) * 0.22;
      dummy.position.set(tx, -0.75, tz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, -0.1, tz);
      dummy.scale.set(sc * 0.85, sc, sc * 0.85);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(i, dummy.matrix);
    }
    group.add(trunkInst, canopyInst);
  } else if (levelIndex === 1) {
    // HYRCANIA: Lush multi-tiered Caspian ancient forest + mossy megalithic stone arches
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#3a2719', roughness: 0.94 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#1b5a3d', roughness: 0.82 });
    const mossStone = new THREE.MeshStandardMaterial({ color: '#395743', roughness: 0.88 });

    const treeCount = 28;
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.42, 4.4, 8), trunkMat, treeCount);
    const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.75, 1), leafMat, treeCount * 2);
    const dummy = new THREE.Object3D();
    let cIdx = 0;

    for (let i = 0; i < treeCount; i++) {
      const a = (i * Math.PI * 2) / treeCount + (i % 2) * 0.08;
      if (Math.sin(a) > 0.78 && Math.abs(Math.cos(a)) < 0.35) continue;
      const r = 11.8 + (i % 4) * 4.1;
      const tx = Math.cos(a) * r;
      const tz = Math.sin(a) * r;
      const sc = 0.9 + (i % 5) * 0.24;

      dummy.position.set(tx, 0.2, tz);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(sc, sc * 1.15, sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 2.3 * sc, tz);
      dummy.scale.set(sc * 1.25, sc * 0.85, sc * 1.25);
      dummy.updateMatrix();
      crowns.setMatrixAt(cIdx++, dummy.matrix);

      dummy.position.set(tx + 0.55, 3.2 * sc, tz - 0.35);
      dummy.scale.set(sc * 0.9, sc * 0.72, sc * 0.9);
      dummy.updateMatrix();
      crowns.setMatrixAt(cIdx++, dummy.matrix);
    }
    trunks.instanceMatrix.needsUpdate = true;
    crowns.count = cIdx;
    crowns.instanceMatrix.needsUpdate = true;
    group.add(trunks, crowns);

    // Overgrown ancient stone gate arches in flanks
    for (const s of [-1, 1]) {
      const archX = s * 10.8;
      const archZ = -5.5;
      for (const leg of [-1.4, 1.4]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.2, 0.8), mossStone);
        p.position.set(archX + leg, 0.1, archZ);
        group.add(p);
      }
      const cap = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.75, 1.0), mossStone);
      cap.position.set(archX, 2.5, archZ);
      group.add(cap);
    }
  } else if (levelIndex === 2) {
    // LUT DESERT: Eroded flat-topped Kalut sandstone mesas & wind-carved spires + desert dunes
    const sandMat = new THREE.MeshStandardMaterial({ color: '#b5804a', roughness: 0.92, metalness: 0.04 });
    const mesaMat = new THREE.MeshStandardMaterial({ color: '#7d4d2c', roughness: 0.88, metalness: 0.05 });

    // Layered sandstone Kaluts around horizon
    const kalutCount = 14;
    for (let i = 0; i < kalutCount; i++) {
      const a = (i * Math.PI * 2) / kalutCount + 0.18;
      if (Math.sin(a) > 0.74 && Math.abs(Math.cos(a)) < 0.32) continue;
      const r = 13.5 + (i % 3) * 4.5;
      const h = 3.2 + (i % 4) * 1.45;
      const radTop = 1.1 + (i % 3) * 0.65;
      const mesa = new THREE.Mesh(new THREE.CylinderGeometry(radTop, radTop * 1.55, h, 7), mesaMat);
      mesa.position.set(Math.cos(a) * r, h * 0.5 - 1.6, Math.sin(a) * r);
      mesa.rotation.y = i * 0.9;
      group.add(mesa);

      const capSlab = new THREE.Mesh(new THREE.CylinderGeometry(radTop * 1.12, radTop * 0.95, 0.42, 7), sandMat);
      capSlab.position.set(Math.cos(a) * r, h - 1.55, Math.sin(a) * r);
      capSlab.rotation.y = i * 0.9;
      group.add(capSlab);
    }
  } else if (levelIndex === 3) {
    // ALBORZ: Jagged alpine granite ridge + glowing glacial ice spires
    const glacierMat = new THREE.MeshPhysicalMaterial({
      color: '#93e7ff',
      emissive: '#1e6e96',
      emissiveIntensity: 0.25,
      roughness: 0.16,
      metalness: 0.12,
      clearcoat: 0.85,
      iridescence: 0.45,
    });
    const peakMat = new THREE.MeshStandardMaterial({ color: '#425878', roughness: 0.85 });
    const snowMat = new THREE.MeshStandardMaterial({ color: '#e6f4ff', roughness: 0.72 });

    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16 + 0.1;
      if (Math.sin(a) > 0.75 && Math.abs(Math.cos(a)) < 0.34) continue;
      const r = 13.8 + (i % 3) * 4.2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const h = 4.6 + (i % 4) * 1.7;

      if (i % 2 === 0) {
        // Jagged mountain crag with snow cap
        const crag = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 2.6, h, 6), peakMat);
        crag.position.set(x, h * 0.5 - 1.7, z);
        crag.rotation.y = i * 0.7;
        group.add(crag);

        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 1.15, h * 0.34, 6), snowMat);
        cap.position.set(x, h * 0.85 - 1.65, z);
        cap.rotation.y = i * 0.7;
        group.add(cap);
      } else {
        // Sculpted hexagonal glacial crystal spire
        const spire = new THREE.Mesh(buildQuartzShardGeo(0.75, h * 0.85), glacierMat);
        spire.position.set(x, -1.7, z);
        spire.rotation.z = Math.sin(i) * 0.1;
        group.add(spire);
      }
    }
  } else if (levelIndex === 4) {
    // DAMAVAND: Obsidian caldera crags + glowing molten magma moat encircling sanctuary
    magmaMat = new THREE.MeshStandardMaterial({
      color: '#ff6a28',
      emissive: '#ff3410',
      emissiveIntensity: 0.95,
      roughness: 0.4,
    });
    const magmaRing = new THREE.Mesh(new THREE.RingGeometry(8.3, 15.5, 48), magmaMat);
    magmaRing.rotation.x = -Math.PI / 2;
    magmaRing.position.y = -1.65;
    group.add(magmaRing);

    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: '#211319',
      roughness: 0.38,
      metalness: 0.45,
      clearcoat: 0.35,
    });
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16 + 0.14;
      if (Math.sin(a) > 0.74 && Math.abs(Math.cos(a)) < 0.32) continue;
      const r = 14.5 + (i % 3) * 3.8;
      const h = 4.2 + (i % 4) * 1.6;
      const crag = new THREE.Mesh(buildQuartzShardGeo(1.15, h), obsidianMat);
      crag.position.set(Math.cos(a) * r, -1.8, Math.sin(a) * r);
      crag.rotation.y = i * 0.6;
      crag.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.12;
      group.add(crag);
    }
  } else {
    // ECBATANA (levelIndex === 6): Concentric Median citadel bastion towers & royal signal torches
    const bastionMat = new THREE.MeshStandardMaterial({ color: '#33204a', roughness: 0.72, metalness: 0.22 });
    const ringWall = new THREE.Mesh(
      new THREE.CylinderGeometry(16.8, 17.5, 2.2, 32, 1, true),
      bastionMat
    );
    ringWall.position.y = -0.8;
    group.add(ringWall);

    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12 + 0.26;
      if (Math.sin(a) > 0.74 && Math.abs(Math.cos(a)) < 0.32) continue;
      const r = 15.6;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 4.4, 8), bastionMat);
      tower.position.set(bx, 0.2, bz);
      group.add(tower);

      const crownRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.08, 8, 16), goldMat);
      crownRing.rotation.x = Math.PI / 2;
      crownRing.position.set(bx, 2.38, bz);
      group.add(crownRing);

      const fl = buildSculptedFlameGroup(flameOuterMat, flameInnerMat, 0.95);
      fl.group.position.set(bx, 2.45, bz);
      group.add(fl.group);
      brazierFlames.push(fl);
    }
  }

  // 4. Carved Glowing Persian Cuneiform Rune Inscription Monoliths (6 perimeter steles)
  const { map: runeColorTex, emissiveMap: runeGlowTex } = createCarvedRuneTextures(
    biomeTheme.stoneTint,
    biomeTheme.accent,
    maxAnisotropy
  );
  disposableTextures.push(runeColorTex, runeGlowTex);

  const runeEmissiveMat = new THREE.MeshStandardMaterial({
    map: runeColorTex,
    emissiveMap: runeGlowTex,
    emissive: new THREE.Color(biomeTheme.accent),
    emissiveIntensity: 0.42,
    roughness: 0.48,
    metalness: 0.25,
  });

  const runeSteles: Array<{ x: number; z: number }> = [];
  const steleAngles = [-Math.PI * 0.8, -Math.PI * 0.62, -Math.PI * 0.2, Math.PI * 0.18, Math.PI * 0.82, Math.PI * 0.68];
  for (let i = 0; i < steleAngles.length; i++) {
    const a = steleAngles[i];
    const sx = Math.cos(a) * 8.45;
    const sz = Math.sin(a) * 8.45;
    const steleGroup = new THREE.Group();
    steleGroup.position.set(sx, -0.08, sz);
    steleGroup.lookAt(0, -0.08, 0);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.68), stoneMat);
    plinth.position.y = 0.21;
    steleGroup.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.3, 0.42), stoneMat);
    body.position.y = 1.56;
    steleGroup.add(body);

    const runeTablet = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.92, 0.06), runeEmissiveMat);
    runeTablet.position.set(0, 1.56, 0.22);
    steleGroup.add(runeTablet);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.48, 0.28, 4), goldMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = 2.85;
    steleGroup.add(cap);

    group.add(steleGroup);
    runeSteles.push({ x: sx, z: sz });
  }

  // 5. Monumental Rotating Golden Celestial Astrolabe Canopy Overhead
  const { canopyGroup, rings: astrolabeRings } = buildCelestialAstrolabeCanopy(
    goldMat,
    biomeTheme.accent
  );
  canopyGroup.position.set(0, 7.6, -0.8);
  group.add(canopyGroup);

  // Keep courtyard sightlines crisp without distracting central light cones
  const lightShafts: THREE.Mesh[] = [];

  // 7. Illuminated Sacred Sanctuary Lotus Seal on Central Threshold (offset + polygonOffset, zero Z-fighting)
  const centerSeal = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.18, 32),
    new THREE.MeshStandardMaterial({
      color: biomeTheme.accent,
      emissive: biomeTheme.accent,
      emissiveIntensity: 0.24,
      roughness: 0.28,
      metalness: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  centerSeal.rotation.x = -Math.PI / 2;
  centerSeal.position.set(0, 0.025, 0);
  group.add(centerSeal);

  return {
    group,
    brazierFlames,
    brazierLights,
    magmaMat,
    runeEmissiveMat,
    runeSteles,
    lightShafts,
    astrolabeRings,
    disposableTextures,
  };
}
