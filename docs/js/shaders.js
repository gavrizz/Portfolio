// Live shaders from the Paper design, mounted with Paper's own shader library
// (vendor/paper-shaders, Apache-2.0). Values come straight from the Paper export.
import {
  ShaderMount,
  getShaderColorFromString,
  getShaderNoiseTexture,
  godRaysFragmentShader,
  warpFragmentShader,
  WarpPatterns,
  ShaderFitOptions,
} from '../vendor/paper-shaders/index.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const color = getShaderColorFromString;

const sizing = (fit, extra = {}) => ({
  u_fit: ShaderFitOptions[fit],
  u_scale: 1,
  u_rotation: 0,
  u_offsetX: 0,
  u_offsetY: 0,
  u_originX: 0.5,
  u_originY: 0.5,
  u_worldWidth: 0,
  u_worldHeight: 0,
  ...extra,
});

const presets = {
  // Hero: sunbeams over the Avalon sky (screen-blended in CSS).
  godrays: {
    fragment: godRaysFragmentShader,
    speed: 0.25,
    frame: 617190,
    uniforms: () => {
      const colors = ['#FFFFFF', '#EAF3FF', '#FFF4D6'];
      return {
        u_colorBack: color('#000000'),
        u_colorBloom: color('#FFFFFF'),
        u_colors: colors.map(color),
        u_colorsCount: colors.length,
        u_density: 0.18,
        u_spotty: 0.4,
        u_midIntensity: 0.4,
        u_midSize: 0.2,
        u_intensity: 0.35,
        u_bloom: 0.25,
        u_noiseTexture: getShaderNoiseTexture(),
        ...sizing('contain', { u_offsetX: 0.55, u_offsetY: -1.1 }),
      };
    },
  },
  // Projects: slow ultramarine silk behind the index.
  warp: {
    fragment: warpFragmentShader,
    speed: 0.35,
    frame: 463320,
    uniforms: () => {
      const colors = ['#1F3FBF', '#2A4FE0', '#1A35A6', '#3358E8'];
      return {
        u_colors: colors.map(color),
        u_colorsCount: colors.length,
        u_proportion: 0.45,
        u_softness: 1,
        u_distortion: 0.25,
        u_swirl: 0.6,
        u_swirlIterations: 10,
        u_shapeScale: 0.1,
        u_shape: WarpPatterns.checks,
        u_noiseTexture: getShaderNoiseTexture(),
        ...sizing('none'),
      };
    },
  },
};

const mounts = [];

async function mountAll() {
  // Both shaders sample Paper's noise texture; it must be loaded before mounting.
  const noise = getShaderNoiseTexture();
  if (noise && !(noise.complete && noise.naturalWidth)) {
    await new Promise((done) => {
      noise.addEventListener('load', done, { once: true });
      noise.addEventListener('error', done, { once: true });
    });
  }
  document.querySelectorAll('[data-shader]').forEach((host) => {
    const preset = presets[host.dataset.shader];
    if (!preset) return;
    try {
      const mount = new ShaderMount(
        host,
        preset.fragment,
        preset.uniforms(),
        { preserveDrawingBuffer: true, premultipliedAlpha: false },
        reducedMotion ? 0 : preset.speed,
        preset.frame,
      );
      mounts.push({ host, mount });
    } catch (err) {
      // No WebGL: the section's flat colour shows instead.
      console.warn('Shader unavailable', err);
    }
  });
}

// Replace each live canvas with a still image of its current frame.
// Used for printing and for the PDF export.
function freeze() {
  for (const { host } of mounts) {
    const canvas = host.querySelector('canvas');
    if (!canvas || host.querySelector('img.shader-still')) continue;
    try {
      const img = new Image();
      img.className = 'shader-still';
      img.alt = '';
      img.src = canvas.toDataURL('image/jpeg', 0.92);
      host.appendChild(img);
      canvas.style.visibility = 'hidden';
    } catch (err) {
      console.warn('Could not freeze shader', err);
    }
  }
}

function thaw() {
  for (const { host } of mounts) {
    host.querySelector('img.shader-still')?.remove();
    const canvas = host.querySelector('canvas');
    if (canvas) canvas.style.visibility = '';
  }
}

window.__portfolio = { freeze, thaw, ready: false };
window.addEventListener('beforeprint', freeze);
window.addEventListener('afterprint', thaw);
mountAll().finally(() => { window.__portfolio.ready = true; });
