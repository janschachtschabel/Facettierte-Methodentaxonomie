/** Schmale Ansicht (Handy): die Seitenleiste öffnet sich dort als Blatt. Ohne matchMedia (Tests) nie schmal. */
import { useEffect, useState } from 'react';

const ABFRAGE = '(max-width: 760px)';

const abfrage = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(ABFRAGE) : null);

export function useSchmal(): boolean {
  const [schmal, setSchmal] = useState(() => Boolean(abfrage()?.matches));
  useEffect(() => {
    const mm = abfrage();
    if (!mm) return;
    const neu = () => setSchmal(mm.matches);
    mm.addEventListener?.('change', neu);
    return () => mm.removeEventListener?.('change', neu);
  }, []);
  return schmal;
}
