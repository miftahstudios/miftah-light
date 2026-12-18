// Three.js drawing: the path, the ribbon of light, the world and the locked camera.
import * as THREE from '../vendor/three.module.min.js';
import { HEADINGS } from './path.js';
import { buildWorld, hash, GROUND_Y } from './worlds.js';

// Camera values (brief section 3). True isometric: orthographic, so a tile is the same size everywhere.
export const CAMERA = {
  azimuth: 45, elevation: 50, distance: 60,
  minWidth: 12, minHeight: 16,      // tiles that always fit across / down the screen
  behind: 3, ahead: 8,              // it centres on the average of the path from 3 tiles back to 8 ahead
  lift: 0.04,                       // view shifted up by 4% of its height, to clear the score bar
};
const rad = THREE.MathUtils.degToRad;
const flat = Math.cos(rad(CAMERA.elevation)) * Math.sin(rad(CAMERA.azimuth));
const FROM = new THREE.Vector3(-flat, Math.sin(rad(CAMERA.elevation)), -flat);

const GREEN = 0x0f4d34, GOLD = 0xd4af37, GOLD_SOFT = 0xf3dc8a, GATE = 0xa8842a, GATE_LIT = 0xffe9a8;
const RIBBON_Y = 0.2, MAX_POINTS = 420, DUST = 70;
const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), NONE = new THREE.Vector3(0, 0, 0);

function glow(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [o, col] of stops) r.addColorStop(o, col);
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0, 1, 2);
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 160);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0, 1);
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.scene.add(this.hemi, this.sun);
    this.tex = {
      gold: glow([[0, 'rgba(255,246,214,1)'], [0.25, 'rgba(243,220,138,0.8)'], [0.6, 'rgba(212,175,55,0.22)'], [1, 'rgba(212,175,55,0)']]),
      spark: glow([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,240,200,0.8)'], [1, 'rgba(255,240,200,0)']]),
    };
    this.look = new THREE.Vector3();
    this.bursts = [];
    this.fade = 1;
    this.finish = 0;
    this.pulse = 0;
    this.falling = false;
    this.buildHead();
    this.buildRibbon();
    this.buildDust();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.perUnit = Math.min(w / CAMERA.minWidth, h / CAMERA.minHeight); // CSS pixels per tile
    const hw = w / this.perUnit / 2, hh = h / this.perUnit / 2, c = this.camera, up = hh * 2 * CAMERA.lift;
    c.left = -hw; c.right = hw; c.top = hh + up; c.bottom = -hh + up;
    c.updateProjectionMatrix();
    this.scene.fog.near = CAMERA.distance + 7;
    this.scene.fog.far = CAMERA.distance + 13 + hh * 1.6;
    this.sizePoints();
  }
  sizePoints() {
    this.dust.material.size = this.perUnit * 0.16;
    if (this.stars) this.stars.material.size = this.perUnit * 0.1;
    if (this.motes) this.motes.halo.material.size = this.perUnit * 1.1;
  }

  // ---------- the light ----------
  points(positions, options) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ map: this.tex.spark, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...options }));
    p.frustumCulled = false;
    return p;
  }
  sprite(scale, opacity) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.gold, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    s.scale.setScalar(scale);
    return s;
  }
  buildHead() {
    this.head = new THREE.Group();
    this.core = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff6d6, fog: false, transparent: true }));
    this.halo = this.sprite(1.9, 1);
    this.aura = this.sprite(4.6, 0.3);
    this.lamp = new THREE.PointLight(GOLD_SOFT, 26, 11, 1.5);
    this.lamp.position.y = 0.8;
    this.head.add(this.aura, this.halo, this.core, this.lamp);
    this.scene.add(this.head);
  }
  buildRibbon() {
    const index = [];
    for (let i = 0; i + 1 < MAX_POINTS; i += 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    const make = (blending) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_POINTS * 6), 3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAX_POINTS * 8), 4).setUsage(THREE.DynamicDrawUsage));
      geo.setIndex(index);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending }));
      m.frustumCulled = false;
      this.scene.add(m);
      return m;
    };
    this.ribbonGlow = make(THREE.AdditiveBlending);
    this.ribbon = make(THREE.NormalBlending);
    this.trail = [];
  }
  buildDust() {
    this.dust = this.points(new Array(DUST * 3).fill(0), { opacity: 0.45, fog: false });
    this.scene.add(this.dust);
  }

  // ---------- a song ----------
  load(path) {
    if (this.path === path) { this.restart(); return; }
    if (this.world) {
      this.scene.remove(this.world.group, this.road);
      this.world.dispose();
      this.road.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); o.dispose?.(); });
    }
    this.path = path;
    // a short run-up behind the first tile, so the ribbon has ground under it before the first beat
    const lead = Math.ceil(Math.max(0, -path.tileAt(path.start - 0.2))) + 2;
    const v = HEADINGS[path.tiles[0].in];
    const all = [...Array.from({ length: lead }, (_, i) => ({ x: -v.x * (lead - i), z: -v.z * (lead - i) })), ...path.tiles];
    this.world = buildWorld(path.theme, all);
    const T = this.world.theme;
    this.scene.background = new THREE.Color(T.sky);
    this.scene.fog.color.set(T.sky);
    this.hemi.color.set(T.hemi[0]);
    this.hemi.groundColor.set(T.hemi[1]);
    this.hemi.intensity = T.hemi[2];
    this.sun.color.set(T.sun[0]);
    this.sun.intensity = T.sun[1];
    this.sun.position.set(...T.sun[2]);
    this.dust.material.color.set(T.dust);
    this.scene.add(this.world.group);
    this.buildRoad(all, lead);
    this.sizePoints();
    this.restart();
  }

  instanced(geometry, material, count, place) {
    const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, count));
    for (let i = 0; i < count; i += 1) mesh.setMatrixAt(i, place(i));
    mesh.computeBoundingSphere();
    this.road.add(mesh);
    return mesh;
  }

  buildRoad(all, lead) {
    const { path } = this, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3();
    this.road = new THREE.Group();

    // tiles: raised blocks that fall away into the dark
    const box = new THREE.BoxGeometry(1, 1.5, 1).translate(0, -0.75, 0), shade = [];
    for (let i = 0; i < box.attributes.position.count; i += 1) { const v = box.attributes.position.getY(i) < -0.5 ? 0.12 : 1; shade.push(v, v, v); }
    box.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
    const body = this.instanced(box, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: GREEN, emissiveIntensity: 0.6 }), all.length, (i) => M.makeTranslation(all[i].x, 0, all[i].z));
    const a = new THREE.Color(0x17694a), b = new THREE.Color(0x125a3e);
    all.forEach((t, i) => body.setColorAt(i, i % 2 ? a : b));

    // a gold line along the open edges only
    const edges = [];
    all.forEach((t, i) => {
      const join = [all[i - 1], all[i + 1]].filter(Boolean);
      for (const h of HEADINGS) if (!join.some((q) => q.x === t.x + h.x && q.z === t.z + h.z)) edges.push([t, h]);
    });
    this.instanced(new THREE.BoxGeometry(1, 0.07, 0.075), new THREE.MeshBasicMaterial({ color: GOLD }), edges.length, (i) => {
      const [t, h] = edges[i];
      return M.compose(P.set(t.x + h.x * 0.463, 0.015, t.z + h.z * 0.463), Q.setFromAxisAngle(UP, h.x ? Math.PI / 2 : 0), ONE);
    });

    // travelled tiles, in path order: lighting one is just drawing one more
    this.lit = this.instanced(new THREE.PlaneGeometry(0.86, 0.86).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd9a836, transparent: true, opacity: 0.86, depthWrite: false }), all.length, (i) => M.makeTranslation(all[i].x, 0.012, all[i].z));
    this.litLead = lead;
    this.litMax = all.length;

    // a small gold diamond on every turning tile
    this.instanced(new THREE.PlaneGeometry(0.3, 0.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: GOLD_SOFT }), path.turns.length, (k) => { const t = path.tiles[path.turns[k][0]]; return M.makeTranslation(t.x, 0.02, t.z); });

    // motes
    const at = path.motes.map((i) => path.tiles[i]);
    const gem = this.instanced(new THREE.OctahedronGeometry(0.17), new THREE.MeshBasicMaterial({ color: GATE_LIT }), at.length, (i) => M.makeTranslation(at[i].x, 0.42, at[i].z));
    const halo = this.points(at.flatMap((t) => [t.x, 0.42, t.z]), { map: this.tex.gold });
    this.road.add(halo);
    this.motes = { at, gem, halo, gone: new Set() };

    // checkpoint gates
    this.gates = path.gates.map((i) => {
      const t = path.tiles[i], g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: GATE });
      const part = (geo, x, y) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, 0); g.add(m); };
      const post = new THREE.BoxGeometry(0.14, 1.9, 0.14);
      part(post, -0.6, 0.2);
      part(post, 0.6, 0.2);
      part(new THREE.TorusGeometry(0.6, 0.07, 6, 20, Math.PI), 0, 1.15);
      part(new THREE.BoxGeometry(1, 0.03, 0.16), 0, 0.03);
      g.position.set(t.x, 0, t.z);
      if (HEADINGS[t.in].x) g.rotation.y = Math.PI / 2;
      this.road.add(g);
      return { g, mat };
    });

    // stars, only in the dark below and around the path
    this.stars = null;
    if (this.world.theme.stars) {
      const last = all[all.length - 1], span = last.x + last.z + 80, spots = [];
      for (let i = 0; i < Math.min(2600, span * 3); i += 1) {
        const v = -40 + hash(i, 5, 1) * span, u = (hash(i, 6, 1) - 0.5) * 80;
        spots.push((v - u) / 2, GROUND_Y + 0.3 + hash(i, 7, 1) * 4.6, (v + u) / 2);
      }
      this.stars = this.points(spots, { opacity: 0.75 });
      this.road.add(this.stars);
    }
    this.scene.add(this.road);
  }

  restart() {
    this.trail.length = 0;
    this.motes.gone.clear();
    this.fade = 1;
    this.finish = 0;
    this.pulse = 0;
    this.falling = false;
    for (const g of this.gates) g.mat.color.set(GATE);
    for (const b of this.bursts) this.drop(b);
    this.bursts.length = 0;
  }

  // ---------- things that happen ----------
  beat() { this.pulse = 1; }
  takeMote(i) { this.motes.gone.add(i); const t = this.motes.at[i]; this.burst(t.x, 0.4, t.z, 10, 1.6); }
  passGate(i) { const { g, mat } = this.gates[i]; mat.color.set(GATE_LIT); this.burst(g.position.x, 0.9, g.position.z, 26, 2.4); }
  turned(p, grade) { if (grade === 'perfect') this.burst(p.x, 0.25, p.z, 8, 1.9); }
  fall() { this.falling = true; }
  rejoin(p) { this.falling = false; this.trail.length = 0; this.burst(p.x, 0.3, p.z, 14, 1.8); }
  complete() { this.finish = 0.001; }

  burst(x, y, z, count, speed) {
    const spots = [], vel = [];
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      spots.push(x, y, z);
      vel.push([Math.cos(a) * speed, 1.2 + (i % 3) * 0.7, Math.sin(a) * speed]);
    }
    const points = this.points(spots, { size: this.perUnit * 0.42, color: GOLD_SOFT, fog: false });
    this.scene.add(points);
    this.bursts.push({ points, vel, age: 0 });
  }
  drop(b) { this.scene.remove(b.points); b.points.geometry.dispose(); b.points.material.dispose(); }

  // ---------- every frame ----------
  aimAt(s) {
    const n = 22, L = this.look.set(0, 0, 0), from = s - CAMERA.behind, span = CAMERA.behind + CAMERA.ahead;
    for (let i = 0; i <= n; i += 1) { const p = this.path.posAt(Math.min(this.path.count - 1, from + (i / n) * span)); L.x += p.x; L.z += p.z; }
    L.multiplyScalar(1 / (n + 1));
    this.camera.position.copy(L).addScaledVector(FROM, CAMERA.distance);
    this.camera.lookAt(L);
    this.camera.updateMatrixWorld();
  }

  // Screen position (CSS pixels) of a point on the path; the camera audit uses it.
  project(x, z, y = 0) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - v.y) / 2) * this.canvas.clientHeight };
  }

  // t: seconds for idle movement, s: tiles travelled, head: where the light is
  frame(dt, t, s, head) {
    if (!this.path) return;
    this.aimAt(s);
    this.pulse = this.calm ? 0 : Math.max(0, this.pulse - dt * 4); // no beat pulsing under "reduce motion"
    this.fade = Math.max(0, Math.min(1, this.fade + (this.falling ? -dt * 4.5 : dt * 7)));
    if (this.finish) this.finish = Math.min(1, this.finish + dt / 2.6);
    const rise = this.finish * this.finish * (3 - 2 * this.finish);
    this.drawHead(head, rise);
    this.drawRibbon(head, s, rise);
    this.lit.count = Math.max(0, Math.min(this.litMax, this.litLead + Math.floor(s + 0.5) + 1));
    this.drawMotes(t);
    this.drawDust(t);
    this.drawBursts(dt);
    this.renderer.render(this.scene, this.camera);
  }

  drawHead(head, rise) {
    const sink = this.falling ? (1 - this.fade) * 1.3 : 0, k = 1 + this.pulse * 0.22;
    this.head.position.set(head.x, 0.36 - sink + rise * 2.6, head.z);
    this.core.material.opacity = this.fade;
    this.core.scale.setScalar(1 + rise * 0.9);
    this.halo.scale.setScalar(1.9 * k + rise * 5);
    this.halo.material.opacity = this.fade;
    this.aura.scale.setScalar(4.6 * k + rise * 13);
    this.aura.material.opacity = (0.3 + rise * 0.35) * this.fade;
    this.lamp.intensity = (26 + this.pulse * 10 + rise * 70) * this.fade;
    this.lamp.distance = 11 + rise * 14;
  }

  // A short comet tail at first, a long ribbon by the end of the song.
  drawRibbon(head, s, rise) {
    const len = 3 + 15 * Math.max(0, Math.min(1, s / (this.path.count - 1)));
    const T = this.trail, last = T[T.length - 1];
    if (!this.falling && (!last || Math.hypot(head.x - last.x, head.z - last.z) > 0.07)) T.push({ x: head.x, z: head.z, s });
    while (T.length && (T[0].s < s - len || T.length > MAX_POINTS - 2)) T.shift();
    const pts = this.falling ? T : [...T, { x: head.x, z: head.z, s }], n = pts.length;
    for (const [mesh, width, r, g, b, alpha] of [[this.ribbon, 0.17, 1, 0.78, 0.3, 1], [this.ribbonGlow, 0.5, 0.85, 0.55, 0.14, 0.34]]) {
      const p = mesh.geometry.attributes.position, c = mesh.geometry.attributes.color;
      for (let i = 0; i < n; i += 1) {
        const q = pts[i], a = pts[Math.max(0, i - 1)], z = pts[Math.min(n - 1, i + 1)];
        let dx = z.x - a.x, dz = z.z - a.z;
        const m = Math.hypot(dx, dz) || 1;
        dx /= m; dz /= m;
        const near = Math.max(0, Math.min(1, 1 - (s - q.s) / len)), w = width * (0.35 + 0.65 * near), y = RIBBON_Y + i * 1e-5 + rise * 2.2 * near * near;
        p.setXYZ(i * 2, q.x - dz * w, y, q.z + dx * w);
        p.setXYZ(i * 2 + 1, q.x + dz * w, y, q.z - dx * w);
        const shine = alpha * Math.min(1, near * 1.6) * this.fade, hot = near * near * 0.5;
        c.setXYZW(i * 2, r, g + (1 - g) * hot, b + (1 - b) * hot, shine);
        c.setXYZW(i * 2 + 1, r, g + (1 - g) * hot, b + (1 - b) * hot, shine);
      }
      mesh.geometry.setDrawRange(0, Math.max(0, (n - 1) * 6));
      p.needsUpdate = true;
      c.needsUpdate = true;
    }
  }

  drawMotes(t) {
    const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion().setFromAxisAngle(UP, t * 1.6);
    const halo = this.motes.halo.geometry.attributes.position;
    this.motes.at.forEach((q, i) => {
      const gone = this.motes.gone.has(i), y = 0.42 + Math.sin(t * 2.4 + i) * 0.07;
      this.motes.gem.setMatrixAt(i, M.compose(P.set(q.x, y, q.z), Q, gone ? NONE : ONE));
      halo.setY(i, gone ? -60 : y);
    });
    this.motes.gem.instanceMatrix.needsUpdate = true;
    halo.needsUpdate = true;
  }

  drawDust(t) {
    const d = this.dust.geometry.attributes.position, W = 40;
    const wrap = (v, c) => c + ((((v - c) % W) + W * 1.5) % W) - W / 2;
    for (let i = 0; i < DUST; i += 1) {
      d.setXYZ(i, wrap(hash(i, 1, 3) * W + t * 0.25, this.look.x), -5 + hash(i, 2, 3) * 8 + Math.sin(t * 0.5 + i) * 0.4, wrap(hash(i, 3, 3) * W - t * 0.15, this.look.z));
    }
    d.needsUpdate = true;
  }

  drawBursts(dt) {
    for (const b of this.bursts) {
      b.age += dt;
      const p = b.points.geometry.attributes.position;
      b.vel.forEach((v, i) => { p.setXYZ(i, p.getX(i) + v[0] * dt, p.getY(i) + v[1] * dt, p.getZ(i) + v[2] * dt); v[1] -= dt * 4; });
      p.needsUpdate = true;
      b.points.material.opacity = Math.max(0, 1 - b.age / 0.65);
      if (b.age > 0.65) this.drop(b);
    }
    this.bursts = this.bursts.filter((b) => b.age <= 0.65);
  }
}
