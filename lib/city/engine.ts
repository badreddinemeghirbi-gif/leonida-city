import * as THREE from 'three';
import { MapControls } from 'three/examples/jsm/controls/MapControls.js';
import * as S from './shaders';
import { leonidaMinutes, skyAt, sunDir } from './sky';

/* World space: x east, y up, z south, one unit is one metre. */
const WORLD = { x0: -9000, x1: 3900, y0: -9200, y1: 9300 };
const VICE = { x0: -3600, x1: 3400, y0: -3600, y1: 4400 };
const EXAG = 1.35;

export type View = { x: number; y: number; dist: number; tilt: number; turn: number };
/* tilt: degrees from straight down. turn: compass bearing the camera looks towards. */
export const VIEWS: Record<string, View> = {
  arrive: { x: 1560, y: 300, dist: 1050, tilt: 80, turn: 267 },
  arriveTall: { x: 1600, y: 300, dist: 900, tilt: 77.5, turn: 268 },
  state: { x: -2500, y: 200, dist: 21000, tilt: 24, turn: 0 },
  city: { x: -100, y: 300, dist: 8200, tilt: 38, turn: 0 },
};

export type Pin = { x: number; y: number; h: number; color: string };
export type Dot = { x: number; y: number; color: string; on?: boolean; glyph?: number };
export type Board = { x: number; y: number; h: number; w: number; tall: number; turn: number; image?: string; lines: string[]; url: string };
export type Label = { id: string; x: number; y: number; h?: number; text: string; kind: 'district' | 'home' | 'pin'; min?: number; max?: number };
type Loaded = { buildings: ArrayBuffer; roads: ArrayBuffer; trees: ArrayBuffer; palms: ArrayBuffer; elev: ArrayBuffer };

const prefersStill = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* One 24-unit drawing per map group, in the order the groups appear in the data. */
export const GLYPHS = [
  'M12 2l3 7 7 .6-5.4 4.7L18.300 21.500 12 17.600 5.700 21.500 7.400 14.300 2 9.600 9 9z', /* collectible: star */
  'M4 5h11v15H4zM17 4l4 1-3 14-1 0z', /* cards */
  'M5 2h2v20H5zM8 3h12l-3 4.500 3 4.500H8z', /* activity: flag */
  'M2 20L14 8l-4-4h12v12l-4-4L6 22z', /* stunt: up arrow */
  'M12 2l8 3v6c0 5.500-3.400 9-8 11-4.600-2-8-5.500-8-11V5z', /* crime: badge */
  'M2 13l3-7h14l3 7v6h-3v2h-3v-2H8v2H5v-2H2zM6.500 8L5 12h14l-1.500-4z', /* car */
  'M4 8h16l1 14H3zM8 8a4 4 0 018 0h-2a2 2 0 00-4 0z', /* shop: bag */
  'M6 2h2v7h1V2h2v9l-1.500 2v9h-2v-9L6 11zM15 2c3 1 4 5 4 9h-2v11h-2z', /* food */
  'M8 3l4 3 4-3 6 4-3 5-2-1v11H7V11l-2 1-3-5z', /* clothing */
  'M12 2a7 7 0 017 7c0 5-7 13-7 13S5 14 5 9a7 7 0 017-7z', /* landmark: pin */
];
function glyphAtlas() {
  const c = document.createElement('canvas'); c.width = 960; c.height = 96; const x = c.getContext('2d')!; x.fillStyle = '#fff';
  GLYPHS.forEach((d, i) => { x.setTransform(3.2, 0, 0, 3.2, i * 96 + 9.6, 9.6); x.fill(new Path2D(d), 'evenodd'); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}

export class City {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  controls: MapControls;
  minutes: number | null = null; /* null follows the live clock */
  labelRoot: HTMLElement;
  onFrame?: (c: City) => void;
  onTap?: (e: { px: number; py: number; ground: { x: number; y: number } | null }) => void;
  onMove?: (px: number, py: number) => void;
  onWake?: () => void;

  private u: Record<string, THREE.IUniform>;
  private raf = 0;
  private last = 0;
  private elev: Uint8Array = new Uint8Array(0);
  private ew = 0;
  private eh = 0;
  private tween: null | { a: View; b: View; t: number; ms: number; done?: () => void } = null;
  private shadowCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 9000);
  private shadowRT: THREE.WebGLRenderTarget;
  private depthMat: THREE.ShaderMaterial;
  private buildMesh?: THREE.Mesh;
  private shadowKey = '';
  private cars?: { mesh: THREE.InstancedMesh; pos: THREE.InstancedBufferAttribute; dir: THREE.InstancedBufferAttribute; lp: THREE.BufferAttribute; ld: THREE.BufferAttribute; lights: THREE.Points; path: Uint16Array; s: Float32Array; v: Float32Array; n: number };
  private paths: { p: Float32Array; len: Float32Array; total: number }[] = [];
  private pins?: THREE.Mesh;
  private dots?: THREE.Points;
  private boards: THREE.Mesh[] = [];
  private route?: THREE.Mesh;
  private labels: { l: Label; el: HTMLElement; w: number }[] = [];
  /** Degrees the view turns each second while nobody is steering. */
  drift = 0;
  private glyphs?: THREE.CanvasTexture;
  private noSign = false;
  private lite: boolean;
  private dead = false;
  private ray = new THREE.Raycaster();
  private t0 = performance.now();
  private slow = 0;
  private dpr: number;

  constructor(private host: HTMLElement, labelRoot: HTMLElement, opts: { preserve?: boolean; full?: boolean } = {}) {
    this.labelRoot = labelRoot;
    this.lite = !opts.full && (Math.min(screen.width, screen.height) < 620 || (navigator.hardwareConcurrency ?? 8) < 4);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.preserve });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.dpr = Math.min(devicePixelRatio || 1, this.lite ? 1.75 : 2);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(34, 1, 5, 90000);

    this.shadowRT = new THREE.WebGLRenderTarget(2048, 2048, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.shadowRT.depthTexture = new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType);
    this.u = {
      uTop: { value: new THREE.Vector3() }, uHorizon: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() },
      uAmb: { value: new THREE.Vector3() }, uBounce: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uNight: { value: 0 }, uTime: { value: 0 }, uFog: { value: 0.00004 }, uHour: { value: 12 }, uExag: { value: EXAG }, uPx: { value: 900 }, uDist: { value: 3000 },
      uShadow: { value: this.shadowRT.depthTexture }, uShadowMat: { value: new THREE.Matrix4() }, uShadowOn: { value: 0 }, uBare: { value: 0 },
    };
    this.depthMat = new THREE.ShaderMaterial({
      uniforms: { uExag: this.u.uExag }, side: THREE.DoubleSide, colorWrite: false,
      vertexShader: 'attribute float aBase; uniform float uExag; void main(){ vec4 w=vec4(position,1.); w.y+=aBase*uExag; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }',
    });

    this.controls = new MapControls(this.camera, this.renderer.domElement);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, minDistance: 160, maxDistance: 34000, maxPolarAngle: 1.45, zoomToCursor: true, rotateSpeed: 0.55, panSpeed: 1.1, screenSpacePanning: false });
    this.controls.addEventListener('start', () => { this.wake(); this.tween = null; });
    this.setView(VIEWS.arrive);
    this.resize();
    this.listen();
  }

  private listen() {
    const el = this.renderer.domElement;
    let sx = 0, sy = 0, st = 0;
    el.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; st = performance.now(); });
    el.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 7 || performance.now() - st > 600) return;
      const r = el.getBoundingClientRect();
      this.onTap?.({ px: e.clientX - r.left, py: e.clientY - r.top, ground: this.groundAt(e.clientX - r.left, e.clientY - r.top) });
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || e.buttons) return;
      const r = el.getBoundingClientRect();
      this.onMove?.(e.clientX - r.left, e.clientY - r.top);
    });
    addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.vis);
  }
  private vis = () => { if (document.hidden) this.stop(); else this.start(); };
  private wake() { this.drift = 0; this.onWake?.(); }
  setInteractive(on: boolean) { this.controls.enabled = on; this.renderer.domElement.style.pointerEvents = on ? '' : 'none'; }

  resize = () => {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.8 ? 46 : 34;
    this.camera.updateProjectionMatrix();
    this.u.uPx.value = h * this.dpr * 0.9;
  };

  /* ---------- loading ---------- */
  async load(base = '/geo') {
    const buf = (n: string) => fetch(`${base}/${n}`).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); });
    const tl = new THREE.TextureLoader();
    const tex = (n: string) => tl.loadAsync(`${base}/${n}`).then((t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = this.lite ? 4 : 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; });
    const [buildings, roads, trees, palms, elev, a, m, va, vm] = await Promise.all([
      buf('buildings.bin'), buf('roads.bin'), buf('trees.bin'), buf('palms.bin'), buf('elev.bin'),
      tex('state-a.webp'), tex('state-m.webp'), tex('vice-a.webp'), tex('vice-m.webp'),
    ]);
    if (this.dead) return;
    this.build({ buildings, roads, trees, palms, elev }, a, m, va, vm);
  }

  private mat(v: string, f: string, extra: Record<string, THREE.IUniform> = {}, o: THREE.ShaderMaterialParameters = {}) {
    return new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...this.u, ...extra }, ...o });
  }

  private build(d: Loaded, a: THREE.Texture, m: THREE.Texture, va: THREE.Texture, vm: THREE.Texture) {
    /* terrain */
    const ev = new DataView(d.elev);
    this.ew = ev.getUint16(0, true); this.eh = ev.getUint16(2, true);
    this.elev = new Uint8Array(d.elev, 4);
    const flip = new Uint8Array(this.ew * this.eh);
    for (let y = 0; y < this.eh; y++) flip.set(this.elev.subarray(y * this.ew, (y + 1) * this.ew), (this.eh - 1 - y) * this.ew);
    const et = new THREE.DataTexture(flip, this.ew, this.eh, THREE.RedFormat);
    et.minFilter = et.magFilter = THREE.LinearFilter; et.unpackAlignment = 1; et.needsUpdate = true;
    const W = WORLD.x1 - WORLD.x0, H = WORLD.y1 - WORLD.y0;
    const g = new THREE.PlaneGeometry(W, H, this.lite ? 128 : 220, this.lite ? 184 : 316).rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(g, this.mat(S.GROUND_V, S.GROUND_F, {
      uA: { value: a }, uM: { value: m }, uVA: { value: va }, uVM: { value: vm }, uElev: { value: et },
      uVice: { value: new THREE.Vector4(VICE.x0, VICE.x1, -VICE.y1, -VICE.y0) },
    }));
    ground.position.set((WORLD.x0 + WORLD.x1) / 2, 0, -(WORLD.y0 + WORLD.y1) / 2);
    ground.frustumCulled = false;
    /* open sea around the mapped area */
    const X0 = WORLD.x0, X1 = WORLD.x1, Z0 = -WORLD.y1, Z1 = -WORLD.y0, F = 90000;
    const quad = (x0: number, x1: number, z0: number, z1: number) => [x0, 0, z0, x0, 0, z1, x1, 0, z1, x0, 0, z0, x1, 0, z1, x1, 0, z0];
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute([...quad(-F, X0, -F, F), ...quad(X1, F, -F, F), ...quad(X0, X1, -F, Z0), ...quad(X0, X1, Z1, F)], 3));
    const sea = new THREE.Mesh(sg, this.mat(S.PLAIN_V, S.SEA_F)); sea.frustumCulled = false;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(60000, 32, 20), this.mat(S.PLAIN_V, S.SKY_F, {}, { side: THREE.BackSide, depthWrite: false }));
    sky.renderOrder = -1; sky.frustumCulled = false; sky.name = 'sky';
    this.scene.add(sky, sea, ground);

    this.scene.add(this.makeBuildings(d.buildings));
    this.scene.add(this.makeTrees(d.trees), this.makePalms(d.palms));
    this.makeTraffic(d.roads);
  }

  private makeBuildings(b: ArrayBuffer) {
    const v = new DataView(b); const n = v.getUint32(0, true); let o = 4;
    const P: number[] = [], N: number[] = [], I: number[] = [], B: number[] = [];
    const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number, s: number, u: number, H: number, base: number) => {
      P.push(x, y, z); N.push(nx, ny, nz); I.push(s, u, y, H); B.push(base);
    };
    const prism = (pts: THREE.Vector2[], y0: number, y1: number, s: number, H: number, base: number) => {
      let u = 0; const k = pts.length;
      for (let i = 0; i < k; i++) {
        const p = pts[i], q = pts[(i + 1) % k]; const dx = q.x - p.x, dy = q.y - p.y; const l = Math.hypot(dx, dy);
        if (l < 0.3) continue;
        const nx = dy / l, nz = dx / l; const off = (l % 3.6) / 2;
        const a = u - off, c = u + l - off;
        const f = (x: number, y: number, yy: number, uu: number) => push(x, yy, -y, nx, 0, nz, s, uu, H, base);
        f(p.x, p.y, y0, a); f(q.x, q.y, y0, c); f(q.x, q.y, y1, c);
        f(p.x, p.y, y0, a); f(q.x, q.y, y1, c); f(p.x, p.y, y1, a);
        u += Math.ceil(l / 3.6) * 3.6 + 36;
      }
      for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) for (const i of t) push(pts[i].x, y1, -pts[i].y, 0, 1, 0, s, 0, H, base);
    };
    const inset = (pts: THREE.Vector2[], f: number) => {
      const c = pts.reduce((q, p) => q.add(p), new THREE.Vector2()).divideScalar(pts.length);
      return pts.map((p) => c.clone().lerp(p, f));
    };
    for (let i = 0; i < n; i++) {
      const k = v.getUint8(o), s = v.getUint8(o + 1) / 255, h = v.getUint16(o + 2, true) / 10, base = v.getUint8(o + 4); o += 5;
      const pts: THREE.Vector2[] = [];
      for (let j = 0; j < k; j++) { pts.push(new THREE.Vector2(v.getInt16(o, true) / 2, v.getInt16(o + 2, true) / 2)); o += 4; }
      const lo = base > 0 ? -12 : -1;
      if (h > 46) {
        const p1 = h * (0.1 + 0.08 * s), p2 = h * (0.8 + 0.12 * s);
        prism(pts, lo, p1, s, h, base);
        const t = inset(pts, 0.84); prism(t, p1, p2, s, h, base);
        prism(inset(pts, 0.6), p2, h, s, h, base);
        if (h > 90) prism(inset(pts, 0.05), h, h * (1.08 + 0.08 * s), s, h, base);
      } else {
        prism(pts, lo, h, s, h, base);
        if (h > 14 && s > 0.35) prism(inset(pts, 0.3), h, h + 3.2, s, h, base);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('aInfo', new THREE.Float32BufferAttribute(I, 4));
    g.setAttribute('aBase', new THREE.Float32BufferAttribute(B, 1));
    const mesh = new THREE.Mesh(g, this.mat(S.BUILD_V, S.BUILD_F, {}, { side: THREE.DoubleSide }));
    mesh.frustumCulled = false;
    this.buildMesh = mesh;
    return mesh;
  }

  private makeTrees(b: ArrayBuffer) {
    const a = new Int16Array(b); const step = this.lite ? 2 : 1; const n = Math.floor(a.length / 3 / step);
    const g = new THREE.InstancedBufferGeometry();
    const s = new THREE.IcosahedronGeometry(1, this.lite ? 0 : 1);
    g.setAttribute('position', s.getAttribute('position'));
    const t = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const j = i * step * 3; t.set([a[j], a[j + 2], -a[j + 1], 5 + ((i * 37) % 60) / 10], i * 4); }
    g.setAttribute('aT', new THREE.InstancedBufferAttribute(t, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, this.mat(S.TREE_V, S.TREE_F)); m.frustumCulled = false; m.name = 'trees';
    return m;
  }

  private makePalms(b: ArrayBuffer) {
    const a = new Int16Array(b); const n = a.length / 3; const P: number[] = [];
    const tri = (...v: number[]) => P.push(...v);
    /* trunk: three-sided taper */
    for (let i = 0; i < 3; i++) {
      const p = (i / 3) * 6.283, q = ((i + 1) / 3) * 6.283; const c = [Math.cos(p), Math.sin(p), Math.cos(q), Math.sin(q)];
      tri(c[0] * 0.34, 0, c[1] * 0.34, c[0] * 0.18, 8.4, c[1] * 0.18, c[2] * 0.34, 0, c[3] * 0.34, c[2] * 0.34, 0, c[3] * 0.34, c[0] * 0.18, 8.4, c[1] * 0.18, c[2] * 0.18, 8.4, c[3] * 0.18);
    }
    /* fronds: folded, drooping */
    for (let i = 0; i < 9; i++) {
      const t = (i / 9) * 6.283 + (i % 2) * 0.2, c = Math.cos(t), s = Math.sin(t); const up = i % 2 ? 0.9 : 0.35;
      const at = (r: number, w: number, y: number) => [c * r - s * w, 8.4 + y, s * r + c * w];
      const A = at(0, 0, 0), B = at(1.7, 0.62, up), C = at(1.7, -0.62, up), D = at(3.7, 0, up - 1.5), M = at(1.7, 0, up + 0.3);
      tri(...A, ...B, ...M, ...A, ...M, ...C, ...B, ...D, ...M, ...M, ...D, ...C);
    }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    const t = new Float32Array(n * 4); for (let i = 0; i < n; i++) t.set([a[i * 3], a[i * 3 + 2], -a[i * 3 + 1], ((i * 73) % 101) / 101], i * 4);
    g.setAttribute('aT', new THREE.InstancedBufferAttribute(t, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, this.mat(S.PALM_V, S.PALM_F, {}, { side: THREE.DoubleSide })); m.frustumCulled = false; m.name = 'palms';
    return m;
  }

  private makeTraffic(b: ArrayBuffer) {
    const v = new DataView(b); const n = v.getUint16(0, true); let o = 2; const cum: number[] = []; let sum = 0;
    for (let i = 0; i < n; i++) {
      const k = v.getUint16(o, true); o += 2; const p = new Float32Array(k * 3), len = new Float32Array(k);
      for (let j = 0; j < k; j++) {
        p.set([v.getInt16(o, true) / 2, v.getUint8(o + 4) * EXAG + 1.2, -v.getInt16(o + 2, true) / 2], j * 3); o += 5;
        if (j) len[j] = len[j - 1] + Math.hypot(p[j * 3] - p[j * 3 - 3], p[j * 3 + 2] - p[j * 3 - 1]);
      }
      const total = len[k - 1]; this.paths.push({ p, len, total });
      const x = p[0], z = -p[2]; const busy = x > VICE.x0 && z > VICE.y0 && z < VICE.y1 ? 3.2 : 1;
      sum += total * busy; cum.push(sum);
    }
    const N = this.lite ? 1300 : 3200;
    const box = new THREE.BoxGeometry(2.1, 1.05, 4.7).translate(0, 0.72, 0);
    const cab = new THREE.BoxGeometry(1.7, 0.62, 2.4).translate(0, 1.5, -0.25);
    const merged = new THREE.BufferGeometry();
    for (const k of ['position', 'normal'] as const) {
      const A = box.toNonIndexed().getAttribute(k).array, C = cab.toNonIndexed().getAttribute(k).array;
      merged.setAttribute(k, new THREE.Float32BufferAttribute([...A, ...C], 3));
    }
    const pos = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    const dir = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    const mesh = new THREE.InstancedMesh(merged, this.mat(S.CAR_V, S.CAR_F), N); mesh.frustumCulled = false;
    merged.setAttribute('aP', pos); merged.setAttribute('aD', dir);
    const lg = new THREE.BufferGeometry();
    const lp = new THREE.BufferAttribute(pos.array, 4).setUsage(THREE.DynamicDrawUsage), ld = new THREE.BufferAttribute(dir.array, 4).setUsage(THREE.DynamicDrawUsage);
    lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); lg.setAttribute('aP', lp); lg.setAttribute('aD', ld);
    const lights = new THREE.Points(lg, this.mat(S.LIGHT_V, S.LIGHT_F, {}, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    lights.frustumCulled = false;
    const path = new Uint16Array(N), s = new Float32Array(N), sp = new Float32Array(N);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) {
      const r = rnd() * sum; let k = cum.findIndex((c) => c >= r); if (k < 0) k = 0;
      path[i] = k; s[i] = rnd() * this.paths[k].total; sp[i] = (11 + rnd() * 12) * (rnd() < 0.5 ? -1 : 1);
      pos.array[i * 4 + 3] = rnd();
    }
    this.cars = { mesh, pos, dir, lp, ld, lights, path, s, v: sp, n: N };
    this.scene.add(mesh, lights);
    this.moveCars(0);
  }

  private moveCars(dt: number) {
    const c = this.cars; if (!c) return; const P = c.pos.array as Float32Array, D = c.dir.array as Float32Array;
    for (let i = 0; i < c.n; i++) {
      const q = this.paths[c.path[i]]; let s = c.s[i] + c.v[i] * dt;
      if (s < 0) s += q.total; else if (s > q.total) s -= q.total; c.s[i] = s;
      let lo = 0, hi = q.len.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (q.len[m] <= s) lo = m; else hi = m; }
      const L = q.len[hi] - q.len[lo] || 1, f = (s - q.len[lo]) / L, a = lo * 3, b = hi * 3; const g = Math.sign(c.v[i]);
      const dx = ((q.p[b] - q.p[a]) / L) * g, dz = ((q.p[b + 2] - q.p[a + 2]) / L) * g;
      const lane = 3.4 + (i % 2) * 3.4;
      P[i * 4] = q.p[a] + (q.p[b] - q.p[a]) * f - dz * lane; P[i * 4 + 1] = q.p[a + 1] + (q.p[b + 1] - q.p[a + 1]) * f; P[i * 4 + 2] = q.p[a + 2] + (q.p[b + 2] - q.p[a + 2]) * f + dx * lane;
      D[i * 4] = dx; D[i * 4 + 1] = dz;
    }
    c.pos.needsUpdate = c.dir.needsUpdate = c.lp.needsUpdate = c.ld.needsUpdate = true;
  }

  /* ---------- overlays inside the scene ---------- */
  elevAt(x: number, y: number) {
    if (!this.ew) return 0;
    const i = Math.round(((x - WORLD.x0) / (WORLD.x1 - WORLD.x0)) * (this.ew - 1)), j = Math.round(((WORLD.y1 - y) / (WORLD.y1 - WORLD.y0)) * (this.eh - 1));
    if (i < 0 || j < 0 || i >= this.ew || j >= this.eh) return 0;
    return this.elev[j * this.ew + i] * EXAG;
  }

  setPins(pins: Pin[]) {
    if (this.pins) { this.scene.remove(this.pins); this.pins.geometry.dispose(); this.pins = undefined; }
    if (!pins.length) return;
    const g = new THREE.InstancedBufferGeometry(); const b = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, 0.5, 0);
    g.setIndex(b.getIndex()); g.setAttribute('position', b.getAttribute('position'));
    const p = new Float32Array(pins.length * 4), c = new Float32Array(pins.length * 3); const k = new THREE.Color();
    pins.forEach((q, i) => { p.set([q.x, q.h, -q.y, 0], i * 4); k.set(q.color); k.convertLinearToSRGB(); c.set([k.r, k.g, k.b], i * 3); });
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(p, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = pins.length;
    this.pins = new THREE.Mesh(g, this.mat(S.PIN_V, S.PIN_F, {}, { transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.pins.frustumCulled = false; this.scene.add(this.pins);
  }

  private dotSize(dist: number) { return 8 + 18 * Math.max(0, Math.min(1, (15000 - dist) / 10500)); }
  setDots(dots: Dot[]) {
    if (this.dots) { this.scene.remove(this.dots); this.dots.geometry.dispose(); this.dots = undefined; }
    if (!dots.length) return;
    const g = new THREE.BufferGeometry(); const p = new Float32Array(dots.length * 3), c = new Float32Array(dots.length * 3), on = new Float32Array(dots.length), gl = new Float32Array(dots.length); const k = new THREE.Color();
    dots.forEach((q, i) => { p.set([q.x, this.elevAt(q.x, q.y) + 14, -q.y], i * 3); k.set(q.color); k.convertLinearToSRGB(); c.set([k.r, k.g, k.b], i * 3); on[i] = q.on ? 1 : 0; gl[i] = q.glyph ?? 9; });
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(c, 3)); g.setAttribute('aOn', new THREE.BufferAttribute(on, 1)); g.setAttribute('aG', new THREE.BufferAttribute(gl, 1));
    this.dots = new THREE.Points(g, this.mat(S.DOT_V, S.DOT_F, { uSize: { value: 12 * this.dpr }, uBig: { value: 0 }, uGlyph: { value: (this.glyphs ??= glyphAtlas()) } }, { transparent: true, depthTest: false, depthWrite: false }));
    this.dots.frustumCulled = false; this.dots.renderOrder = 5; this.scene.add(this.dots);
  }

  setRoute(r: [[number, number], [number, number]] | null) {
    if (this.route) { this.scene.remove(this.route); this.route.geometry.dispose(); this.route = undefined; }
    if (!r) return; const [a, b] = r; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 60) return;
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= 40; i++) { const t = i / 40; const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; pts.push(new THREE.Vector3(x, this.elevAt(x, y) + 20 + Math.sin(Math.PI * t) * d * 0.16, -y)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, Math.max(4, d * 0.004), 6);
    this.route = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.757, 0.27), depthTest: false, transparent: true })); this.route.renderOrder = 4; this.route.frustumCulled = false; this.scene.add(this.route);
  }

  setBoards(list: Board[], font: string) {
    for (const b of this.boards) this.scene.remove(b); this.boards = [];
    for (const b of list) {
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round((1024 * b.tall) / b.w); const x = cv.getContext('2d')!;
      const paint = () => {
        x.fillStyle = '#fbf3e4'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#04363d';
        const lh = cv.height / (b.lines.length + 0.7);
        b.lines.forEach((t, i) => { let sz = lh * 0.86; x.font = `800 expanded ${sz}px ${font}`; const w = x.measureText(t).width; if (w > cv.width * 0.9) { sz *= (cv.width * 0.9) / w; x.font = `800 expanded ${sz}px ${font}`; } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, cv.width / 2, lh * (i + 0.86)); });
      };
      paint();
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
      if (b.image) { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { x.drawImage(im, 0, 0, cv.width, cv.height); t.needsUpdate = true; }; im.src = b.image; }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.tall), this.mat(
        'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
        S.COMMON + 'varying vec2 vU; varying vec3 vW; uniform sampler2D uT; void main(){ vec3 a=texture2D(uT,vec2(gl_FrontFacing?vU.x:1.-vU.x,vU.y)).rgb; vec3 c=a*a*mix(uAmb+uSun*.7,vec3(1.05),uNight); gl_FragColor=vec4(grade(fogged(c,vW)),1.); }',
        { uT: { value: t } }, { side: THREE.DoubleSide }));
      m.position.set(b.x, b.h + b.tall / 2 + 3, -b.y); m.rotation.y = (-b.turn * Math.PI) / 180; m.userData.board = b;
      const post = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.86, 4, 1.4), this.mat(S.PLAIN_V, S.COMMON + 'varying vec3 vW; void main(){ gl_FragColor=vec4(grade(fogged(vec3(.06)*(uAmb+uSun),vW)),1.); }'));
      post.position.y = -b.tall / 2 - 1.5; m.add(post);
      this.scene.add(m); this.boards.push(m);
    }
  }
  /** The city's name, standing behind the Downtown towers like a hillside sign. */
  setSign(font: string) {
    const tall = this.camera.aspect < 0.8; const lines = tall ? ['Leonida', 'City'] : ['Leonida City'];
    const cv = document.createElement('canvas'); cv.width = 2048; const x = cv.getContext('2d')!; const f = (s: number) => { x.font = `900 extra-expanded ${s}px ${font}`; };
    f(100); const size = (100 * 2000) / Math.max(...lines.map((l) => x.measureText(l).width)); const lh = size * 0.86; cv.height = Math.ceil(lh * lines.length + size * 0.12);
    f(size); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; lines.forEach((l, i) => x.fillText(l, 24, lh * (i + 1) - size * 0.08));
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true;
    const w = tall ? 1420 : 3500, h = (w * cv.height) / cv.width;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mat(
      'varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      S.COMMON + 'varying vec2 vU; varying vec3 vW; uniform sampler2D uT; uniform float uA; void main(){ float a=texture2D(uT,vU).a*uA; if(a<.01) discard; vec3 c=mix(vec3(1.,.985,.95),vec3(1.,.93,.82),uNight); gl_FragColor=vec4(c,a); }',
      { uT: { value: t }, uA: { value: 1 } }, { transparent: true, depthWrite: false }));
    m.position.set(-1950, tall ? 205 + h / 2 : 120 + h / 2, tall ? -160 : -95); m.rotation.y = Math.PI / 2 - 0.05; m.name = 'sign'; m.renderOrder = 2; this.scene.add(m);
  }

  /** Renders one still at the given size without disturbing the visitor's view. */
  photo(v: View, w: number, h: number, withSign = false): HTMLCanvasElement {
    const keep = this.view(), a = this.camera.aspect, f = this.camera.fov, pr = this.renderer.getPixelRatio(), tw = this.tween; this.tween = null; this.noSign = !withSign;
    this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = 32; this.setView(v);
    const hold = this.onFrame; this.onFrame = undefined; this.last = 0; this.shadowKey = ''; this.frame(performance.now());
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.drawImage(this.renderer.domElement, 0, 0, w, h);
    this.onFrame = hold; this.noSign = false; this.camera.aspect = a; this.camera.fov = f; this.renderer.setPixelRatio(pr); this.resize(); this.setView(keep); this.tween = tw; this.last = 0; return c;
  }
  boardAt(px: number, py: number): Board | null {
    this.ray.setFromCamera(this.ndc(px, py), this.camera);
    return (this.ray.intersectObjects(this.boards, false)[0]?.object.userData.board as Board) ?? null;
  }

  setLabels(list: Label[]) {
    this.labelRoot.replaceChildren();
    this.labels = list.map((l) => {
      const el = document.createElement('span'); el.className = `lbl lbl-${l.kind}`; el.textContent = l.text; el.style.opacity = '0'; this.labelRoot.appendChild(el);
      return { l, el, w: l.text.length * (l.kind === 'district' ? 11 : 9) + 14 };
    });
  }

  private placeLabels() {
    const W = this.host.clientWidth, H = this.host.clientHeight; const dist = this.distance(); const taken: [number, number, number, number][] = [];
    const v = new THREE.Vector3();
    for (const q of this.labels) {
      const { l, el } = q; v.set(l.x, l.h ?? this.elevAt(l.x, l.y) + 30, -l.y);
      const d = v.distanceTo(this.camera.position); v.project(this.camera);
      const x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H; const w = Math.min(q.w, W - 24), hh = 22;
      let ok = v.z < 1 && x > w / 2 && x < W - w / 2 && y > 70 && y < H - 60 && dist >= (l.min ?? 0) && dist <= (l.max ?? 1e9) && d < dist * 2.1 + 900;
      if (ok && l.kind === 'district') ok = !taken.some(([a, b, c, e]) => Math.abs(a - x) < (c + w) / 2 && Math.abs(b - y) < (e + hh) / 2);
      if (ok) { taken.push([x, y, w, hh]); el.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
      el.style.opacity = ok ? '1' : '0';
    }
  }

  /* ---------- camera ---------- */
  /** Distance the camera is at, or is on its way to. */
  headed() { return this.tween?.b.dist ?? this.distance(); }
  distance() { return this.camera.position.distanceTo(this.controls.target); }
  view(): View {
    const t = this.controls.target, o = this.camera.position.clone().sub(t), d = o.length();
    return { x: t.x, y: -t.z, dist: d, tilt: (Math.acos(Math.min(1, o.y / d)) * 180) / Math.PI, turn: ((Math.atan2(-o.x, o.z) * 180) / Math.PI + 360) % 360 };
  }
  setView(v: View) {
    const a = (v.tilt * Math.PI) / 180, b = (v.turn * Math.PI) / 180; const t = this.controls.target;
    t.set(v.x, this.elevAt(v.x, v.y), -v.y); const r = Math.max(0.001, Math.sin(a)) * v.dist;
    this.camera.position.set(t.x - Math.sin(b) * r, t.y + Math.cos(a) * v.dist, t.z + Math.cos(b) * r); this.camera.lookAt(t);
  }
  /** Back to the opening view over Ocean Beach. */
  reset(ms = 2400) { this.flyTo(this.camera.aspect < 0.8 ? VIEWS.arriveTall : VIEWS.arrive, ms); }
  flyTo(to: Partial<View>, ms = 1800, done?: () => void) {
    const a = this.view(); const b = { ...a, ...to }; let dt = b.turn - a.turn; dt = ((dt + 540) % 360) - 180; b.turn = a.turn + dt;
    if (prefersStill() || ms === 0) { this.setView(b); done?.(); return; }
    this.tween = { a, b, t: 0, ms, done };
  }

  ndc(px: number, py: number) { return new THREE.Vector2((px / this.host.clientWidth) * 2 - 1, -(py / this.host.clientHeight) * 2 + 1); }
  groundAt(px: number, py: number) {
    this.ray.setFromCamera(this.ndc(px, py), this.camera); const o = this.ray.ray.origin, d = this.ray.ray.direction; if (d.y >= -0.001) return null;
    let h = 0; let x = 0, y = 0;
    for (let i = 0; i < 6; i++) { const t = (h - o.y) / d.y; x = o.x + d.x * t; y = -(o.z + d.z * t); h = this.elevAt(x, y); }
    return { x, y };
  }
  /** Screen position of a world point, or null when it is off screen. */
  project(x: number, y: number, h: number, out = new THREE.Vector3()) {
    out.set(x, h, -y).project(this.camera); if (out.z > 1) return null;
    return { x: (out.x * 0.5 + 0.5) * this.host.clientWidth, y: (-out.y * 0.5 + 0.5) * this.host.clientHeight };
  }

  /* ---------- frame ---------- */
  private shadows(sd: THREE.Vector3, night: number) {
    const dist = this.distance(); const on = !!this.buildMesh && dist < 9000 && night < 0.7; this.u.uShadowOn.value = on ? 1 : 0; if (!on) return;
    const t = this.controls.target; const r = Math.min(3600, Math.max(500, dist * 0.95));
    const key = [Math.round(t.x / (r * 0.06)), Math.round(t.z / (r * 0.06)), Math.round(Math.log2(r) * 5), Math.round(sd.x * 220), Math.round(sd.y * 220)].join();
    if (key === this.shadowKey) return; this.shadowKey = key;
    const f = new THREE.Vector3().subVectors(t, this.camera.position).setY(0).normalize().multiplyScalar(r * 0.35);
    const c = this.shadowCam; c.left = c.bottom = -r; c.right = c.top = r; c.near = 100; c.far = 12000;
    c.position.copy(t).add(f).addScaledVector(sd, 6000); c.lookAt(t.clone().add(f)); c.updateProjectionMatrix(); c.updateMatrixWorld();
    (this.u.uShadowMat.value as THREE.Matrix4).multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const vis = this.scene.children.map((o) => o.visible); this.scene.children.forEach((o) => (o.visible = o === this.buildMesh));
    this.scene.overrideMaterial = this.depthMat; this.renderer.setRenderTarget(this.shadowRT); this.renderer.clear(); this.renderer.render(this.scene, c);
    this.renderer.setRenderTarget(null); this.scene.overrideMaterial = null; this.scene.children.forEach((o, i) => (o.visible = vis[i]));
  }

  frame = (now = performance.now()) => {
    const dt = Math.min(0.1, (now - (this.last || now)) / 1000); this.last = now;
    if (this.tween) {
      const w = this.tween; w.t += dt * 1000; const p = Math.min(1, w.t / w.ms), e = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
      const l = (a: number, b: number) => a + (b - a) * e;
      const far = Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y); const arc = 1 + Math.min(1.2, far / 6000) * Math.sin(Math.PI * e);
      this.setView({ x: l(w.a.x, w.b.x), y: l(w.a.y, w.b.y), dist: Math.exp(l(Math.log(w.a.dist), Math.log(w.b.dist))) * arc, tilt: l(w.a.tilt, w.b.tilt), turn: l(w.a.turn, w.b.turn) });
      if (p >= 1) { this.tween = null; w.done?.(); }
    } else {
      if (this.drift && !prefersStill() && this.buildMesh) { const v = this.view(); v.turn += dt * this.drift; this.setView(v); }
      this.controls.update();
    }
    const t = this.controls.target; t.x = Math.max(-9000, Math.min(4200, t.x)); t.z = Math.max(-9300, Math.min(9200, t.z));
    const dist = this.distance(); this.camera.near = Math.max(4, dist * 0.02); this.camera.far = 130000; this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld();
    const min = this.minutes ?? leonidaMinutes(); const s = skyAt(min), sd = sunDir(min); const U = this.u;
    U.uTop.value.set(...s.top); U.uHorizon.value.set(...s.horizon); U.uSun.value.set(...s.sun); U.uAmb.value.set(...s.ambient); U.uBounce.value.set(...s.ground);
    U.uSunDir.value.set(...sd); U.uNight.value = s.night; U.uHour.value = min / 60; U.uTime.value = ((now - this.t0) / 1000) % 3600; U.uDist.value = dist;
    U.uFog.value = 0.000062 / Math.max(1, dist / 3800);
    const sky = this.scene.getObjectByName('sky'); sky?.position.copy(this.camera.position);
    if (this.cars) { this.cars.mesh.visible = dist < 3800; this.cars.lights.visible = s.night > 0.04; if (this.cars.mesh.visible || this.cars.lights.visible) this.moveCars(prefersStill() ? 0 : dt); }
    const sg = this.scene.getObjectByName('sign') as THREE.Mesh | undefined;
    if (sg) { const p = this.camera.position; const face = Math.cos((this.view().turn - 267) * (Math.PI / 180)); const a = Math.max(0, Math.min(1, (p.x - 900) / 700)) * Math.max(0, Math.min(1, (face - 0.72) / 0.16)) * Math.max(0, Math.min(1, (3600 - dist) / 1200)); (sg.material as THREE.ShaderMaterial).uniforms.uA.value = a; sg.visible = a > 0.01 && !this.noSign; }
    const pm = this.scene.getObjectByName('palms'); if (pm) pm.visible = dist < 4200;
    if (this.dots) (this.dots.material as THREE.ShaderMaterial).uniforms.uSize.value = this.dpr * this.dotSize(dist);
    if (this.dots) (this.dots.material as THREE.ShaderMaterial).uniforms.uBig.value = Math.max(0, Math.min(1, (this.dotSize(dist) - 13) / 4));
    this.shadows(U.uSunDir.value, s.night);
    this.renderer.render(this.scene, this.camera);
    this.placeLabels(); this.onFrame?.(this);
    /* drop resolution on machines that cannot keep up */
    if (dt > 0.034 && dt < 0.1) this.slow++; else this.slow = Math.max(0, this.slow - 0.5);
    if (this.slow > 50 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.35); this.renderer.setPixelRatio(this.dpr); this.resize(); this.slow = 0; }
  };
  start() { if (this.raf || this.dead) return; this.last = 0; const loop = (n: number) => { this.raf = requestAnimationFrame(loop); this.frame(n); }; this.raf = requestAnimationFrame(loop); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  dispose() {
    this.dead = true; this.stop(); removeEventListener('resize', this.resize); document.removeEventListener('visibilitychange', this.vis); this.controls.dispose();
    this.scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); }); this.shadowRT.dispose(); this.renderer.dispose(); this.renderer.domElement.remove();
  }
}
