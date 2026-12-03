import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Ansatz-Marken des Katalogs ohne Scrollbalken. Breit stehen sie in höchstens zwei Zeilen, schmal in einer; was nicht
 * hineinpasst, steht hinter „weitere Ansätze (n)“. Wie viele Marken passen, misst eine unsichtbare Messzeile mit
 * denselben Marken (eine Zeile, ohne Umbruch). Der gewählte Ansatz bleibt immer sichtbar. Aufgeklappt umbrechen alle
 * Marken; die Trefferliste rückt nur um die tatsächlich hinzukommenden Zeilen nach unten.
 */
export function AnsatzLeiste({
  werte,
  aktiv,
  onWahl
}: {
  werte: Array<{ id: string; label: string }>;
  aktiv: string;
  onWahl: (id: string) => void;
}) {
  const [offen, setOffen] = useState(false);
  // Zahl der Marken (ohne „Alle Ansätze“), die zugeklappt sichtbar sind; null heißt: alle (vor der ersten Messung, jsdom).
  const [sichtbar, setSichtbar] = useState<number | null>(null);
  const huelle = useRef<HTMLDivElement>(null);
  const mess = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const h = huelle.current;
    const m = mess.current;
    if (!h || !m) return;
    const rechne = () => {
      const breite = h.clientWidth;
      const marken = [...m.querySelectorAll<HTMLElement>('[data-mess="marke"]')].map((e) => e.offsetWidth);
      const knopf = m.querySelector<HTMLElement>('[data-mess="knopf"]')?.offsetWidth ?? 0;
      if (!breite || !marken.length || marken.every((w) => w === 0)) return setSichtbar(null);
      const abstand = parseFloat(getComputedStyle(m).columnGap || '8') || 8;
      const zeilen = window.matchMedia?.('(max-width: 760px)').matches ? 1 : 2;
      // Passt alles in die erlaubten Zeilen, gibt es keinen Aufklapper.
      const verteile = (reserve: number) => {
        let zeile = 1;
        let x = 0;
        let n = 0;
        for (const w of marken) {
          const platz = zeile === zeilen ? breite - reserve : breite;
          const naechst = x === 0 ? w : x + abstand + w;
          if (naechst <= platz) {
            x = naechst;
            n++;
            continue;
          }
          if (zeile === zeilen) break;
          zeile++;
          x = w;
          if (x > (zeile === zeilen ? breite - reserve : breite)) break;
          n++;
        }
        return n;
      };
      const alle = verteile(0);
      if (alle >= marken.length) return setSichtbar(null);
      // marken[0] ist „Alle Ansätze“; sichtbar zählt nur die Ansätze dahinter.
      setSichtbar(Math.max(0, verteile(knopf + abstand) - 1));
    };
    rechne();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(rechne) : null;
    ro?.observe(h);
    document.fonts?.ready.then(rechne).catch(() => undefined);
    return () => ro?.disconnect();
  }, [werte]);

  const zugeklappt = sichtbar != null && !offen;
  let gezeigt = werte;
  if (zugeklappt) {
    gezeigt = werte.slice(0, sichtbar);
    // Ein gewählter Ansatz hinter dem Aufklapper tritt an die letzte sichtbare Stelle.
    const gewaehlt = werte.find((w) => w.id === aktiv);
    if (gewaehlt && !gezeigt.includes(gewaehlt)) gezeigt = sichtbar > 0 ? [...gezeigt.slice(0, sichtbar - 1), gewaehlt] : [gewaehlt];
  }
  const verborgen = werte.length - gezeigt.length;

  const marke = (id: string, label: string, gedrueckt: boolean, mess = false) => (
    <button
      type="button"
      className="kat-chip"
      aria-pressed={mess ? undefined : gedrueckt}
      tabIndex={mess ? -1 : undefined}
      data-mess={mess ? 'marke' : undefined}
      onClick={mess ? undefined : () => onWahl(id === '' || aktiv === id ? '' : id)}
    >
      {label}
    </button>
  );

  return (
    <div className="kat-ansaetze" ref={huelle}>
      <ul className="kat-chipleiste" role="group" aria-label="Filter nach didaktischem Ansatz" data-offen={offen ? '' : undefined}>
        <li>{marke('', 'Alle Ansätze', !aktiv)}</li>
        {gezeigt.map((a) => (
          <li key={a.id}>{marke(a.id, a.label, aktiv === a.id)}</li>
        ))}
        {(verborgen > 0 || (offen && sichtbar != null)) && (
          <li>
            <button type="button" className="kat-chip kat-chip--mehr" aria-expanded={offen} onClick={() => setOffen((o) => !o)}>
              {offen ? 'weniger Ansätze' : `weitere Ansätze (${verborgen})`}
            </button>
          </li>
        )}
      </ul>
      {/* Messzeile: dieselben Marken in einer Zeile, unsichtbar und für Hilfsmittel verborgen. */}
      <div className="kat-chipmessung" ref={mess} aria-hidden="true">
        {marke('', 'Alle Ansätze', false, true)}
        {werte.map((a) => (
          <span key={a.id}>{marke(a.id, a.label, false, true)}</span>
        ))}
        <button type="button" className="kat-chip kat-chip--mehr" tabIndex={-1} data-mess="knopf">
          weitere Ansätze ({werte.length})
        </button>
      </div>
    </div>
  );
}
