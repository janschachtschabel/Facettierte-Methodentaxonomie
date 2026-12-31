/**
 * Vorschau des Szenarios (Paket 7): ruhiger Verlaufsplan mit Zeit, Phase und Methode, Tätigkeit der Lehrenden und der
 * Lernenden; was Teilgruppen anders tun, steht als Randzeile in der Phase. Die beiden
 * Druckfassungen stehen in der festen Fußleiste und sind so immer erreichbar.
 */
import type { ReactNode } from 'react';
import type { ScenarioPhaseRow } from '../../planner/scenarioModel.js';
import { linealMarken, zeitleistenModell } from '../../planner/zeitleiste.js';

export interface VorschauGruppenZeile {
  gruppe: string;
  text: string;
}

/**
 * Druckknöpfe für die Fußleiste des Schritts; die Kurzfassung ist sein Hauptknopf. `haupt={false}`, solange der Schritt
 * zuerst die Texte zum Thema anbietet (Jan, 31.12.: erst die Texte, dann der Druck).
 */
export function DruckKnoepfe({ onKurz, onVoll, haupt = true }: { onKurz: () => void; onVoll: () => void; haupt?: boolean }) {
  return (
    <div className="bk-druck">
      <button type="button" className="bk-btn" aria-label="Vollständige Fassung drucken" title="Wer was in welcher Phase macht, Ablauf nach Rollen und die Anlagen" onClick={onVoll}>
        <span className="bk-druck-lang">Vollständige Fassung drucken</span>
        <span className="bk-druck-kurz">Vollständig</span>
      </button>
      <button type="button" className={`bk-btn${haupt ? ' bk-btn--haupt' : ''}`} aria-label="Kurzfassung drucken" title="Eine Seite fürs Pult" onClick={onKurz}>
        <span className="bk-druck-lang">Kurzfassung drucken</span>
        <span className="bk-druck-kurz">Kurz drucken</span>
      </button>
    </div>
  );
}

export function Vorschau({
  titel,
  kernzeile,
  rows,
  spalten,
  gruppenZeilen,
  material,
  plan,
  oben
}: {
  titel: string;
  kernzeile?: ReactNode;
  rows: ScenarioPhaseRow[];
  spalten: { lehrende: string; lernende: string };
  gruppenZeilen: (stepKey: string) => VorschauGruppenZeile[];
  material: ReactNode;
  /** Der fertige Plan (Wer macht was, Anlagen); ohne ihn der schlichte Verlaufsplan mit Randzeilen. */
  plan?: ReactNode;
  /** Zwischen Kopf und Plan (Feinschliff mit KI). */
  oben?: ReactNode;
}) {
  const modell = zeitleistenModell(rows);
  const { starts } = linealMarken(modell.haupt.map((p) => p.minuten));
  const rowVon = new Map(rows.map((r) => [r.key, r]));
  return (
    <section aria-labelledby="bk-vorschau-titel">
      <div className="bk-vorschau-kopf">
        <div>
          <h2 id="bk-vorschau-titel" tabIndex={-1}>{titel}</h2>
          {kernzeile ? <div className="bk-kernzeile">{kernzeile}</div> : null}
        </div>
      </div>
      {oben}
      {plan ?? (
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
      )}
      {!plan && modell.neben.length > 0 && (
        <p className="muted bk-klein" style={{ marginTop: 'var(--s3)' }}>
          Außerhalb des Hauptablaufs: {modell.neben.map((n) => `${n.name} (${n.art === 'wiederkehr' ? n.beschreibung : 'Begleitstrang'})`).join(' · ')}
        </p>
      )}
      <div style={{ marginTop: 'var(--s6)' }}>{material}</div>
    </section>
  );
}
