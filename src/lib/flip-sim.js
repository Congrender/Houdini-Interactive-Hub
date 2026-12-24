// Chất lỏng FLIP 2D: hạt mang vận tốc, lưới giữ cho nước không bị nén. Rút gọn, không phải FLIP Solver.
export const ROOM = { width: 1.6, height: 1.2 }, GLASS = { left: 0.55, right: 1.05, top: 0.62, wall: 0.045 }, TAP = { x: 0.8, y: 1.12 };

export function createFlip(separation) {
  const h = separation * 2, nx = Math.ceil(ROOM.width / h), ny = Math.ceil(ROOM.height / h) + 1, size = (nx + 1) * (ny + 1);
  const make = () => new Float32Array(size), at = (x, y) => x + y * (nx + 1);
  const u = make(), v = make(), wu = make(), wv = make(), pu = make(), pv = make(), open = make(), fluid = new Uint8Array(size), density = make();
  const inGlass = (x, y) => (y < 0.02) || (y < GLASS.wall + 0.02 && x > GLASS.left - GLASS.wall && x < GLASS.right + GLASS.wall) || (y < GLASS.top && ((x > GLASS.left - GLASS.wall && x < GLASS.left) || (x > GLASS.right && x < GLASS.right + GLASS.wall)));
  for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) {
    // Thành ly mỏng hơn một ô vẫn phải chặn được nước, nên lấy mẫu nhiều chỗ trong ô.
    let solid = y === 0;
    for (let a = 0.1; a < 1 && !solid; a += 0.2) for (let b = 0.1; b < 1; b += 0.4) if (inGlass((x + a) * h, (y + b) * h)) { solid = true; break; }
    open[at(x, y)] = solid ? 0 : 1;
  }
  let px = [], py = [], vx = [], vy = [], debt = 0, lost = 0, rest = 0, time = 0;
  const cell = (x, y) => at(Math.max(0, Math.min(nx, Math.floor(x / h))), Math.max(0, Math.min(ny, Math.floor(y / h))));

  function spread(q, w, value, x, y, ox, oy) {
    const X = Math.max(0, Math.min(nx - 0.001, x / h - ox)), Y = Math.max(0, Math.min(ny - 0.001, y / h - oy)), i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, k = at(i, j);
    const m = [(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b], c = [k, k + 1, k + nx + 1, k + nx + 2];
    for (let t = 0; t < 4; t++) { q[c[t]] += m[t] * value; w[c[t]] += m[t]; }
  }
  function sample(q, was, x, y, ox, oy) {
    const X = Math.max(0, Math.min(nx - 0.001, x / h - ox)), Y = Math.max(0, Math.min(ny - 0.001, y / h - oy)), i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, k = at(i, j);
    const f = r => (r[k] * (1 - a) + r[k + 1] * a) * (1 - b) + (r[k + nx + 1] * (1 - a) + r[k + nx + 2] * a) * b;
    return [f(q), f(was)];
  }

  function step(dt, { viscosity, pour, edge }) {
    time += dt;
    if (pour) {
      debt += 0.12 * dt / separation / separation;
      for (; debt > 1; debt--) { px.push(TAP.x + (Math.random() - 0.5) * 0.075); py.push(TAP.y - Math.random() * 0.9 * dt); vx.push(0); vy.push(-0.9); }
    }
    const keep = [];
    for (let i = 0; i < px.length; i++) {
      vy[i] -= 9.81 * 0.35 * dt;
      const speed = Math.hypot(vx[i], vy[i]), top = 0.9 * h / dt;
      if (speed > top) { vx[i] *= top / speed; vy[i] *= top / speed; }
      const x = px[i] + vx[i] * dt, y = py[i] + vy[i] * dt;
      if (open[cell(x, py[i])]) px[i] = x; else vx[i] = 0;
      if (open[cell(px[i], y)]) py[i] = y; else vy[i] = 0;
      // Ra khỏi domain thì hạt bị xóa.
      if (Math.abs(px[i] - ROOM.width / 2) > Math.min(edge / 2, ROOM.width / 2 - h * 1.05)) lost++; else keep.push(i);
    }
    if (keep.length < px.length) [px, py, vx, vy] = [px, py, vx, vy].map(a => keep.map(i => a[i]));
    push();
    u.fill(0); v.fill(0); wu.fill(0); wv.fill(0); fluid.fill(0); density.fill(0);
    const full = new Float32Array(size);
    for (let i = 0; i < px.length; i++) { fluid[cell(px[i], py[i])] = 1; spread(u, wu, vx[i], px[i], py[i], 0, 0.5); spread(v, wv, vy[i], px[i], py[i], 0.5, 0); spread(full, density, 0, px[i], py[i], 0.5, 0.5); }
    for (let k = 0; k < size; k++) { if (wu[k]) u[k] /= wu[k]; if (wv[k]) v[k] /= wv[k]; }
    if (!rest && px.length > 60 && time > 0.4) { let s = 0, n = 0; for (let k = 0; k < size; k++) if (fluid[k] && density[k] > 2) { s += density[k]; n++; } rest = Math.max(3.6, Math.min(4.6, s / (n || 1))); }
    pu.set(u); pv.set(v);
    if (viscosity) { // Độ nhớt: kéo vận tốc mỗi ô về gần các ô bên cạnh.
      const a = viscosity * dt / h / h;
      for (let q = 0; q < 12; q++) for (let y = 1; y < ny; y++) for (let x = 1; x < nx; x++) {
        const k = at(x, y);
        if (!fluid[k]) continue;
        for (const [f, was, w] of [[u, pu, wu], [v, pv, wv]]) { let s = 0, c = 0; for (const o of [k - 1, k + 1, k - nx - 1, k + nx + 1]) if (w[o] || !open[o]) { s += open[o] ? f[o] : 0; c++; } f[k] = (was[k] + a * s) / (1 + a * c); }
      }
    }
    for (let q = 0; q < 40; q++) for (let y = 1; y < ny; y++) for (let x = 1; x < nx; x++) {
      const k = at(x, y);
      if (!fluid[k]) continue;
      const l = open[k - 1], r = open[k + 1], b = open[k - nx - 1], t = open[k + nx + 1], s = l + r + b + t;
      if (!s) continue;
      let d = u[k + 1] * r - u[k] * l + v[k + nx + 1] * t - v[k] * b;
      if (rest && density[k] > rest) d -= (density[k] - rest) * 0.12;
      const g = -d / s * 1.7;
      u[k] -= l * g; u[k + 1] += r * g; v[k] -= b * g; v[k + nx + 1] += t * g;
    }
    for (let y = 1; y < ny; y++) for (let x = 1; x < nx; x++) { const k = at(x, y); if (!open[k] || !open[k - 1]) u[k] = 0; if (!open[k] || !open[k - nx - 1]) v[k] = 0; }
    const flip = viscosity ? 0.3 : 0.93;
    for (let i = 0; i < px.length; i++) { const [a, b] = sample(u, pu, px[i], py[i], 0, 0.5), [c, d] = sample(v, pv, px[i], py[i], 0.5, 0); vx[i] = a + flip * (vx[i] - b); vy[i] = c + flip * (vy[i] - d); }
  }
  /** Đẩy các hạt chồng lên nhau ra xa một chút. */
  function push() {
    const near = separation * 0.9, cols = Math.ceil(ROOM.width / near) + 1, bins = new Map();
    for (let i = 0; i < px.length; i++) { const k = Math.floor(px[i] / near) + cols * Math.floor(py[i] / near); const b = bins.get(k); if (b) b.push(i); else bins.set(k, [i]); }
    for (let i = 0; i < px.length; i++) {
      const k = Math.floor(px[i] / near) + cols * Math.floor(py[i] / near);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of bins.get(k + a + b * cols) ?? []) {
        if (j <= i) continue;
        const dx = px[i] - px[j], dy = py[i] - py[j], d = Math.hypot(dx, dy);
        if (d >= near || d < 1e-7) continue;
        const f = (near - d) / d * 0.3;
        for (const [n, s] of [[i, 1], [j, -1]]) { const x = px[n] + dx * f * s, y = py[n] + dy * f * s; if (open[cell(x, y)]) { px[n] = x; py[n] = y; } }
      }
    }
  }
  /** Mặt nước trong ly cao bao nhiêu so với miệng ly. */
  const level = () => { const ys = []; for (let i = 0; i < px.length; i++) if (px[i] > GLASS.left && px[i] < GLASS.right && Math.abs(px[i] - TAP.x) > 0.11 && py[i] < GLASS.top + h) ys.push(py[i]); if (ys.length < 60) return 0; ys.sort((a, b) => a - b); return Math.min(1, (ys[Math.floor(ys.length * 0.95)] - GLASS.wall) / (GLASS.top - GLASS.wall) / 0.95); };
  return { step, level, get count() { return px.length; }, get lost() { return lost; }, each: f => { for (let i = 0; i < px.length; i++) f(px[i], py[i], Math.hypot(vx[i], vy[i])); } };
}
