import '../styles/profil.css';
import { useEffect, useState } from 'react';
import type { ElementAngabe, ElementWert } from '@fmt/core';
import { Klappe } from './Klappe.js';

/** Kennung eines Ansatzes des Registers (approach.spielbasiert) als Element mit Merkmalen. */
export const ansatzElement = (id: string) => `ansatz:${id.replace(/^approach\./, '')}`;

/** Viele Bezeichnungen enthalten selbst Kommas, manche enden mit einem Punkt. */
const liste = (werte: ElementWert[]) => werte.map((w) => w.label.replace(/\.$/, '')).join('; ');

/** Werte, die nur sagen, dass etwas nicht vorkommt. Auf der Seite wären sie Ballast, in der API stehen sie. */
const FEHLT = new Set(['kein', 'keine', 'keiner', 'keines', 'nein', 'nichts', 'niemand', 'entfaellt']);

async function lade(element: string): Promise<ElementAngabe[]> {
  try {
    const r = await fetch(`/api/elementmerkmale/${encodeURIComponent(element)}`);
    return r.ok ? (((await r.json()) as { merkmale?: ElementAngabe[] }).merkmale ?? []) : [];
  } catch {
    // Der Abschnitt ist eine Zugabe: Ohne Antwort fehlt er, die Seite bleibt vollständig.
    return [];
  }
}

/**
 * Weitere Merkmale eines Elements (GET /api/elementmerkmale/:element), zugeklappt und nach Gruppen geordnet. Gezeigt wird,
 * wozu sich das Element festlegt; `ohneFacetten` lässt weg, was die Seite schon an anderer Stelle nennt. Nur Anzeige.
 */
export function ElementMerkmale({ element, ohneFacetten, id }: { element: string; ohneFacetten?: ReadonlySet<string>; id?: string }) {
  const [geladen, setGeladen] = useState<{ element: string; merkmale: ElementAngabe[] } | null>(null);
  useEffect(() => {
    let aktiv = true;
    lade(element).then((merkmale) => {
      if (aktiv) setGeladen({ element, merkmale });
    });
    return () => {
      aktiv = false;
    };
  }, [element]);

  const sichtbar = geladen?.element === element ? geladen.merkmale.filter((m) => m.kern.some((w) => !FEHLT.has(w.code)) && !(m.facette && ohneFacetten?.has(m.facette))) : [];
  if (sichtbar.length === 0) return null;
  const gruppen = new Map<string, ElementAngabe[]>();
  for (const m of sichtbar) gruppen.set(m.gruppe, [...(gruppen.get(m.gruppe) ?? []), m]);
  return (
    <section id={id} style={{ marginTop: 28 }}>
      <Klappe kopf={<h2>Weitere Merkmale</h2>} kurz={`${sichtbar.length} Angaben zu Ablauf, Zusammenarbeit und Rahmen, von Sprachmodellen bestimmt`}>
        <p className="muted">
          Zwei Sprachmodelle haben diese Angaben bestimmt, sie sind noch nicht von Menschen geprüft. Auf Suche und Planung wirken sie nicht. Was bei diesem Eintrag nicht
          vorkommt oder offen ist, fehlt hier.
        </p>
        <div className="profil-felder">
          {[...gruppen].map(([gruppe, merkmale]) => (
            <section key={gruppe} className="profil-feld element-merkmale">
              <h3>{gruppe}</h3>
              <dl>
                {merkmale.map((m) => (
                  <div key={m.id} className="profil-facette">
                    <dt>{m.name}</dt>
                    <dd>
                      <div>{liste(m.kern)}</div>
                      {m.moeglich.length > 0 && <div className="muted">{`auch möglich: ${liste(m.moeglich)}`}</div>}
                      {m.nicht.length > 0 && <div className="muted">{`eher nicht: ${liste(m.nicht)}`}</div>}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </Klappe>
    </section>
  );
}
