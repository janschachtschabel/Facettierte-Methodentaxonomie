import { useEffect, useRef, useState } from 'react';
import { useCatalog } from '../data/CatalogContext.js';
import { getOerWwwUrl, type OerResource, type ScenarioPhaseRow } from '../planner/scenarioModel.js';
import { Search } from 'lucide-react';
import { Alternativen, holePhasenmaterial } from './baukasten/autoMaterial.js';

const WLO_ORIGIN = 'https://redaktion.openeduhub.net';
/** Preview images come through our own server, so the browser does not contact WLO (see the privacy page). */
export function wloPreviewPath(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.origin !== WLO_ORIGIN || !u.pathname.startsWith('/edu-sharing/')) return null;
  } catch {
    return null;
  }
  return `/api/oer/vorschau?u=${encodeURIComponent(url)}`;
}

interface Props {
  scenarioRows: ScenarioPhaseRow[];
  initialStepKey: string;
  onTargetStepChange?: (stepKey: string) => void;
  fach: string;
  /** FMT subject area of the plan; the search filters by its OEH subjects when no single subject is known. */
  fachbereich?: string;
  thema: string;
  bildungsstufe: string;
  oerByStep: Record<string, OerResource[]>;
  onOerByStepChange: (next: Record<string, OerResource[]>) => void;
}

/** Bis zu zehn Treffer: zwei breite Kacheln je Zeile, fünf Zeilen. */
const KACHELN = 10;

const WLO_CONTENT_TYPES = [
  { id: '', label: 'Alle (Materialart der Methode zuerst)' },
  { id: 'arbeitsblatt', label: 'Arbeitsblatt' },
  { id: 'uebung', label: 'Übungsmaterial' },
  { id: 'interaktiv', label: 'Interaktives Medium' },
  { id: 'video', label: 'Video / Erklärfilm' },
  { id: 'experiment', label: 'Experiment' },
  { id: 'quiz', label: 'Quiz / Test' },
  { id: 'rollenspiel', label: 'Rollenspiel' },
  { id: 'fallstudie', label: 'Fallstudie' }
];

export function WloOerCards({
  scenarioRows,
  initialStepKey,
  fach,
  fachbereich,
  thema,
  bildungsstufe,
  oerByStep,
  onOerByStepChange
}: Props) {
  const [targetStep, setTargetStep] = useState(initialStepKey || scenarioRows[0]?.key || 'step-0');
  const [query, setQuery] = useState(thema);
  const [inhaltstyp, setInhaltstyp] = useState('');
  const [nurOffeneLizenz, setNurOffeneLizenz] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [fachfilter, setFachfilter] = useState<{ art: string; fachbereich?: string; faecher: string[] } | null>(null);
  const { labelOf, bundle } = useCatalog();
  /** Alternativen je Phase; „laedt“ während der Nachfrage, ein Text, wenn es keine gibt. */
  const [alternativen, setAlternativen] = useState<Record<string, OerResource[] | string>>({});
  const oerRef = useRef(oerByStep);
  oerRef.current = oerByStep;
  const [results, setResults] = useState<OerResource[]>([]);

  // Custom OER link form (allows manual addition or adjustment!)
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customNote, setCustomNote] = useState('');

  const autoSearchedRef = useRef<string>('');
  const themaRef = useRef(thema);
  /** Nummer der jüngsten Suche: eine ältere, später eintreffende Antwort überschreibt die Treffer nicht. */
  const sucheNrRef = useRef(0);

  useEffect(() => {
    if (initialStepKey && scenarioRows.some((r) => r.key === initialStepKey)) {
      setTargetStep(initialStepKey);
    }
  }, [initialStepKey, scenarioRows]);

  useEffect(() => {
    if (!query && thema) setQuery(thema);
  }, [thema, query]);

  /** Methode der gewählten Phase: der Server stellt Treffer ihrer Materialart nach vorn (ohne gewählten Medientyp). */
  const methodeVon = (stepKey: string) => scenarioRows.find((r) => r.key === stepKey)?.methodId || undefined;
  const fetchWlo = async (q: string, lrt: string, maxItems = 6, methode?: string) => {
    const res = await fetch('/api/oer/wlo-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: q,
        fach,
        fachbereich: fachbereich || undefined,
        bildungsstufe,
        inhaltstyp: lrt || undefined,
        methode: lrt ? undefined : methode,
        nurOffeneLizenz,
        maxItems
      })
    });
    const json = await res.json();
    if (!res.ok) {
      setFachfilter(null);
      throw new Error(json.fehler || 'WLO-Suche fehlgeschlagen.');
    }
    setFachfilter(json.fachfilter && Array.isArray(json.fachfilter.faecher) ? json.fachfilter : null);
    return {
      items: ((json.ergebnisse || []) as OerResource[]).map((item) => ({
        ...item,
        wwwurl: item.wwwurl || item.url
      })),
      hinweis: json.hinweis ? String(json.hinweis) : null
    };
  };

  const runSearch = async (overrideQuery?: string, stepKey = targetStep) => {
    const q = (overrideQuery ?? query).trim() || thema.trim() || fach.trim();
    if (!q) return;
    const nr = ++sucheNrRef.current;
    setBusy(true);
    setError(null);
    setHint(null);
    try {
      const { items, hinweis } = await fetchWlo(q, inhaltstyp, KACHELN, methodeVon(stepKey));
      if (nr !== sucheNrRef.current) return;
      setResults(items);
      if (hinweis) setHint(hinweis);
      else if (items.length === 0) setHint('Keine Treffer – versuche einen kürzeren Fachbegriff oder „Alle Medientypen“.');
    } catch (e) {
      if (nr === sucheNrRef.current) setError(e instanceof Error ? e.message : 'Netzwerkfehler bei WLO-Suche');
    } finally {
      if (nr === sucheNrRef.current) setBusy(false);
    }
  };

  // Auto-run a WLO Prod search when entering the step with a topic, and again for another target phase: its method
  // decides which kinds of material come first.
  useEffect(() => {
    const seed = (thema || fach).trim();
    const methode = inhaltstyp ? '' : methodeVon(targetStep) || '';
    const key = `${seed}|${fach}|${fachbereich || ''}|${bildungsstufe}|${methode}`;
    if (!seed || autoSearchedRef.current === key) return;
    autoSearchedRef.current = key;
    // Neues Thema: mit dem Thema suchen und das Suchfeld nachziehen; sonst gilt der eingegebene Suchbegriff.
    const neuesThema = themaRef.current !== thema;
    themaRef.current = thema;
    if (neuesThema) setQuery(seed);
    void runSearch(neuesThema ? seed : query.trim() || seed, targetStep);
  }, [thema, fach, fachbereich, bildungsstufe, targetStep, methodeVon(targetStep)]);

  // Gemerkte Alternativen gelten nur für den Suchbegriff und den Lizenzfilter, mit denen sie gesucht wurden.
  useEffect(() => setAlternativen({}), [query, nurOffeneLizenz, thema]);

  /** Alternativen zu einem zugeordneten Material: aus dem letzten Vorschlag, sonst einmal beim Server nachgefragt. */
  const ladeAlternativen = async (row: ScenarioPhaseRow) => {
    if (Array.isArray(alternativen[row.key]) || alternativen[row.key] === 'laedt') return;
    const q = (query || thema).trim();
    const setze = (wert: OerResource[] | string) => setAlternativen((alt) => ({ ...alt, [row.key]: wert }));
    if (!q) return setze('Trage zuerst ein Thema ein.');
    setze('laedt');
    try {
      const p = (
        await holePhasenmaterial([row], {
          thema: q,
          fach,
          fachbereich,
          bildungsstufe,
          nurOffeneLizenz,
          vergeben: Object.values(oerRef.current).flat().map((x) => getOerWwwUrl(x))
        })
      ).get(row.key);
      const liste = [...(p?.material || []), ...(p?.alternativen || [])].slice(0, 3);
      setze(liste.length ? liste : p?.grund || p?.fehler || 'Keine Alternativen gefunden.');
    } catch (e) {
      setze(e instanceof Error ? e.message : 'Suche fehlgeschlagen.');
    }
  };

  /** Tauscht ein zugeordnetes Material gegen eine Alternative; das bisherige steht danach selbst zur Wahl. */
  const tausche = (row: ScenarioPhaseRow, alt: OerResource, neu: OerResource) => {
    const weg = getOerWwwUrl(alt);
    onOerByStepChange({ ...oerByStep, [row.key]: (oerByStep[row.key] || []).map((x) => (getOerWwwUrl(x) === weg ? neu : x)) });
    setAlternativen((a) => {
      const liste = a[row.key];
      return Array.isArray(liste) ? { ...a, [row.key]: liste.map((x) => (getOerWwwUrl(x) === getOerWwwUrl(neu) ? { ...alt, note: undefined } : x)) } : a;
    });
  };

  const vergebeneLinks = new Set(Object.values(oerByStep).flat().map((x) => getOerWwwUrl(x)));

  const attachOer = (stepKey: string, item: OerResource) => {
    const existing = oerByStep[stepKey] || [];
    const href = getOerWwwUrl(item);
    if (existing.some((x) => getOerWwwUrl(x) === href)) return;
    onOerByStepChange({ ...oerByStep, [stepKey]: [...existing, { ...item, wwwurl: href }] });
  };

  const detachOer = (stepKey: string, href: string) => {
    const existing = oerByStep[stepKey] || [];
    onOerByStepChange({ ...oerByStep, [stepKey]: existing.filter((x) => getOerWwwUrl(x) !== href) });
  };

  const updateAttachedNote = (stepKey: string, href: string, note: string) => {
    const existing = oerByStep[stepKey] || [];
    onOerByStepChange({
      ...oerByStep,
      [stepKey]: existing.map((x) => (getOerWwwUrl(x) === href ? { ...x, note } : x))
    });
  };

  const moveAttachedOer = (fromStep: string, toStep: string, item: OerResource) => {
    if (fromStep === toStep) return;
    const href = getOerWwwUrl(item);
    const fromList = (oerByStep[fromStep] || []).filter((x) => getOerWwwUrl(x) !== href);
    const toList = oerByStep[toStep] || [];
    if (toList.some((x) => getOerWwwUrl(x) === href)) {
      onOerByStepChange({ ...oerByStep, [fromStep]: fromList });
    } else {
      onOerByStepChange({ ...oerByStep, [fromStep]: fromList, [toStep]: [...toList, item] });
    }
  };

  const addCustomOer = () => {
    const t = customTitle.trim();
    const u = customUrl.trim();
    if (!t || !/^https?:\/\//i.test(u)) return;
    attachOer(targetStep, {
      id: `custom-${Date.now()}`,
      title: t,
      description: customNote.trim(),
      url: u,
      wwwurl: u,
      note: customNote.trim() || undefined,
      license: 'Eigene Quelle',
      resourceType: 'Web-Ressource',
      source: 'manual'
    });
    setCustomTitle('');
    setCustomUrl('');
    setCustomNote('');
    setShowCustomForm(false);
  };

  /** In der Tafel nur das Material der gewählten Phase; alle Phasen stehen links in der Liste. */
  const zielZeilen = scenarioRows.filter((r) => r.key === targetStep);
  const totalAttached = zielZeilen.reduce((n, r) => n + r.oerResources.length, 0);

  const filterAktiv = Boolean(inhaltstyp) || nurOffeneLizenz;

  return (
    <div className="wlo-suche">
      <div className="wlo-suchzeile">
        <label className="wlo-suchfeld">
          <span className="sr-only">Suchbegriff / Thema</span>
          <input
            type="search"
            aria-label="Suchbegriff / Thema"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void runSearch();
            }}
            placeholder={thema || 'z. B. Bruchrechnen, Dichte, Fotosynthese'}
          />
        </label>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void runSearch()}>
          <Search className="ikon" size={16} strokeWidth={1.5} />
          {busy ? 'Suche läuft…' : 'Suchen'}
        </button>
      </div>

      <details className="wlo-filter" open={filterAktiv || undefined}>
        <summary>
          Filter und eigener Link{filterAktiv ? ' (Filter aktiv)' : ''}
        </summary>
        <div className="wlo-filter-felder">
          <label>
            Medientyp
            <select value={inhaltstyp} onChange={(e) => setInhaltstyp(e.target.value)}>
              {WLO_CONTENT_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="wlo-filter-haken">
            <input type="checkbox" checked={nurOffeneLizenz} onChange={(e) => setNurOffeneLizenz(e.target.checked)} />
            Nur freie CC-Lizenzen (CC0 / CC BY)
          </label>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setShowCustomForm((s) => !s)}>
            + Eigenen OER-Link ergänzen
          </button>
        </div>
      </details>

      {showCustomForm && (
        <div
          style={{
            padding: 12,
            borderRadius: 8,
            background: 'var(--paper)',
            border: '1px solid var(--dA)',
            margin: '8px 0',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 8,
            alignItems: 'end'
          }}
        >
          <label style={{ fontFamily: 'var(--display)', fontSize: 13, fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4 }}>
            Titel
            <input type="text" value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder="z. B. PhET-Simulation Dichte" />
          </label>
          <label style={{ fontFamily: 'var(--display)', fontSize: 13, fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4 }}>
            Direkt-URL (wwwurl)
            <input type="text" value={customUrl} onChange={(e) => setCustomUrl(e.target.value)} placeholder="https://…" />
          </label>
          <label style={{ fontFamily: 'var(--display)', fontSize: 13, fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4 }}>
            Einsatzhinweis (optional)
            <input type="text" value={customNote} onChange={(e) => setCustomNote(e.target.value)} placeholder="z. B. Aufgabe 1–3 für Basisgruppe" />
          </label>
          <button type="button" className="btn btn-primary btn-sm" onClick={addCustomOer}>
            + An gewählte Phase anhängen
          </button>
        </div>
      )}

      {error && (
        <div className="msgs">
          <li className="err">{error}</li>
        </div>
      )}
      {fachfilter?.art === 'fachbereich' && fachfilter.fachbereich && (
        <p className="muted wlo-hinweis">
          Gefiltert nach dem Fachbereich „{labelOf('fachbereich', fachfilter.fachbereich)}“, also nach den WLO-Fächern{' '}
          {(() => {
            const names = (bundle?.faecher?.schulfaecher || []).filter((f) => fachfilter.faecher.includes(f.uri)).map((f) => f.label);
            return names.length > 6 ? `${names.slice(0, 6).join(', ')} und ${names.length - 6} weiteren` : names.join(', ');
          })()}
          . Trage im Schritt Vorhaben ein Fach ein, wenn du nur ein Fach möchtest.
        </p>
      )}
      {hint && <p className="muted wlo-hinweis">{hint}</p>}

      {/* Kacheln: zwei je Zeile, bis zu fünf Zeilen (zehn Treffer). */}
      {results.length > 0 && (
        <div className="oer-grid-4 wlo-kacheln">
          {results.slice(0, KACHELN).map((item) => {
            const href = getOerWwwUrl(item);
            const attached = (oerByStep[targetStep] || []).some((x) => getOerWwwUrl(x) === href);
            return (
              <article
                key={item.id}
                style={{
                  borderRadius: 8,
                  background: 'var(--paper)',
                  border: `1px solid ${attached ? 'var(--dC)' : 'var(--grid)'}`,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  {wloPreviewPath(item.previewUrl) ? (
                    <div style={{ height: 112, background: 'var(--surface)', overflow: 'hidden', borderBottom: '1px solid var(--grid)' }}>
                      <img
                        src={wloPreviewPath(item.previewUrl)!}
                        alt={item.title}
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        onError={(e) => {
                          (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
                        }}
                      />
                    </div>
                  ) : (
                    <div
                      style={{
                        height: 40,
                        background: 'var(--dA-soft)',
                        borderBottom: '1px solid var(--grid)',
                        display: 'flex',
                        alignItems: 'center',
                        padding: '0 10px',
                        fontFamily: 'var(--display)',
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--dA)'
                      }}
                    >
                      {item.resourceType || 'OER-Ressource (WLO)'}
                    </div>
                  )}
                  <div style={{ padding: 10 }}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontFamily: 'var(--display)', fontWeight: 600, fontSize: 14, lineHeight: 1.25, display: 'block' }}
                    >
                      {item.title} ↗
                    </a>
                    {item.description && (
                      <p className="muted" style={{ fontSize: 13, margin: '6px 0 0', lineHeight: 1.4 }}>
                        {item.description.length > 180 ? `${item.description.slice(0, 179)}…` : item.description}
                      </p>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    padding: '8px 10px',
                    borderTop: '1px solid var(--grid)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 6,
                    background: 'var(--surface)'
                  }}
                >
                  <span className="muted" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {[item.resourceType, item.license].filter(Boolean).join(' · ') || 'WLO'}
                  </span>
                  <button
                    type="button"
                    className={`btn btn-sm ${attached ? '' : 'btn-primary'}`}
                    onClick={() => (attached ? detachOer(targetStep, href) : attachOer(targetStep, item))}
                  >
                    {attached ? '✓ Angehängt' : '+ An Phase'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Editable list of attached OERs per phase (always showing wwwurl + phase switcher + usage note!) */}
      {totalAttached > 0 && (
        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--grid)' }}>
          <strong style={{ fontFamily: 'var(--display)', fontSize: 15 }}>
            Zugeordnet zu dieser Phase ({totalAttached})
          </strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
            {zielZeilen.flatMap((r) =>
              r.oerResources.map((o) => {
                const href = getOerWwwUrl(o);
                return (
                  <div
                    key={`${r.key}-${o.id}`}
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      background: 'var(--paper)',
                      border: '1px solid var(--dA)',
                      display: 'grid',
                      gridTemplateColumns: 'minmax(0, 1fr) auto',
                      gap: 10,
                      alignItems: 'center'
                    }}
                  >
                    <select
                      aria-label={`Phase für ${o.title}`}
                      style={{ fontSize: 13, gridColumn: '1 / -1', maxWidth: '100%' }}
                      value={r.key}
                      onChange={(e) => moveAttachedOer(r.key, e.target.value, o)}
                    >
                      {scenarioRows.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.orderLabel} · {opt.methodName}
                        </option>
                      ))}
                    </select>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontFamily: 'var(--display)', fontWeight: 600, fontSize: 14 }}>
                        <a href={href} target="_blank" rel="noreferrer">
                          {o.title} ↗
                        </a>{' '}
                        {o.license && <span className="muted" style={{ fontWeight: 400, fontSize: 12 }}>({o.license})</span>}
                      </div>
                      <div style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--dA)', wordBreak: 'break-all' }}>
                        wwwurl: {href}
                      </div>
                      <details
                        key={`${query}|${nurOffeneLizenz}`}
                        style={{ marginTop: 4, fontSize: 13 }}
                        onToggle={(e) => {
                          if (e.currentTarget.open) void ladeAlternativen(r);
                        }}
                      >
                        <summary style={{ cursor: 'pointer' }}>Anderes Material wählen</summary>
                        <Alternativen
                          eintrag={alternativen[r.key]}
                          vergeben={vergebeneLinks}
                          knopf="Tauschen"
                          onWahl={(neu) => tausche(r, o, neu)}
                        />
                      </details>
                      <input
                        type="text"
                        style={{ width: '100%', marginTop: 4, fontSize: 13, padding: '4px 8px' }}
                        value={o.note || ''}
                        onChange={(e) => updateAttachedNote(r.key, href, e.target.value)}
                        placeholder="Einsatzhinweis für diese Phase (fließt in Plan und Export ein)…"
                      />
                    </div>
                    <button type="button" className="btn btn-sm" onClick={() => detachOer(r.key, href)} title="Zuordnung entfernen">
                      ✕
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
