import { fmt3 } from '@fmt/core';
import type { Fmt3ContextValue } from '../../data/Fmt3Context.js';
import { EvidenceBadge } from '../EvidenceBadge.js';
import { lernhandlungText, richtungKlartext, vorschlagZeilen } from './fmt3Ansicht.js';
import '../../styles/fmt3-anzeige.css';

type Bundle = fmt3.Fmt3Bundle;
type Methode = fmt3.Methode3Anzeige;


/** Hinweis, solange das 3.0-Bündel lädt, fehlt oder die Methode dort nicht steht. */
export function Fmt3Zustand({ state, methode }: { state: Pick<Fmt3ContextValue, 'loading' | 'error' | 'fmt3'>; methode?: Methode }) {
  if (state.loading) return <p className="muted fmt3-hinweis">Die Angaben zur Methode werden geladen …</p>;
  if (state.error) return <p className="msg msg-err fmt3-hinweis">{state.error}</p>;
  if (!state.fmt3) return <p className="muted fmt3-hinweis">Die Angaben zur Methode liegen in dieser Ansicht nicht vor.</p>;
  if (!methode) return <p className="muted fmt3-hinweis">Zu diesem Eintrag gibt es keine Angaben.</p>;
  return null;
}

/** Kopfkasten „Stand der Angaben“. */
export function Fmt3Stand({ methode, data }: { methode: Methode; data: Bundle }) {
  const lh = lernhandlungText(methode, data);
  return (
    <div className="card fmt3-stand" role="region" aria-label="Stand der Angaben" data-fmt3-bereich>
      <h3>Stand der Angaben</h3>
      <p className="fmt3-ungeprueft">
        <strong>{data.uiTexte.datengrundlage['ungeprüft']}</strong> · Alle Angaben ungeprüft
      </p>
      <ul className="fmt3-stand-liste">
        <li>
          <span className="muted">Lernhandlung:</span> {fmt3.suchstandKlartext(fmt3.suchstand(methode))}
        </li>
        <li>
          <span className="muted">Umfang:</span> {methode.merkmale.length} Aussagen
        </li>
        <li>
          <span className="muted">Lernhandlung:</span> {lh ?? 'keine angegeben'}
        </li>
        <li>
          <span className="muted">Kuration:</span> {methode.kuration_offen.length} offene Kurationspunkte
        </li>
      </ul>
    </div>
  );
}

/** Herkunft jeder Aussage für die Kuration: Status, Prüfstand, Quelle und Hinweis. */
export function HerkunftDerAussagen({ methode, data }: { methode: Methode; data: Bundle }) {
  const label = (id: string) => data.merkmale.find((m) => m.id === id)?.label_de ?? id;
  return (
    <div className="scroll">
      <table aria-label="Herkunft der Aussagen" className="fmt3-tabelle">
        <thead>
          <tr>
            <th>Angabe</th>
            <th>Wert</th>
            <th>Status und Prüfstand</th>
            <th>Quelle und Hinweis</th>
          </tr>
        </thead>
        <tbody>
          {methode.merkmale.map((a, i) => (
            <tr key={i} data-herkunft={a.merkmal}>
              <td className="fmt3-feld">
                {label(a.merkmal)}
              </td>
              <td>{fmt3.wertKlartext(a, data)}</td>
              <td>
                {fmt3.statusKlartext(a.status)}, {fmt3.reviewKlartext(a.review)}
              </td>
              <td>
                <code data-katalogtext>{a.quelle}</code>
                {a.hinweis && (
                  <div className="fmt3-klein" data-katalogtext>
                    {a.hinweis}
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type Bestand = { raumbedarf?: string[]; schriftbedarf?: string[]; termineMin?: number | null };

/** Vorschläge der Prüfliste FMT 2.2: lesbar, mit Abweichung zum Bestand; sie filtern nie. */
export function Vorschlaege22({ methode, bestand, labelOf }: { methode: Methode; bestand: Bestand; labelOf: (s: string, c: string) => string }) {
  const v = methode.vorschlaege_2_2;
  if (!v) return <p>Für diesen Eintrag liegen keine Feldvorschläge vor.</p>;
  const zeilen = vorschlagZeilen(v, bestand, labelOf);
  return (
    <>
      {zeilen.length === 0 ? (
        <p>Die Prüfliste schlägt für diesen Eintrag keine Werte vor.</p>
      ) : (
        <div className="scroll">
          <table aria-label="Feldvorschläge" className="fmt3-tabelle">
            <thead>
              <tr>
                <th>Feld</th>
                <th>Vorschlag</th>
                <th>Prüfstatus</th>
                <th>Bestand</th>
              </tr>
            </thead>
            <tbody>
              {zeilen.map((z) => (
                <tr key={z.feld}>
                  <td className="fmt3-feld">{z.label}</td>
                  <td>
                    {z.wert} <span className="fmt3-tag fmt3-tag-vorschlag">Vorschlag, ungeprüft</span>
                  </td>
                  <td>{z.pruefstatus}</td>
                  <td>{z.abweichung ? <span className="fmt3-abweichung">{z.abweichung}</span> : <span className="muted">keine Abweichung benannt</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {v.pruefgruende && (
        <details className="fmt3-herkunft">
          <summary>Prüfgründe der Liste</summary>
          <ul>
            {v.pruefgruende.split(' | ').map((g) => (
              <li key={g} data-katalogtext>
                {g}
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="muted fmt3-klein">
        Quelle: <span data-katalogtext>{v.quelle}</span> · Als harte Filter freigegeben: {v.harte_filter_freigegeben ? 'ja' : 'nein'}
      </p>
    </>
  );
}

export interface EvidenzEintrag {
  grad: string;
  befund: string;
  geltung: string;
  quelle: string;
  /** Nur in 3.0: vorgeschlagene Richtung (ungeprüft). */
  richtung_vorschlag?: string;
  /** Nur in 2.1: Bezug als Satzteil („gilt der Methode“). */
  bezug?: string;
  /** Nur in 2.1: Gegenposition oder Einordnung. */
  umstritten?: string;
}

/** Evidenzeinträge als ungeprüfte Angaben aus dem Katalog; die Befundtexte bleiben wörtlich. */
export function EvidenzListe({ eintraege }: { eintraege: EvidenzEintrag[] }) {
  if (!eintraege.length) return <p>Für diesen Eintrag ist keine Evidenz erfasst.</p>;
  return (
    <div className="fmt3-evidenz">
      {eintraege.map((e, i) => (
        <div key={i} className="card fmt3-evidenz-eintrag">
          <EvidenceBadge grade={(['A', 'B', 'C'].includes(e.grad) ? e.grad : null) as 'A' | 'B' | 'C' | null} />
          <div>
            <div className="fmt3-klein muted">Grad {e.grad}</div>
            <div>
              <strong data-katalogtext>{e.befund}</strong>
            </div>
            <div className="muted fmt3-klein">
              <strong>Quelle:</strong> <span data-katalogtext>{e.quelle}</span>
            </div>
            <div className="muted fmt3-klein">
              <strong>Geltung:</strong> <span data-katalogtext>{e.geltung}</span>
            </div>
            {e.richtung_vorschlag && (
              <div className="fmt3-klein">
                <strong>Vorgeschlagene Richtung:</strong> {richtungKlartext(e.richtung_vorschlag)}{' '}
                <span className="fmt3-tag fmt3-tag-vorschlag">Vorschlag, ungeprüft</span>
              </div>
            )}
            {e.bezug && (
              <div className="muted fmt3-klein">
                <strong>Bezug:</strong> Der Befund {e.bezug}.
              </div>
            )}
            {e.umstritten && (
              <div className="fmt3-klein" style={{ color: 'var(--dB)' }}>
                <strong>Gegenposition / Einordnung:</strong> <span data-katalogtext>{e.umstritten}</span>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Arbeitsliste der Kuration für die Methode. */
export function KurationOffen({ methode }: { methode: Methode }) {
  if (!methode.kuration_offen.length) return <p>Für diesen Eintrag sind keine offenen Kurationspunkte benannt.</p>;
  return (
    <ul className="fmt3-kuration">
      {methode.kuration_offen.map((k) => (
        <li key={k} data-katalogtext>
          {k}
        </li>
      ))}
    </ul>
  );
}
