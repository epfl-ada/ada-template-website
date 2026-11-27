/* =========================================================
   Less is more — 3D world (Three.js)
   A single fixed WebGL canvas behind the story. The camera flies
   between three "zones" as the reader scrolls:
     HERO  · a virus surrounded by antibodies
     BLOOD · red cells + PBMCs, then a dive into one T cell
     CITE  · a patch of cell membrane where barcoded antibodies bind
   Every object is generated procedurally (noise-displaced meshes),
   so there are no image assets. All visuals are illustrative.
   ========================================================= */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const canvas = document.getElementById('world');
if (canvas && document.documentElement.classList.contains('has-3d')) main();

function main() {
  const V2 = THREE.Vector2, V3 = THREE.Vector3;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 900px)').matches;
  const clamp = THREE.MathUtils.clamp;
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInOut = (t) => t * t * (3 - 2 * t);

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = rng(7);
  const rr = (a, b) => a + (b - a) * rand();

  // ---------------------------------------------------------
  // Procedural geometry helpers
  // ---------------------------------------------------------
  const perlin = new ImprovedNoise();
  const fbm = (x, y, z) => 0.62 * perlin.noise(x, y, z) + 0.28 * perlin.noise(x * 2.17 + 5.3, y * 2.17, z * 2.17) + 0.1 * perlin.noise(x * 4.7, y * 4.7 + 1.7, z * 4.7);

  /** Keep only positions and weld duplicates so displacement stays watertight. */
  function weld(geo) {
    const g = geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    return mergeVertices(g, 1e-4);
  }

  /** Displace along normals with fractal noise and bake a crevice tint into vertex colours. */
  function roughen(geo, { amp, freq, fine = 0, fineFreq = 1, seed = 0, tone = 0.4, ridge = false }) {
    geo.computeVertexNormals();
    const p = geo.attributes.position, n = geo.attributes.normal, N = p.count;
    const col = new Float32Array(N * 3), tot = amp + fine || 1;
    for (let i = 0; i < N; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      let d = fbm(x * freq + seed, y * freq - seed, z * freq) * amp;
      if (fine) {
        let f = perlin.noise(x * fineFreq + seed * 3, y * fineFreq, z * fineFreq - seed);
        if (ridge) f = 0.5 - Math.abs(f) * 1.6;
        d += f * fine;
      }
      p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
      const c = clamp(0.84 + (d / tot) * tone, 0.35, 1.08);
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = c;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    return geo;
  }

  /** Capsule as a lathe so the straight part has enough rings to be displaced. */
  function capsule(r, len, radial = 28) {
    const pts = [], n = 10;
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI / 2; pts.push(new V2(i === 0 ? 0 : Math.cos(a) * r, -len / 2 + Math.sin(a) * r)); }
    const m = Math.max(2, Math.ceil(len / (r * 0.3)));
    for (let i = 1; i < m; i++) pts.push(new V2(r, -len / 2 + (len * i) / m));
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; pts.push(new V2(i === n ? 0 : Math.cos(a) * r, len / 2 + Math.sin(a) * r)); }
    return weld(new THREE.LatheGeometry(pts, radial));
  }

  // Antibody (IgG) — junction at origin, Fc stem along +y, two Fab arms pointing down.
  const AB = { armLen: 1.9, armR: 0.3, stemLen: 1.7, stemR: 0.34, angle: 0.62 };
  AB.tip = AB.armLen + 0.05 + AB.armR;            // distance from junction to an arm tip
  AB.stemTop = AB.stemLen + 0.1 + AB.stemR;       // distance from junction to the stem tip
  function antibodyGeo() {
    const stem = capsule(AB.stemR, AB.stemLen); stem.translate(0, AB.stemLen / 2 + 0.1, 0);
    const a1 = capsule(AB.armR, AB.armLen); a1.translate(0, -AB.armLen / 2 - 0.05, 0); a1.rotateZ(AB.angle);
    const a2 = capsule(AB.armR, AB.armLen); a2.translate(0, -AB.armLen / 2 - 0.05, 0); a2.rotateZ(-AB.angle);
    const hinge = weld(new THREE.IcosahedronGeometry(0.43, 6));
    return roughen(mergeGeometries([stem, a1, a2, hinge]), { amp: 0.07, freq: 2.6, fine: 0.03, fineFreq: 9, tone: 0.55 });
  }

  function virusBodyGeo(r) {
    return roughen(weld(new THREE.IcosahedronGeometry(r, small ? 34 : 56)), { amp: 0.11, freq: 1.25, fine: 0.045, fineFreq: 6.5, tone: 0.5 });
  }

  function spikeGeo() {
    const pts = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new V2(0.17 - 0.08 * t + 0.02 * Math.sin(t * 9), -0.2 + t * 1.25)); }
    const parts = [weld(new THREE.LatheGeometry(pts, 14))];
    const crown = [[0, 1.25, 0, 0.25], [0.21, 1.11, 0.08, 0.18], [-0.19, 1.13, 0.1, 0.18], [0.02, 1.12, -0.21, 0.18], [0.03, 1.44, 0.05, 0.15]];
    for (const [x, y, z, r] of crown) { const s = weld(new THREE.IcosahedronGeometry(r, 5)); s.translate(x, y, z); parts.push(s); }
    return roughen(mergeGeometries(parts), { amp: 0.035, freq: 5, fine: 0.022, fineFreq: 14, tone: 0.7 });
  }

  // Red blood cell: biconcave disc (Evans–Fung profile), lathed bottom → top.
  function rbcGeo() {
    const h = (x) => 0.5 * Math.sqrt(Math.max(0, 1 - x * x)) * (0.207 + 2.003 * x * x - 1.123 * x ** 4);
    const pts = [], N = 30;
    for (let i = 0; i <= N; i++) { const x = Math.sin((i / N) * Math.PI / 2); pts.push(new V2(x, -h(x) - 0.03)); }
    for (let i = N - 1; i >= 0; i--) { const x = Math.sin((i / N) * Math.PI / 2); pts.push(new V2(x, h(x) + 0.03)); }
    return roughen(weld(new THREE.LatheGeometry(pts, 48)), { amp: 0.012, freq: 3, fine: 0.006, fineFreq: 10, tone: 0.6 });
  }

  function proteinGeo() {
    const pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new V2(0.12 - 0.04 * t, -0.3 + t * 1.5)); }
    const head = weld(new THREE.IcosahedronGeometry(0.42, 5)); head.translate(0, 1.55, 0);
    return roughen(mergeGeometries([weld(new THREE.LatheGeometry(pts, 10)), head]), { amp: 0.05, freq: 3, fine: 0.02, fineFreq: 9, tone: 0.6 });
  }
  const PROTEIN_TOP = 1.93;

  // DNA barcode: a short double helix with coloured base-pair rungs, growing along +y.
  const BASES = ['#22d3ee', '#a3e635', '#f472b6', '#facc15'];
  const BARCODE_LEN = 3.2;
  function barcodeGeo(seedRand) {
    const R = 0.22, turns = 2.4, parts = [];
    const strand = (phase) => {
      const pts = [];
      for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * turns * Math.PI * 2 + phase; pts.push(new V3(Math.cos(a) * R, t * BARCODE_LEN, Math.sin(a) * R)); }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.045, 6);
    };
    const tint = (geo, hex) => {
      const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
    };
    parts.push(tint(strand(0), '#e6edf2'), tint(strand(Math.PI), '#e6edf2'));
    const rungs = 14, up = new V3(0, 1, 0);
    for (let k = 0; k < rungs; k++) {
      const t = (k + 0.5) / rungs, a = t * turns * Math.PI * 2;
      const p1 = new V3(Math.cos(a) * R, t * BARCODE_LEN, Math.sin(a) * R), p2 = new V3(-p1.x, p1.y, -p1.z);
      const cyl = new THREE.CylinderGeometry(0.05, 0.05, p1.distanceTo(p2), 6);
      const q = new THREE.Quaternion().setFromUnitVectors(up, p2.clone().sub(p1).normalize());
      cyl.applyMatrix4(new THREE.Matrix4().compose(p1.clone().add(p2).multiplyScalar(0.5), q, new V3(1, 1, 1)));
      parts.push(tint(cyl, BASES[Math.floor(seedRand() * 4)]));
    }
    return mergeGeometries(parts);
  }

  function bioMat(color, o = {}) {
    const c = new THREE.Color(color);
    return new THREE.MeshPhysicalMaterial({
      color: c, vertexColors: true, roughness: o.rough ?? 0.62, metalness: 0,
      sheen: 1, sheenRoughness: 0.5, sheenColor: c.clone().lerp(new THREE.Color('#ffffff'), 0.5),
      clearcoat: o.coat ?? 0.15, clearcoatRoughness: 0.6,
      transparent: !!o.transparent,
    });
  }

  function backgroundTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(256, 236, 8, 256, 256, 380);
    gr.addColorStop(0, '#87a6ae'); gr.addColorStop(0.42, '#466872'); gr.addColorStop(1, '#0b171c');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    const r = rng(3);
    for (let i = 0; i < 46; i++) {           // soft mottled "tissue" clouds
      const x = r() * 512, y = r() * 512, rad = 30 + r() * 110, light = r() > 0.5;
      const b = g.createRadialGradient(x, y, 0, x, y, rad);
      b.addColorStop(0, light ? 'rgba(210,235,240,0.07)' : 'rgba(5,15,20,0.12)'); b.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = b; g.fillRect(0, 0, 512, 512);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  // ---------------------------------------------------------
  // Renderer, scene, post-processing
  // ---------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  scene.background = backgroundTexture();
  scene.fog = new THREE.Fog('#34525b', 24, 82);
  const FOG = scene.fog.color.clone(), PLASMA = new THREE.Color('#d9ac48');
  const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.3, 220);
  camera.position.set(0, 0.5, 22);

  scene.add(new THREE.HemisphereLight('#d6eef5', '#2a2230', 1.35));
  const key = new THREE.DirectionalLight('#fff3ea', 2.4); key.position.set(6, 9, 12); scene.add(key);
  const rim = new THREE.DirectionalLight('#a8dcff', 3.0); rim.position.set(-8, 4, -12); scene.add(rim);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bokeh = new BokehPass(scene, camera, { focus: 17, aperture: 0.001, maxblur: 0.012 });
  composer.addPass(bokeh);
  composer.addPass(new OutputPass());

  const G = { antibody: antibodyGeo() };

  // ---------------------------------------------------------
  // ZONE 1 · HERO — virus + antibody swarm
  // ---------------------------------------------------------
  const HZ = new V3(0, 0, 0);
  const heroZone = new THREE.Group(); scene.add(heroZone);
  const virus = new THREE.Group(); heroZone.add(virus);
  const VR = 3;
  virus.add(new THREE.Mesh(virusBodyGeo(VR), bioMat('#e7757c', { rough: 0.72 })));
  const NS = 46;
  const spikes = new THREE.InstancedMesh(spikeGeo(), bioMat('#d02f40', { rough: 0.55 }), NS);
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0);
    for (let i = 0; i < NS; i++) {
      const y = 1 - (2 * (i + 0.5)) / NS, rad = Math.sqrt(1 - y * y), th = i * 2.39996;
      const dir = new V3(Math.cos(th) * rad + rr(-0.08, 0.08), y + rr(-0.08, 0.08), Math.sin(th) * rad + rr(-0.08, 0.08)).normalize();
      q.setFromUnitVectors(up, dir);
      const s = rr(0.85, 1.15);
      m.compose(dir.clone().multiplyScalar(VR * 0.96), q, new V3(s, s * rr(0.9, 1.25), s));
      spikes.setMatrixAt(i, m);
    }
  }
  virus.add(spikes);

  const abPurple = bioMat('#9d82dc');
  const heroAbs = [];
  const NA = small ? 16 : 28;
  for (let i = 0; i < NA; i++) {
    const a = (i / NA) * Math.PI * 2 + rr(-0.2, 0.2), r = rr(6.5, 13);
    const mesh = new THREE.Mesh(G.antibody, abPurple);
    const base = new V3(Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.8, rr(-12, 7));
    mesh.position.copy(base);
    mesh.rotation.set(rr(0, 6.28), rr(0, 6.28), rr(0, 6.28));
    mesh.scale.setScalar(rr(0.9, 1.2));
    heroZone.add(mesh);
    heroAbs.push({ mesh, base, ph: rr(0, 6.28), sp: rr(0.15, 0.35), ax: new V3(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize() });
  }

  // ---------------------------------------------------------
  // ZONE 2 · BLOOD — red cells, PBMCs and the T cell we follow
  // ---------------------------------------------------------
  const BZ = new V3(0, 0, -120);
  const bloodZone = new THREE.Group(); bloodZone.position.copy(BZ); scene.add(bloodZone);
  const TYPES = [
    { k: 'T cells', c: '#60a5fa', p: 0.45, s: [0.85, 1.0] },
    { k: 'Monocytes', c: '#34d399', p: 0.2, s: [1.2, 1.45] },
    { k: 'NK cells', c: '#fbbf24', p: 0.12, s: [0.9, 1.1] },
    { k: 'B cells', c: '#f472b6', p: 0.13, s: [0.85, 1.0] },
    { k: 'Dendritic cells', c: '#c084fc', p: 0.1, s: [1.05, 1.3] },
  ];
  const pickType = () => { let u = rand(), acc = 0; for (const t of TYPES) { acc += t.p; if (u <= acc) return t; } return TYPES[0]; };
  const GREY = new THREE.Color('#cdd6db');
  const wbcGeo = roughen(weld(new THREE.IcosahedronGeometry(1, small ? 14 : 22)), { amp: 0.08, freq: 1.5, fine: 0.03, fineFreq: 5.5, tone: 0.45 });
  const placed = [{ p: new V3(), r: 3.2 }];
  const freeSpot = (r, box) => {
    for (let tries = 0; tries < 60; tries++) {
      const p = new V3(rr(-box[0], box[0]), rr(-box[1], box[1]), rr(-box[2], box[2]));
      if (placed.every((o) => o.p.distanceTo(p) > o.r + r)) { placed.push({ p, r }); return p; }
    }
    return null;
  };
  const wbcs = [];
  for (let i = 0; i < (small ? 40 : 64); i++) {
    const t = pickType(), s = rr(t.s[0], t.s[1]), p = freeSpot(s * 1.1, [15, 9, 9]);
    if (!p) continue;
    const mat = bioMat(GREY);
    const mesh = new THREE.Mesh(wbcGeo, mat);
    mesh.position.copy(p); mesh.scale.set(s * rr(0.95, 1.08), s * rr(0.92, 1.05), s);
    mesh.rotation.set(rr(0, 6.28), rr(0, 6.28), 0);
    bloodZone.add(mesh);
    wbcs.push({ mesh, mat, type: new THREE.Color(t.c), base: p.clone(), ph: rr(0, 6.28) });
  }
  // the T cell we zoom into
  const heroCellMat = bioMat(GREY);
  const heroGeo = roughen(weld(new THREE.IcosahedronGeometry(1, small ? 40 : 64)), { amp: 0.06, freq: 1.4, fine: 0.022, fineFreq: 10, tone: 0.5 });
  const heroCell = new THREE.Mesh(heroGeo, heroCellMat);
  heroCell.scale.setScalar(1.25);
  bloodZone.add(heroCell);
  wbcs.push({ mesh: heroCell, mat: heroCellMat, type: new THREE.Color(TYPES[0].c), base: new V3(), ph: 0, hero: true });
  // surface proteins: tiny stalk + head, rooted on random surface vertices along the local normal
  const NSP = small ? 260 : 520;
  const speckGeo = proteinGeo(); speckGeo.scale(0.055, 0.04, 0.055);
  const specks = new THREE.InstancedMesh(speckGeo, new THREE.MeshStandardMaterial({ roughness: 0.55 }), NSP);
  const speckPos = [], speckQ = [], speckS = [];
  {
    const pal = ['#60a5fa', '#38bdf8', '#a78bfa', '#34d399', '#f59e0b', '#f472b6', '#fb7185', '#fb923c'];
    const P = heroGeo.attributes.position, Nn = heroGeo.attributes.normal, sr = rng(17);
    for (let i = 0; i < NSP; i++) {
      const k = Math.floor(sr() * P.count);
      const n = new V3(Nn.getX(k), Nn.getY(k), Nn.getZ(k)).normalize();
      speckPos.push(new V3(P.getX(k), P.getY(k), P.getZ(k)).addScaledVector(n, -0.012));
      speckQ.push(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), n));
      speckS.push(0.7 + sr() * 0.6);
      specks.setColorAt(i, new THREE.Color(pal[Math.floor(sr() * pal.length)]));
    }
  }
  heroCell.add(specks);

  // ---------------------------------------------------------
  // The blood tube (in front of the cell field): plasma / buffy coat / red cells
  // ---------------------------------------------------------
  const TP = BZ.clone().add(new V3(0, 0, 36));
  const TUBE = { r: 1.6, bottom: -4.2, top: 3.4, rbcTop: -0.55, buffyTop: -0.3, plasmaTop: 2.5 };
  const tube = new THREE.Group(); tube.position.copy(TP); scene.add(tube);
  {
    const lathe = (r, y0, y1, seg = 64) => {          // rounded-bottom column from y0 to y1
      const pts = [];
      for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI / 2; pts.push(new V2(i === 0 ? 0 : Math.cos(a) * r, y0 + r + Math.sin(a) * r)); }
      pts.push(new V2(r, y1), new V2(0, y1));
      return new THREE.LatheGeometry(pts, seg);
    };
    const inner = TUBE.r - 0.1;
    const layer = (y0, y1, mat) => { const g = new THREE.CylinderGeometry(inner, inner, y1 - y0, 64); g.translate(0, (y0 + y1) / 2, 0); return new THREE.Mesh(g, mat); };
    // red-cell column, built bottom-anchored at y=0 and full height (whole blood); scaled down as it "centrifuges"
    const rbcFull = TUBE.plasmaTop - (TUBE.bottom + 0.1);
    const rbcCol = new THREE.Mesh(lathe(inner, 0, rbcFull),
      new THREE.MeshPhysicalMaterial({ color: '#6e0b16', roughness: 0.32, clearcoat: 0.6, sheen: 0.6, sheenColor: new THREE.Color('#ff6b6b') }));
    rbcCol.position.y = TUBE.bottom + 0.1; tube.add(rbcCol);
    const buffy = layer(TUBE.rbcTop, TUBE.buffyTop, new THREE.MeshPhysicalMaterial({ color: '#f1ebdd', roughness: 0.7, sheen: 1, sheenColor: new THREE.Color('#ffffff') }));
    const plasma = layer(TUBE.buffyTop, TUBE.plasmaTop, new THREE.MeshPhysicalMaterial({ color: '#e0a521', roughness: 0.2, transparent: true, opacity: 0.85, clearcoat: 0.4 }));
    plasma.scale.set(0.985, 1, 0.985); tube.add(buffy, plasma);
    tube.userData = { rbcCol, rbcFull, buffy, plasma };
    const glass = new THREE.Mesh(lathe(TUBE.r, TUBE.bottom, TUBE.top),
      new THREE.MeshPhysicalMaterial({ color: '#e6f3f7', roughness: 0.06, transparent: true, opacity: 0.12, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }));
    glass.renderOrder = 2; tube.add(glass);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(TUBE.r + 0.18, TUBE.r + 0.18, 1.3, 64), new THREE.MeshPhysicalMaterial({ color: '#7b5cc4', roughness: 0.45, clearcoat: 0.5 }));
    cap.position.y = TUBE.top + 0.5; tube.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(TUBE.r + 0.18, 0.06, 12, 64), cap.material);
    ring.rotation.x = Math.PI / 2; ring.position.y = TUBE.top + 1.15; tube.add(ring);
  }
  const buffyY = (TUBE.rbcTop + TUBE.buffyTop) / 2;
  const rbcMat = bioMat('#b8232f', { rough: 0.42, coat: 0.35 });
  const rbcG = rbcGeo();
  const rbcs = [];
  for (let i = 0; i < (small ? 60 : 110); i++) {
    const p = freeSpot(1.25, [17, 10, 10]);
    if (!p) continue;
    const mesh = new THREE.Mesh(rbcG, rbcMat);
    mesh.position.copy(p); mesh.scale.setScalar(rr(1.15, 1.35));
    mesh.rotation.set(rr(0, 6.28), rr(0, 6.28), rr(0, 6.28));
    bloodZone.add(mesh);
    rbcs.push({ mesh, base: p.clone(), k: rand(), spin: new V3(rr(-0.3, 0.3), rr(-0.3, 0.3), rr(-0.3, 0.3)) });
  }

  // ---------------------------------------------------------
  // ZONE 3 · CITE-seq — membrane patch, proteins, barcoded antibodies
  // ---------------------------------------------------------
  const CZ = new V3(0, 0, -260);
  const citeZone = new THREE.Group(); citeZone.position.copy(CZ); scene.add(citeZone);
  const RM = 42, surfY = (x, z) => -(x * x + z * z) / (2 * RM);
  {
    const mem = new THREE.PlaneGeometry(84, 60, small ? 150 : 240, small ? 110 : 170);
    mem.rotateX(-Math.PI / 2);
    const p = mem.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, surfY(p.getX(i), p.getZ(i)));
    const memG = roughen(weld(mem), { amp: 0.14, freq: 0.32, fine: 0.05, fineFreq: 2.6, tone: 0.6 });
    citeZone.add(new THREE.Mesh(memG, bioMat('#7fa3cc', { rough: 0.78 })));
  }

  const protG = proteinGeo();
  const MARKERS = [
    { id: 'CD3', c: '#60a5fa', v: 0.95, desc: 'Part of the T-cell receptor complex. Marks all T cells.' },
    { id: 'CD4', c: '#38bdf8', v: 0.8, desc: 'Defines helper T cells; low levels on monocytes.' },
    { id: 'CD45RA', c: '#a78bfa', v: 0.55, desc: 'Isoform of CD45 typical of naive T cells.' },
    { id: 'CD27', c: '#34d399', v: 0.5, desc: 'Co-stimulatory receptor on naive and memory T cells.' },
    { id: 'CD38', c: '#f59e0b', v: 0.6, desc: 'Activation marker on lymphocytes.' },
    { id: 'HLA-DR', c: '#f472b6', v: 0.35, desc: 'MHC class II. On B cells, monocytes, dendritic cells and activated T cells.' },
    { id: 'CD69', c: '#fb7185', v: 0.3, desc: 'Early activation marker.' },
    { id: 'PD-1', c: '#fb923c', v: 0.25, desc: 'Inhibitory receptor (CD279) on activated or exhausted T cells.' },
  ];
  const UNBOUND = [
    { id: 'CD14', c: '#2dd4bf', desc: 'Marks classical monocytes. Absent from T cells, so its antibody finds nothing to bind.' },
    { id: 'CD19', c: '#e879f9', desc: 'Marks B cells. Absent here.' },
    { id: 'CD56', c: '#facc15', desc: 'Marks NK cells. Absent here.' },
    { id: 'CD16', c: '#c4b5fd', desc: 'Marks NK cells and non-classical monocytes. Absent here.' },
  ];
  const ABS = 0.62; // antibody scale in this zone
  const zOff = [0.9, -1.1, 1.4, -0.5, 1.0, -1.3, 1.2, -0.3];
  const bcRand = rng(5);
  const purple = new THREE.Color('#8a68c4');
  const barcodeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.12 });
  MARKERS.forEach((m, i) => {
    const x = -7 + (14 * i) / (MARKERS.length - 1), z = zOff[i], y = surfY(x, z) - 0.05;
    const prot = new THREE.Mesh(protG, bioMat(m.c, { rough: 0.5 }));
    prot.position.set(x, y, z); citeZone.add(prot);
    m.head = new V3(x, y + PROTEIN_TOP, z);

    const mat = bioMat(purple.clone().lerp(new THREE.Color(m.c), 0.72), { transparent: true });
    const ab = new THREE.Group();
    ab.add(new THREE.Mesh(G.antibody, mat));
    ab.rotation.set(0, rr(-0.9, 0.9), -AB.angle, 'YXZ');   // one Fab arm points straight down
    ab.scale.setScalar(ABS);
    m.bound = m.head.clone().add(new V3(0, AB.tip * ABS - 0.14, 0));
    m.start = m.bound.clone().add(new V3(rr(-3, 3), rr(9, 12), rr(-2, 2)));
    ab.position.copy(m.start); ab.visible = false;
    const bc = new THREE.Mesh(barcodeGeo(bcRand), barcodeMat);
    bc.position.set(0, AB.stemTop - 0.1, 0); bc.rotation.z = AB.angle; bc.scale.set(1, 0.001, 1);
    ab.add(bc);
    citeZone.add(ab);
    Object.assign(m, { ab, mat, bc, bind: { v: 0, target: 0, wait: 0 }, grow: { v: 0, target: 0, wait: 0 } });
  });
  UNBOUND.forEach((u, i) => {
    const mat = bioMat(purple.clone().lerp(new THREE.Color(u.c), 0.72), { transparent: true });
    const ab = new THREE.Group(); ab.add(new THREE.Mesh(G.antibody, mat));
    ab.scale.setScalar(ABS);
    u.base = new V3(-6 + i * 4 + rr(-0.6, 0.6), rr(3.6, 4.5), rr(0.5, 2.8));
    ab.rotation.set(rr(0, 6.28), rr(0, 6.28), rr(0, 6.28));
    ab.visible = false; citeZone.add(ab);
    Object.assign(u, { ab, mat, show: { v: 0, target: 0, wait: 0 }, ph: rr(0, 6.28) });
  });
  { // decorative unlabeled proteins
    const n = small ? 80 : 150;
    const deco = new THREE.InstancedMesh(protG, bioMat('#b2c2ce', { rough: 0.6 }), n);
    const m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion();
    let k = 0;
    for (let tries = 0; k < n && tries < n * 20; tries++) {
      const x = rr(-26, 26), z = rr(-18, 9);
      if (MARKERS.some((mk) => Math.hypot(mk.head.x - x, mk.head.z - z) < 1.4)) continue;
      e.set(z / RM + rr(-0.15, 0.15), rr(0, 6.28), -x / RM + rr(-0.15, 0.15), 'YXZ');
      const s = rr(0.6, 1.05);
      m.compose(new V3(x, surfY(x, z) - 0.1, z), q.setFromEuler(e), new V3(s, s * rr(0.7, 1.15), s));
      deco.setMatrixAt(k++, m);
    }
    deco.count = k;
    citeZone.add(deco);
  }

  // ---------------------------------------------------------
  // HTML overlays: labels, tooltip, legend, chart
  // ---------------------------------------------------------
  const layer = document.getElementById('labels3d');
  const tip = document.createElement('div'); tip.className = 'tooltip tooltip--3d'; layer.appendChild(tip);
  const labels = [];
  function addLabel(text, color, cls, getPos, desc) {
    const el = document.createElement('div');
    el.className = 'l3d ' + cls; el.textContent = text; el.style.setProperty('--c', color);
    layer.appendChild(el);
    if (desc) {
      el.addEventListener('pointerenter', (ev) => { tip.innerHTML = `<b style="color:${color}">${text}</b>${desc}`; tip.classList.add('is-visible'); moveTip(ev); });
      el.addEventListener('pointermove', moveTip);
      el.addEventListener('pointerleave', () => tip.classList.remove('is-visible'));
    }
    const L = { el, getPos, on: false }; labels.push(L); return L;
  }
  function moveTip(ev) {
    tip.style.left = Math.min(innerWidth - 280, ev.clientX + 14) + 'px';
    tip.style.top = ev.clientY + 14 + 'px';
  }
  const tmp = new V3();
  MARKERS.forEach((m) => { m.label = addLabel(m.id, m.c, 'l3d--marker', () => tmp.copy(m.head).add(CZ).setY(m.head.y + CZ.y + 0.3), m.desc); });
  UNBOUND.forEach((u) => { u.label = addLabel(u.id, u.c, 'l3d--free', () => u.ab.getWorldPosition(tmp).add(new V3(0, 1.4, 0)), u.desc); });
  const calloutM = MARKERS[3];
  const callout = addLabel('DNA barcode · unique sequence per antibody', '#ffffff', 'l3d--callout',
    () => calloutM.bc.localToWorld(tmp.set(0, BARCODE_LEN * 0.95, 0)));

  const tubeLabels = [
    ['Plasma', '#f2d27a', (TUBE.buffyTop + TUBE.plasmaTop) / 2],
    ['PBMCs (buffy coat)', '#ffffff', buffyY],
    ['Red blood cells', '#fb7185', (TUBE.bottom + TUBE.rbcTop) / 2],
  ].map(([txt, c, y]) => addLabel(txt, c, 'l3d--tube', () => tmp.set(TP.x + TUBE.r + 1.5, TP.y + y + 0.25, TP.z)));
  const veil = document.getElementById('plasma-veil');
  const bStep0 = document.querySelector('#ch-blood [data-step="0"]'), bStep1 = document.querySelector('#ch-blood [data-step="1"]');
  /** 0 → 1 while the reader scrolls from the tube step to the first cell step: drives the dive into the tube. */
  function tubeT() {
    if (!bStep0 || !bStep1) return 1;
    const c = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
    const a = c(bStep0), b = c(bStep1);
    return clamp((innerHeight / 2 - a) / Math.max(1, b - a), 0, 1);
  }
  const legend = document.getElementById('blood-legend');
  if (legend) legend.innerHTML = TYPES.map((t) => `<span><i style="background:${t.c}"></i>${t.k}</span>`).join('');

  const citeStage = document.querySelector('#ch-citeseq .scrolly__stage');
  const chart = document.createElement('div');
  chart.className = 'chart3d';
  const all = MARKERS.map((m) => ({ id: m.id, c: m.c, v: m.v })).concat(UNBOUND.map((u) => ({ id: u.id, c: u.c, v: 0.02 })));
  chart.innerHTML = `<div class="chart3d__head"><strong>Barcode counts for this cell</strong><span>12 of 192 antibodies shown · illustrative</span></div>
    <div class="chart3d__bars">${all.map((d, i) => `<div class="chart3d__col"><i style="--h:${d.v};--c:${d.c};--d:${i * 60}ms"></i><span>${d.id}</span></div>`).join('')}</div>`;
  citeStage && citeStage.appendChild(chart);

  // ---------------------------------------------------------
  // Story state (sections + step events from story.js)
  // ---------------------------------------------------------
  const steps = { patient: -1, blood: -1, citeseq: -1, data: -1 };
  let current = 'hero';
  document.addEventListener('story:step', (e) => {
    const { chapter, step } = e.detail;
    const prev = steps[chapter];
    steps[chapter] = step;
    if (chapter === 'citeseq') onCiteStep(step, prev);
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) current = e.target.dataset.chapter || e.target.id; });
  }, { rootMargin: '-50% 0px -50% 0px' });
  document.querySelectorAll('#hero, .chapter, #outro').forEach((s) => io.observe(s));

  function setAnim(a, target, wait) { if (a.target !== target) { a.target = target; a.wait = target > a.v ? wait : 0; } }
  function onCiteStep(s) {
    MARKERS.forEach((m, i) => {
      setAnim(m.bind, s >= 1 ? 1 : 0, i * 0.11);
      setAnim(m.grow, s >= 2 ? 1 : 0, 0.2 + i * 0.09);
    });
    UNBOUND.forEach((u, i) => setAnim(u.show, s === 1 ? 1 : 0, 0.35 + i * 0.15));
  }
  function stepAnim(a, dt, k = 2.6) {
    if (a.wait > 0) { a.wait -= dt; return; }
    a.v = reduceMotion ? a.target : damp(a.v, a.target, k, dt);
  }

  // Camera keyframes per section/step.
  const kf = (pos, tgt, ap, op, shift) => ({ pos, tgt, ap, op, shift });
  function keyframe() {
    switch (current) {
      case 'hero': return kf(new V3(0, 0.5, 22), HZ, 0.0009, 1, 'hero');
      case 'patient': {
        if (steps.patient >= 4 && patientSvg) {
          // 2D tube: centred at (520, 292) in the 800×600 viewBox, 252 units tall
          const m = patientSvg.getScreenCTM();
          if (m && m.d > 0) {
            const px = m.a * 520 + m.e, py = m.d * 292 + m.f, hPx = m.d * 252;
            const worldH = TUBE.top + 1.35 - TUBE.bottom, mid = (TUBE.top + 1.35 + TUBE.bottom) / 2;
            const d = (worldH * innerHeight) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * hPx);
            const tgt = TP.clone().add(new V3(0, mid, 0));
            return Object.assign(kf(tgt.clone().add(new V3(0, 0, d)), tgt, 0.0004, 1, 'point'),
              { sx: px - innerWidth / 2, sy: py - innerHeight / 2, exact: true, noFog: true, still: true });
          }
        }
        return kf(new V3(16, 2, 26), new V3(9.5, 0, 0), 0.0016, 0.32, 'none');
      }
      case 'blood': {
        const s = steps.blood;
        if (s >= 4) return kf(BZ.clone().add(new V3(0, 0.25, 4.9)), BZ, 0.0015, 1, 'stage');
        if (s === 3) return kf(BZ.clone().add(new V3(0, 0, 17)), BZ, 0.0014, 1, 'stage');
        if (s === 2) return kf(BZ.clone().add(new V3(0, 0.5, 20)), BZ, 0.0012, 1, 'stage');
        // scroll-scrubbed dive: tube overview → through the plasma into the buffy coat → among the cells
        const T = tubeT(), e1 = easeInOut(clamp(T / 0.55, 0, 1)), e2 = easeInOut(clamp((T - 0.55) / 0.45, 0, 1));
        const pA = TP.clone().add(new V3(0, 0.4, 19)), pB = TP.clone().add(new V3(0, buffyY, 0.4)), pC = BZ.clone().add(new V3(0, 1, 27));
        const tA = TP.clone().add(new V3(0, -0.2, 0)), tB = TP.clone().add(new V3(0, buffyY, -6)), tC = BZ.clone();
        const pos = T < 0.55 ? pA.lerp(pB, e1) : pB.lerp(pC, e2), tgt = T < 0.55 ? tA.lerp(tB, e1) : tB.lerp(tC, e2);
        return Object.assign(kf(pos, tgt, T < 0.4 ? 0.0012 : 0.001, 1, 'stage'), { tight: true, T });
      }
      case 'citeseq': {
        const s = steps.citeseq;
        if (s >= 3) return kf(CZ.clone().add(new V3(0, 12, 21)), CZ.clone().add(new V3(0, -1.5, 0)), 0.0012, 1, 'stage');
        if (s === 2) return kf(CZ.clone().add(new V3(1.5, 6.6, 12)), CZ.clone().add(new V3(0, 3.2, 0)), 0.0022, 1, 'stage');
        if (s === 1) return kf(CZ.clone().add(new V3(0, 6.2, 14)), CZ.clone().add(new V3(0, 1.8, 0)), 0.0018, 1, 'stage');
        return kf(CZ.clone().add(new V3(0, 5.2, 12.5)), CZ.clone().add(new V3(0, 0.2, 0)), 0.0018, 1, 'stage');
      }
      case 'data': return kf(CZ.clone().add(new V3(-6, 16, 26)), CZ, 0.002, 0.3, 'none');
      case 'compress': return kf(CZ.clone().add(new V3(8, 20, 30)), CZ, 0.002, 0.22, 'none');
      default: return kf(new V3(-12, 4, 30), HZ, 0.0018, 0.26, 'none');
    }
  }
  const patientSvg = document.getElementById('stage-patient');
  const stageFor = { blood: document.querySelector('#ch-blood .scrolly__stage'), citeseq: citeStage };

  // ---------------------------------------------------------
  // Loop
  // ---------------------------------------------------------
  const camPos = camera.position.clone(), camTgt = new V3(), shift = new V2();
  let aperture = 0.0011, opacity = 1, mx = 0, my = 0;
  let rbcGone = 0, colorMix = 0, speckIn = 0, sep = 0;
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new V3(0, 1, 0);
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = reduceMotion ? 0 : now / 1000;
    const K = keyframe();

    // camera
    const kc = reduceMotion ? 50 : K.tight ? 6 : 2.1;
    // portrait screens: back the camera off so the subject still fits horizontally
    const aspect = innerWidth / innerHeight;
    if (aspect < 1 && !K.exact) K.pos = K.tgt.clone().add(K.pos.clone().sub(K.tgt).multiplyScalar(clamp(1.15 / aspect, 1, 2.1)));
    camPos.lerp(K.pos, 1 - Math.exp(-kc * dt));
    camTgt.lerp(K.tgt, 1 - Math.exp(-kc * 1.2 * dt));
    const wob = K.still ? 0.15 : 1;
    camera.position.copy(camPos).add(new V3((Math.sin(t * 0.13) * 0.35 + mx * 1.1) * wob, (Math.cos(t * 0.11) * 0.25 - my * 0.7) * wob, 0));
    camera.lookAt(camTgt);
    aperture = damp(aperture, K.ap, 2, dt);
    opacity = damp(opacity, K.op, reduceMotion ? 50 : 3, dt);
    canvas.style.opacity = opacity.toFixed(3);

    // keep the subject centred on the sticky stage (desktop: right column; mobile: top band)
    let sx = 0, sy = 0;
    if (K.shift === 'point') { sx = K.sx; sy = K.sy; }
    else if (K.shift === 'hero') { if (innerWidth > 900) sx = innerWidth * 0.2; else sy = -innerHeight * 0.12; }
    else if (K.shift === 'stage' && stageFor[current]) {
      const b = stageFor[current].getBoundingClientRect();
      sx = b.left + b.width / 2 - innerWidth / 2; sy = b.top + b.height / 2 - innerHeight / 2;
    }
    shift.x = damp(shift.x, sx, 3, dt); shift.y = damp(shift.y, sy, 3, dt);
    camera.setViewOffset(innerWidth, innerHeight, -shift.x, -shift.y, innerWidth, innerHeight);

    bokeh.uniforms.focus.value = camera.position.distanceTo(camTgt);
    bokeh.uniforms.aperture.value = aperture;

    // zone culling
    heroZone.visible = camera.position.distanceTo(HZ) < 110 && !(current === 'patient' && steps.patient >= 4);
    const T = K.T ?? 1;   // dive progress (1 outside the tube phase)
    const tubeShot = current === 'patient' && steps.patient >= 4;
    bloodZone.visible = camera.position.distanceTo(BZ) < 110 && !tubeShot && (current !== 'blood' || T >= 0.5 || steps.blood >= 2);
    tube.visible = tubeShot || (current === 'blood' && T < 0.56 && steps.blood <= 1);
    // centrifuge: whole blood in chapter 01, separated layers once chapter 02 starts
    sep = damp(sep, current === 'blood' ? 1 : 0, reduceMotion ? 50 : 1.6, dt);
    {
      const u = tube.userData, top = THREE.MathUtils.lerp(TUBE.plasmaTop, TUBE.rbcTop, sep);
      u.rbcCol.scale.y = Math.max(0.01, (top - (TUBE.bottom + 0.1)) / u.rbcFull);
      u.buffy.visible = sep > 0.85;
    }
    const veilA = clamp((T - 0.38) / 0.1, 0, 1) * (1 - clamp((T - 0.6) / 0.3, 0, 1));
    veil.style.opacity = (veilA * 0.92).toFixed(3);
    const emerge = current === 'blood' && T > 0.4 && T < 1 ? clamp((T - 0.55) / 0.45, 0, 1) : 1;
    scene.fog.far = K.noFog ? 400 : 8 + 74 * emerge; scene.fog.near = K.noFog ? 300 : 24 * emerge;
    scene.fog.color.copy(FOG).lerp(PLASMA, 1 - emerge);
    tubeLabels.forEach((L) => (L.on = current === 'blood' && T < 0.18 && steps.blood <= 1));
    citeZone.visible = camera.position.distanceTo(CZ) < 110;

    // hero
    if (heroZone.visible) {
      virus.rotation.y = t * 0.08; virus.rotation.x = Math.sin(t * 0.05) * 0.2;
      for (const a of heroAbs) {
        a.mesh.position.set(a.base.x + Math.sin(t * 0.3 + a.ph) * 0.4, a.base.y + Math.cos(t * 0.25 + a.ph) * 0.5, a.base.z);
        a.mesh.rotateOnAxis(a.ax, a.sp * dt * (reduceMotion ? 0 : 1));
      }
    }

    // blood
    if (bloodZone.visible) {
      const s = steps.blood;
      rbcGone = damp(rbcGone, s >= 2 ? 1 : 0, reduceMotion ? 50 : 0.55, dt);
      colorMix = damp(colorMix, s >= 3 ? 1 : 0, reduceMotion ? 50 : 2.2, dt);
      speckIn = damp(speckIn, s >= 4 ? 1 : 0, reduceMotion ? 50 : 1.8, dt);
      for (const c of rbcs) {
        const f = clamp(rbcGone * 1.7 - c.k * 0.7, 0, 1), fall = f * f;
        c.mesh.position.set(c.base.x, c.base.y - fall * 34 + Math.sin(t * 0.4 + c.k * 9) * 0.3, c.base.z);
        c.mesh.visible = fall < 0.98;
        c.mesh.rotation.x += c.spin.x * dt * (reduceMotion ? 0 : 1); c.mesh.rotation.y += c.spin.y * dt * (reduceMotion ? 0 : 1);
      }
      for (const c of wbcs) {
        c.mat.color.copy(GREY).lerp(c.type, c.hero ? Math.max(colorMix, speckIn) : colorMix);
        if (!c.hero) c.mesh.position.set(c.base.x + Math.sin(t * 0.35 + c.ph) * 0.25, c.base.y + Math.cos(t * 0.3 + c.ph) * 0.25, c.base.z);
        c.mesh.rotation.y += dt * 0.05 * (reduceMotion ? 0 : 1);
      }
      const ss = easeOut(speckIn);
      for (let i = 0; i < NSP; i++) {
        const sc = clamp(ss * 1.6 - (i / NSP) * 0.6, 0, 1) * speckS[i];
        m4.compose(speckPos[i], speckQ[i], new V3(sc, sc, sc)); specks.setMatrixAt(i, m4);
      }
      specks.instanceMatrix.needsUpdate = true;
      specks.visible = ss > 0.01;
      legend && legend.classList.toggle('is-visible', current === 'blood' && s === 3);
    }

    // CITE-seq
    const citeOn = current === 'citeseq';
    if (citeZone.visible) {
      const s = steps.citeseq;
      for (const m of MARKERS) {
        stepAnim(m.bind, dt); stepAnim(m.grow, dt, 2);
        const b = easeOut(m.bind.v);
        m.ab.visible = m.bind.v > 0.01;
        m.ab.position.lerpVectors(m.start, m.bound, b);
        if (m.bind.v < 0.999 && !reduceMotion) m.ab.position.y += Math.sin(t * 2 + m.head.x) * 0.15 * (1 - b);
        m.mat.opacity = clamp(m.bind.v * 3, 0, 1);
        const g = Math.max(0.001, easeOut(m.grow.v));
        m.bc.scale.set(Math.min(1, g * 2), g, Math.min(1, g * 2)); m.bc.visible = g > 0.01;
      }
      for (const u of UNBOUND) {
        stepAnim(u.show, dt, 1.8);
        const v = u.show.v;
        u.ab.visible = v > 0.01;
        u.ab.position.set(u.base.x + Math.sin(t * 0.5 + u.ph) * 0.5, u.base.y + (1 - v) * 8 + Math.cos(t * 0.6 + u.ph) * 0.4, u.base.z);
        u.ab.rotation.x += dt * 0.3 * (reduceMotion ? 0 : 1); u.ab.rotation.z += dt * 0.2 * (reduceMotion ? 0 : 1);
        u.mat.opacity = clamp(v * 2, 0, 1);
      }
      MARKERS.forEach((m) => { m.label.on = citeOn && (s <= 0 || (s === 3 && !small)); });
      UNBOUND.forEach((u) => { u.label.on = citeOn && s === 1 && u.show.v > 0.6; });
      callout.on = citeOn && s === 2 && calloutM.grow.v > 0.7;
      chart.classList.toggle('is-visible', citeOn && s === 3);
    } else {
      labels.forEach((L) => { if (!tubeLabels.includes(L)) L.on = false; });
      chart.classList.remove('is-visible');
    }

    // render
    if (opacity > 0.01) composer.render(dt);

    // project labels after the camera has moved
    const w = innerWidth, h = innerHeight;
    for (const L of labels) {
      if (!L.on) { if (L.el.classList.contains('is-on')) L.el.classList.remove('is-on'); continue; }
      const p = L.getPos().clone().project(camera);
      const vis = p.z < 1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1;
      L.el.classList.toggle('is-on', vis);
      if (vis) L.el.style.transform = `translate(${((p.x + 1) / 2) * w}px, ${((1 - p.y) / 2) * h}px) translate(-50%, -100%)`;
    }
    requestAnimationFrame(tick);
  }
  document.documentElement.classList.add('is-3d-ready');
  requestAnimationFrame(tick);
}
