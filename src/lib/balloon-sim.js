// Quả bóng Vellum: lưới tam giác có ràng buộc Stretch, và một ràng buộc Pressure giữ thể tích bên trong.
export function createBalloon() {
  const t = (1 + Math.sqrt(5)) / 2, R = 0.5, verts = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(v => v.map(x => x / Math.hypot(...v)));
  let tri = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (let l = 0; l < 3; l++) {
    const known = new Map(), half = (a, b) => { const k = Math.min(a, b) * 1e5 + Math.max(a, b); if (!known.has(k)) { const m = verts[a].map((x, i) => x + verts[b][i]), d = Math.hypot(...m); known.set(k, verts.push(m.map(x => x / d)) - 1); } return known.get(k); };
    const next = [];
    for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = tri.slice(i, i + 3), [x, y, z] = [half(a, b), half(b, c), half(c, a)]; next.push(a, x, z, b, y, x, c, z, y, x, y, z); }
    tri = next;
  }
  const n = verts.length, p = new Float32Array(n * 3), v = new Float32Array(n * 3), old = new Float32Array(n * 3), grad = new Float32Array(n * 3);
  verts.forEach((q, i) => p.set([q[0] * R, q[1] * R + 0.75, q[2] * R], i * 3));
  const edges = new Map(), across = [];
  for (let i = 0; i < tri.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = tri[i + k], b = tri[i + (k + 1) % 3], c = tri[i + (k + 2) % 3], key = Math.min(a, b) * 1e5 + Math.max(a, b);
    if (edges.has(key)) across.push([edges.get(key), c]); else edges.set(key, c);
  }
  const dist = (a, b) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
  const links = [...edges.keys()].map(k => [Math.floor(k / 1e5), k % 1e5]).map(([a, b]) => [a, b, dist(a, b), 0]).concat(across.map(([a, b]) => [a, b, dist(a, b), 1]));
  const lambda = new Float32Array(links.length);
  const volume = () => { let s = 0; for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [tri[i] * 3, tri[i + 1] * 3, tri[i + 2] * 3]; s += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); } return s / 6; };
  const rest = volume();

  function step(dt, { pressure, scale, stretch }) {
    const sub = 4, h = dt / sub, soft = [10 ** -stretch / h / h, 10 / h / h], softV = 2e-6 / h / h;
    for (let s = 0; s < sub; s++) {
      old.set(p);
      lambda.fill(0);
      let lv = 0;
      for (let i = 0; i < n; i++) { v[i * 3 + 1] -= 9.81 * h; for (let a = 0; a < 3; a++) { v[i * 3 + a] *= 1 - 1.5 * h; p[i * 3 + a] += v[i * 3 + a] * h; } }
      for (let q = 0; q < 8; q++) {
        links.forEach(([i, j, len, bend], k) => {
          const a = i * 3, b = j * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], l = Math.hypot(dx, dy, dz) || 1e-6, c = soft[bend], x = (l - len - c * lambda[k]) / (2 + c), f = x / l;
          lambda[k] += x;
          p[a] += f * dx; p[a + 1] += f * dy; p[a + 2] += f * dz; p[b] -= f * dx; p[b + 1] -= f * dy; p[b + 2] -= f * dz;
        });
        if (pressure) {
          grad.fill(0);
          for (let i = 0; i < tri.length; i += 3) for (let k = 0; k < 3; k++) {
            const a = tri[i + k] * 3, b = tri[i + (k + 1) % 3] * 3, c = tri[i + (k + 2) % 3] * 3;
            grad[a] += (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) / 6; grad[a + 1] += (p[b + 2] * p[c] - p[b] * p[c + 2]) / 6; grad[a + 2] += (p[b] * p[c + 1] - p[b + 1] * p[c]) / 6;
          }
          let sum = 0;
          for (const g of grad) sum += g * g;
          const x = (rest * scale - volume() - softV * lv) / (sum + softV);
          lv += x;
          for (let k = 0; k < p.length; k++) p[k] += grad[k] * x;
        }
        for (let i = 0; i < n; i++) { const k = i * 3; if (p[k + 1] < 0.01) { p[k + 1] = 0.01; p[k] = old[k]; p[k + 2] = old[k + 2]; } }
      }
      for (let k = 0; k < p.length; k++) v[k] = (p[k] - old[k]) / h;
    }
    // Giữ bóng ở giữa khung nhìn, vì sàn mô phỏng không đủ ma sát để nó khỏi lăn.
    for (const a of [0, 2]) { let s = 0; for (let i = 0; i < n; i++) s += p[i * 3 + a]; for (let i = 0; i < n; i++) p[i * 3 + a] -= s / n; }
  }
  const measure = () => { let lo = 9, hi = -9, w0 = 9, w1 = -9; for (let i = 0; i < n; i++) { lo = Math.min(lo, p[i * 3 + 1]); hi = Math.max(hi, p[i * 3 + 1]); w0 = Math.min(w0, p[i * 3]); w1 = Math.max(w1, p[i * 3]); } return { volume: volume() / rest, height: hi - lo, width: w1 - w0 }; };
  return { p, tri, step, measure };
}
