// Trình thông dịch rất nhỏ cho phần tương tác: một phần của VEX (Attribute Wrangle) và của biểu thức HScript.
// Giá trị là số hoặc mảng 3 số (vector). Lỗi là Error có câu { vi, en }.
const fail = (vi, en) => { throw Object.assign(new Error(en), { say: { vi, en } }); };
const map = (f, ...v) => (v.some(Array.isArray) ? [0, 1, 2].map(i => f(...v.map(x => (Array.isArray(x) ? x[i] : x)))) : f(...v));
const num = v => (Array.isArray(v) ? v[0] : v);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = v => { const [a, b, c] = Array.isArray(v) ? v : [v, 0, 0]; const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719 + 4.137) * 43758.5453; return s - Math.floor(s); };
/** Nhiễu mượt, giá trị trong khoảng 0 tới 1. */
export function noise(v) {
  const p = Array.isArray(v) ? v : [v, 0, 0], i = p.map(Math.floor), f = p.map((x, k) => { const t = x - i[k]; return t * t * (3 - 2 * t); });
  let sum = 0;
  for (let k = 0; k < 8; k++) { const o = [k & 1, (k >> 1) & 1, k >> 2]; sum += hash(i.map((x, a) => x + o[a])) * o.reduce((s, x, a) => s * (x ? f[a] : 1 - f[a]), 1); }
  return sum;
}
const length = v => (Array.isArray(v) ? Math.hypot(...v) : Math.abs(v));
const fit = (v, a, b, c, d) => c + (d - c) * clamp((v - a) / (b - a || 1e-9), 0, 1);
const SHARED = {
  abs: [1, v => map(Math.abs, v)], sqrt: [1, v => map(Math.sqrt, v)], floor: [1, v => map(Math.floor, v)], pow: [2, (a, b) => map(Math.pow, a, b)],
  min: [2, (a, b) => map(Math.min, a, b)], max: [2, (a, b) => map(Math.max, a, b)], clamp: [3, (v, a, b) => map(clamp, v, a, b)],
  fit: [5, (...v) => map(fit, ...v)], fit01: [3, (v, c, d) => map(fit, v, 0, 1, c, d)], rand: [1, hash], length: [1, length],
};
const VEX = {
  ...SHARED, sin: [1, v => map(Math.sin, v)], cos: [1, v => map(Math.cos, v)], exp: [1, v => map(Math.exp, v)], noise: [1, noise],
  distance: [2, (a, b) => length(map((x, y) => x - y, a, b))], set: [3, (a, b, c) => [num(a), num(b), num(c)]], normalize: [1, v => map(x => x / (length(v) || 1), v)],
};
// Trong biểu thức HScript, sin() và cos() nhận góc bằng độ.
const HSCRIPT = { ...SHARED, sin: [1, v => Math.sin(v * Math.PI / 180)], cos: [1, v => Math.cos(v * Math.PI / 180)] };
const PART = { x: 0, y: 1, z: 2, r: 0, g: 1, b: 2 };
const BINARY = [["||"], ["&&"], ["==", "!="], ["<", ">", "<=", ">="], ["+", "-"], ["*", "/", "%"]];
const DO = {
  "+": (a, b) => a + b, "-": (a, b) => a - b, "*": (a, b) => a * b, "/": (a, b) => (b === 0 ? 0 : a / b), "%": (a, b) => (b === 0 ? 0 : a % b),
  "<": (a, b) => +(a < b), ">": (a, b) => +(a > b), "<=": (a, b) => +(a <= b), ">=": (a, b) => +(a >= b), "==": (a, b) => +(a === b), "!=": (a, b) => +(a !== b), "&&": (a, b) => +(!!a && !!b), "||": (a, b) => +(!!a || !!b),
};

function reader(code) {
  const tokens = [], rule = /\s+|\/\/[^\n]*|(\d+\.?\d*(?:e[-+]?\d+)?|\.\d+)|("[^"]*"|'[^']*')|([fivsu]?@[A-Za-z_]\w*|\$[A-Za-z]+|[A-Za-z_]\w*)|(\|\||&&|[-+*/<>=!]=|[-+*/%<>=(){},;.!])/gy;
  let at = 0;
  while (at < code.length) {
    rule.lastIndex = at;
    const m = rule.exec(code);
    if (!m) fail(`Không đọc được ký tự “${code[at]}”.`, `Cannot read the character “${code[at]}”.`);
    if (m[1]) tokens.push({ kind: "number", text: m[1] }); else if (m[2]) tokens.push({ kind: "string", text: m[2].slice(1, -1) }); else if (m[3]) tokens.push({ kind: "name", text: m[3] }); else if (m[4]) tokens.push({ kind: "sign", text: m[4] });
    at = rule.lastIndex;
  }
  let i = 0;
  const next = () => tokens[i], is = text => tokens[i]?.kind === "sign" && tokens[i].text === text;
  const eat = text => { if (!is(text)) { const got = tokens[i]?.text; fail(`Thiếu dấu “${text}”${got ? ` trước “${got}”` : " ở cuối"}.`, `Missing “${text}”${got ? ` before “${got}”` : " at the end"}.`); } i++; };
  return { next, is, eat, take: () => tokens[i++], peek: n => tokens[i + n], end: () => i >= tokens.length };
}

/** Đọc một biểu thức, trả về hàm nhận môi trường chạy. `atom` xử lý những tên riêng của từng ngôn ngữ. */
function expression(r, functions, atom, level = 0) {
  if (level < BINARY.length) {
    let a = expression(r, functions, atom, level + 1);
    while (BINARY[level].some(r.is)) { const op = DO[r.take().text], x = a, y = expression(r, functions, atom, level + 1); a = e => map(op, x(e), y(e)); }
    return a;
  }
  if (r.is("-")) { r.take(); const v = expression(r, functions, atom, level); return e => map(x => -x, v(e)); }
  if (r.is("!")) { r.take(); const v = expression(r, functions, atom, level); return e => +!v(e); }
  let value;
  const t = r.take();
  if (!t) fail("Biểu thức chưa xong.", "The expression is not finished.");
  if (t.kind === "number") { const v = +t.text; value = () => v; }
  else if (t.text === "(") { value = expression(r, functions, atom); r.eat(")"); }
  else if (t.text === "{") { const v = []; for (let k = 0; k < 3; k++) { if (k) r.eat(","); v.push(expression(r, functions, atom)); } r.eat("}"); value = e => v.map(f => num(f(e))); }
  else if (t.kind === "name") {
    value = atom(t.text);
    if (!value) {
      if (!r.is("(")) fail(`Không biết tên “${t.text}”.`, `Unknown name “${t.text}”.`);
      const f = functions[t.text];
      if (!f) fail(`Mô phỏng này không có hàm ${t.text}().`, `This simulation has no ${t.text}() function.`);
      r.eat("(");
      const args = [];
      while (!r.is(")")) { if (args.length) r.eat(","); args.push(expression(r, functions, atom)); }
      r.eat(")");
      if (args.length !== f[0]) fail(`${t.text}() cần ${f[0]} giá trị, đang có ${args.length}.`, `${t.text}() needs ${f[0]} values, it has ${args.length}.`);
      value = e => f[1](...args.map(a => a(e)));
    }
  } else fail(`Không chờ “${t.text}” ở đây.`, `Did not expect “${t.text}” here.`);
  while (r.is(".")) {
    r.take();
    const part = PART[r.take()?.text], whole = value;
    if (part === undefined) fail("Sau dấu chấm phải là x, y, z hoặc r, g, b.", "After the dot, use x, y, z or r, g, b.");
    value = e => { const v = whole(e); return Array.isArray(v) ? v[part] : v; };
  }
  return value;
}

/** Biểu thức trong ô tham số. `run({ F, ch })` trả về số; `ch` là bảng đường dẫn tới giá trị. */
export function compileParm(code, paths) {
  const r = reader(code);
  const run = expression(r, HSCRIPT, name => {
    if (name === "$F" || name === "$FF") return e => e.F;
    if (name === "$T") return e => (e.F - 1) / 24;
    if (name[0] === "$") fail(`Mô phỏng này không có biến ${name}.`, `This simulation has no ${name} variable.`);
    if (name !== "ch") return null;
    r.eat("(");
    const path = r.take();
    if (path?.kind !== "string") fail("Đường dẫn trong ch() phải nằm trong dấu nháy.", "The path inside ch() must be in quotes.");
    r.eat(")");
    if (!paths.includes(path.text)) fail(`Không tìm thấy tham số “${path.text}”.`, `No parameter found at “${path.text}”.`);
    return e => e.ch[path.text];
  });
  if (!r.end()) fail(`Thừa “${r.next().text}”.`, `“${r.next().text}” is not needed here.`);
  return e => num(run(e));
}

const KNOWN = { P: 3, N: 3, Cd: 3, pscale: 1, ptnum: 1, numpt: 1, Time: 1, Frame: 1 };
/** Đoạn VEX của Attribute Wrangle. `run(point, env)` sửa thuộc tính của `point`; `channels` là tên các chf(). */
export function compileVex(code) {
  const r = reader(code), channels = [], locals = new Set(), written = new Set();
  const attribute = t => t.slice(t.indexOf("@") + 1);
  const atom = name => {
    if (name.includes("@")) { const a = attribute(name); if (a === "Time" || a === "Frame" || a === "numpt") return e => e.env[a]; if (!(a in KNOWN) && !written.has(a)) fail(`Chưa có thuộc tính @${a}.`, `There is no @${a} attribute yet.`); return e => e.point[a]; }
    if (locals.has(name)) return e => e.locals[name];
    if (name !== "chf" && name !== "ch") return null;
    r.eat("(");
    const channel = r.take();
    if (channel?.kind !== "string") fail("Tên tham số trong chf() phải nằm trong dấu nháy.", "The name inside chf() must be in quotes.");
    r.eat(")");
    if (!channels.includes(channel.text)) channels.push(channel.text);
    return e => e.env.ch[channel.text] ?? 0;
  };
  const value = () => expression(r, VEX, atom);
  function statement() {
    if (r.is("{")) { r.take(); const all = []; while (!r.is("}")) { if (r.end()) r.eat("}"); all.push(statement()); } r.take(); return e => all.forEach(s => s(e)); }
    const t = r.take();
    if (t?.kind !== "name") fail(`Không chờ “${t?.text ?? ""}” ở đầu câu lệnh.`, `Did not expect “${t?.text ?? ""}” at the start of a statement.`);
    if (t.text === "if") {
      r.eat("("); const test = value(); r.eat(")");
      const yes = statement();
      let no = null;
      if (r.next()?.text === "else") { r.take(); no = statement(); }
      return e => (num(test(e)) ? yes(e) : no?.(e));
    }
    if (t.text === "removepoint") { r.eat("("); value(); r.eat(","); value(); r.eat(")"); r.eat(";"); return e => { e.point.removed = true; }; }
    let name = t.text, read, write;
    if (["float", "int", "vector"].includes(name)) { name = r.take()?.text ?? ""; locals.add(name); read = e => e.locals[name]; write = (e, v) => { e.locals[name] = v; }; if (r.is(";")) { r.take(); return e => write(e, 0); } }
    else if (name.includes("@")) { const a = attribute(name); if (["ptnum", "numpt", "Time", "Frame"].includes(a)) fail(`@${a} chỉ để đọc.`, `@${a} is read-only.`); written.add(a); read = e => e.point[a] ?? 0; write = (e, v) => { e.point[a] = KNOWN[a] === 3 && !Array.isArray(v) ? [v, v, v] : v; }; }
    else if (locals.has(name)) { read = e => e.locals[name]; write = (e, v) => { e.locals[name] = v; }; }
    else fail(`Không biết tên “${name}”.`, `Unknown name “${name}”.`);
    let part;
    if (r.is(".")) { r.take(); part = PART[r.take()?.text]; if (part === undefined) fail("Sau dấu chấm phải là x, y, z hoặc r, g, b.", "After the dot, use x, y, z or r, g, b."); }
    const op = r.take()?.text ?? "";
    if (!["=", "+=", "-=", "*=", "/="].includes(op)) fail(`Sau “${name}” phải là dấu = hoặc +=.`, `“${name}” must be followed by = or +=.`);
    const v = value(), change = op === "=" ? (_, b) => b : DO[op[0]];
    r.eat(";");
    return e => {
      const old = read(e), now = v(e);
      if (part === undefined) return write(e, op === "=" ? now : map(change, old, now));
      const whole = Array.isArray(old) ? [...old] : [old, old, old];
      whole[part] = change(whole[part], num(now));
      write(e, whole);
    };
  }
  const all = [];
  while (!r.end()) all.push(statement());
  return { channels, written: [...written], run: (point, env) => { const e = { point, env, locals: {} }; for (const s of all) { s(e); if (point.removed) return; } } };
}
