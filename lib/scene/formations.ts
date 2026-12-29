import lines from './brand-lines.json';

/**
 * Cada formação descreve as MESMAS nanopartículas em posições diferentes.
 * A logo é a formação-mãe: seus traços vêm da arte oficial (pasta "Marca Domus").
 */

type P3 = [number, number, number];
type Line = P3[];

export type Formation = {
  /** Posição de cada partícula: x, y, z. */
  points: Float32Array;
  /** 0 = apagada, 1 = brilho cheio. */
  light: Float32Array;
};

/** Espalhamento dos grãos; somado ao tamanho deles, dá a espessura do traço oficial. */
const STROKE = 0.0075;

/* Preenchidos por createFormations, conforme a capacidade do aparelho. */
let COUNT = 0;
let ALL: number[] = [];
let LOGO_TAGS: string[] = [];
let GRAIN = new Float32Array(0);

/** Centro horizontal do "O" quando o nome está escrito: é por ele que a câmera passa. */
export function letterO(word: Float32Array) {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < COUNT; i++) if (LOGO_TAGS[i] === 'o') { sum += word[i * 3]; n++; }
  return sum / n;
}

export type FormationName =
  | 'scatter' | 'sheep' | 'logo' | 'exploded' | 'word'
  | 'system' | 'phone' | 'browser' | 'agent' | 'tunnel' | 'house';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const dist = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lengthOf = (l: Line) => l.slice(1).reduce((s, p, i) => s + dist(p, l[i]), 0);

/** Gerador pseudoaleatório fixo: a cena é igual em toda visita. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampler(line: Line) {
  const total = lengthOf(line);
  const acc = [0];
  for (let i = 1; i < line.length; i++) acc.push(acc[i - 1] + dist(line[i], line[i - 1]));
  let i = 1;
  return (u: number): P3 => {
    const d = u * total;
    if (d < acc[i - 1]) i = 1;
    while (i < acc.length - 1 && acc[i] < d) i++;
    const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1] || 1);
    const [a, b] = [line[i - 1], line[i]];
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  };
}

/** Reparte `n` partículas entre as linhas, na proporção do comprimento de cada uma. */
function allocate(shape: Line[], n: number): number[] {
  const lens = shape.map(lengthOf);
  const total = lens.reduce((s, l) => s + l, 0);
  const counts = lens.map((l) => Math.max(1, Math.floor((l / total) * n)));
  let left = n - counts.reduce((s, c) => s + c, 0);
  const byNeed = lens.map((l, i) => i).sort((a, b) => lens[b] / counts[b] - lens[a] / counts[a]);
  for (let k = 0; left !== 0; k = (k + 1) % byNeed.length) {
    const i = byNeed[k];
    if (left > 0) { counts[i]++; left--; } else if (counts[i] > 1) { counts[i]--; left++; }
  }
  return counts;
}

function fill(out: Formation, slots: number[], shape: Line[], light = 1) {
  const counts = allocate(shape, slots.length);
  let k = 0;
  shape.forEach((line, li) => {
    const at = sampler(line);
    for (let i = 0; i < counts[li]; i++, k++) {
      const s = slots[k];
      const p = at((i + 0.5) / counts[li]);
      for (let c = 0; c < 3; c++) out.points[s * 3 + c] = p[c] + GRAIN[s * 3 + c];
      out.light[s] = light;
    }
  });
}

const empty = (): Formation => ({ points: new Float32Array(COUNT * 3), light: new Float32Array(COUNT) });
const build = (shape: Line[]) => { const f = empty(); fill(f, ALL, shape); return f; };

/* Primitivas */
const seg = (x1: number, y1: number, x2: number, y2: number, z = 0): Line => [[x1, y1, z], [x2, y2, z]];
const edge = (a: P3, b: P3): Line => [a, b];
const arc = (cx: number, cy: number, r: number, from: number, to: number, z = 0, n = 24): Line =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = lerp(from, to, i / n);
    return [cx + r * Math.cos(a), cy + r * Math.sin(a), z] as P3;
  });
const circle = (cx: number, cy: number, r: number, z = 0) => arc(cx, cy, r, 0, Math.PI * 2, z);
const rect = (cx: number, cy: number, w: number, h: number, z = 0, r = 0.06): Line => {
  const [x, y] = [w / 2 - r, h / 2 - r];
  const q = Math.PI / 2;
  const corner = (sx: number, sy: number, k: number) => arc(cx + sx * x, cy + sy * y, r, k * q, (k + 1) * q, z, 5);
  const pts = [...corner(1, 1, 0), ...corner(-1, 1, 1), ...corner(-1, -1, 2), ...corner(1, -1, 3)];
  return [...pts, pts[0]];
};

/* Marca */
const toLine = (p: number[], z = 0): Line => {
  const l: Line = [];
  for (let i = 0; i < p.length; i += 2) l.push([p[i], p[i + 1], z]);
  // O olho é um ponto na arte: vira um anel mínimo para manter o diâmetro.
  return l.length === 1 ? circle(l[0][0], l[0][1], 0.007) : l;
};
const LOGO = lines.logo.map((l) => ({ tag: l.t, also: 'also' in l ? l.also : '', line: toLine(l.p) }));
const tagSlots = () => {
  const counts = allocate(LOGO.map((l) => l.line), COUNT);
  return LOGO.flatMap((l, i) => Array<string>(counts[i]).fill(l.tag));
};

const logo = () => build(LOGO.map((l) => l.line));
const sheep = () => build(lines.sheep.map((l) => toLine(l.p)));

/** A logo aberta em camadas: casa atrás, ovelha no meio, letras à frente. */
function exploded(base: Formation) {
  const depth: Record<string, [number, number, number, number]> = {
    f: [0, 0, -1.7, 1.25], b: [0, 0, -0.5, 1], d: [-0.5, -0.1, 0.8, 1.05],
    o: [0, 0, 1.7, 1], m: [0.1, 0.12, 0.3, 1.05], u: [0.1, -0.08, 1.1, 1.05], s: [0.55, 0.1, 0.6, 1.05],
  };
  const f = empty();
  for (let i = 0; i < COUNT; i++) {
    const tag = LOGO_TAGS[i];
    const [x, y, z, s] = depth[tag];
    f.points[i * 3] = base.points[i * 3] * s + x;
    f.points[i * 3 + 1] = base.points[i * 3 + 1] * s + y;
    f.points[i * 3 + 2] = base.points[i * 3 + 2] + z;
    f.light[i] = tag === 'f' ? 0.5 : tag === 'b' ? 0.45 : 1;
  }
  return f;
}

/** As letras que já moram no símbolo se alinham e escrevem DOMUS. */
function word() {
  const f = empty();
  const pick = (tag: string) => LOGO.filter((l) => l.tag === tag || l.also === tag).map((l) => l.line);
  const between = (lo: number, hi: number, l: Line) => l.every((p) => p[1] >= lo && p[1] <= hi);
  const wall = LOGO.filter((l) => l.tag === 'f' && l.line.every((p) => p[0] > 1.1) && between(-0.2, 0.2, l.line)).map((l) => l.line);
  const letters: [string, Line[]][] = [
    ['d', pick('d')],
    ['o', pick('o')],
    ['m', pick('m')],
    // Na logo, a base da casa fecha o U e a parede fecha o S.
    ['u', [[[0, 1, 0], [0, 0.42, 0], ...arc(0.42, 0.42, 0.42, Math.PI, Math.PI * 2), [0.84, 1, 0]]]],
    ['s', [...pick('s'), ...wall]],
  ];
  const H = 1.25;
  const GAP = 0.3;
  const fitted = letters.map(([tag, shape]) => {
    const xs = shape.flat().map((p) => p[0]);
    const ys = shape.flat().map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const k = H / (y1 - y0);
    return { tag, w: (x1 - x0) * k, shape: shape.map((l) => l.map(([x, y]) => [(x - x0) * k, (y - (y0 + y1) / 2) * k, 0] as P3)) };
  });
  let x = -(fitted.reduce((s, l) => s + l.w, 0) + GAP * 4) / 2;
  for (const { tag, w, shape } of fitted) {
    const slots = ALL.filter((i) => LOGO_TAGS[i] === tag);
    fill(f, slots, shape.map((l) => l.map(([px, py, pz]) => [px + x, py, pz] as P3)));
    x += w + GAP;
  }
  // Casa e ovelha se afastam e viram dois anéis em órbita do nome.
  const rest = ALL.filter((i) => LOGO_TAGS[i] === 'f' || LOGO_TAGS[i] === 'b');
  const ring = (r: number, tilt: number): Line =>
    Array.from({ length: 121 }, (_, i) => {
      const a = (i / 120) * Math.PI * 2;
      return [Math.cos(a) * r, Math.sin(a) * r * Math.sin(tilt), Math.sin(a) * r * Math.cos(tilt)] as P3;
    });
  fill(f, rest, [ring(3.9, 0.28), ring(4.5, -0.2)], 0.3);
  return f;
}

/* Serviços */
const system = () => build([
  rect(0, 0, 3.3, 2.2), rect(0, 0, 3.3, 2.2, -0.12), seg(-1.02, -1.1, -1.02, 1.1),
  circle(-1.34, 0.82, 0.12, 0.05), ...[0.45, 0.2, -0.05, -0.3, -0.55].map((y) => seg(-1.52, y, -1.16, y, 0.05)),
  ...[-0.62, 0.23, 1.08].flatMap((x, i) => [rect(x, 0.74, 0.7, 0.44, 0.28), seg(x - 0.24, 0.82, x + 0.02, 0.82, 0.28), seg(x - 0.24, 0.66, x + [0.12, 0.2, 0.05][i], 0.66, 0.28)]),
  // Barras com volume
  ...[0.42, 0.7, 0.52, 0.95, 0.78].flatMap((h, i) => {
    const x = -0.82 + i * 0.24;
    const w = 0.13;
    const y = -0.88;
    return [0.2, 0.36].map((z): Line => [[x, y, z], [x, y + h, z], [x + w, y + h, z], [x + w, y, z], [x, y, z]]);
  }),
  // Linha de tendência que salta da tela
  [[0.5, -0.75, 0.55], [0.72, -0.45, 0.55], [0.92, -0.58, 0.55], [1.14, -0.14, 0.55], [1.44, 0.18, 0.55]],
  [[1.22, 0.17, 0.55], [1.44, 0.18, 0.55], [1.41, -0.03, 0.55]],
  seg(0.5, -0.88, 1.45, -0.88, 0.2),
]);

const phone = () => build([
  rect(0, 0, 1.24, 2.5, 0.09, 0.2), rect(0, 0, 1.24, 2.5, -0.09, 0.2), rect(0, 0, 1.1, 2.36, 0.09, 0.15),
  ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => edge([x * 0.58, y * 1.21, -0.09], [x * 0.58, y * 1.21, 0.09])),
  seg(-0.14, 1.06, 0.14, 1.06, 0.1),
  rect(0, 0.62, 0.92, 0.56, 0.36), circle(-0.26, 0.62, 0.14, 0.36), seg(-0.02, 0.7, 0.34, 0.7, 0.36), seg(-0.02, 0.54, 0.22, 0.54, 0.36),
  ...[-0.31, 0, 0.31].flatMap((x) => [0.14, -0.17].map((y) => rect(x, y, 0.24, 0.24, 0.16, 0.07))),
  ...[-0.5, -0.7].flatMap((y) => [circle(-0.38, y, 0.05, 0.12), seg(-0.25, y, 0.4, y, 0.12)]),
  rect(0, -0.98, 0.9, 0.18, 0.24, 0.09),
  // Notificações que orbitam o aparelho
  rect(1.15, 0.85, 0.86, 0.36, 0.62), circle(0.88, 0.85, 0.08, 0.62), seg(1.05, 0.91, 1.46, 0.91, 0.62), seg(1.05, 0.8, 1.32, 0.8, 0.62),
  rect(-1.16, -0.4, 0.8, 0.36, 0.5), seg(-1.42, -0.34, -0.96, -0.34, 0.5), seg(-1.42, -0.46, -1.1, -0.46, 0.5),
]);

const browser = () => build([
  rect(0, 0, 3.5, 2.2, 0, 0.08), rect(0, 0, 3.5, 2.2, -0.1, 0.08), seg(-1.75, 0.82, 1.75, 0.82),
  ...[-1.58, -1.44, -1.3].map((x) => circle(x, 0.96, 0.04)), rect(0.2, 0.96, 1.9, 0.13, 0, 0.06),
  seg(-1.5, 0.52, -0.3, 0.52, 0.18), seg(-1.5, 0.34, -0.55, 0.34, 0.18), seg(-1.5, 0.12, -0.45, 0.12, 0.1), seg(-1.5, 0.02, -0.7, 0.02, 0.1),
  rect(-1.2, -0.22, 0.6, 0.2, 0.32, 0.1),
  // A imagem da página repete as montanhas da logo
  rect(0.85, 0.24, 1.45, 0.92, 0.26), [[0.2, -0.16, 0.26], [0.62, 0.46, 0.26], [0.9, 0.04, 0.26], [1.14, 0.34, 0.26], [1.5, -0.16, 0.26]], circle(1.3, 0.5, 0.09, 0.26),
  ...[-1.1, 0, 1.1].flatMap((x) => [rect(x, -0.73, 0.96, 0.5, 0.16), seg(x - 0.34, -0.63, x + 0.1, -0.63, 0.16), seg(x - 0.34, -0.78, x + 0.32, -0.78, 0.16)]),
  [[-0.98, -0.26, 0.72], [-0.98, -0.62, 0.72], [-0.89, -0.54, 0.72], [-0.82, -0.69, 0.72], [-0.76, -0.66, 0.72], [-0.83, -0.51, 0.72], [-0.71, -0.51, 0.72], [-0.98, -0.26, 0.72]],
]);

function agent() {
  const g = (1 + Math.sqrt(5)) / 2;
  const k = 0.5 / Math.hypot(1, g);
  const v = ([[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]] as P3[])
    .map((p) => p.map((c) => c * k) as P3);
  const shape: Line[] = [];
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) if (dist(v[i], v[j]) < k * 2.1) shape.push([v[i], v[j]]);
  const nodes = Array.from({ length: 16 }, (_, i): P3 => {
    const y = 1 - ((i + 0.5) / 16) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    return [Math.cos(a) * r * 1.35, y * 1.2, Math.sin(a) * r * 1.35];
  });
  nodes.forEach((n, i) => {
    const s = 0.085;
    const o: P3[] = [[s, 0, 0], [0, s, 0], [-s, 0, 0], [0, -s, 0]];
    const c = (p: P3): P3 => [n[0] + p[0], n[1] + p[1], n[2] + p[2]];
    shape.push([...o.map(c), c(o[0])], [c(o[0]), c([0, 0, s]), c(o[2]), c([0, 0, -s]), c(o[0])]);
    shape.push([[n[0] * 0.38, n[1] * 0.42, n[2] * 0.38], [n[0] * 0.92, n[1] * 0.92, n[2] * 0.92]]);
    const near = nodes.map((m, j) => ({ j, d: dist(n, m) })).filter((q) => q.j > i).sort((a, b) => a.d - b.d)[0];
    if (near) shape.push([n, nodes[near.j]]);
  });
  return build(shape);
}

/* Arquitetura: o contorno da casa da logo ganha profundidade */
const gable = (z: number, s = 1): Line =>
  ([[-1.18, -1.1], [-1.18, 0.5], [0, 1.12], [1.18, 0.5], [1.18, -1.1], [-1.18, -1.1]] as const).map(([x, y]) => [x * s, y * s, z] as P3);

const tunnel = () => build(Array.from({ length: 13 }, (_, i) => gable(3 - i * 1.5, 1.7)));

function house() {
  const [f, b] = [0.95, -0.95];
  const shape: Line[] = [gable(f), gable(b), gable(f / 3), gable(b / 3)];
  for (const [x, y] of [[-1.18, -1.1], [-1.18, 0.5], [0, 1.12], [1.18, 0.5], [1.18, -1.1], [-0.59, 0.81], [0.59, 0.81], [-1.18, -0.3], [1.18, -0.3]]) shape.push(edge([x, y, f], [x, y, b]));
  shape.push([[-0.24, -1.1, f], [-0.24, -0.25, f], [0.24, -0.25, f], [0.24, -1.1, f]], circle(0, 0.42, 0.24, f), seg(0, 0.18, 0, 0.66, f), seg(-0.24, 0.42, 0.24, 0.42, f));
  for (const x of [-0.72, 0.72]) shape.push(rect(x, -0.35, 0.42, 0.5, f, 0.01), seg(x, -0.6, x, -0.1, f));
  for (const x of [-1.18, 1.18]) for (const z of [-0.6, 0.6]) shape.push([[x, -0.05, z - 0.2], [x, -0.05, z + 0.2], [x, -0.65, z + 0.2], [x, -0.65, z - 0.2], [x, -0.05, z - 0.2]]);
  return build(shape);
}

function scatter() {
  const f = empty();
  const rnd = random(7);
  for (let i = 0; i < COUNT; i++) {
    const a = rnd() * Math.PI * 2;
    const u = rnd() * 2 - 1;
    const r = 3.5 + rnd() * 3.5;
    const s = Math.sqrt(1 - u * u);
    f.points.set([Math.cos(a) * s * r * 1.5, u * r, Math.sin(a) * s * r], i * 3);
    f.light[i] = 0.5;
  }
  return f;
}

export function createFormations(count: number): Record<FormationName, Formation> {
  COUNT = count;
  ALL = Array.from({ length: count }, (_, i) => i);
  LOGO_TAGS = tagSlots();
  // Espalha as partículas dentro da espessura do traço.
  const rnd = random(3);
  GRAIN = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * STROKE;
    GRAIN.set([Math.cos(a) * r, Math.sin(a) * r, (rnd() - 0.5) * STROKE * 2], i * 3);
  }

  const base = logo();
  return {
    scatter: scatter(), sheep: sheep(), logo: base, exploded: exploded(base), word: word(),
    system: system(), phone: phone(), browser: browser(), agent: agent(), tunnel: tunnel(), house: house(),
  };
}
