/**
 * Polly, in blocks. She is built the way everything in Broadside is built: small cubes under one sun, high on the left. Her jumper is
 * the joke and the point, because a block is a stitch. Each thing that happens to her is knitted on as more blocks, and none of it is a picture.
 */
const [X, Y, Z] = [80, 94, 50];
const CX = 40;
const CZ = 23;
const at = (x, y, z) => x + X * (z + Z * y);
/** Her side of the sun. The camera stands off her right shoulder and looks a little down. */
const YAW = 0.5;
const PITCH = 0.33;
const SUN = unit([-0.62, 0.68, 0.4]);
function unit(v) { const l = Math.hypot(...v); return v.map(n => n / l); }

const PAINT = ['#000000'];
const MIX = [0];
const [PLAIN, WOOL, GLOW, METAL] = [0, 1, 2, 3];
const paint = (hex, kind = PLAIN) => { PAINT.push(hex); MIX.push(kind); return PAINT.length - 1; };
const C = {
  red: paint('#d9452f'), redLow: paint('#b23424'), ink: paint('#1a1420'), brow: paint('#6d1d1a'), white: paint('#f6f1e4'), gold: paint('#ffcf57', METAL), goldLow: paint('#c98a25', METAL),
  cream: paint('#efdcb8'), creamLow: paint('#cfae7c'), horn: paint('#4a3b3a'), tongue: paint('#ff7f8e'), blue: paint('#3d7dc4'), blueLow: paint('#2c5794'), yellow: paint('#ffcf57'),
  navy: paint('#33426b'), navyLow: paint('#26304f'), fur: paint('#fff4d8'), leaf: paint('#3f8f45'), berry: paint('#ff5a47'), claw: paint('#6f7d8c'),
  oak: paint('#b8703a'), oakLow: paint('#8a5230'), oakLit: paint('#db9450'),
  wRed: paint('#d0402f', WOOL), wGreen: paint('#23845a', WOOL), wPink: paint('#ff86c4', WOOL), wCream: paint('#fff0cc', WOOL), wGold: paint('#ffc63f', WOOL), wMint: paint('#7fe6c8', WOOL), wPurple: paint('#7a55c9', WOOL), wBlue: paint('#3f8fe0', WOOL),
  canvas: paint('#d9c19a'), thread: paint('#4a2a20'), bone: paint('#fff6e2'), wire: paint('#173a33'),
};
const BAUBLES = [['#ff5a47', '#ffd9cc', '#b3301f'], ['#ff8f2e', '#ffe6c2', '#b95a12'], ['#4fd8b8', '#e2fff6', '#1f8f78'], ['#5aa0ff', '#dcebff', '#2f62b8'], ['#b184ff', '#f0e6ff', '#7443c8'], ['#ff7ac0', '#ffe2f1', '#c23d85'], ['#9be05a', '#eeffd9', '#5a9a24']].map(pair => pair.map(hex => paint(hex)));
const BULBS = ['#fff0a0', '#ff8a7a', '#9affc8', '#a8d4ff', '#ffb0e6'].map(hex => paint(hex, GLOW));
const RGB = PAINT.map(hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));

const ANCHOR = ['....#....', '...#.#...', '....#....', '..#####..', '....#....', '....#....', '#...#...#', '##..#..##', '..#####..'];
const SHIP = ['....#....', '...##.#..', '..###.##.', '.####.###', '....#....', '#########', '.#######.', '..#####..', '.........'];
const HEART = ['.#.#.', '#####', '#####', '.###.', '..#..'];
const mod = (n, by) => ((n % by) + by) % by;
const chart = (rows, u, row, every) => rows[row]?.[mod(u, every)] === '#';
/** The pattern, from the hem up. Every band was somebody's favourite once. */
function pattern(u, v) {
  if (v < 3) return mod(u, 4) < 2 ? C.wRed : C.wCream;
  if (v < 4) return C.wGold;
  if (v < 14) return chart(ANCHOR, u + 5, 9 - (v - 4), 12) ? C.wCream : C.wRed;
  if (v < 15) return mod(u, 2) ? C.wPink : C.wGreen;
  if (v < 16) return C.wMint;
  if (v < 26) return chart(SHIP, u + 5, 9 - (v - 16), 12) ? (v < 21 ? C.wGold : C.wCream) : C.wGreen;
  if (v < 27) return mod(u, 2) ? C.wGreen : C.wPink;
  if (v < 34) return chart(HEART, u + 1, 5 - (v - 28), 7) ? C.wRed : C.wCream;
  if (v < 35) return C.wBlue;
  return mod(u + v, 6) === 0 || mod(u - v, 6) === 0 ? C.wPink : C.wPurple;
}

/** There is only so much jumper. She wears her highest level, one light to a port, and the newest of the rest. The older ones come unpicked. */
const ROOM = { bauble: 26, sequin: 9, patch: 6, skull: 10 };
export function worn(stitches) {
  const lit = new Set();
  const count = {};
  return new Set(stitches.toReversed().filter(({ kind, of }) => {
    if (kind === 'star') return (count.star = (count.star ?? 0) + 1) === 1;
    if (kind === 'light') return !lit.has(of) && lit.add(of);
    return (count[kind] = (count[kind] ?? 0) + 1) <= (ROOM[kind] ?? 9);
  }));
}

const hash = text => { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const HEM = 21;
const TOP = 58;
const BODY = { y: 39, rx: 18, ry: 21.5, rz: 15 };
const ARC = 16.5;

function model(stitches) {
  const cell = new Uint8Array(X * Y * Z);
  const owner = new Uint16Array(X * Y * Z);
  const put = (x, y, z, c, who = 0) => { if (x >= 0 && y >= 0 && z >= 0 && x < X && y < Y && z < Z) { cell[at(x, y, z)] = c; owner[at(x, y, z)] = who; } };
  const box = (x0, x1, y0, y1, z0, z1, c) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) put(x, y, z, typeof c === 'function' ? c(x, y, z) : c); };

  // The rail she stands on, planked and capped in brass.
  box(2, X - 3, 12, 16, CZ - 4, CZ + 4, (x, y) => x < 6 || x > X - 7 ? C.gold : y === 16 ? C.oakLit : mod(x, 23) === 9 ? C.oakLow : C.oak);
  // Tail, down behind the rail.
  for (const [dx, long, c, low] of [[-6, 7, C.blue, C.blueLow], [-2, 11, C.red, C.redLow], [2, 11, C.yellow, C.goldLow], [6, 7, C.blue, C.blueLow]]) box(CX + dx - 2, CX + dx + 1, 12 - long, 24, CZ - 10, CZ - 7, (x, y) => y < 14 - long ? low : c);
  // Feet: three toes over the edge.
  for (const side of [-7, 6]) { box(CX + side - 1, CX + side + 2, 17, 21, CZ - 2, CZ + 2, C.claw); for (const toe of [-3, 0, 3]) { box(CX + side + toe, CX + side + toe + 1, 17, 18, CZ + 2, CZ + 5, C.claw); box(CX + side + toe, CX + side + toe + 1, 14, 17, CZ + 5, CZ + 5, C.claw); } }

  // The jumper. Boxier than a ball, because a jumper is.
  const round = (dx, dy, dz) => (Math.abs(dx) ** 2.5 + Math.abs(dy) ** 2.5 + Math.abs(dz) ** 2.5) < 1;
  const turn = (x, z, cx = CX, cz = CZ) => Math.round(Math.atan2(x + 0.5 - cx, z + 0.5 - cz) * ARC);
  for (let y = HEM; y <= TOP; y++) for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) if (round((x + 0.5 - CX) / BODY.rx, (y + 0.5 - BODY.y) / BODY.ry, (z + 0.5 - CZ) / BODY.rz)) put(x, y, z, pattern(turn(x, z), y - HEM));
  // Sleeves that are far too long, with her wing tips hanging out of them.
  for (const side of [-1, 1]) for (let y = 22; y <= 55; y++) {
    const cx = CX + side * (16 + (55 - y) * 0.27);
    const [rx, rz] = [6.2, 7.6];
    for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) {
      if (Math.abs((x + 0.5 - cx) / rx) ** 2.5 + Math.abs((z + 0.5 - CZ - 1) / rz) ** 2.5 >= 1 - Math.max(0, y - 49) * 0.13) continue;
      if (y >= 27) put(x, y, z, y < 30 ? (mod(turn(x, z, cx, CZ + 1), 4) < 2 ? C.wRed : C.wCream) : pattern(Math.round(turn(x, z, cx, CZ + 1) * 0.55), y - HEM));
      else if (z > CZ - 5 && z < CZ + 7 && y > 20 + [0, 1, 3, 1][mod(z + x, 4)]) put(x, y, z, y > 25 ? C.blueLow : y > 23 ? C.blue : C.yellow);
    }
  }
  // Collar.
  for (let y = TOP - 3; y <= TOP + 4; y++) for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) if (Math.hypot(x + 0.5 - CX, z + 0.5 - CZ) < 10.6) put(x, y, z, mod(turn(x, z), 4) < 2 ? C.wRed : C.wCream);

  // ---- what happened to her --------------------------------------------------------------------
  // A stitch goes on the outside of whatever wool is at that turn and height.
  const outside = (u, y) => {
    const a = u / ARC;
    for (let r = 24; r > 6; r -= 0.4) {
      const x = Math.floor(CX + Math.sin(a) * r);
      const z = Math.floor(CZ + Math.cos(a) * r);
      const c = cell[at(x, y, z)];
      if (MIX[c] === WOOL && x > CX - 19 && x < CX + 19) return { x: Math.floor(CX + Math.sin(a) * (r + 1)), z: Math.floor(CZ + Math.cos(a) * (r + 1)) };
    }
    return null;
  };
  // A badge is sewn on flat, facing forwards, and padded behind so it does not float.
  const stamp = (u, y, rows, colours, who, proud = 0) => {
    const spot = outside(u, y);
    if (!spot) return;
    const face = spot.z + 1 + proud;
    rows.forEach((row, r) => [...row].forEach((letter, c) => {
      const [x, h] = [spot.x + c - (row.length >> 1), y + (rows.length >> 1) - r];
      if (letter === '.' || h <= HEM || h >= TOP) return;
      let back = face;
      while (back > face - 4 && !cell[at(x, h, back - 1)]) back--;
      for (let z = back; z <= face; z++) put(x, h, z, colours[letter], who);
      for (let z = face + 1; z < face + 5; z++) if (MIX[cell[at(x, h, z)]] === WOOL) put(x, h, z, 0);
    }));
  };
  const taken = [];
  let lamp = null;
  const kept = worn(stitches);
  stitches.forEach((stitch, index) => {
    if (!kept.has(stitch)) return;
    const seed = hash(`${stitch.at}:${stitch.kind}:${stitch.of}`);
    const wide = { star: 4.6, skull: 4.8, patch: 4.6, bauble: 3.7 }[stitch.kind] ?? 2.6;
    // The emptiest of a few places, so the first week is tidy and the second is not.
    let spot = null;
    for (let go = 0; go < 26; go++) {
      const r = hash(`${seed}:${go}`);
      const here = { u: -14 + (r % 28), y: HEM + 5 + ((r >>> 9) % (TOP - HEM - 11)) };
      here.room = taken.reduce((least, other) => Math.min(least, Math.hypot(here.u - other.u, here.y - other.y) - other.wide), 99) - wide;
      if (!spot || here.room > spot.room) spot = here;
    }
    taken.push({ ...spot, wide });
    const { u, y } = spot;
    const who = index + 1;
    if (stitch.kind === 'light') {
      if (lamp) { const steps = Math.ceil(Math.hypot(u - lamp.u, y - lamp.y) * 1.3); for (let s = 1; s < steps; s++) { const t = s / steps; const wy = Math.round(lamp.y + (y - lamp.y) * t - Math.sin(t * Math.PI) * 3) + 2; const wu = Math.round(lamp.u + (u - lamp.u) * t); const o = outside(wu, wy); if (o && wy < TOP - 2 && wy > HEM + 1 && !owner[at(o.x, wy, o.z)] && MIX[cell[at(Math.floor(o.x), wy, Math.max(0, o.z - 1))]] === WOOL) put(o.x, wy, o.z, C.wire); } }
      lamp = { u, y };
      stamp(u, y, ['kk', 'LL', 'LL', 'LL'], { k: C.wire, L: BULBS[seed % BULBS.length] }, who);
    } else if (stitch.kind === 'bauble') {
      const [c, shine, low] = BAUBLES[hash(stitch.of) % BAUBLES.length];
      stamp(u, y, ['..g..', '.ooo.', 'ohooo', 'ooool', 'oooll', '.lll.'], { g: C.gold, o: c, h: shine, l: low }, who);
    } else if (stitch.kind === 'star') {
      const digits = String(stitch.of);
      const rows = Array.from({ length: 7 }, (_, r) => Array.from({ length: digits.length * 4 + 1 }, (_, c) => (r % 6 === 0 && (c === 0 || c === digits.length * 4)) ? '.' : 'g'));
      [...digits].forEach((digit, d) => FIGURES[digit]?.forEach((row, r) => [...row].forEach((on, c) => { if (on === '#') rows[r + 1][d * 4 + 1 + c] = 'k'; })));
      stamp(u, y, rows.map(row => row.join('')), { g: C.gold, k: C.ink }, who);
    } else if (stitch.kind === 'skull') stamp(u, y, ['.wwwww.', 'wwwwwww', 'wkkwkkw', 'wkkwkkw', 'wwwkwww', '.wwwww.', '.w.w.w.'], { w: C.bone, k: C.ink }, who);
    else if (stitch.kind === 'patch') stamp(u, y, ['tctctct', 'ccccccc', 'tcccccc', 'cccccct', 'tcccccc', 'tctctct'], { t: C.thread, c: C.canvas }, who);
    else stamp(u, y, ['ggg', 'ghg', 'ggg'], { g: C.gold, h: C.goldLow }, who);
  });
  return { cell, owner };
}
const FIGURES = {
  0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['###', '..#', '###', '#..', '###'], 3: ['###', '..#', '.##', '..#', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'],
  5: ['###', '#..', '###', '..#', '###'], 6: ['###', '#..', '###', '#.#', '###'], 7: ['###', '..#', '.#.', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'], 9: ['###', '#.#', '###', '..#', '###'],
};

/** Her head turns further than the rest of her, so she looks along the rail. Worked out in her own frame, then laid on the grid. */
const HEAD = { y: 70, turn: 0.42 };
function headAt(x, y, z, { shut, open }) {
  const side = Math.abs(x);
  // Hat: a captain's tricorne, trimmed for the season.
  const ring = Math.hypot(x, z + 1);
  const corner = 13 + 3.4 * Math.cos(3 * Math.atan2(x, z + 1));
  const brim = 8 + Math.max(0, ring - 8.5) * 0.85;
  if (ring < corner && y >= brim && y < brim + 1.9) return ring > corner - 1.6 ? C.gold : C.navy;
  if (ring < 8.6 && y >= 8 && y < 11) return C.fur;
  if (ring < 8 - Math.max(0, y - 14) * 1.4 && y >= 11 && y < 17) return y > 15 ? C.navyLow : C.navy;
  if (Math.hypot(x + 1, y - 13.4, z + 1 + corner) < 3.3) return C.fur;
  if (x < -5 && x > -10.5 && y > 10 && y < 14.5) { const berry = Math.hypot(y - 12, z - 1); if (berry < 1.3 && x < -7) return C.berry; if (x < -6.4 && Math.abs(y - 12) + Math.abs(z - 1) * 0.55 < 2.9) return C.leaf; }
  // Beak: a great hooked thing.
  const out = z - 8;
  if (out > 0 && out < 10) {
    const wide = 5.2 - out * 0.34;
    const roof = 5 - out * out * 0.095;
    const floor = -2.4 - Math.max(0, out - 4) ** 1.5 * 0.36;
    if (side < wide && y < roof && y > floor) return y < -4.2 ? C.creamLow : C.cream;
    const drop = open ? 3 : 0;
    if (out < 5 && side < 3.2 && y > -6 - drop && y < -2.4 - drop) return C.horn;
    if (open && out < 4.6 && side < 2.4 && y > -5.6 && y < -2.4) return C.tongue;
  }
  if (Math.abs(x / 11.2) ** 2.4 + Math.abs(y / 10.6) ** 2.4 + Math.abs(z / 11) ** 2.4 >= 1) return 0;
  // Face: a bare white cheek with pin feathers, and an eye that has seen your trades.
  if (side > 5.5 && z > -2 && y > -6.5 && y < 6.6 - Math.max(0, z - 2) * 0.35) {
    const [ez, ey] = [z - 3.2, y - 0.8];
    if (side > 6.4) {
      const lid = 2.4 - ez * 0.5;
      if (ey > lid && ey < lid + 1.9 && Math.abs(ez) < 4.6) return C.brow;
      if (ey >= lid + 1.9) return C.red;
      if (Math.abs(ez) < 3.1 && ey > -3 && ey < lid) {
        if (shut) return ey > -0.8 && ey < 0.8 ? C.ink : C.white;
        return ez > -0.6 && ez < 2 && ey > -1.5 && ey < 1.3 ? C.ink : C.yellow;
      }
    }
    if (y < -3 && mod(Math.floor(y), 2) === 0 && mod(Math.floor(z) + Math.floor(y), 3) === 0) return C.ink;
    return C.white;
  }
  return y < -8 ? C.redLow : C.red;
}
function wearHead(cell, owner, face) {
  const [cos, sin] = [Math.cos(HEAD.turn), Math.sin(HEAD.turn)];
  for (let y = 60; y < Y; y++) for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) {
    const [gx, gz] = [x + 0.5 - CX, z + 0.5 - CZ];
    const c = headAt(gx * cos - gz * sin, y + 0.5 - HEAD.y, gx * sin + gz * cos, face);
    if (c) { cell[at(x, y, z)] = c; owner[at(x, y, z)] = 0; }
  }
}

/**
 * Looks at her. One ray to a pixel through the blocks, then one from what it hit towards the sun.
 * `rows` limits it to part of the picture, for a blink.
 */
function look({ cell, owner }, width, height, rows = [0, height]) {
  const scale = height / 104;
  const [cy, sy, cp, sp] = [Math.cos(YAW), Math.sin(YAW), Math.cos(PITCH), Math.sin(PITCH)];
  const eye = [-sy * cp, sp, cy * cp];
  const right = [cy, 0, sy];
  const up = [sy * sp, cp, -cy * sp];
  const mid = [CX + 0.5, 45.5, CZ];
  const lamps = [];
  for (let i = 0; i < cell.length; i++) if (MIX[cell[i]] === GLOW) lamps.push([i % X, Math.floor(i / (X * Z)), Math.floor(i / X) % Z, RGB[cell[i]]]);
  const solid = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < X && y < Y && z < Z && cell[at(x, y, z)] > 0;
  const march = (ox, oy, oz, dx, dy, dz, most) => {
    let [x, y, z] = [Math.floor(ox), Math.floor(oy), Math.floor(oz)];
    const [ix, iy, iz] = [Math.sign(dx), Math.sign(dy), Math.sign(dz)];
    const [ax, ay, az] = [Math.abs(1 / dx), Math.abs(1 / dy), Math.abs(1 / dz)];
    let tx = (ix > 0 ? x + 1 - ox : ox - x) * ax;
    let ty = (iy > 0 ? y + 1 - oy : oy - y) * ay;
    let tz = (iz > 0 ? z + 1 - oz : oz - z) * az;
    let face = 0;
    let t = 0;
    for (let n = 0; n < most; n++) {
      if (x >= 0 && y >= 0 && z >= 0 && x < X && y < Y && z < Z) { if (cell[x + X * (z + Z * y)]) return { x, y, z, t, face }; }
      else if ((ix < 0 && x < 0) || (iy < 0 && y < 0) || (iz < 0 && z < 0) || (ix > 0 && x >= X) || (iy > 0 && y >= Y) || (iz > 0 && z >= Z)) return null;
      if (tx < ty && tx < tz) { x += ix; t = tx; tx += ax; face = 0; } else if (ty < tz) { y += iy; t = ty; ty += ay; face = 1; } else { z += iz; t = tz; tz += az; face = 2; }
    }
    return null;
  };
  const high = rows[1] - rows[0];
  const image = new Uint8ClampedArray(width * high * 4);
  const depth = new Float32Array(width * high);
  const whose = new Uint16Array(width * high);
  for (let py = 0; py < high; py++) for (let px = 0; px < width; px++) {
    const a = (px + 0.5 - width / 2) / scale;
    const b = (height / 2 - py - rows[0] - 0.5) / scale;
    const o = [0, 1, 2].map(i => mid[i] + right[i] * a + up[i] * b + eye[i] * 70);
    const hit = march(o[0], o[1], o[2], -eye[0], -eye[1], -eye[2], 260);
    if (!hit) continue;
    const { x, y, z, t, face } = hit;
    const p = [o[0] - eye[0] * t, o[1] - eye[1] * t, o[2] - eye[2] * t];
    const normal = face === 0 ? [-1, 0, 0] : face === 1 ? [0, 1, 0] : [0, 0, 1];
    const c = cell[at(x, y, z)];
    const kind = MIX[c];
    // Where on the face: across and up.
    const fx = face === 0 ? p[2] - z : p[0] - x;
    const fy = face === 1 ? 1 - (p[2] - z) : p[1] - y;
    // Corners are darker where blocks meet.
    const shade = (i, j) => {
      const [na, nb] = [i < 0.5 ? -1 : 1, j < 0.5 ? -1 : 1];
      const [qx, qy, qz] = [x + normal[0], y + normal[1], z + normal[2]];
      const s = face === 0 ? [solid(qx, qy, qz + na), solid(qx, qy + nb, qz), solid(qx, qy + nb, qz + na)] : face === 1 ? [solid(qx + na, qy, qz), solid(qx, qy, qz - nb), solid(qx + na, qy, qz - nb)] : [solid(qx + na, qy, qz), solid(qx, qy + nb, qz), solid(qx + na, qy + nb, qz)];
      return (s[0] ? Math.abs(i - 0.5) * 2 : 0) + (s[1] ? Math.abs(j - 0.5) * 2 : 0) + (s[2] ? Math.abs(i - 0.5) * Math.abs(j - 0.5) * 3 : 0);
    };
    let light = [0.98, 1.16, 0.88][face];
    const dark = kind !== GLOW && march(p[0] + normal[0] * 0.02 + SUN[0] * 0.03, p[1] + normal[1] * 0.02 + SUN[1] * 0.03, p[2] + normal[2] * 0.02 + SUN[2] * 0.03, ...SUN, 90);
    if (dark) light *= 0.66;
    light *= 1 - Math.min(0.34, shade(fx, fy) * 0.17);
    light *= 1 + ((hash3(x, y, z) & 15) - 7.5) * 0.0055;
    if (kind === WOOL && face !== 1) {
      const v = fy + Math.abs(fx - 0.5) * 0.9;
      const loop = v - Math.floor(v);
      light *= loop < 0.2 || Math.abs(fx - 0.5) < 0.07 ? 0.8 : loop > 0.72 ? 1.07 : 1;
    } else if (kind === METAL) light *= fy > 0.8 ? 1.12 : 1;
    if (kind === GLOW) light = 1.12;
    let [r, g, bl] = RGB[c].map(n => n * light);
    if (dark) { r *= 0.94; bl = bl * 1.05 + 5; }
    let glow = 0;
    let tinted = null;
    for (const [lx, ly, lz, tint] of lamps) { const far = Math.hypot(lx - x, ly - y, lz - z); if (far > 0 && far < 5) { const k = Math.ceil((1 - far / 5) * 4) / 4 * 0.34; if (k > glow) [glow, tinted] = [k, tint]; } }
    if (tinted && kind !== GLOW) { r += tinted[0] * glow; g += tinted[1] * glow; bl += tinted[2] * glow; }
    const i = py * width + px;
    depth[i] = t;
    whose[i] = owner[at(x, y, z)];
    image.set([r, g, bl, 255], i * 4);
  }
  // An ink edge round her, and wherever one part of her stands well in front of another.
  const edge = Math.max(1, Math.round(scale * 0.3));
  const inked = image.slice();
  for (let py = 0; py < high; py++) for (let px = 0; px < width; px++) {
    const i = py * width + px;
    const here = depth[i] || 1e9;
    let nearest = here;
    for (const [dx, dy] of [[-edge, 0], [edge, 0], [0, -edge], [0, edge], [-edge, -edge], [edge, edge], [-edge, edge], [edge, -edge]]) {
      const [qx, qy] = [px + dx, py + dy];
      if (qx >= 0 && qy >= 0 && qx < width && qy < high) { const d = depth[qy * width + qx]; if (d && d < nearest) nearest = d; }
    }
    if (here - nearest > (depth[i] ? 5.5 : 0)) inked.set([7, 19, 27, 255], i * 4);
  }
  return { image: inked, whose, width, height: high, top: rows[0] };
}
const hash3 = (x, y, z) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 7;

/** The three faces she pulls. The first is the whole of her. The others are only her head. */
export function knitted(stitches, height, tell) {
  const width = Math.round(height * 0.86);
  const body = model(stitches);
  const wear = face => { const it = { cell: body.cell.slice(), owner: body.owner.slice() }; wearHead(it.cell, it.owner, face); return it; };
  tell('plain', look(wear({}), width, height));
  const head = [0, Math.round(height * 0.47)];
  tell('shut', look(wear({ shut: true }), width, height, head));
  tell('open', look(wear({ open: true }), width, height, head));
}
