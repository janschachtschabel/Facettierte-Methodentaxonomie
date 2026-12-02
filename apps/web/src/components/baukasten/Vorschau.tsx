/**
 * Vorschau des Szenarios (Paket 7): ruhiger Verlaufsplan mit Zeit, Phase und Methode, Tätigkeit der Lehrenden und der
 * Lernenden; was Teilgruppen anders tun, steht als Randzeile in der Phase. Darüber die beiden Druckfassungen.
 */
import type { ReactNode } from 'react';
import type { ScenarioPhaseRow } from '../../planner/scenarioModel.js';
import { linealMarken, zeitleistenModell } from '../../planner/zeitleiste.js';

export interface VorschauGruppenZeile {
  gruppe: string;
  text: string;
}

export function Vorschau({
  titel,
  kernzeile,
  rows,
  spalten,
  gruppenZeilen,
  onKurz,
  onVoll,
  material
}: {
  titel: string;
  kernzeile?: ReactNode;
  rows: ScenarioPhaseRow[];
  spalten: { lehrende: string; lernende: string };
  gruppenZeilen: (stepKey: string) => VorschauGruppenZeile[];
  onKurz: () => void;
  onVoll: () => void;
  material: ReactNode;
}) {
  const modell = zeitleistenModell(rows);
  const { starts } = linealMarken(modell.haupt.map((p) => p.minuten));
  const rowVon = new Map(rows.map((r) => [r.key, r]));
  return (
    <section aria-labelledby="bk-vorschau-titel">
      <div className="bk-vorschau-kopf">
        <div>
          <h2 id="bk-vorschau-titel">{titel}</h2>
          {kernzeile ? <div className="bk-kernzeile">{kernzeile}</div> : null}
        </div>
      </div>
      <div className="bk-druck">
        <button type="button" className="bk-btn bk-btn--haupt" onClick={onKurz}>
          Kurzfassung drucken
        </button>
        <button type="button" className="bk-btn" onClick={onVoll}>
          Vollständige Fassung drucken
        </button>
        <span className="muted bk-klein">Kurzfassung: eine Seite fürs Pult. Vollständig: mit Ablauf nach Rollen, Teilgruppen und Material.</span>
      </div>
      <table className="bk-plan">
        <caption className="sr-only">Verlaufsplan</caption>
        <thead>
          <tr>
            <th scope="col">Zeit</th>
            <th scope="col">Phase und Methode</th>
            <th scope="col">{spalten.lehrende}</th>
            <th scope="col">{spalten.lernende}</th>
          </tr>
        </thead>
        <tbody>
          {modell.haupt.map((p, i) => {
            const r = rowVon.get(p.key);
            const grp = gruppenZeilen(p.key);
            return (
              <tr key={p.key}>
                <td data-titel="Zeit" className="bk-num">
                  {starts[i]}–{starts[i] + p.minuten} min
                </td>
                <td data-titel="Phase">
                  <strong data-katalogtext>{p.name}</strong>
                  <div className="muted bk-klein" data-katalogtext>
                    {p.nr} · {p.phaseLabel}
                  </div>
                  {grp.map((g, j) => (
                    <span key={`${g.gruppe}-${j}`} className="bk-grp bk-klein">
                      {g.gruppe}: {g.text}
                    </span>
                  ))}
                </td>
                <td data-titel={spalten.lehrende} data-katalogtext>
                  {r?.teacherRole}
                </td>
                <td data-titel={spalten.lernende} data-katalogtext>
                  {r?.learnerRole}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {modell.neben.length > 0 && (
        <p className="muted bk-klein" style={{ marginTop: 'var(--s3)' }}>
          Außerhalb des Hauptablaufs: {modell.neben.map((n) => `${n.name} (${n.art === 'wiederkehr' ? n.beschreibung : 'Begleitstrang'})`).join(' · ')}
        </p>
      )}
      <div style={{ marginTop: 'var(--s6)' }}>{material}</div>
    </section>
  );
}
