import type * as THREE from 'three';

let cachedSoftwareGl: boolean | null = null;

/**
 * Probes WebGL software rendering once per session and immediately releases the
 * temporary probe context so repeated 3D modal opens never leak WebGL contexts.
 */
export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = false;
    return false;
  }

  const testCanvas = document.createElement('canvas');
  testCanvas.width = 2;
  testCanvas.height = 2;
  let rendererStr = '';

  try {
    const rawGl = (testCanvas.getContext('webgl2') ||
      testCanvas.getContext('webgl')) as WebGLRenderingContext | WebGL2RenderingContext | null;
    if (rawGl) {
      const dbg = rawGl.getExtension('WEBGL_debug_renderer_info');
      rendererStr = dbg
        ? String(rawGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
        : String(rawGl.getParameter(rawGl.RENDERER) || '');
      rawGl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    // Ignore probe failures
  } finally {
    testCanvas.width = 0;
    testCanvas.height = 0;
  }

  cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  return cachedSoftwareGl;
}

export function getSafe3DPixelRatio(isSoftwareGl: boolean): number {
  if (isSoftwareGl || typeof window === 'undefined') return 1;
  const dpr = window.devicePixelRatio || 1;
  const isCoarse =
    Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  return isCoarse ? Math.min(dpr, 1.5) : Math.min(dpr, 2);
}

/**
 * Disposes a Three.js WebGLRenderer cleanly and frees its browser WebGL context slot.
 */
export function disposeWebGLRendererSafely(renderer: THREE.WebGLRenderer): void {
  try {
    const gl = renderer.getContext();
    const alreadyLost = gl ? gl.isContextLost() : true;
    renderer.dispose();
    if (!alreadyLost) {
      renderer.forceContextLoss();
    }
  } catch {
    try {
      renderer.dispose();
    } catch {
      // ignore
    }
  }
  try {
    renderer.domElement.width = 0;
    renderer.domElement.height = 0;
  } catch {
    // ignore
  }
}
