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
let GRAIN = new Float32Array(0);

export type FormationName =
  | 'scatter' | 'sheep' | 'logo'
  | 'system' | 'phone' | 'browser' | 'agent' | 'tunnel' | 'rocket' | 'liftoff';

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
/** `dim` são as linhas de fundo, desenhadas com menos partículas e menos brilho. */
const build = (shape: Line[], dim: Line[] = []) => {
  const f = empty();
  const size = (l: Line[]) => l.reduce((s, x) => s + lengthOf(x), 0);
  const back = dim.length ? Math.round((COUNT * size(dim) * 0.6) / (size(shape) + size(dim) * 0.6)) : 0;
  // Um grão de fundo a cada tantos, para os dois grupos virem de todos os cantos da forma anterior.
  const every = back ? COUNT / back : Infinity;
  const isBack = (i: number) => Math.floor((i + 1) / every) > Math.floor(i / every);
  fill(f, ALL.filter((i) => !isBack(i)), shape);
  if (back) fill(f, ALL.filter(isBack), dim, 0.32);
  return f;
};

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
const logo = () => build(lines.logo.map((l) => toLine(l.p)));
const sheep = () => build(lines.sheep.map((l) => toLine(l.p)));

/* Serviços */
/** Painel de gestão: clientes, estoque, finanças e processos ligados a uma tela só. */
function system() {
  const cy = 0.16;
  const [w, h] = [2.24, 1.5];
  const ring = (y: number, r: number, k = 0.6): Line => circle(0, 0, r).map(([a, b]) => [a, y, b * k] as P3);
  const shape: Line[] = [
    // Monitor com espessura e pé
    rect(0, cy, w, h, 0.06, 0.1), rect(0, cy, w - 0.09, h - 0.09, 0.07, 0.07), rect(0, cy, w, h, -0.1, 0.1),
    seg(-0.13, cy - h / 2, -0.17, -0.98, -0.06), seg(0.13, cy - h / 2, 0.17, -0.98, -0.06), ring(-0.98, 0.5), ring(-1.03, 0.5),
    // Menu lateral, com o item ativo destacado
    seg(-0.8, cy - 0.7, -0.8, cy + 0.7, 0.08), circle(-0.94, 0.72, 0.06, 0.1), circle(-0.94, 0.72, 0.035, 0.1),
    rect(-0.94, 0.47, 0.16, 0.13, 0.1, 0.04), rect(-0.94, 0.47, 0.11, 0.08, 0.1, 0.025), ...[0.25, 0.05, -0.15, -0.35].map((y) => seg(-1, y, -0.88, y, 0.1)),
  ];
  // Três indicadores no topo, saltando da tela
  [-0.48, 0.13, 0.74].forEach((x, i) => {
    shape.push(rect(x, 0.65, 0.52, 0.32, 0.26, 0.06), seg(x - 0.18, 0.72, x, 0.72, 0.26));
    for (const d of [0, 0.018]) shape.push(seg(x - 0.18, 0.59 + d, x + [0.06, 0.12, 0][i], 0.59 + d, 0.26));
    shape.push([[x + 0.13, 0.64, 0.26], [x + 0.175, 0.7, 0.26], [x + 0.22, 0.64, 0.26]]);
  });
  // Barras com volume e a linha de tendência à frente delas
  const floor = -0.42;
  [0.24, 0.36, 0.31, 0.5, 0.64].forEach((bh, i) => {
    const x = -0.66 + i * 0.19;
    const face = (z: number): Line => [[x, floor, z], [x, floor + bh, z], [x + 0.11, floor + bh, z], [x + 0.11, floor, z], [x, floor, z]];
    shape.push(face(0.3), face(0.16), edge([x, floor + bh, 0.16], [x, floor + bh, 0.3]), edge([x + 0.11, floor + bh, 0.16], [x + 0.11, floor + bh, 0.3]), edge([x + 0.11, floor, 0.16], [x + 0.11, floor, 0.3]));
  });
  // Gráfico de rosca, com uma fatia separada
  const [dx, dy] = [0.7, 0.02];
  const slice = (x: number, y: number, from: number, to: number, z: number): Line => {
    const o = arc(x, y, 0.25, from, to, z);
    return [...o, ...arc(x, y, 0.14, to, from, z), o[0]];
  };
  shape.push(slice(dx, dy, Math.PI * 0.55, Math.PI * 1.95, 0.24), slice(dx + 0.035, dy + 0.045, Math.PI * -0.02, Math.PI * 0.52, 0.34));
  shape.push(seg(0.48, -0.36, 0.92, -0.36, 0.2), seg(0.48, -0.45, 0.78, -0.45, 0.2));

  // Módulos ao redor
  const z = 0.32;
  const tile = (x: number, y: number) => { shape.push(rect(x, y, 0.56, 0.56, z, 0.14), rect(x, y, 0.56, 0.56, z - 0.1, 0.14)); };
  const link = (x: number, y: number) => {
    const s = Math.sign(x);
    shape.push([[x - s * 0.28, y, z - 0.05], [s * 1.26, y, z - 0.05], [s * 1.12, y, 0.08]], circle(s * 1.12, y, 0.035, 0.08));
  };
  const [L, R] = [-1.62, 1.65];
  for (const [x, y] of [[L, 0.66], [L, -0.2], [R, 0.5], [R, -0.36]]) { tile(x, y); link(x, y); }
  // Clientes
  shape.push(circle(L - 0.05, 0.74, 0.07, z), arc(L - 0.05, 0.52, 0.125, 0, Math.PI, z), seg(L - 0.175, 0.52, L + 0.075, 0.52, z), arc(L + 0.09, 0.735, 0.055, -Math.PI * 0.6, Math.PI * 0.75, z), arc(L + 0.09, 0.52, 0.105, 0, Math.PI * 0.55, z), seg(L + 0.12, 0.52, L + 0.195, 0.52, z));
  // Estoque: caixa em perspectiva
  const c = (a: number, r = 0.17): P3 => [L + r * Math.cos(a), -0.2 + r * Math.sin(a), z];
  const hex = [0, 1, 2, 3, 4, 5].map((k) => c(Math.PI * (0.5 + k / 3)));
  shape.push([...hex, hex[0]], ...[1, 3, 5].map((k) => edge([L, -0.2, z], hex[k])), edge([L - 0.0736, -0.0725, z], [L + 0.0736, -0.1575, z]));
  // Finanças: moeda com cifrão
  const coin = 0.5;
  shape.push(circle(R, coin, 0.17, z), circle(R, coin, 0.145, z), seg(R, coin - 0.105, R, coin + 0.105, z));
  shape.push([...arc(R, coin + 0.035, 0.038, Math.PI * 0.15, Math.PI * 1.5, z, 14), ...arc(R, coin - 0.041, 0.038, Math.PI * 0.5, -Math.PI * 0.85, z, 14)]);
  // Processos: engrenagem
  const gear: Line = [];
  for (let k = 0; k < 8; k++) for (const [r, a] of [[0.125, -0.32], [0.17, -0.2], [0.17, 0.2], [0.125, 0.32]]) { const t = ((k + a) / 8) * Math.PI * 2; gear.push([R + r * Math.cos(t), -0.36 + r * Math.sin(t), z]); }
  shape.push([...gear, gear[0]], circle(R, -0.36, 0.06, z));

  const grid = [0.02, 0.2].map((y) => seg(-0.7, y, 0.34, y, 0.12));
  return build(shape, [...grid, seg(-0.7, floor, 0.34, floor, 0.12), rect(0, cy, w - 0.5, h - 0.4, -0.12, 0.08)]);
}

/** Aplicativo de entrega: rota no mapa, pino saltando da tela e andamento do pedido. */
function phone() {
  const shape: Line[] = [
    // Aparelho: moldura com espessura, botões laterais, câmera e barra inferior
    rect(0, 0, 1.36, 2.66, 0.13, 0.24), rect(0, 0, 1.4, 2.7, 0, 0.26), rect(0, 0, 1.36, 2.66, -0.15, 0.24),
    rect(0, 0, 1.24, 2.54, 0.14, 0.19),
    seg(0.72, 0.62, 0.72, 0.28), seg(-0.72, 0.78, -0.72, 0.6), seg(-0.72, 0.48, -0.72, 0.3),
    rect(0, 1.12, 0.34, 0.09, 0.15, 0.045), seg(-0.48, 1.12, -0.34, 1.12, 0.15), seg(0.36, 1.12, 0.48, 1.12, 0.15),
    seg(-0.2, -1.18, 0.2, -1.18, 0.15),
    // Mapa
    rect(0, 0.45, 1.04, 1.04, 0.22, 0.12),
    // Andamento do pedido
    circle(-0.4, -0.27, 0.09, 0.2), seg(-0.24, -0.22, 0.2, -0.22, 0.2), seg(-0.24, -0.33, 0.04, -0.33, 0.2),
    circle(-0.42, -0.57, 0.05, 0.2), circle(-0.42, -0.57, 0.025, 0.2), seg(-0.37, -0.57, -0.05, -0.57, 0.2), circle(0, -0.57, 0.05, 0.2), circle(0, -0.57, 0.025, 0.2),
    seg(0.05, -0.57, 0.37, -0.57, 0.2), circle(0.42, -0.57, 0.05, 0.2),
    rect(0, -0.88, 1.02, 0.24, 0.34, 0.12), seg(-0.17, -0.88, 0.17, -0.88, 0.34),
  ];
  const streets = [
    seg(-0.52, 0.72, 0.52, 0.8, 0.22), seg(-0.52, 0.42, 0.52, 0.5, 0.22), seg(-0.52, 0.08, 0.52, 0.16, 0.22),
    seg(-0.32, -0.07, -0.24, 0.97, 0.22), seg(-0.02, -0.07, 0.06, 0.97, 0.22), seg(0.28, -0.07, 0.36, 0.97, 0.22),
  ];
  // Rota: traço duplo, para se destacar das ruas
  for (const d of [0, 0.022]) shape.push([[-0.42, 0.727 + d, 0.3], [-0.262 - d, 0.74 + d, 0.3], [-0.31 - d, 0.096 - d, 0.3], [-0.004, 0.12 - d, 0.3], [0.01, 0.276, 0.3]]);
  for (const r of [0.055, 0.03]) shape.push(circle(-0.42, 0.727, r, 0.3));
  // Pino com volume e a sombra dele no mapa
  const pin = (z: number, k = 1): Line => {
    const l = arc(0.01, 0.68, 0.19 * k, -Math.PI * 0.14, Math.PI * 1.14, z);
    return [[0.01, 0.276, z], ...l, [0.01, 0.276, z]];
  };
  shape.push(pin(0.62), pin(0.62, 0.92), pin(0.5), circle(0.01, 0.68, 0.075, 0.62), circle(0.01, 0.68, 0.05, 0.62));
  for (const a of [0, 0.5, 1]) shape.push(edge([0.01 + 0.19 * Math.cos(a * Math.PI), 0.68 + 0.19 * Math.sin(a * Math.PI), 0.5], [0.01 + 0.19 * Math.cos(a * Math.PI), 0.68 + 0.19 * Math.sin(a * Math.PI), 0.62]));
  shape.push(circle(0.01, 0.276, 0.1, 0.24).map(([x, y, z]) => [x, 0.276 + (y - 0.276) * 0.5, z] as P3));
  // Aviso de entrega concluída
  const [nx, ny, nz] = [1.32, 0.98, 0.5];
  shape.push(rect(nx, ny, 0.98, 0.4, nz, 0.13), circle(nx - 0.29, ny, 0.115, nz), [[nx - 0.345, ny, nz], [nx - 0.3, ny - 0.045, nz], [nx - 0.23, ny + 0.045, nz]]);
  shape.push(seg(nx - 0.1, ny + 0.065, nx + 0.36, ny + 0.065, nz), seg(nx - 0.1, ny - 0.065, nx + 0.18, ny - 0.065, nz));
  // Sino, com a bolinha de aviso novo
  const [bx, by, bz] = [-1.3, 0.2, 0.3];
  shape.push(rect(bx, by, 0.54, 0.54, bz, 0.15), arc(bx, by + 0.03, 0.105, 0, Math.PI, bz));
  shape.push([[bx - 0.105, by + 0.03, bz], [bx - 0.115, by - 0.05, bz], [bx - 0.16, by - 0.1, bz], [bx + 0.16, by - 0.1, bz], [bx + 0.115, by - 0.05, bz], [bx + 0.105, by + 0.03, bz]]);
  shape.push(arc(bx, by - 0.115, 0.04, Math.PI, Math.PI * 2, bz), ...[0.065, 0.045, 0.025].map((r) => circle(bx + 0.24, by + 0.24, r, bz + 0.06)));
  // Coração
  const [hx, hy, hz] = [1.24, -0.62, 0.42];
  const heart: Line = Array.from({ length: 41 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    return [hx + 0.0085 * 16 * Math.sin(a) ** 3, hy + 0.0085 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) + 0.015, hz] as P3;
  });
  shape.push(rect(hx, hy, 0.5, 0.5, hz, 0.14), heart);
  return build(shape, streets);
}

/** Página no ar: rápida (velocímetro), achada na busca (lupa) e que vira contato (mensagem). */
function browser() {
  const [w, h] = [2.4, 1.86];
  const [cx, cy] = [-0.32, -0.16];
  const top = cy + h / 2;
  /** Linha dentro da página, medida a partir do centro da janela. */
  const row = (x1: number, x2: number, y: number, z: number) => seg(cx + x1, y, cx + x2, y, z);
  const shape: Line[] = [
    // Janela com espessura e barra de endereço
    rect(cx, cy, w, h, 0.04, 0.09), rect(cx, cy, w - 0.05, h - 0.05, 0.04, 0.07), rect(cx, cy, w, h, -0.12, 0.09), row(-w / 2, w / 2, top - 0.22, 0.05),
    ...[-1.06, -0.96, -0.86].map((x) => circle(cx + x, top - 0.11, 0.03, 0.05)), rect(cx + 0.14, top - 0.11, 1.4, 0.1, 0.05, 0.05),
    // Título em linhas grossas e texto de apoio
    ...[0, 0.022, 0.044].flatMap((d) => [row(-1, -0.14, 0.34 - d, 0.12), row(-1, -0.36, 0.2 - d, 0.12)]),
    row(-1, -0.2, 0.03, 0.1), row(-1, -0.34, -0.05, 0.1),
    // Botão de contato, com volume
    rect(cx - 0.7, -0.27, 0.6, 0.2, 0.22, 0.1), rect(cx - 0.7, -0.27, 0.56, 0.16, 0.22, 0.08), rect(cx - 0.7, -0.27, 0.6, 0.2, 0.12, 0.1),
    // Imagem de capa com as montanhas da logo
    rect(cx + 0.56, 0.05, 1.04, 0.74, 0.16, 0.08), rect(cx + 0.56, 0.05, 0.97, 0.67, 0.16, 0.06),
    ([[-0.46, -0.27], [-0.17, 0.19], [0.02, -0.1], [0.2, 0.12], [0.47, -0.27]] as const).map(([x, y]) => [cx + 0.56 + x, 0.05 + y, 0.2] as P3),
    ([[-0.26, 0.05], [-0.19, 0], [-0.14, 0.05], [-0.085, 0.06]] as const).map(([x, y]) => [cx + 0.56 + x, 0.05 + y, 0.2] as P3),
    circle(cx + 0.86, 0.26, 0.065, 0.2), circle(cx + 0.86, 0.26, 0.045, 0.2),
  ];
  // Três blocos de conteúdo com ícone
  for (const x of [-0.72, 0.01, 0.74]) shape.push(rect(cx + x, -0.82, 0.62, 0.32, 0.12, 0.06), circle(cx + x - 0.18, -0.82, 0.06, 0.12), row(x - 0.06, x + 0.22, -0.78, 0.12), row(x - 0.06, x + 0.12, -0.86, 0.12));
  // Cursor clicando no botão
  const [mx, my, mz] = [cx - 0.4, -0.3, 0.34];
  const arrow: [number, number][] = [[0, 0], [0, -0.27], [0.063, -0.212], [0.113, -0.32], [0.158, -0.298], [0.108, -0.194], [0.194, -0.194], [0, 0]];
  shape.push(arrow.map(([x, y]) => [mx + x, my + y, mz]));
  for (const a of [-0.05, 0.2, 0.45]) shape.push(edge([mx + 0.06 * Math.cos(a * Math.PI), my + 0.06 * Math.sin(a * Math.PI), mz], [mx + 0.13 * Math.cos(a * Math.PI), my + 0.13 * Math.sin(a * Math.PI), mz]));

  // Busca: a página é encontrada
  const [sx, sy, sz] = [cx + 0.06, 1.06, 0.26];
  shape.push(rect(sx, sy, 1.9, 0.32, sz, 0.16), rect(sx, sy, 1.9, 0.32, sz - 0.08, 0.16), circle(sx - 0.74, sy + 0.015, 0.065, sz), circle(sx - 0.74, sy + 0.015, 0.048, sz));
  for (const d of [0, 0.014]) shape.push(seg(sx - 0.695 + d, sy - 0.03, sx - 0.645 + d, sy - 0.085, sz));
  shape.push(seg(sx - 0.5, sy, sx + 0.24, sy, sz), seg(sx + 0.32, sy - 0.07, sx + 0.32, sy + 0.07, sz));

  // Velocímetro lá em cima: a página carrega rápido
  const [gx, gy, gz] = [1.52, 0.5, 0.3];
  const [from, to] = [Math.PI * 1.15, -Math.PI * 0.15];
  const ray = (a: number, r1: number, r2: number) => edge([gx + r1 * Math.cos(a), gy + r1 * Math.sin(a), gz], [gx + r2 * Math.cos(a), gy + r2 * Math.sin(a), gz]);
  shape.push(circle(gx, gy, 0.44, gz), circle(gx, gy, 0.44, gz - 0.1), arc(gx, gy, 0.34, from, to, gz), ...[0.31, 0.295].map((r) => arc(gx, gy, r, from, lerp(from, to, 0.82), gz)));
  for (let k = 0; k <= 8; k++) shape.push(ray(lerp(from, to, k / 8), 0.22, 0.26));
  const needle = lerp(from, to, 0.82);
  shape.push([[gx + 0.03 * Math.cos(needle + 1.57), gy + 0.03 * Math.sin(needle + 1.57), gz + 0.04], [gx + 0.25 * Math.cos(needle), gy + 0.25 * Math.sin(needle), gz + 0.04], [gx + 0.03 * Math.cos(needle - 1.57), gy + 0.03 * Math.sin(needle - 1.57), gz + 0.04]], circle(gx, gy, 0.04, gz + 0.04));
  shape.push(seg(gx - 0.1, gy - 0.27, gx + 0.1, gy - 0.27, gz), seg(gx - 0.06, gy - 0.32, gx + 0.06, gy - 0.32, gz));

  // Contato que chegou
  const [ex, ey, ez] = [1.5, -0.5, 0.3];
  shape.push(rect(ex, ey, 0.66, 0.44, ez, 0.07), rect(ex, ey, 0.66, 0.44, ez - 0.08, 0.07), [[ex - 0.31, ey + 0.19, ez], [ex, ey - 0.04, ez], [ex + 0.31, ey + 0.19, ez]], edge([ex - 0.3, ey - 0.19, ez], [ex - 0.1, ey + 0.03, ez]), edge([ex + 0.3, ey - 0.19, ez], [ex + 0.1, ey + 0.03, ez]));
  shape.push(...[0.085, 0.06, 0.035].map((r) => circle(ex + 0.33, ey + 0.22, r, ez + 0.06)));
  return build(shape);
}

/** Cabeça de robô com um balão de conversa: o agente que atende. */
function agent() {
  const [w, h] = [1.9, 1.42];
  const y = -0.12;
  // Casco: a frente e o fundo são um pouco menores que o meio, para parecer arredondado.
  const shape: Line[] = [[0.52, 0.9, 0.34], [0.34, 1, 0.38], [-0.34, 1, 0.38], [-0.52, 0.9, 0.34]].map(([z, s, r]) => rect(0, y, w * s, h * s, z, r));
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    for (const [dx, dy] of [[0.95, 0.33], [0.57, 0.71]]) {
      const at = (s: number, z: number): P3 => [sx * dx * s, y + sy * dy * s, z];
      shape.push([at(0.9, 0.52), at(1, 0.34), at(1, -0.34), at(0.9, -0.52)]);
    }
  }
  // Visor, olhos e sorriso
  shape.push(rect(0, y + 0.03, 1.42, 0.86, 0.6, 0.26), rect(0, y + 0.03, 1.34, 0.78, 0.6, 0.23));
  for (const x of [-0.34, 0.34]) for (const r of [0.15, 0.125, 0.1, 0.075, 0.05]) shape.push(circle(x, y + 0.1, r, 0.66));
  for (const r of [0.2, 0.215]) shape.push(arc(0, y - 0.06, r, Math.PI * 1.2, Math.PI * 1.8, 0.66));
  // Orelhas: discos nas laterais
  const ear = (x: number, r: number): Line => circle(0, y, r).map(([a, b]) => [x, b, a] as P3);
  for (const s of [-1, 1]) {
    shape.push(ear(s * 0.95, 0.27), ear(s * 1.1, 0.27), ear(s * 1.1, 0.13));
    for (const [dy, dz] of [[0.27, 0], [-0.27, 0], [0, 0.27], [0, -0.27]]) shape.push(edge([s * 0.95, y + dy, dz], [s * 1.1, y + dy, dz]));
  }
  // Antena
  const ring = (cy: number, r: number): Line => circle(0, 0, r).map(([a, b]) => [a, cy, b] as P3);
  shape.push(ring(0.59, 0.16), ring(0.67, 0.1), seg(0, 0.67, 0, 0.93), circle(0, 1.02, 0.09), ring(1.02, 0.09), circle(0, 1.02, 0.045));
  // Pescoço e ombros
  shape.push(ring(-0.85, 0.3), ring(-0.96, 0.3), ring(-1.07, 0.34));
  shape.push([[-0.86, -1.32, 0.1], [-0.74, -1.16, 0.1], [-0.34, -1.07, 0.1]], [[0.86, -1.32, 0.1], [0.74, -1.16, 0.1], [0.34, -1.07, 0.1]]);
  // Balão de conversa com os três pontos de quem está respondendo
  const [bx, by, bz] = [1.28, 0.92, 0.75];
  shape.push(rect(bx, by, 0.86, 0.46, bz, 0.16), [[bx - 0.27, by - 0.23, bz], [bx - 0.4, by - 0.42, bz], [bx - 0.09, by - 0.23, bz]]);
  for (const dx of [-0.2, 0, 0.2]) for (const r of [0.05, 0.03]) shape.push(circle(bx + dx, by, r, bz));
  return build(shape);
}

/* Arquitetura: o contorno da casa da logo ganha profundidade */
const gable = (z: number, s = 1): Line =>
  ([[-1.18, -1.1], [-1.18, 0.5], [0, 1.12], [1.18, 0.5], [1.18, -1.1], [-1.18, -1.1]] as const).map(([x, y]) => [x * s, y * s, z] as P3);

const tunnel = () => build(Array.from({ length: 13 }, (_, i) => gable(3 - i * 1.5, 1.7)));

/**
 * Foguete que decola de uma base em degraus: entrega rápida sobre um alicerce sólido.
 * `gap` afasta o foguete da base. As linhas são as mesmas nos dois casos, então cada partícula segue a sua peça.
 */
function rocket(gap: number) {
  const up = (l: Line): Line => l.map(([x, y, z]) => [x, y + gap, z]);
  const down = (l: Line): Line => l.map(([x, y, z]) => [x, y - gap, z]);
  const ring = (y: number, r: number): Line => circle(0, 0, r).map(([a, b]) => [a, y, b] as P3);
  /** Curva de perfil (raio, altura) girada em torno do eixo do foguete. */
  const spin = (profile: [number, number][], a: number): Line => profile.map(([r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r] as P3);
  const turns = (n: number, offset = 0) => Array.from({ length: n }, (_, k) => ((k + offset) / n) * Math.PI * 2);

  // Raio do corpo em cada altura: ogiva pontuda e base mais estreita
  const radius = (y: number) => 0.35 * Math.sqrt(Math.max(0, 1 - ((y - 0.12) / (y > 0.12 ? 1.2 : 1.05)) ** 2)) ** (y > 0.12 ? 1.35 : 1);
  const hull = Array.from({ length: 25 }, (_, k): [number, number] => { const y = lerp(-0.45, 1.32, k / 24); return [radius(y), y]; });
  const body: Line[] = [
    ...turns(8, 0.5).map((a) => spin(hull, a)),
    ...[-0.45, -0.3, 0.12, 0.82, 0.86].map((y) => ring(y, radius(y))),
    ring(-0.47, 0.17), ring(-0.58, 0.22), ...turns(8).map((a) => spin([[0.17, -0.47], [0.22, -0.58]], a)),
    // Escotilha
    ...[0.15, 0.13, 0.085].map((r) => circle(0, 0.47, r, 0.36)),
  ];
  for (const a of turns(4, 0.5)) {
    const fin: [number, number][] = [[radius(0), 0], [0.5, -0.2], [0.66, -0.48], [0.66, -0.74], [0.5, -0.56], [radius(-0.42), -0.42]];
    body.push(spin(fin, a - 0.05), spin(fin, a + 0.05), edge(spin([[0.66, -0.74]], a - 0.05)[0], spin([[0.66, -0.74]], a + 0.05)[0]), edge(spin([[0.66, -0.48]], a - 0.05)[0], spin([[0.66, -0.48]], a + 0.05)[0]));
  }
  // Fogo: duas chamas, uma dentro da outra
  const flame = (r: number, y: number) => Array.from({ length: 13 }, (_, k): [number, number] => [r * Math.sin(Math.PI * (0.28 + 0.72 * (k / 12))) , lerp(-0.6, y, k / 12)]);
  const fire = [...turns(7).map((a) => spin(flame(0.2, -1.12), a)), ...turns(5, 0.5).map((a) => spin(flame(0.1, -0.92), a))];

  // Base sólida: três degraus
  const slab = (w: number, y: number): Line => rect(0, 0, w, w, 0, 0.1).map(([x, z]) => [x, y, z] as P3);
  const base: Line[] = [];
  [[2.05, -1.5], [1.65, -1.35], [1.25, -1.2]].forEach(([w, y]) => {
    base.push(slab(w, y), slab(w, y + 0.12));
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) base.push(edge([sx * (w / 2 - 0.03), y, sz * (w / 2 - 0.03)], [sx * (w / 2 - 0.03), y + 0.12, sz * (w / 2 - 0.03)]));
  });
  base.push(ring(-1.08, 0.5), ring(-1.08, 0.42));

  // Ao fundo: fumaça que se abre sobre a base e riscos de velocidade
  const smoke = turns(9).map((a, k) => circle(Math.cos(a) * 0.72, -0.98 + (k % 3) * 0.05, 0.13 + (k % 3) * 0.035, Math.sin(a) * 0.72));
  const speed = ([[-0.85, 0.5, 0.2], [-1.05, -0.1, -0.2], [0.85, 0.75, -0.1], [1.08, 0.1, 0.25], [-0.62, 1.05, -0.3], [0.6, -0.15, 0.5]] as P3[]).map(([x, y, z]) => edge([x, y, z], [x, y - 0.42, z]));
  return build([...body.map(up), ...fire.map(up), ...base.map(down)], [...smoke.map(down), ...speed.map(up)]);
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
  // Espalha as partículas dentro da espessura do traço.
  const rnd = random(3);
  GRAIN = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * STROKE;
    GRAIN.set([Math.cos(a) * r, Math.sin(a) * r, (rnd() - 0.5) * STROKE * 2], i * 3);
  }

  return {
    scatter: scatter(), sheep: sheep(), logo: logo(),
    system: system(), phone: phone(), browser: browser(), agent: agent(), tunnel: tunnel(), rocket: rocket(0), liftoff: rocket(0.75),
  };
}
