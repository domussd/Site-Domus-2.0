/** Movimento das nanopartículas. Pontos e conexões usam o mesmo código, para andarem sempre juntos. */
export const swarmVertex = /* glsl */ `
attribute vec3 aFrom;
attribute vec3 aTo;
attribute float aFromLight;
attribute float aToLight;
attribute vec4 aSeed;   // direção própria (xyz) e sorteio (w)
attribute float aOrder; // posição ao longo do traço, de 0 a 1

uniform float uProgress;
uniform float uMorph;   // 0 quando origem e destino são a mesma forma
uniform float uTime;
uniform float uCalm;
uniform float uBurst;
uniform float uPush;
uniform float uLight;
uniform float uPixels;
uniform vec3 uPointer;
uniform float uFocus;    // distância em foco
uniform float uAperture; // abertura da lente: quanto o resto desfoca

varying float vAlpha;
varying float vEnergy;
varying float vHalo;
varying float vBlur;

float ease(float t) { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }

void main() {
  float r = aSeed.w;

  // A forma se dissolve e se recompõe do centro para fora, como um tecido que cresce.
  float wave = clamp(length(aTo.xy) / 2.0, 0.0, 1.0) * 0.7 + r * 0.3;
  float local = mix(uProgress, ease(clamp(uProgress * 1.6 - wave * 0.6, 0.0, 1.0)), uMorph);
  float flight = sin(3.14159 * local) * uMorph * (1.0 - uCalm);
  vec3 p = mix(aFrom, aTo, local);

  // Em voo, seguem correntes em vez de explodirem ao acaso.
  float turn = flight * (0.9 + r * 0.7);
  p.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p.xz;
  vec3 stream = vec3(
    sin(p.y * 2.6 + uTime * 0.7 + r * 1.5),
    sin(p.z * 2.2 - uTime * 0.5 + p.x * 1.7),
    cos(p.x * 2.4 + uTime * 0.6 + r * 1.5));
  p += (stream * 0.42 + aSeed.xyz * (0.1 + 0.55 * r * r)) * flight;

  p += aSeed.xyz * vec3(1.0, 0.8, 1.6) * uBurst * (0.2 + r * 0.8);

  // Poucas sentinelas pairam em volta dos traços.
  float scout = step(0.965, r) * (1.0 - uCalm);
  p += aSeed.xyz * scout * (0.07 + 0.05 * sin(uTime * 1.3 + aOrder * 90.0));

  // O cursor afasta as células, que se acendem.
  vec2 away = p.xy - uPointer.xy;
  float d = length(away) + 1e-4;
  float near = pow(max(0.0, 1.0 - d / 0.62), 2.0) * uPush;
  p.xy += away / d * near * 0.3 * (0.5 + r);
  p.z += near * (0.2 + r * 0.7);

  // Pulsos de energia correm pelas linhas.
  float pulse = pow(max(0.0, sin(aOrder * 56.5 - uTime * 1.5)), 36.0) * (1.0 - uCalm);

  vEnergy = clamp(flight * 1.25 + near * 1.6 + pulse * 0.85 + scout * 0.8 + uBurst, 0.0, 1.0);
  float light = mix(aFromLight, aToLight, local) * uLight;
  vHalo = step(fract(r * 37.0), 0.12);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

#ifdef LINKS
  vAlpha = flight * 0.3 * uLight * smoothstep(1.0, 3.0, -mv.z);
  vBlur = 0.0;
#else
  float size = mix(0.0125 + 0.005 * fract(r * 91.0) + pulse * 0.007, 0.15, vHalo);
  float scale = length(modelMatrix[0].xyz);
  float sharp = max(1.5, size * scale * uPixels / max(0.2, -mv.z));
  float coc = abs(-mv.z - uFocus) / max(0.35, -mv.z) * uAperture * uPixels;
  // Fora de foco, cada célula vira um disco de luz. Poucas bastam: o resto some e poupa a placa de vídeo.
  float wide = min(sharp + coc, 0.075 * uPixels * 0.54);
  float keep = clamp(sharp * 5.0 / wide, 0.05, 1.0);
  float shown = step(fract(r * 53.0), keep);
  vBlur = smoothstep(1.3, 3.0, wide / sharp) * (1.0 - vHalo);
  gl_PointSize = mix(wide, min(sharp, 0.09 * uPixels), vHalo) * shown;
  float spread = mix(pow(sharp / wide, 0.9), 1.0, vHalo);
  vAlpha = clamp(light + flight * 0.2 * uLight, 0.0, 1.0) * mix(1.0, 0.5, scout) * spread;
  // O que encosta na câmera se dissolve, para ela atravessar a forma.
  vAlpha *= smoothstep(0.15, 0.7, -mv.z);
#endif
}`;

export const swarmFragment = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uEnergy;
uniform float uSand;
varying float vAlpha;
varying float vEnergy;
varying float vHalo;
varying float vBlur;

void main() {
  vec3 color = mix(uInk, uEnergy, vEnergy);
#ifdef LINKS
  gl_FragColor = vec4(color * vAlpha, vAlpha * uSand);
#else
  vec2 q = abs(gl_PointCoord - 0.5);
  float hex = max(q.x * 0.866 + q.y * 0.5, q.y);
  float cell = 1.0 - smoothstep(0.34, 0.48, hex);
  // Bokeh hexagonal, com a borda mais clara, como o de uma lente de verdade
  cell = mix(cell, (1.0 - smoothstep(0.42, 0.5, hex)) * (0.62 + 0.38 * smoothstep(0.26, 0.42, hex)), vBlur);
  float glow = exp(-dot(q, q) * 26.0) * (1.0 - smoothstep(0.38, 0.5, length(q))) * (0.055 + 0.12 * vEnergy);
  float a = mix(cell, glow, vHalo) * vAlpha;
  // Sobre o azul o brilho soma luz; sobre o areia, cobre como tinta.
  gl_FragColor = vec4(color * a, a * mix(1.0 - vHalo, 1.0, uSand));
#endif
}`;

export const hudVertex = /* glsl */ `
varying vec2 vP;
void main() {
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/** Painel de anéis: tudo desenhado por fórmula, sempre nítido e sem imagens. */
export const hudFragment = /* glsl */ `
uniform float uSpin;
uniform float uProgress;
uniform float uActive;
uniform float uAlpha;
uniform float uLayer;
uniform float uSand;
uniform vec3 uInk;
uniform vec3 uEnergy;
varying vec2 vP;

const float TAU = 6.28318;

float band(float r, float at, float width, float px) {
  return 1.0 - smoothstep(width * 0.5, width * 0.5 + px, abs(r - at));
}
float glow(float r, float at) { return exp(-abs(r - at) * 34.0) * 0.16; }
/** 1 dentro do arco que começa em "from" e ocupa "span" (em voltas). */
float arc(float turn, float from, float span) { return step(fract(turn - from), span); }
float ticks(float turn, float count, float r, float width, float px) {
  float d = abs(fract(turn * count) - 0.5) / count * TAU * r;
  return 1.0 - smoothstep(width * 0.5, width * 0.5 + px, d);
}

void main() {
  float r = length(vP);
  if (r > 1.0) discard;
  float px = fwidth(r) * 1.2;
  float turn = atan(vP.y, vP.x) / TAU + 0.5;
  float line = 0.0;
  // Luz ambiente que recorta a peça do fundo
  float hot = (1.0 - uLayer) * (exp(-r * 3.4) - 0.033) * 0.2 * (1.0 - uSand);

  if (uLayer < 0.5) {
    float a = turn + uSpin * 0.05;
    float shell = arc(a, 0.02, 0.29) + arc(a, 0.36, 0.13) + arc(a, 0.55, 0.38);
    line += band(r, 0.965, 0.003, px) * shell * 0.8;

    float b = turn - uSpin * 0.09;
    float heavy = arc(b, 0.1, 0.17) + arc(b, 0.62, 0.07);
    line += band(r, 0.925, 0.022, px) * heavy * 0.45 + glow(r, 0.925) * heavy;
    line += band(r, 0.905, 0.002, px) * 0.5;

    // Seis sensores, como nos painéis de referência
    float s = (fract(turn * 6.0 + uSpin * 0.12) - 0.5) / 6.0 * TAU;
    float node = length(vec2(r * cos(s) - 0.965, r * sin(s)));
    line *= smoothstep(0.03, 0.034, node);
    line += band(node, 0.022, 0.004, fwidth(node)) + (1.0 - smoothstep(0.007, 0.011, node)) * 0.9;
  } else {
    float c = turn - uSpin * 0.04;
    line += band(r, 0.93, 0.03, px) * ticks(c, 144.0, r, 0.003, px) * 0.6;
    line += band(r, 0.922, 0.055, px) * ticks(c, 12.0, r, 0.006, px);

    // Anel tracejado que se preenche conforme a forma se monta
    float dash = step(0.38, fract((turn + r * 0.12) * 72.0));
    float done = step(fract(turn + 0.25), uProgress) * uActive;
    line += band(r, 0.855, 0.028, px) * dash * 0.22;
    hot += band(r, 0.855, 0.028, px) * dash * done + glow(r, 0.855) * (done * 1.6 + 0.35);

    float e = turn + uSpin * 0.14;
    line += band(r, 0.805, 0.004, px) * (arc(e, 0.0, 0.21) + arc(e, 0.3, 0.34) + arc(e, 0.75, 0.12));
    line += band(r, 0.785, 0.008, px) * ticks(e, 90.0, r, 0.008, px) * 0.5;

    // Varredura de radar
    float sweep = pow(fract(turn + uSpin * 0.11), 10.0);
    hot += sweep * 0.1 * smoothstep(0.25, 0.8, r) * step(r, 0.84);
  }

  float a = clamp((line * 0.55 + hot * 0.9) * uAlpha, 0.0, 1.0);
  vec3 color = mix(uEnergy, uInk, uSand);
  gl_FragColor = vec4(color * a, a * uSand);
}`;

/** Poeira luminosa entre a câmera e a peça: dá profundidade e responde à rolagem. */
export const moteVertex = /* glsl */ `
uniform float uTime;
uniform float uTravel;
uniform float uPixels;
varying float vTone;
varying float vFade;
void main() {
  vec3 p = position;
  p.y = mod(p.y + uTravel * (0.4 + p.z * 0.12) + uTime * 0.03, 7.0) - 3.5;
  p.x += sin(uTime * 0.18 + position.y * 3.0) * 0.25;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float coc = abs(-mv.z - 9.0) / -mv.z * 0.012;
  gl_PointSize = (0.012 / -mv.z + coc) * uPixels;
  vTone = fract(position.x * 7.3);
  vFade = 0.05 + 0.4 * smoothstep(0.004, 0.0, coc);
}`;

export const moteFragment = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uEnergy;
uniform float uSand;
varying float vTone;
varying float vFade;
void main() {
  vec2 q = abs(gl_PointCoord - 0.5);
  float hex = max(q.x * 0.866 + q.y * 0.5, q.y);
  float a = (1.0 - smoothstep(0.4, 0.5, hex)) * (0.6 + 0.4 * smoothstep(0.25, 0.42, hex)) * vFade;
  gl_FragColor = vec4(mix(uEnergy, uInk, step(0.55, vTone)) * a, a * uSand);
}`;
