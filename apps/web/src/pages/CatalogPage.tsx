import { useEffect, useMemo, useRef, useState } from 'react';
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
import '../styles/katalog.css';

/** Labels and W-questions of the six views, until the 3.0 data are loaded (sichten_3.0.json). */
const SICHT_ERSATZ: Record<string, { label: string; w: string[] }> = {
  goals_contents: { label: 'Ziele und Inhalte', w: ['Wozu', 'Was'] },
  participants: { label: 'Lernende und Teilhabe', w: ['Wer'] },
  activities: { label: 'Aufgaben, Zusammenarbeit und Begleitung', w: ['Wie', 'Mit wem'] },
  resources: { label: 'Material, Raum und Ressourcen', w: ['Womit', 'Wo'] },
  time: { label: 'Ablauf und Zeit', w: ['Wann'] }
};

/**
 * Small mark next to a filter: which data it reads. Short text on screen, the full text for screen readers and as
 * tooltip; the panel note explains the marks once. The field names the mark with aria-describedby.
 */
function Kennz({ id, kurz, lang }: { id: string; kurz: string; lang: string }) {
  return (
    <span className="kat-kennz" id={id} title={lang}>
      <span aria-hidden="true">{kurz}</span>
      <span className="sr-only">{lang}</span>
    </span>
  );
}

const KENNZ_ALT = (zusatz?: string): [string, string] => ['2.1', `Altwert FMT 2.1${zusatz ? `, ${zusatz}` : ''}`];
const KENNZ_NEU: [string, string] = ['3.0', 'FMT 3.0, ungeprüft'];
const KENNZ_UNGEPRUEFT: [string, string] = ['ungeprüft', 'Angabe ungeprüft'];

/** Filters shown in the first row (and the search, type and approach); every other filter sits under „Weitere Filter“. */
const HAUPTFILTER = new Set(['text', 'eintragsart', 'ansatz', 'lernhandlung', 'fuerFachbereich', 'maxDauer', 'raum']);

type Wert = { id: string; label: string };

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
  const [weitereOffen, setWeitereOffen] = useState(false);
  const suchRef = useRef<HTMLInputElement>(null);
  const aktivRef = useRef<HTMLUListElement>(null);
  // After a chip is removed the focus moves to the chip now in its place, or back to the search field.
  const fokusNach = useRef<number | null>(null);
  useEffect(() => {
    const i = fokusNach.current;
    if (i == null) return;
    fokusNach.current = null;
    const knoepfe = aktivRef.current?.querySelectorAll('button');
    (knoepfe?.length ? knoepfe[Math.min(i, knoepfe.length - 1)] : suchRef.current)?.focus();
  }, [searchParams]);
  // The chosen approach stays in view in the scrolling chip bar (for example after opening a shared link on a phone).
  const ansatzRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const leiste = ansatzRef.current;
    const chip = leiste?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!leiste || !chip) return;
    const links = chip.offsetLeft - leiste.offsetLeft;
    if (links < leiste.scrollLeft || links + chip.offsetWidth > leiste.scrollLeft + leiste.clientWidth - 40) leiste.scrollLeft = links - 8;
  }, [searchParams, loading]);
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
  const legende = (id: string) => (
    <legend>
      {sicht(id).label} <span className="muted">{sicht(id).w.map((w) => `${w}?`).join(' ')}</span>
    </legend>
  );
  const resetFilters = () => setSearchParams(new URLSearchParams(), { replace: true });

  // Field helpers (plain functions, not components, so a field keeps its focus across renders).
  const feldKopf = (id: string, label: string, kennz?: [string, string]) => (
    <span className="kat-feld-kopf">
      <label htmlFor={id}>{label}</label>
      {kennz && <Kennz id={`${id}-kennz`} kurz={kennz[0]} lang={kennz[1]} />}
    </span>
  );
  const auswahl = (o: { key: string; label: string; werte: Wert[]; leer?: string; kennz?: [string, string]; title?: string; disabled?: boolean }) => {
    const id = `kat-${o.key}`;
    return (
      <div className="kat-feld" title={o.title}>
        {feldKopf(id, o.label, o.kennz)}
        <select
          id={id}
          className="bk-feld"
          aria-describedby={o.kennz ? `${id}-kennz` : undefined}
          value={String(filters[o.key] || '')}
          disabled={o.disabled}
          onChange={(e) => setFilter(o.key, e.target.value)}
        >
          <option value="">{o.leer ?? 'beliebig'}</option>
          {o.werte.map((w) => (
            <option key={w.id} value={w.id}>
              {w.label}
            </option>
          ))}
        </select>
      </div>
    );
  };
  const zahlFeld = (o: { key: string; label: string; min: number; placeholder: string; title?: string }) => {
    const id = `kat-${o.key}`;
    const v = filters[o.key];
    return (
      <div className="kat-feld" title={o.title}>
        {feldKopf(id, o.label)}
        <input
          id={id}
          type="number"
          inputMode="numeric"
          className="bk-feld"
          min={o.min}
          placeholder={o.placeholder}
          value={typeof v === 'number' ? v : ''}
          onChange={(e) => setFilter(o.key, e.target.value === '' ? '' : Number(e.target.value))}
        />
      </div>
    );
  };

  if (loading) return <div className="page-section">Lade FMT-Methodenkatalog…</div>;
  if (error || !bundle || !search) return <div className="page-section">Fehler: {error}</div>;

  const ansatzValues = valuesOf('ansatz');
  const activeAnsatz = typeof filters.ansatz === 'string' ? filters.ansatz : '';
  const activeArt = filters.eintragsart || '';
  const hilfenAnzahl = bundle.bausteine.filter(istHilfe).length;
  const HILFE_TITEL = 'Eine Hilfe stützt Lernende innerhalb einer Methode; du ordnest sie in Schritt 3 des Baukastens den Phasen zu.';

  // Active filters as removable chips above the hits (the search text stands in its own field).
  const aktiv: Array<{ key: string; text: string; weg: () => void }> = [];
  const nimm = (key: string, text: string, weg = () => setFilter(key, '')) => aktiv.push({ key: `${key}:${text}`, text, weg });
  const wahl = (key: string, name: string, schema: string) => {
    const v = filters[key];
    if (typeof v === 'string' && v) nimm(key, `${name}: ${labelOf(schema, v)}`);
  };
  if (activeArt) nimm('eintragsart', activeArt === 'hilfe' ? 'Nur Hilfen' : 'Nur Methoden');
  wahl('ansatz', 'Ansatz', 'ansatz');
  if (typeof filters.lernhandlung === 'string')
    nimm('lernhandlung', `Lernhandlung: ${actions.find((t) => t.id === filters.lernhandlung)?.pref_label_de ?? filters.lernhandlung}`);
  wahl('fuerFachbereich', 'Fachbereich', 'fachbereich');
  if (typeof filters.maxDauer === 'number') nimm('maxDauer', `Zeitbudget: ${filters.maxDauer} min`);
  wahl('raum', 'Raum', 'raumtyp');
  wahl('lernfunktion', 'Lernfunktion', 'lernfunktion');
  wahl('liefert', 'Liefert', 'lernzustand');
  for (const x of ohneSchrift) nimm('ohneSchrift', x === 'lesen' ? 'ohne Lesen' : 'ohne Schreiben', () => toggleSchrift(x as 'lesen' | 'schreiben', false));
  if (typeof filters.gruppe === 'number') nimm('gruppe', `Lerngruppe: ${filters.gruppe} Personen`);
  wahl('bildungsstufe', 'Bildungsstufe', 'bildungsstufe');
  wahl('anleitung', 'Anleitungsgrad', 'anleitung');
  wahl('engagement', 'Engagement', 'engagement');
  if (typeof filters.reichweite === 'string')
    nimm('reichweite', `Granularität: ${GRANULARITY_READABLE[filters.reichweite] || labelOf('reichweite', filters.reichweite)}`);
  wahl('interaktion', 'Interaktion', 'interaktion');
  if (filters.ohneKI) nimm('ohneKI', 'Ohne KI-Bausteine');
  wahl('raumbedarf', 'Braucht im Raum', 'raumbedarf');
  wahl('ohneRaumbedarf', 'Ohne Bedarf an', 'raumbedarf');
  wahl('maxTechnik', 'Technik höchstens', 'technikbedarf');
  if (typeof filters.termine === 'number') nimm('termine', `Termine verfügbar: ${filters.termine}`);
  wahl('raumzeit', 'Raum-Zeit-Modus', 'raumzeit');
  if (typeof filters.stand3 === 'string') nimm('stand3', `Stand: ${STAND3_LABEL[filters.stand3 as keyof typeof STAND3_LABEL] ?? filters.stand3}`);
  if (typeof filters.minEvidenz === 'string') nimm('minEvidenz', filters.minEvidenz === 'A' ? 'Evidenz: Grad A' : `Evidenz: Grad ${filters.minEvidenz} oder besser`);
  if (typeof filters.status === 'string') nimm('status', filters.status === 'kuratiert' ? 'Kuratiert' : 'Ersterfassung');

  const filterAnzahl = Object.keys(filters).length;
  const weitereAktiv = Object.keys(filters).filter((k) => !HAUPTFILTER.has(k)).length;

  const entferne = (i: number, weg: () => void) => {
    fokusNach.current = i;
    weg();
  };

  const pickForCompare = (kennung: string) => {
    setComparePair([kennung, comparePair[0] === kennung ? comparePair[1] : comparePair[0]]);
    navigate('/vergleich');
  };

  const addToPlanner = (kennung: string) => {
    queueBlockForPlanner(kennung);
    navigate('/planer');
  };

  return (
    <div className="page-section kat">
      <div className="kat-kopf">
        <div>
          <h1>Methodenkatalog</h1>
          <p className="muted kat-lead">
            {bundle.bausteine.length - hilfenAnzahl} Unterrichtsmethoden und {hilfenAnzahl} Hilfen für Bildung im deutschsprachigen Raum – beschrieben
            nach FMT 3.0 in Merkmalen aus sechs Sichten, verknüpfbar über Lernzustände und maschinenlesbar unter CC BY 4.0 (Jan Schachtschabel).
          </p>
        </div>
        <div className="kat-kopf-aktionen">
          <Link to="/planer" className="btn btn-primary">
            ✦ Szenario im Baukasten planen
          </Link>
          <Link to="/systematik" className="btn">
            Systematik (FMT)
          </Link>
        </div>
      </div>

      {f3.fmt3 && <Fmt3Bestand data={f3.fmt3} />}

      {/* Search and filters: the search field first, four filters in view, every other filter in a panel; all live in the URL. */}
      <section className="bk kat-suche" aria-label="Such- und Facettenfilter">
        <div className="kat-suchzeile">
          <div className="kat-suchfeld">
            <label htmlFor="kat-text" className="bk-lbl">
              Suche nach Name, Synonym oder Phase
            </label>
            <div className="kat-suchrahmen">
              <svg className="kat-lupe" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                <circle cx="8.5" cy="8.5" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path d="m13 13 4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <input
                id="kat-text"
                ref={suchRef}
                type="search"
                className="bk-feld kat-sucheingabe"
                autoComplete="off"
                placeholder="z. B. Gruppenpuzzle, Einstieg"
                value={String(filters.text || '')}
                onChange={(e) => setFilter('text', e.target.value)}
              />
            </div>
          </div>
          <div className="kat-treffer">
            <p className="kat-trefferzahl" data-testid="trefferzahl" aria-live="polite">
              <strong className="bk-num">{hits.length}</strong> von {bundle.bausteine.length} Einträgen
            </p>
            <button type="button" className="bk-btn bk-btn--klein" onClick={resetFilters} disabled={!filterAnzahl}>
              Filter zurücksetzen
            </button>
          </div>
        </div>

        {/* Methods carry a phase, helps support learners inside a method */}
        <div className="kat-artzeile">
          <ul className="kat-segment" role="group" aria-label="Methoden / Hilfen">
            <li>
              <button type="button" aria-pressed={!activeArt} onClick={() => setFilter('eintragsart', '')}>
                Methoden und Hilfen <span className="kat-anzahl">({bundle.bausteine.length})</span>
              </button>
            </li>
            <li>
              <button type="button" aria-pressed={activeArt === 'methode'} onClick={() => setFilter('eintragsart', activeArt === 'methode' ? '' : 'methode')}>
                Methoden <span className="kat-anzahl">({bundle.bausteine.length - hilfenAnzahl})</span>
              </button>
            </li>
            <li>
              <button type="button" aria-pressed={activeArt === 'hilfe'} title={HILFE_TITEL} onClick={() => setFilter('eintragsart', activeArt === 'hilfe' ? '' : 'hilfe')}>
                Hilfen <span className="kat-anzahl">({hilfenAnzahl})</span>
              </button>
            </li>
          </ul>
          <div className="kat-ansaetze">
            <span className="kat-ansatz-titel" aria-hidden="true">
              Ansatz
            </span>
            <ul className="kat-chipleiste" ref={ansatzRef} role="group" aria-label="Filter nach didaktischem Ansatz">
              <li>
                <button type="button" className="kat-chip" aria-pressed={!activeAnsatz} onClick={() => setFilter('ansatz', '')}>
                  Alle Ansätze
                </button>
              </li>
              {ansatzValues.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    className="kat-chip"
                    aria-pressed={activeAnsatz === a.id}
                    onClick={() => setFilter('ansatz', activeAnsatz === a.id ? '' : a.id)}
                  >
                    {a.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="kat-hauptfilter">
          {auswahl({
            key: 'lernhandlung',
            label: 'Lernhandlung',
            werte: actions.map((t) => ({ id: t.id, label: `${t.pref_label_de} (${handlungZahl.get(t.id) ?? 0})` })),
            kennz: KENNZ_NEU,
            title: 'Lernhandlung (F03): Setzung im Pilot oder Vorschlag, beides ungeprüft',
            disabled: !f3.fmt3
          })}
          {auswahl({
            key: 'fuerFachbereich',
            label: 'Fachbereich',
            leer: 'alle',
            werte: valuesOf('fachbereich').filter((w) => w.id !== 'uebergreifend'),
            kennz: KENNZ_ALT(),
            title: 'Zeigt Methoden dieses Fachbereichs und fachübergreifende Methoden, ohne die dafür ungeeigneten'
          })}
          {zahlFeld({ key: 'maxDauer', label: 'Zeitbudget (min)', min: 0, placeholder: 'verfügbar' })}
          {auswahl({ key: 'raum', label: 'Raum', werte: valuesOf('raumtyp'), title: 'Zeigt Methoden, deren Raumbedarf dieser Raum deckt' })}
          <button
            type="button"
            className="bk-btn kat-weitere-knopf"
            aria-expanded={weitereOffen}
            aria-controls="kat-weitere"
            onClick={() => setWeitereOffen((s) => !s)}
          >
            Weitere Filter{weitereAktiv > 0 ? ` (${weitereAktiv} aktiv)` : ''}
            <svg className="kat-pfeil" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
              <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {f3Filter.lernhandlung && (
          <p className="muted filter-hinweis" data-testid="lernhandlung-hinweis">
            Lernhandlungen stehen an der Methode als Setzung (Pilot) oder als Vorschlag; beides ist ungeprüft. Der Filter
            grenzt hier nur die Liste ein. In der Methodensuche wirken Vorschläge nie als Filter.
          </p>
        )}
        {(f3.loading || f3.error) && (
          <p className="muted filter-hinweis" role="status">
            {f3.loading && 'Die Filter nach FMT 3.0 werden geladen …'}
            {f3.error && 'Die Filter nach FMT 3.0 sind gerade nicht verfügbar.'}
          </p>
        )}

        {/* Further filters, grouped by the six views of FMT 3.0; hidden by CSS while closed, so they stay in the DOM. */}
        <div id="kat-weitere" className="kat-weitere" data-offen={weitereOffen ? '' : undefined}>
          <div className="filter-gruppen kat-gruppen">
            <fieldset className="filter-gruppe">
              {legende('goals_contents')}
              <div className="kat-raster">
                {auswahl({ key: 'lernfunktion', label: 'Lernfunktion', werte: valuesOf('lernfunktion'), kennz: KENNZ_ALT('A1') })}
                {auswahl({ key: 'liefert', label: 'Liefert Lernzustand', werte: valuesOf('lernzustand') })}
              </div>
            </fieldset>

            <fieldset className="filter-gruppe">
              {legende('participants')}
              <div className="kat-raster">
                <fieldset className="kat-kreuze" title="Zeigt nur Methoden, bei denen die Lernenden das nicht brauchen (Schriftbedarf)">
                  <legend className="kat-feld-kopf">Lesen und Schreiben</legend>
                  <label className="kat-kreuz">
                    <input type="checkbox" checked={ohneSchrift.includes('lesen')} onChange={(e) => toggleSchrift('lesen', e.target.checked)} />
                    ohne Lesen
                  </label>
                  <label className="kat-kreuz">
                    <input type="checkbox" checked={ohneSchrift.includes('schreiben')} onChange={(e) => toggleSchrift('schreiben', e.target.checked)} />
                    ohne Schreiben
                  </label>
                </fieldset>
                {zahlFeld({ key: 'gruppe', label: 'Lerngruppe (Personen)', min: 1, placeholder: 'z. B. 28' })}
                {auswahl({ key: 'bildungsstufe', label: 'Bildungsstufe', werte: valuesOf('bildungsstufe') })}
              </div>
            </fieldset>

            <fieldset className="filter-gruppe">
              {legende('activities')}
              <div className="kat-raster">
                {auswahl({ key: 'anleitung', label: 'Anleitungsgrad', werte: valuesOf('anleitung'), kennz: KENNZ_ALT('B1') })}
                {auswahl({ key: 'engagement', label: 'Engagement', werte: valuesOf('engagement'), kennz: KENNZ_ALT('A2') })}
                {auswahl({
                  key: 'reichweite',
                  label: 'Granularität / Reichweite',
                  werte: valuesOf('reichweite').map((w) => ({ id: w.id, label: GRANULARITY_READABLE[w.id] || `${w.label} (${w.id.toUpperCase()})` })),
                  kennz: KENNZ_ALT('in 3.0: F46')
                })}
                {auswahl({ key: 'interaktion', label: 'Interaktionsstruktur', werte: valuesOf('interaktion'), kennz: KENNZ_ALT('C1, in 3.0: F18') })}
                <label className="kat-kreuz kat-kreuz--allein">
                  <input type="checkbox" checked={Boolean(filters.ohneKI)} onChange={(e) => setFilter('ohneKI', e.target.checked)} />
                  Ohne KI-Bausteine
                </label>
              </div>
            </fieldset>

            <fieldset className="filter-gruppe">
              {legende('resources')}
              <div className="kat-raster">
                {auswahl({ key: 'raumbedarf', label: 'Braucht im Raum', werte: valuesOf('raumbedarf'), title: 'Zeigt Methoden, die diese Raumeigenschaft brauchen' })}
                {auswahl({ key: 'ohneRaumbedarf', label: 'Ohne Bedarf an', werte: valuesOf('raumbedarf'), title: 'Lässt Methoden weg, die diese Raumeigenschaft brauchen' })}
                {auswahl({ key: 'maxTechnik', label: 'Technik höchstens', werte: valuesOf('technikbedarf') })}
              </div>
            </fieldset>

            <fieldset className="filter-gruppe">
              {legende('time')}
              <div className="kat-raster">
                {zahlFeld({ key: 'termine', label: 'Termine verfügbar', min: 1, placeholder: 'z. B. 1', title: 'Lässt Methoden weg, die mehr Termine brauchen (termineMin)' })}
                {auswahl({ key: 'raumzeit', label: 'Raum-Zeit-Modus', werte: valuesOf('raumzeit'), kennz: KENNZ_ALT('C3, in 3.0: F26, F27') })}
              </div>
            </fieldset>

            <fieldset className="filter-gruppe">
              <legend>
                Stand und Belege <span className="muted">Kuration, Evidenz</span>
              </legend>
              <div className="kat-raster">
                {auswahl({
                  key: 'stand3',
                  label: 'Stand in FMT 3.0',
                  leer: 'alle',
                  werte: (['pilot', 'vorschlag', 'nein'] as const).map((s) => ({ id: s, label: STAND3_LABEL[s] })),
                  title: 'Suchfähigkeit in der Methodendatenbank 3.0',
                  disabled: !f3.fmt3
                })}
                {auswahl({
                  key: 'minEvidenz',
                  label: 'Evidenz mindestens',
                  werte: [
                    { id: 'A', label: 'Grad A (mehrere Synthesen)' },
                    { id: 'B', label: 'Grad B oder besser' },
                    { id: 'C', label: 'Grad C oder besser' }
                  ],
                  kennz: KENNZ_UNGEPRUEFT
                })}
                {auswahl({
                  key: 'status',
                  label: 'Redaktionsstatus',
                  leer: 'alle',
                  werte: [
                    { id: 'kuratiert', label: `Kuratiert (${bundle.bausteine.filter((b) => b.status === 'kuratiert').length} Kernmethoden)` },
                    { id: 'entwurf', label: `Ersterfassung (${bundle.bausteine.filter((b) => b.status !== 'kuratiert').length} Einträge)` }
                  ]
                })}
              </div>
            </fieldset>
          </div>
          <p className="kat-fussnote">
            <span className="kat-kennz" aria-hidden="true">2.1</span> Klassifikation (Altwerte FMT 2.1); FMT 3.0 führt sie als Interpretation (F47),
            nicht als Bedingung der Methodensuche. <span className="kat-kennz" aria-hidden="true">3.0</span> Aussage nach FMT 3.0, ungeprüft.
          </p>
        </div>
      </section>

      <div className="bk kat-ergebniskopf">
        <div className="kat-aktiv">
          {aktiv.length > 0 && (
            <>
              <span className="kat-aktiv-titel" id="kat-aktiv-titel">
                Aktive Filter
              </span>
              <ul className="kat-aktiv-liste" ref={aktivRef} aria-labelledby="kat-aktiv-titel">
                {aktiv.map((a, i) => (
                  <li key={a.key}>
                    <button type="button" className="kat-chip kat-chip--weg" aria-label={`${a.text} entfernen`} onClick={() => entferne(i, a.weg)}>
                      {a.text}
                      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                        <path d="m4.5 4.5 7 7m0-7-7 7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div className="kat-ansicht" role="group" aria-label="Ansicht der Treffer">
          <button type="button" className="bk-btn bk-btn--klein" aria-pressed={viewMode === 'cards'} onClick={() => setViewMode('cards')}>
            Karten
          </button>
          <button type="button" className="bk-btn bk-btn--klein" aria-pressed={viewMode === 'table'} onClick={() => setViewMode('table')}>
            Tabelle
          </button>
        </div>
        <details className="kat-legende">
          <summary>Legende der Karten: Granularität, Lenkungsfarben und Ablaufvorschau</summary>
          <div className="kat-legende-inhalt">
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
      </div>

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
