import { suchkern } from '@fmt/core';

/** Vokabulare, die beim Laden aufgeklappt sind (die beiden, die Suche und Eingabe am meisten tragen). */
const OFFEN = new Set(['actions', 'capabilities']);

const ABSCHLUSS: Record<string, string> = {
  extensible: 'erweiterbar',
  closed: 'geschlossen'
};

/**
 * Liste der Vokabulare mit Zahl der Begriffe; je Vokabular aufklappbar die Begriffe mit Definition und Gegenbeispiel.
 * Wofür ein Vokabular genutzt wird, folgt aus value_type.vocabulary_id; genannt wird die Bezeichnung, nie ein Code.
 */
export function Vokabulare({ suchkern: b }: { suchkern: suchkern.SuchkernBundle }) {
  const nutzer = new Map<string, string[]>();
  for (const m of b.merkmale) {
    const v = m.value_type.vocabulary_id;
    if (v) nutzer.set(v, [...(nutzer.get(v) ?? []), m.label_de]);
  }
  const vok = [...b.vokabulare].sort((x, y) => (OFFEN.has(y.id) ? 1 : 0) - (OFFEN.has(x.id) ? 1 : 0) || x.label_de.localeCompare(y.label_de, 'de'));
  return (
    <div aria-label="Vokabulare" role="list" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {vok.map((v) => (
        <details key={v.id} role="listitem" open={OFFEN.has(v.id)} className="card" style={{ padding: '10px 14px' }}>
          <summary style={{ cursor: 'pointer', fontFamily: 'var(--display)', fontSize: 16 }}>
            <strong data-daten>{v.label_de}</strong> <code style={{ fontSize: 12.5 }}>{v.id}</code>{' '}
            <span className="muted">
              · {v.terms.length} {v.terms.length === 1 ? 'Begriff' : 'Begriffe'}
              {v.closure ? ` · ${ABSCHLUSS[v.closure] ?? v.closure}` : ''}
              {nutzer.get(v.id) ? ` · genutzt für ${nutzer.get(v.id)!.join(', ')}` : ''}
            </span>
          </summary>
          {v.notes_de ? (
            <p data-daten className="muted" style={{ fontSize: 14, margin: '8px 0' }}>
              {v.notes_de}
            </p>
          ) : null}
          <div className="scroll">
            <table aria-label={`Begriffe: ${v.label_de}`} style={{ fontSize: 14 }}>
              <thead>
                <tr>
                  <th>Begriff</th>
                  <th>Definition</th>
                  <th>Gegenbeispiel</th>
                </tr>
              </thead>
              <tbody>
                {v.terms.map((t) => (
                  <tr key={t.id}>
                    <th scope="row" style={{ fontWeight: 600 }}>
                      <span data-daten>{t.pref_label_de}</span>
                      <div>
                        <code style={{ fontSize: 12 }}>{t.id}</code>
                      </div>
                    </th>
                    <td data-daten>{t.definition_de}</td>
                    <td data-daten className="muted">
                      {t.counterexample_de ?? '–'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ))}
    </div>
  );
}
