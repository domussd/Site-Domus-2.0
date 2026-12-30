'use client';

import { useEffect, useRef } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useTranslations } from 'next-intl';
import { ease, filmFrame } from '@/lib/scene/film-frame';

/** Quadros gerados no Blender por tools/cena-domus. */
const SETS = { wide: { dir: 'larga', count: 144 }, tall: { dir: 'alta', count: 72 } };
/** Mude ao gerar quadros novos: o navegador guarda os antigos por uma semana. */
const VERSION = 6;
const NIGHT = '8, 0, 40';

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** De longe para perto: 0, 16, 32… depois os do meio. A cena já anda com poucos quadros carregados. */
function loadOrder(count: number) {
  const order = new Set<number>();
  for (let step = 16; step >= 1; step /= 2) for (let i = 0; i < count; i += step) order.add(i);
  return [...order];
}

function play(canvas: HTMLCanvasElement, progress: MotionValue<number>, still: boolean) {
  const { dir, count } = matchMedia('(orientation: portrait)').matches ? SETS.tall : SETS.wide;
  const ctx = canvas.getContext('2d')!;
  const root = document.documentElement;
  const frames: (HTMLImageElement | undefined)[] = [];
  const queue = still ? [Math.round(count * 0.46)] : loadOrder(count);
  let alive = true;
  let near = false;
  let raf = 0;
  let at = -1;
  let drawn = '';
  let last = 0;

  const next = async () => {
    while (alive && queue.length) {
      const i = queue.shift()!;
      const img = new Image();
      img.src = `/cena/${dir}/${String(i).padStart(3, '0')}.webp?v=${VERSION}`;
      try {
        await img.decode();
        frames[i] = img;
      } catch {
        // quadro que falhou: o vizinho mais próximo aparece no lugar
      }
    }
  };

  const nearest = (i: number) => {
    for (let d = 0; d < count; d++) {
      if (frames[i - d]) return i - d;
      if (frames[i + d]) return i + d;
    }
    return -1;
  };

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    drawn = '';
  };

  const draw = (now: number) => {
    raf = near ? requestAnimationFrame(draw) : 0;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const p = progress.get();
    const goal = still ? 0.46 : clamp01((p - 0.1) / 0.76);
    at = at < 0 || still ? goal : at + (goal - at) * (1 - Math.exp(-dt * 12));

    const i = nearest(Math.round(at * (count - 1)));
    const shown = i < 0 ? 0 : ease(clamp01((p - 0.05) / 0.05)) * ease(clamp01((1 - p) / 0.07));
    canvas.style.opacity = String(shown);
    // Com a cena cobrindo a tela, as partículas de trás não precisam ser desenhadas.
    if (shown === 1) root.dataset.covered = '';
    else delete root.dataset.covered;
    if (i < 0) return;

    const { width: cw, height: ch } = canvas;
    const img = frames[i]!;
    const { width: iw, height: ih } = img;
    const { k, dy } = filmFrame(cw, ch, iw, ih, at);
    const key = `${i}|${k.toFixed(4)}|${dy.toFixed(1)}`;
    if (key === drawn) return;
    drawn = key;

    const w = iw * k;
    const h = ih * k;
    const x = (cw - w) / 2;
    const y = (ch - h) / 2 + dy;

    ctx.fillStyle = `rgb(${NIGHT})`;
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, x, y, w, h);
    feather(ctx, x, y, w, h, cw, ch);
  };

  /** Dissolve no fundo as bordas da imagem que aparecem dentro da tela. */
  const feather = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, cw: number, ch: number) => {
    const size = Math.min(w, h) * 0.12;
    const band = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, `rgba(${NIGHT}, 1)`);
      g.addColorStop(1, `rgba(${NIGHT}, 0)`);
      c.fillStyle = g;
      c.fillRect(rx, ry, rw, rh);
    };
    if (y > 0) band(0, y, 0, y + size, 0, y - 1, cw, size + 1);
    if (y + h < ch) band(0, y + h, 0, y + h - size, 0, y + h - size, cw, size + 1);
    if (x > 0) band(x, 0, x + size, 0, x - 1, 0, size + 1, ch);
    if (x + w < cw) band(x + w, 0, x + w - size, 0, x + w - size, 0, size + 1, ch);
  };

  const seen = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    if (near && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(draw);
    }
    if (!near) delete root.dataset.covered;
  });
  seen.observe(canvas);
  const sized = new ResizeObserver(resize);
  sized.observe(canvas);

  // Só depois que a página terminou de carregar, para não disputar rede com o topo.
  const begin = () => { for (let n = 0; n < 6; n++) void next(); };
  if (document.readyState === 'complete') begin();
  else window.addEventListener('load', begin, { once: true });

  return () => {
    alive = false;
    near = false;
    cancelAnimationFrame(raf);
    seen.disconnect();
    sized.disconnect();
    window.removeEventListener('load', begin);
    delete root.dataset.covered;
  };
}

function Caption({ progress, range, last, children }: { progress: MotionValue<number>; range: [number, number]; last?: boolean; children: string }) {
  const [a, b] = range;
  const opacity = useTransform(progress, [a, a + 0.05, b - 0.05, b], [0, 1, 1, 0]);
  const y = useTransform(progress, [a, b], [24, -24]);

  return (
    <motion.p
      style={{ opacity, y }}
      className={`absolute inset-x-6 top-[76svh] text-center font-display leading-tight text-balance text-fg text-[clamp(1.6rem,3vw,2.75rem)] ${
        last ? 'lg:top-[40svh] lg:right-auto lg:left-[4vw] lg:w-[23vw] lg:text-left' : 'lg:top-auto lg:bottom-[5svh]'
      }`}
    >
      {children}
    </motion.p>
  );
}

/** A logo se abre em camadas de tecnologia e a câmera entra pelo "O" até a ovelha no processador. */
export function Film() {
  const t = useTranslations('film');
  const ref = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });

  useEffect(() => {
    if (!canvas.current) return;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const still = !!saving || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = canvas.current;
    let stop = play(el, scrollYProgress, still);
    // Em pé e deitado usam quadros diferentes.
    const turn = matchMedia('(orientation: portrait)');
    const restart = () => { stop(); stop = play(el, scrollYProgress, still); };
    turn.addEventListener('change', restart);
    return () => { turn.removeEventListener('change', restart); stop(); };
  }, [scrollYProgress]);

  return (
    <section ref={ref} className="relative h-[600svh] motion-reduce:h-[300svh]">
      <i data-scene="stage" className="absolute top-[13%] h-0" />
      <i data-scene="core" className="absolute top-[60%] h-0" />
      <i data-scene="core" className="absolute top-[90%] h-0" />
      <div className="sticky top-0 h-svh overflow-hidden">
        <canvas ref={canvas} data-film aria-hidden="true" className="absolute inset-0 h-full w-full opacity-0" />
        <Caption progress={scrollYProgress} range={[0.06, 0.28]}>{t('first')}</Caption>
        <Caption progress={scrollYProgress} range={[0.32, 0.58]}>{t('second')}</Caption>
        <Caption progress={scrollYProgress} range={[0.8, 1]} last>{t('third')}</Caption>
      </div>
    </section>
  );
}
