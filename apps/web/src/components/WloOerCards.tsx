import { useEffect, useRef, useState } from 'react';
import { useCatalog } from '../data/CatalogContext.js';
import { getOerWwwUrl, type OerResource, type ScenarioPhaseRow } from '../planner/scenarioModel.js';
import { Search } from 'lucide-react';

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

/** Antwort von POST /api/oer/phasenmaterial je Phase. */
interface PhasenVorschlag {
  key: string;
  material: OerResource[];
  /** Die nächstbesten Treffer zum Austauschen. */
  alternativen?: OerResource[];
  grund?: string;
  fehler?: string;
}

const WLO_CONTENT_TYPES = [
  { id: '', label: 'Alle Medientypen (Materialart der Methode zuerst)' },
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
  onTargetStepChange,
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
  const [busyAutoAll, setBusyAutoAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [fachfilter, setFachfilter] = useState<{ art: string; fachbereich?: string; faecher: string[] } | null>(null);
  const { labelOf, bundle } = useCatalog();
  /** Ergebnis des automatischen Vorschlagens (getrennt vom Hinweis der Suche): Text und leer gebliebene Phasen mit Grund. */
  const [vorschlag, setVorschlag] = useState<{ text: string; ohne: Array<{ key: string; name: string; grund: string; moeglich: OerResource[] }> } | null>(null);
  /** Alternativen je Phase; „laedt“ während der Nachfrage, ein Text, wenn es keine gibt. */
  const [alternativen, setAlternativen] = useState<Record<string, OerResource[] | string>>({});
  const oerRef = useRef(oerByStep);
  oerRef.current = oerByStep;
  /** Plan, zu dem eine Antwort noch passen muss: Thema und Phasen beim Eintreffen; leer nach dem Schließen. */
  const planRef = useRef('');
  const planKennung = JSON.stringify([thema, scenarioRows.map((r) => [r.key, r.methodId])]);
  planRef.current = planKennung;
  useEffect(() => {
    planRef.current = planKennung;
    return () => {
      planRef.current = '';
    };
  }, [planKennung]);
  const [results, setResults] = useState<OerResource[]>([]);
  const [instanz, setInstanz] = useState('https://redaktion.openeduhub.net');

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
    if (json.instanz) setInstanz(String(json.instanz));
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
      const { items, hinweis } = await fetchWlo(q, inhaltstyp, 6, methodeVon(stepKey));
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

  /** Fragt den Server nach Material für die genannten Phasen (dieselbe Auswahl wie in API und MCP). */
  const fetchVorschlaege = async (q: string, rows: ScenarioPhaseRow[]): Promise<Map<string, PhasenVorschlag>> => {
    const res = await fetch('/api/oer/phasenmaterial', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phasen: rows.map((row) => ({ key: row.key, methode: row.methodId })),
        thema: q,
        fach,
        fachbereich: fachbereich || undefined,
        bildungsstufe,
        nurOffeneLizenz,
        vergeben: Object.values(oerRef.current).flat().map((x) => getOerWwwUrl(x))
      })
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.fehler || 'Automatische Zuordnung fehlgeschlagen.');
    const mitLink = (l?: OerResource[]) => (l || []).map((m) => ({ ...m, wwwurl: m.wwwurl || m.url }));
    return new Map(
      ((json.phasen || []) as PhasenVorschlag[]).map((p) => [p.key, { ...p, material: mitLink(p.material), alternativen: mitLink(p.alternativen) }])
    );
  };

  /** Alternativen zu einem zugeordneten Material: aus dem letzten Vorschlag, sonst einmal beim Server nachgefragt. */
  const ladeAlternativen = async (row: ScenarioPhaseRow) => {
    if (Array.isArray(alternativen[row.key]) || alternativen[row.key] === 'laedt') return;
    const q = (query || thema).trim();
    const setze = (wert: OerResource[] | string) => setAlternativen((alt) => ({ ...alt, [row.key]: wert }));
    if (!q) return setze('Trage zuerst ein Thema ein.');
    setze('laedt');
    try {
      const p = (await fetchVorschlaege(q, [row])).get(row.key);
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

  /**
   * Vorschläge für alle leeren Phasen: Der Server wählt aus (dieselbe Auswahl wie in API und MCP), je Phase meist ein,
   * höchstens zwei Materialien. Phasen ohne Bedarf und Phasen ohne Treffer zum Thema bleiben leer, mit Grund.
   */
  const runAutoSuggestAllPhases = async () => {
    const q = (query || thema).trim();
    setError(null);
    setVorschlag(null);
    if (!q) {
      setVorschlag({ text: 'Trage zuerst ein Thema ein, dann lassen sich Materialien vorschlagen.', ohne: [] });
      return;
    }
    const istLeer = (row: ScenarioPhaseRow) => !(oerRef.current[row.key] || []).length;
    const leer = scenarioRows.filter(istLeer);
    if (!leer.length) {
      setVorschlag({ text: 'Alle Phasen haben schon Material.', ohne: [] });
      return;
    }
    setBusyAutoAll(true);
    try {
      const antwort = await fetchVorschlaege(q, leer);
      // Der Plan hat sich inzwischen geändert: Die Antwort gehört nicht mehr zu diesen Phasen.
      if (planRef.current !== planKennung) return;
      // Während der Suche Zugeordnetes bleibt stehen.
      const next = { ...oerRef.current };
      let belegt = 0;
      for (const row of leer.filter(istLeer)) {
        const material = antwort.get(row.key)?.material || [];
        if (!material.length) continue;
        belegt++;
        next[row.key] = material;
      }
      setAlternativen((alt) => ({ ...alt, ...Object.fromEntries([...antwort].filter(([, p]) => p.material.length).map(([key, p]) => [key, p.alternativen || []])) }));
      if (belegt) onOerByStepChange(next);
      setVorschlag({
        text: belegt
          ? `${belegt} von ${leer.length} Phasen ${belegt === 1 ? 'hat' : 'haben'} einen Vorschlag bekommen. Du kannst jeden unten austauschen, verschieben oder entfernen. Ob ein Material zur Methode passt, prüfst du selbst.`
          : 'Für keine Phase gab es einen Vorschlag.',
        ohne: leer.flatMap((row) => {
          const p = antwort.get(row.key);
          if (!p || p.material.length) return [];
          return [{ key: row.key, name: `${row.orderLabel} · ${row.methodName}`, grund: p.grund || p.fehler || 'Kein Vorschlag.', moeglich: p.alternativen || [] }];
        })
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Automatische Zuordnung fehlgeschlagen.');
    } finally {
      setBusyAutoAll(false);
    }
  };

  const vergebeneLinks = new Set(Object.values(oerByStep).flat().map((x) => getOerWwwUrl(x)));
  /** Leer gebliebene Phasen, die seither auch von Hand kein Material bekommen haben. */
  const ohneVorschlag = (vorschlag?.ohne || []).filter((p) => !(oerByStep[p.key] || []).length);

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

  const totalAttached = Object.values(oerByStep).reduce((s, list) => s + list.length, 0);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
        <div>
          <strong style={{ fontFamily: 'var(--display)', fontSize: 16 }}>
            Freies Material aus WirLernenOnline
          </strong>
          <p className="muted" style={{ fontSize: 13, margin: '2px 0 0' }}>
            Sucht offene Bildungsmaterialien zum Thema, passend zu Fach, Bildungsstufe und der Materialart, die die Methode der Phase braucht.
            Was du zuordnest, kommt mit Link als Anlage in den Plan und in alle Exporte.
          </p>
        </div>
        <span className="muted" style={{ fontSize: 12, fontFamily: 'var(--display)' }} title={instanz}>
          Quelle: WirLernenOnline
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10, marginBottom: 12 }}>
        <label style={{ fontFamily: 'var(--display)', fontWeight: 600, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 4 }}>
          Ziel-Phase für Zuordnung
          <select
            value={targetStep}
            onChange={(e) => {
              setTargetStep(e.target.value);
              onTargetStepChange?.(e.target.value);
            }}
          >
            {scenarioRows.map((r) => (
              <option key={r.key} value={r.key}>
                {r.orderLabel} · {r.methodName} ({r.durationMin} min)
              </option>
            ))}
          </select>
        </label>
        <label style={{ fontFamily: 'var(--display)', fontWeight: 600, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 4 }}>
          Suchbegriff / Thema
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void runSearch();
            }}
            placeholder={thema || 'z. B. Bruchrechnen, Dichte, Fotosynthese'}
          />
        </label>
        <label style={{ fontFamily: 'var(--display)', fontWeight: 600, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 4 }}>
          Medientyp (WLO-Filter)
          <select value={inhaltstyp} onChange={(e) => setInhaltstyp(e.target.value)}>
            {WLO_CONTENT_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label style={{ fontFamily: 'var(--display)', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'flex-end', paddingBottom: 6 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={nurOffeneLizenz} onChange={(e) => setNurOffeneLizenz(e.target.checked)} />
            Nur freie CC-Lizenzen (CC0 / CC BY)
          </span>
        </label>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void runSearch()}>
          <Search className="ikon" size={16} strokeWidth={1.5} />
          {busy ? 'Suche läuft…' : 'In WirLernenOnline suchen'}
        </button>
        <button
          type="button"
          className="btn"
          disabled={busyAutoAll || !scenarioRows.length}
          title="Sucht Material zum Thema für alle leeren Phasen, meist eines je Phase, höchstens zwei. Phasen, deren Methode keines braucht, bleiben leer."
          onClick={() => void runAutoSuggestAllPhases()}
        >
          {busyAutoAll ? 'Suche Material…' : 'Material für alle Phasen vorschlagen'}
        </button>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setShowCustomForm((s) => !s)}>
          + Eigenen OER-Link ergänzen
        </button>
      </div>

      {showCustomForm && (
        <div
          style={{
            padding: 12,
            borderRadius: 8,
            background: 'var(--paper)',
            border: '1px solid var(--dA)',
            marginBottom: 14,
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
        <p className="muted" style={{ fontSize: 13, margin: '0 0 8px' }}>
          Gefiltert nach dem Fachbereich „{labelOf('fachbereich', fachfilter.fachbereich)}“, also nach den WLO-Fächern{' '}
          {(() => {
            const names = (bundle?.faecher?.schulfaecher || []).filter((f) => fachfilter.faecher.includes(f.uri)).map((f) => f.label);
            return names.length > 6 ? `${names.slice(0, 6).join(', ')} und ${names.length - 6} weiteren` : names.join(', ');
          })()}
          . Trage im Schritt Vorhaben ein Fach ein, wenn du nur ein Fach möchtest.
        </p>
      )}
      {hint && (
        <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>
          ℹ️ {hint}
        </p>
      )}
      {vorschlag && (
        <div role="status" className="muted" style={{ fontSize: 13, marginTop: 4 }}>
          <p style={{ margin: 0 }}>{vorschlag.text}</p>
          {ohneVorschlag.length > 0 && (
            <details style={{ marginTop: 4 }}>
              <summary style={{ cursor: 'pointer' }}>
                {ohneVorschlag.length === 1 ? 'Eine Phase ohne Vorschlag' : `${ohneVorschlag.length} Phasen ohne Vorschlag`}
                {ohneVorschlag.some((p) => p.moeglich.length) && ', teils mit möglichem Material'}
              </summary>
              <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>
                {ohneVorschlag.map((p) => (
                  <li key={p.key}>
                    {p.name}: {p.grund}
                    {p.moeglich.length > 0 && <Alternativen eintrag={p.moeglich} vergeben={vergebeneLinks} knopf="Übernehmen" onWahl={(neu) => attachOer(p.key, neu)} />}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}

      {/* Visual OER tile grid: 3 per row × 2 rows = up to 6 cards */}
      {results.length > 0 && (
        <div className="oer-grid-4" style={{ marginTop: 12 }}>
          {results.slice(0, 6).map((item) => {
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
                    <div
                      style={{
                        fontSize: 12,
                        fontFamily: 'var(--mono)',
                        color: 'var(--dA)',
                        marginTop: 4,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                      title={`wwwurl: ${href}`}
                    >
                      {href}
                    </div>
                    {item.description && (
                      <p className="muted" style={{ fontSize: 13, margin: '6px 0 0', lineHeight: 1.4 }}>
                        {item.description.length > 130 ? `${item.description.slice(0, 129)}…` : item.description}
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
            ✓ Zugeordnete OER-Ressourcen ({totalAttached}) – anpassbar für den Endentwurf:
          </strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
            {scenarioRows.flatMap((r) =>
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

/** Bis zu drei Materialien zur Wahl, jedes mit einem Knopf zum Tauschen oder Übernehmen. */
function Alternativen({ eintrag, vergeben, knopf, onWahl }: { eintrag: OerResource[] | string | undefined; vergeben: ReadonlySet<string>; knopf: 'Tauschen' | 'Übernehmen'; onWahl: (neu: OerResource) => void }) {
  if (eintrag === undefined || eintrag === 'laedt') return <p className="muted" style={{ margin: '4px 0 0' }}>Suche läuft…</p>;
  const frei = Array.isArray(eintrag) ? eintrag.filter((x) => !vergeben.has(getOerWwwUrl(x))) : [];
  if (!frei.length) return <p className="muted" style={{ margin: '4px 0 0' }}>{typeof eintrag === 'string' ? eintrag : 'Keine Alternativen gefunden.'}</p>;
  return (
    <ul style={{ listStyle: 'none', margin: '4px 0 0', padding: 0, display: 'grid', gap: 4 }}>
      {frei.map((x) => (
        <li key={getOerWwwUrl(x)} style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ minWidth: 0 }}>
            <a href={getOerWwwUrl(x)} target="_blank" rel="noreferrer">
              {x.title} ↗
            </a>
            {(x.resourceType || x.license) && <span className="muted"> · {[x.resourceType, x.license].filter(Boolean).join(' · ')}</span>}
          </span>
          <button type="button" className="btn btn-sm" aria-label={knopf === 'Tauschen' ? `Tauschen gegen ${x.title}` : `${x.title} übernehmen`} onClick={() => onWahl(x)}>
            {knopf}
          </button>
        </li>
      ))}
    </ul>
  );
}
