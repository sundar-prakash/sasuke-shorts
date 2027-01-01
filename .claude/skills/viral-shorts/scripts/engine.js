import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export { THREE, EffectComposer, RenderPass, UnrealBloomPass, OutputPass };

export const W = 1080;
export const H = 1920;

let _toonGrad4 = null;
export function buildToonGradient() {
  if (_toonGrad4) return _toonGrad4;
  const data = new Uint8Array([92, 92, 92, 255, 160, 160, 160, 255, 222, 222, 222, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  _toonGrad4 = tex;
  return tex;
}

export function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function hashRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const _texCache = new Map();
export const TextureFactory = {
  painterlyWall(hex = '#6E8F7B', accent = '#587464') {
    const key = `wall_${hex}_${accent}`;
    if (_texCache.has(key)) return _texCache.get(key);
    const r = hashRand(101);
    const tex = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = hex;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 120; i++) {
        ctx.save();
        ctx.translate(r() * w, r() * h);
        ctx.rotate((r() - 0.5) * 0.8);
        ctx.globalAlpha = 0.08 + r() * 0.14;
        ctx.fillStyle = r() > 0.5 ? accent : '#FFFFFF';
        ctx.fillRect(-40, -10, 60 + r() * 80, 10 + r() * 18);
        ctx.restore();
      }
      const g = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.2, w * 0.5, h * 0.5, w * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(10,12,18,0.16)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
    _texCache.set(key, tex);
    return tex;
  },

  paintedBrick(base = '#9E4B3E', mortar = '#332C2A') {
    const key = `brick_${base}_${mortar}`;
    if (_texCache.has(key)) return _texCache.get(key);
    const r = hashRand(202);
    const tex = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = mortar;
      ctx.fillRect(0, 0, w, h);
      const rows = 12;
      const cols = 6;
      const bh = h / rows;
      const bw = w / cols;
      for (let row = 0; row < rows; row++) {
        const off = (row % 2) * (bw * 0.5);
        for (let col = -1; col <= cols; col++) {
          ctx.fillStyle = base;
          ctx.globalAlpha = 0.86 + r() * 0.14;
          ctx.fillRect(col * bw + off + 3, row * bh + 3, bw - 6, bh - 6);
          if (r() > 0.45) {
            ctx.fillStyle = 'rgba(255,255,255,0.08)';
            ctx.fillRect(col * bw + off + 5, row * bh + 5, bw - 10, 5);
          }
        }
      }
      ctx.globalAlpha = 1;
    });
    _texCache.set(key, tex);
    return tex;
  },

  asphalt(lines = true) {
    const key = `asphalt_${lines}`;
    if (_texCache.has(key)) return _texCache.get(key);
    const r = hashRand(303);
    const tex = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#5A5D63';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.07)';
        ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
      for (let i = 0; i < 6; i++) {               // faint tar patches / wear
        ctx.fillStyle = 'rgba(20,20,24,0.06)';
        ctx.beginPath(); ctx.ellipse(r() * w, r() * h, 30 + r() * 60, 8 + r() * 20, r() * 3, 0, Math.PI * 2); ctx.fill();
      }
      if (lines) {
        ctx.fillStyle = '#EAB308';
        for (let y = 16; y < h; y += 84) ctx.fillRect(w * 0.488, y, w * 0.024, 48);
      }
    });
    _texCache.set(key, tex);
    return tex;
  },

  brushedMetal(base = '#5E6876', hazard = false) {
    const key = `metal_${base}_${hazard}`;
    if (_texCache.has(key)) return _texCache.get(key);
    const r = hashRand(404);
    const tex = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, r() * h, w, 1 + r() * 3);
      }
      ctx.strokeStyle = 'rgba(15,18,24,0.35)';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.stroke();
      for (const [rx, ry] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24], [24, h * 0.5 + 18], [w - 24, h * 0.5 + 18]]) {
        ctx.fillStyle = '#222831';
        ctx.beginPath();
        ctx.arc(rx, ry, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (hazard) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, h - 42, w, 42);
        ctx.clip();
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(0, h - 42, w, 42);
        ctx.fillStyle = '#18181B';
        for (let x = -60; x < w + 60; x += 36) {
          ctx.beginPath();
          ctx.moveTo(x, h);
          ctx.lineTo(x + 18, h);
          ctx.lineTo(x + 42, h - 42);
          ctx.lineTo(x + 24, h - 42);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    });
    _texCache.set(key, tex);
    return tex;
  },

  wood(base = '#8B5A3C') {
    const key = `wood_${base}`;
    if (_texCache.has(key)) return _texCache.get(key);
    const r = hashRand(505);
    const tex = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = r() > 0.5 ? 'rgba(35,18,8,0.16)' : 'rgba(255,215,175,0.08)';
        const y = r() * h;
        ctx.fillRect(0, y, w, 2 + r() * 7);
      }
    });
    _texCache.set(key, tex);
    return tex;
  },

  checkeredFloor(c1 = '#E8ECEF', c2 = '#23272E', count = 8) {
    const key = `check_${c1}_${c2}_${count}`;
    if (_texCache.has(key)) return _texCache.get(key);
    const tex = makeCanvasTex(512, 512, (ctx, w, h) => {
      const sz = w / count;
      for (let y = 0; y < count; y++) {
        for (let x = 0; x < count; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? c1 : c2;
          ctx.fillRect(x * sz, y * sz, sz, sz);
        }
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let i = 1; i < count; i++) {
        ctx.beginPath();
        ctx.moveTo(i * sz, 0); ctx.lineTo(i * sz, h); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * sz); ctx.lineTo(w, i * sz); ctx.stroke();
      }
    });
    _texCache.set(key, tex);
    return tex;
  },

  signTex({ bg = '#111827', fg = '#F8FAFC', accent = '#EF4444', border = '#E5E7EB', title = 'ALERT', sub = '', w = 512, h = 256 } = {}) {
    return makeCanvasTex(w, h, (ctx, cw, ch) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);
      if (accent) {
        ctx.fillStyle = accent;
        ctx.fillRect(0, 0, cw, 20);
      }
      ctx.strokeStyle = border;
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, cw - 20, ch - 20);
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lines = String(title).split('\n');
      const mainSize = Math.min(68, Math.floor((cw - 56) / Math.max(4, Math.max(...lines.map(l => l.length)) * 0.56)));
      ctx.font = `900 ${mainSize}px Impact, "Arial Black", sans-serif`;
      if (lines.length === 1 && !sub) {
        ctx.fillText(lines[0], cw * 0.5, ch * 0.53);
      } else {
        const y0 = sub ? ch * 0.42 : ch * 0.48 - ((lines.length - 1) * mainSize * 0.52);
        lines.forEach((ln, idx) => ctx.fillText(ln, cw * 0.5, y0 + idx * (mainSize * 1.05)));
        if (sub) {
          ctx.fillStyle = accent || '#93C5FD';
          ctx.font = '700 28px "Inter", sans-serif';
          ctx.fillText(sub, cw * 0.5, ch * 0.78);
        }
      }
    });
  },

  // Clean interior wall: flat colour, faint grain + soft top-to-bottom light falloff (no brush strokes)
  cleanWall(hex = '#7BA091') {
    const key = `cwall_${hex}`;
    if (_texCache.has(key)) return _texCache.get(key);
    const r = hashRand(303);
    const tex = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = hex;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2200; i++) {
        ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.03)';
        ctx.fillRect(r() * w, r() * h, 2, 2);
      }
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255,255,255,0.06)');
      g.addColorStop(1, 'rgba(0,0,0,0.07)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
    _texCache.set(key, tex);
    return tex;
  },

  // Building facade tile: 3 window bays x 3 floors with frames, sills, sky-reflecting glass, curtains and some lit rooms
  facade({ wall = '#B5452F', trim = '#EDE6D6', brick = true, seed = 7, litRatio = 0.12 } = {}) {
    const key = `facade_${wall}_${trim}_${brick}_${seed}_${litRatio}`;
    if (_texCache.has(key)) return _texCache.get(key);
    const r = hashRand(seed * 97 + 11);
    const tex = makeCanvasTex(512, 1024, (ctx, w, h) => {
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);
      if (brick) {
        const bh = 16;
        for (let y = 0; y < h; y += bh) {
          ctx.fillStyle = 'rgba(0,0,0,0.10)';
          ctx.fillRect(0, y, w, 2);
          const off = (y / bh) % 2 ? 0 : 24;
          for (let x = off; x < w; x += 48) {
            ctx.fillRect(x, y, 2, bh);
            if (r() > 0.82) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(x + 2, y + 2, 44, bh - 3); ctx.fillStyle = 'rgba(0,0,0,0.10)'; }
          }
        }
      }
      const cols = 3, rows = 3;
      const bw = w / cols, fh = h / rows;
      for (let row = 0; row < rows; row++) {
        // floor band / cornice line
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(0, row * fh + fh - 10, w, 10);
        for (let col = 0; col < cols; col++) {
          const x = col * bw + bw * 0.22, y = row * fh + fh * 0.18;
          const ww = bw * 0.56, wh = fh * 0.58;
          ctx.fillStyle = trim;
          ctx.fillRect(x - 10, y - 10, ww + 20, wh + 20);           // frame
          const lit = r() < litRatio;
          const g = ctx.createLinearGradient(x, y, x + ww, y + wh);
          if (lit) { g.addColorStop(0, '#FFE6A8'); g.addColorStop(1, '#F2B866'); }
          else { g.addColorStop(0, '#9CC7EE'); g.addColorStop(0.5, '#4E7DB0'); g.addColorStop(1, '#27466E'); }
          ctx.fillStyle = g;
          ctx.fillRect(x, y, ww, wh);
          if (!lit) { ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.moveTo(x, y + wh * 0.55); ctx.lineTo(x + ww * 0.45, y); ctx.lineTo(x + ww * 0.62, y); ctx.lineTo(x, y + wh * 0.8); ctx.closePath(); ctx.fill(); }
          if (r() > 0.55) { ctx.fillStyle = r() > 0.5 ? 'rgba(240,236,224,0.9)' : 'rgba(196,72,60,0.85)'; ctx.fillRect(x, y, ww * 0.28, wh); }   // curtain
          ctx.fillStyle = trim;
          ctx.fillRect(x + ww / 2 - 4, y, 8, wh);                     // mullion
          ctx.fillRect(x - 16, y + wh + 6, ww + 32, 14);              // sill
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.fillRect(x - 16, y + wh + 20, ww + 32, 6);
        }
      }
    });
    _texCache.set(key, tex);
    return tex;
  },

  awning(c1 = '#C8323A', c2 = '#F5F1E8') {
    const key = `awn_${c1}_${c2}`;
    if (_texCache.has(key)) return _texCache.get(key);
    const tex = makeCanvasTex(256, 64, (ctx, w, h) => {
      for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? c2 : c1; ctx.fillRect(i * w / 8, 0, w / 8, h); }
      ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(0, h - 8, w, 8);
    });
    _texCache.set(key, tex);
    return tex;
  },

  softCloudTexture() {
    if (_texCache.has('cloud_soft')) return _texCache.get('cloud_soft');
    const tex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const puffs = [[0.5, 0.56, 0.30], [0.34, 0.60, 0.22], [0.66, 0.60, 0.22], [0.48, 0.44, 0.24]];
      for (const [px, py, pr] of puffs) {
        const g = ctx.createRadialGradient(px * w, py * h, pr * w * 0.12, px * w, py * h, pr * w);
        g.addColorStop(0, 'rgba(255,255,255,0.92)');
        g.addColorStop(0.55, 'rgba(244,248,255,0.52)');
        g.addColorStop(1, 'rgba(255,255,255,0.0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px * w, py * h, pr * w, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    _texCache.set('cloud_soft', tex);
    return tex;
  },

  starburstTexture() {
    if (_texCache.has('starburst')) return _texCache.get('starburst');
    const tex = makeCanvasTex(128, 128, (ctx, w, h) => {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, w * 0.48);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.25, 'rgba(220,242,255,0.65)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.46, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, cy, 3, h * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    _texCache.set('starburst', tex);
    return tex;
  },
};

export function createCloudSprite(opts = {}) {
  const mat = new THREE.SpriteMaterial({
    map: TextureFactory.softCloudTexture(),
    color: opts.color ?? 0xffffff,
    transparent: true,
    opacity: Math.min(0.9, opts.opacity ?? 0.85),
    depthWrite: false,
  });
  const sp = new THREE.Sprite(mat);
  sp.castShadow = false;
  sp.receiveShadow = false;
  sp.scale.set(opts.sx ?? 7.5, opts.sy ?? 3.6, 1);
  if (opts.pos) sp.position.copy(opts.pos);
  return sp;
}

// ?q=lite (software-GL cloud renders): cheaper anti-aliasing, shadows and bloom; same look at phone size.
const QLITE = typeof location !== 'undefined' && new URLSearchParams(location.search).get('q') === 'lite';
const QMSAA = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('msaa') : null;
// 3D is drawn at RS x 1080x1920 and scaled into the full-size frame; captions and watermark stay full resolution.
const RS = QLITE ? (Number(new URLSearchParams(location.search).get('scale')) || 0.667) : 1;
const RW = Math.round(W * RS), RH = Math.round(H * RS);

export function createRicksStudio(opts = {}) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(RW, RH, false);
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure ?? 1.15;
  // ?shadows=basic: hard-edged but cheap shadows for CPU-only renders; ?shadows=0 turns them off
  const QSH = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('shadows') : null;
  renderer.shadowMap.enabled = QSH !== '0';
  renderer.shadowMap.type = QSH === 'basic' ? THREE.BasicShadowMap : (QLITE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(opts.bgHex ?? '#8EC5FF');

  // Procedural bright PMREM environment
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#BBD8FA');
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(4, 16, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.0, 1.7) })
  );
  sunDisc.position.set(16, 20, 14);
  envScene.add(sunDisc);
  const groundBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshBasicMaterial({ color: '#6E695F', side: THREE.DoubleSide })
  );
  groundBounce.rotation.x = Math.PI * 0.5;
  groundBounce.position.y = -12;
  envScene.add(groundBounce);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(opts.fov ?? 40, W / H, 0.1, 240);
  camera.position.set(0, 1.6, 6);

  // MSAA render target: EffectComposer ignores the canvas `antialias` flag, so without this every edge is jagged.
  const msaaTarget = new THREE.WebGLRenderTarget(RW, RH, {
    type: THREE.HalfFloatType,
    samples: QMSAA !== null ? Number(QMSAA) : (QLITE ? 2 : (opts.msaa ?? 4)),
  });
  const composer = new EffectComposer(renderer, msaaTarget);
  composer.addPass(new RenderPass(scene, camera));
  // Ambient occlusion: soft contact darkening in corners, under props and where objects meet the ground.
  // It is what makes the toy world read as solid 3D. ?ao=0 turns it off.
  const QAO = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('ao') : null;
  let ao = null;
  if (QAO !== '0' && (opts.ao ?? true)) {
    ao = new GTAOPass(scene, camera, RW, RH);
    ao.output = GTAOPass.OUTPUT.Default;
    ao.blendIntensity = opts.aoIntensity ?? 0.7;
    ao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.2, scale: 1.0, samples: QLITE ? 8 : 16, distanceFallOff: 1.0 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: QLITE ? 8 : 16 });
    // Cut-out characters must block the AO pass with their real silhouette (not a rectangle, and not be skipped,
    // or the shading of whatever is behind them shows through their bodies). Transparent decals and glass are skipped.
    ao.overrideVisibility = function () {
      const cache = this._visibilityCache;
      this.scene.traverse((o) => {
        cache.set(o, o.visible);
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        if (o.isPoints || o.isLine || o.isSprite || o.userData.noAO || (m && m.transparent && !(m.alphaTest > 0))) o.visible = false;
      });
    };
    const cutoutNormal = new Map();
    ao.renderOverride = function (renderer, overrideMaterial, renderTarget, clearColor, clearAlpha) {
      renderer.getClearColor(this.originalClearColor);
      const oa = renderer.getClearAlpha(), oac = renderer.autoClear;
      renderer.setRenderTarget(renderTarget); renderer.autoClear = false;
      clearColor = overrideMaterial.clearColor || clearColor; clearAlpha = overrideMaterial.clearAlpha || clearAlpha;
      if (clearColor !== undefined && clearColor !== null) { renderer.setClearColor(clearColor); renderer.setClearAlpha(clearAlpha || 0.0); renderer.clear(); }
      const swapped = [];
      this.scene.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        let rep = overrideMaterial;
        if (m.alphaTest > 0 && m.map) {
          const key = overrideMaterial.uuid + m.uuid;
          rep = cutoutNormal.get(key);
          if (!rep) {
            // flat cut-outs face the camera: write a camera-facing normal, and discard the see-through pixels
            rep = new THREE.ShaderMaterial({
              uniforms: { map: { value: m.map }, cut: { value: m.alphaTest } }, side: m.side,
              vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
              fragmentShader: 'uniform sampler2D map; uniform float cut; varying vec2 vUv; void main(){ if (texture2D(map, vUv).a < cut) discard; gl_FragColor = vec4(0.5, 0.5, 1.0, 1.0); }',
            });
            cutoutNormal.set(key, rep);
          }
        }
        swapped.push([o, o.material]); o.material = rep;
      });
      renderer.render(this.scene, this.camera);
      for (const [o, m] of swapped) o.material = m;
      renderer.autoClear = oac; renderer.setClearColor(this.originalClearColor); renderer.setClearAlpha(oa);
    };
    composer.addPass(ao);
  }
  const bloom = new UnrealBloomPass(
    QLITE ? new THREE.Vector2(RW / 2, RH / 2) : new THREE.Vector2(W, H),
    opts.bloomStrength ?? 0.13,
    opts.bloomRadius ?? 0.18,
    opts.bloomThreshold ?? 0.985
  );
  // ?bloom=0 skips the glow pass: it is subtle at phone size but costs a lot on a CPU-only renderer
  if (!(typeof location !== 'undefined' && new URLSearchParams(location.search).get('bloom') === '0')) composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const compCanvas = document.createElement('canvas');
  compCanvas.width = W;
  compCanvas.height = H;
  // lite (CPU) renders: a CPU-backed canvas makes the per-frame JPEG encode ~10x cheaper than a GPU-backed one under software GL
  const ctx2d = compCanvas.getContext('2d', QLITE ? { willReadFrequently: true } : undefined);

  // Style canvas cleanly for browser interactive playback
  Object.assign(compCanvas.style, {
    maxHeight: '100vh',
    maxWidth: '100vw',
    aspectRatio: '9 / 16',
    display: 'block',
    margin: '0 auto',
    background: '#000',
  });

  function findCaptionAt(t, captions) {
    if (!Array.isArray(captions)) return null;
    for (let i = 0; i < captions.length; i++) {
      const c = captions[i];
      if (t >= c[0] && t <= c[1]) return c;
    }
    return null;
  }

  // Transition FX state (set by createShotDirector or by hand): flash | dissolve | fade | whip
  const fxCanvas = document.createElement('canvas');
  fxCanvas.width = W;
  fxCanvas.height = H;
  const fxCtx = fxCanvas.getContext('2d');
  const fx = { type: '', start: 0, dur: 0, snapReady: false, lastT: -1 };
  function setTransitionFx(type, t, dur = 0.3, now = t) {
    fx.type = type || '';
    fx.start = t;
    fx.dur = Math.max(0.05, dur);
    // A dissolve needs the previous frame: only valid when frames arrive in order (render/preview mode).
    fx.snapReady = false;
    if (type === 'dissolve' && fx.lastT >= 0 && now - fx.lastT >= 0 && now - fx.lastT < 0.2) {
      fxCtx.clearRect(0, 0, W, H);
      fxCtx.drawImage(compCanvas, 0, 0);
      fx.snapReady = true;
    }
  }

  function drawTransitionFx(t) {
    if (!fx.type) return;
    const k = (t - fx.start) / fx.dur;
    if (k < 0 || k > 1) return;
    ctx2d.save();
    if (fx.type === 'flash') {
      ctx2d.fillStyle = `rgba(255,255,255,${(0.85 * (1 - k) * (1 - k)).toFixed(3)})`;
      ctx2d.fillRect(0, 0, W, H);
    } else if (fx.type === 'fade') {
      const a = k < 0.5 ? k * 2 : (1 - k) * 2;
      ctx2d.fillStyle = `rgba(0,0,0,${(0.9 * a).toFixed(3)})`;
      ctx2d.fillRect(0, 0, W, H);
    } else if (fx.type === 'dissolve' && fx.snapReady) {
      ctx2d.globalAlpha = 1 - k;
      ctx2d.drawImage(fxCanvas, 0, 0);
    } else if (fx.type === 'whip') {
      // Horizontal smear: stacked offset copies fake a fast pan blur
      const strength = (1 - k) * 0.55;
      ctx2d.globalAlpha = strength * 0.5;
      for (const off of [-60, -30, 30, 60]) ctx2d.drawImage(compCanvas, off * (1 - k), 0);
    }
    ctx2d.restore();
  }

  // 2D overlays queued by the scene during onUpdate (labels, counters, badges, gauges); drawn over this frame only
  const overlayQ = [];
  function overlay(fn) { overlayQ.push(fn); }

  function renderComposite(t, captions, options = {}) {
    composer.render();
    ctx2d.clearRect(0, 0, W, H);
    ctx2d.drawImage(renderer.domElement, 0, 0, W, H);
    for (const fn of overlayQ) { ctx2d.save(); try { fn(ctx2d, t); } catch (e) { console.error(e); } ctx2d.restore(); }
    overlayQ.length = 0;
    drawTransitionFx(t);
    fx.lastT = t;

    if (options.thumbSpec) {
      drawThumbOverlay(ctx2d, options.thumbSpec);
      return;
    }

    // Subtle dead-center watermark
    ctx2d.save();
    ctx2d.font = '700 30px "Montserrat", "Inter", Arial, sans-serif';
    ctx2d.textAlign = 'center';
    ctx2d.textBaseline = 'middle';
    ctx2d.fillStyle = 'rgba(255, 255, 255, 0.11)';
    ctx2d.fillText(opts.watermark ?? 'sasuke.explores', W * 0.5, H * 0.5);
    ctx2d.restore();

    // Reference-style captions: 1–2 words, natural case, heavy white sans with a black outline + soft shadow, ~70% height
    const cap = findCaptionAt(t, captions);
    if (cap) {
      const age = Math.max(0, t - cap[0]);
      const pop = age < 0.08 ? 1.08 - 0.08 * (age / 0.08) : 1.0;
      const text = String(cap[2] || '').trim();
      if (text && (cap[3] || opts.captionStyle === 'sentence')) {
        drawSentenceCaption(ctx2d, text, (cap[3] && cap[3].hl) || [], pop);
      } else if (text) {
        ctx2d.save();
        ctx2d.translate(W * 0.5, H * (opts.captionY ?? 0.70));
        let size = opts.captionSize ?? 78;
        ctx2d.font = `900 ${size}px "Montserrat", "Inter", "Arial Black", Arial, sans-serif`;
        const maxW = W * 0.86;
        const mw = ctx2d.measureText(text).width;
        if (mw > maxW) {
          size = Math.floor(size * maxW / mw);
          ctx2d.font = `900 ${size}px "Montserrat", "Inter", "Arial Black", Arial, sans-serif`;
        }
        ctx2d.scale(pop, pop);
        ctx2d.textAlign = 'center';
        ctx2d.textBaseline = 'middle';
        ctx2d.lineJoin = 'round';
        ctx2d.shadowColor = 'rgba(0,0,0,0.55)';
        ctx2d.shadowBlur = 14;
        ctx2d.shadowOffsetY = 5;
        ctx2d.lineWidth = Math.max(8, size * 0.13);
        ctx2d.strokeStyle = '#0A0A0A';
        ctx2d.strokeText(text, 0, 0);
        ctx2d.shadowColor = 'transparent';
        ctx2d.fillStyle = '#FFFFFF';
        ctx2d.fillText(text, 0, 0);
        ctx2d.restore();
      }
    }
  }

  // Reference-style sentence caption: 1-2 lines, bold white, key words in orange/green, soft shadow, no heavy outline.
  function drawSentenceCaption(ctx, text, hl, pop = 1) {
    const size = opts.captionSize ?? 62, lh = size * 1.18, maxW = W * 0.84;
    const font = `800 ${size}px "Montserrat", "Inter", "Arial Black", Arial, sans-serif`;
    ctx.save();
    ctx.font = font; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const low = hl.map(h => String(h).toLowerCase());
    // mark which characters are highlighted
    const marks = new Array(text.length).fill(0);
    low.forEach((h, k) => { let i = text.toLowerCase().indexOf(h); while (h && i >= 0) { for (let j = i; j < i + h.length; j++) marks[j] = 1 + (k % 2); i = text.toLowerCase().indexOf(h, i + h.length); } });
    const words = []; let pos = 0;
    for (const w of text.split(' ')) { words.push({ w, m: marks.slice(pos, pos + w.length) }); pos += w.length + 1; }
    const lines = [[]]; let lw = 0; const sp = ctx.measureText(' ').width;
    for (const wd of words) { const ww = ctx.measureText(wd.w).width; if (lw + ww > maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push(wd); lw += ww + sp; }
    const y0 = H * (opts.captionY ?? 0.70) - (lines.length - 1) * lh / 2;
    ctx.translate(W / 2, 0); ctx.scale(pop, pop);
    const colors = ['#FFFFFF', '#FFB23F', '#3FE0B0'];
    lines.forEach((ln, li) => {
      const total = ln.reduce((a, wd) => a + ctx.measureText(wd.w).width, 0) + sp * (ln.length - 1);
      let x = -total / 2; const y = y0 + li * lh;
      for (const wd of ln) {
        for (let i = 0; i < wd.w.length; i++) {
          const ch = wd.w[i];
          ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
          ctx.lineWidth = size * 0.07; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(ch, x, y);
          ctx.shadowColor = 'transparent';
          ctx.fillStyle = colors[wd.m[i] || 0]; ctx.fillText(ch, x, y);
          x += ctx.measureText(ch).width;
        }
        x += sp;
      }
    });
    ctx.restore();
  }

  // The cover people see before they tap: punch-in on the hero moment, richer colour, huge 2-line hook with the
  // key word on a tilted yellow sticker, optional red circle / arrow on the hidden detail.
  // thumbSpec: { headline, time, highlight?: 'WORD', zoom?: 1.25, focus?: [x, y] (0-1 of the frame),
  //              circle?: [x, y, r] (0-1), arrow?: true | { from: [x, y], to: [x, y] } (0-1), badge?: 'STEP 1',
  //              textAt?: 'top' | 'bottom' (put the words where there are no faces) }
  let thumbCanvas = null;
  function drawThumbOverlay(ctx, spec) {
    if (!thumbCanvas) { thumbCanvas = document.createElement('canvas'); thumbCanvas.width = W; thumbCanvas.height = H; }
    const tc = thumbCanvas.getContext('2d');
    tc.clearRect(0, 0, W, H); tc.drawImage(ctx.canvas, 0, 0);
    // 1. punch-in + colour
    const zoom = Math.max(1, Math.min(2.2, spec.zoom ?? 1.22));
    const [fx, fy] = spec.focus ?? [0.5, 0.58];
    const sw = W / zoom, sh = H / zoom;
    const sx = Math.max(0, Math.min(W - sw, fx * W - sw / 2)), sy = Math.max(0, Math.min(H - sh, fy * H - sh / 2));
    ctx.save();
    ctx.filter = 'contrast(1.12) saturate(1.38) brightness(1.04)';
    ctx.drawImage(thumbCanvas, sx, sy, sw, sh, 0, 0, W, H);
    ctx.filter = 'none';
    // 2. vignette + a darker top band so the words read on any background
    const vg = ctx.createRadialGradient(W / 2, H * 0.55, W * 0.35, W / 2, H * 0.55, H * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    const atBottom = spec.textAt === 'bottom';
    const tg = atBottom ? ctx.createLinearGradient(0, H, 0, H * 0.55) : ctx.createLinearGradient(0, 0, 0, H * 0.42);
    tg.addColorStop(0, 'rgba(0,0,0,0.6)'); tg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = tg; ctx.fillRect(0, atBottom ? H * 0.55 : 0, W, H * 0.45);
    // 3. red circle on the hidden detail
    if (spec.circle) {
      const [cx, cy, r] = spec.circle;
      const X = (cx * W - sx) * zoom, Y = (cy * H - sy) * zoom, R = r * W * zoom;
      ctx.lineWidth = 34; ctx.strokeStyle = '#111'; ctx.beginPath(); ctx.arc(X, Y, R, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 20; ctx.strokeStyle = '#FF2D2D'; ctx.beginPath(); ctx.arc(X, Y, R, 0, Math.PI * 2); ctx.stroke();
    }
    // 4. arrow
    if (spec.arrow) {
      const a = spec.arrow === true ? { from: [0.8, 0.4], to: [0.55, 0.55] } : spec.arrow;
      const ax = (a.to[0] * W - sx) * zoom, ay = (a.to[1] * H - sy) * zoom;
      const bx = (a.from[0] * W - sx) * zoom, by = (a.from[1] * H - sy) * zoom;
      const mx = (ax + bx) / 2 + (by - ay) * 0.25, my = (ay + by) / 2 - (bx - ax) * 0.25;
      ctx.lineCap = 'round';
      for (const [w, c] of [[40, '#111'], [24, '#FF2D2D']]) {
        ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(mx, my, ax, ay); ctx.stroke();
      }
      const ang = Math.atan2(ay - my, ax - mx);
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
      ctx.fillStyle = '#FF2D2D'; ctx.strokeStyle = '#111'; ctx.lineWidth = 10; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(-30, -40); ctx.lineTo(-30, 40); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.restore();
    }
    // 5. the hook: max 2 lines, as big as fits; the highlight word's line sits on a tilted yellow sticker
    const words = String(spec.headline || 'WAIT FOR THIS').toUpperCase().split(/\s+/).filter(Boolean);
    let lines = [words.join(' ')];
    if (words.length > 1 && lines[0].length > 10) {
      let best = null;
      for (let i = 1; i < words.length; i++) {
        const l = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
        const score = Math.max(l[0].length, l[1].length);
        if (!best || score < best.score) best = { l, score };
      }
      lines = best.l;
    }
    const hi = String(spec.highlight || '').toUpperCase();
    let hiLine = hi ? lines.findIndex(l => l.includes(hi)) : -1;
    if (hiLine < 0) hiLine = lines.length - 1;
    const font = s => `900 ${s}px "Montserrat", "Arial Black", Impact, sans-serif`;
    let size = 210;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    while (size > 90) { ctx.font = font(size); if (Math.max(...lines.map(l => ctx.measureText(l).width)) <= W * 0.84) break; size -= 6; }
    let y = (atBottom ? H * 0.80 - (lines.length - 1) * size * 1.28 : H * 0.12) + size * 0.55;
    lines.forEach((ln, i) => {
      ctx.save();
      ctx.font = font(size);
      if (i === hiLine) {
        const w = ctx.measureText(ln).width + size * 0.5, h = size * 1.12;
        ctx.translate(W / 2, y); ctx.rotate(-0.045);
        ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
        ctx.fillStyle = '#FFD60A';
        ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 26); ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.lineWidth = 9; ctx.strokeStyle = '#111'; ctx.stroke();
        ctx.fillStyle = '#111'; ctx.fillText(ln, 0, size * 0.04);
      } else {
        ctx.translate(W / 2, y);
        ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 26;
        ctx.lineWidth = Math.max(14, size * 0.12); ctx.strokeStyle = '#111'; ctx.strokeText(ln, 0, 0);
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = '#FFFFFF'; ctx.fillText(ln, 0, 0);
      }
      ctx.restore();
      y += size * 1.28;
    });
    // 6. optional small red tag ("STEP 1", "PART 2", "SAFE?")
    if (spec.badge) {
      ctx.font = font(64); const bw = ctx.measureText(String(spec.badge).toUpperCase()).width + 60;
      ctx.save(); ctx.translate(W * 0.06 + bw / 2, y + 30); ctx.rotate(-0.06);
      ctx.fillStyle = '#FF2D2D'; ctx.beginPath(); ctx.roundRect(-bw / 2, -50, bw, 100, 18); ctx.fill();
      ctx.lineWidth = 7; ctx.strokeStyle = '#111'; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillText(String(spec.badge).toUpperCase(), 0, 4); ctx.restore();
    }
    ctx.restore();
  }

  return { renderer, scene, camera, composer, bloom, ao, compCanvas, ctx2d, renderComposite, setTransitionFx, overlay };
}

export function createLightingRig(scene) {
  const group = new THREE.Group();
  const hemi = new THREE.HemisphereLight('#99C8FF', '#5A5248', 0.85);
  const key = new THREE.DirectionalLight('#FFF3D6', 2.4);
  key.position.set(5.5, 9.0, 6.5);
  key.castShadow = true;
  key.shadow.mapSize.set(QLITE ? 2048 : 4096, QLITE ? 2048 : 4096);
  key.shadow.radius = 3;
  key.shadow.camera.left = -12;
  key.shadow.camera.right = 12;
  key.shadow.camera.top = 12;
  key.shadow.camera.bottom = -12;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 45;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.04;

  const rim = new THREE.DirectionalLight('#FFE2B8', 0.65);
  rim.position.set(-5.0, 4.5, -6.5);
  rim.castShadow = false;

  const frontFill = new THREE.PointLight('#FFFFFF', 0.4, 14, 2);
  frontFill.position.set(0, 2.2, 4.5);

  group.add(hemi, key, rim, frontFill);
  scene.add(group);

  const presets = {
    day_city: { bg: '#84BEFF', fog: '#B8D4F5', fogD: 0.0045, hemiSky: '#99C8FF', hemiGnd: '#5A5248', hemiI: 0.92, keyCol: '#FFF3D6', keyI: 2.6, keyPos: [5.5, 9.5, 6.5], rimCol: '#FFE2B8', rimI: 0.55, fillI: 0.35 },
    office: { bg: '#D6E6F2', fog: '#D6E6F2', fogD: 0.003, hemiSky: '#C7DCF0', hemiGnd: '#54483D', hemiI: 0.82, keyCol: '#FFF0CC', keyI: 2.2, keyPos: [4.5, 6.5, 5.5], rimCol: '#FFFFFF', rimI: 0.45, fillI: 0.65 },
    night_street: { bg: '#0B1026', fog: '#0F1630', fogD: 0.014, hemiSky: '#2E4582', hemiGnd: '#181620', hemiI: 0.62, keyCol: '#FFD99B', keyI: 1.9, keyPos: [2.2, 5.5, 4.8], rimCol: '#6B8CFF', rimI: 0.85, fillI: 0.55 },
    car_day: { bg: '#90C6FF', fog: '#BBD6F2', fogD: 0.005, hemiSky: '#A8CCFF', hemiGnd: '#4A4540', hemiI: 0.90, keyCol: '#FFF4DC', keyI: 2.4, keyPos: [3.5, 6.0, 5.0], rimCol: '#88C8FF', rimI: 0.5, fillI: 0.55 },
    car_night: { bg: '#0A1024', fog: '#0E1734', fogD: 0.015, hemiSky: '#1E2D58', hemiGnd: '#10121A', hemiI: 0.52, keyCol: '#4CC9F0', keyI: 1.4, keyPos: [1.5, 3.0, 4.5], rimCol: '#FFD89A', rimI: 0.75, fillI: 0.75 },
    spacecraft: { bg: '#0D1322', fog: '#0D1322', fogD: 0.004, hemiSky: '#D5E5FA', hemiGnd: '#2C3344', hemiI: 0.78, keyCol: '#EBF4FF', keyI: 2.3, keyPos: [2.0, 6.5, 5.0], rimCol: '#6EC6FF', rimI: 0.95, fillI: 0.55 },
    mission_control: { bg: '#080F20', fog: '#0B142B', fogD: 0.01, hemiSky: '#2B4278', hemiGnd: '#111622', hemiI: 0.58, keyCol: '#F0F6FF', keyI: 2.1, keyPos: [2.5, 6.0, 5.0], rimCol: '#38BDF8', rimI: 0.9, fillI: 0.6 },
    deep_space: { bg: '#020308', fog: '#020308', fogD: 0.002, hemiSky: '#3A5894', hemiGnd: '#0C1222', hemiI: 0.45, keyCol: '#FFFFFF', keyI: 3.1, keyPos: [7.0, 5.0, 6.0], rimCol: '#44CCFF', rimI: 0.85, fillI: 0.45 },
    xray_lab: { bg: '#061428', fog: '#081D38', fogD: 0.009, hemiSky: '#38BDF8', hemiGnd: '#0F172A', hemiI: 0.68, keyCol: '#E0F2FE', keyI: 2.2, keyPos: [3.5, 6.0, 5.5], rimCol: '#22D3EE', rimI: 1.1, fillI: 0.65 },
    kitchen_day: { bg: '#CFE3F5', fog: '#DDEAF5', fogD: 0.004, hemiSky: '#D8E8F8', hemiGnd: '#5C4A3A', hemiI: 0.9, keyCol: '#FFF1D2', keyI: 2.3, keyPos: [4.0, 6.5, 5.0], rimCol: '#FFE6BF', rimI: 0.55, fillI: 0.6 },
    kitchen_night: { bg: '#0C1430', fog: '#0E1736', fogD: 0.012, hemiSky: '#2A3D78', hemiGnd: '#14121C', hemiI: 0.55, keyCol: '#FFD7A0', keyI: 1.5, keyPos: [1.5, 5.0, 3.5], rimCol: '#5B7CFF', rimI: 0.9, fillI: 0.5 },
    bedroom_night: { bg: '#0A1030', fog: '#0B1236', fogD: 0.01, hemiSky: '#2C47A8', hemiGnd: '#10101A', hemiI: 0.6, keyCol: '#6F8CFF', keyI: 1.2, keyPos: [-2.5, 5.0, 4.0], rimCol: '#FFB86B', rimI: 0.7, fillI: 0.45 },
  };

  const skyCache = new Map();
  function skyTexture(hex) {
    if (skyCache.has(hex)) return skyCache.get(hex);
    const base = new THREE.Color(hex);
    const hsl = {};
    base.getHSL(hsl);
    const top = new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.1), Math.max(0, hsl.l * 0.72));
    const horizon = new THREE.Color().setHSL(hsl.h, hsl.s * 0.7, Math.min(0.97, hsl.l + (1 - hsl.l) * 0.45));
    const tex = makeCanvasTex(16, 512, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#' + top.getHexString());
      g.addColorStop(0.55, '#' + base.getHexString());
      g.addColorStop(1, '#' + horizon.getHexString());
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    skyCache.set(hex, tex);
    return tex;
  }

  function setPreset(name) {
    const p = presets[name] || presets.day_city;
    if (!scene.userData.hdri) scene.background = skyTexture(p.bg);   // a real HDRI sky (useHDRI) is kept
    scene.fog = new THREE.FogExp2(p.fog, p.fogD);
    hemi.color.set(p.hemiSky);
    hemi.groundColor.set(p.hemiGnd);
    hemi.intensity = p.hemiI;
    key.color.set(p.keyCol);
    key.intensity = p.keyI;
    key.position.set(p.keyPos[0], p.keyPos[1], p.keyPos[2]);
    rim.color.set(p.rimCol);
    rim.intensity = p.rimI;
    frontFill.intensity = p.fillI;
  }

  setPreset('day_city');
  return { group, hemi, key, rim, frontFill, setPreset };
}

// ---------------------------------------------------------------------------------------------
// Rick's-Clips style 2D character (v2): white round head, bean body, thin bendy stick limbs,
// real hair / hats / outfit details, 14 expressions, pupils that look around, lean + bob.
// API-compatible with v1: createCharacter3D(cfg) -> { root, bodyMesh, update(pose, t, camera, voiceSegments), state }
// ---------------------------------------------------------------------------------------------
const EXPR_ALIASES = {
  WIDE_SHOCKED: 'SHOCKED', SURPRISED: 'SHOCKED', SCARED: 'SHOCKED',
  DEADPAN_HALF_LID: 'DEADPAN', BORED: 'DEADPAN', NEUTRAL_DASH: 'NEUTRAL',
  HAPPY_ARCS: 'HAPPY', LAUGH: 'GRIN', EXCITED: 'GRIN',
  SMUG_SQUINT: 'SMUG', SUSPICIOUS: 'SMUG',
  OPEN_TALK: 'TALK', OPEN_TALK_WIDE: 'TALK', SPEAKING: 'TALK',
  NERVOUS_WAVY: 'NERVOUS', SWEAT: 'NERVOUS', WORRIED: 'NERVOUS',
  GRIMACE_TEETH: 'GRIMACE', PAIN: 'GRIMACE',
  FURIOUS: 'ANGRY', MAD: 'ANGRY', CRY: 'SAD', TIRED: 'SLEEPY', ASLEEP: 'SLEEPY', THINKING: 'CONFUSED',
};
export const EXPRESSIONS = ['NEUTRAL', 'HAPPY', 'GRIN', 'TALK', 'SHOCKED', 'DEADPAN', 'SMUG', 'ANGRY', 'EYE_ROLL', 'NERVOUS', 'SAD', 'GRIMACE', 'SLEEPY', 'CONFUSED'];

// Arm targets are [x, y] offsets of the hand from the shoulder in arm lengths (x: + = screen right, y: + = down).
// Leg targets are [x, y] offsets of the foot from its rest spot in leg lengths.
export const POSES = {
  idle: { lArm: [-0.28, 0.9], rArm: [0.28, 0.9], lLeg: [0, 0], rLeg: [0, 0] },
  handsOnHips: { lArm: [-0.12, 0.62], rArm: [0.12, 0.62], lLeg: [-0.05, 0], rLeg: [0.05, 0] },
  wave: (side = 'R', t = 0) => {
    const w = Math.sin(t * 9) * 0.18;
    return side === 'L'
      ? { lArm: [-0.55 + w, -0.78], rArm: [0.28, 0.9], lLeg: [0, 0], rLeg: [0, 0] }
      : { lArm: [-0.28, 0.9], rArm: [0.55 + w, -0.78], lLeg: [0, 0], rLeg: [0, 0] };
  },
  point: (side = 'R') => (side === 'L'
    ? { lArm: [-0.97, 0.02], rArm: [0.28, 0.9], lLeg: [0, 0], rLeg: [0, 0] }
    : { lArm: [-0.28, 0.9], rArm: [0.97, 0.02], lLeg: [0, 0], rLeg: [0, 0] }),
  armsUp: { lArm: [-0.45, -0.86], rArm: [0.45, -0.86], lLeg: [-0.04, 0], rLeg: [0.04, 0] },
  shrug: { lArm: [-0.72, 0.12], rArm: [0.72, 0.12], lLeg: [0, 0], rLeg: [0, 0] },
  facepalm: { lArm: [-0.28, 0.9], rArm: [-0.3, -0.75], lLeg: [0, 0], rLeg: [0, 0] },
  holdFront: { lArm: [0.32, 0.5], rArm: [-0.32, 0.5], lLeg: [0, 0], rLeg: [0, 0] },
  crossArms: { lArm: [0.62, 0.36], rArm: [-0.62, 0.4], lLeg: [0, 0], rLeg: [0, 0] },
  thinking: { lArm: [0.42, 0.5], rArm: [-0.34, -0.28], lLeg: [0, 0], rLeg: [0, 0] },
  sit: { lArm: [0.05, 0.62], rArm: [-0.05, 0.62], lLeg: [-0.18, -0.34], rLeg: [0.18, -0.34] },
  panic: (t = 0) => {
    const j = Math.sin(t * 14) * 0.12;
    return { lArm: [-0.5 + j, -0.9], rArm: [0.5 - j, -0.9], lLeg: [-0.06, 0], rLeg: [0.06, -Math.abs(j)] };
  },
};
export function walkPose(t, speed = 1) {
  const p = t * 7.5 * speed;
  const s = Math.sin(p);
  return {
    lArm: [-0.28 - s * 0.22, 0.86], rArm: [0.28 - s * 0.22, 0.86],
    lLeg: [s * 0.16, -Math.max(0, s) * 0.16], rLeg: [-s * 0.16, -Math.max(0, -s) * 0.16],
    bob: Math.abs(Math.cos(p)) * 0.025,
  };
}

function shadeHex(hex, amt) {
  const c = new THREE.Color(hex);
  const hsl = {};
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + amt)));
  return '#' + c.getHexString();
}

export function createCharacter3D(cfg = {}) {
  const root = new THREE.Group();
  const CW = 1024;
  const CH = 1536;
  const c2d = document.createElement('canvas');
  c2d.width = CW;
  c2d.height = CH;
  const ctx = c2d.getContext('2d');

  const tex = new THREE.CanvasTexture(c2d);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const toonGrad = buildToonGradient();
  const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide,
    emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: cfg.selfLight ?? 0.28 });
  const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });

  const height = cfg.height ?? 1.75;
  const width = height * (CW / CH);
  const planeGeo = new THREE.PlaneGeometry(width, height);
  planeGeo.translate(0, height * 0.5, 0);
  const bodyMesh = new THREE.Mesh(planeGeo, mat);
  bodyMesh.customDepthMaterial = depthMat;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  // ---- canvas layout (px) ----
  const cx = CW * 0.5;
  const headY = 395;
  const headRx = 228;
  const headRy = 212;
  const OUT = 15;               // outline width
  const LIMB = 17;              // stick limb width
  const shoulderY = 650;
  const shoulderDX = 128;
  const hipY = 985;
  const hipDX = 62;
  const footY = 1512;
  const footDX = 78;
  const ARM_SEG = 150;
  const LEG_SEG = 265;
  const INK = '#141212';

  // ---- real 3D limbs for gripping props (thin, matching the 2D sticks) ----
  const limbMat = new THREE.MeshToonMaterial({ color: INK, gradientMap: toonGrad });
  const rLimb = height * 0.0062;
  const unitCyl = new THREE.CylinderGeometry(rLimb, rLimb, 1.0, 8);
  const jointGeo = new THREE.SphereGeometry(rLimb * 1.02, 8, 6);
  const handGeo = new THREE.SphereGeometry(rLimb * 1.9, 10, 8);
  function make3DLimb() {
    const grp = new THREE.Group();
    const sJoint = new THREE.Mesh(jointGeo, limbMat);
    const upper = new THREE.Mesh(unitCyl, limbMat);
    const mid = new THREE.Mesh(jointGeo, limbMat);
    const lower = new THREE.Mesh(unitCyl, limbMat);
    const endCap = new THREE.Mesh(handGeo, limbMat);
    [sJoint, upper, mid, lower, endCap].forEach(m => { m.castShadow = true; m.receiveShadow = false; });
    grp.add(sJoint, upper, mid, lower, endCap);
    grp.visible = false;
    root.add(grp);
    return { grp, sJoint, upper, mid, lower, endCap };
  }
  const limbs3D = { L: make3DLimb(), R: make3DLimb(), LL: make3DLimb(), RL: make3DLimb() };
  const _invMat = new THREE.Matrix4();
  const _upY = new THREE.Vector3(0, 1, 0);
  const _pA = new THREE.Vector3();
  const _pB = new THREE.Vector3();
  const _pMid = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _dirN = new THREE.Vector3();
  const _pole = new THREE.Vector3();
  const _side = new THREE.Vector3();
  const _orig = new THREE.Vector3();
  const _poleIn = new THREE.Vector3();
  const _camLocal = new THREE.Vector3();

  function orientSeg(mesh, a, b) {
    _dir.subVectors(b, a);
    const len = Math.max(0.001, _dir.length());
    mesh.position.copy(a).addScaledVector(_dir, 0.5);
    mesh.scale.set(1, len, 1);
    _dir.normalize();
    mesh.quaternion.setFromUnitVectors(_upY, _dir);
  }
  function placeLimbWorld(limb, originLocal, targetWorld, upperLen, lowerLen, poleDirLocal) {
    root.updateMatrixWorld(true);
    _invMat.copy(root.matrixWorld).invert();
    _pB.copy(targetWorld).applyMatrix4(_invMat);
    _pA.copy(originLocal);
    _dir.subVectors(_pB, _pA);
    const maxReach = Math.max(0.05, upperLen + lowerLen - 0.01);
    let dist = _dir.length();
    if (dist < 0.01) { _dir.set(0, -1, 0); dist = 0.01; }
    if (dist > maxReach) {
      _dir.multiplyScalar(maxReach / dist);
      _pB.copy(_pA).add(_dir);
      dist = maxReach;
    }
    _dirN.copy(_dir).normalize();
    _pole.copy(poleDirLocal);
    _side.copy(_pole).addScaledVector(_dirN, -_pole.dot(_dirN));
    if (_side.lengthSq() < 1e-5) _side.set(0, 0, 1);
    _side.normalize();
    const cosA = Math.max(-1, Math.min(1, (upperLen * upperLen + dist * dist - lowerLen * lowerLen) / (2 * upperLen * dist)));
    const along = cosA * upperLen;
    const perp = Math.sqrt(Math.max(0, upperLen * upperLen - along * along));
    _pMid.copy(_pA).addScaledVector(_dirN, along).addScaledVector(_side, perp);
    limb.grp.visible = true;
    limb.sJoint.position.copy(_pA);
    limb.mid.position.copy(_pMid);
    limb.endCap.position.copy(_pB);
    orientSeg(limb.upper, _pA, _pMid);
    orientSeg(limb.lower, _pMid, _pB);
  }

  // ---- state ----
  const rawCol = new THREE.Color(cfg.shirtColor ?? '#F2C230');
  const hsl = {};
  rawCol.getHSL(hsl);
  if (!cfg.keepShirtColor && hsl.l < 0.38) rawCol.setHSL(hsl.h, Math.max(0.5, hsl.s), 0.5);
  const legacyHair = { messy: 'messy', spiky: 'spiky', bob: 'bob' };
  const state = {
    expr: 'NEUTRAL',
    mouth: 0,
    blink: false,
    sweat: false,
    look: [0, 0],
    hideArms: Boolean(cfg.hideArms),
    hideLegs: Boolean(cfg.hideLegs),
    hasHand3D: false,
    hasFoot3D: false,
    lArm: POSES.idle.lArm.slice(),
    rArm: POSES.idle.rArm.slice(),
    lLeg: [0, 0],
    rLeg: [0, 0],
    lastKey: '',
    shirtColor: '#' + rawCol.getHexString(),
    hair: legacyHair[cfg.hair] || cfg.hair || 'tuft',
    hairColor: cfg.hairColor ?? '#7A4B26',
    hat: cfg.hat ?? '',
    hatColor: cfg.hatColor ?? '',
    outfit: cfg.outfit ?? 'plain',
    glasses: cfg.glasses ?? false, // true | 'sun' | 'round'
    headColor: cfg.headColor ?? '#FCFCFA',
    nametag: cfg.nametag ?? '',
    tieColor: cfg.tieColor ?? '#C8323A',
    accent: cfg.accentColor ?? '#F5C542',
    streak: cfg.streak ?? '',            // a coloured streak in the hair, e.g. '#FFFFFF'
    headband: cfg.headband ?? null,      // { cloth: '#1E2A44', plate: '#C9CED6' } cloth band + metal plate with our bolt mark
    rage: false,                         // pose.rage: eyes glow red with a white spark (the mascot's "ragebaited" look)
  };

  // ---- 2D helpers ----
  function limbPath(sx, sy, tx, ty, seg1, seg2, bendSign) {
    let dx = tx - sx;
    let dy = ty - sy;
    let d = Math.hypot(dx, dy);
    const maxR = seg1 + seg2 - 2;
    if (d > maxR) { tx = sx + dx / d * maxR; ty = sy + dy / d * maxR; dx = tx - sx; dy = ty - sy; d = maxR; }
    d = Math.max(1, d);
    const a = Math.acos(Math.max(-1, Math.min(1, (seg1 * seg1 + d * d - seg2 * seg2) / (2 * seg1 * d))));
    const base = Math.atan2(dy, dx);
    const ang = base + a * bendSign;
    const ex = sx + Math.cos(ang) * seg1;
    const ey = sy + Math.sin(ang) * seg1;
    // quadratic control so the rubber-hose curve passes through the elbow/knee
    const qx = 2 * ex - (sx + tx) * 0.5;
    const qy = 2 * ey - (sy + ty) * 0.5;
    return { ex, ey, qx, qy, tx, ty };
  }
  function strokeLimb(sx, sy, p) {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(p.qx, p.qy, p.tx, p.ty);
    ctx.stroke();
  }
  function torsoPath() {
    ctx.beginPath();
    ctx.moveTo(cx, 575);
    ctx.bezierCurveTo(cx + 112, 575, cx + 150, 640, cx + 160, 760);
    ctx.bezierCurveTo(cx + 172, 905, cx + 150, 1004, cx, 1006);
    ctx.bezierCurveTo(cx - 150, 1004, cx - 172, 905, cx - 160, 760);
    ctx.bezierCurveTo(cx - 150, 640, cx - 112, 575, cx, 575);
    ctx.closePath();
  }
  function headPath(grow = 0) {
    ctx.beginPath();
    ctx.ellipse(cx, headY, headRx + grow, headRy + grow, 0, 0, Math.PI * 2);
  }
  function roundRectPath(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawLegs() {
    if (state.outfit === 'shinobi') {
      // Full cartoon shinobi legs: white shorts, thigh pouch, bare knee, white shin wraps & navy sandals
      for (const side of [-1, 1]) {
        const leg = side < 0 ? state.lLeg : state.rLeg;
        const sx = cx + side * hipDX;
        const tx = cx + side * footDX + leg[0] * (LEG_SEG * 2);
        const ty = Math.min(footY, footY + leg[1] * (LEG_SEG * 2));
        const p = limbPath(sx, hipY, tx, ty, LEG_SEG, LEG_SEG, side < 0 ? 1 : -1);

        // helper to interpolate along quadratic leg curve
        const qPt = (u) => {
          const m = 1 - u;
          return [
            m * m * sx + 2 * m * u * p.qx + u * u * p.tx,
            m * m * hipY + 2 * m * u * p.qy + u * u * p.ty,
          ];
        };
        const segStroke = (u0, u1, w, col, outline = true) => {
          const a = qPt(u0), b = qPt(u1);
          ctx.lineCap = 'round';
          if (outline) {
            ctx.strokeStyle = INK; ctx.lineWidth = w + 18;
            ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
          }
          ctx.strokeStyle = col; ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
        };
        // white shin wraps (lower shin u=0.62..0.90)
        segStroke(0.60, 0.91, 56, '#ECEEF2', true);
        // navy top cuff of shin wrap
        segStroke(0.58, 0.64, 60, '#133C6B', true);
        // subtle wrap line stripes
        for (const uu of [0.70, 0.77, 0.84]) {
          const pt = qPt(uu), pt2 = qPt(uu + 0.02);
          ctx.strokeStyle = '#6B7280'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(pt[0] - 24, pt[1]); ctx.lineTo(pt2[0] + 24, pt2[1] - 4); ctx.stroke();
        }
        // bare skin knee section (u=0.45..0.60)
        segStroke(0.42, 0.59, 44, '#F3DDD2', true);
        // white shorts / trousers leg (u=0.0..0.44)
        segStroke(0.0, 0.43, 86, '#ECEEF2', true);
        // dark thigh strap & pouch on the right leg (screen right)
        if (side > 0) {
          const st = qPt(0.32);
          ctx.save();
          ctx.translate(st[0], st[1]);
          ctx.fillStyle = '#22262E'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
          roundRectPath(-52, -12, 104, 24, 6); ctx.fill(); ctx.stroke();
          roundRectPath(34, -30, 42, 84, 10); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        // navy shinobi sandal at foot
        ctx.save();
        ctx.translate(p.tx + side * 10, p.ty - 6);
        ctx.fillStyle = '#171C24'; ctx.strokeStyle = INK; ctx.lineWidth = 9;
        roundRectPath(-42, -10, 96, 30, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#133C6B';
        roundRectPath(-40, -34, 70, 32, 10); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F3DDD2';
        ctx.beginPath(); ctx.ellipse(side * 24 + 14, -4, 18, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      return;
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = LIMB;
    for (const side of [-1, 1]) {
      const leg = side < 0 ? state.lLeg : state.rLeg;
      const sx = cx + side * hipDX;
      const tx = cx + side * footDX + leg[0] * (LEG_SEG * 2);
      const ty = Math.min(footY, footY + leg[1] * (LEG_SEG * 2));
      const p = limbPath(sx, hipY, tx, ty, LEG_SEG, LEG_SEG, side < 0 ? 1 : -1);
      strokeLimb(sx, hipY, p);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(p.tx + side * 14, p.ty + 2, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function armTargets() {
    const out = [];
    for (const side of [-1, 1]) {
      const arm = side < 0 ? state.lArm : state.rArm;
      const sx = cx + side * shoulderDX;
      const tx = sx + arm[0] * (ARM_SEG * 2);
      const ty = shoulderY + arm[1] * (ARM_SEG * 2);
      // elbow bends outward-down for the left arm (screen left) and mirrored for the right
      const p = limbPath(sx, shoulderY, tx, ty, ARM_SEG, ARM_SEG, side < 0 ? -1 : 1);
      const overFace = p.ty < headY + headRy - 20 && Math.abs(p.tx - cx) < headRx;
      out.push({ side, sx, p, overFace });
    }
    return out;
  }
  function drawArm(a) {
    if (state.outfit === 'shinobi') {
      // white arm warmers + short navy sleeve + dark wrist cuff (matches Part 1 shinobi look)
      const qPt = (u) => {
        const m = 1 - u;
        return [
          m * m * a.sx + 2 * m * u * a.p.qx + u * u * a.p.tx,
          m * m * shoulderY + 2 * m * u * a.p.qy + u * u * a.p.ty,
        ];
      };
      const seg = (u0, u1, w, col) => {
        const p0 = qPt(u0), p1 = qPt(u1);
        ctx.lineCap = 'round';
        ctx.strokeStyle = INK; ctx.lineWidth = w + 16;
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
      };
      seg(0.42, 0.90, 32, '#ECEEF2');     // white arm warmer
      seg(0.84, 0.92, 34, '#22262E');     // dark wrist band
      seg(0.0, 0.44, 42, state.shirtColor); // short navy sleeve
      ctx.fillStyle = '#F3DDD2'; ctx.strokeStyle = INK; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(a.p.tx, a.p.ty, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      return;
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = LIMB;
    strokeLimb(a.sx, shoulderY, a.p);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(a.p.tx, a.p.ty, 15, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTorso() {
    const base = state.outfit === 'labcoat' ? '#F3F3EF' : state.shirtColor;
    ctx.save();
    torsoPath();
    ctx.fillStyle = base;
    ctx.fill();
    ctx.clip();
    // soft painted shading: light from upper-left
    const g = ctx.createLinearGradient(cx - 170, 600, cx + 170, 1000);
    g.addColorStop(0, 'rgba(255,255,255,0.22)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.0)');
    g.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 200, 560, 400, 460);
    drawOutfit(base);
    ctx.restore();
    torsoPath();
    ctx.strokeStyle = INK;
    ctx.lineWidth = OUT;
    ctx.stroke();
  }

  function drawNametag(x, y, text) {
    ctx.save();
    roundRectPath(x, y, 118, 46, 7);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = INK;
    let size = 26;
    ctx.font = `800 ${size}px "Comic Sans MS", "Marker Felt", "Inter", sans-serif`;
    const tw = ctx.measureText(text).width;
    if (tw > 104) { size = Math.floor(size * 104 / tw); ctx.font = `800 ${size}px "Comic Sans MS", "Marker Felt", "Inter", sans-serif`; }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 59, y + 24);
    ctx.restore();
  }

  function drawOutfit(base) {
    const dark = shadeHex(base, -0.16);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const o = state.outfit;
    if (o === 'jumpsuit') {
      ctx.strokeStyle = dark; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(cx, 600); ctx.lineTo(cx, 990); ctx.stroke();               // zipper
      ctx.beginPath(); ctx.moveTo(cx - 150, 880); ctx.lineTo(cx + 150, 880); ctx.stroke();   // belt seam
      ctx.fillStyle = shadeHex(state.accent, -0.05);                                          // shoulder patch
      ctx.beginPath(); ctx.arc(cx - 108, 690, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(cx - 108, 690, 9, 0, Math.PI * 2); ctx.fill();
    } else if (o === 'vest') {
      ctx.fillStyle = '#EDEFF2';                                                               // inner shirt V
      ctx.beginPath(); ctx.moveTo(cx - 70, 585); ctx.lineTo(cx, 690); ctx.lineTo(cx + 70, 585); ctx.closePath(); ctx.fill();
      for (const y of [775, 870]) {                                                            // reflective stripes
        ctx.fillStyle = '#D9DDE3';
        ctx.fillRect(cx - 200, y, 400, 30);
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillRect(cx - 200, y + 4, 400, 7);
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3;
        ctx.strokeRect(cx - 200, y, 400, 30);
      }
      ctx.strokeStyle = dark; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(cx, 690); ctx.lineTo(cx, 1000); ctx.stroke();
    } else if (o === 'suit' || o === 'labcoat') {
      const inner = o === 'labcoat' ? state.shirtColor : '#F5F5F2';
      ctx.fillStyle = inner;
      ctx.beginPath(); ctx.moveTo(cx - 82, 585); ctx.lineTo(cx, 780); ctx.lineTo(cx + 82, 585); ctx.closePath(); ctx.fill();
      if (o === 'suit') {
        ctx.fillStyle = state.tieColor;
        ctx.beginPath(); ctx.moveTo(cx - 16, 610); ctx.lineTo(cx + 16, 610); ctx.lineTo(cx + 22, 735); ctx.lineTo(cx, 772); ctx.lineTo(cx - 22, 735); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
      }
      ctx.strokeStyle = shadeHex(o === 'labcoat' ? '#F3F3EF' : base, -0.25); ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(cx - 82, 585); ctx.lineTo(cx - 20, 800); ctx.lineTo(cx - 20, 1000); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 82, 585); ctx.lineTo(cx + 20, 800); ctx.lineTo(cx + 20, 1000); ctx.stroke();
      if (o === 'labcoat') {                                                                    // pocket + pen
        ctx.strokeRect(cx + 50, 820, 70, 60);
        ctx.fillStyle = '#2563EB'; ctx.fillRect(cx + 70, 800, 9, 40);
      }
    } else if (o === 'uniform') {
      ctx.fillStyle = dark;                                                                     // collar
      ctx.beginPath(); ctx.moveTo(cx - 95, 585); ctx.lineTo(cx, 650); ctx.lineTo(cx + 95, 585); ctx.lineTo(cx + 60, 660); ctx.lineTo(cx, 690); ctx.lineTo(cx - 60, 660); ctx.closePath(); ctx.fill();
      ctx.fillStyle = state.accent;                                                             // badge
      ctx.beginPath();
      const bx = cx - 85; const by = 730;
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 30 : 13;
        const a = -Math.PI / 2 + i * Math.PI / 5;
        if (i === 0) ctx.moveTo(bx + Math.cos(a) * r, by + Math.sin(a) * r); else ctx.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = shadeHex(state.accent, -0.1);                                             // buttons
      for (const y of [740, 820, 900]) { ctx.beginPath(); ctx.arc(cx, y, 10, 0, Math.PI * 2); ctx.fill(); }
    } else if (o === 'hoodie') {
      ctx.strokeStyle = dark; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(cx, 585, 95, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();        // hood rim
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(cx - 30, 670); ctx.lineTo(cx - 34, 760); ctx.moveTo(cx + 30, 670); ctx.lineTo(cx + 34, 760); ctx.stroke(); // strings
      roundRectPath(cx - 95, 850, 190, 95, 30); ctx.stroke();                                  // pouch
    } else if (o === 'shinobi') {
      // high-collared navy tunic + crisp white shorts waist + subtle seam (trousers drawn dynamically in drawLegs)
      const collar = shadeHex(base, -0.08);
      ctx.fillStyle = '#ECEEF2';                                                                // white shorts waistband / seat
      ctx.fillRect(cx - 200, 882, 400, 145);
      ctx.fillStyle = INK;
      ctx.fillRect(cx - 200, 878, 400, 9);
      // flared dark-blue tunic seam
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx, 668); ctx.lineTo(cx, 874); ctx.stroke();
      // tall popped navy collar framing neck
      ctx.fillStyle = collar;
      ctx.beginPath();
      ctx.moveTo(cx - 134, 570); ctx.lineTo(cx + 134, 570);
      ctx.lineTo(cx + 114, 654); ctx.quadraticCurveTo(cx, 684, cx - 114, 654);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke();
      // tiny white undershirt trim at wrists handled by sleeve feel
      ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(cx - 32, 920); ctx.lineTo(cx, 995); ctx.lineTo(cx + 32, 920); ctx.stroke();
    } else {
      ctx.strokeStyle = dark; ctx.lineWidth = 7;                                                // simple collar
      ctx.beginPath(); ctx.arc(cx, 575, 70, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
    if (state.nametag) drawNametag(cx + 18, 700, String(state.nametag).slice(0, 10));
  }

  function drawHead() {
    ctx.save();
    headPath();
    const g = ctx.createRadialGradient(cx - 70, headY - 80, 40, cx + 30, headY + 20, headRx * 1.25);
    g.addColorStop(0, state.headColor);
    g.addColorStop(0.62, state.headColor);
    g.addColorStop(1, shadeHex(state.headColor, -0.12));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = OUT;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }

  function hairStrands(col, x0, x1, y0, y1, n) {
    ctx.save();
    ctx.strokeStyle = shadeHex(col, 0.12);
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * (i + 0.5) / n;
      ctx.beginPath();
      ctx.moveTo(x - 10, y1);
      ctx.quadraticCurveTo(x + 12, (y0 + y1) * 0.5, x - 4, y0);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBackHair() {
    const col = state.hairColor;
    if (state.hair === 'ninja_spiky') {
      // Dramatic asymmetrical back-left ducktail spikes flaring behind the head (matches classic Part 1 silhouette)
      ctx.save();
      ctx.fillStyle = shadeHex(col, -0.04);
      ctx.strokeStyle = INK;
      ctx.lineWidth = OUT - 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - headRx * 0.65, headY - headRy * 0.72);
      // 4 bold sharp swept-up spikes fanning off the left/back side
      ctx.lineTo(cx - headRx * 1.15, headY - headRy * 1.62);
      ctx.lineTo(cx - headRx * 0.96, headY - headRy * 1.02);
      ctx.lineTo(cx - headRx * 1.72, headY - headRy * 1.46);
      ctx.lineTo(cx - headRx * 1.18, headY - headRy * 0.78);
      ctx.lineTo(cx - headRx * 1.66, headY - headRy * 0.66);
      ctx.lineTo(cx - headRx * 1.12, headY - headRy * 0.36);
      ctx.lineTo(cx - headRx * 1.38, headY - headRy * 0.08);
      ctx.lineTo(cx - headRx * 0.85, headY + headRy * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if (state.hair === 'long' || state.hair === 'bob') {
      const bottom = state.hair === 'long' ? headY + headRy + 120 : headY + headRy * 0.45;
      ctx.save();
      ctx.fillStyle = shadeHex(col, -0.06);
      ctx.strokeStyle = INK;
      ctx.lineWidth = OUT - 3;
      ctx.beginPath();
      ctx.moveTo(cx - headRx - 26, headY - 20);
      ctx.quadraticCurveTo(cx - headRx - 40, bottom - 40, cx - headRx + 30, bottom);
      ctx.lineTo(cx + headRx - 30, bottom);
      ctx.quadraticCurveTo(cx + headRx + 40, bottom - 40, cx + headRx + 26, headY - 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawHair() {
    const col = state.hairColor;
    const h = state.hair;
    if (h === 'bald' || (state.hat && state.hat !== 'headset')) return;
    ctx.save();
    ctx.fillStyle = col;
    ctx.strokeStyle = INK;
    ctx.lineWidth = OUT - 3;
    ctx.lineJoin = 'round';
    const top = headY - headRy;
    if (h === 'tuft' || h === 'messy' || h === 'bun' || h === 'bob' || h === 'long') {
      ctx.beginPath();
      ctx.moveTo(cx - headRx * 0.98, headY - headRy * 0.18);
      ctx.bezierCurveTo(cx - headRx * 1.05, top - 40, cx + headRx * 1.05, top - 40, cx + headRx * 0.98, headY - headRy * 0.18);
      if (h === 'bob' || h === 'long') {
        ctx.lineTo(cx + headRx * 0.72, headY - headRy * 0.42);
        ctx.lineTo(cx - headRx * 0.72, headY - headRy * 0.42);
      } else {
        // jagged fringe back to the left
        const teeth = 7;
        for (let i = 0; i <= teeth; i++) {
          const k = i / teeth;
          const x = cx + headRx * 0.98 - k * headRx * 1.96;
          const y = headY - headRy * (i % 2 === 0 ? 0.5 : 0.3) - Math.sin(k * Math.PI) * 30;
          ctx.lineTo(x, y);
        }
      }
      ctx.closePath();
      ctx.fill();
      ctx.save(); ctx.clip(); hairStrands(col, cx - headRx, cx + headRx, top - 30, headY - headRy * 0.35, 9); ctx.restore();
      ctx.stroke();
      if (h === 'messy') {
        for (const [dx, hgt] of [[-60, 70], [10, 95], [80, 60]]) {
          ctx.beginPath();
          ctx.moveTo(cx + dx - 34, top + 6);
          ctx.quadraticCurveTo(cx + dx - 10, top - hgt, cx + dx + 30, top - hgt * 0.75);
          ctx.quadraticCurveTo(cx + dx + 8, top - hgt * 0.3, cx + dx + 34, top + 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      if (h === 'bun') {
        ctx.beginPath(); ctx.arc(cx + 30, top - 38, 62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.save(); ctx.translate(cx + 30, top - 40); ctx.rotate(-0.6);
        ctx.fillStyle = '#F2C230'; ctx.fillRect(-95, -9, 170, 18); ctx.strokeRect(-95, -9, 170, 18);
        ctx.fillStyle = '#F4A6A0'; ctx.fillRect(75, -9, 22, 18);
        ctx.restore();
      }
    } else if (h === 'ninja_spiky') {
      // Sleek crown + chin-length cheek-framing side locks + sharp bangs (asymmetrical ducktail spikes drawn in drawBackHair)
      const p2 = new Path2D();
      p2.moveTo(cx - headRx * 0.78, headY + headRy * 0.64);
      p2.quadraticCurveTo(cx - headRx * 1.04, headY + headRy * 0.05, cx - headRx * 0.96, headY - headRy * 0.52);
      p2.bezierCurveTo(cx - headRx * 0.90, top - 62, cx + headRx * 0.86, top - 58, cx + headRx * 0.98, headY - headRy * 0.42);
      p2.quadraticCurveTo(cx + headRx * 1.06, headY + headRy * 0.08, cx + headRx * 0.76, headY + headRy * 0.68);
      p2.lineTo(cx + headRx * 0.60, headY + headRy * 0.28);
      p2.lineTo(cx + headRx * 0.64, headY - headRy * 0.48);
      p2.lineTo(cx + headRx * 0.40, headY - headRy * 0.04);
      p2.lineTo(cx + headRx * 0.24, headY - headRy * 0.54);
      p2.lineTo(cx + headRx * 0.08, headY + headRy * 0.02);
      p2.lineTo(cx - headRx * 0.08, headY - headRy * 0.52);
      p2.lineTo(cx - headRx * 0.26, headY - headRy * 0.06);
      p2.lineTo(cx - headRx * 0.44, headY - headRy * 0.52);
      p2.lineTo(cx - headRx * 0.62, headY - headRy * 0.10);
      p2.lineTo(cx - headRx * 0.68, headY + headRy * 0.30);
      p2.closePath();
      ctx.fill(p2);
      ctx.save(); ctx.clip(p2); hairStrands(col, cx - headRx * 0.85, cx + headRx * 0.85, top - 50, headY - headRy * 0.1, 8); ctx.restore();
      ctx.stroke(p2);
    } else if (h === 'spiky') {
      ctx.beginPath();
      ctx.moveTo(cx - headRx * 0.98, headY - headRy * 0.12);
      const spikes = [[-0.95, -1.35], [-0.6, -0.95], [-0.42, -1.6], [-0.1, -1.05], [0.12, -1.7], [0.38, -1.02], [0.62, -1.5], [0.82, -0.9], [1.08, -1.2]];
      for (const [sx, sy] of spikes) ctx.lineTo(cx + sx * headRx, headY + sy * headRy);
      ctx.lineTo(cx + headRx * 0.98, headY - headRy * 0.12);
      for (let i = 0; i <= 6; i++) {
        const k = i / 6;
        ctx.lineTo(cx + headRx * 0.98 - k * headRx * 1.96, headY - headRy * (i % 2 === 0 ? 0.52 : 0.3));
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (h === 'curly') {
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (1.05 + i * 0.112);
        const x = cx + Math.cos(a) * headRx * 0.92;
        const y = headY + Math.sin(a) * headRy * 0.92 - 10;
        ctx.beginPath(); ctx.arc(x, y, 62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawHat() {
    const hat = state.hat;
    if (!hat) return;
    const top = headY - headRy;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = OUT - 3;
    ctx.lineJoin = 'round';
    if (hat === 'cap') {
      const c = state.hatColor || '#2E3F75';
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(cx - headRx * 0.98, headY - headRy * 0.3);
      ctx.bezierCurveTo(cx - headRx, top - 70, cx + headRx, top - 70, cx + headRx * 0.98, headY - headRy * 0.3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = shadeHex(c, -0.08);
      ctx.beginPath(); ctx.ellipse(cx - 40, headY - headRy * 0.3, headRx * 0.92, 34, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = state.accent;
      ctx.beginPath(); ctx.arc(cx + 10, top + 30, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = shadeHex(c, 0.1);
      ctx.beginPath(); ctx.arc(cx + 10, top + 30, 15, 0, Math.PI * 2); ctx.fill();
    } else if (hat === 'police') {
      ctx.fillStyle = '#F4F4F2';
      ctx.beginPath(); ctx.ellipse(cx, top + 8, headRx * 1.08, 82, 0, Math.PI, Math.PI * 2); ctx.lineTo(cx + headRx * 0.9, top + 70); ctx.lineTo(cx - headRx * 0.9, top + 70); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1B1B1E';
      ctx.fillRect(cx - headRx * 0.9, top + 58, headRx * 1.8, 44); ctx.strokeRect(cx - headRx * 0.9, top + 58, headRx * 1.8, 44);
      ctx.beginPath(); ctx.ellipse(cx, top + 108, headRx * 0.82, 26, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = state.accent;
      ctx.beginPath(); ctx.arc(cx, top + 34, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (hat === 'helmet') {
      ctx.fillStyle = state.hatColor || '#F5C518';
      ctx.beginPath(); ctx.ellipse(cx, headY - headRy * 0.3, headRx * 0.98, headRy * 0.95, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, headY - headRy * 0.3, headRx * 1.15, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(cx - 18, top - 4, 36, headRy * 0.6);
    } else if (hat === 'beanie') {
      const c = state.hatColor || shadeHex(state.shirtColor, -0.1);
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(cx, headY - headRy * 0.25, headRx * 1.0, headRy * 0.98, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = shadeHex(c, -0.1);
      roundRectPath(cx - headRx * 1.02, headY - headRy * 0.42, headRx * 2.04, 70, 26); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F5F5F2'; ctx.beginPath(); ctx.arc(cx, top - 70, 40, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (hat === 'chef') {
      ctx.fillStyle = '#FAFAF8';
      for (const [dx, dy, r] of [[-110, -150, 90], [0, -200, 105], [110, -150, 90]]) { ctx.beginPath(); ctx.arc(cx + dx, top + dy + 100, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      roundRectPath(cx - headRx * 0.85, top - 10, headRx * 1.7, 100, 18); ctx.fill(); ctx.stroke();
    } else if (hat === 'headset') {
      ctx.strokeStyle = '#2A2C33'; ctx.lineWidth = 24;
      ctx.beginPath(); ctx.ellipse(cx, headY - 10, headRx * 1.02, headRy * 1.05, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.fillStyle = '#2A2C33'; ctx.strokeStyle = INK; ctx.lineWidth = 8;
      for (const s of [-1, 1]) { roundRectPath(cx + s * headRx - 34, headY - 55, 68, 110, 26); ctx.fill(); ctx.stroke(); }
      ctx.strokeStyle = '#2A2C33'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(cx - headRx + 10, headY + 40); ctx.quadraticCurveTo(cx - headRx + 40, headY + 130, cx - 70, headY + 112); ctx.stroke();
      ctx.fillStyle = '#2A2C33'; ctx.beginPath(); ctx.arc(cx - 66, headY + 112, 16, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function brow(x, y, len, ang, lift = 0) {
    ctx.save();
    ctx.translate(x, y - lift);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(0, -8, len / 2, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawStreak() {             // one bold swoosh across the fringe
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = state.streak; ctx.lineWidth = 34;
    ctx.beginPath(); ctx.moveTo(cx - headRx * 0.55, headY - headRy * 1.02); ctx.quadraticCurveTo(cx - headRx * 0.15, headY - headRy * 0.9, cx + headRx * 0.05, headY - headRy * 0.42); ctx.stroke();
    ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(cx - headRx * 0.3, headY - headRy * 1.1); ctx.quadraticCurveTo(cx + headRx * 0.02, headY - headRy * 0.95, cx + headRx * 0.2, headY - headRy * 0.6); ctx.stroke();
    ctx.restore();
  }
  function drawHeadband() {           // cloth band, tails flying to the side, metal plate with a lightning-bolt mark (our own symbol)
    const hb = state.headband, y = headY - headRy * 0.5;
    ctx.save(); ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.fillStyle = hb.cloth || '#1E2A44';
    ctx.beginPath(); ctx.moveTo(cx - headRx * 0.99, y - 18); ctx.quadraticCurveTo(cx, y - 52, cx + headRx * 0.99, y - 18); ctx.lineTo(cx + headRx * 0.97, y + 30); ctx.quadraticCurveTo(cx, y - 4, cx - headRx * 0.97, y + 30); ctx.closePath(); ctx.fill(); ctx.stroke();
    // tails swept behind the left side alongside the ducktail spikes
    for (const [dy, len] of [[-6, 150], [22, 120]]) { ctx.beginPath(); ctx.moveTo(cx - headRx * 0.95, y + dy); ctx.quadraticCurveTo(cx - headRx * 1.25, y + dy - 26, cx - headRx * 0.95 - len, y + dy + 24); ctx.lineTo(cx - headRx * 0.95 - len + 12, y + dy + 52); ctx.quadraticCurveTo(cx - headRx * 1.2, y + dy + 14, cx - headRx * 0.95, y + dy + 26); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    const pw = 170, ph = 74, px = cx - pw / 2, py = y - 52;
    ctx.fillStyle = hb.plate || '#C9CED6'; ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath();  // lightning bolt
    ctx.moveTo(cx + 8, py + 10); ctx.lineTo(cx - 20, py + 40); ctx.lineTo(cx - 2, py + 40); ctx.lineTo(cx - 12, py + 64); ctx.lineTo(cx + 22, py + 30); ctx.lineTo(cx + 4, py + 30); ctx.closePath(); ctx.fill();
    for (const sx of [px + 16, px + pw - 16]) { ctx.beginPath(); ctx.arc(sx, py + ph / 2, 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  function drawRageEyes() {           // ragebaited: red glowing eyes with a white spark, angry brows
    const eyeY = headY + 6, sep = 72;
    ctx.save();
    for (const s of [-1, 1]) {
      const x = cx + s * sep;
      const g = ctx.createRadialGradient(x, eyeY, 4, x, eyeY, 70); g.addColorStop(0, 'rgba(255,60,40,0.9)'); g.addColorStop(1, 'rgba(255,40,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, eyeY, 70, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#E3141B'; ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x, eyeY, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(x + 4, eyeY - 24); ctx.lineTo(x - 12, eyeY + 2); ctx.lineTo(x - 1, eyeY + 2); ctx.lineTo(x - 6, eyeY + 24); ctx.lineTo(x + 12, eyeY - 4); ctx.lineTo(x + 1, eyeY - 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - s * 48, eyeY - 66); ctx.lineTo(x + s * 30, eyeY - 44); ctx.stroke();
    }
    ctx.restore();
  }
  function drawFace() {
    const ex = state.expr;
    const eyeY = headY + 6;
    const sep = 72;
    const lookX = state.look[0] * 11;
    const lookY = state.look[1] * 9;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;

    // ---- eyes ----
    const openEye = (x, r, pr, px = 0, py = 0) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(x, eyeY, r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(x + px, eyeY + py, pr, 0, Math.PI * 2); ctx.fill();
    };
    const dotEye = (x) => {
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(x + lookX * 0.5, eyeY + lookY * 0.5, 16, 19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(x + lookX * 0.5 - 5, eyeY + lookY * 0.5 - 7, 5, 0, Math.PI * 2); ctx.fill();
    };
    const lid = (x, r, slant) => {          // upper lid covering top half of an open eye
      ctx.fillStyle = state.headColor;
      ctx.beginPath();
      ctx.moveTo(x - r - 6, eyeY - r - 8);
      ctx.lineTo(x + r + 6, eyeY - r - 8);
      ctx.lineTo(x + r + 6, eyeY - 2 + slant);
      ctx.lineTo(x - r - 6, eyeY - 2 - slant);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 9; ctx.strokeStyle = INK;
      ctx.beginPath(); ctx.moveTo(x - r - 4, eyeY - 2 - slant); ctx.lineTo(x + r + 4, eyeY - 2 + slant); ctx.stroke();
    };

    if (state.blink && ex !== 'SLEEPY') {
      ctx.lineWidth = 11;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * sep - 22, eyeY); ctx.lineTo(cx + s * sep + 22, eyeY); ctx.stroke(); }
    } else if (ex === 'SHOCKED') {
      for (const s of [-1, 1]) openEye(cx + s * sep, 38, 9, lookX * 0.6, lookY * 0.6);
    } else if (ex === 'HAPPY') {
      ctx.lineWidth = 12;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * sep, eyeY + 10, 22, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    } else if (ex === 'SLEEPY') {
      ctx.lineWidth = 11;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * sep, eyeY - 6, 20, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
    } else if (ex === 'DEADPAN' || ex === 'SMUG' || ex === 'EYE_ROLL') {
      for (const s of [-1, 1]) {
        const x = cx + s * sep;
        const py = ex === 'EYE_ROLL' ? -14 : 6 + lookY * 0.4;
        openEye(x, 28, 12, (ex === 'EYE_ROLL' ? 4 : 2) + lookX * 0.6, py);
        lid(x, 28, ex === 'SMUG' ? s * -5 : 0);
      }
    } else if (ex === 'NERVOUS' || ex === 'CONFUSED') {
      openEye(cx - sep, ex === 'CONFUSED' ? 24 : 28, 9, lookX * 0.6, lookY * 0.6);
      openEye(cx + sep, ex === 'CONFUSED' ? 32 : 28, 9, lookX * 0.6, lookY * 0.6);
    } else if (ex === 'GRIMACE') {
      ctx.lineWidth = 11;
      for (const s of [-1, 1]) {
        const x = cx + s * sep;
        ctx.beginPath(); ctx.moveTo(x - s * 20, eyeY - 16); ctx.lineTo(x + s * 14, eyeY); ctx.lineTo(x - s * 20, eyeY + 16); ctx.stroke();
      }
    } else {
      for (const s of [-1, 1]) dotEye(cx + s * sep);
    }

    // ---- brows ----
    ctx.strokeStyle = INK;
    ctx.lineWidth = 13;
    const by = eyeY - 56;
    if (ex === 'ANGRY') { brow(cx - sep, by + 6, 62, 0.42); brow(cx + sep, by + 6, 62, -0.42); }
    else if (ex === 'SHOCKED') { brow(cx - sep, by, 58, -0.08, 26); brow(cx + sep, by, 58, 0.08, 26); }
    else if (ex === 'NERVOUS' || ex === 'SAD' || ex === 'GRIMACE') { brow(cx - sep, by, 56, -0.35, 6); brow(cx + sep, by, 56, 0.35, 6); }
    else if (ex === 'SMUG' || ex === 'EYE_ROLL' || ex === 'CONFUSED') { brow(cx - sep, by + 4, 56, 0.1); brow(cx + sep, by, 58, -0.18, 18); }
    else if (ex === 'DEADPAN') { brow(cx - sep, by + 10, 56, 0); brow(cx + sep, by + 10, 56, 0); }
    else if (ex === 'HAPPY' || ex === 'GRIN') { brow(cx - sep, by, 54, -0.12, 10); brow(cx + sep, by, 54, 0.12, 10); }
    else if (ex !== 'SLEEPY') { brow(cx - sep, by, 50, -0.05, 2); brow(cx + sep, by, 50, 0.05, 2); }

    // ---- mouth ----
    const my = headY + 98;
    ctx.lineWidth = 12;
    ctx.strokeStyle = INK;
    const darkMouth = '#3B1014';
    if (state.mouth > 0 || ex === 'TALK') {
      const big = state.mouth === 2 || (ex === 'TALK' && state.mouth === 0);
      const w2 = ex === 'GRIN' || ex === 'HAPPY' ? 58 : 40;
      const h2 = big ? 34 : 18;
      ctx.fillStyle = darkMouth;
      ctx.beginPath(); ctx.ellipse(cx, my, w2, h2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (big) { ctx.fillStyle = '#E26D6D'; ctx.beginPath(); ctx.ellipse(cx, my + h2 * 0.45, w2 * 0.5, h2 * 0.35, 0, 0, Math.PI * 2); ctx.fill(); }
    } else if (ex === 'GRIN') {
      ctx.fillStyle = darkMouth;
      ctx.beginPath(); ctx.moveTo(cx - 72, my - 18); ctx.quadraticCurveTo(cx, my - 26, cx + 72, my - 18); ctx.quadraticCurveTo(cx + 60, my + 58, cx, my + 60); ctx.quadraticCurveTo(cx - 60, my + 58, cx - 72, my - 18); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(cx - 80, my - 30, 160, 32); ctx.fillStyle = '#E26D6D'; ctx.beginPath(); ctx.ellipse(cx, my + 52, 40, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.stroke();
    } else if (ex === 'HAPPY') {
      ctx.beginPath(); ctx.arc(cx, my - 22, 46, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();
    } else if (ex === 'SHOCKED') {
      ctx.fillStyle = darkMouth;
      ctx.beginPath(); ctx.ellipse(cx, my + 6, 24, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (ex === 'SMUG') {
      ctx.beginPath(); ctx.moveTo(cx - 38, my + 4); ctx.quadraticCurveTo(cx + 10, my + 14, cx + 46, my - 12); ctx.stroke();
    } else if (ex === 'ANGRY' || ex === 'GRIMACE') {
      ctx.fillStyle = '#FFFFFF';
      roundRectPath(cx - 52, my - 16, 104, 36, 10); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx - 52, my + 2); ctx.lineTo(cx + 52, my + 2);
      for (const x of [-26, 0, 26]) { ctx.moveTo(cx + x, my - 16); ctx.lineTo(cx + x, my + 20); }
      ctx.stroke();
    } else if (ex === 'NERVOUS') {
      ctx.beginPath(); ctx.moveTo(cx - 46, my + 6);
      for (let i = 1; i <= 4; i++) ctx.lineTo(cx - 46 + i * 23, my + (i % 2 ? -6 : 6));
      ctx.stroke();
    } else if (ex === 'SAD') {
      ctx.beginPath(); ctx.arc(cx, my + 40, 40, 1.2 * Math.PI, 1.8 * Math.PI); ctx.stroke();
    } else if (ex === 'SLEEPY') {
      ctx.fillStyle = darkMouth; ctx.beginPath(); ctx.ellipse(cx, my, 14, 12, 0, 0, Math.PI * 2); ctx.fill();
    } else if (ex === 'CONFUSED') {
      ctx.beginPath(); ctx.moveTo(cx - 36, my + 6); ctx.quadraticCurveTo(cx - 6, my - 10, cx + 10, my + 4); ctx.quadraticCurveTo(cx + 26, my + 14, cx + 40, my - 4); ctx.stroke();
    } else if (ex === 'DEADPAN' || ex === 'EYE_ROLL') {
      ctx.beginPath(); ctx.moveTo(cx - 30, my); ctx.lineTo(cx + 30, my); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(cx - 34, my); ctx.quadraticCurveTo(cx, my + 6, cx + 34, my); ctx.stroke();
    }

    // ---- glasses ----
    if (state.glasses) {
      const sun = state.glasses === 'sun';
      ctx.lineWidth = 9; ctx.strokeStyle = INK;
      ctx.fillStyle = sun ? 'rgba(18,20,28,0.94)' : 'rgba(255,255,255,0.12)';
      for (const s of [-1, 1]) {
        const x = cx + s * sep;
        if (state.glasses === 'round') { ctx.beginPath(); ctx.arc(x, eyeY, 40, 0, Math.PI * 2); }
        else roundRectPath(x - 46, eyeY - 30, 92, 60, 16);
        ctx.fill(); ctx.stroke();
        if (sun) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - 30, eyeY - 18, 20, 8); ctx.fillStyle = 'rgba(18,20,28,0.94)'; }
      }
      ctx.beginPath(); ctx.moveTo(cx - sep + 44, eyeY - 6); ctx.quadraticCurveTo(cx, eyeY - 20, cx + sep - 44, eyeY - 6); ctx.stroke();
    }

    // ---- sweat drop ----
    if (state.sweat || ex === 'NERVOUS') {
      const sx = cx + headRx * 0.66;
      const sy = headY - headRy * 0.55;
      ctx.fillStyle = '#7CC8F2';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 42);
      ctx.quadraticCurveTo(sx + 30, sy + 4, sx, sy + 18);
      ctx.quadraticCurveTo(sx - 30, sy + 4, sx, sy - 42);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.arc(sx - 7, sy - 2, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function draw2D() {
    ctx.clearRect(0, 0, CW, CH);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const show2DArms = !state.hideArms && !state.hasHand3D;
    const show2DLegs = !state.hideLegs && !state.hasFoot3D;
    if (show2DLegs) drawLegs();
    const arms = show2DArms ? armTargets() : [];
    drawTorso();
    for (const a of arms) if (!a.overFace) drawArm(a);
    drawBackHair();
    drawHead();
    drawFace();
    if (state.rage) drawRageEyes();
    drawHair();
    if (state.streak) drawStreak();
    drawHat();
    if (state.headband && !state.hat) drawHeadband();
    for (const a of arms) if (a.overFace) drawArm(a);
    tex.needsUpdate = true;
  }

  function isSpeakingAt(t, voiceSegments, speaker) {
    if (!speaker || !Array.isArray(voiceSegments)) return false;
    const spLow = String(speaker).toLowerCase();
    for (let i = 0; i < voiceSegments.length; i++) {
      const seg = voiceSegments[i];
      if (String(seg.speaker || '').toLowerCase() === spLow && t >= seg.start && t <= seg.end) return true;
    }
    return false;
  }

  const q = (v) => Math.round(v * 50) / 50;   // quantise pose values -> fewer canvas redraws
  function update(pose, t, camera, voiceSegments) {
    pose = pose || {};
    const rawExpr = String(pose.expr || 'NEUTRAL').toUpperCase();
    state.expr = EXPR_ALIASES[rawExpr] || (EXPRESSIONS.includes(rawExpr) ? rawExpr : 'NEUTRAL');
    state.sweat = Boolean(pose.sweat) || rawExpr === 'SWEAT';
    state.rage = Boolean(pose.rage);
    state.look = Array.isArray(pose.look) ? [q(pose.look[0]), q(pose.look[1])] : [0, 0];
    state.hasHand3D = Boolean(pose.handL || pose.handR);
    state.hasFoot3D = Boolean(pose.footL || pose.footR);
    state.hideArms = pose.hideArms !== undefined ? Boolean(pose.hideArms) : Boolean(cfg.hideArms);
    state.hideLegs = pose.hideLegs !== undefined ? Boolean(pose.hideLegs) : Boolean(cfg.hideLegs);
    const speak = pose.speaking !== undefined ? Boolean(pose.speaking) : isSpeakingAt(t, voiceSegments, cfg.speaker);
    state.mouth = speak ? (1 + (Math.floor(t * 11) % 2)) : 0;
    const blinkCycle = (t + (cfg.blinkOffset || 0)) % 3.4;
    state.blink = blinkCycle > 3.26;

    state.lArm = pose.lArm ? [q(pose.lArm[0]), q(pose.lArm[1])] : POSES.idle.lArm;
    state.rArm = pose.rArm ? [q(pose.rArm[0]), q(pose.rArm[1])] : POSES.idle.rArm;
    state.lLeg = pose.lLeg ? [q(pose.lLeg[0]), q(pose.lLeg[1])] : [0, 0];
    state.rLeg = pose.rLeg ? [q(pose.rLeg[0]), q(pose.rLeg[1])] : [0, 0];

    const key = `${state.expr}|${state.rage ? 1 : 0}|${state.sweat ? 1 : 0}|${state.look}|${state.mouth}|${state.blink ? 1 : 0}|${state.hideArms || state.hasHand3D ? 1 : 0}|${state.hideLegs || state.hasFoot3D ? 1 : 0}|${state.lArm}|${state.rArm}|${state.lLeg}|${state.rLeg}`;
    if (key !== state.lastKey) {
      state.lastKey = key;
      draw2D();
    }

    // breathing, lean (z-tilt) and bob (hop) on the card
    const breath = 1.0 + Math.sin(t * 2.4 + (cfg.blinkOffset || 0)) * 0.01;
    bodyMesh.scale.set(1, breath, 1);
    bodyMesh.rotation.z = pose.lean || 0;
    bodyMesh.position.y = pose.bob || 0;

    if (pose.billboard !== false && camera) {
      _camLocal.copy(camera.position);
      if (root.parent) { root.parent.updateWorldMatrix(true, false); root.parent.worldToLocal(_camLocal); }
      root.rotation.y = Math.atan2(_camLocal.x - root.position.x, _camLocal.z - root.position.z);
    }

    // real 3D limbs (anchored at the 2D shoulders/hips)
    const sH = height * (1 - shoulderY / CH);
    const hH = height * (1 - hipY / CH);
    const sX = width * (shoulderDX / CW);
    const hX = width * (hipDX / CW);
    const armLen = height * 0.125;   // a bit longer than the 2D stick so hands reach wheels/desks
    const legLen = height * (LEG_SEG / CH);
    if (pose.handL) placeLimbWorld(limbs3D.L, _orig.set(-sX, sH, 0.01), pose.handL, armLen, armLen, _poleIn.set(-0.7, -0.3, 0.35));
    else limbs3D.L.grp.visible = false;
    if (pose.handR) placeLimbWorld(limbs3D.R, _orig.set(sX, sH, 0.01), pose.handR, armLen, armLen, _poleIn.set(0.7, -0.3, 0.35));
    else limbs3D.R.grp.visible = false;
    if (pose.footL) placeLimbWorld(limbs3D.LL, _orig.set(-hX, hH, 0.01), pose.footL, legLen, legLen, _poleIn.set(-0.2, 0.2, 0.9));
    else limbs3D.LL.grp.visible = false;
    if (pose.footR) placeLimbWorld(limbs3D.RL, _orig.set(hX, hH, 0.01), pose.footR, legLen, legLen, _poleIn.set(0.2, 0.2, 0.9));
    else limbs3D.RL.grp.visible = false;
  }

  draw2D();
  return { root, bodyMesh, update, state };
}

export function buildBeveledBuilding({ w = 4, h = 14, d = 4, wallColor = '#2A9D8F', glassColor = '#7FB6E8', accentColor = '#FACC15', beacon = false,
  style = 'brick', trimColor = '#EDE6D6', seed = 1, shopSign = '', awningColor = '', litRatio = 0.12 } = {}) {
  if (style !== 'glass') return buildFacadeBuilding({ w, h, d, wallColor, trimColor, accentColor, beacon, brick: style === 'brick', seed, shopSign, awningColor, litRatio });
  const grp = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    map: TextureFactory.painterlyWall(wallColor, '#1D6B63'),
    roughness: 0.78,
    metalness: 0.08,
    envMapIntensity: 0.12,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.65,
    metalness: 0.15,
    envMapIntensity: 0.14,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: glassColor,
    roughness: 0.10,
    metalness: 0.45,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.80,
  });

  // Clean BoxGeometry preserves normalized [0..1] UVs so painterly walls never tile into noisy static
  const core = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), baseMat);
  core.position.y = h * 0.5;
  core.castShadow = true;
  core.receiveShadow = true;
  grp.add(core);

  // Clean window bay & mullions
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.80, h * 0.72, d + 0.04), glassMat);
  glass.position.y = h * 0.50;
  grp.add(glass);

  for (let i = -1; i <= 1; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, h * 0.80, d + 0.12), trimMat);
    m.position.set(i * w * 0.26, h * 0.50, 0);
    m.castShadow = true;
    grp.add(m);
  }

  // Rooftop cornice parapet
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.36, d + 0.28), trimMat);
  cap.position.y = h + 0.15;
  cap.castShadow = true;
  grp.add(cap);

  if (beacon) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.0, 8), trimMat);
    pole.position.y = h + 1.25;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 0.35, 0.35) })
    );
    bulb.position.y = h + 2.3;
    grp.add(pole, bulb);
  }
  return grp;
}

// Toy-city building like the references: windowed facade on all sides, cornice, roof clutter, optional shopfront + awning + sign.
function buildFacadeBuilding({ w, h, d, wallColor, trimColor, accentColor, beacon, brick, seed, shopSign, awningColor, litRatio }) {
  const grp = new THREE.Group();
  const rand = hashRand(seed * 31 + 7);
  const mkFacade = (len) => {
    const t = TextureFactory.facade({ wall: wallColor, trim: trimColor, brick, seed, litRatio }).clone();
    t.needsUpdate = true;
    t.repeat.set(Math.max(1, Math.round(len / 4.2)), Math.max(1, Math.round((h - 3.2) / 9)));
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, metalness: 0.02, envMapIntensity: 0.12 });
  };
  const plainMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.85, envMapIntensity: 0.1 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.6, envMapIntensity: 0.15 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#2B2F36', roughness: 0.7, envMapIntensity: 0.1 });
  const upperH = Math.max(1, h - 3.2);
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z
  const fz = mkFacade(w), fx = mkFacade(d);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w, upperH, d), [fx, fx, plainMat, plainMat, fz, fz]);
  upper.position.y = 3.2 + upperH / 2;
  upper.castShadow = true; upper.receiveShadow = true;
  grp.add(upper);
  // ground floor: darker base with big shop windows on the front (+z)
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, 3.2, d), plainMat);
  base.position.y = 1.6; base.castShadow = true; base.receiveShadow = true;
  grp.add(base);
  const shopGlass = new THREE.MeshPhysicalMaterial({ color: '#29425E', roughness: 0.08, metalness: 0.2, clearcoat: 1, envMapIntensity: 0.9 });
  const bays = Math.max(1, Math.floor(w / 2.2));
  for (let i = 0; i < bays; i++) {
    const bx = -w / 2 + (i + 0.5) * (w / bays);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(w / bays - 0.35, 2.2, 0.08), trimMat);
    fr.position.set(bx, 1.45, d / 2 + 0.02);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w / bays - 0.55, 2.0), shopGlass);
    gl.position.set(bx, 1.45, d / 2 + 0.07);
    grp.add(fr, gl);
  }
  // cornices
  for (const y of [3.2, h]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, y === h ? 0.45 : 0.22, d + 0.3), trimMat);
    c.position.y = y + (y === h ? 0.2 : 0);
    c.castShadow = true;
    grp.add(c);
  }
  // awning + shop sign
  if (awningColor || shopSign) {
    const aw = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.08, 1.1), new THREE.MeshStandardMaterial({ map: TextureFactory.awning(awningColor || accentColor || '#C8323A'), roughness: 0.8 }));
    aw.position.set(0, 2.85, d / 2 + 0.55);
    aw.rotation.x = 0.32;
    aw.castShadow = true;
    grp.add(aw);
  }
  if (shopSign) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.8, 0.45 * shopSign.length + 0.8), 0.6),
      new THREE.MeshStandardMaterial({ map: TextureFactory.signTex({ title: shopSign, bg: '#1F2937', fg: '#FDF6E3', accent: '', border: '#E5C07B', w: 512, h: 128 }), roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.15 }));
    sign.position.set(0, 3.55, d / 2 + 0.17);
    grp.add(sign);
  }
  // roof clutter: AC units, water tower or vents
  const n = 1 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const ac = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 0.7), darkMat);
    ac.position.set((rand() - 0.5) * (w - 1.2), h + 0.7, (rand() - 0.5) * (d - 1.2));
    ac.castShadow = true;
    grp.add(ac);
  }
  if (rand() > 0.7 && w > 3.5) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 14), new THREE.MeshStandardMaterial({ color: '#7A5638', roughness: 0.9 }));
    tank.position.set(w * 0.2, h + 2.0, 0);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.5, 14), darkMat);
    cone.position.set(w * 0.2, h + 2.85, 0);
    for (const [lx, lz] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6), darkMat);
      leg.position.set(w * 0.2 + lx, h + 0.9, lz);
      grp.add(leg);
    }
    grp.add(tank, cone);
  }
  if (beacon) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 0.35, 0.35) }));
    bulb.position.y = h + 1.4;
    grp.add(bulb);
  }
  return grp;
}

export function buildPaintedCar({ color = '#DC2626', length = 4.2, width = 1.85, height = 1.35 } = {}) {
  const grp = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.42,
    roughness: 0.22,
    clearcoat: 0.88,
    clearcoatRoughness: 0.12,
    transparent: false,
    envMapIntensity: 0.72,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#172536',
    roughness: 0.10,
    metalness: 0.25,
    clearcoat: 1.0,
    envMapIntensity: 0.88,
  });
  const bumperMat = new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.7, envMapIntensity: 0.15 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.85, envMapIntensity: 0.1 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.28, metalness: 0.78, envMapIntensity: 0.7 });

  // Sleek sloped sedan side silhouette (front = +Z)
  const L = length * 0.5;
  const H0 = height * 0.16;
  const H1 = height * 0.52;
  const H2 = height * 0.96;
  const prof = new THREE.Shape();
  prof.moveTo(-L, H0);
  prof.lineTo(L, H0);
  prof.lineTo(L * 0.96, H1 * 0.92);
  prof.lineTo(L * 0.44, H1);
  prof.lineTo(L * 0.18, H2);
  prof.lineTo(-L * 0.36, H2);
  prof.lineTo(-L * 0.68, H1 * 1.04);
  prof.lineTo(-L * 0.98, H1 * 0.98);
  prof.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(prof, { depth: width, bevelEnabled: true, bevelSize: 0.045, bevelThickness: 0.045, bevelSegments: 2 });
  bodyGeo.translate(0, 0, -width * 0.5);
  bodyGeo.rotateY(-Math.PI * 0.5);
  const hull = new THREE.Mesh(bodyGeo, bodyMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  grp.add(hull);

  // Sloped dark cabin glazing across windshield + side windows (protruding cleanly from bevel skin)
  const winProf = new THREE.Shape();
  winProf.moveTo(L * 0.42, H1 + 0.03);
  winProf.lineTo(L * 0.19, H2 - 0.05);
  winProf.lineTo(-L * 0.35, H2 - 0.05);
  winProf.lineTo(-L * 0.64, H1 + 0.04);
  winProf.closePath();
  const winGeo = new THREE.ExtrudeGeometry(winProf, { depth: width * 1.06, bevelEnabled: false });
  winGeo.translate(0, 0, -width * 0.53);
  winGeo.rotateY(-Math.PI * 0.5);
  const windows = new THREE.Mesh(winGeo, glassMat);
  grp.add(windows);

  // Front windshield glass strip protruding cleanly across the sloped A-pillar face
  const fGlass = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, (H2 - H1) * 0.90, 0.14), glassMat);
  fGlass.position.set(0, (H1 + H2) * 0.52, L * 0.31);
  fGlass.rotation.x = -0.78;
  grp.add(fGlass);

  // Front grille/bumper + tail valance
  const fBump = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 0.18, 0.14), bumperMat);
  fBump.position.set(0, height * 0.22, L * 0.98);
  const rBump = fBump.clone();
  rBump.position.z = -L * 0.98;
  grp.add(fBump, rBump);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 18);
  wheelGeo.rotateZ(Math.PI * 0.5);
  const rimGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.24, 14);
  rimGeo.rotateZ(Math.PI * 0.5);
  const wheels = [];
  for (const [wx, wz] of [[-width * 0.46, length * 0.31], [width * 0.46, length * 0.31], [-width * 0.46, -length * 0.31], [width * 0.46, -length * 0.31]]) {
    const wGrp = new THREE.Group();
    wGrp.position.set(wx, 0.32, wz);
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    wGrp.add(tire, rim);
    grp.add(wGrp);
    wheels.push(wGrp);
  }

  const headMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.65, 1.35) });
  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 0.2, 0.2) });
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.12, 0.07), headMat);
    hl.position.set(sx * width * 0.34, height * 0.39, L * 1.005);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.07), tailMat);
    tl.position.set(sx * width * 0.34, height * 0.43, -L * 1.005);
    grp.add(hl, tl);
  }

  return { group: grp, wheels };
}

export function buildRoomShell({ w = 9, h = 4.2, d = 7, wallColor = '#7BA091', trimColor = '#334155', checkeredFloor = false, floorColor = '#8B5A3C', windowSky = '#8EC5FF', blinds = false } = {}) {
  const grp = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    map: TextureFactory.cleanWall(wallColor),
    roughness: 0.82,
    metalness: 0.05,
    envMapIntensity: 0.10,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.65, envMapIntensity: 0.12 });
  const floorMat = new THREE.MeshStandardMaterial({
    map: checkeredFloor ? TextureFactory.checkeredFloor('#E8ECEF', '#23272E', 10) : TextureFactory.wood(floorColor),
    roughness: checkeredFloor ? 0.32 : 0.72,
    envMapIntensity: 0.14,
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat);
  floor.rotation.x = -Math.PI * 0.5;
  floor.receiveShadow = true;
  grp.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.25), wallMat);
  backWall.position.set(0, h * 0.5, -d * 0.5);
  backWall.receiveShadow = true;
  grp.add(backWall);

  for (const sx of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.25, h, d), wallMat);
    sw.position.set(sx * w * 0.5, h * 0.5, 0);
    sw.receiveShadow = true;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.22, d), trimMat);
    base.position.set(sx * w * 0.5, 0.11, 0);
    grp.add(sw, base);
  }
  const backBase = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, 0.30), trimMat);
  backBase.position.set(0, 0.11, -d * 0.5);
  grp.add(backBase);

  // Framed window looking outside
  const winW = Math.min(3.2, w * 0.42);
  const winH = Math.min(1.85, h * 0.48);
  const winPane = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), new THREE.MeshBasicMaterial({ color: windowSky }));
  winPane.position.set(0, h * 0.56, -d * 0.5 + 0.14);
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.22, winH + 0.22, 0.10), trimMat);
  winFrame.position.set(0, h * 0.56, -d * 0.5 + 0.08);
  grp.add(winFrame, winPane);
  if (blinds) {
    for (let i = 0; i < 8; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(winW - 0.08, 0.04, 0.06), new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.5 }));
      slat.position.set(0, h * 0.56 - winH * 0.42 + i * (winH * 0.11), -d * 0.5 + 0.17);
      grp.add(slat);
    }
  }

  // Hanging ceiling pendant lamp with cord + lit warm bulb
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), trimMat);
  cord.position.set(0, h - 0.45, -0.4);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.28, 16, 1, true), trimMat);
  shade.position.set(0, h - 0.92, -0.4);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.3, 1.0) }));
  bulb.position.set(0, h - 1.02, -0.4);
  grp.add(cord, shade, bulb);
  return grp;
}

export function buildSignBoard({ w = 2.6, h = 1.35, title = 'SIGN', sub = '', bg = '#0F172A', fg = '#F8FAFC', accent = '#22C55E', standHeight = 0 } = {}) {
  const grp = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.5, metalness: 0.35, envMapIntensity: 0.25 });
  const tex = TextureFactory.signTex({ w: 512, h: Math.max(192, Math.round(512 * (h / w))), title, sub, bg, fg, accent });
  const screenMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, envMapIntensity: 0.15 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.10), frameMat);
  frame.castShadow = true;
  frame.receiveShadow = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat);
  face.position.z = 0.055;
  grp.add(frame, face);

  if (standHeight > 0) {
    const legGeo = new THREE.CylinderGeometry(0.04, 0.04, standHeight, 8);
    for (const sx of [-w * 0.34, w * 0.34]) {
      const leg = new THREE.Mesh(legGeo, frameMat);
      leg.position.set(sx, -(h * 0.5 + standHeight * 0.5), 0);
      leg.castShadow = true;
      grp.add(leg);
    }
  }
  return { group: grp, updateText(newOpts) { screenMat.map = TextureFactory.signTex({ w: 512, h: Math.max(192, Math.round(512 * (h / w))), title: newOpts.title ?? title, sub: newOpts.sub ?? sub, bg: newOpts.bg ?? bg, fg: newOpts.fg ?? fg, accent: newOpts.accent ?? accent }); } };
}

// Animated in-world display (wall screen, phone, scoreboard). draw(ctx, cw, ch, t) is called at `fps` steps.
export function buildScreen({ w = 2.4, h = 1.35, draw, fps = 12, glow = 1.0, frame = true, bezel = '#1B1F27', res = 768, lightColor = '', lightIntensity = 0.8 } = {}) {
  const group = new THREE.Group();
  const cw = res;
  const ch = Math.max(64, Math.round(res * h / w));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: texture, color: new THREE.Color(glow, glow, glow) });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  face.position.z = 0.046;
  group.add(face);
  if (frame) {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.08), new THREE.MeshStandardMaterial({ color: bezel, roughness: 0.45, metalness: 0.3, envMapIntensity: 0.3 }));
    fr.castShadow = true;
    group.add(fr);
  }
  let light = null;
  if (lightColor) {
    light = new THREE.PointLight(lightColor, lightIntensity, Math.max(w, h) * 2.5, 2);
    light.position.set(0, 0, Math.max(w, h) * 0.45);
    group.add(light);
  }
  let lastStep = -1;
  function update(t) {
    const step = Math.floor(t * fps);
    if (step === lastStep) return;
    lastStep = step;
    ctx.save();
    ctx.clearRect(0, 0, cw, ch);
    if (draw) draw(ctx, cw, ch, step / fps);
    ctx.restore();
    texture.needsUpdate = true;
  }
  update(0);
  return { group, update, canvas, texture, material: mat, light };
}

// Shot list -> camera. Each shot: { t:[t0,t1], from:{pos,look,fov,roll}, to:{...}, ease, transition, track, set, light, ... }
// onEnter(shot, index) fires whenever the active shot changes (also on random access), so put set visibility + lighting there.
export function createShotDirector({ studio, camera, shots = [], onEnter } = {}) {
  const v3 = (a, fb) => (a ? (a.isVector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2])) : fb.clone());
  const list = shots.map((s) => {
    const from = s.from || {};
    const to = s.to || {};
    const p0 = v3(from.pos, new THREE.Vector3(0, 1.6, 6));
    const l0 = v3(from.look, new THREE.Vector3(0, 1.2, 0));
    return {
      ...s,
      _p0: p0, _p1: v3(to.pos, p0),
      _l0: l0, _l1: v3(to.look, l0),
      _f0: from.fov ?? 42, _f1: to.fov ?? from.fov ?? 42,
      _r0: from.roll ?? 0, _r1: to.roll ?? from.roll ?? 0,
    };
  }).sort((a, b) => a.t[0] - b.t[0]);
  const _look = new THREE.Vector3();
  const _trk = new THREE.Vector3();
  let lastIndex = -1;
  const EASE = {
    linear: (k) => k,
    in: (k) => k * k,
    out: (k) => 1 - (1 - k) * (1 - k),
    inOut: (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2),
    snap: (k) => 1 - Math.pow(1 - k, 4),
  };
  function indexAt(t) {
    let i = 0;
    for (let j = 0; j < list.length; j++) if (list[j].t[0] <= t) i = j;
    return i;
  }
  function update(t) {
    if (!list.length) return { shot: null, index: -1, k: 0, local: 0, entered: false };
    const index = indexAt(t);
    const shot = list[index];
    const [t0, t1] = shot.t;
    const dur = Math.max(0.001, t1 - t0);
    const local = t - t0;
    const raw = Math.max(0, Math.min(1, local / dur));
    const k = (EASE[shot.ease] || EASE.inOut)(raw);
    camera.position.lerpVectors(shot._p0, shot._p1, k);
    _look.lerpVectors(shot._l0, shot._l1, k);
    if (shot.track) { shot.track.getWorldPosition(_trk); _look.add(_trk); }
    const fov = shot._f0 + (shot._f1 - shot._f0) * k;
    if (Math.abs(camera.fov - fov) > 1e-4) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.up.set(0, 1, 0);
    camera.lookAt(_look);
    const roll = shot._r0 + (shot._r1 - shot._r0) * k;
    if (roll) camera.rotateZ(roll);
    // whip pans: swing out at the end of the outgoing shot, swing in at the start of the incoming one
    const next = list[index + 1];
    const WHIP = 0.16;
    if (next && next.transition === 'whip' && t1 - t < WHIP) camera.rotateY(-(1 - (t1 - t) / WHIP) * 0.55);
    if (shot.transition === 'whip' && local < WHIP) camera.rotateY((1 - local / WHIP) * 0.55);
    const entered = index !== lastIndex;
    if (entered) {
      lastIndex = index;
      if (onEnter) onEnter(shot, index);
      const tr = shot.transition;
      if (studio && studio.setTransitionFx) {
        if (tr === 'flash') studio.setTransitionFx('flash', t0, 0.22, t);
        else if (tr === 'dissolve') studio.setTransitionFx('dissolve', t0, shot.transitionDur ?? 0.45, t);
        else if (tr === 'fade') studio.setTransitionFx('fade', t0 - 0.2, 0.4, t);
        else if (tr === 'whip') studio.setTransitionFx('whip', t0, 0.16, t);
        else studio.setTransitionFx('', t0, 0.1, t);
      }
    }
    return { shot, index, k, raw, local, entered };
  }
  return { update, shots: list, indexAt };
}

export function runSceneHarness({ studio, scene, camera, captions = [], voiceSegments = [], totalDuration = 40, onUpdate, thumbSpec = {}, onThumbSetup }) {
  const params = new URLSearchParams(location.search);
  const isRender = params.get('render') === '1';
  const isQA = params.get('qa') === '1';
  const isThumb = params.get('thumb') === '1';
  const port = params.get('port');
  const fps = Number(params.get('fps') || 30);
  const dur = Number(params.get('dur') || totalDuration);
  const baseUrl = port ? location.origin : '';

  document.body.style.margin = '0';
  document.body.style.background = '#09090B';
  document.body.style.overflow = 'hidden';
  document.body.appendChild(studio.compCanvas);

  // Pre-compile WebGL shaders before first capture
  studio.renderer.compile(scene, camera);

  function addHandheldDrift(t) {
    camera.position.x += Math.sin(t * 1.1) * 0.011;
    camera.position.y += Math.cos(t * 0.9) * 0.009;
    camera.rotation.z += Math.sin(t * 0.7) * 0.003;
  }

  function stepAt(t) {
    if (onUpdate) onUpdate(t, dur);
    addHandheldDrift(t);
    studio.renderComposite(t, captions);
  }

  async function postBlob(path, blob) {
    if (!port) return;
    await fetch(`${baseUrl}${path}`, { method: 'POST', body: blob });
  }

  function toJpegBlob(q = 0.90) {
    return new Promise(res => studio.compCanvas.toBlob(res, 'image/jpeg', q));
  }

  if (isThumb) {
    const tHero = thumbSpec.time ?? Math.min(dur * 0.45, Math.max(0.2, dur * 0.18));
    if (onThumbSetup) onThumbSetup(tHero);
    else if (onUpdate) onUpdate(tHero, dur);
    studio.renderComposite(tHero, captions, { thumbSpec });
    (async () => {
      await postBlob('/thumb', await toJpegBlob(0.92));
      await postBlob('/done', 'ok');
    })();
    return;
  }

  if (params.get('sheet') === '1') {
    // QA contact sheets: frames at the given times, tiled cols x rows, each stamped with its second.
    const cols = Math.max(1, Number(params.get('cols') || 3));
    const rows = Math.max(1, Number(params.get('rows') || 3));
    const per = cols * rows;
    const times = (params.get('times') || '0.15').split(',').map(s => Math.max(0, Math.min(dur - 0.02, parseFloat(s) || 0)));
    const src = studio.compCanvas;
    const tw = Math.round(src.width / cols), th = Math.round(src.height / rows);
    const sheet = document.createElement('canvas');
    sheet.width = tw * cols; sheet.height = th * rows;
    const g = sheet.getContext('2d');
    const clear = () => { g.fillStyle = '#111'; g.fillRect(0, 0, sheet.width, sheet.height); };
    (async () => {
      clear();
      let si = 0;
      for (let i = 0; i < times.length; i++) {
        stepAt(times[i]);
        const slot = i % per, x = (slot % cols) * tw, y = Math.floor(slot / cols) * th;
        g.drawImage(src, x, y, tw, th);
        g.strokeStyle = '#000'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, tw - 4, th - 4);
        const label = `${times[i].toFixed(2)}s`;
        g.font = 'bold 30px -apple-system, Helvetica, Arial, sans-serif';
        const lw = g.measureText(label).width + 18;
        g.fillStyle = 'rgba(0,0,0,0.78)'; g.fillRect(x + 8, y + 8, lw, 42);
        g.fillStyle = '#ffe14d'; g.fillText(label, x + 17, y + 40);
        if (slot === per - 1 || i === times.length - 1) {
          const blob = await new Promise(res => sheet.toBlob(res, 'image/jpeg', 0.86));
          await postBlob(`/frame?i=${si}`, blob);
          si++; clear();
        }
      }
      await postBlob('/done', 'ok');
    })();
    return;
  }

  if (isQA) {
    const rawTimes = (params.get('times') || '0.15,5,15,25,35')
      .split(',')
      .map(s => Math.max(0, Math.min(dur - 0.02, parseFloat(s) || 0)));
    (async () => {
      for (let i = 0; i < rawTimes.length; i++) {
        stepAt(rawTimes[i]);
        await postBlob(`/frame?i=${i}`, await toJpegBlob(0.88));
      }
      const tHero = thumbSpec.time ?? Math.min(dur * 0.45, Math.max(0.2, dur * 0.18));
      if (onThumbSetup) onThumbSetup(tHero);
      else if (onUpdate) onUpdate(tHero, dur);
      studio.renderComposite(tHero, captions, { thumbSpec });
      await postBlob('/thumb', await toJpegBlob(0.92));
      await postBlob('/done', 'ok');
    })();
    return;
  }

  if (isRender) {
    const totalFrames = Math.max(1, Math.round(dur * fps));
    (async () => {
      // ?raw=1: send raw RGBA pixels (getImageData is ~10x cheaper than a JPEG encode under software GL)
      const raw = params.get('raw') === '1';
      for (let f = 0; f < totalFrames; f++) {
        const t = Math.min(dur - 0.001, f / fps);
        stepAt(t);
        if (raw) await postBlob(`/frame?i=${f}&raw=1`, studio.ctx2d.getImageData(0, 0, W, H).data);
        else await postBlob(`/frame?i=${f}`, await toJpegBlob(0.90));
      }
      const tHero = thumbSpec.time ?? Math.min(dur * 0.45, Math.max(0.2, dur * 0.18));
      if (onThumbSetup) onThumbSetup(tHero);
      else if (onUpdate) onUpdate(tHero, dur);
      studio.renderComposite(tHero, captions, { thumbSpec });
      await postBlob('/thumb', await toJpegBlob(0.92));
      await postBlob('/done', 'ok');
    })();
    return;
  }

  // Interactive browser player HUD
  let curT = 0;
  let playing = true;
  let lastPerf = performance.now();

  const bar = document.createElement('div');
  Object.assign(bar.style, {
    position: 'fixed', bottom: '14px', left: '50%', transform: 'translateX(-50%)',
    display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 14px',
    background: 'rgba(20,20,24,0.85)', borderRadius: '10px', color: '#fff',
    font: '600 13px system-ui, sans-serif', zIndex: '999', backdropFilter: 'blur(8px)',
  });
  const btn = document.createElement('button');
  btn.textContent = 'Pause';
  Object.assign(btn.style, { padding: '5px 10px', borderRadius: '6px', border: 'none', background: '#2563EB', color: '#fff', cursor: 'pointer', fontWeight: '600' });
  const scrub = document.createElement('input');
  scrub.type = 'range'; scrub.min = '0'; scrub.max = String(dur); scrub.step = '0.02'; scrub.value = '0';
  scrub.style.width = '180px';
  const tc = document.createElement('span');
  tc.textContent = `0.00 / ${dur.toFixed(2)}s`;
  bar.append(btn, scrub, tc);
  document.body.appendChild(bar);

  btn.onclick = () => { playing = !playing; btn.textContent = playing ? 'Pause' : 'Play'; };
  scrub.oninput = () => { curT = parseFloat(scrub.value); playing = false; btn.textContent = 'Play'; };

  function loop(now) {
    const dt = Math.min(0.05, (now - lastPerf) / 1000);
    lastPerf = now;
    if (playing) {
      curT = (curT + dt) % dur;
      scrub.value = String(curT);
    }
    tc.textContent = `${curT.toFixed(2)} / ${dur.toFixed(2)}s`;
    stepAt(curT);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

// Short alias used by the viral-shorts skill
export { createRicksStudio as createStudio };


// ---------------------------------------------------------------------------------------------
// REAL-WORLD LOOK: CC0 asset pack served at /assets/ (see assets/manifest.json for every name).
//   await useHDRI(studio, 'kloofendal_48d_partly_cloudy_puresky')  -> real sky light, reflections and background
//   pbr('brown_mud_02', { repeat: [8, 8] })                        -> photo-scanned material (colour + bumps + shine)
//   await loadModel('metal_jerrycan', { scale: 1 })                 -> detailed 3D prop (real-world metres), shadows on
// Load everything with top-level await BEFORE runSceneHarness, so the first frame is complete.
// ---------------------------------------------------------------------------------------------
const _hdrCache = new Map();
export async function useHDRI(studio, name, { background = true, intensity = 1.0, bgIntensity = 1.0, blur = 0.0, rotation = 0 } = {}) {
  let tex = _hdrCache.get(name);
  if (!tex) {
    tex = await new RGBELoader().loadAsync(`/assets/hdri/${name}.hdr`);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    _hdrCache.set(name, tex);
  }
  const pm = new THREE.PMREMGenerator(studio.renderer);
  const env = pm.fromEquirectangular(tex).texture; pm.dispose();
  const sc = studio.scene;
  sc.userData.hdri = name;
  sc.environment = env;
  sc.environmentIntensity = intensity;
  if (rotation) { sc.environmentRotation.set(0, rotation, 0); sc.backgroundRotation.set(0, rotation, 0); }
  if (background) { sc.background = tex; sc.backgroundIntensity = bgIntensity; sc.backgroundBlurriness = blur; }
  // materials built with a low envMapIntensity (the old fake sky) now get real image-based light
  sc.traverse((o) => { const m = o.material; if (m && m.isMeshStandardMaterial && m.envMapIntensity < 0.6) m.envMapIntensity = 0.8; });
  return env;
}

const _texLoader = new THREE.TextureLoader();
const _pending = [];
/** await assetsReady() once after building the sets: every pbr() texture has finished loading. */
export async function assetsReady() { await Promise.all(_pending); }
const _pbrCache = new Map();
export function pbr(name, { repeat = [1, 1], color = '#FFFFFF', roughness = 1.0, normalScale = 1.0, metalness = 0.0, aniso = 8 } = {}) {
  const key = `${name}|${repeat}|${color}|${roughness}|${normalScale}|${metalness}`;
  if (_pbrCache.has(key)) return _pbrCache.get(key);
  const ld = (f, srgb) => {
    let done; _pending.push(new Promise((r) => { done = r; }));
    const t = _texLoader.load(`/assets/tex/${name}/${f}.jpg`, done, undefined, done);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const m = new THREE.MeshStandardMaterial({ map: ld('diff', true), normalMap: ld('nor'), roughnessMap: ld('rough'),
    color, roughness, metalness, normalScale: new THREE.Vector2(normalScale, normalScale), envMapIntensity: 0.9 });
  _pbrCache.set(key, m);
  return m;
}

const _gltf = new GLTFLoader();
const _modelCache = new Map();
export async function loadModel(name, { scale = 1, cast = true, receive = true, tint = null } = {}) {
  if (!_modelCache.has(name)) _modelCache.set(name, _gltf.loadAsync(`/assets/models/${name}/${name}.gltf`));
  const g = (await _modelCache.get(name)).scene.clone(true);
  g.scale.setScalar(scale);
  g.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = cast; o.receiveShadow = receive;
    if (o.material) { o.material.envMapIntensity = 0.9; if (tint) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(tint)); } }
  });
  // sit the model on y = 0 (some scans have their origin in the middle)
  const box = new THREE.Box3().setFromObject(g);
  if (isFinite(box.min.y)) g.position.y -= box.min.y;
  const wrap = new THREE.Group(); wrap.add(g); wrap.userData.size = box.getSize(new THREE.Vector3());
  return wrap;
}

// Soft contact shadow (fake ambient occlusion) on the ground under a prop or character: contactShadow(group, x, z, width, depth)
let _contactMat = null;
export function contactShadow(parent, x, z, sx, sz = sx, y = 0.012) {
  if (!_contactMat) {
    const t = makeCanvasTex(128, 128, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(20,12,6,0.62)'); g.addColorStop(0.55, 'rgba(20,12,6,0.28)'); g.addColorStop(1, 'rgba(20,12,6,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    _contactMat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false });
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), _contactMat);
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.scale.set(sx, sz, 1); m.renderOrder = 2; parent.add(m);
  return m;
}


// ═════════════════════ Explainer toolkit (the reference-video look) ═════════════════════
// Sentence captions: one caption per voice segment (long ones split into <= maxWords chunks), key words coloured.
// Use: captions: sentenceCaptions(VOICE_SEGMENTS, { highlight: ['1 litre', 'extra 9 km'] })
export function sentenceCaptions(voiceSegments, { highlight = [], maxWords = 8 } = {}) {
  const out = [];
  for (const s of voiceSegments || []) {
    const words = String(s.text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    const dur = (s.end - s.start) / words.length;
    // break at a comma/full stop when the chunk has 3+ words, otherwise at maxWords
    let i0 = 0;
    for (let i = 0; i < words.length; i++) {
      const n = i - i0 + 1, punct = /[,.;:!?]$/.test(words[i]);
      if (i === words.length - 1 || n >= maxWords || (punct && n >= 3 && words.length - i - 1 >= 2)) {
        out.push([s.start + i0 * dur, s.start + (i + 1) * dur + 0.05, words.slice(i0, i + 1).join(' '), { hl: highlight }]);
        i0 = i + 1;
      }
    }
  }
  return out;
}

const _v3 = new THREE.Vector3();
// Screen position (px on the 1080x1920 frame) of a 3D point or object; null if behind the camera.
export function toScreen(target, camera) {
  if (target.isObject3D) target.getWorldPosition(_v3); else _v3.copy(target);
  _v3.project(camera);
  if (_v3.z > 1) return null;
  return { x: (_v3.x * 0.5 + 0.5) * W, y: (-_v3.y * 0.5 + 0.5) * H };
}

const _ease = k => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
const _rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

// Label box with a leader line to a point, like "Battery / never needs a plug". k = 0..1 reveal.
export function drawCallout(ctx, { x, y, title, sub = '', boxX = null, boxY = null, k = 1, accent = '#3FE0B0' }) {
  const a = _ease(k); if (a <= 0) return;
  ctx.globalAlpha = a;
  const bx = boxX ?? Math.min(W - 420, x + 60), by = boxY ?? Math.max(120, y - 200);
  ctx.font = '700 44px "Montserrat", Inter, sans-serif'; const tw = ctx.measureText(title).width;
  ctx.font = '500 28px "Montserrat", Inter, sans-serif'; const sw = sub ? ctx.measureText(sub).width : 0;
  const bw = Math.max(tw, sw) + 44, bh = sub ? 114 : 72;
  ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx + 20, by + bh); ctx.stroke();
  ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(12,16,20,0.82)'; _rr(ctx, bx, by, bw, bh, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF'; ctx.font = '700 44px "Montserrat", Inter, sans-serif'; ctx.fillText(title, bx + 22, by + 14);
  if (sub) { ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = '500 28px "Montserrat", Inter, sans-serif'; ctx.fillText(sub, bx + 22, by + 68); }
  ctx.globalAlpha = 1;
}

// Big counting number with a unit and a small label ("10.8 km / petrol"); counts from `from` to `value` as k goes 0..1.
export function drawStat(ctx, { x, y, value, from = 0, unit = '', label = '', decimals = 1, color = '#FFB23F', size = 92, k = 1 }) {
  const v = from + (value - from) * _ease(k);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 16;
  ctx.font = `900 ${size}px "Montserrat", Inter, sans-serif`;
  const num = v.toFixed(decimals), nw = ctx.measureText(num).width;
  ctx.font = `800 ${size * 0.42}px "Montserrat", Inter, sans-serif`; const uw = unit ? ctx.measureText(unit).width + 8 : 0;
  const x0 = x - (nw + uw) / 2;
  ctx.textAlign = 'left'; ctx.fillStyle = color; ctx.font = `900 ${size}px "Montserrat", Inter, sans-serif`; ctx.fillText(num, x0, y);
  if (unit) { ctx.font = `800 ${size * 0.42}px "Montserrat", Inter, sans-serif`; ctx.fillText(unit, x0 + nw + 8, y); }
  if (label) { ctx.textAlign = 'center'; ctx.fillStyle = '#FFFFFF'; ctx.font = `600 ${size * 0.34}px "Montserrat", Inter, sans-serif`; ctx.fillText(label, x, y + size * 0.42); }
  ctx.shadowColor = 'transparent';
}

// Pill badge ("+9.5 km", "OFF!", "56%") that pops in with k.
export function drawBadge(ctx, { x, y, text, bg = '#3FE0B0', fg = '#07120E', size = 64, k = 1 }) {
  const a = _ease(k); if (a <= 0) return;
  const sc = 0.6 + 0.4 * a + (k < 1 ? Math.sin(k * Math.PI) * 0.12 : 0);
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.globalAlpha = a;
  ctx.font = `900 ${size}px "Montserrat", Inter, sans-serif`; const w = ctx.measureText(text).width + size * 0.9, h = size * 1.35;
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 20; ctx.fillStyle = bg; _rr(ctx, -w / 2, -h / 2, w, h, h * 0.28); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.stroke();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, size * 0.05);
  ctx.restore();
}

// Dial gauge (speed, pressure, wind force): value 0..1, green -> red arc.
export function drawGauge(ctx, { x, y, r = 150, value = 0.5, label = '' }) {
  const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2;
  ctx.fillStyle = 'rgba(245,245,245,0.95)'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 10; ctx.strokeStyle = '#333'; ctx.stroke();
  const segs = [['#22C55E', 0, 0.45], ['#FACC15', 0.45, 0.72], ['#EF4444', 0.72, 1]];
  for (const [c, f0, f1] of segs) { ctx.strokeStyle = c; ctx.lineWidth = r * 0.14; ctx.beginPath(); ctx.arc(x, y, r * 0.8, a0 + (a1 - a0) * f0, a0 + (a1 - a0) * f1); ctx.stroke(); }
  const ang = a0 + (a1 - a0) * Math.max(0, Math.min(1, value));
  ctx.strokeStyle = '#B91C1C'; ctx.lineWidth = r * 0.07; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * r * 0.72, y + Math.sin(ang) * r * 0.72); ctx.stroke();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, y, r * 0.1, 0, Math.PI * 2); ctx.fill();
  if (label) { ctx.fillStyle = '#111'; ctx.font = `800 ${r * 0.2}px "Montserrat", Inter, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(label, x, y + r * 0.55); }
}

// X-ray: make a model see-through (cool glass shell) so the parts inside show. Returns restore().
// Keep the inside parts normal (or give them emissive glow) and call xray() only on the shell.
export function xray(group, { color = '#9FE8FF', opacity = 0.26 } = {}) {
  const saved = [];
  const glass = new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.1, metalness: 0.0, depthWrite: false,
    emissive: new THREE.Color(color), emissiveIntensity: 0.08 });
  const edgeMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9, toneMapped: false });
  const edges = [];
  group.traverse(o => { if (o.isMesh) { saved.push([o, o.material, o.castShadow]); o.material = glass; o.castShadow = false; } });
  for (const [o] of saved) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 25), edgeMat); o.add(e); edges.push([o, e]); }
  return () => { saved.forEach(([o, m, c]) => { o.material = m; o.castShadow = c; }); edges.forEach(([o, e]) => o.remove(e)); };
}

// Glowing path with moving dashes: energy flow (battery -> wheel), a lane drawn on a road, a pipe showing flow.
// points: [[x,y,z],...]. Returns { mesh, update(t, progress=1) } where progress grows the path from its start.
export function glowPath(points, { color = '#3FE0B0', radius = 0.05, speed = 1.5, dashes = 12, intensity = 2.2 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, Math.max(32, points.length * 24), radius, 10, false);
  const uni = { uT: { value: 0 }, uP: { value: 1 }, uC: { value: new THREE.Color(color) }, uI: { value: intensity }, uD: { value: dashes }, uA: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uT, uP, uI, uD, uA; uniform vec3 uC;
      void main(){ if (vUv.x > uP) discard; float d = fract(vUv.x * uD - uT); float dash = smoothstep(0.0, 0.15, d) * (1.0 - smoothstep(0.55, 0.7, d));
      gl_FragColor = vec4(uC * (0.55 + dash * uI), (0.55 + 0.45 * dash) * uA); }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 5;
  return { mesh, update(t, progress = 1) { uni.uT.value = t * speed; uni.uP.value = Math.max(0, Math.min(1, progress)); } };
}

// Wind / air flow lines: white streamlines moving along +x through a box, bending around an obstacle.
// bend(y, z, x) -> [dy, dz] lets lines part around a shape (e.g. a rider). Returns { group, update(t, strength=1) }.
export function flowLines({ count = 18, from = [-3, 0.3, -0.6], to = [3, 2.2, 0.6], color = '#FFFFFF', speed = 1.2, bend = null, opacity = 0.85, radius = 0.012 } = {}) {
  // radius is in the group's own units: when you scale the group up (big tower shots), pass radius ≈ 0.012 / scale so lines stay thin
  const group = new THREE.Group(), lines = []; let seed = 77; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < count; i++) {
    const y = from[1] + (to[1] - from[1]) * rng(), z = from[2] + (to[2] - from[2]) * rng();
    const pts = [];
    for (let j = 0; j <= 40; j++) {
      const x = from[0] + (to[0] - from[0]) * j / 40;
      const [dy, dz] = bend ? bend(y, z, x) : [0, 0];
      pts.push([x, y + dy, z + dz]);
    }
    const gp = glowPath(pts, { color, radius, speed: speed * (0.8 + 0.4 * rng()), dashes: 3, intensity: 1.0 });
    gp.mesh.material.uniforms.uC.value.set(color);
    group.add(gp.mesh); lines.push(gp);
  }
  return { group, update(t, strength = 1) { lines.forEach(l => l.update(t, 1)); group.visible = strength > 0.01; group.children.forEach(m => m.material.uniforms.uA.value = opacity * strength); } };
}


// ── "Sasuke", the channel's ninja mascot (our own stylized design) for the easter-egg cameo in every video ──
// 2D cutout version (for toon scenes; createKuro kept as alias for older runs like runs/pinwheel):
export function createSasuke(opts = {}) {
  return createCharacter3D({
    shirtColor: '#133C6B', keepShirtColor: true, outfit: 'shinobi', hair: 'ninja_spiky', hairColor: '#1A2130',
    headband: { cloth: '#1C3B6E', plate: '#CFD6DE' }, height: 1.7, blinkOffset: 0.5, ...opts,
  });
}
export const createKuro = createSasuke;

// ── "Sasuke 3D": articulated 3D ninja mascot for Zack D Films-style unpredictable slapstick cameos ──
// Faces +Z. Feet rest at y = 0. Call setPose({ ... }) or use createCameo({ type, start, dur, pos, ... }).
function drawSasukeFace(ctx, w, h, expr = 'DEADPAN', { rage = false, blink = false, sweat = false, look = [0, 0] } = {}) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#F3DDD2';
  ctx.fillRect(0, 0, w, h);
  // subtle soft cheek tint
  const cg = ctx.createRadialGradient(w * 0.5, h * 0.58, 12, w * 0.5, h * 0.58, w * 0.42);
  cg.addColorStop(0, 'rgba(255,210,195,0.22)'); cg.addColorStop(1, 'rgba(200,145,130,0.0)');
  ctx.fillStyle = cg; ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5, ey = h * 0.49, sep = 56;
  const lx = (look[0] || 0) * 8, ly = (look[1] || 0) * 6;
  const INK = '#16161B';
  ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  const ex = String(expr || 'DEADPAN').toUpperCase();
  // eyes
  if (rage) {
    for (const s of [-1, 1]) {
      const x = cx + s * sep;
      const g = ctx.createRadialGradient(x, ey, 3, x, ey, 46);
      g.addColorStop(0, 'rgba(255,55,35,0.88)'); g.addColorStop(1, 'rgba(255,40,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, ey, 46, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#E61C24'; ctx.lineWidth = 5; ctx.strokeStyle = INK;
      ctx.beginPath(); ctx.arc(x, ey, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // white lightning spark (our original mark)
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(x + 3, ey - 15); ctx.lineTo(x - 8, ey + 1); ctx.lineTo(x - 1, ey + 1);
      ctx.lineTo(x - 4, ey + 15); ctx.lineTo(x + 8, ey - 3); ctx.lineTo(x + 1, ey - 3);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(x - s * 30, ey - 40); ctx.lineTo(x + s * 22, ey - 24); ctx.stroke();
    }
  } else if (blink) {
    ctx.lineWidth = 9;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(cx + s * sep - 18, ey); ctx.lineTo(cx + s * sep + 18, ey); ctx.stroke();
    }
  } else if (ex === 'SHOCKED') {
    for (const s of [-1, 1]) {
      const x = cx + s * sep;
      ctx.fillStyle = '#FFFFFF'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(x, ey, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(x + lx * 0.5, ey + ly * 0.5, 8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(cx - sep - 20, ey - 44); ctx.lineTo(cx - sep + 20, ey - 48); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + sep - 20, ey - 48); ctx.lineTo(cx + sep + 20, ey - 44); ctx.stroke();
  } else if (ex === 'DIZZY') {
    ctx.lineWidth = 5;
    for (const s of [-1, 1]) {
      const x = cx + s * sep;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4.5; a += 0.25) {
        const rr = 3 + a * 1.45;
        const px = x + Math.cos(a) * rr, py = ey + Math.sin(a) * rr;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (ex === 'GRIMACE') {
    ctx.lineWidth = 9;
    for (const s of [-1, 1]) {
      const x = cx + s * sep;
      ctx.beginPath(); ctx.moveTo(x - s * 16, ey - 12); ctx.lineTo(x + s * 12, ey); ctx.lineTo(x - s * 16, ey + 12); ctx.stroke();
    }
  } else if (ex === 'HAPPY') {
    ctx.lineWidth = 9;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.arc(cx + s * sep, ey + 8, 17, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
  } else {
    // cool deadpan / neutral / smug / angry anime-cartoon eyes
    for (const s of [-1, 1]) {
      const x = cx + s * sep;
      ctx.fillStyle = '#FFFFFF'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(x, ey, 22, ex === 'SMUG' || ex === 'DEADPAN' ? 14 : 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(x + lx * 0.6, ey + 2 + ly * 0.5, 10, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(x - 3 + lx * 0.6, ey - 3 + ly * 0.5, 3.5, 0, Math.PI * 2); ctx.fill();
      // upper eyelid line
      ctx.fillStyle = '#F3DDD2';
      if (ex === 'DEADPAN' || ex === 'SMUG') {
        ctx.fillRect(x - 25, ey - 22, 50, 14);
        ctx.strokeStyle = INK; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(x - 24, ey - 8); ctx.lineTo(x + 24, ey - 8); ctx.stroke();
      }
      ctx.strokeStyle = INK; ctx.lineWidth = 8;
      const tilt = ex === 'ANGRY' ? s * -10 : ex === 'SMUG' ? (s > 0 ? -7 : 2) : ex === 'DEADPAN' ? 0 : s * -3;
      ctx.beginPath(); ctx.moveTo(x - 22, ey - 32 + tilt * 0.5); ctx.lineTo(x + 22, ey - 32 - tilt * 0.5); ctx.stroke();
    }
  }

  // tiny nose hint
  ctx.strokeStyle = 'rgba(130,85,70,0.45)'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(cx, ey + 26); ctx.lineTo(cx - 4, ey + 34); ctx.stroke();

  // mouth
  const my = h * 0.72;
  ctx.strokeStyle = INK; ctx.lineWidth = 7;
  if (ex === 'SHOCKED') {
    ctx.fillStyle = '#4A181E';
    ctx.beginPath(); ctx.ellipse(cx, my + 2, 16, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (ex === 'GRIMACE' || ex === 'ANGRY') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.roundRect(cx - 32, my - 10, 64, 22, 7); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 32, my + 1); ctx.lineTo(cx + 32, my + 1);
    ctx.moveTo(cx - 12, my - 10); ctx.lineTo(cx - 12, my + 12);
    ctx.moveTo(cx + 12, my - 10); ctx.lineTo(cx + 12, my + 12);
    ctx.stroke();
  } else if (ex === 'SMUG') {
    ctx.beginPath(); ctx.moveTo(cx - 22, my + 2); ctx.quadraticCurveTo(cx + 6, my + 6, cx + 26, my - 8); ctx.stroke();
  } else if (ex === 'HAPPY') {
    ctx.beginPath(); ctx.arc(cx, my - 12, 24, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  } else if (ex === 'DIZZY') {
    ctx.beginPath(); ctx.moveTo(cx - 24, my + 2);
    for (let i = 1; i <= 4; i++) ctx.lineTo(cx - 24 + i * 12, my + (i % 2 ? -6 : 6));
    ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(cx - 22, my); ctx.lineTo(cx + 22, my); ctx.stroke();
  }

  // anime sweat drop
  if (sweat || ex === 'SHOCKED') {
    const sx = cx + 100, sy = ey - 32;
    ctx.fillStyle = '#7FD3FF'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 22); ctx.quadraticCurveTo(sx + 16, sy + 4, sx, sy + 12); ctx.quadraticCurveTo(sx - 16, sy + 4, sx, sy - 22);
    ctx.fill(); ctx.stroke();
  }
}

export function createSasuke3D(opts = {}) {
  const scale = opts.scale ?? 1.0;
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const mkMat = (color, rough = 0.65, metal = 0.05) =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, envMapIntensity: 0.75 });
  const blueMat = mkMat('#133C6B', 0.68, 0.06);      // navy shinobi tunic & headband/sandals
  const darkBlueMat = mkMat('#0D2B4F', 0.72, 0.06);  // collar inner / trim
  const bandMat = mkMat('#1C3B6E', 0.62, 0.08);      // headband cloth
  const plateMat = mkMat('#CFD6DE', 0.28, 0.85);     // brushed silver plate
  const hairMat = mkMat('#1A2130', 0.58, 0.08);      // spiky blue-black hair
  const whiteMat = mkMat('#ECEEF2', 0.76, 0.02);     // shorts, arm warmers, shin wraps
  const skinMat = mkMat('#F3DDD2', 0.72, 0.0);
  const darkMat = mkMat('#1B2029', 0.65, 0.1);       // straps, pouch, soles, bolt mark

  const setShadow = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

  // Center-of-mass body pivot at hip height (y = 0.69) so tumbling rotates naturally!
  const body = new THREE.Group();
  body.position.set(0, 0.69, 0);
  root.add(body);

  // Pelvis / white shorts
  const pelvis = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.20, 14), whiteMat));
  pelvis.position.set(0, 0.02, 0);
  pelvis.scale.set(1.06, 1, 0.82);
  body.add(pelvis);

  // Torso group pivots from waist (0, 0.08, 0 relative to body)
  const torso = new THREE.Group();
  torso.position.set(0, 0.08, 0);
  body.add(torso);

  const chest = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.148, 0.39, 14), blueMat));
  chest.position.set(0, 0.20, 0);
  chest.scale.set(1.08, 1, 0.78);
  torso.add(chest);

  // Flared bottom tunic rim
  const hem = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.185, 0.10, 14), blueMat));
  hem.position.set(0, 0.03, 0);
  hem.scale.set(1.08, 1, 0.82);
  torso.add(hem);

  // High popped collar
  const collar = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.130, 0.125, 16, 1, false), darkBlueMat));
  collar.position.set(0, 0.415, 0.004);
  collar.scale.set(1.05, 1, 0.96);
  torso.add(collar);
  const collarRim = setShadow(new THREE.Mesh(new THREE.TorusGeometry(0.140, 0.020, 8, 18), blueMat));
  collarRim.rotation.x = Math.PI / 2;
  collarRim.position.set(0, 0.472, 0.004);
  collarRim.scale.set(1.04, 0.95, 1);
  torso.add(collarRim);

  // Head pivot
  const head = new THREE.Group();
  head.position.set(0, 0.46, 0);
  torso.add(head);

  const neck = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.10, 10), skinMat));
  neck.position.y = 0.04;
  head.add(neck);

  // Dynamic expressive face canvas wrapped on the front (+Z) of the head
  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 320; faceCanvas.height = 240;
  const faceCtx = faceCanvas.getContext('2d');
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.72, metalness: 0.0, envMapIntensity: 0.45 });
  drawSasukeFace(faceCtx, 320, 240, 'DEADPAN');
  faceTex.needsUpdate = true;

  const skull = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.175, 22, 18), skinMat));
  skull.position.set(0, 0.21, 0);
  skull.scale.set(1.02, 1.0, 0.95);
  head.add(skull);

  // Curved front face patch so expressions never distort or clip
  const faceGeo = new THREE.SphereGeometry(0.178, 22, 16, Math.PI * 0.5 - 0.85, 1.70, Math.PI * 0.5 - 0.62, 1.24);
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.set(0, 0.21, 0);
  faceMesh.scale.set(1.02, 1.0, 0.955);
  head.add(faceMesh);

  // Cute ears
  for (const s of [-1, 1]) {
    const ear = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skinMat));
    ear.position.set(s * 0.172, 0.20, -0.01);
    ear.scale.set(0.55, 1.0, 0.8);
    head.add(ear);
  }

  // Headband (navy cloth + silver metal plate + our custom lightning bolt mark)
  const hb = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.181, 0.068, 22), bandMat));
  hb.position.set(0, 0.295, 0);
  hb.scale.set(1.02, 1, 0.97);
  head.add(hb);

  const plate = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.062, 0.022), plateMat));
  plate.position.set(0, 0.295, 0.175);
  head.add(plate);
  // custom lightning bolt canvas emblem on the plate (never a franchise leaf symbol)
  const boltTex = makeCanvasTex(128, 64, (c, bw, bh) => {
    c.fillStyle = '#CFD6DE'; c.fillRect(0, 0, bw, bh);
    c.fillStyle = '#18202B';
    c.beginPath(); c.arc(16, bh / 2, 4.5, 0, 7); c.arc(bw - 16, bh / 2, 4.5, 0, 7); c.fill();
    c.beginPath();
    c.moveTo(bw * 0.54, 10); c.lineTo(bw * 0.38, 34); c.lineTo(bw * 0.49, 34);
    c.lineTo(bw * 0.43, 54); c.lineTo(bw * 0.62, 28); c.lineTo(bw * 0.51, 28);
    c.closePath(); c.fill();
  });
  const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(0.148, 0.056), new THREE.MeshStandardMaterial({ map: boltTex, roughness: 0.35, metalness: 0.7 }));
  plateFace.position.set(0, 0.295, 0.187);
  head.add(plateFace);

  // Flowing headband cloth tails behind the head
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.295, -0.195);
  head.add(tailGroup);
  for (const [ox, rz, rx, len] of [[-0.028, 0.22, 0.35, 0.22], [0.028, -0.16, 0.52, 0.17]]) {
    const tail = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, len), bandMat));
    tail.position.set(ox, -0.02, -len * 0.48);
    tail.rotation.set(rx, 0, rz);
    tailGroup.add(tail);
  }

  // Accurate Part-1-inspired hair silhouette:
  // sleek rounded crown + chin-length cheek locks + sharp bangs + bold asymmetrical ducktail spikes off back-left!
  const hairCap = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.188, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat));
  hairCap.position.set(0, 0.228, -0.015);
  hairCap.scale.set(1.03, 1.01, 1.02);
  head.add(hairCap);
  const hairBack = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.184, 18, 14), hairMat));
  hairBack.position.set(0, 0.215, -0.055);
  hairBack.scale.set(1.0, 0.96, 0.94);
  head.add(hairBack);

  // Tapered curved hair spike blade (flattened slightly like real anime strands, not fat round cones)
  const addBlade = (r, len, sx, sz, px, py, pz, rx, ry, rz) => {
    const geo = new THREE.ConeGeometry(r, len, 6);
    geo.scale(sx, 1, sz);
    const sp = setShadow(new THREE.Mesh(geo, hairMat));
    sp.position.set(px, py, pz);
    sp.rotation.set(rx, ry, rz);
    head.add(sp);
  };

  // Dramatic iconic asymmetrical ducktail spikes fanning sharply off the upper back-left (-X / +Y / -Z)
  addBlade(0.068, 0.30, 1.0, 0.48, -0.145, 0.405, -0.12, -0.45, 0.22, 0.62);   // top-most tall spike
  addBlade(0.072, 0.34, 1.0, 0.46, -0.215, 0.335, -0.14, -0.52, 0.28, 1.08);   // main big flaring middle spike
  addBlade(0.064, 0.29, 1.0, 0.44, -0.230, 0.235, -0.14, -0.55, 0.25, 1.48);   // lower side-back spike
  addBlade(0.056, 0.24, 1.0, 0.44, -0.180, 0.145, -0.13, -0.68, 0.20, 1.78);   // lowest swept nape spike
  // Swept-back central ducktail volume (flares straight back slightly off the nape, never sticking out right side!)
  addBlade(0.070, 0.26, 1.05, 0.48, -0.05, 0.33, -0.22, -1.12, 0.10, 0.20);
  addBlade(0.062, 0.22, 1.0, 0.46, -0.06, 0.21, -0.24, -1.48, 0.08, 0.16);
  // Subtle sleek nape tips on back-right hugging closely (no wild hedgehog spikes on right side)
  addBlade(0.050, 0.16, 0.9, 0.45, 0.07, 0.22, -0.21, -1.48, -0.18, -0.15);
  addBlade(0.044, 0.14, 0.9, 0.42, 0.145, 0.16, -0.14, -1.35, -0.25, -0.65);

  // Sleek long cheek-framing side locks hugging both sides of the face down to jawline
  addBlade(0.046, 0.27, 0.58, 1.05, -0.164, 0.125, 0.055, 3.04, 0.15, -0.12);
  addBlade(0.046, 0.27, 0.58, 1.05,  0.164, 0.125, 0.055, 3.04, -0.15, 0.12);
  // Thin slightly angled cheek wisps
  addBlade(0.028, 0.21, 0.52, 0.95, -0.132, 0.145, 0.125, 2.98, 0.18, -0.24);
  addBlade(0.028, 0.21, 0.52, 0.95,  0.132, 0.145, 0.125, 2.98, -0.18, 0.24);
  // Sharp choppy bangs slicing over the forehead & headband plate
  addBlade(0.028, 0.15, 0.92, 0.42, -0.072, 0.285, 0.172, 2.92, 0.08, -0.16);
  addBlade(0.026, 0.14, 0.90, 0.40,  0.002, 0.292, 0.182, 2.98, 0, 0.05);
  addBlade(0.028, 0.15, 0.92, 0.42,  0.075, 0.282, 0.172, 2.92, -0.08, 0.18);

  // Arms (navy short sleeve + white arm warmer + wrist strap + hand)
  function makeArm(side) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.195, 0.36, 0);
    torso.add(sh);
    const sleeve = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.18, 10), blueMat));
    sleeve.position.y = -0.07;
    sh.add(sleeve);
    const shoulderCap = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), blueMat));
    sh.add(shoulderCap);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.17, 0);
    sh.add(elbow);
    const warmer = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.21, 10), whiteMat));
    warmer.position.y = -0.105;
    elbow.add(warmer);
    const cuff = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.036, 10), darkMat));
    cuff.position.y = -0.195;
    elbow.add(cuff);
    const hand = setShadow(new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), skinMat));
    hand.position.y = -0.235;
    elbow.add(hand);
    return { sh, elbow, hand };
  }
  const armL = makeArm(-1), armR = makeArm(1);

  // Legs (white shorts + thigh pouch on right + knee + white shin wraps + navy sandals)
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.04, 0);
    body.add(hip);
    const shortLeg = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.074, 0.26, 12), whiteMat));
    shortLeg.position.y = -0.11;
    hip.add(shortLeg);
    // right-thigh strap & kunai pouch (classic ninja pocket silhouette)
    if (side > 0) {
      const strap = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.080, 0.080, 0.034, 12), darkMat));
      strap.position.y = -0.14;
      hip.add(strap);
      const pouch = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.13, 0.072), darkMat));
      pouch.position.set(0.086, -0.13, 0);
      hip.add(pouch);
    }
    const bareKnee = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.11, 10), skinMat));
    bareKnee.position.y = -0.26;
    hip.add(bareKnee);

    const knee = new THREE.Group();
    knee.position.set(0, -0.30, 0);
    hip.add(knee);
    // navy top rim of shin wrap
    const wrapTop = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.054, 0.038, 10), blueMat));
    wrapTop.position.y = -0.05;
    knee.add(wrapTop);
    const wrap = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.18, 10), whiteMat));
    wrap.position.y = -0.15;
    knee.add(wrap);
    // subtle wrap line grooves
    for (const yy of [-0.11, -0.155, -0.20]) {
      const groove = new THREE.Mesh(new THREE.TorusGeometry(0.049, 0.004, 6, 12), darkMat);
      groove.rotation.x = Math.PI / 2 + 0.08;
      groove.position.y = yy;
      knee.add(groove);
    }
    const ankle = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 10), blueMat));
    ankle.position.y = -0.255;
    knee.add(ankle);
    // shinobi sandal (sole + blue upper + exposed toes)
    const sole = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.034, 0.21), darkMat));
    sole.position.set(0, -0.333, 0.045);
    knee.add(sole);
    const upper = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.058, 0.12), blueMat));
    upper.position.set(0, -0.295, 0.035);
    knee.add(upper);
    const toes = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.036, 0.055), skinMat));
    toes.position.set(0, -0.304, 0.118);
    knee.add(toes);
    return { hip, knee };
  }
  const legL = makeLeg(-1), legR = makeLeg(1);

  let lastFaceKey = 'DEADPAN|0|0|0|0,0';
  function setFace(expr = 'DEADPAN', fopts = {}) {
    const rage = fopts.rage ? 1 : 0;
    const blink = fopts.blink ? 1 : 0;
    const sweat = fopts.sweat ? 1 : 0;
    const lx = Math.round((fopts.look?.[0] || 0) * 4) / 4;
    const ly = Math.round((fopts.look?.[1] || 0) * 4) / 4;
    const key = `${expr}|${rage}|${blink}|${sweat}|${lx},${ly}`;
    if (key === lastFaceKey) return;
    lastFaceKey = key;
    drawSasukeFace(faceCtx, 320, 240, expr, { rage: !!rage, blink: !!blink, sweat: !!sweat, look: [lx, ly] });
    faceTex.needsUpdate = true;
  }

  function setV3(v, arr, fb = [0, 0, 0]) {
    const a = arr || fb;
    v.set(a[0] || 0, a[1] || 0, a[2] || 0);
  }

  function setPose(p = {}) {
    if (p.bodyPos) body.position.set(p.bodyPos[0], p.bodyPos[1], p.bodyPos[2]);
    else body.position.set(0, 0.69, 0);
    setV3(body.rotation, p.bodyRot);
    setV3(torso.rotation, p.torsoRot);
    setV3(head.rotation, p.headRot);
    setV3(armL.sh.rotation, p.lArm, [0, 0, -0.14]);
    setV3(armL.elbow.rotation, p.lElbow, [-0.15, 0, 0]);
    setV3(armR.sh.rotation, p.rArm, [0, 0, 0.14]);
    setV3(armR.elbow.rotation, p.rElbow, [-0.15, 0, 0]);
    setV3(legL.hip.rotation, p.lLeg);
    setV3(legL.knee.rotation, p.lKnee);
    setV3(legR.hip.rotation, p.rLeg);
    setV3(legR.knee.rotation, p.rKnee);
    // slight lively tail flutter
    const w = p.tailWave ?? 0;
    tailGroup.rotation.x = 0.08 + Math.sin(w) * 0.14;
    tailGroup.rotation.y = Math.cos(w * 0.7) * 0.12;
    setFace(p.expr || 'DEADPAN', { rage: p.rage, blink: p.blink, sweat: p.sweat, look: p.look });
  }

  setPose();
  return { root, body, torso, head, armL, armR, legL, legR, setPose, setFace, tailGroup };
}
export const createKuro3D = createSasuke3D;

// ── Reusable Zack D Films-style unpredictable 2-3s slapstick cameo system ──
export const CAMEO_GAGS = [
  { id: 'bike_wipeout',     defaultDur: 2.7, desc: 'rides a red mini bike calmly, hits nothing, flips into a starfish flop' },
  { id: 'invisible_trip',   defaultDur: 2.5, desc: 'brooding cool walk, trips over literally nothing, pops up with rage eyes' },
  { id: 'tomato_chase',     defaultDur: 2.6, desc: 'sprints after a giant rolling tomato, dives, misses and chin-slides' },
  { id: 'banana_slip',      defaultDur: 2.5, desc: 'steps on a yellow banana peel, legs fly horizontal, lands seated dizzy' },
  { id: 'box_stack',        defaultDur: 2.7, desc: 'carries a wobbly tower of boxes, top box covers his eyes, walks into a flop' },
  { id: 'wind_umbrella',    defaultDur: 2.7, desc: 'umbrella flips inside-out, lifts him briefly, spins and plops him down' },
  { id: 'scooter_wobble',   defaultDur: 2.6, desc: 'cruises on a push scooter, wheel wobbles wildly, scooter escapes without him' },
  { id: 'parkour_fail',     defaultDur: 2.5, desc: 'heroic ninja flip, under-rotates, bounces softly once and glares' },
  { id: 'crow_snack_heist', defaultDur: 2.7, desc: 'cheeky crow snatches his snack mid-bite, rage eyes flash as he chases it' },
  { id: 'skateboard_split', defaultDur: 2.6, desc: 'cool skateboard cruise stops on a pebble, board flies out, awkward split flop' },
  { id: 'parachute_drop',   defaultDur: 2.6, desc: 'drifts down from the sky on a tiny umbrella, misses softly, acts cool' },
  { id: 'moonwalk_bonk',    defaultDur: 2.6, desc: 'moonwalks backwards coolly, gently taps air, tips over stiff as a plank' },
];

export function randomCameoGag(seed = 1, excludeIds = []) {
  const blocked = new Set((excludeIds || []).map(x => String(x).toLowerCase()));
  const pool = CAMEO_GAGS.filter(g => !blocked.has(g.id));
  const list = pool.length ? pool : CAMEO_GAGS;
  const h = Math.abs(Math.imul(Math.floor(seed) + 17, 1664525) + 1013904223) >>> 0;
  return list[h % list.length];
}

function _mkPuffPool() {
  const grp = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.88, depthWrite: false });
  const puffs = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mat.clone());
    m.userData = { dx: Math.cos(a) * 0.45, dz: Math.sin(a) * 0.35, dy: 0.22 + (i % 2) * 0.14 };
    grp.add(m); puffs.push(m);
  }
  grp.visible = false;
  return {
    grp,
    update(k, x, y, z) {
      if (k <= 0 || k >= 1) { grp.visible = false; return; }
      grp.visible = true;
      grp.position.set(x, y, z);
      const e = 1 - (1 - k) * (1 - k);
      for (const m of puffs) {
        const u = m.userData;
        m.position.set(u.dx * e, 0.08 + u.dy * e, u.dz * e);
        m.scale.setScalar(0.45 + e * 1.15);
        m.material.opacity = (1 - k) * 0.85;
      }
    },
  };
}

function _buildMiniBike() {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: '#E03131', roughness: 0.35, metalness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: '#22262E', roughness: 0.72, metalness: 0.15 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.25, metalness: 0.85 });
  const wGeo = new THREE.TorusGeometry(0.28, 0.042, 8, 18);
  const wRear = new THREE.Group(), wFront = new THREE.Group();
  for (const [wg, z] of [[wRear, -0.44], [wFront, 0.46]]) {
    wg.position.set(0, 0.30, z);
    const tire = new THREE.Mesh(wGeo, dark); tire.rotation.y = Math.PI / 2; tire.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 8), chrome); hub.rotation.z = Math.PI / 2;
    wg.add(tire, hub);
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.54, 0.015), chrome);
      sp.rotation.x = i * Math.PI / 4; wg.add(sp);
    }
    g.add(wg);
  }
  const bar = (a, b, r, mat) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const d = vb.clone().sub(va);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), mat);
    m.position.copy(va).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    m.castShadow = true; g.add(m);
  };
  bar([0, 0.30, -0.44], [0, 0.68, -0.14], 0.028, red);
  bar([0, 0.68, -0.14], [0, 0.68, 0.32], 0.028, red);
  bar([0, 0.30, -0.44], [0, 0.34, 0.0], 0.025, red);
  bar([0, 0.34, 0.0], [0, 0.68, 0.32], 0.028, red);
  bar([0, 0.30, 0.46], [0, 0.86, 0.28], 0.026, chrome);
  bar([-0.24, 0.86, 0.28], [0.24, 0.86, 0.28], 0.024, dark);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.24), dark);
  seat.position.set(0, 0.72, -0.14); seat.castShadow = true; g.add(seat);
  return { g, wRear, wFront };
}

function _buildMiniScooter() {
  const g = new THREE.Group();
  const teal = new THREE.MeshStandardMaterial({ color: '#14B8A6', roughness: 0.35, metalness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1E242C', roughness: 0.68 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.68), teal);
  deck.position.set(0, 0.11, 0); deck.castShadow = true; g.add(deck);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.82, 8), dark);
  stem.position.set(0, 0.50, 0.28); stem.rotation.x = -0.1; g.add(stem);
  const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8), dark);
  hbar.rotation.z = Math.PI / 2; hbar.position.set(0, 0.90, 0.24); g.add(hbar);
  const wGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.05, 12); wGeo.rotateZ(Math.PI / 2);
  const wf = new THREE.Mesh(wGeo, dark); wf.position.set(0, 0.085, 0.28);
  const wr = new THREE.Mesh(wGeo, dark); wr.position.set(0, 0.085, -0.28);
  g.add(wf, wr);
  return { g, wf, wr };
}

function _buildSkateboard() {
  const g = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.028, 0.72), new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.5 }));
  deck.position.set(0, 0.08, 0); deck.castShadow = true; g.add(deck);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.242, 0.032, 0.18), new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.5 }));
  stripe.position.set(0, 0.08, 0); g.add(stripe);
  const wMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.45 });
  const wGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.03, 10); wGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  for (const [x, z] of [[-0.10, 0.24], [0.10, 0.24], [-0.10, -0.24], [0.10, -0.24]]) {
    const w = new THREE.Mesh(wGeo, wMat); w.position.set(x, 0.038, z); g.add(w); wheels.push(w);
  }
  return { g, wheels };
}

function _buildTomato(r = 0.19) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshStandardMaterial({ color: '#E03131', roughness: 0.28, metalness: 0.05 }));
  body.scale.set(1.06, 0.86, 1.06); body.castShadow = true; g.add(body);
  const stem = new THREE.Mesh(new THREE.ConeGeometry(r * 0.28, r * 0.35, 6), new THREE.MeshStandardMaterial({ color: '#2B8A3E', roughness: 0.7 }));
  stem.position.y = r * 0.86; stem.rotation.z = Math.PI; g.add(stem);
  return g;
}

function _buildBananaPeel() {
  const g = new THREE.Group();
  const yel = new THREE.MeshStandardMaterial({ color: '#FFD43B', roughness: 0.45 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.28), yel);
    flap.position.set(Math.sin(a) * 0.13, 0.03, Math.cos(a) * 0.13);
    flap.rotation.y = a; flap.rotation.x = 0.22; flap.castShadow = true;
    g.add(flap);
  }
  const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.07, 8), new THREE.MeshStandardMaterial({ color: '#7A5901', roughness: 0.8 }));
  nub.position.y = 0.06; g.add(nub);
  return g;
}

function _buildUmbrella(color = '#7C3AED') {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.95, 8), new THREE.MeshStandardMaterial({ color: '#333', roughness: 0.5 }));
  stick.position.y = 0.48; g.add(stick);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
    new THREE.MeshStandardMaterial({ color, roughness: 0.55, side: THREE.DoubleSide }));
  dome.position.y = 0.78; dome.castShadow = true; g.add(dome);
  return { g, dome };
}

function _buildBoxStack() {
  const g = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: '#C6925C', roughness: 0.82 });
  const tapeMat = new THREE.MeshStandardMaterial({ color: '#E5CFAF', roughness: 0.5 });
  const boxes = [];
  for (let i = 0; i < 4; i++) {
    const s = 0.34 - i * 0.018;
    const b = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.78, s), boxMat); m.castShadow = true; b.add(m);
    const tp = new THREE.Mesh(new THREE.BoxGeometry(s * 0.25, s * 0.79, s + 0.008), tapeMat); b.add(tp);
    b.position.y = i * (s * 0.78);
    g.add(b); boxes.push(b);
  }
  return { g, boxes };
}

function _buildCrow() {
  const g = new THREE.Group();
  const blk = new THREE.MeshStandardMaterial({ color: '#181A22', roughness: 0.55 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), blk);
  body.scale.set(0.85, 0.82, 1.35); body.castShadow = true; g.add(body);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 6), new THREE.MeshStandardMaterial({ color: '#F59F00', roughness: 0.5 }));
  beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.02, 0.22); g.add(beak);
  const eyeW = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const eyeP = new THREE.MeshBasicMaterial({ color: '#000000' });
  for (const s of [-1, 1]) {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), eyeW); ew.position.set(s * 0.075, 0.055, 0.12);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), eyeP); ep.position.set(s * 0.078, 0.055, 0.148);
    g.add(ew, ep);
  }
  const wGeo = new THREE.BoxGeometry(0.32, 0.024, 0.18);
  const wL = new THREE.Group(); wL.position.set(-0.08, 0.04, 0);
  const wLm = new THREE.Mesh(wGeo, blk); wLm.position.x = -0.16; wL.add(wLm);
  const wR = new THREE.Group(); wR.position.set(0.08, 0.04, 0);
  const wRm = new THREE.Mesh(wGeo, blk); wRm.position.x = 0.16; wR.add(wRm);
  g.add(wL, wR);
  return { g, wL, wR };
}

export function createCameo(opts = {}) {
  const type = opts.type || randomCameoGag(opts.seed ?? 1, opts.excludeIds).id;
  const spec = CAMEO_GAGS.find(g => g.id === type) || CAMEO_GAGS[0];
  const style = (opts.style || '2d').toLowerCase(); // 2D Sasuke is default (fast render, crisp channel look); pass style:'3d' for 3D
  const start = opts.start ?? 12;
  const dur = Math.max(2.0, Math.min(3.5, opts.dur ?? spec.defaultDur));
  const end = start + dur;
  const pos = opts.pos ?? [0, 0, 0];
  const rotY = opts.rotY ?? 0;
  const scale = opts.scale ?? 1.0;

  const group = new THREE.Group();
  group.position.set(pos[0], pos[1], pos[2]);
  group.rotation.y = rotY;
  group.scale.setScalar(scale);
  group.visible = false;

  const is2D = style !== '3d';
  const sasuke = is2D ? createSasuke(opts.sasukeOpts || opts.kuroOpts || {}) : createSasuke3D(opts.sasukeOpts || opts.kuroOpts || {});
  group.add(sasuke.root);
  const shadow = contactShadow(group, 0, 0, 0.9, 0.6, 0.015);
  const puffs = _mkPuffPool();
  group.add(puffs.grp);

  const props = {};
  if (type === 'bike_wipeout') { props.bike = _buildMiniBike(); group.add(props.bike.g); }
  else if (type === 'tomato_chase') { props.tomato = _buildTomato(0.19); group.add(props.tomato); }
  else if (type === 'banana_slip') { props.peel = _buildBananaPeel(); props.peel.scale.setScalar(1.38); props.peel.position.set(0, 0, 0); group.add(props.peel); }
  else if (type === 'box_stack') { props.stack = _buildBoxStack(); group.add(props.stack.g); }
  else if (type === 'wind_umbrella' || type === 'parachute_drop') { props.umb = _buildUmbrella(type === 'parachute_drop' ? '#EC4899' : '#7C3AED'); group.add(props.umb.g); }
  else if (type === 'scooter_wobble') { props.scooter = _buildMiniScooter(); group.add(props.scooter.g); }
  else if (type === 'crow_snack_heist') { props.crow = _buildCrow(); props.snack = _buildTomato(0.10); group.add(props.crow.g, props.snack); }
  else if (type === 'skateboard_split') { props.board = _buildSkateboard(); group.add(props.board.g); }

  // local alias for internal gag choreography
  const kuro = sasuke;
  const cl = (v) => Math.max(0, Math.min(1, v));
  const es = (v) => v * v * (3 - 2 * v);
  const ph = (k, a, b) => cl((k - a) / (b - a));

  function update2D(t) {
    if (t < start || t > end) { group.visible = false; return false; }
    group.visible = true;
    const k = cl((t - start) / dur);
    const localT = t - start;
    const zFront = 0.14;
    let sx = 0, sz = 0, puffK = 0, px = 0, py = 0, pz = 0;

    sasuke.root.rotation.set(0, 0, 0);
    sasuke.root.position.set(0, 0, zFront);
    const pose = (p, tilt = 0, cam = null) => {
      sasuke.update({ ...p, billboard: false }, t, cam, []);
      sasuke.bodyMesh.rotation.z = tilt;
    };

    if (type === 'bike_wipeout') {
      const bike = props.bike; bike.g.rotation.set(0, Math.PI / 2, 0);
      if (k < 0.48) {
        const x = -2.2 + (k / 0.48) * 1.9;
        bike.g.position.set(x, 0, 0); bike.wRear.rotation.x = bike.wFront.rotation.x = localT * 14;
        sasuke.root.position.set(x - 0.08, 0.28, zFront);
        pose({ ...walkPose(t, 1.5), lArm: [0.5, 0.35], rArm: [0.72, 0.35], expr: 'DEADPAN' }, -0.06);
        sx = x;
      } else if (k < 0.78) {
        const fk = ph(k, 0.48, 0.78);
        bike.g.position.set(-0.3 + fk * 0.15, Math.sin(fk * Math.PI) * 0.65, 0);
        bike.g.rotation.set(0, Math.PI / 2, -fk * 1.65);
        const kx = -0.3 + fk * 0.20;
        sasuke.root.position.set(kx, Math.sin(fk * Math.PI) * 1.35, zFront);
        pose({ ...POSES.armsUp, expr: 'SHOCKED', sweat: true }, -fk * 1.7);
        sx = kx;
      } else {
        const lk = ph(k, 0.78, 1.0);
        bike.g.position.set(-0.15, 0.14, 0); bike.g.rotation.set(0, Math.PI / 2, -1.65);
        sasuke.root.position.set(-0.10, 0.12, zFront);
        pose({ ...POSES.panic(t), expr: lk > 0.45 ? 'ANGRY' : 'GRIMACE', rage: lk > 0.45 }, -Math.PI * 0.48 + (lk > 0.4 ? Math.sin(t * 24) * 0.04 : 0));
        sx = -0.10; puffK = ph(k, 0.78, 0.96); px = 0.25; py = 0.02;
      }
    } else if (type === 'invisible_trip') {
      if (k < 0.46) {
        const x = -1.9 + (k / 0.46) * 1.8;
        sasuke.root.position.set(x, 0, zFront);
        pose({ ...walkPose(t, 1.25), expr: 'DEADPAN' });
        sx = x;
      } else if (k < 0.70) {
        const fk = ph(k, 0.46, 0.70);
        const x = -0.1 + fk * 0.6;
        sasuke.root.position.set(x, Math.sin(fk * Math.PI) * 0.6, zFront);
        pose({ ...POSES.armsUp, expr: 'SHOCKED', sweat: true }, -fk * 1.55);
        sx = x;
      } else {
        const lk = ph(k, 0.70, 1.0);
        sasuke.root.position.set(0.5, 0.12, zFront);
        pose({ ...POSES.panic(t), expr: lk > 0.35 ? 'ANGRY' : 'GRIMACE', rage: lk > 0.35 }, -Math.PI * 0.46 + es(ph(lk, 0.4, 0.8)) * 0.35);
        sx = 0.5; puffK = ph(k, 0.70, 0.92); px = 0.5; py = 0.02;
      }
    } else if (type === 'tomato_chase') {
      const tom = props.tomato;
      const tx = -1.4 + Math.min(1, k * 1.1) * 3.2;
      tom.position.set(tx, 0.19 + Math.abs(Math.sin(k * Math.PI * 6)) * 0.15, 0.1); tom.rotation.z = -k * 16;
      if (k < 0.58) {
        const x = -2.2 + (k / 0.58) * 2.2;
        sasuke.root.position.set(x, 0, zFront);
        pose({ ...walkPose(t, 2.2), expr: 'ANGRY', rage: k > 0.35 }, -0.18);
        sx = x;
      } else {
        const dk = ph(k, 0.58, 1.0);
        const x = es(Math.min(1, dk * 1.4)) * 0.85;
        sasuke.root.position.set(x, dk < 0.35 ? Math.sin((dk / 0.35) * Math.PI) * 0.55 : 0.12, zFront);
        pose({ ...POSES.armsUp, expr: dk > 0.45 ? 'ANGRY' : 'SHOCKED', rage: dk > 0.45 }, -Math.PI * 0.46);
        sx = x; puffK = ph(k, 0.70, 0.92); px = x; py = 0.02;
      }
    } else if (type === 'banana_slip') {
      const peel = props.peel;
      if (k < 0.42) {
        const x = -1.9 + (k / 0.42) * 1.9;
        peel.position.set(0, 0, 0); peel.rotation.set(0, 0, 0);
        sasuke.root.position.set(x, 0, zFront);
        pose({ ...walkPose(t, 1.3), expr: 'SMUG' });
        sx = x;
      } else if (k < 0.72) {
        const fk = ph(k, 0.42, 0.72);
        peel.position.set(-fk * 0.95, Math.sin(fk * Math.PI) * 1.0, 0.2); peel.rotation.z = fk * 10;
        sasuke.root.position.set(fk * 0.25, Math.sin(fk * Math.PI) * 1.3, zFront);
        pose({ ...POSES.armsUp, expr: 'SHOCKED', sweat: true }, fk * Math.PI * 0.52);
        sx = fk * 0.25;
      } else {
        const lk = ph(k, 0.72, 1.0);
        peel.position.set(-0.95, 0, 0.2); peel.rotation.set(0, 0.5, 0);
        sasuke.root.position.set(0.25, 0.06, zFront);
        pose({ ...POSES.sit, expr: lk > 0.4 ? 'ANGRY' : 'GRIMACE', rage: lk > 0.4 }, Math.sin(t * 20) * 0.03 * (1 - lk));
        sx = 0.25; puffK = ph(k, 0.72, 0.94); px = 0.25; py = 0.02;
      }
    } else if (type === 'box_stack') {
      const { g: sg, boxes } = props.stack;
      if (k < 0.52) {
        const x = -1.9 + (k / 0.52) * 1.9;
        sasuke.root.position.set(x, 0, zFront);
        sg.position.set(x + 0.34, 0.72, 0.28); sg.rotation.set(0, 0, 0);
        boxes.forEach((b, i) => { b.position.set(Math.sin(localT * 9 + i) * 0.04 * (i + 1), i * 0.26, 0); b.rotation.z = Math.sin(localT * 8 + i) * 0.06 * i; });
        pose({ ...walkPose(t, 1.2), lArm: [0.35, 0.45], rArm: [0.35, 0.45], expr: 'DEADPAN' });
        sx = x;
      } else {
        const fk = ph(k, 0.52, 1.0); const drop = es(Math.min(1, fk * 2.1));
        sasuke.root.position.set(drop * 0.25, 0.05, zFront);
        sg.position.set(drop * 0.35, Math.max(0.14, 0.72 * (1 - drop)), 0.25);
        boxes.forEach((b, i) => {
          b.position.set((i - 1.5) * drop * 0.38, i * 0.26 * (1 - drop), (i % 2 ? 1 : -1) * drop * 0.28);
          b.rotation.set(drop * i * 0.5, drop * 0.7, drop * (i % 2 ? -1 : 1) * 1.1);
        });
        pose({ ...POSES.sit, expr: drop > 0.7 ? 'DEADPAN' : 'SHOCKED', sweat: true }, drop * 0.25);
        sx = drop * 0.25; puffK = ph(k, 0.68, 0.90); px = 0.25; py = 0.02;
      }
    } else if (type === 'wind_umbrella') {
      const { g: ug, dome } = props.umb;
      if (k < 0.72) {
        const fk = ph(k, 0, 0.72);
        const lift = fk > 0.28 ? Math.sin(ph(fk, 0.28, 1.0) * Math.PI) * 1.55 : 0;
        const x = -1.7 + fk * 2.1;
        sasuke.root.position.set(x, lift, zFront);
        dome.scale.y = fk > 0.25 ? -0.85 : 1.0;
        ug.position.set(x + 0.12, lift + 1.05, 0.05); ug.rotation.z = fk > 0.25 ? -0.22 : 0;
        pose({ ...(fk > 0.26 ? POSES.panic(t) : walkPose(t, 1.1)), rArm: [0.35, -0.88], expr: fk > 0.26 ? 'SHOCKED' : 'DEADPAN', sweat: fk > 0.26 }, fk > 0.3 ? Math.sin(localT * 10) * 0.2 : 0);
        sx = x;
      } else {
        const lk = ph(k, 0.72, 1.0);
        ug.position.set(0.65 + lk * 1.1, 0.35 + lk * 1.5, -lk * 0.3); ug.rotation.z = lk * 3.5;
        sasuke.root.position.set(0.4, 0.08, zFront);
        pose({ ...POSES.sit, expr: lk > 0.45 ? 'ANGRY' : 'GRIMACE', rage: lk > 0.45 }, Math.sin(t * 20) * 0.03 * (1 - lk));
        sx = 0.4; puffK = ph(k, 0.72, 0.94); px = 0.4; py = 0.02;
      }
    } else if (type === 'scooter_wobble') {
      const sc = props.scooter; sc.g.rotation.y = Math.PI / 2;
      if (k < 0.55) {
        const x = -2.2 + (k / 0.55) * 2.2;
        const wob = k > 0.28 ? Math.sin(localT * 42) * 0.14 * ph(k, 0.28, 0.55) : 0;
        sc.g.position.set(x, 0, 0); sc.g.rotation.z = wob; sc.wf.rotation.x = sc.wr.rotation.x = localT * 16;
        sasuke.root.position.set(x, 0.12, zFront);
        pose({ ...POSES.holdFront, expr: k > 0.3 ? 'SHOCKED' : 'SMUG', sweat: k > 0.3 }, wob);
        sx = x;
      } else {
        const fk = ph(k, 0.55, 1.0);
        sc.g.position.set(fk * 3.4, 0, 0); sc.g.rotation.z = 0; sc.wf.rotation.x = sc.wr.rotation.x = localT * 24;
        const fall = es(ph(fk, 0.2, 0.6));
        sasuke.root.position.set(0, Math.max(0, 0.18 * (1 - fall)), zFront);
        pose({ ...(fk < 0.2 ? POSES.idle : POSES.sit), expr: fk < 0.25 ? 'DEADPAN' : 'GRIMACE' }, fall * 0.12);
        sx = 0; puffK = ph(fk, 0.52, 0.85); px = 0; py = 0.02;
      }
    } else if (type === 'parkour_fail') {
      if (k < 0.28) {
        const x = -1.9 + (k / 0.28) * 1.4;
        sasuke.root.position.set(x, 0, zFront);
        pose({ ...walkPose(t, 2.0), expr: 'SMUG' }, -0.14);
        sx = x;
      } else if (k < 0.68) {
        const fk = ph(k, 0.28, 0.68);
        const x = -0.5 + fk * 1.0;
        sasuke.root.position.set(x, Math.sin(fk * Math.PI) * 1.65, zFront);
        pose({ ...POSES.armsUp, expr: fk > 0.55 ? 'SHOCKED' : 'SMUG' }, -fk * Math.PI * 1.85);
        sx = x;
      } else {
        const lk = ph(k, 0.68, 1.0);
        const bounce = lk < 0.28 ? Math.sin((lk / 0.28) * Math.PI) * 0.30 : 0;
        sasuke.root.position.set(0.5, 0.12 + bounce, zFront);
        pose({ ...POSES.panic(t), expr: lk > 0.3 ? 'ANGRY' : 'GRIMACE', rage: lk > 0.3 }, -Math.PI * 0.45);
        sx = 0.5; puffK = ph(k, 0.68, 0.90); px = 0.5; py = 0.02;
      }
    } else if (type === 'crow_snack_heist') {
      const { g: cg, wL, wR } = props.crow; const sn = props.snack;
      wL.rotation.z = Math.sin(localT * 24) * 0.55; wR.rotation.z = -Math.sin(localT * 24) * 0.55;
      if (k < 0.42) {
        sasuke.root.position.set(0.15, 0, zFront);
        sn.position.set(0.32, 0.95, 0.28);
        const ck = ph(k, 0.10, 0.42);
        cg.position.set(2.2 - ck * 1.88, 2.25 - ck * 1.25, 0.28); cg.rotation.y = -Math.PI * 0.5;
        pose({ ...POSES.holdFront, expr: 'HAPPY' });
        sx = 0.15;
      } else {
        const ck = ph(k, 0.42, 1.0);
        const cx = 0.32 - ck * 2.1, cy = 1.0 + ck * 1.3;
        cg.position.set(cx, cy, 0.28); cg.rotation.y = -Math.PI * 0.5;
        sn.position.set(cx - 0.18, cy - 0.04, 0.28);
        const x = 0.15 - Math.max(0, ck - 0.1) * 1.6;
        sasuke.root.position.set(x, 0, zFront);
        pose({ ...walkPose(t, 2.4), ...POSES.armsUp, expr: 'ANGRY', rage: true }, 0.15);
        sx = x;
      }
    } else if (type === 'skateboard_split') {
      const bd = props.board; bd.g.rotation.y = Math.PI / 2;
      if (k < 0.46) {
        const x = -2.0 + (k / 0.46) * 2.0;
        bd.g.position.set(x, 0, 0); bd.wheels.forEach(w => { w.rotation.x = localT * 18; });
        sasuke.root.position.set(x, 0.09, zFront);
        pose({ ...POSES.shrug, expr: 'SMUG' });
        sx = x;
      } else {
        const fk = ph(k, 0.46, 1.0); const drop = es(Math.min(1, fk * 2.4));
        bd.g.position.set(fk * 3.1, Math.sin(Math.min(1, fk * 1.4) * Math.PI) * 0.35, 0); bd.g.rotation.z = fk * 6;
        sasuke.root.position.set(0, 0.06, zFront);
        pose({ ...POSES.sit, lLeg: [-0.45 * drop, 0], rLeg: [0.45 * drop, 0], expr: drop < 0.55 ? 'SHOCKED' : 'DEADPAN', sweat: drop > 0.5 });
        sx = 0; puffK = ph(fk, 0.28, 0.60); px = 0; py = 0.02;
      }
    } else if (type === 'parachute_drop') {
      const { g: ug, dome } = props.umb; dome.scale.setScalar(0.85);
      if (k < 0.64) {
        const dk = ph(k, 0, 0.64); const y = (1 - dk) * 3.2; const sway = Math.sin(localT * 6) * 0.32;
        sasuke.root.position.set(sway, y, zFront);
        ug.position.set(sway, y + 1.05, 0.02); ug.rotation.z = -sway * 0.35;
        pose({ ...POSES.armsUp, expr: 'DEADPAN' }, -sway * 0.15);
        sx = sway;
      } else {
        const lk = ph(k, 0.64, 1.0);
        ug.position.set(0.35 + lk * 0.55, 0.18, 0.05); ug.rotation.z = -1.2;
        sasuke.root.position.set(0, 0.06, zFront);
        pose({ ...POSES.sit, expr: lk > 0.35 ? 'SMUG' : 'SHOCKED' });
        sx = 0; puffK = ph(k, 0.64, 0.88); px = 0; py = 0.02;
      }
    } else if (type === 'moonwalk_bonk') {
      if (k < 0.56) {
        const x = 1.6 - (k / 0.56) * 1.7;
        sasuke.root.position.set(x, 0, zFront);
        pose({ ...walkPose(t, -1.2), expr: 'SMUG' }, 0.08);
        sx = x;
      } else {
        const fk = ph(k, 0.56, 1.0); const drop = es(ph(fk, 0.15, 0.55));
        sasuke.root.position.set(-0.1, 0.10 * drop, zFront);
        pose({ ...POSES.idle, expr: fk < 0.3 ? 'SHOCKED' : 'DEADPAN' }, drop * Math.PI * 0.48);
        sx = -0.1; puffK = ph(fk, 0.52, 0.80); px = -0.4; py = 0.02;
      }
    }

    shadow.position.x = sx;
    shadow.position.z = sz;
    puffs.update(puffK, px, py, pz);
    return true;
  }

  function update(t) {
    if (is2D) return update2D(t);
    if (t < start || t > end) { group.visible = false; return false; }
    group.visible = true;
    const k = cl((t - start) / dur);
    const localT = t - start;
    const walkS = Math.sin(localT * 10);
    // default shadow position tracks kuro.root.position.x/z
    let sx = 0, sz = 0, puffK = 0, px = 0, py = 0, pz = 0;

    // Reset kuro travel rotation: travel along +X inside the cameo group (kuro faces +Z normally, so turn +PI/2 to walk along +X!)
    kuro.root.rotation.set(0, Math.PI / 2, 0);
    kuro.root.position.set(0, 0, 0);

    if (type === 'bike_wipeout') {
      const bike = props.bike;
      bike.g.rotation.set(0, Math.PI / 2, 0);
      if (k < 0.48) {
        const x = -2.6 + (k / 0.48) * 2.25;
        bike.g.position.set(x, 0, 0);
        bike.wRear.rotation.x = bike.wFront.rotation.x = localT * 14;
        kuro.root.position.set(x - 0.10, 0.24, 0);
        kuro.setPose({
          bodyPos: [0, 0.69, 0], torsoRot: [0.34, 0, 0], headRot: [-0.22, -0.3, 0],
          lArm: [-1.02, 0, -0.14], lElbow: [-0.28, 0, 0], rArm: [-1.02, 0, 0.14], rElbow: [-0.28, 0, 0],
          lLeg: [-0.62 + walkS * 0.25, 0, 0], lKnee: [1.08, 0, 0], rLeg: [-0.62 - walkS * 0.25, 0, 0], rKnee: [1.08, 0, 0],
          expr: 'DEADPAN', tailWave: localT * 16,
        });
        sx = x;
      } else if (k < 0.78) {
        // cartoonish hit-nothing arc tumble!
        const fk = ph(k, 0.48, 0.78);
        const bx = -0.35 + fk * 0.55, by = Math.sin(fk * Math.PI) * 0.65;
        bike.g.position.set(bx, by, 0);
        bike.g.rotation.set(0, Math.PI / 2, -fk * 1.65);
        const kx = -0.35 + fk * 1.30, ky = Math.sin(fk * Math.PI) * 1.35;
        kuro.root.position.set(kx, Math.max(0, ky), 0);
        kuro.setPose({
          bodyPos: [0, 0.69, 0], bodyRot: [fk * Math.PI * 1.5, 0, fk * 0.45],
          lArm: [-2.4, 0, -0.7], rArm: [-2.4, 0, 0.7],
          lLeg: [-0.8, 0, -0.3], rLeg: [0.5, 0, 0.3],
          expr: 'SHOCKED', sweat: true, tailWave: localT * 24,
        });
        sx = kx;
      } else {
        // starfish flop + tiny twitch (stays neatly centered inside the frame!)
        const lk = ph(k, 0.78, 1.0);
        const twitch = lk < 0.4 ? Math.sin(lk * 30) * 0.22 : 0;
        bike.g.position.set(0.20, 0.14, 0);
        bike.g.rotation.set(0, Math.PI / 2, -1.65);
        kuro.root.position.set(0.95, 0, 0);
        kuro.setPose({
          bodyPos: [0, 0.16, 0], bodyRot: [Math.PI * 0.5, 0, 0],
          headRot: [-0.25, 0, 0],
          lArm: [-2.8, 0, -0.9], rArm: [-2.8, 0, 0.9],
          lLeg: [0.1, 0, -0.45 + twitch], rLeg: [0.1, 0, 0.45 - twitch],
          expr: 'DIZZY',
        });
        sx = 0.95; puffK = ph(k, 0.78, 0.96); px = 0.95; py = 0.02; pz = 0;
      }
    } else if (type === 'invisible_trip') {
      if (k < 0.45) {
        const x = -2.4 + (k / 0.45) * 2.2;
        kuro.root.position.set(x, Math.abs(Math.cos(localT * 10)) * 0.04, 0);
        kuro.setPose({
          bodyPos: [0, 0.69, 0], torsoRot: [0.06, 0, 0], headRot: [0.04, -0.25, 0],
          lArm: [-0.3, 0, -0.15], rArm: [-0.3, 0, 0.15],
          lLeg: [walkS * 0.48, 0, 0], lKnee: [Math.max(0, -walkS) * 0.45, 0, 0],
          rLeg: [-walkS * 0.48, 0, 0], rKnee: [Math.max(0, walkS) * 0.45, 0, 0],
          expr: 'DEADPAN', tailWave: localT * 10,
        });
        sx = x;
      } else if (k < 0.68) {
        const fk = ph(k, 0.45, 0.68);
        const x = -0.2 + fk * 1.1;
        kuro.root.position.set(x, Math.sin(fk * Math.PI) * 0.52, 0);
        kuro.setPose({
          bodyPos: [0, 0.69, 0], bodyRot: [es(fk) * Math.PI * 0.52, 0, 0],
          lArm: [-2.2 + Math.sin(localT * 30) * 0.6, 0, -0.5],
          rArm: [-2.2 - Math.sin(localT * 30) * 0.6, 0, 0.5],
          lLeg: [-0.3, 0, 0], lKnee: [0.8, 0, 0], rLeg: [0.4, 0, 0],
          expr: 'SHOCKED', sweat: true,
        });
        sx = x;
      } else {
        const rk = ph(k, 0.68, 1.0);
        const lift = rk > 0.35 ? es(ph(rk, 0.35, 0.6)) : 0;
        kuro.root.position.set(0.9, 0, 0);
        kuro.root.rotation.y = Math.PI * 0.5 - lift * 0.85;
        kuro.setPose({
          bodyPos: [0, 0.16, 0], bodyRot: [Math.PI * 0.5, 0, 0],
          torsoRot: [-lift * 0.42, 0, 0], headRot: [-lift * 0.85, 0, 0],
          lArm: [-2.8, 0, -0.6], rArm: [-2.8, 0, 0.6],
          expr: rk > 0.4 ? 'ANGRY' : 'GRIMACE', rage: rk > 0.45,
        });
        sx = 0.9; puffK = ph(k, 0.68, 0.90); px = 1.1; py = 0.02; pz = 0;
      }
    } else if (type === 'tomato_chase') {
      const tom = props.tomato;
      const tk = Math.min(1, k * 1.12);
      const tx = -1.6 + tk * 4.4;
      tom.position.set(tx, 0.19 + Math.abs(Math.sin(tk * Math.PI * 6)) * 0.14, 0);
      tom.rotation.z = -tk * 16;
      if (k < 0.58) {
        const x = -2.8 + (k / 0.58) * 3.1;
        kuro.root.position.set(x, Math.abs(Math.sin(localT * 14)) * 0.08, 0);
        kuro.setPose({
          bodyPos: [0, 0.69, 0], torsoRot: [0.42, 0, 0], headRot: [-0.28, 0, 0],
          lArm: [0.7, 0, -0.25], rArm: [-0.8, 0, 0.25],
          lLeg: [Math.sin(localT * 15) * 0.68, 0, 0], rLeg: [-Math.sin(localT * 15) * 0.68, 0, 0],
          expr: 'ANGRY', rage: k > 0.35, tailWave: localT * 20,
        });
        sx = x;
      } else {
        const dk = ph(k, 0.58, 1.0);
        const x = 0.3 + es(Math.min(1, dk * 1.5)) * 1.55;
        const air = dk < 0.35 ? Math.sin((dk / 0.35) * Math.PI) * 0.55 : 0;
        kuro.root.position.set(x, air, 0);
        kuro.setPose({
          bodyPos: [0, dk < 0.35 ? 0.69 : 0.17, 0], bodyRot: [Math.PI * 0.5, 0, 0],
          headRot: [-0.65, 0, 0],
          lArm: [-2.9, 0, -0.15], rArm: [-2.9, 0, 0.15],
          lLeg: [0.15, 0, -0.15], rLeg: [0.15, 0, 0.15],
          expr: dk < 0.6 ? 'SHOCKED' : 'ANGRY', rage: dk >= 0.6,
        });
        sx = x; puffK = ph(k, 0.72, 0.94); px = x + 0.2; py = 0.02;
      }
    } else if (type === 'banana_slip') {
      const peel = props.peel;
      if (k < 0.42) {
        const x = -2.0 + (k / 0.42) * 2.0;
        peel.position.set(0, 0, 0); peel.rotation.set(0, 0, 0);
        kuro.root.position.set(x, Math.abs(Math.cos(localT * 9)) * 0.03, 0);
        kuro.setPose({
          bodyPos: [0, 0.69, 0], headRot: [0.18, -0.3, 0],
          lArm: [-0.5, 0, -0.12], lElbow: [-0.9, 0, 0], rArm: [walkS * 0.35, 0, 0.15],
          lLeg: [walkS * 0.45, 0, 0], rLeg: [-walkS * 0.45, 0, 0],
          expr: 'SMUG', tailWave: localT * 8,
        });
        sx = x;
      } else if (k < 0.70) {
        const fk = ph(k, 0.42, 0.70);
        const y = Math.sin(fk * Math.PI) * 1.15;
        peel.position.set(-fk * 0.9, Math.sin(fk * Math.PI) * 0.9, 0.25);
        peel.rotation.z = fk * 10;
        kuro.root.position.set(fk * 0.2, y, 0);
        kuro.setPose({
          bodyPos: [0, 0.69, 0], bodyRot: [-fk * Math.PI * 0.48, 0, 0],
          lArm: [-2.6, 0, -0.8], rArm: [-2.6, 0, 0.8],
          lLeg: [-1.15, 0, -0.15], rLeg: [-1.05, 0, 0.15],
          expr: 'SHOCKED', sweat: true,
        });
        sx = fk * 0.2;
      } else {
        peel.position.set(-0.9, 0, 0.25); peel.rotation.set(0, 0.6, 0);
        kuro.root.position.set(0.2, 0, 0);
        kuro.root.rotation.y = Math.PI * 0.5 - 0.7;
        kuro.setPose({
          bodyPos: [0, 0.22, 0], bodyRot: [-0.15, 0, 0], headRot: [0.05, 0, 0.18 * Math.sin(localT * 10)],
          lArm: [0.2, 0, -0.55], rArm: [0.2, 0, 0.55],
          lLeg: [-1.45, 0, -0.25], rLeg: [-1.45, 0, 0.25],
          expr: 'DIZZY',
        });
        sx = 0.2; puffK = ph(k, 0.70, 0.92); px = 0.2; py = 0.02;
      }
    } else if (type === 'box_stack') {
      const { g: sg, boxes } = props.stack;
      if (k < 0.52) {
        const x = -2.3 + (k / 0.52) * 2.1;
        kuro.root.position.set(x, Math.abs(Math.cos(localT * 9)) * 0.03, 0);
        sg.position.set(x + 0.34, 0.78, 0);
        sg.rotation.set(0, 0, 0);
        boxes.forEach((b, i) => { b.position.set(Math.sin(localT * 9 + i) * 0.04 * (i + 1), i * 0.26, 0); b.rotation.z = Math.sin(localT * 8 + i) * 0.06 * i; });
        kuro.setPose({
          bodyPos: [0, 0.69, 0], lArm: [-1.15, 0, -0.1], rArm: [-1.15, 0, 0.1],
          lLeg: [walkS * 0.4, 0, 0], rLeg: [-walkS * 0.4, 0, 0],
          expr: 'DEADPAN',
        });
        sx = x;
      } else {
        const fk = ph(k, 0.52, 1.0);
        const drop = es(Math.min(1, fk * 2.2));
        kuro.root.position.set(-0.2 + drop * 0.4, 0, 0);
        kuro.root.rotation.y = Math.PI * 0.5 - drop * 0.4;
        sg.position.set(-0.2 + drop * 0.45, Math.max(0.14, 0.78 * (1 - drop)), 0);
        boxes.forEach((b, i) => {
          b.position.set((i - 1.5) * drop * 0.38, i * 0.26 * (1 - drop) + (i === 3 ? 0 : 0), (i % 2 ? 1 : -1) * drop * 0.32);
          b.rotation.set(drop * i * 0.5, drop * 0.8, drop * (i % 2 ? -1 : 1) * 1.1);
        });
        kuro.setPose({
          bodyPos: [0, Math.max(0.20, 0.69 - drop * 0.49), 0], bodyRot: [-drop * 1.25, 0, 0],
          lArm: [-2.4, 0, -0.5], rArm: [-2.4, 0, 0.5],
          lLeg: [-drop * 1.1, 0, -0.2], rLeg: [-drop * 1.1, 0, 0.2],
          expr: 'SHOCKED', sweat: true,
        });
        sx = 0.2; puffK = ph(k, 0.68, 0.90); px = 0.2; py = 0.02;
      }
    } else if (type === 'wind_umbrella') {
      const { g: ug, dome } = props.umb;
      if (k < 0.72) {
        const fk = ph(k, 0, 0.72);
        const lift = fk > 0.28 ? Math.sin(ph(fk, 0.28, 1.0) * Math.PI) * 1.65 : 0;
        const x = -2.2 + fk * 2.8;
        kuro.root.position.set(x, lift, 0);
        kuro.root.rotation.y = Math.PI * 0.5 + (fk > 0.35 ? ph(fk, 0.35, 1.0) * Math.PI * 2 : 0);
        dome.scale.y = fk > 0.25 ? -0.85 : 1.0;
        ug.position.set(x, lift + 1.05, 0);
        ug.rotation.z = fk > 0.25 ? -0.25 : 0;
        kuro.setPose({
          bodyPos: [0, 0.69, 0], rArm: [-2.9, 0, 0.1], lArm: [-0.8, 0, -0.55],
          lLeg: [fk > 0.3 ? Math.sin(localT * 18) * 0.5 : walkS * 0.4, 0, 0],
          rLeg: [fk > 0.3 ? -Math.sin(localT * 18) * 0.5 : -walkS * 0.4, 0, 0],
          expr: fk > 0.26 ? 'SHOCKED' : 'DEADPAN', sweat: fk > 0.26, tailWave: localT * 24,
        });
        sx = x;
      } else {
        const lk = ph(k, 0.72, 1.0);
        ug.position.set(0.85 + lk * 1.2, 0.35 + lk * 1.6, -lk * 0.4);
        ug.rotation.z = lk * 3.5;
        kuro.root.position.set(0.6, 0, 0);
        kuro.setPose({
          bodyPos: [0, 0.18, 0], bodyRot: [Math.PI * 0.5, 0, 0],
          lArm: [-2.5, 0, -0.9], rArm: [-2.5, 0, 0.9],
          expr: 'DIZZY',
        });
        sx = 0.6; puffK = ph(k, 0.72, 0.93); px = 0.6; py = 0.02;
      }
    } else if (type === 'scooter_wobble') {
      const sc = props.scooter;
      sc.g.rotation.y = Math.PI / 2;
      if (k < 0.55) {
        const x = -2.8 + (k / 0.55) * 2.8;
        const wob = k > 0.28 ? Math.sin(localT * 42) * 0.22 * ph(k, 0.28, 0.55) : 0;
        sc.g.position.set(x, 0, 0); sc.g.rotation.z = wob;
        sc.wf.rotation.x = sc.wr.rotation.x = localT * 16;
        kuro.root.position.set(x, 0.12, 0);
        kuro.setPose({
          bodyPos: [0, 0.69, 0], bodyRot: [0, 0, wob],
          lArm: [-0.95, 0, -0.15], rArm: [-0.95, 0, 0.15],
          lLeg: [-0.15, 0, 0], rLeg: [0.25, 0, 0],
          expr: k > 0.3 ? 'SHOCKED' : 'SMUG', sweat: k > 0.3, tailWave: localT * 18,
        });
        sx = x;
      } else {
        const fk = ph(k, 0.55, 1.0);
        sc.g.position.set(fk * 3.8, 0, 0); sc.g.rotation.z = 0;
        sc.wf.rotation.x = sc.wr.rotation.x = localT * 24;
        const fall = es(ph(fk, 0.22, 0.60));
        kuro.root.position.set(0.05, Math.max(0, 0.32 * (1 - fall)), 0);
        kuro.setPose({
          bodyPos: [0, 0.69 - fall * 0.47, 0], bodyRot: [-fall * 1.4, 0, 0],
          lArm: [-2.4, 0, -0.6], rArm: [-2.4, 0, 0.6],
          expr: fk < 0.25 ? 'DEADPAN' : 'GRIMACE',
        });
        sx = 0.05; puffK = ph(fk, 0.55, 0.85); px = 0.05; py = 0.02;
      }
    } else if (type === 'parkour_fail') {
      if (k < 0.28) {
        const x = -2.2 + (k / 0.28) * 1.6;
        kuro.root.position.set(x, 0, 0);
        kuro.setPose({
          bodyPos: [0, 0.69, 0], torsoRot: [0.4, 0, 0],
          lArm: [0.6, 0, -0.2], rArm: [-0.7, 0, 0.2],
          lLeg: [Math.sin(localT * 14) * 0.6, 0, 0], rLeg: [-Math.sin(localT * 14) * 0.6, 0, 0],
          expr: 'SMUG', tailWave: localT * 18,
        });
        sx = x;
      } else if (k < 0.68) {
        const fk = ph(k, 0.28, 0.68);
        const x = -0.6 + fk * 1.7;
        const y = Math.sin(fk * Math.PI) * 1.7;
        kuro.root.position.set(x, y, 0);
        kuro.setPose({
          bodyPos: [0, 0.69, 0], bodyRot: [fk * Math.PI * 1.62, 0, 0],
          lArm: [-2.2, 0, -0.4], rArm: [-2.2, 0, 0.4],
          lLeg: [-1.1, 0, 0], lKnee: [1.4, 0, 0], rLeg: [-1.1, 0, 0], rKnee: [1.4, 0, 0],
          expr: fk > 0.55 ? 'SHOCKED' : 'SMUG',
        });
        sx = x;
      } else {
        const lk = ph(k, 0.68, 1.0);
        const bounce = lk < 0.3 ? Math.sin((lk / 0.3) * Math.PI) * 0.32 : 0;
        kuro.root.position.set(0.75, bounce, 0);
        kuro.root.rotation.y = Math.PI * 0.5 - 0.62;
        kuro.setPose({
          bodyPos: [0, 0.16, 0], bodyRot: [Math.PI * 0.5, 0, 0], headRot: [-0.95, 0, 0],
          lArm: [-2.9, 0, -0.5], rArm: [-2.2, 0, 0.4],
          expr: 'ANGRY', rage: lk > 0.3,
        });
        sx = 0.75; puffK = ph(k, 0.68, 0.90); px = 0.75; py = 0.02;
      }
    } else if (type === 'crow_snack_heist') {
      const { g: cg, wL, wR } = props.crow;
      const sn = props.snack;
      wL.rotation.z = Math.sin(localT * 24) * 0.55;
      wR.rotation.z = -Math.sin(localT * 24) * 0.55;
      if (k < 0.42) {
        kuro.root.position.set(-0.2, 0, 0);
        kuro.root.rotation.y = 0.25;
        sn.position.set(-0.04, 1.02, 0.30);
        const ck = ph(k, 0.12, 0.42);
        cg.position.set(2.4 - ck * 2.44, 2.3 - ck * 1.24, 0.30);
        cg.rotation.y = -Math.PI * 0.5;
        kuro.setPose({
          bodyPos: [0, 0.69, 0], rArm: [-1.05, 0, 0.12], rElbow: [-0.95, 0, 0],
          expr: 'HAPPY',
        });
        sx = -0.2;
      } else {
        const ck = ph(k, 0.42, 1.0);
        const cx = -0.04 - ck * 2.3;
        const cy = 1.06 + ck * 1.35;
        cg.position.set(cx, cy, 0.30); cg.rotation.y = -Math.PI * 0.5;
        sn.position.set(cx - 0.18, cy - 0.04, 0.30);
        const x = -0.2 - Math.max(0, ck - 0.12) * 2.1;
        kuro.root.position.set(x, Math.abs(Math.sin(localT * 16)) * 0.06, 0);
        kuro.root.rotation.y = -Math.PI * 0.5;
        kuro.setPose({
          bodyPos: [0, 0.69, 0], torsoRot: [0.35, 0, 0], headRot: [-0.4, 0, 0],
          lArm: [-2.6, 0, -0.3], rArm: [-2.6, 0, 0.3],
          lLeg: [Math.sin(localT * 16) * 0.68, 0, 0], rLeg: [-Math.sin(localT * 16) * 0.68, 0, 0],
          expr: 'ANGRY', rage: true, tailWave: localT * 24,
        });
        sx = x;
      }
    } else if (type === 'skateboard_split') {
      const bd = props.board;
      bd.g.rotation.y = Math.PI / 2;
      if (k < 0.46) {
        const x = -2.4 + (k / 0.46) * 2.4;
        bd.g.position.set(x, 0, 0);
        bd.wheels.forEach(w => { w.rotation.x = localT * 18; });
        kuro.root.position.set(x, 0.09, 0);
        kuro.root.rotation.y = 0.25;
        kuro.setPose({
          bodyPos: [0, 0.69, 0], lArm: [0, 0, -0.55], rArm: [0, 0, 0.55],
          lLeg: [0, 0, -0.22], rLeg: [0, 0, 0.22],
          expr: 'SMUG',
        });
        sx = x;
      } else {
        const fk = ph(k, 0.46, 1.0);
        const drop = es(Math.min(1, fk * 2.4));
        bd.g.position.set(fk * 3.4, Math.sin(Math.min(1, fk * 1.4) * Math.PI) * 0.35, 0);
        bd.g.rotation.z = fk * 6;
        kuro.root.position.set(0.0, 0, 0);
        kuro.root.rotation.y = 0.15;
        kuro.setPose({
          bodyPos: [0, 0.69 - drop * 0.48, 0],
          lArm: [-2.0 * (1 - drop) + 0.1, 0, -0.8], rArm: [-2.0 * (1 - drop) + 0.1, 0, 0.8],
          lLeg: [-0.2, 0, -drop * 1.35], rLeg: [-0.2, 0, drop * 1.35],
          expr: drop < 0.6 ? 'SHOCKED' : 'DEADPAN', sweat: drop > 0.5,
        });
        sx = 0; puffK = ph(fk, 0.28, 0.60); px = 0; py = 0.02;
      }
    } else if (type === 'parachute_drop') {
      const { g: ug, dome } = props.umb;
      dome.scale.setScalar(0.85);
      if (k < 0.64) {
        const dk = ph(k, 0, 0.64);
        const y = (1 - dk) * 3.6;
        const sway = Math.sin(localT * 6) * 0.35;
        kuro.root.position.set(sway, y, 0);
        kuro.root.rotation.y = sway * 0.4;
        ug.position.set(sway, y + 1.05, 0);
        ug.rotation.z = -sway * 0.35;
        kuro.setPose({
          bodyPos: [0, 0.69, 0], rArm: [-2.95, 0, 0.12], lArm: [-2.95, 0, -0.12],
          lLeg: [Math.sin(localT * 7) * 0.18, 0, -0.1], rLeg: [-Math.sin(localT * 7) * 0.18, 0, 0.1],
          expr: 'DEADPAN',
        });
        sx = sway;
      } else {
        const lk = ph(k, 0.64, 1.0);
        ug.position.set(0.35 + lk * 0.6, 0.18, 0.1);
        ug.rotation.z = -1.2;
        kuro.root.position.set(0, 0, 0);
        kuro.root.rotation.y = 0.1;
        kuro.setPose({
          bodyPos: [0, 0.22, 0], lArm: [0.1, 0, -0.45], rArm: [0.1, 0, 0.45],
          lLeg: [-1.45, 0, -0.25], rLeg: [-1.45, 0, 0.25],
          expr: lk > 0.3 ? 'SMUG' : 'SHOCKED',
        });
        sx = 0; puffK = ph(k, 0.64, 0.88); px = 0; py = 0.02;
      }
    } else if (type === 'moonwalk_bonk') {
      if (k < 0.56) {
        const x = 2.0 - (k / 0.56) * 2.1;
        kuro.root.position.set(x, 0, 0);
        kuro.root.rotation.y = Math.PI * 0.5;
        kuro.setPose({
          bodyPos: [0, 0.69, 0], headRot: [0, -0.35, 0],
          lArm: [-0.35, 0, -0.2], rArm: [-1.2, 0, 0.15],
          lLeg: [-walkS * 0.38, 0, 0], lKnee: [Math.max(0, walkS) * 0.55, 0, 0],
          rLeg: [walkS * 0.38, 0, 0], rKnee: [Math.max(0, -walkS) * 0.55, 0, 0],
          expr: 'SMUG',
        });
        sx = x;
      } else {
        const fk = ph(k, 0.56, 1.0);
        const drop = es(ph(fk, 0.18, 0.58));
        kuro.root.position.set(-0.1, 0, 0);
        kuro.root.rotation.y = Math.PI * 0.5;
        // stiff plank tip-over backward!
        kuro.setPose({
          bodyPos: [0, 0.69 - drop * 0.52, 0], bodyRot: [-drop * Math.PI * 0.5, 0, 0],
          lArm: [0, 0, -0.14], rArm: [0, 0, 0.14],
          expr: fk < 0.25 ? 'SHOCKED' : 'DEADPAN',
        });
        sx = -0.1; puffK = ph(fk, 0.52, 0.80); px = -0.5; py = 0.02;
      }
    }

    shadow.position.x = sx;
    shadow.position.z = sz;
    puffs.update(puffK, px, py, pz);
    return true;
  }

  return { group, sasuke, kuro, props, type, start, end, dur, update, desc: spec.desc };
}
