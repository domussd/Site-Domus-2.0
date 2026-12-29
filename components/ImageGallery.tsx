'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

type Labels = { close: string; previous: string; next: string };
type GalleryImage = { src: string; alt: string; enlarge: string };

const CONTROL = 'grid size-12 place-items-center bg-sand text-night hover:bg-white';

export function ImageGallery({ images, labels }: { images: GalleryImage[]; labels: Labels }) {
  // <dialog> nativo: prende o foco, fecha com Esc e devolve o foco à miniatura.
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);

  const open = (i: number) => {
    // Desenha o conteúdo antes de abrir, para o foco ir ao primeiro botão.
    flushSync(() => setIndex(i));
    dialog.current?.showModal();
  };
  const move = (step: number) =>
    setIndex((i) => (i === null ? null : (i + step + images.length) % images.length));

  return (
    <>
      <ul className="grid gap-5 sm:grid-cols-2">
        {images.map((image, i) => (
          <li key={image.src}>
            <button
              type="button"
              onClick={() => open(i)}
              aria-label={image.enlarge}
              className="group block w-full cursor-zoom-in outline-sand"
            >
              <span className="relative block aspect-[8/5] overflow-hidden bg-white">
                <Image
                  src={image.src}
                  alt=""
                  fill
                  className="scale-[1.02] object-cover object-top transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.05]"
                  sizes="(max-width: 640px) 100vw, 620px"
                />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-label={index === null ? undefined : images[index].alt}
        onClose={() => setIndex(null)}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') move(-1);
          if (e.key === 'ArrowRight') move(1);
        }}
        className="m-auto w-[min(94vw,80rem)] max-w-none bg-transparent text-white outline-none"
      >
        {index !== null && (
          <>
            <div className="relative h-[min(75dvh,60vw)] min-h-60 w-full">
              <Image src={images[index].src} alt={images[index].alt} fill loading="eager" className="object-contain" sizes="94vw" />
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <p aria-live="polite">{index + 1} / {images.length}</p>
              <div className="flex gap-2 p-1">
                <button type="button" onClick={() => move(-1)} aria-label={labels.previous} className={CONTROL}>
                  <ChevronLeft />
                </button>
                <button type="button" onClick={() => move(1)} aria-label={labels.next} className={CONTROL}>
                  <ChevronRight />
                </button>
                <button type="button" onClick={() => dialog.current?.close()} aria-label={labels.close} className={CONTROL}>
                  <X />
                </button>
              </div>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
