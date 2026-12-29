import type { SceneName } from '@/lib/scene/engine';

/** Diz à cena 3D que forma mostrar quando esta seção chega à tela. A seção precisa ser `relative`. */
export function SceneMark({ name }: { name: SceneName }) {
  return <i data-scene={name} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-svh lg:h-full" />;
}
