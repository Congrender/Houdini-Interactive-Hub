// Địa hình dạng lưới độ cao: nhiễu tạo núi, rồi thả từng giọt nước cho chảy, bào và bồi đất.
// Rút gọn, không phải HeightField Erode.
import { noise } from "./mini-vex.js";
export const SIZE = 2000; // mét

export function terrain({ spacing, amplitude, element, frames }) {
  const n = Math.round(SIZE / spacing) + 1, h = new Float32Array(n * n), cut = new Float32Array(n * n);
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    let v = 0, a = 1, f = 1 / element, sum = 0;
    for (let o = 0; o < 6; o++) { v += a * (1 - Math.abs(2 * noise([x * spacing * f + 31, z * spacing * f + 17, o * 9]) - 1)); sum += a; a *= 0.45; f *= 2.1; }
    h[z * n + x] = amplitude * ((v / sum) ** 2 * 1.35 - 0.1);
  }
  const base = h.slice(), drops = Math.round(frames * n * n * 0.022);
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let d = 0; d < drops; d++) {
    let x = next() * (n - 2), z = next() * (n - 2), dx = 0, dz = 0, speed = 1, water = 1, soil = 0;
    for (let s = 0; s < 40; s++) {
      const i = Math.floor(x), j = Math.floor(z), u = x - i, w = z - j, k = j * n + i;
      const [a, b, c, e] = [h[k], h[k + 1], h[k + n], h[k + n + 1]], gx = (b - a) * (1 - w) + (e - c) * w, gz = (c - a) * (1 - u) + (e - b) * u;
      const old = a * (1 - u) * (1 - w) + b * u * (1 - w) + c * (1 - u) * w + e * u * w;
      dx = dx * 0.3 - gx * 0.7; dz = dz * 0.3 - gz * 0.7;
      const l = Math.hypot(dx, dz);
      if (l < 1e-6) break;
      dx /= l; dz /= l; x += dx; z += dz;
      if (x < 0 || z < 0 || x >= n - 1 || z >= n - 1) break;
      const I = Math.floor(x), J = Math.floor(z), U = x - I, W = z - J, K = J * n + I;
      const drop = old - (h[K] * (1 - U) * (1 - W) + h[K + 1] * U * (1 - W) + h[K + n] * (1 - U) * W + h[K + n + 1] * U * W);
      const room = Math.max(drop, 0.01 * spacing) * speed * water * 2.2;
      const change = soil > room || drop < 0 ? -(drop < 0 ? Math.min(-drop, soil) : (soil - room) * 0.25) : Math.min((room - soil) * 0.22, Math.max(drop, 0));
      soil += change;
      for (const [q, m] of [[k, (1 - u) * (1 - w)], [k + 1, u * (1 - w)], [k + n, (1 - u) * w], [k + n + 1, u * w]]) h[q] -= change * m;
      speed = Math.sqrt(Math.max(0.05, speed * speed + drop / spacing * 1.5));
      water *= 0.96;
    }
  }
  const slope = new Float32Array(n * n);
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    const k = z * n + x, l = h[z * n + Math.max(0, x - 1)], r = h[z * n + Math.min(n - 1, x + 1)], t = h[Math.max(0, z - 1) * n + x], b = h[Math.min(n - 1, z + 1) * n + x];
    slope[k] = Math.atan(Math.hypot(r - l, b - t) / (2 * spacing)) * 180 / Math.PI;
    cut[k] = base[k] - h[k];
  }
  return { n, h, slope, cut };
}
