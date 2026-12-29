import { notFound } from 'next/navigation';

/** Endereços desconhecidos caem aqui para mostrar a página 404 do site, no idioma certo. */
export default function CatchAll() {
  notFound();
}
