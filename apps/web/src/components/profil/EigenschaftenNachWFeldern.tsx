import '../../styles/profil.css';
import type { fmt4 } from '@fmt/core';

const ROLLE: Record<string, string> = {
  bedingung: 'Bedingung',
  angebot: 'Angebot',
  hinweis: 'Hinweis'
};

/** Ein Eintrag: Wert, Rolle, Kennzeichen für ungeeignet und Vorschlag. */
function Eintrag({ e }: { e: fmt4.ProfilEintrag }) {
  return (
    <li className={e.vorschlag ? 'profil-vorschlag' : undefined}>
      {e.ungeeignet ? <span>ungeeignet für {e.wertLabel}</span> : <span>{e.wertLabel}</span>}
      {e.rolle && e.rolle !== 'angebot' && <span className="status-badge profil-rolle">{ROLLE[e.rolle] ?? e.rolle}</span>}
      {e.vorschlag && <span className="status-badge profil-vorschlag-marke">Vorschlag (ungeprüft)</span>}
      {e.grund && <span className="muted"> – {e.grund}</span>}
    </li>
  );
}

/**
 * Eigenschaften einer Methode nach den W-Feldern: je W-Feld die Facetten mit ihren Werten. Vorschläge sind als
 * „Vorschlag (ungeprüft)“ gekennzeichnet; sie wirken nicht in der Methodensuche.
 */
export function EigenschaftenNachWFeldern({ anzeige }: { anzeige: fmt4.ProfilAnzeige }) {
  if (anzeige.felder.length === 0) return <p>Zu dieser Methode sind keine Eigenschaften erfasst.</p>;
  return (
    <div className="profil-felder">
      {anzeige.felder.map((f) => {
        const facetten = new Map<string, fmt4.ProfilEintrag[]>();
        for (const e of f.eintraege) (facetten.get(e.label) ?? facetten.set(e.label, []).get(e.label)!).push(e);
        return (
          <section key={f.wFeld} className="card profil-feld" role="region" aria-label={f.label}>
            <h3>
              {f.label}
              {f.frage && <span className="muted profil-frage"> {f.frage}</span>}
            </h3>
            <dl>
              {[...facetten].map(([label, eintraege]) => (
                <div key={label} className="profil-facette">
                  <dt>{label}</dt>
                  <dd>
                    <ul>
                      {eintraege.map((e, i) => (
                        <Eintrag key={`${e.facette}-${i}`} e={e} />
                      ))}
                    </ul>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}
    </div>
  );
}
