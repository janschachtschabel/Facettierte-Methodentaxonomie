/**
 * Der fertige Plan im Schritt „Szenario“: „Wer macht was in welcher Phase“ mit einer Spalte je Teilgruppe, darunter die
 * Anlagen. Breit als Tabelle (rollt bei vielen Spalten waagrecht, Zeit und Phase bleiben stehen), schmal je Phase eine
 * Karte mit einem Abschnitt je Akteur. Nur Anzeige; entschieden wird in den Schritten Teilgruppen und Material.
 */
import type { ReactNode } from 'react';
import type { Anlage, PlanGruppe, PlanGruppenEintrag, PlanModell, PlanZeile } from '../../planner/planTabelle.js';

interface Props {
  modell: PlanModell;
  begriffe: { lehrende: string; lernende: string };
  schmal: boolean;
  /** Sprung in den Schritt Teilgruppen (offene Vorschläge entscheiden). */
  onTeilgruppen: () => void;
}

const gruppenKopf = (g: PlanGruppe) => (
  <>
    <span className="bk-pt-gruppe-name">{g.label}</span>
    {g.anzahl ? <small className="bk-num">{g.anzahl} Lernende</small> : null}
  </>
);

function Eintrag({ e, onTeilgruppen }: { e: PlanGruppenEintrag; onTeilgruppen: () => void }) {
  if (e.art === 'gleich') return <p className="bk-pt-gleich">wie alle</p>;
  return (
    <div className="bk-pt-eintrag" data-art={e.art} data-offen={e.offen || undefined}>
      {e.offen && <p className="bk-pt-offen">Vorschlag, noch offen</p>}
      <p className="bk-pt-titel">
        {e.ort ? <span className="muted">{e.ort}: </span> : null}
        <strong data-katalogtext>{e.titel}</strong>
        {e.dauerMin ? <span className="bk-num muted"> · {e.dauerMin} min</span> : null}
      </p>
      {e.text && !e.offen && <p className="bk-klein">{e.text}</p>}
      {!e.offen && e.schritte && e.schritte.length > 0 && (
        <ol className="bk-pt-schritte bk-klein">
          {e.schritte.map((s, i) => (
            <li key={i} data-katalogtext>
              {s}
            </li>
          ))}
        </ol>
      )}
      {e.offen && (
        <button type="button" className="bk-link bk-klein" onClick={onTeilgruppen}>
          Im Schritt Teilgruppen entscheiden
        </button>
      )}
    </div>
  );
}

function Womit({ z, anlagen }: { z: PlanZeile; anlagen: Anlage[] }) {
  if (!z.anlagen.length) return <span className="muted">–</span>;
  return (
    <ul className="bk-pt-womit">
      {z.anlagen.map((n) => {
        const a = anlagen[n - 1];
        return (
          <li key={n}>
            <a href={`#bk-anlage-${n}`}>Anlage {n}</a>
            {a?.gruppe ? <span className="bk-klein"> (für {a.gruppe})</span> : null}
            {a ? <span className="bk-pt-womit-titel bk-klein">{a.titel}</span> : null}
          </li>
        );
      })}
    </ul>
  );
}

export function PlanTabelle({ modell, begriffe, schmal, onTeilgruppen }: Props) {
  const lernendeKopf = `${begriffe.lernende === 'Lernende' ? 'Lerngruppe' : begriffe.lernende} (alle)`;
  const mitAblauf = modell.zeilen.some((z) => z.ablauf);
  const zellen = (z: PlanZeile, g: PlanGruppe): ReactNode =>
    (z.gruppen[g.id] || []).map((e, i) => <Eintrag key={i} e={e} onTeilgruppen={onTeilgruppen} />);

  return (
    <section className="bk-pt" aria-labelledby="bk-pt-titel">
      <h3 id="bk-pt-titel">Wer macht was in welcher Phase</h3>
      {modell.gruppen.length === 0 && (
        <p className="muted bk-klein">Alle arbeiten gleich. Teilgruppen mit eigenem Vorgehen legst du im Schritt Teilgruppen fest.</p>
      )}
      {schmal ? (
        <ol className="bk-pt-karten">
          {modell.zeilen.map((z) => (
            <li key={z.key} className="bk-pt-karte">
              <p className="muted bk-klein bk-num">
                {z.zeit} · {z.nr} · <span data-katalogtext>{z.phaseLabel}</span>
              </p>
              <h4 data-katalogtext>{z.methode}</h4>
              {z.ablauf && <p className="bk-pt-ablauf">{z.ablauf}</p>}
              <dl>
                <dt>{begriffe.lehrende}</dt>
                <dd data-katalogtext>{z.lehrkraft || '–'}</dd>
                <dt>{lernendeKopf}</dt>
                <dd data-katalogtext>{z.lernende || '–'}</dd>
                {modell.gruppen.map((g) => (
                  <div key={g.id} className="bk-pt-karte-gruppe">
                    <dt>{gruppenKopf(g)}</dt>
                    <dd>{zellen(z, g)}</dd>
                  </div>
                ))}
                <dt>Womit</dt>
                <dd>
                  <Womit z={z} anlagen={modell.anlagen} />
                </dd>
              </dl>
            </li>
          ))}
        </ol>
      ) : (
        <div className="bk-pt-rolle" role="region" aria-label="Plan, waagrecht rollbar" tabIndex={0}>
          <table className="bk-pt-tabelle" data-gruppen={modell.gruppen.length}>
            <caption className="sr-only">Wer macht was in welcher Phase</caption>
            <thead>
              <tr>
                <th scope="col" className="bk-pt-fix bk-pt-zeit">
                  Zeit
                </th>
                <th scope="col" className="bk-pt-fix bk-pt-phase">
                  Phase und Methode
                </th>
                {mitAblauf && (
                  <th scope="col" className="bk-pt-ablaufkopf">
                    Ablauf zum Thema
                  </th>
                )}
                <th scope="col">{begriffe.lehrende}</th>
                <th scope="col">{lernendeKopf}</th>
                {modell.gruppen.map((g) => (
                  <th key={g.id} scope="col" className="bk-pt-gruppe">
                    {gruppenKopf(g)}
                  </th>
                ))}
                <th scope="col">Womit</th>
              </tr>
            </thead>
            <tbody>
              {modell.zeilen.map((z) => (
                <tr key={z.key} data-neben={z.neben || undefined}>
                  <td className="bk-pt-fix bk-pt-zeit bk-num">{z.zeit}</td>
                  <th scope="row" className="bk-pt-fix bk-pt-phase">
                    <strong data-katalogtext>{z.methode}</strong>
                    <span className="muted bk-klein">
                      {z.nr} · <span data-katalogtext>{z.phaseLabel}</span>
                    </span>
                  </th>
                  {mitAblauf && <td className="bk-pt-ablauf">{z.ablauf || <span className="muted">–</span>}</td>}
                  <td data-katalogtext>{z.lehrkraft}</td>
                  <td data-katalogtext>{z.lernende}</td>
                  {modell.gruppen.map((g) => (
                    <td key={g.id} className="bk-pt-gruppenzelle">
                      {zellen(z, g)}
                    </td>
                  ))}
                  <td>
                    <Womit z={z} anlagen={modell.anlagen} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function AnlagenListe({ anlagen, onMaterial }: { anlagen: Anlage[]; onMaterial: () => void }) {
  return (
    <section className="bk-anlagen" aria-labelledby="bk-anlagen-titel">
      <h3 id="bk-anlagen-titel">Anlagen</h3>
      {anlagen.length === 0 ? (
        <p className="muted bk-klein">
          Noch kein Material zugeordnet.{' '}
          <button type="button" className="bk-link bk-klein" onClick={onMaterial}>
            Material ordnest du im Schritt Material zu
          </button>
        </p>
      ) : (
        <ol className="bk-anlagen-liste" aria-label="Anlagen">
          {anlagen.map((a) => (
            <li key={a.nr} id={`bk-anlage-${a.nr}`}>
              <span className="bk-anlage-nr bk-num">Anlage {a.nr}</span>
              <div>
                <strong>{a.titel}</strong>
                <p className="bk-klein muted">
                  {a.art} · {a.quelle}
                  {a.lizenz && a.lizenz !== a.quelle ? ` · ${a.lizenz}` : ''} · {a.phase}
                  {a.gruppe ? ` · für ${a.gruppe}` : ''}
                </p>
                {a.url ? (
                  <a className="bk-klein bk-anlage-link" href={a.url} target="_blank" rel="noopener noreferrer">
                    {a.url}
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
