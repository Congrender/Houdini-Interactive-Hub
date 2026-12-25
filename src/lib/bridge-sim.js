// Cây cầu chín tấm ván nối bằng ràng buộc glue, soft hoặc hard, rồi một quả tạ rơi vào giữa. Mặt cắt 2D, đơn vị mét.
export const PLANKS = 9, WIDTH = 6, FRAMES = 96, BALL = 0.32, DECK = 3;
const FPS = 24, SUB = 20, G = 9.81, LEN = WIDTH / PLANKS, X = i => -WIDTH / 2 + i * LEN;

export function simulate({ type, strength, stiffness, mass, height }) {
  const speed = Math.sqrt(2 * G * height), impulse = mass * speed, land = speed / G;
  if (type === "glue") return glue(impulse, strength, land, speed);
  // Mỗi tấm ván là hai đầu mút cách nhau LEN. Ràng buộc nối đầu tấm này với đầu tấm kia.
  // Ván dài hơn 3% so với khoảng trống, nên cầu nối bằng khớp xoay hơi trễ xuống như cầu treo.
  const SIZE = LEN * 1.03, p = Array.from({ length: PLANKS * 2 }, (_, i) => { const x = X((i + 1) >> 1); return [x, DECK - 0.5 * (1 - (2 * x / WIDTH) ** 2)]; }), v = p.map(() => [0, 0]);
  const ball = { p: [0, DECK + BALL + height], v: [0, 0] }, wb = 1 / mass, h = 1 / FPS / SUB;
  const soft = type === "soft" ? 1 / stiffness / h / h : 0;
  const frames = [];
  let gap = 0, sag = 0, low = DECK;
  const joints = [[null, 0], ...Array.from({ length: PLANKS - 1 }, (_, i) => [i * 2 + 1, i * 2 + 2]), [PLANKS * 2 - 1, null]];
  const ends = [[X(0), DECK], [X(PLANKS), DECK]];
  // Bốn mươi khung đầu để cầu tự nằm yên, chưa có tạ và chưa ghi hình.
  for (let f = -40; f <= FRAMES; f++) {
    const calm = f < 0;
    if (f === 0) { low = Math.min(...p.map(q => q[1])); ball.p[1] = low + BALL + height + 0.1; }
    if (!calm) frames.push({ planks: Array.from({ length: PLANKS }, (_, i) => [...p[i * 2], ...p[i * 2 + 1]]), ball: [...ball.p], broken: [] });
    for (let s = 0; s < SUB; s++) {
      const old = p.map(q => [...q]), oldBall = [...ball.p], load = joints.map(() => 0);
      p.forEach((q, i) => { v[i][1] -= G * h; for (let a = 0; a < 2; a++) { v[i][a] *= 1 - (calm ? 8 : 2) * h; q[a] += v[i][a] * h; } });
      if (!calm) { ball.v[1] -= G * h; for (let a = 0; a < 2; a++) ball.p[a] += ball.v[a] * h; }
      for (let k = 0; k < 24; k++) {
        joints.forEach(([i, j], n) => {
          const a = i === null ? ends[0] : p[i], b = j === null ? ends[1] : p[j], w = (i !== null) + (j !== null), d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d);
          if (l < 1e-9) return;
          const push = (l - soft * load[n]) / (w + soft);
          load[n] += push;
          for (let c = 0; c < 2; c++) { if (i !== null) a[c] += d[c] / l * push; if (j !== null) b[c] -= d[c] / l * push; }
        });
        for (let i = 0; i < PLANKS; i++) {
          const a = p[i * 2], b = p[i * 2 + 1], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), m = (l - SIZE) / l / 2;
          for (let c = 0; c < 2; c++) { a[c] += d[c] * m; b[c] -= d[c] * m; }
          if (calm) continue;
          const e = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((ball.p[0] - a[0]) * e[0] + (ball.p[1] - a[1]) * e[1]) / (e[0] ** 2 + e[1] ** 2)));
          const n = [ball.p[0] - a[0] - e[0] * t, ball.p[1] - a[1] - e[1] * t], r = Math.hypot(...n);
          if (r >= BALL || r < 1e-6) continue;
          const wa = 1 - t, wt = t, x = (BALL - r) / (wa * wa + wt * wt + wb) / r;
          for (let c = 0; c < 2; c++) { a[c] -= n[c] * x * wa; b[c] -= n[c] * x * wt; ball.p[c] += n[c] * x * wb; }
        }
      }
      p.forEach((q, i) => { for (let a = 0; a < 2; a++) v[i][a] = (q[a] - old[i][a]) / h; });
      for (let a = 0; a < 2; a++) ball.v[a] = (ball.p[a] - oldBall[a]) / h;
      if (!calm) joints.forEach(([i, j]) => { const a = i === null ? ends[0] : p[i], b = j === null ? ends[1] : p[j]; gap = Math.max(gap, Math.hypot(b[0] - a[0], b[1] - a[1])); });
      sag = Math.max(sag, DECK - Math.min(...p.map(q => q[1])));
    }
  }
  return { frames, gap, sag, broken: 0, fallen: 0, impact: Math.round(land * FPS), impulse };
}

/** Glue giữ các mảnh thành một khối cứng, tới khi xung lực ở một mối vượt Strength thì mối đó đứt hẳn. */
function glue(impulse, strength, land, speed) {
  const load = i => impulse * Math.exp(-Math.abs(X(i)) / 0.9) * Math.exp(LEN / 2 / 0.9);
  const cut = Array.from({ length: PLANKS + 1 }, (_, i) => load(i) > strength), broken = cut.flatMap((c, i) => (c ? [i] : []));
  const groups = [];
  for (let i = 0; i < PLANKS; i++) { if (i === 0 || cut[i]) groups.push([]); groups.at(-1).push(i); }
  const loose = groups.filter(g => cut[g[0]] && cut[g.at(-1) + 1]), middle = loose.some(g => g.includes((PLANKS - 1) / 2));
  const frames = Array.from({ length: FRAMES + 1 }, (_, f) => {
    const t = f / FPS - land, planks = Array.from({ length: PLANKS }, (_, i) => [X(i), DECK, X(i + 1), DECK]);
    if (t <= 0) return { planks, ball: [0, DECK + BALL + (speed * -t) - G * t * t / 2], broken: [] };
    for (const g of loose) {
      const c = (X(g[0]) + X(g.at(-1) + 1)) / 2, hit = g.includes((PLANKS - 1) / 2), y = DECK - (hit ? speed * 0.45 * t : 0.3 * t) - G * t * t / 2, a = -Math.sign(c) * t * (1.1 + Math.abs(c) * 0.4);
      for (const i of g) planks[i] = [X(i), X(i + 1)].flatMap(x => [c + (x - c) * Math.cos(a) + c * 0.12 * t, y + (x - c) * Math.sin(a)]);
    }
    const bounce = speed * 0.35, up = 2 * bounce / G;
    return { planks, ball: [0, middle ? DECK + BALL - speed * 0.45 * t - G * t * t / 2 : DECK + BALL + (t < up ? bounce * t - G * t * t / 2 : 0)], broken };
  });
  return { frames, gap: 0, sag: 0, broken: broken.length, fallen: loose.reduce((s, g) => s + g.length, 0), impact: Math.round(land * FPS), impulse };
}
