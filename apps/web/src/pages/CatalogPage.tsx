import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { suchkern, gruppenspanne, istHilfe, type EvidenceGrade, type SearchCriteria } from '@fmt/core';
import { useCatalog } from '../data/CatalogContext.js';
import { MethodPictogram } from '../components/MethodPictogram.js';
import { MethodCardDiagram } from '../components/MethodCardDiagram.js';
import { EvidenceBadge } from '../components/EvidenceBadge.js';
import { AnsatzLeiste } from '../components/AnsatzLeiste.js';
import { InfoKnopf } from '../components/InfoKnopf.js';
import { SUCHDATEN_FILTER_SCHLUESSEL, filterAusUrl, filterInUrl } from '../data/katalogFilter.js';
import { useMerkliste } from '../data/merkliste.js';
import { useSuchdaten } from '../data/SuchdatenContext.js';
import { SuchkernBestand } from '../components/suchkern/SuchkernBestand.js';
import { STAND3_LABEL, lernhandlungText, passtZuSuchkernFilter } from '../components/suchkern/suchkernAnsicht.js';
import { ArtKopf } from '../components/ArtKopf.js';
import { useKatalogArt } from '../data/useKatalogArten.js';
import type { ArtId } from '../data/katalogArten.js';
import '../styles/katalog.css';
import '../styles/kacheln.css';
import { Clock, Users } from 'lucide-react';

/** Filter groups by W-field: label and question of the W-field (data/vocab.json → wfelder). */
const FILTER_GRUPPEN: Record<string, { label: string; frage: string }> = {
  lernziele: { label: 'Lernziele und Lerninhalte', frage: 'Wozu und was wird gelernt?' },
  lernende: { label: 'Lernende', frage: 'Wer lernt?' },
  methode: { label: 'Lehr- und Lernmethode, Lernbegleitung', frage: 'Wie und mit wem wird gelernt?' },
  lernumgebung: { label: 'Lernumgebung und Medien', frage: 'Wo und womit wird gelernt?' },
  zeit: { label: 'Zeit', frage: 'Wann und wie lange?' }
};

/**
 * Small mark next to a filter: which data it reads. Short text on screen, the full text for screen readers (no title:
 * a tooltip is out of reach on keyboard and touch); the panel note explains the marks once. The field names the mark
 * with aria-describedby.
 */
function Kennz({ id, kurz, lang }: { id: string; kurz: string; lang: string }) {
  return (
    <span className="kat-kennz" id={id}>
      <span aria-hidden="true">{kurz}</span>
      <span className="sr-only">{lang}</span>
    </span>
  );
}

/**
 * Lernstand nach der Methode (Nachbedingung, Filter „liefert“). Das Gegenstück wäre die Voraussetzung (Lernstand davor);
 * dafür hat der Katalog keinen Filter.
 */
/** Erklärung des Fachbereichsfilters (früher nur als title am Feld). */
export const FACHBEREICH_INFO =
  'Zeigt Methoden dieses Fachbereichs und fachübergreifende Methoden; Methoden, die für den Fachbereich ausgeschlossen sind, fallen weg.';

export const ERGEBNIS_LABEL = 'Ergebnis (Lernstand danach)';
export const ERGEBNIS_INFO =
  'Der Lernstand, den die Methode nach ihrer Beschreibung hinterlässt; das Gegenstück ist die Voraussetzung, also der Lernstand davor.';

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

/** Filter der Typisierung (Vorschlag einer KI); sie wirken erst, wenn die Suchdaten geladen sind. */
const TYP_SCHLUESSEL = ['klasse', 'zweck', 'ebene'];

/**
 * Die Filter aus den Suchdaten zu einer Filterauswahl: Lernhandlung und Stand, dazu die Typisierung. Von der
 * Typisierung zählen nur bekannte Werte; solange sie nicht geladen ist oder bei einem unbekannten Wert (alter Link,
 * Tippfehler) wirkt der Filter nicht.
 */
function suchdatenFilter(f: SearchCriteria, typDaten: suchkern.TypisierungDaten | undefined) {
  const text = (k: string) => (typeof f[k] === 'string' ? (f[k] as string) : undefined);
  const typGueltig = (feld: suchkern.TypFilterFeld) => {
    const w = text(feld);
    return w && suchkern.typWerte(typDaten, feld).some((b) => b.id === w) ? w : undefined;
  };
  const lh = { lernhandlung: text('lernhandlung'), stand3: text('stand3') };
  const typ: suchkern.TypFilter = { klasse: typGueltig('klasse'), zweck: typGueltig('zweck'), ebene: typGueltig('ebene') };
  return { lh, typ };
}

export interface CatalogPageProps {
  /** Feste Filter der Art (etwa nur Hilfen): Sie gelten immer, ihr Bedienelement fehlt, und sie stehen nicht in der Adresse. */
  voreinstellung?: Partial<Record<string, string>>;
  /** Die Katalog-Art, deren Kopf die Seite zeigt. */
  art?: ArtId;
}

export function CatalogPage({ voreinstellung, art = 'methoden' }: CatalogPageProps = {}) {
  const artDaten = useKatalogArt(art);
  const {
    bundle,
    search,
    loading,
    error,
    labelOf,
    valuesOf,
    queueBlockForPlanner
  } = useCatalog();
  const navigate = useNavigate();
  const merkliste = useMerkliste();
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
  // Every filter lives in the URL, so a shared link shows the same hits (criteria of the core search). Preset filters
  // of the art stay out of the URL and win over the same key in it.
  const vor = useMemo(() => Object.fromEntries(Object.entries(voreinstellung ?? {}).filter(([, v]) => v)) as Record<string, string>, [voreinstellung]);
  const istVor = (key: string) => key in vor;
  const urlFilter = useMemo(() => {
    const f = filterAusUrl(searchParams);
    for (const k of Object.keys(vor)) delete f[k];
    return f;
  }, [searchParams, vor]);
  const filters = useMemo(() => ({ ...urlFilter, ...vor }) as SearchCriteria, [urlFilter, vor]);

  // Voreingestellte Schlüssel gehören nicht in die Adresse: Beim Öffnen fliegen sie mit replace heraus.
  useEffect(() => {
    const schluessel = Object.keys(vor);
    if (!schluessel.some((k) => searchParams.has(k))) return;
    const next = new URLSearchParams(searchParams);
    for (const k of schluessel) next.delete(k);
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vor]);

  const setFilter = (key: string, val: unknown) => {
    const next: Record<string, unknown> = { ...urlFilter };
    if (val === '' || val === false || val == null || (Array.isArray(val) && !val.length)) delete next[key];
    else next[key] = val;
    setSearchParams(filterInUrl(next as SearchCriteria), { replace: true });
  };

  // Learners who cannot read or cannot write yet: the core leaves out methods that ask for it (ohneSchrift).
  const ohneSchrift = Array.isArray(filters.ohneSchrift) ? (filters.ohneSchrift as string[]) : [];
  const toggleSchrift = (was: 'lesen' | 'schreiben', an: boolean) =>
    setFilter('ohneSchrift', (['lesen', 'schreiben'] as const).filter((x) => (x === was ? an : ohneSchrift.includes(x))));

  // Filters on the statements of the profiles (learning action, its state); the rest goes to the core search.
  const f3 = useSuchdaten();
  // Typisierung: nur bekannte Werte filtern. Solange sie nicht geladen ist oder bei einem unbekannten Wert (alter
  // Link, Tippfehler) wirkt der Filter nicht; der Chip sagt das.
  const typDaten = f3.suchkern?.typisierung;
  const { lh: f3Filter, typ: typFilter } = suchdatenFilter(filters, typDaten);
  /** Treffer zu einer Filterauswahl: Kernsuche, dann Lernhandlung und Typisierung aus den Suchdaten. */
  const treffe = useCallback((f: SearchCriteria) => {
    if (!search) return [];
    const kern: Record<string, unknown> = { ...f };
    for (const k of SUCHDATEN_FILTER_SCHLUESSEL) delete kern[k];
    const treffer = search.suche(kern as SearchCriteria);
    if (!f3.suchkern) return treffer;
    const { lh, typ } = suchdatenFilter(f, typDaten);
    return treffer.filter((b) => passtZuSuchkernFilter(f3.methode(b.kennung), lh) && suchkern.passtZuTypFilter(typDaten?.methoden[b.kennung], typ));
  }, [search, f3, typDaten]);
  const hits = useMemo(() => treffe(filters), [treffe, filters]);
  // Bestand der Art: alle Einträge, bei einer Voreinstellung nur die voreingestellten.
  const basis = useMemo(() => (Object.keys(vor).length ? treffe(vor as SearchCriteria).length : bundle?.bausteine.length ?? 0), [treffe, vor, bundle]);
  // Eine voreingestellte Typisierung wirkt erst mit den Suchdaten; bis dahin zeigt die Seite keine Treffer.
  const wartetAufTyp = TYP_SCHLUESSEL.some(istVor) && !typDaten;
  // Typisierung (Vorschlag einer KI): Werte der drei Filter mit Anzahl der Methoden.
  const typ = f3.suchkern?.typisierung;
  const typWerte = (feld: suchkern.TypFilterFeld): Wert[] => {
    const z = suchkern.typAnzahlen(Object.values(typ?.methoden ?? {}), feld);
    return suchkern.typWerte(typ, feld).map((b) => ({ id: b.id, label: `${b.pref_label_de} (${z.get(b.id) ?? 0})` }));
  };
  const actions = f3.suchkern?.vokabulare.find((v) => v.id === 'actions')?.terms ?? [];
  const handlungZahl = useMemo(() => {
    const z = new Map<string, number>();
    for (const m of f3.suchkern?.methoden ?? []) for (const a of new Set(m.merkmale.filter((x) => x.merkmal === 'F03').map((x) => String(x.wert)))) z.set(a, (z.get(a) ?? 0) + 1);
    return z;
  }, [f3.suchkern]);
  // Learning actions of a method for card and table: setting or proposal, both unreviewed.
  const lhText = (kennung: string) => {
    const m = f3.methode(kennung);
    return m && f3.suchkern ? lernhandlungText(m, f3.suchkern) : null;
  };
  const lernhandlungZeile = (kennung: string) => {
    const m = f3.methode(kennung);
    const lh = m ? suchkern.lernhandlungen(m) : [];
    if (!m || !f3.suchkern || !lh.length) return <div className="method-card-lh">{' '}</div>;
    // Ohne Setzung im Pilot ist die Lernhandlung nur Vorschlag oder vorläufig (KI-Kuration, nicht fachlich geprüft).
    const vorlaeufig = lh.every((l) => l.status !== 'setzung');
    return (
      <div className="method-card-lh" title={`Lernhandlung: ${lhText(kennung)}`}>
        <strong>{vorlaeufig ? 'Lernhandlung (vorläufig):' : 'Lernhandlung:'}</strong> {lh.map((l) => suchkern.begriffLabel(l.handlung, f3.suchkern!)).join(', ')}
      </div>
    );
  };
  const legende = (id: string) => (
    <legend>
      {FILTER_GRUPPEN[id].label} <span className="muted">{FILTER_GRUPPEN[id].frage}</span>
    </legend>
  );
  const resetFilters = () => setSearchParams(new URLSearchParams(), { replace: true });

  // Field helpers (plain functions, not components, so a field keeps its focus across renders).
  const feldKopf = (id: string, label: string, kennz?: [string, string], info?: string) => (
    <span className="kat-feld-kopf">
      <label htmlFor={id}>{label}</label>
      {kennz && <Kennz id={`${id}-kennz`} kurz={kennz[0]} lang={kennz[1]} />}
      {info && <InfoKnopf thema={label}>{info}</InfoKnopf>}
    </span>
  );
  const auswahl = (o: { key: string; label: string; werte: Wert[]; leer?: string; kennz?: [string, string]; info?: string; disabled?: boolean }) => {
    if (istVor(o.key)) return null;
    const id = `kat-${o.key}`;
    return (
      <div className="kat-feld">
        {feldKopf(id, o.label, o.kennz, o.info)}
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
  const zahlFeld = (o: { key: string; label: string; min: number; placeholder: string; info?: string }) => {
    if (istVor(o.key)) return null;
    const id = `kat-${o.key}`;
    const v = filters[o.key];
    return (
      <div className="kat-feld">
        {feldKopf(id, o.label, undefined, o.info)}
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
  if (wartetAufTyp)
    return (
      <div className="page-section">
        <ArtKopf art={artDaten} />
        <p role={f3.error ? 'alert' : 'status'}>{f3.error ? 'Diese Auswahl ist gerade nicht verfügbar.' : 'Lade die Einträge …'}</p>
      </div>
    );

  const ansatzValues = valuesOf('ansatz');
  const activeAnsatz = typeof filters.ansatz === 'string' ? filters.ansatz : '';
  const activeArt = filters.eintragsart || '';
  const hilfenAnzahl = bundle.bausteine.filter(istHilfe).length;
  const HILFE_TITEL = 'Eine Hilfe stützt Lernende innerhalb einer Methode; du ordnest sie in Schritt 3 des Baukastens den Phasen zu.';

  // Active filters as removable chips above the hits (the search text stands in its own field).
  const aktiv: Array<{ key: string; text: string; weg: () => void }> = [];
  const nimm = (key: string, text: string, weg = () => setFilter(key, '')) => {
    if (!istVor(key)) aktiv.push({ key: `${key}:${text}`, text, weg });
  };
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
  wahl('liefert', ERGEBNIS_LABEL, 'lernzustand');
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
  for (const [k, name] of [['klasse', 'Art'], ['zweck', 'Einsatzzweck'], ['ebene', 'Handlungsebene']] as const)
    if (typeof filters[k] === 'string')
      nimm(
        k,
        typFilter[k]
          ? `${name} (KI-Vorschlag): ${suchkern.typLabel(typ, filters[k] as string)}`
          : typ
            ? `${name}: ${filters[k]} (unbekannt, ohne Wirkung)`
            : `${name}: ${filters[k]}`
      );
  if (typeof filters.stand3 === 'string') nimm('stand3', `Stand: ${STAND3_LABEL[filters.stand3 as keyof typeof STAND3_LABEL] ?? filters.stand3}`);
  if (typeof filters.minEvidenz === 'string') nimm('minEvidenz', filters.minEvidenz === 'A' ? 'Evidenz: Grad A' : `Evidenz: Grad ${filters.minEvidenz} oder besser`);
  if (typeof filters.status === 'string') nimm('status', filters.status === 'kuratiert' ? 'Kuratiert' : 'Ersterfassung');

  const filterAnzahl = Object.keys(urlFilter).length;
  const weitereAktiv = Object.keys(urlFilter).filter((k) => !HAUPTFILTER.has(k)).length;

  const entferne = (i: number, weg: () => void) => {
    fokusNach.current = i;
    weg();
  };

  const addToPlanner = (kennung: string) => {
    queueBlockForPlanner(kennung);
    navigate('/');
  };

  return (
    <div className="page-section kat">
      <div className="kat-kopf">
        <div>
          <ArtKopf art={artDaten} />
          {!Object.keys(vor).length && (
            <>
              <p className="muted kat-lead">
                {bundle.bausteine.length - hilfenAnzahl} Unterrichtsmethoden und {hilfenAnzahl} Hilfen für Bildung im deutschsprachigen Raum – beschrieben
                in Facetten nach W-Feldern, verknüpfbar über Lernzustände und maschinenlesbar unter CC BY 4.0 (Jan Schachtschabel).
              </p>
              {f3.suchkern && <SuchkernBestand data={f3.suchkern} />}
            </>
          )}
        </div>
        <div className="kat-kopf-aktionen">
          <Link to="/" className="btn btn-primary">
            Szenario im Baukasten planen
          </Link>
          <Link to="/systematik" className="btn">
            Systematik
          </Link>
        </div>
      </div>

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
              <strong className="bk-num">{hits.length}</strong> von {basis} Einträgen
            </p>
            <button type="button" className="bk-btn bk-btn--klein" onClick={resetFilters} disabled={!filterAnzahl}>
              Filter zurücksetzen
            </button>
          </div>
        </div>

        {/* Methods carry a phase, helps support learners inside a method */}
        <div className="kat-artzeile">
          {!istVor('eintragsart') && (
            <div className="kat-artkopf">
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
                  <button type="button" aria-pressed={activeArt === 'hilfe'} onClick={() => setFilter('eintragsart', activeArt === 'hilfe' ? '' : 'hilfe')}>
                    Hilfen <span className="kat-anzahl">({hilfenAnzahl})</span>
                  </button>
                </li>
              </ul>
              <InfoKnopf thema="Hilfen" rechts>
                {HILFE_TITEL}
              </InfoKnopf>
            </div>
          )}
          <div className="kat-ansatzzeile">
            <span className="kat-ansatz-titel" aria-hidden="true">
              Ansatz
            </span>
            <AnsatzLeiste werte={ansatzValues} aktiv={activeAnsatz} onWahl={(id) => setFilter('ansatz', id)} />
          </div>
        </div>

        <div className="kat-hauptfilter">
          {auswahl({
            key: 'lernhandlung',
            label: 'Lernhandlung',
            werte: actions.map((t) => ({ id: t.id, label: `${t.pref_label_de} (${handlungZahl.get(t.id) ?? 0})` })),
            kennz: KENNZ_UNGEPRUEFT,
            info: 'Lernhandlung: an der Methode als Setzung im Pilot oder als Vorschlag, beides ungeprüft. In der Methodensuche des Baukastens wirken Vorschläge nie als Filter.',
            disabled: !f3.suchkern
          })}
          {auswahl({
            key: 'fuerFachbereich',
            label: 'Fachbereich',
            leer: 'alle',
            werte: valuesOf('fachbereich').filter((w) => w.id !== 'uebergreifend'),
            info: FACHBEREICH_INFO
          })}
          {zahlFeld({ key: 'maxDauer', label: 'Zeitbudget (min)', min: 0, placeholder: 'verfügbar' })}
          {auswahl({ key: 'raum', label: 'Raum', werte: valuesOf('raumtyp'), info: 'Zeigt Methoden, deren Raumbedarf dieser Raum deckt.' })}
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
            Der Filter grenzt nur diese Liste ein; Setzung (Pilot) und Vorschlag sind beide ungeprüft.
          </p>
        )}
        {(f3.loading || f3.error) && (
          <p className="muted filter-hinweis" role="status">
            {f3.loading && 'Die Filter zur Lernhandlung werden geladen …'}
            {f3.error && 'Die Filter zur Lernhandlung sind gerade nicht verfügbar.'}
          </p>
        )}

        {/* Further filters, grouped by W-fields; hidden by CSS while closed, so they stay in the DOM. */}
        <div id="kat-weitere" className="kat-weitere" data-offen={weitereOffen ? '' : undefined}>
          <div className="filter-gruppen kat-gruppen">
            {typ && (
              <fieldset className="filter-gruppe" data-testid="typ-filter">
                <legend>
                  Art und Einsatzzweck <span className="muted">Vorschlag einer KI, ungeprüft</span>
                </legend>
                <div className="kat-raster">
                  {auswahl({
                    key: 'klasse',
                    label: 'Art',
                    werte: typWerte('klasse'),
                    kennz: KENNZ_UNGEPRUEFT,
                    info: 'Methode: die Schritte legen fest, was alle tun. Ablaufgerüst: gibt Phasen vor, in die andere Methoden eingesetzt werden.'
                  })}
                  {auswahl({
                    key: 'zweck',
                    label: 'Einsatzzweck',
                    werte: typWerte('zweck'),
                    kennz: KENNZ_UNGEPRUEFT,
                    info: 'Eine Methode hat ein bis drei Einsatzzwecke. Der Filter trifft jeden davon, nicht nur den ersten.'
                  })}
                  {auswahl({ key: 'ebene', label: 'Handlungsebene', werte: typWerte('ebene'), kennz: KENNZ_UNGEPRUEFT, info: 'Wie groß die Methode ist: von der Aufgabe bis zur Unterrichtsreihe.' })}
                </div>
              </fieldset>
            )}
            <fieldset className="filter-gruppe">
              {legende('lernziele')}
              <div className="kat-raster">
                {auswahl({ key: 'lernfunktion', label: 'Lernfunktion', werte: valuesOf('lernfunktion') })}
                {auswahl({ key: 'liefert', label: ERGEBNIS_LABEL, werte: valuesOf('lernzustand'), info: ERGEBNIS_INFO })}
              </div>
            </fieldset>

            <fieldset className="filter-gruppe">
              {legende('lernende')}
              <div className="kat-raster">
                <fieldset className="kat-kreuze">
                  <legend className="kat-feld-kopf">
                    Lesen und Schreiben
                    <InfoKnopf thema="Lesen und Schreiben">Zeigt nur Methoden, bei denen die Lernenden das nicht brauchen (Schriftbedarf).</InfoKnopf>
                  </legend>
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
              {legende('methode')}
              <div className="kat-raster">
                {auswahl({ key: 'anleitung', label: 'Anleitungsgrad', werte: valuesOf('anleitung') })}
                {auswahl({ key: 'engagement', label: 'Engagement', werte: valuesOf('engagement') })}
                {auswahl({
                  key: 'reichweite',
                  label: 'Granularität / Reichweite',
                  werte: valuesOf('reichweite').map((w) => ({ id: w.id, label: GRANULARITY_READABLE[w.id] || `${w.label} (${w.id.toUpperCase()})` }))
                })}
                {auswahl({ key: 'interaktion', label: 'Interaktionsstruktur', werte: valuesOf('interaktion') })}
                <label className="kat-kreuz kat-kreuz--allein">
                  <input type="checkbox" checked={Boolean(filters.ohneKI)} onChange={(e) => setFilter('ohneKI', e.target.checked)} />
                  Ohne KI-Bausteine
                </label>
              </div>
            </fieldset>

            <fieldset className="filter-gruppe">
              {legende('lernumgebung')}
              <div className="kat-raster">
                {auswahl({ key: 'raumbedarf', label: 'Braucht im Raum', werte: valuesOf('raumbedarf'), info: 'Zeigt Methoden, die diese Raumeigenschaft brauchen.' })}
                {auswahl({ key: 'ohneRaumbedarf', label: 'Ohne Bedarf an', werte: valuesOf('raumbedarf'), info: 'Lässt Methoden weg, die diese Raumeigenschaft brauchen.' })}
                {auswahl({ key: 'maxTechnik', label: 'Technik höchstens', werte: valuesOf('technikbedarf') })}
              </div>
            </fieldset>

            <fieldset className="filter-gruppe">
              {legende('zeit')}
              <div className="kat-raster">
                {zahlFeld({ key: 'termine', label: 'Termine verfügbar', min: 1, placeholder: 'z. B. 1', info: 'Lässt Methoden weg, die mehr Termine brauchen, als du angibst.' })}
                {auswahl({ key: 'raumzeit', label: 'Raum-Zeit-Modus', werte: valuesOf('raumzeit') })}
              </div>
            </fieldset>

            <fieldset className="filter-gruppe">
              <legend>
                Stand und Belege <span className="muted">Kuration, Evidenz</span>
              </legend>
              <div className="kat-raster">
                {auswahl({
                  key: 'stand3',
                  label: 'Stand der Lernhandlung',
                  leer: 'alle',
                  werte: suchkern.SUCHSTAENDE.map((s) => ({ id: s, label: STAND3_LABEL[s] })),
                  info: 'Stand der Lernhandlung an der Methode: gesetzt (Pilot), vorläufig (von einer KI geprüft), nur als Vorschlag, bekannt ohne oder keine Lernhandlung.',
                  disabled: !f3.suchkern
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
            <span className="kat-kennz" aria-hidden="true">ungeprüft</span> Angabe an der Methode, fachlich noch nicht geprüft.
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
              <strong>Lenkungsfarbe:</strong> <span style={{ color: 'var(--dA)', fontWeight: 600 }}>■ explizit</span> ·{' '}
              <span style={{ color: 'var(--dC)', fontWeight: 600 }}>■ geleitet</span> ·{' '}
              <span style={{ color: 'var(--dB)', fontWeight: 600 }}>■ offen</span> ·{' '}
              <span style={{ color: 'var(--dD)', fontWeight: 600 }}>■ offen → explizit</span>
            </span>
            <span>
              <strong>Kreise:</strong> Schritte der Methode, umrandet in der Lenkungsfarbe; gestrichelt: Rahmenmethode mit Plätzen für andere Methoden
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
              <article key={b.kennung} className="card method-card kachel">
                <div className="method-card-head">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <MethodPictogram type={b.piktogramm} />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className="range-badge">
                          {GRANULARITY_READABLE[b.reichweite] || b.reichweite.toUpperCase()}
                        </span>
                        {istHilfe(b) && (
                          <span className="status-badge">Hilfe</span>
                        )}
                        {b.komposit && <span className="status-badge">Container</span>}
                        {b.ki && <span className="status-badge">KI</span>}
                        <span className={`status-badge ${b.status === 'kuratiert' ? 'status-kuratiert' : ''}`}>
                          {b.status === 'kuratiert' ? 'Kuratiert' : 'Ersterfassung'}
                        </span>
                      </div>
                    </div>
                  </div>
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
                      <Clock className="ikon" size={14} strokeWidth={1.5} />
                      {b.dauerMin}–{b.dauerMax} min
                    </span>
                    <span>
                      <Users className="ikon" size={14} strokeWidth={1.5} />
                      {gruppenspanne(b)}
                    </span>
                    <EvidenceBadge grade={grade} />
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-sm merken"
                      aria-pressed={merkliste.kennungen.includes(b.kennung)}
                      onClick={() => merkliste.umschalten(b.kennung)}
                    >
                      {merkliste.kennungen.includes(b.kennung) ? 'Gemerkt' : 'Merken'}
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
                <th>{ERGEBNIS_LABEL}</th>
                <th>Lernhandlung (ungeprüft)</th>
                <th>Evidenz</th>
                <th>Aktion</th>
              </tr>
            </thead>
            <tbody>
              {hits.map((b) => (
                <tr key={b.kennung}>
                  <td>
                    <Link to={`/methoden/${b.kennung}`} style={{ fontWeight: 600 }} data-katalogtext>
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
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-sm merken"
                        aria-pressed={merkliste.kennungen.includes(b.kennung)}
                        onClick={() => merkliste.umschalten(b.kennung)}
                      >
                        {merkliste.kennungen.includes(b.kennung) ? 'Gemerkt' : 'Merken'}
                      </button>
                      {istHilfe(b) ? (
                        <span className="muted">Hilfe</span>
                      ) : (
                        <button type="button" className="btn btn-sm" onClick={() => addToPlanner(b.kennung)}>
                          + Baukasten
                        </button>
                      )}
                    </div>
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
