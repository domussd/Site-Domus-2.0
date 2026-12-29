'use client';

import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';

export function Typewriter({ phrases }: { phrases: string[] }) {
  const reduced = useReducedMotion();
  const [state, setState] = useState({ index: 0, length: phrases[0].length, erasing: false });
  const phrase = phrases[state.index];

  useEffect(() => {
    if (reduced) return;
    const full = !state.erasing && state.length === phrase.length;
    const timer = setTimeout(
      () =>
        setState(({ index, length, erasing }) => {
          if (full) return { index, length, erasing: true };
          if (erasing && length === 0) return { index: (index + 1) % phrases.length, length: 0, erasing: false };
          return { index, length: length + (erasing ? -1 : 1), erasing };
        }),
      full ? 2400 : state.erasing ? 45 : 85
    );
    return () => clearTimeout(timer);
  }, [state, phrase, phrases.length, reduced]);

  return (
    <>
      {phrase.slice(0, state.length)}
      <span className="ml-1 inline-block h-[0.78em] w-[3px] animate-blink bg-current align-baseline" />
    </>
  );
}
