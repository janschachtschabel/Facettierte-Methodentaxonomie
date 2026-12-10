import { useEffect, type RefObject } from 'react';

/**
 * Schreibt die gemessene Höhe eines Elements als CSS-Variable auf `<html>` und entfernt sie beim Verlassen. Klebende
 * Teile (Kopfzeile, Schrittleiste, Weiter-Leiste) sagen so den anderen, wie viel Platz sie belegen. Ohne
 * `ResizeObserver` (jsdom) bleibt es beim Ersatzwert aus dem CSS.
 */
export function useHoeheAlsVariable(ref: RefObject<HTMLElement | null>, name: string): void {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const wurzel = document.documentElement;
    const beobachter = new ResizeObserver(() => wurzel.style.setProperty(name, `${Math.ceil(el.getBoundingClientRect().height)}px`));
    beobachter.observe(el);
    return () => {
      beobachter.disconnect();
      wurzel.style.removeProperty(name);
    };
  }, [ref, name]);
}
