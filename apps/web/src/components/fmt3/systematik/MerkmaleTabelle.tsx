import { Fragment, useMemo, useState } from 'react';
import { fmt3 } from '@fmt/core';
import { SichtMarke } from '../grafik/gemeinsam.js';
import { InfoKnopf } from '../../InfoKnopf.js';
import { TRAEGER_GRUPPEN, aussagenJeMerkmal, nummer, sichtVon, traegerKlartext, werttypKlartext } from './daten.js';

/** Was der Filter „Träger“ meint (Bedienhilfe, kein Text aus den Daten). */
export const TRAEGER_INFO =
  'Träger ist das, woran ein Merkmal hängt: zum Beispiel ein Ziel, eine Aufgabe, ein Material oder die beteiligten Personen.';

/**
 * Alle 55 Merkmale als durchsuchbare und filterbare Tabelle. Je Zeile aufklappbar: Beispiel, Gegenbeispiel,
 * Entscheidungswirkung, wann das Merkmal gebraucht wird, Eingabekategorien und wie viele Aussagen der
 * Methodendatenbank es tragen. Texte aus den Daten stehen wörtlich (data-daten).
 */
export function MerkmaleTabelle({ fmt3: b }: { fmt3: fmt3.Fmt3Bundle }) {
  const [suche, setSuche] = useState('');
  const [sicht, setSicht] = useState<string>('');
  const [traeger, setTraeger] = useState<string>('');
  const [nurMitAussagen, setNurMitAussagen] = useState(false);
  const [offen, setOffen] = useState<Set<string>>(new Set());

  const sichtJe = useMemo(() => sichtVon(b), [b]);
  const zusatz = useMemo(() => new Map(b.sichten.assignments.map((z) => [z.attribute_id, z.additional_views])), [b]);
  const aussagen = useMemo(() => aussagenJeMerkmal(b), [b]);
  const gruppeVon = useMemo(() => new Map(TRAEGER_GRUPPEN.flatMap((g) => g.typen.map((t) => [t, g.id] as const))), []);

  const zeilen = useMemo(() => {
    const q = suche.trim().toLowerCase();
    return [...b.merkmale]
      .sort((x, y) => nummer(x.id) - nummer(y.id))
      .filter((m) => !sicht || sichtJe.get(m.id) === sicht || (zusatz.get(m.id) ?? []).includes(sicht as fmt3.SichtId))
      .filter((m) => !traeger || m.subject_types.some((t) => gruppeVon.get(t) === traeger))
      .filter((m) => !nurMitAussagen || (aussagen.get(m.id) ?? 0) > 0)
      .filter(
        (m) =>
          !q ||
          [m.id, m.label_de, m.definition_de, m.coding_example_de, m.counterexample_de, m.subject_types.map(traegerKlartext).join(' ')]
            .join(' ')
            .toLowerCase()
            .includes(q)
      );
  }, [b, suche, sicht, traeger, nurMitAussagen, sichtJe, zusatz, aussagen, gruppeVon]);

  const umschalten = (id: string) =>
    setOffen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div>
      <div className="fmt3-filter" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'end', margin: '12px 0' }}>
        <label style={{ display: 'flex', flexDirection: 'column', fontSize: 14, gap: 4, flex: '1 1 220px' }}>
          Suchen
          <input type="search" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="Kennung, Bezeichnung, Definition …" />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', fontSize: 14, gap: 4 }}>
          Sicht
          <select value={sicht} onChange={(e) => setSicht(e.target.value)}>
            <option value="">alle Sichten</option>
            {fmt3.SICHT_REIHENFOLGE.map((s) => (
              <option key={s} value={s}>
                {b.sichten.views[s].label}
              </option>
            ))}
          </select>
        </label>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 14, gap: 4 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center' }}>
            <label htmlFor="fmt3-merkmale-traeger">Träger</label>
            <InfoKnopf thema="Träger">{TRAEGER_INFO}</InfoKnopf>
          </span>
          <select id="fmt3-merkmale-traeger" value={traeger} onChange={(e) => setTraeger(e.target.value)}>
            <option value="">alle Träger</option>
            {TRAEGER_GRUPPEN.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
          <input type="checkbox" checked={nurMitAussagen} onChange={(e) => setNurMitAussagen(e.target.checked)} />
          nur Merkmale mit Aussagen in der Methodendatenbank
        </label>
      </div>
      <p className="muted" style={{ fontSize: 14 }} aria-live="polite">
        {zeilen.length} von {b.merkmale.length} Merkmalen
      </p>
      <div className="scroll" style={{ position: 'relative' }}>
        <table aria-label="Alle Merkmale" style={{ fontSize: 14 }}>
          <thead>
            <tr>
              <th>Kennung</th>
              <th>Bezeichnung</th>
              <th>Sicht</th>
              <th>Träger</th>
              <th>Werttyp</th>
              <th>Definition</th>
              <th>
                <span className="sr-only">Mehr</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {zeilen.map((m) => {
              const s = sichtJe.get(m.id);
              const auf = offen.has(m.id);
              const n = aussagen.get(m.id) ?? 0;
              return (
                <Fragment key={m.id}>
                  <tr>
                    <th scope="row" style={{ fontFamily: 'var(--display)', whiteSpace: 'nowrap' }}>
                      {m.id}
                    </th>
                    <td data-daten style={{ fontWeight: 600 }}>
                      {m.label_de}
                    </td>
                    <td style={{ minWidth: 150 }}>
                      {s ? (
                        <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 2 }}>
                          <SichtMarke sicht={s} />
                          {b.sichten.views[s].label}
                        </span>
                      ) : (
                        '–'
                      )}
                      {(zusatz.get(m.id) ?? []).length > 0 && (
                        <div className="muted" style={{ fontSize: 12.5 }}>
                          auch: {(zusatz.get(m.id) ?? []).map((z) => b.sichten.views[z].label).join(', ')}
                        </div>
                      )}
                    </td>
                    <td>{m.subject_types.map(traegerKlartext).join(', ')}</td>
                    <td>{werttypKlartext(m, b)}</td>
                    <td data-daten style={{ minWidth: 260 }}>
                      {m.definition_de}
                    </td>
                    <td>
                      <button type="button" className="btn btn-sm btn-ghost" aria-expanded={auf} onClick={() => umschalten(m.id)} aria-label={`${m.id} ${auf ? 'zuklappen' : 'aufklappen'}`}>
                        {auf ? '−' : '+'}
                      </button>
                    </td>
                  </tr>
                  {auf && (
                    <tr>
                      <td colSpan={7} style={{ background: 'var(--surface)' }}>
                        <dl className="fmt3-merkmal-mehr" style={{ display: 'grid', gridTemplateColumns: 'minmax(140px, max-content) 1fr', gap: '4px 14px', margin: 0 }}>
                          <dt>Beispiel</dt>
                          <dd data-daten style={{ margin: 0 }}>
                            {m.coding_example_de}
                          </dd>
                          <dt>Gegenbeispiel</dt>
                          <dd data-daten style={{ margin: 0 }}>
                            {m.counterexample_de}
                          </dd>
                          {m.decision_effect_de && (
                            <>
                              <dt>Entscheidungswirkung</dt>
                              <dd data-daten style={{ margin: 0 }}>
                                {m.decision_effect_de}
                              </dd>
                            </>
                          )}
                          {m.required_when_de && (
                            <>
                              <dt>Gebraucht, wenn</dt>
                              <dd data-daten style={{ margin: 0 }}>
                                {m.required_when_de}
                              </dd>
                            </>
                          )}
                          <dt>Aussagen in der Methodendatenbank</dt>
                          <dd style={{ margin: 0 }}>{n === 0 ? 'keine (beschreibt Anfrage oder Plan)' : `${n.toLocaleString('de-DE')} (alle ungeprüft)`}</dd>
                          {(m.eingabekategorien_3_0 ?? []).length > 0 && (
                            <>
                              <dt>Eingabekategorien</dt>
                              <dd style={{ margin: 0 }}>
                                {(m.eingabekategorien_3_0 ?? []).map((k, i) => (
                                  <span key={k}>
                                    {i > 0 ? ', ' : ''}
                                    <code>{k}</code>
                                  </span>
                                ))}
                              </dd>
                            </>
                          )}
                          {m.legacy_facet_ids.length > 0 && (
                            <>
                              <dt>Frühere Facetten (FMT 2.0)</dt>
                              <dd style={{ margin: 0 }}>{m.legacy_facet_ids.join(', ')}</dd>
                            </>
                          )}
                          <dt>Prädikat</dt>
                          <dd style={{ margin: 0 }}>
                            <code>{m.canonical_predicate}</code>
                          </dd>
                        </dl>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
