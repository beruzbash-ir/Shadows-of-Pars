/**
 * Skeleton + cloth definitions for the seven bosses (coordinates are px of the 540px-high boss sprites).
 * Bones rotate about a pivot; weight blobs [cx, cy, rx, ry] say which pixels follow each bone.
 * Angles are radians (positive = clockwise). `moves` hold [wind-up angle, strike angle] per boss move
 * (0 = default); weapon bones are children of the arm bone so the whole arm + weapon swings together.
 */
export interface BoneDef {
  id: string;
  parent?: string;
  pivot: [number, number];
  blobs: Array<[number, number, number, number]>;
  idle?: [number, number, number]; // amplitude, frequency, phase
  walk?: [number, number, number];
  moves?: Record<number, [number, number]>;
  stagger?: number;
}

export interface ClothDef {
  blobs: Array<[number, number, number, number]>;
  amp: number;
  freq: number;
  k: number; // spatial frequency along y
  moveAmp?: number; // extra amplitude while moving / attacking
}

export interface RigDef {
  bones: BoneDef[];
  cloth: ClothDef[];
}

const OVERHEAD: Record<number, [number, number]> = { 0: [0.25, -0.25], 1: [1.0, -1.2], 2: [0.4, -0.5], 3: [0.5, -0.6], 4: [0.9, -1.0] };

export const BOSS_RIGS: Record<number, RigDef> = {
  // 0 - White Div (club)
  0: {
    bones: [
      { id: 'head', pivot: [275, 120], blobs: [[275, 62, 62, 66]], idle: [0.03, 0.07, 0], moves: { 0: [-0.1, 0.12], 1: [-0.18, 0.22] }, stagger: -0.15 },
      { id: 'hair', parent: 'head', pivot: [300, 70], blobs: [[400, 105, 125, 85], [240, 60, 50, 60]], idle: [0.07, 0.11, 0], walk: [0.1, 0.2, 0], moves: { 0: [0.15, -0.2] } },
      { id: 'armL', pivot: [235, 135], blobs: [[205, 205, 60, 85]], idle: [0.03, 0.06, 1], walk: [0.12, 0.2, 3], moves: { 0: [0.2, -0.2], 1: [0.7, -0.9], 2: [0.3, -0.4], 3: [0.4, -0.5], 4: [0.6, -0.8] }, stagger: 0.2 },
      { id: 'club', parent: 'armL', pivot: [165, 300], blobs: [[70, 365, 120, 95]], idle: [0.03, 0.06, 2], moves: { 0: [0, 0], 1: [0.1, -0.45], 4: [0.1, -0.4] } },
      { id: 'armR', pivot: [350, 135], blobs: [[420, 200, 75, 70], [470, 285, 70, 60]], idle: [0.05, 0.07, 0], walk: [0.12, 0.2, 0], moves: { 0: [-0.5, 0.35], 1: [-0.3, 0.25], 2: [-0.7, 0.5] }, stagger: -0.2 },
      { id: 'legL', pivot: [250, 330], blobs: [[190, 440, 75, 100]], walk: [0.18, 0.2, 0] },
      { id: 'legR', pivot: [340, 330], blobs: [[410, 440, 75, 100]], walk: [-0.18, 0.2, 0] },
    ],
    cloth: [
      { blobs: [[290, 430, 170, 70]], amp: 6, freq: 0.12, k: 0.03, moveAmp: 5 },
      { blobs: [[430, 360, 80, 70]], amp: 5, freq: 0.1, k: 0.04, moveAmp: 4 },
    ],
  },
  // 1 - Zahhak (two serpents)
  1: {
    bones: [
      { id: 'head', pivot: [258, 150], blobs: [[258, 85, 48, 55]], idle: [0.03, 0.07, 0], moves: { 0: [-0.08, 0.1] } },
      { id: 'snakeL', pivot: [200, 185], blobs: [[135, 70, 80, 105]], idle: [0.09, 0.09, 0], walk: [0.12, 0.2, 0], moves: { 0: [-0.28, 0.4], 2: [-0.3, 0.5] }, stagger: -0.3 },
      { id: 'snakeR', pivot: [335, 185], blobs: [[420, 70, 85, 105]], idle: [0.09, 0.09, 2], walk: [0.12, 0.2, 2], moves: { 0: [-0.28, 0.4], 2: [-0.3, 0.5] }, stagger: 0.3 },
      { id: 'armL', pivot: [170, 205], blobs: [[85, 195, 90, 70]], idle: [0.05, 0.08, 1], walk: [0.1, 0.2, 1], moves: { 0: [0.55, -0.4], 4: [0.9, -0.3] } },
      { id: 'armR', pivot: [380, 210], blobs: [[465, 215, 85, 70]], idle: [0.05, 0.08, 3], walk: [0.1, 0.2, 4], moves: { 0: [-0.55, 0.4], 4: [-0.9, 0.3] } },
      { id: 'legL', pivot: [235, 380], blobs: [[235, 470, 62, 72]], walk: [0.12, 0.2, 0] },
      { id: 'legR', pivot: [310, 380], blobs: [[330, 470, 62, 72]], walk: [-0.12, 0.2, 0] },
    ],
    cloth: [
      { blobs: [[55, 400, 95, 140]], amp: 8, freq: 0.1, k: 0.02, moveAmp: 6 },
      { blobs: [[480, 400, 90, 140]], amp: 8, freq: 0.1, k: 0.02, moveAmp: 6 },
      { blobs: [[270, 500, 120, 50]], amp: 4, freq: 0.12, k: 0.03 },
    ],
  },
  // 2 - Ahriman (lava axe)
  2: {
    bones: [
      { id: 'head', pivot: [310, 135], blobs: [[310, 60, 100, 75]], idle: [0.03, 0.07, 0], moves: { 0: [-0.1, 0.14] } },
      { id: 'armL', pivot: [235, 170], blobs: [[212, 240, 58, 85]], idle: [0.03, 0.06, 1], walk: [0.1, 0.2, 3], moves: OVERHEAD, stagger: 0.2 },
      { id: 'axe', parent: 'armL', pivot: [182, 305], blobs: [[62, 362, 125, 125]], idle: [0.04, 0.06, 2], moves: { 0: [0, 0], 1: [0.1, -0.45], 4: [0.1, -0.4] } },
      { id: 'armR', pivot: [395, 150], blobs: [[470, 115, 95, 68]], idle: [0.05, 0.08, 0], walk: [0.1, 0.2, 0], moves: { 0: [-0.45, 0.35], 2: [-0.6, 0.5] }, stagger: -0.2 },
      { id: 'legL', pivot: [265, 350], blobs: [[215, 455, 72, 90]], walk: [0.15, 0.2, 0] },
      { id: 'legR', pivot: [350, 350], blobs: [[420, 455, 72, 90]], walk: [-0.15, 0.2, 0] },
    ],
    cloth: [
      { blobs: [[520, 370, 95, 160]], amp: 9, freq: 0.09, k: 0.02, moveAmp: 6 },
      { blobs: [[290, 470, 140, 60]], amp: 5, freq: 0.12, k: 0.03 },
      { blobs: [[190, 430, 60, 70]], amp: 4, freq: 0.11, k: 0.03 },
    ],
  },
  // 3 - Div Akvan (chain flail)
  3: {
    bones: [
      { id: 'head', pivot: [290, 125], blobs: [[290, 55, 100, 80]], idle: [0.03, 0.07, 0], moves: { 0: [-0.1, 0.14] } },
      { id: 'armL', pivot: [195, 150], blobs: [[160, 205, 58, 70]], idle: [0.03, 0.06, 1], walk: [0.1, 0.2, 3], moves: { 0: [0.25, -0.25], 1: [1.0, -1.2], 2: [0.4, -0.5], 3: [0.5, -0.6], 4: [0.9, -1.0] }, stagger: 0.2 },
      { id: 'flail', parent: 'armL', pivot: [128, 235], blobs: [[75, 290, 105, 190]], idle: [0.06, 0.07, 0], moves: { 0: [0, -0.3], 1: [0.1, -0.6], 4: [0.1, -0.5] } },
      { id: 'armR', pivot: [370, 150], blobs: [[425, 180, 70, 60]], idle: [0.05, 0.08, 0], walk: [0.1, 0.2, 0], moves: { 0: [-0.5, 0.4] }, stagger: -0.2 },
      { id: 'legL', pivot: [250, 350], blobs: [[200, 460, 75, 95]], walk: [0.15, 0.2, 0] },
      { id: 'legR', pivot: [350, 350], blobs: [[400, 455, 75, 95]], walk: [-0.15, 0.2, 0] },
    ],
    cloth: [
      { blobs: [[260, 390, 120, 100]], amp: 5, freq: 0.1, k: 0.03, moveAmp: 4 },
      { blobs: [[430, 380, 70, 120]], amp: 6, freq: 0.09, k: 0.03, moveAmp: 5 },
      { blobs: [[300, 130, 100, 50]], amp: 3, freq: 0.12, k: 0.05 },
    ],
  },
  // 4 - Scorpion King
  4: {
    bones: [
      { id: 'head', pivot: [215, 130], blobs: [[215, 65, 60, 65]], idle: [0.03, 0.07, 0], moves: { 0: [-0.08, 0.1] } },
      { id: 'clawL', pivot: [160, 215], blobs: [[95, 150, 100, 85]], idle: [0.06, 0.1, 0], moves: { 0: [-0.3, 0.4], 1: [-0.5, 0.6] } },
      { id: 'clawR', pivot: [285, 235], blobs: [[350, 290, 90, 68]], idle: [0.06, 0.1, 2], moves: { 0: [0.3, -0.4] } },
      { id: 'tail1', pivot: [440, 300], blobs: [[470, 235, 55, 70]], idle: [0.06, 0.08, 0], moves: { 0: [-0.2, 0.35], 1: [-0.3, 0.5] } },
      { id: 'tail2', parent: 'tail1', pivot: [470, 170], blobs: [[445, 110, 62, 60]], idle: [0.08, 0.08, 0.6], moves: { 0: [-0.15, 0.3] } },
      { id: 'tail3', parent: 'tail2', pivot: [425, 75], blobs: [[372, 38, 70, 50]], idle: [0.1, 0.08, 1.2], moves: { 0: [-0.15, 0.35], 1: [-0.2, 0.55] } },
      { id: 'legsL', pivot: [190, 360], blobs: [[60, 430, 85, 100], [125, 480, 60, 70]], walk: [0.1, 0.25, 0], idle: [0.02, 0.1, 0] },
      { id: 'legsR', pivot: [330, 360], blobs: [[440, 430, 80, 100], [380, 480, 60, 70]], walk: [-0.1, 0.25, 0], idle: [0.02, 0.1, 2] },
    ],
    cloth: [{ blobs: [[240, 430, 100, 80]], amp: 6, freq: 0.11, k: 0.03, moveAmp: 4 }],
  },
  // 5 - Bahman of Alborz (ice mace)
  5: {
    bones: [
      { id: 'head', pivot: [275, 140], blobs: [[275, 65, 105, 75]], idle: [0.03, 0.07, 0], moves: { 0: [-0.1, 0.14] } },
      { id: 'armL', pivot: [205, 170], blobs: [[170, 215, 70, 70]], idle: [0.03, 0.06, 1], walk: [0.1, 0.2, 3], moves: { 0: [0.15, -0.15], 1: [-0.3, 0.5], 4: [-0.4, 0.6] }, stagger: 0.2 },
      { id: 'mace', parent: 'armL', pivot: [113, 245], blobs: [[85, 150, 105, 170]], idle: [0.03, 0.06, 2], moves: { 0: [-0.12, 0.25], 1: [-0.4, 0.9], 4: [-0.5, 1.0] } },
      { id: 'armR', pivot: [395, 175], blobs: [[455, 255, 85, 100]], idle: [0.05, 0.07, 0], walk: [0.1, 0.2, 0], moves: { 0: [-0.4, 0.3] }, stagger: -0.2 },
      { id: 'legL', pivot: [235, 390], blobs: [[150, 470, 100, 85]], walk: [0.12, 0.2, 0] },
      { id: 'legR', pivot: [330, 390], blobs: [[430, 470, 100, 85]], walk: [-0.12, 0.2, 0] },
    ],
    cloth: [
      { blobs: [[60, 420, 80, 90]], amp: 6, freq: 0.1, k: 0.03, moveAmp: 4 },
      { blobs: [[480, 420, 70, 100]], amp: 6, freq: 0.1, k: 0.03, moveAmp: 4 },
      { blobs: [[290, 470, 130, 60]], amp: 3, freq: 0.12, k: 0.04 },
    ],
  },
  // 6 - Dark Commander of Pasargadae (sword)
  6: {
    bones: [
      { id: 'head', pivot: [290, 125], blobs: [[295, 55, 60, 60]], idle: [0.03, 0.07, 0], moves: { 0: [-0.08, 0.1] } },
      { id: 'hair', parent: 'head', pivot: [250, 80], blobs: [[190, 120, 60, 90]], idle: [0.08, 0.1, 0], walk: [0.1, 0.2, 0] },
      { id: 'armL', pivot: [225, 140], blobs: [[200, 200, 55, 80]], idle: [0.03, 0.06, 1], walk: [0.1, 0.2, 3], moves: { 0: [0.2, -0.2], 1: [0.55, -0.7], 2: [0.3, -0.4], 3: [0.4, -0.5], 4: [0.5, -0.6] }, stagger: 0.2 },
      { id: 'sword', parent: 'armL', pivot: [195, 262], blobs: [[110, 380, 85, 120]], idle: [0.03, 0.06, 2], moves: { 0: [0, 0], 1: [0.1, -0.45], 4: [0.1, -0.4] } },
      { id: 'armR', pivot: [350, 145], blobs: [[380, 215, 45, 75]], idle: [0.05, 0.07, 0], walk: [0.1, 0.2, 0], moves: { 0: [-0.3, 0.3] }, stagger: -0.2 },
      { id: 'legL', pivot: [225, 360], blobs: [[210, 470, 60, 75]], walk: [0.12, 0.2, 0] },
      { id: 'legR', pivot: [340, 370], blobs: [[390, 480, 60, 60]], walk: [-0.12, 0.2, 0] },
    ],
    cloth: [
      { blobs: [[60, 340, 70, 130]], amp: 7, freq: 0.09, k: 0.02, moveAmp: 6 },
      { blobs: [[440, 420, 55, 70]], amp: 6, freq: 0.1, k: 0.03, moveAmp: 4 },
      { blobs: [[300, 430, 100, 70]], amp: 5, freq: 0.12, k: 0.03 },
    ],
  },
};
