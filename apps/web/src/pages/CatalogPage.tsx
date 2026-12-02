import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { fmt3, gruppenspanne, istHilfe, type EvidenceGrade, type SearchCriteria } from '@fmt/core';
import { useCatalog } from '../data/CatalogContext.js';
import { MethodPictogram } from '../components/MethodPictogram.js';
import { MethodCardDiagram } from '../components/MethodCardDiagram.js';
import { ProfileRadarSvg } from '../components/ProfileRadarSvg.js';
import { EvidenceBadge } from '../components/EvidenceBadge.js';
import { FMT3_FILTER_SCHLUESSEL, filterAusUrl, filterInUrl } from '../data/katalogFilter.js';
import { useFmt3 } from '../data/Fmt3Context.js';
import { Fmt3Bestand } from '../components/fmt3/Fmt3Bestand.js';
import { STAND3_LABEL, lernhandlungText, passtZuFmt3Filter } from '../components/fmt3/fmt3Ansicht.js';

/** Labels and W-questions of the six views, until the 3.0 data are loaded (sichten_3.0.json). */
const SICHT_ERSATZ: Record<string, { label: string; w: string[] }> = {
  goals_contents: { label: 'Ziele und Inhalte', w: ['Wozu', 'Was'] },
  participants: { label: 'Lernende und Teilhabe', w: ['Wer'] },
  activities: { label: 'Aufgaben, Zusammenarbeit und Begleitung', w: ['Wie', 'Mit wem'] },
  resources: { label: 'Material, Raum und Ressourcen', w: ['Womit', 'Wo'] },
  time: { label: 'Ablauf und Zeit', w: ['Wann'] }
};

/** Small mark next to a filter that reads a value of FMT 2.1. */
function Alt({ text = 'Altwert 2.1' }: { text?: string }) {
  return <span className="filter-alt"> · {text}</span>;
}

const GRANULARITY_READABLE: Record<string, string> = {
  r1: 'Interaktion (R1)',
  r2: 'Szenario (R2)',
  r3: 'Reihe / Ensemble (R3)',
  r4: 'Modul / Kurs (R4)',
  r5: 'Curriculum (R5)'
};

export function CatalogPage() {
  const {
    bundle,
    search,
    loading,
    error,
    labelOf,
    valuesOf,
    comparePair,
    setComparePair,
    queueBlockForPlanner
  } = useCatalog();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [showExpert, setShowExpert] = useState(false);
  // Every filter lives in the URL, so a shared link shows the same hits (criteria of the core search).
  const filters = useMemo(() => filterAusUrl(searchParams), [searchParams]);

  const setFilter = (key: string, val: unknown) => {
    const next: Record<string, unknown> = { ...filters };
    if (val === '' || val === false || val == null || (Array.isArray(val) && !val.length)) delete next[key];
    else next[key] = val;
    setSearchParams(filterInUrl(next as SearchCriteria), { replace: true });
  };

  // Learners who cannot read or cannot write yet: the core leaves out methods that ask for it (ohneSchrift).
  const ohneSchrift = Array.isArray(filters.ohneSchrift) ? (filters.ohneSchrift as string[]) : [];
  const toggleSchrift = (was: 'lesen' | 'schreiben', an: boolean) =>
    setFilter('ohneSchrift', (['lesen', 'schreiben'] as const).filter((x) => (x === was ? an : ohneSchrift.includes(x))));

  // FMT 3.0 filters read the 3.0 statements (F03, Suchfähigkeit); the rest goes to the core search.
  const f3 = useFmt3();
  const f3Filter = { lernhandlung: typeof filters.lernhandlung === 'string' ? filters.lernhandlung : undefined, stand3: typeof filters.stand3 === 'string' ? filters.stand3 : undefined };
  const hits = useMemo(() => {
    if (!search) return [];
    const kern: Record<string, unknown> = { ...filters };
    for (const k of FMT3_FILTER_SCHLUESSEL) delete kern[k];
    const treffer = search.suche(kern as SearchCriteria);
    if (!f3.fmt3) return treffer;
    return treffer.filter((b) => passtZuFmt3Filter(f3.methode(b.kennung), f3Filter));
  }, [search, filters, f3]);
  const actions = f3.fmt3?.vokabulare.find((v) => v.id === 'actions')?.terms ?? [];
  const handlungZahl = useMemo(() => {
    const z = new Map<string, number>();
    for (const m of f3.fmt3?.methoden ?? []) for (const a of new Set(m.merkmale.filter((x) => x.merkmal === 'F03').map((x) => String(x.wert)))) z.set(a, (z.get(a) ?? 0) + 1);
    return z;
  }, [f3.fmt3]);
  // Learning actions of a method (F03) for card and table: setting or proposal, both unreviewed.
  const lhText = (kennung: string) => {
    const m = f3.methode(kennung);
    return m && f3.fmt3 ? lernhandlungText(m, f3.fmt3) : null;
  };
  const lernhandlungZeile = (kennung: string) => {
    const m = f3.methode(kennung);
    const lh = m ? fmt3.lernhandlungen(m) : [];
    if (!m || !f3.fmt3 || !lh.length) return <div className="method-card-lh">{' '}</div>;
    const vorschlag = lh.every((l) => l.status === 'vorschlag');
    return (
      <div className="method-card-lh" title={`Lernhandlung: ${lhText(kennung)}`}>
        <strong>{vorschlag ? 'Lernhandlung (Vorschlag):' : 'Lernhandlung:'}</strong> {lh.map((l) => fmt3.begriffLabel(l.handlung, f3.fmt3!)).join(', ')}
      </div>
    );
  };
  const sicht = (id: string) => f3.fmt3?.sichten.views[id as keyof typeof f3.fmt3.sichten.views] ?? SICHT_ERSATZ[id];
  const Legende = ({ id }: { id: string }) => (
    <legend>
      {sicht(id).label} <span className="muted">{sicht(id).w.map((w) => `${w}?`).join(' ')}</span>
    </legend>
  );
  const resetFilters = () => setSearchParams(new URLSearchParams(), { replace: true });

  if (loading) return <div className="page-section">Lade FMT-Methodenkatalog…</div>;
  if (error || !bundle || !search) return <div className="page-section">Fehler: {error}</div>;

  const ansatzValues = valuesOf('ansatz');
  const activeAnsatz = typeof filters.ansatz === 'string' ? filters.ansatz : '';
  const activeArt = filters.eintragsart || '';
  const hilfenAnzahl = bundle.bausteine.filter(istHilfe).length;
  const HILFE_TITEL = 'Eine Hilfe stützt Lernende innerhalb einer Methode; du ordnest sie in Schritt 3 des Baukastens den Phasen zu.';

  const pickForCompare = (kennung: string) => {
    setComparePair([kennung, comparePair[0] === kennung ? comparePair[1] : comparePair[0]]);
    navigate('/vergleich');
  };

  const addToPlanner = (kennung: string) => {
    queueBlockForPlanner(kennung);
    navigate('/planer');
  };

  return (
    <div className="page-section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1>Methodenkatalog</h1>
          <p className="muted" style={{ maxWidth: '68ch', marginTop: 6 }}>
            {bundle.bausteine.length - hilfenAnzahl} Unterrichtsmethoden und {hilfenAnzahl} Hilfen für Bildung im deutschsprachigen Raum – beschrieben
            nach FMT 3.0 in Merkmalen aus sechs Sichten, verknüpfbar über Lernzustände und maschinenlesbar unter CC BY 4.0 (Jan Schachtschabel).
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/planer" className="btn btn-primary">
            ✦ Szenario im Baukasten planen
          </Link>
          <Link to="/systematik" className="btn">
            Systematik (FMT)
          </Link>
        </div>
      </div>

      {f3.fmt3 && <Fmt3Bestand data={f3.fmt3} />}

      {/* Methods carry a phase, helps support learners inside a method */}
      <div style={{ marginTop: 18 }}>
        <ul className="chips" role="group" aria-label="Methoden / Hilfen">
          <li>
            <button type="button" className="btn btn-sm" aria-pressed={!activeArt} onClick={() => setFilter('eintragsart', '')}>
              Methoden und Hilfen ({bundle.bausteine.length})
            </button>
          </li>
          <li>
            <button
              type="button"
              className="btn btn-sm"
              aria-pressed={activeArt === 'methode'}
              onClick={() => setFilter('eintragsart', activeArt === 'methode' ? '' : 'methode')}
            >
              Methoden ({bundle.bausteine.length - hilfenAnzahl})
            </button>
          </li>
          <li>
            <button
              type="button"
              className="btn btn-sm"
              aria-pressed={activeArt === 'hilfe'}
              title={HILFE_TITEL}
              onClick={() => setFilter('eintragsart', activeArt === 'hilfe' ? '' : 'hilfe')}
            >
              Hilfen ({hilfenAnzahl})
            </button>
          </li>
        </ul>
      </div>

      {/* Quick Ansatz Tabs */}
      <div style={{ marginTop: 10 }}>
        <ul className="chips" role="group" aria-label="Filter nach didaktischem Ansatz">
          <li>
            <button
              type="button"
              className="btn btn-sm"
              aria-pressed={!activeAnsatz}
              onClick={() => setFilter('ansatz', '')}
            >
              Alle Ansätze ({bundle.bausteine.length})
            </button>
          </li>
          {ansatzValues.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                className="btn btn-sm"
                aria-pressed={activeAnsatz === a.id}
                onClick={() => setFilter('ansatz', activeAnsatz === a.id ? '' : a.id)}
              >
                {a.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Filter panel, grouped by the six views of FMT 3.0 */}
      <section className="filter-panel" aria-label="Such- und Facettenfilter">
        <div className="filter-grid" style={{ marginBottom: 12 }}>
          <label style={{ gridColumn: 'span 2' }}>
            Suche (Name, Synonym, Phase wie „Einstieg“ / „Sicherung“)
            <input
              type="search"
              placeholder="z. B. Jigsaw, Sicherung, Debatte, Feedback…"
              value={String(filters.text || '')}
              onChange={(e) => setFilter('text', e.target.value)}
            />
          </label>
        </div>

        <div className="filter-gruppen">
          <fieldset className="filter-gruppe">
            <Legende id="goals_contents" />
            <div className="filter-grid">
              <label title="Lernhandlung (F03): Setzung im Pilot oder Vorschlag, beides ungeprüft">
                <span>
                  Lernhandlung<span className="filter-alt"> · FMT 3.0, ungeprüft</span>
                </span>
                <select
                  aria-label="Lernhandlung"
                  value={String(filters.lernhandlung || '')}
                  disabled={!f3.fmt3}
                  onChange={(e) => setFilter('lernhandlung', e.target.value)}
                >
                  <option value="">beliebig</option>
                  {actions.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.pref_label_de} ({handlungZahl.get(t.id) ?? 0})
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>
                  A1 Lernfunktion
                  <Alt />
                </span>
                <select value={String(filters.lernfunktion || '')} onChange={(e) => setFilter('lernfunktion', e.target.value)}>
                  <option value="">beliebig</option>
                  {valuesOf('lernfunktion').map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.label}
                    </option>
                  ))}
                </select>
              </label>

              <label title="Zeigt Methoden dieses Fachbereichs und fachübergreifende Methoden, ohne die dafür ungeeigneten">
                <span>
                  Fachbereich
                  <Alt text="FMT 2.1" />
                </span>
                <select value={String(filters.fuerFachbereich || '')} onChange={(e) => setFilter('fuerFachbereich', e.target.value)}>
                  <option value="">alle</option>
                  {valuesOf('fachbereich')
                    .filter((w) => w.id !== 'uebergreifend')
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.label}
                      </option>
                    ))}
                </select>
              </label>

              {showExpert && (
                <label>
                  Liefert Lernzustand
                  <select value={String(filters.liefert || '')} onChange={(e) => setFilter('liefert', e.target.value)}>
                    <option value="">beliebig</option>
                    {valuesOf('lernzustand').map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            {f3Filter.lernhandlung && (
              <p className="muted filter-hinweis" data-testid="lernhandlung-hinweis">
                Lernhandlungen stehen an der Methode als Setzung (Pilot) oder als Vorschlag; beides ist ungeprüft. Der Filter
                grenzt hier nur die Liste ein. In der Methodensuche wirken Vorschläge nie als Filter.
              </p>
            )}
          </fieldset>

          <fieldset className="filter-gruppe">
            <Legende id="participants" />
            <div className="filter-grid">
              <fieldset style={{ border: 0, margin: 0, padding: 0 }} title="Zeigt nur Methoden, bei denen die Lernenden das nicht brauchen (Schriftbedarf)">
                <legend style={{ fontFamily: 'var(--display)', fontWeight: 600, fontSize: 14, color: 'var(--ink-2)' }}>Lesen und Schreiben</legend>
                <span style={{ display: 'flex', alignItems: 'center', gap: 14, paddingTop: 8 }}>
                  <label style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <input type="checkbox" checked={ohneSchrift.includes('lesen')} onChange={(e) => toggleSchrift('lesen', e.target.checked)} />
                    ohne Lesen
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <input type="checkbox" checked={ohneSchrift.includes('schreiben')} onChange={(e) => toggleSchrift('schreiben', e.target.checked)} />
                    ohne Schreiben
                  </label>
                </span>
              </fieldset>

              {showExpert && (
                <>
                  <label>
                    Lerngruppe (Personen)
                    <input
                      type="number"
                      min={1}
                      placeholder="z. B. 28"
                      value={filters.gruppe ?? ''}
                      onChange={(e) => setFilter('gruppe', e.target.value === '' ? '' : Number(e.target.value))}
                    />
                  </label>
                  <label>
                    Bildungsstufe
                    <select value={String(filters.bildungsstufe || '')} onChange={(e) => setFilter('bildungsstufe', e.target.value)}>
                      <option value="">beliebig</option>
                      {valuesOf('bildungsstufe').map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
            </div>
          </fieldset>

          <fieldset className="filter-gruppe">
            <Legende id="activities" />
            <div className="filter-grid">
              <label>
                <span>
                  B1 Anleitungsgrad
                  <Alt />
                </span>
                <select value={String(filters.anleitung || '')} onChange={(e) => setFilter('anleitung', e.target.value)}>
                  <option value="">beliebig</option>
                  {valuesOf('anleitung').map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>
                  A2 Engagement
                  <Alt />
                </span>
                <select value={String(filters.engagement || '')} onChange={(e) => setFilter('engagement', e.target.value)}>
                  <option value="">beliebig</option>
                  {valuesOf('engagement').map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>
                  Granularität / Reichweite
                  <Alt text="in 3.0: F46" />
                </span>
                <select value={String(filters.reichweite || '')} onChange={(e) => setFilter('reichweite', e.target.value)}>
                  <option value="">beliebig</option>
                  {valuesOf('reichweite').map((w) => (
                    <option key={w.id} value={w.id}>
                      {GRANULARITY_READABLE[w.id] || `${w.label} (${w.id.toUpperCase()})`}
                    </option>
                  ))}
                </select>
              </label>

              {showExpert && (
                <>
                  <label>
                    <span>
                      C1 Interaktionsstruktur
                      <Alt text="in 3.0: F18" />
                    </span>
                    <select value={String(filters.interaktion || '')} onChange={(e) => setFilter('interaktion', e.target.value)}>
                      <option value="">beliebig</option>
                      {valuesOf('interaktion').map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label style={{ justifyContent: 'flex-end' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, paddingBottom: 8 }}>
                      <input type="checkbox" checked={Boolean(filters.ohneKI)} onChange={(e) => setFilter('ohneKI', e.target.checked)} />
                      Ohne KI-Bausteine
                    </span>
                  </label>
                </>
              )}
            </div>
          </fieldset>

          <fieldset className="filter-gruppe">
            <Legende id="resources" />
            <div className="filter-grid">
              <label title="Zeigt Methoden, deren Raumbedarf dieser Raum deckt">
                Raum
                <select aria-label="Raum" value={String(filters.raum || '')} onChange={(e) => setFilter('raum', e.target.value)}>
                  <option value="">beliebig</option>
                  {valuesOf('raumtyp').map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.label}
                    </option>
                  ))}
                </select>
              </label>

              {showExpert && (
                <>
                  <label title="Zeigt Methoden, die diese Raumeigenschaft brauchen">
                    Braucht im Raum
                    <select aria-label="Braucht im Raum" value={String(filters.raumbedarf || '')} onChange={(e) => setFilter('raumbedarf', e.target.value)}>
                      <option value="">beliebig</option>
                      {valuesOf('raumbedarf').map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label title="Lässt Methoden weg, die diese Raumeigenschaft brauchen">
                    Ohne Bedarf an
                    <select aria-label="Ohne Bedarf an" value={String(filters.ohneRaumbedarf || '')} onChange={(e) => setFilter('ohneRaumbedarf', e.target.value)}>
                      <option value="">beliebig</option>
                      {valuesOf('raumbedarf').map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Technik höchstens
                    <select value={String(filters.maxTechnik || '')} onChange={(e) => setFilter('maxTechnik', e.target.value)}>
                      <option value="">beliebig</option>
                      {valuesOf('technikbedarf').map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
            </div>
          </fieldset>

          <fieldset className="filter-gruppe">
            <Legende id="time" />
            <div className="filter-grid">
              <label>
                Zeitbudget (min)
                <input
                  type="number"
                  min={0}
                  placeholder="verfügbar"
                  value={filters.maxDauer ?? ''}
                  onChange={(e) => setFilter('maxDauer', e.target.value === '' ? '' : Number(e.target.value))}
                />
              </label>

              {showExpert && (
                <>
                  <label title="Lässt Methoden weg, die mehr Termine brauchen (termineMin)">
                    Termine verfügbar
                    <input
                      type="number"
                      min={1}
                      aria-label="Termine verfügbar"
                      placeholder="z. B. 1"
                      value={filters.termine ?? ''}
                      onChange={(e) => setFilter('termine', e.target.value === '' ? '' : Number(e.target.value))}
                    />
                  </label>
                  <label>
                    <span>
                      C3 Raum-Zeit-Modus
                      <Alt text="in 3.0: F26, F27" />
                    </span>
                    <select value={String(filters.raumzeit || '')} onChange={(e) => setFilter('raumzeit', e.target.value)}>
                      <option value="">beliebig</option>
                      {valuesOf('raumzeit').map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
            </div>
          </fieldset>

          <fieldset className="filter-gruppe">
            <legend>
              Stand und Belege <span className="muted">Kuration, Evidenz</span>
            </legend>
            <div className="filter-grid">
              <label title="Suchfähigkeit in der Methodendatenbank 3.0">
                Stand in FMT 3.0
                <select aria-label="Stand in FMT 3.0" value={String(filters.stand3 || '')} disabled={!f3.fmt3} onChange={(e) => setFilter('stand3', e.target.value)}>
                  <option value="">alle</option>
                  {(['pilot', 'vorschlag', 'nein'] as const).map((s) => (
                    <option key={s} value={s}>
                      {STAND3_LABEL[s]}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>
                  Evidenz mindestens
                  <Alt text="ungeprüft" />
                </span>
                <select value={String(filters.minEvidenz || '')} onChange={(e) => setFilter('minEvidenz', e.target.value as EvidenceGrade | '')}>
                  <option value="">beliebig</option>
                  <option value="A">Grad A (mehrere Synthesen)</option>
                  <option value="B">Grad B oder besser</option>
                  <option value="C">Grad C oder besser</option>
                </select>
              </label>

              {showExpert && (
                <label>
                  Redaktionsstatus
                  <select value={String(filters.status || '')} onChange={(e) => setFilter('status', e.target.value)}>
                    <option value="">alle</option>
                    <option value="kuratiert">Kuratiert ({bundle.bausteine.filter((b) => b.status === 'kuratiert').length} Kernmethoden)</option>
                    <option value="entwurf">Ersterfassung ({bundle.bausteine.filter((b) => b.status !== 'kuratiert').length} Einträge)</option>
                  </select>
                </label>
              )}
            </div>
          </fieldset>
        </div>
        <p className="muted filter-hinweis" style={{ marginTop: 10 }}>
          <strong>Altwert 2.1:</strong> Klassifikation (Altwerte FMT 2.1); FMT 3.0 führt sie als Interpretation (F47), nicht
          als Bedingung der Methodensuche. {f3.loading && 'Die Filter nach FMT 3.0 werden geladen …'}
          {f3.error && 'Die Filter nach FMT 3.0 sind gerade nicht verfügbar.'}
        </p>

        <div
          style={{
            marginTop: 12,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap'
          }}
        >
          <div data-testid="trefferzahl" style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 16 }}>
            {hits.length} von {bundle.bausteine.length} Einträgen ({bundle.bausteine.length - hilfenAnzahl} Methoden, {hilfenAnzahl} Hilfen)
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setShowExpert((s) => !s)}>
              {showExpert ? '▲ Expertenfilter ausblenden' : '▼ Alle Facetten & Rahmenbedingungen'}
            </button>
            {Object.keys(filters).length > 0 && (
              <button type="button" className="btn btn-sm" onClick={resetFilters}>
                Filter zurücksetzen
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm"
              aria-pressed={viewMode === 'cards'}
              onClick={() => setViewMode('cards')}
            >
              Karten
            </button>
            <button
              type="button"
              className="btn btn-sm"
              aria-pressed={viewMode === 'table'}
              onClick={() => setViewMode('table')}
            >
              Tabelle
            </button>
          </div>
        </div>
        <details style={{ marginTop: 10 }}>
          <summary style={{ fontFamily: 'var(--display)', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', color: 'var(--dA)' }}>
            🎨 Visuelle Kachel-Legende (Granularität, Lenkungsfarben &amp; Ablaufvorschau)
          </summary>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 8, fontSize: 13 }}>
            <span>
              <strong>Granularität:</strong> Interaktion (R1, 2–15 min) → Szenario (R2, 15–60 min) → Reihe / Ensemble (R3, Stunden–Wochen) → Modul / Kurs (R4)
            </span>
            <span>
              <strong>Lenkungsfarbe:</strong> <span style={{ color: 'var(--dA)', fontWeight: 700 }}>■ explizit</span> ·{' '}
              <span style={{ color: 'var(--dC)', fontWeight: 700 }}>■ geleitet</span> ·{' '}
              <span style={{ color: 'var(--dB)', fontWeight: 700 }}>■ offen</span> ·{' '}
              <span style={{ color: 'var(--dD)', fontWeight: 700 }}>■ offen → explizit</span>
            </span>
            <span>
              <strong>Balken rechts:</strong> Aktivitätsgrad (ICAP: passiv → aktiv → konstruktiv → interaktiv)
            </span>
          </div>
        </details>
      </section>

      {hits.length === 0 ? (
        <div className="card" style={{ padding: 24, textAlign: 'center' }}>
          <p>Keine Methode erfüllt alle gewählten Kriterien. Lockere einzelne Filter.</p>
          <button type="button" className="btn" onClick={resetFilters}>
            Alle Filter zurücksetzen
          </button>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="catalog-grid">
          {hits.map((b) => {
            const grade = search.bestGrade(b);
            return (
              <article key={b.kennung} className="card method-card">
                <div className="method-card-head">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <MethodPictogram type={b.piktogramm} />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className="range-badge" title={`FMT-Granularitätsebene ${b.reichweite.toUpperCase()}`}>
                          {GRANULARITY_READABLE[b.reichweite] || b.reichweite.toUpperCase()}
                        </span>
                        {istHilfe(b) && (
                          <span className="status-badge" title={HILFE_TITEL}>
                            Hilfe
                          </span>
                        )}
                        {b.komposit && <span className="status-badge">Container</span>}
                        {b.ki && <span className="status-badge">KI</span>}
                        <span className={`status-badge ${b.status === 'kuratiert' ? 'status-kuratiert' : ''}`}>
                          {b.status === 'kuratiert' ? 'Kuratiert' : 'Ersterfassung'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <ProfileRadarSvg baustein={b} facetten={bundle.facetten} mode="mini" />
                </div>

                {/* Fixed line counts keep diagram, text and tags at the same height in every card */}
                <div>
                  <Link to={`/methoden/${b.kennung}`} className="method-card-title" title={b.name} data-katalogtext>
                    {b.name}
                  </Link>
                  <div className="muted method-card-alt" data-katalogtext title={(b.alternativname || []).join(' · ') || undefined}>
                    {(b.alternativname || []).slice(0, 3).join(' · ') || '\u00a0'}
                  </div>
                </div>

                <MethodCardDiagram baustein={b} labelOf={labelOf} />

                <p className="method-card-desc" data-katalogtext>
                  {b.kurzbeschreibung}
                </p>

                {lernhandlungZeile(b.kennung)}

                <ul className="chips method-card-chips">
                  {/* Guidance first: with two fixed rows a third learning function may be cut, never the guidance */}
                  {b.anleitung.slice(0, 1).map((a) => (
                    <li key={a} className="chip chip-b">
                      {labelOf('anleitung', a)}
                    </li>
                  ))}
                  {b.lernfunktion.slice(0, 3).map((f) => (
                    <li key={f} className="chip chip-a">
                      {labelOf('lernfunktion', f)}
                    </li>
                  ))}
                </ul>

                <div className="method-card-foot">
                  <div className="meta-row">
                    <span>
                      ⏱ {b.dauerMin}–{b.dauerMax} min
                    </span>
                    <span>👥 {gruppenspanne(b)}</span>
                    <EvidenceBadge grade={grade} />
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-sm" onClick={() => pickForCompare(b.kennung)}>
                      Vergleich
                    </button>
                    {!istHilfe(b) && (
                      <button type="button" className="btn btn-sm" onClick={() => addToPlanner(b.kennung)}>
                        + Baukasten
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Methode</th>
                <th>Granularität</th>
                <th>min</th>
                <th>Lernfunktion</th>
                <th>Anleitung</th>
                <th>Liefert</th>
                <th>Lernhandlung (3.0, ungeprüft)</th>
                <th>Evidenz</th>
                <th>Aktion</th>
              </tr>
            </thead>
            <tbody>
              {hits.map((b) => (
                <tr key={b.kennung}>
                  <td>
                    <Link to={`/methoden/${b.kennung}`} style={{ fontWeight: 700 }} data-katalogtext>
                      {b.name}
                    </Link>
                    <div className="muted" style={{ fontSize: 13 }}>
                      {b.alternativname.slice(0, 3).join(', ')}
                    </div>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{GRANULARITY_READABLE[b.reichweite] || b.reichweite.toUpperCase()}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {b.dauerMin}–{b.dauerMax}
                  </td>
                  <td>{b.lernfunktion.map((f) => labelOf('lernfunktion', f)).join(', ')}</td>
                  <td>{b.anleitung.map((a) => labelOf('anleitung', a)).join(', ')}</td>
                  <td>{(b.nachbedingung || []).map((z) => labelOf('lernzustand', z)).join(', ') || '–'}</td>
                  <td>{lhText(b.kennung) ?? '–'}</td>
                  <td>
                    <EvidenceBadge grade={search.bestGrade(b)} />
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {istHilfe(b) ? (
                      <span className="muted" title={HILFE_TITEL}>
                        Hilfe
                      </span>
                    ) : (
                      <button type="button" className="btn btn-sm" onClick={() => addToPlanner(b.kennung)}>
                        + Baukasten
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
