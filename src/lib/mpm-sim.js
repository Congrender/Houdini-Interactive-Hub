// MPM 2D (MLS-MPM) rút gọn: hạt mang biến dạng, lưới tính lực. Không phải MPM Solver của Houdini.
const G = 64;
/** E: độ cứng, hard: cứng lên khi bị nén, [min, max]: giới hạn biến dạng trước khi vật liệu gãy hoặc lún hẳn. */
export const MATERIALS = { snow: { E: 1400, hard: 8, limit: [0.975, 1.0055] }, jello: { E: 260, hard: 0 }, water: { E: 260, liquid: true }, soil: { E: 700, hard: 0.5, limit: [0.985, 1.0005] } };

export function createMpm(material, stiffness = 1, count = 2000) {
  const m = MATERIALS[material], n = count, x = new Float32Array(n * 2), v = new Float32Array(n * 2), C = new Float32Array(n * 4), F = new Float32Array(n * 4), J = new Float32Array(n).fill(1);
  const R = 0.15, spots = [[0.5, 0.62]], g = new Float32Array(G * G * 3), dx = 1 / G, dt = 2.2e-4, vol = (Math.PI * R * R) / n, mass = vol;
  for (let i = 0; i < n; i++) {
    // Rải đều trong hình tròn theo xoắn ốc.
    const r = R * Math.sqrt((i + 0.5) / n), a = i * 2.39996;
    x[i * 2] = spots[0][0] - 0.12 + r * Math.cos(a); x[i * 2 + 1] = spots[0][1] + r * Math.sin(a);
    v[i * 2] = 0.9; v[i * 2 + 1] = -1.5; F[i * 4] = F[i * 4 + 3] = 1;
  }
  const mu0 = m.E * stiffness / 2.4, la0 = m.E * stiffness * 0.2 / (1.2 * 0.6);
  const drag = m.liquid ? 0.9988 : 1; // nước thật tắt dần do xoáy nhỏ mà lưới này không thấy
  // Bậc thang ở góc phải để vật va vào.
  const solid = (i, j) => (i > 45 && j < 14);
  const wx = new Float32Array(3), wy = new Float32Array(3);
  const weigh = (f, w) => { w[0] = 0.5 * (1.5 - f) * (1.5 - f); w[1] = 0.75 - (f - 1) * (f - 1); w[2] = 0.5 * (f - 0.5) * (f - 0.5); };

  function substep() {
    g.fill(0);
    for (let p = 0; p < n; p++) {
      const p2 = p * 2, p4 = p * 4, X = x[p2] / dx, Y = x[p2 + 1] / dx, bi = Math.floor(X - 0.5), bj = Math.floor(Y - 0.5), fx = X - bi, fy = Y - bj;
      weigh(fx, wx); weigh(fy, wy);
      let s00, s01, s10, s11;
      const a = F[p4], b = F[p4 + 1], c = F[p4 + 2], d = F[p4 + 3], det = a * d - b * c;
      if (m.liquid) { const P = la0 * 2.2 * (J[p] - 1) * J[p]; s00 = s11 = P; s01 = s10 = 0; }
      else {
        const h = m.hard ? Math.min(Math.exp(m.hard * (1 - J[p])), 6) : 1, mu = mu0 * h, la = la0 * h;
        // Phần xoay R của phép phân rã cực: ứng suất = 2μ(F - R)Fᵀ + λ(J - 1)J.
        const q = a + d, r = c - b, l = Math.hypot(q, r) || 1e-9, co = q / l, si = r / l, k = la * (det - 1) * det;
        s00 = 2 * mu * ((a - co) * a + (b + si) * b) + k; s01 = 2 * mu * ((a - co) * c + (b + si) * d);
        s10 = 2 * mu * ((c - si) * a + (d - co) * b); s11 = 2 * mu * ((c - si) * c + (d - co) * d) + k;
      }
      const f = -dt * vol * 4 / dx / dx, A0 = f * s00 + mass * C[p4], A1 = f * s01 + mass * C[p4 + 1], A2 = f * s10 + mass * C[p4 + 2], A3 = f * s11 + mass * C[p4 + 3];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const w = wx[i] * wy[j], ox = (i - fx) * dx, oy = (j - fy) * dx, k = ((bi + i) * G + bj + j) * 3;
        g[k] += w * (mass * v[p2] + A0 * ox + A1 * oy); g[k + 1] += w * (mass * v[p2 + 1] + A2 * ox + A3 * oy); g[k + 2] += w * mass;
      }
    }
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
      const k = (i * G + j) * 3;
      if (!g[k + 2]) continue;
      g[k] /= g[k + 2]; g[k + 1] = g[k + 1] / g[k + 2] - 9.8 * dt * 1.4;
      if (i < 3 && g[k] < 0) g[k] = 0;
      if (i > G - 4 && g[k] > 0) g[k] = 0;
      if (j < 3 && g[k + 1] < 0) { const grip = -g[k + 1] * (m.liquid ? 0.05 : 0.6); g[k + 1] = 0; g[k] = Math.sign(g[k]) * Math.max(0, Math.abs(g[k]) - grip); }
      if (solid(i, j)) { if (solid(i, j + 1)) g[k] = Math.min(0, g[k]); else g[k] *= m.liquid ? 1 : 0.7; if (g[k + 1] < 0 && j > 9) g[k + 1] = 0; }
    }
    for (let p = 0; p < n; p++) {
      const p2 = p * 2, p4 = p * 4, X = x[p2] / dx, Y = x[p2 + 1] / dx, bi = Math.floor(X - 0.5), bj = Math.floor(Y - 0.5), fx = X - bi, fy = Y - bj;
      weigh(fx, wx); weigh(fy, wy);
      let vx = 0, vy = 0, c0 = 0, c1 = 0, c2 = 0, c3 = 0;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const w = wx[i] * wy[j], k = ((bi + i) * G + bj + j) * 3, a = g[k], b = g[k + 1], ox = i - fx, oy = j - fy; vx += w * a; vy += w * b; c0 += w * a * ox; c1 += w * a * oy; c2 += w * b * ox; c3 += w * b * oy; }
      const s = 4 / dx;
      C[p4] = c0 * s; C[p4 + 1] = c1 * s; C[p4 + 2] = c2 * s; C[p4 + 3] = c3 * s;
      v[p2] = vx * drag; v[p2 + 1] = vy * drag;
      x[p2] = Math.max(2.6 * dx, Math.min(1 - 2.6 * dx, x[p2] + dt * vx)); x[p2 + 1] = Math.max(2.6 * dx, Math.min(1 - 2.6 * dx, x[p2 + 1] + dt * vy));
      if (m.liquid) { J[p] = Math.max(0.6, Math.min(1.02, J[p] * (1 + dt * (C[p4] + C[p4 + 3])))); continue; }
      let a = F[p4], b = F[p4 + 1], c = F[p4 + 2], d = F[p4 + 3];
      const e = 1 + dt * C[p4], f = dt * C[p4 + 1], q = dt * C[p4 + 2], r = 1 + dt * C[p4 + 3];
      [a, b, c, d] = [e * a + f * c, e * b + f * d, q * a + r * c, q * b + r * d];
      if (m.limit) { // SVD 2×2, rồi kẹp độ giãn: phần vượt quá là biến dạng vĩnh viễn.
        const E = (a + d) / 2, H = (a - d) / 2, K = (c + b) / 2, L = (c - b) / 2, Q = Math.hypot(E, L), W = Math.hypot(H, K), t1 = Math.atan2(K, H), t2 = Math.atan2(L, E), u = (t2 + t1) / 2, o = (t2 - t1) / 2;
        const s1 = Math.max(m.limit[0], Math.min(m.limit[1], Q + W)), s2 = Math.max(m.limit[0], Math.min(m.limit[1], Q - W)), old = a * d - b * c;
        const cu = Math.cos(u), su = Math.sin(u), co = Math.cos(o), so = Math.sin(o);
        a = cu * s1 * co - su * s2 * so; b = -cu * s1 * so - su * s2 * co; c = su * s1 * co + cu * s2 * so; d = -su * s1 * so + cu * s2 * co;
        J[p] = Math.max(0.6, Math.min(m.hard > 2 ? 20 : 3, J[p] * old / (s1 * s2)));
      }
      F[p4] = a; F[p4 + 1] = b; F[p4 + 2] = c; F[p4 + 3] = d;
    }
  }
  const measure = () => { let lo = 1, hi = 0, top = 0; const xs = [...Array(n).keys()].map(i => x[i * 2]).sort((a, b) => a - b); lo = xs[Math.floor(n * 0.03)]; hi = xs[Math.floor(n * 0.97)]; const ys = [...Array(n).keys()].map(i => x[i * 2 + 1]).sort((a, b) => a - b); top = ys[Math.floor(n * 0.97)] - ys[Math.floor(n * 0.03)]; return { width: hi - lo, height: top }; };
  return { x, v, J, n, G, frame: () => { for (let i = 0; i < 38; i++) substep(); }, measure };
}
