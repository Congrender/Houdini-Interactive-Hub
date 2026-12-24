// Bức tường vỡ kiểu Voronoi, dính bằng keo, bị một quả cầu bắn vào. Tính sẵn mọi khung hình.
// Rút gọn: các mảnh va chạm với mặt đất nhưng không va chạm với nhau. Không phải Bullet Solver.
export const WALL = { width: 3.6, height: 2.2, depth: 0.24 };
export const HIT = [0, 1.15];
export const FRAMES = 72;
const FPS = 24, IMPACT = 10, SUB = 6;
const random = (i, salt) => { const x = Math.sin(i * 91.7 + salt * 47.3 + 11.9) * 43758.5453; return x - Math.floor(x); };

/** Chia tường thành các đa giác lồi, mỗi đa giác quanh một điểm; nhớ luôn mảnh nào kề mảnh nào. */
export function fracture(count, dense) {
  const { width, height } = WALL;
  const points = Array.from({ length: count }, (_, i) => {
    if (dense && i % 5 < 3) { const a = random(i, 1) * Math.PI * 2, r = 0.6 * Math.sqrt(random(i, 2)); return [HIT[0] + Math.cos(a) * r, HIT[1] + Math.sin(a) * r]; }
    return [(random(i, 3) - 0.5) * width, random(i, 4) * height];
  });
  return points.map((p, i) => {
    let poly = [[-width / 2, 0], [width / 2, 0], [width / 2, height], [-width / 2, height]].map(at => ({ at, side: -1 }));
    // poly[k].side: mảnh nằm bên kia cạnh đi từ đỉnh k tới đỉnh k + 1 (-1 là mép tường).
    points.forEach((o, j) => {
      if (j === i) return;
      const nx = o[0] - p[0], ny = o[1] - p[1], limit = (o[0] ** 2 + o[1] ** 2 - p[0] ** 2 - p[1] ** 2) / 2;
      const over = poly.map(({ at }) => at[0] * nx + at[1] * ny - limit);
      if (over.every(d => d <= 0)) return;
      const next = [];
      poly.forEach((v, k) => {
        const l = (k + 1) % poly.length, a = over[k], b = over[l], w = poly[l].at;
        const cut = () => { const t = a / (a - b); return [v.at[0] + (w[0] - v.at[0]) * t, v.at[1] + (w[1] - v.at[1]) * t]; };
        if (a <= 0) { next.push(v); if (b > 0) next.push({ at: cut(), side: j }); }
        else if (b <= 0) next.push({ at: cut(), side: v.side });
      });
      poly = next;
    });
    let area = 0, cx = 0, cy = 0;
    poly.forEach(({ at: a }, k) => { const b = poly[(k + 1) % poly.length].at, c = a[0] * b[1] - b[0] * a[1]; area += c / 2; cx += (a[0] + b[0]) * c / 6; cy += (a[1] + b[1]) * c / 6; });
    return { poly, area, center: [cx / area, cy / area] };
  });
}

/** Lực truyền tới một điểm trên tường: mạnh nhất ở chỗ va, giảm nhanh ra xa. */
const load = (speed, x, y) => speed * (0.92 * Math.exp(-(((x - HIT[0]) ** 2 + (y - HIT[1]) ** 2) / 0.3)) + 0.08);

export function simulate({ count, dense, strength, vary, speed }) {
  const pieces = fracture(count, dense);
  // Keo: mỗi cạnh chung là một ràng buộc, đứt khi lực vượt Strength của nó.
  const parent = pieces.map((_, i) => i), find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  let bonds = 0, broken = 0;
  pieces.forEach((f, i) => f.poly.forEach(({ at, side }, k) => {
    if (side <= i || !pieces[side]) return;
    const b = f.poly[(k + 1) % f.poly.length].at;
    bonds++;
    if (load(speed, (at[0] + b[0]) / 2, (at[1] + b[1]) / 2) > strength * (1 - vary * random(i * 131 + side, 6))) broken++;
    else parent[find(i)] = find(side);
  }));
  const groups = new Map();
  pieces.forEach((_, i) => groups.set(find(i), [...(groups.get(find(i)) ?? []), i]));

  const bodies = [...groups.values()].map(members => {
    const mass = members.reduce((s, i) => s + pieces[i].area, 0);
    const com = [0, 1].map(k => members.reduce((s, i) => s + pieces[i].center[k] * pieces[i].area, 0) / mass);
    const feet = members.flatMap(i => pieces[i].poly.filter(v => v.at[1] < 1e-6).map(v => v.at[0]));
    const standing = feet.length > 1 && Math.max(...feet) - Math.min(...feet) > 0.9;
    const corners = members.flatMap(i => pieces[i].poly.flatMap(({ at }) => [-1, 1].map(s => [at[0] - com[0], at[1] - com[1], s * WALL.depth / 2])));
    const push = members.reduce((s, i) => s + load(speed, ...pieces[i].center) * pieces[i].area, 0) / mass;
    const turn = [0, 1].map(k => members.reduce((s, i) => s + (pieces[i].center[k] - com[k]) * load(speed, ...pieces[i].center) * pieces[i].area, 0) / mass);
    const inertia = Math.max(0.004, corners.reduce((s, c) => s + c[0] ** 2 + c[1] ** 2 + c[2] ** 2, 0) / corners.length * 0.55);
    const id = members[0], out = Math.min(1, push / 6);
    return {
      members, standing, corners, inertia, com: [...com, 0],
      p: [...com, 0], q: [0, 0, 0, 1],
      v: [(com[0] - HIT[0]) * push * 0.35, (com[1] - HIT[1]) * push * 0.3 + out * random(id, 8), -Math.max(0.35, push * 0.55)],
      // Mảnh bị đẩy lệch tâm thì xoay; thêm một chút ngẫu nhiên để không mảnh nào giống nhau.
      w: [-turn[1] * 0.4 / inertia * 0.3 - 0.3 + (random(id, 9) - 0.5) * 5 * out, turn[0] * 0.4 / inertia * 0.3 + (random(id, 10) - 0.5) * 5 * out, (random(id, 11) - 0.5) * 4 * out],
    };
  });

  const track = bodies.map(() => new Float32Array((FRAMES + 1) * 7));
  const dt = 1 / FPS / SUB;
  const rotate = (q, c) => {
    const [x, y, z, w] = q, tx = 2 * (y * c[2] - z * c[1]), ty = 2 * (z * c[0] - x * c[2]), tz = 2 * (x * c[1] - y * c[0]);
    return [c[0] + w * tx + y * tz - z * ty, c[1] + w * ty + z * tx - x * tz, c[2] + w * tz + x * ty - y * tx];
  };
  bodies.forEach((b, n) => {
    for (let f = 0; f <= FRAMES; f++) {
      track[n].set([...b.p, ...b.q], f * 7);
      if (b.standing || f < IMPACT) continue;
      for (let s = 0; s < SUB; s++) {
        b.v[1] -= 9.81 * dt;
        let deepest = 0;
        for (const c of b.corners) {
          const r = rotate(b.q, c), depth = -(b.p[1] + r[1]);
          if (depth <= 0) continue;
          deepest = Math.max(deepest, depth);
          const vel = [b.v[0] + b.w[1] * r[2] - b.w[2] * r[1], b.v[1] + b.w[2] * r[0] - b.w[0] * r[2], b.v[2] + b.w[0] * r[1] - b.w[1] * r[0]];
          if (vel[1] >= 0) continue;
          const jy = -vel[1] * 1.15 / (1 + (r[0] ** 2 + r[2] ** 2) / b.inertia);
          const slide = Math.hypot(vel[0], vel[2]) || 1, grip = Math.min(0.6 * jy, slide / (1 + r[1] ** 2 / b.inertia));
          const j = [-vel[0] / slide * grip, jy, -vel[2] / slide * grip];
          for (let k = 0; k < 3; k++) b.v[k] += j[k];
          b.w[0] += (r[1] * j[2] - r[2] * j[1]) / b.inertia;
          b.w[1] += (r[2] * j[0] - r[0] * j[2]) / b.inertia;
          b.w[2] += (r[0] * j[1] - r[1] * j[0]) / b.inertia;
        }
        if (deepest > 0) { b.p[1] += deepest * 0.4; for (let k = 0; k < 3; k++) { b.w[k] *= 0.985; b.v[k] *= 0.995; } }
        for (let k = 0; k < 3; k++) { b.p[k] += b.v[k] * dt; b.w[k] = Math.max(-25, Math.min(25, b.w[k])); }
        const [x, y, z, w] = b.q, [a, c, d] = b.w.map(v => v * dt / 2);
        const q = [x + a * w + c * z - d * y, y + c * w + d * x - a * z, z + d * w + a * y - c * x, w - a * x - c * y - d * z], l = Math.hypot(...q);
        b.q = q.map(v => v / l);
      }
    }
  });

  const flying = bodies.filter(b => !b.standing);
  const fallen = flying.reduce((s, b) => s + b.members.reduce((t, i) => t + pieces[i].area, 0), 0) / (WALL.width * WALL.height);
  // Cầu xuyên qua nếu có lỗ, nếu không thì bật lại.
  const through = flying.some(b => b.members.some(i => Math.hypot(pieces[i].center[0] - HIT[0], pieces[i].center[1] - HIT[1]) < 0.35));
  const ball = Array.from({ length: FRAMES + 1 }, (_, f) => {
    const t = (f - IMPACT) / FPS, touch = WALL.depth / 2 + 0.22;
    if (t <= 0) return [HIT[0], HIT[1], touch - speed * t];
    const fall = Math.sqrt(2 * (HIT[1] - 0.22) / 9.81), z = through ? -0.5 : 0.12;
    return [HIT[0], t < fall ? HIT[1] - 4.905 * t * t : 0.22, touch + z * speed * (Math.min(t, fall) + 0.4 * (1 - Math.exp(-Math.max(0, t - fall) / 0.4)))];
  });
  return { pieces, bodies, track, ball, bonds, broken, fallen, loose: flying.reduce((s, b) => s + b.members.length, 0), chunks: flying.length };
}
