'use client';

import { useEffect, useRef, useState } from 'react';

/** Tela fixa atrás da página. O three.js só é baixado depois que o texto já apareceu. */
export function SceneCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let scene: { dispose(): void } | undefined;
    let alive = true;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    import('@/lib/scene/engine')
      .then(({ BrandScene }) => {
        if (alive && ref.current) scene = new BrandScene(ref.current, calm);
      })
      .catch(() => alive && setFailed(true)); // sem WebGL: fica a logo parada

    return () => {
      alive = false;
      scene?.dispose();
    };
  }, []);

  // Tema da página (azul ou areia) acompanha a seção que ocupa a tela.
  useEffect(() => {
    const root = document.documentElement;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting || entry.boundingClientRect.top < 0) root.dataset.theme = 'sand';
        else delete root.dataset.theme;
      },
      { rootMargin: '0px 0px -45% 0px' }
    );
    const target = document.querySelector('[data-theme-start]');
    if (target) observer.observe(target);
    return () => {
      observer.disconnect();
      delete root.dataset.theme;
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
      {failed ? (
        <div className="absolute top-1/2 left-[56%] hidden h-[60vh] w-[36vw] -translate-y-1/2 bg-[url(/marca-empilhada.png)] bg-contain bg-center bg-no-repeat lg:block" />
      ) : (
        <canvas ref={ref} className="h-full w-full" />
      )}
    </div>
  );
}
