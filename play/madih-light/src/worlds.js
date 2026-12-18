// The seven worlds: a palette and a set of simple shapes each. Landscape and architecture only,
// no figures, no lettering. Placement comes from a fixed hash of the grid cell, never from chance.
import * as THREE from '../vendor/three.module.min.js';

export const GROUND_Y = -7;

const G = {
  cone: new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0),
  peak: new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0),
  box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  pillar: new THREE.CylinderGeometry(0.8, 1, 1, 8).translate(0, 0.5, 0),
  disc: new THREE.CylinderGeometry(1, 1, 1, 24).translate(0, 0.5, 0),
  ball: new THREE.IcosahedronGeometry(1, 2),
  dome: new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  dune: new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  arch: new THREE.TorusGeometry(1, 0.2, 6, 18, Math.PI),
  lantern: new THREE.CylinderGeometry(0.62, 0.42, 1, 6),
  rock: new THREE.DodecahedronGeometry(1, 0),
};
const SMOOTH = ['dune', 'dome', 'ball'];

// part: [shape, colour, x, y, z, sx, sy, sz, glow?]   sizes are tiles; y is height above the ground
const palm = (h) => [
  ['pillar', 'trunk', 0, 0, 0, 0.16, h, 0.16], ['cone', 'leaf', 0, h - 0.5, 0, 1.25, 0.9, 1.25], ['cone', 'leaf2', 0, h - 0.05, 0, 0.8, 0.8, 0.8]];
const tree = (h) => [['pillar', 'trunk', 0, 0, 0, 0.16, h * 0.4, 0.16], ['ball', 'leaf', 0, h * 0.68, 0, h * 0.32, h * 0.36, h * 0.32]];
const cypress = (h) => [['pillar', 'trunk', 0, 0, 0, 0.12, 0.6, 0.12], ['cone', 'leaf', 0, 0.4, 0, h * 0.2, h, h * 0.2]];
const arch = (h) => [
  ['box', 'stone', -1, 0, 0, 0.45, h, 0.45], ['box', 'stone', 1, 0, 0, 0.45, h, 0.45], ['arch', 'stone', 0, h, 0, 1, 1, 1.1]];
const hanging = (y, s, lamp) => [
  ['lantern', lamp, 0, y, 0, s, s, s, 1], ['cone', 'metal', 0, y + s * 0.48, 0, s * 0.72, s * 0.45, s * 0.72],
  ['disc', 'metal', 0, y - s * 0.6, 0, s * 0.46, s * 0.12, s * 0.46]];
const house = (w, h, d) => [
  ['box', 'wall', 0, 0, 0, w, h, d], ['box', 'roof', 0, h, 0, w * 1.05, 0.16, d * 1.05],
  ['box', 'lamp', -w / 2, h * 0.55, d * 0.2, 0.05, 0.5, 0.32, 1], ['box', 'lamp', -w * 0.2, h * 0.7, -d / 2, 0.32, 0.5, 0.05, 1]];

// prop: { w: weight, r: footprint radius, top: height, p: parts }
export const THEMES = {
  'dawn-desert': {
    sky: 0x1c1226, ground: 0x7a4436, hemi: [0xffc9a0, 0x3a1c3c, 0.95], sun: [0xffb070, 1.5, [-6, 7, 3]], dust: 0xffd9a0,
    c: { sand: 0xb9704a, sand2: 0x96543f, stone: 0x8a5a52, trunk: 0x59352f, leaf: 0x6c6a3f, leaf2: 0x84804c },
    props: [
      { w: 10, r: 3.2, top: 1, p: [['dune', 'sand', 0, 0, 0, 5.4, 1, 2.4]] },
      { w: 8, r: 2.6, top: 0.7, p: [['dune', 'sand2', 0, 0, 0, 2.6, 0.7, 4.8]] },
      { w: 3, r: 0.9, top: 1, p: [['rock', 'stone', 0, 0.35, 0, 0.8, 0.6, 0.7], ['rock', 'stone', 0.8, 0.15, 0.4, 0.4, 0.35, 0.4]] },
      { w: 2, r: 1.5, top: 5.2, p: arch(3.6) }, { w: 2, r: 1.3, top: 4.6, p: palm(4.2) }],
  },
  'oasis-night': {
    sky: 0x040b1c, ground: 0x1d3150, hemi: [0x8fb8ff, 0x0a1430, 1.1], sun: [0xbfd4ff, 1.3, [5, 8, -2]], dust: 0xbfe0ff, stars: true,
    c: { sand: 0x2c4468, sand2: 0x24395a, water: 0x2f9aa8, trunk: 0x4a3d3a, leaf: 0x2a7a5c, leaf2: 0x3a9670, stone: 0x3a4f74 },
    props: [
      { w: 6, r: 2.8, top: 0.7, p: [['dune', 'sand', 0, 0, 0, 4.8, 0.7, 2.4]] },
      { w: 6, r: 2.4, top: 4.9, p: [...palm(4.5), ...palm(3.2).map(([g, c, x, y, z, ...s]) => [g, c, x + 1.3, y, z + 0.5, ...s])] },
      { w: 4, r: 1.4, top: 5.6, p: palm(5.2) },
      { w: 5, r: 2.6, top: 0.2, p: [['disc', 'sand2', 0, 0, 0, 2.7, 0.1, 2.1], ['disc', 'water', 0, 0.02, 0, 2.3, 0.14, 1.7, 0.45]] },
      { w: 2, r: 0.8, top: 0.8, p: [['rock', 'stone', 0, 0.3, 0, 0.8, 0.55, 0.6]] }],
  },
  'mountain-pass': {
    sky: 0x0a1220, ground: 0x2c3a4c, hemi: [0xcfe0ff, 0x18202e, 0.95], sun: [0xffe6c4, 1.8, [-7, 6, -2]], dust: 0xe8f0ff,
    c: { rock: 0x55667e, rock2: 0x465670, snow: 0xe6eefa, trunk: 0x3e342f, leaf: 0x2b5a50 },
    props: [
      { w: 8, r: 2.5, top: 5, p: [['peak', 'rock', 0, 0, 0, 2.6, 5, 2.6], ['peak', 'snow', 0, 3.55, 0, 0.8, 1.52, 0.8]] },
      { w: 5, r: 2.2, top: 8.4, p: [['peak', 'rock2', 0, 0, 0, 2.3, 8.4, 2.3], ['peak', 'snow', 0, 5.8, 0, 0.75, 2.7, 0.75]] },
      { w: 6, r: 1.8, top: 2.6, p: [['peak', 'rock2', 0, 0, 0, 1.9, 2.6, 1.9], ['peak', 'rock', 1.1, 0, 0.6, 1.1, 1.6, 1.1]] },
      { w: 5, r: 0.9, top: 3, p: cypress(2.7) }],
  },
  'garden-courtyard': {
    sky: 0x061410, ground: 0x1f4436, hemi: [0xd6ffe0, 0x0c2a20, 0.85], sun: [0xfff0c0, 1.4, [-5, 8, 2]], dust: 0xfff2b0,
    c: { stone: 0xb9a884, stone2: 0x8f8268, water: 0x3fb0a8, trunk: 0x5a4232, leaf: 0x3f8f54, leaf2: 0x5aa864, bloom: 0xe6a0a8 },
    props: [
      { w: 7, r: 1.4, top: 3.6, p: tree(3.6) },
      { w: 6, r: 0.9, top: 5, p: cypress(4.6) },
      { w: 4, r: 1.6, top: 1.1, p: [['disc', 'stone', 0, 0, 0, 1.7, 0.5, 1.7], ['disc', 'water', 0, 0.02, 0, 1.45, 0.52, 1.45, 0.4], ['pillar', 'stone', 0, 0, 0, 0.25, 1.1, 0.25]] },
      { w: 5, r: 1.5, top: 1.1, p: [['box', 'stone2', 0, 0, 0, 2.4, 0.45, 1.2], ['ball', 'leaf2', -0.6, 0.62, 0, 0.5, 0.42, 0.5], ['ball', 'bloom', 0.05, 0.66, 0, 0.42, 0.36, 0.42], ['ball', 'leaf2', 0.7, 0.62, 0, 0.5, 0.42, 0.5]] },
      { w: 3, r: 1.5, top: 4.8, p: arch(3.4) }],
  },
  'starlit-rooftops': {
    sky: 0x070818, ground: 0x12142c, hemi: [0xaab4ff, 0x14122e, 1.05], sun: [0xd8dcff, 1.2, [6, 8, 1]], dust: 0xfff0c8, stars: true,
    c: { wall: 0x3c4272, roof: 0x525a92, lamp: 0xffc96a, dome: 0x5d7fa8 },
    props: [
      { w: 8, r: 1.5, top: 3.4, p: house(2.5, 3.1, 2.2) },
      { w: 7, r: 1.4, top: 4.8, p: house(2, 4.5, 2.1) },
      { w: 4, r: 1.4, top: 4.6, p: [...house(2.2, 3, 2.2), ['dome', 'dome', 0, 3.15, 0, 0.95, 1.15, 0.95]] },
      { w: 3, r: 1.1, top: 7.2, p: [['box', 'wall', 0, 0, 0, 1.2, 6, 1.2], ['box', 'roof', 0, 6, 0, 1.45, 0.2, 1.45], ['cone', 'dome', 0, 6.2, 0, 0.6, 1, 0.6], ['box', 'lamp', -0.6, 4.8, 0, 0.05, 0.6, 0.35, 1]] }],
  },
  'river-delta': {
    sky: 0x04141a, ground: 0x17505a, hemi: [0xa8f0ea, 0x0a2c34, 0.85], sun: [0xffdca0, 1.4, [-6, 6, -3]], dust: 0xc8fff4, river: 0x2f93a4,
    c: { bank: 0x756c4c, bank2: 0x5f7a4e, reed: 0x7fa65a, reed2: 0xb0b066, trunk: 0x54422f, leaf: 0x3f8a5a, leaf2: 0x58a26a },
    props: [
      { w: 7, r: 2.3, top: 0.3, p: [['dune', 'bank', 0, 0, 0, 3.4, 0.28, 1.5]] },
      { w: 6, r: 2, top: 0.4, p: [['dune', 'bank2', 0, 0, 0, 1.5, 0.34, 3]] },
      { w: 7, r: 0.9, top: 2.1, p: [['cone', 'reed', 0, 0, 0, 0.12, 2, 0.12], ['cone', 'reed2', 0.35, 0, 0.2, 0.1, 1.6, 0.1], ['cone', 'reed', -0.3, 0, 0.3, 0.1, 1.4, 0.1], ['cone', 'reed2', 0.1, 0, -0.4, 0.11, 1.8, 0.11]] },
      { w: 3, r: 1.3, top: 4.4, p: palm(4) }],
  },
  'lantern-festival': {
    sky: 0x140818, ground: 0x2c1636, hemi: [0xffc0d8, 0x1c0c2a, 1.15], sun: [0xffc890, 1.4, [-4, 8, 4]], dust: 0xffd48a,
    c: { lamp: 0xffb347, lamp2: 0xff7d6a, lamp3: 0x6fd0c0, metal: 0x8a6a2c, wall: 0x4c2a5c, roof: 0x6a3c74 },
    props: [
      { w: 7, r: 0.8, top: 4.8, p: hanging(3.6, 1.1, 'lamp') },
      { w: 6, r: 0.8, top: 5.6, p: hanging(4.6, 0.9, 'lamp2') },
      { w: 5, r: 0.9, top: 4, p: hanging(2.6, 1.3, 'lamp3') },
      { w: 4, r: 1.7, top: 2.6, p: [['box', 'wall', 0, 0, 0, 2.2, 1.6, 2], ['peak', 'roof', 0, 1.6, 0, 1.9, 1, 1.9]] }],
  },
};

// A fixed number between 0 and 1 for a grid cell: the same cell always gives the same value.
export const hash = (a, b, c) => {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const AWAY = Math.SQRT1_2;                                  // the camera looks along (+x, +z)
const REACH = 1 / Math.tan((50 * Math.PI) / 180);           // how far back a shape of height 1 hides the ground

// True if a shape would stand under the path, or between the camera and the path.
export function blocked(tileSet, x, z, r, topY) {
  const near = r + 1.2;
  const hits = (cx, cz) => {
    for (let i = Math.floor(cx - near); i <= Math.ceil(cx + near); i += 1) {
      for (let j = Math.floor(cz - near); j <= Math.ceil(cz + near); j += 1) {
        if (tileSet.has(`${i},${j}`) && Math.hypot(i - cx, j - cz) < near) return true;
      }
    }
    return false;
  };
  if (topY > -1.6 && hits(x, z)) return true;
  if (topY > -0.1) for (let d = 1; d <= topY * REACH + r; d += 1) if (hits(x + d * AWAY, z + d * AWAY)) return true;
  return false;
}

function groundTexture(hex) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = `#${hex.toString(16).padStart(6, '0')}`;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i += 1) {
    const x = hash(i, 1, 9) * 256, y = hash(i, 2, 9) * 256, r = 18 + hash(i, 3, 9) * 46;
    for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.09)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 256);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function buildRivers(colour, vMax, keep, group) {
  const mat = keep(new THREE.MeshLambertMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.25, side: THREE.DoubleSide }));
  for (const [off, wide, amp, wl] of [[-9, 3, 5, 15], [7, 2.2, 6, 19], [20, 2.6, 5, 13], [-24, 2.4, 6, 17]]) {
    const pos = [], idx = [];
    let n = 0;
    for (let v = -60; v <= vMax + 60; v += 2, n += 1) {
      const u = off + Math.sin(v / wl) * amp, w = wide + Math.sin(v / 7 + off);
      for (const s of [-w, w]) pos.push((v - (u + s)) / 2, 0, (v + (u + s)) / 2);
      if (n) idx.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2, n * 2 - 1, n * 2 + 1);
    }
    const geo = keep(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.position.y = GROUND_Y + 0.04;
    group.add(m);
  }
}

export function buildWorld(themeId, tiles) {
  const T = THEMES[themeId], group = new THREE.Group(), junk = [];
  const keep = (x) => { junk.push(x); return x; };
  const seed = Object.keys(THEMES).indexOf(themeId) + 1;
  const set = new Set(tiles.map((t) => `${t.x},${t.z}`));
  const end = tiles[tiles.length - 1], vMax = end.x + end.z;

  // the ground: one long strip along the route
  const len = vMax * Math.SQRT1_2 + 200, tex = keep(groundTexture(T.ground));
  tex.repeat.set(130 / 24, len / 24);
  const plane = new THREE.Mesh(keep(new THREE.PlaneGeometry(130, len).rotateX(-Math.PI / 2)), keep(new THREE.MeshLambertMaterial({ map: tex })));
  plane.rotation.y = Math.PI / 4;
  plane.position.set(vMax / 4, GROUND_Y, vMax / 4);
  group.add(plane);
  if (T.river) buildRivers(T.river, vMax, keep, group);

  // scenery, gathered in stretches of the route so off-screen stretches are skipped
  const total = T.props.reduce((s, p) => s + p.w, 0), stretches = new Map(), STEP = 3.6;
  const N = Math.ceil((vMax + 120) / STEP);
  for (let a = -20; a < N; a += 1) {
    for (let b = -20; b < N; b += 1) {
      const x = (a + (hash(a, b, seed) - 0.5) * 0.7) * STEP, z = (b + (hash(a, b, seed + 20) - 0.5) * 0.7) * STEP;
      const v = x + z, u = z - x;
      if (Math.abs(u) > 46 || v < -45 || v > vMax + 45 || hash(a, b, seed + 40) > 0.74) continue;
      let pick = hash(a, b, seed + 60) * total, prop = T.props[0];
      for (const p of T.props) { pick -= p.w; if (pick <= 0) { prop = p; break; } }
      const size = 0.8 + hash(a, b, seed + 80) * 0.5;
      if (blocked(set, x, z, prop.r * size, GROUND_Y + prop.top * size)) continue;
      const rot = hash(a, b, seed + 100) * Math.PI * 2, key = Math.floor(v / 44);
      if (!stretches.has(key)) stretches.set(key, new Map());
      const stretch = stretches.get(key);
      for (const part of prop.p) {
        const k = `${part[0]}|${part[1]}|${part[8] || 0}`;
        if (!stretch.has(k)) stretch.set(k, []);
        stretch.get(k).push([part, x, z, rot, size]);
      }
    }
  }
  const mats = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), O = new THREE.Vector3();
  for (const stretch of stretches.values()) {
    for (const [k, list] of stretch) {
      const [shape, colour, glow] = k.split('|');
      if (!mats.has(k)) {
        mats.set(k, keep(new THREE.MeshLambertMaterial({ color: T.c[colour], emissive: T.c[colour], emissiveIntensity: Number(glow), flatShading: !SMOOTH.includes(shape) })));
      }
      const mesh = keep(new THREE.InstancedMesh(G[shape], mats.get(k), list.length));
      list.forEach(([p, x, z, rot, s], i) => {
        Q.setFromAxisAngle(Y, rot);
        O.set(p[2] * s, p[3] * s, p[4] * s).applyQuaternion(Q);
        M.compose(new THREE.Vector3(x + O.x, GROUND_Y + O.y, z + O.z), Q, new THREE.Vector3(p[5] * s, p[6] * s, p[7] * s));
        mesh.setMatrixAt(i, M);
      });
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
  }
  return { group, theme: T, dispose() { for (const j of junk) j.dispose(); } };
}
