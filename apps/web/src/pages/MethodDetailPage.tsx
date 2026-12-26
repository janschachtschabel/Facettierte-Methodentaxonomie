import { Klappe, Sprungleiste } from '../components/Klappe.js';
import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { fmt4, gruppenspanne, istHilfe, type FacetMeta } from '@fmt/core';
import { useCatalog } from '../data/CatalogContext.js';
import { useMerkliste } from '../data/merkliste.js';
import { useSuchdaten } from '../data/SuchdatenContext.js';
import { useProfile } from '../data/ProfileContext.js';
import { EigenschaftenNachWFeldern } from '../components/profil/EigenschaftenNachWFeldern.js';
import { Typisierung } from '../components/suchkern/Typisierung.js';
import { MethodPictogram } from '../components/MethodPictogram.js';
import { ControlBars } from '../components/ControlBars.js';
import { InterfaceFlow } from '../components/InterfaceFlow.js';
import { EvidenceBadge } from '../components/EvidenceBadge.js';
import { EintragPruefstandKarte } from '../components/EintragPruefstand.js';
import { ElementMerkmale } from '../components/ElementMerkmale.js';
import { InfoKnopf } from '../components/InfoKnopf.js';
import {
  EvidenzListe,
  SuchkernStand,
  SuchkernZustand,
  KurationOffen,
  HerkunftDerAussagen,
  Vorschlaege22,
  type EvidenzEintrag
} from '../components/suchkern/MethodeSuchkern.js';
import { bedarfNachWFeld } from '../planner/bedarfAnzeige.js';
import { beitragNachWFeld, eignungNachWFeld, einordnungNachWFeld, kettenPlaetze, type RasterZeile } from '../planner/methodeRaster.js';
import { EVIDENZBEZUG_TEXT } from '../planner/evidenz.js';
import { MaterialEntwurfMethode } from '../components/systematik/MaterialEntwurf.js';
import { SchrittAuszeichnung } from '../components/SchrittAuszeichnung.js';

export { EVIDENZBEZUG_TEXT };

/** Aesthetic practice is justified by its own value; no transfer promise (FMT 2.0, Recherche C). */
export const AESTHETIK_EIGENWERT = 'Begründet mit dem Eigenwert; ein Transfer auf andere Leistungen ist nicht belegt (Sala & Gobet 2020).';

/** One table of a W-Raster kind: a row per W-field with its question and the lines of the method. */
function RasterTabelle({ label, zeilen }: { label: string; zeilen: RasterZeile[] }) {
  return (
    <div className="card" style={{ padding: 0 }}>
      <table aria-label={label} style={{ margin: 0 }}>
        <tbody>
          {zeilen.map((row) => (
            <tr key={row.wfeld}>
              <th scope="row" style={{ width: '24%', verticalAlign: 'top' }}>
                {row.name}
                <div className="muted" style={{ fontSize: 13, fontWeight: 400 }}>
                  {row.frage}
                </div>
              </th>
              <td>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {row.zeilen.map((z) => (
                    <li key={z}>{z}</li>
                  ))}
                </ul>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** What a help supports, shown in the head of a help's page (a help has no phase). */
export const HILFE_ERKLAERUNG =
  'Eine Hilfe ist keine eigene Phase und steht in keinem Kettenschritt: Sie stützt Lernende innerhalb einer Methode. Im Baukasten schlägt Schritt 3 sie einer Teilgruppe vor, wenn die Tabelle „Tausch oder Hilfe“ für deren Merkmal eine Hilfe vorsieht; dort ordnest du sie der Phase zu.';

/** Klartext des Redaktionsstatus (früher nur als title an der Marke). */
export const REDAKTIONSSTATUS_INFO =
  'Redaktionsstatus des Bausteins: „Kuratiert“ oder „Ersterfassung“. Er sagt nichts über eine fachliche Prüfung der Angaben.';
/** Was die Farben der Marken unter der Kurzbeschreibung bedeuten (früher je Marke als title). */
export const MARKEN_INFO = 'Lila: didaktischer Ansatz. Blau: Lernfunktion. Grau mit Rand: Fachbereich.';

export function MethodDetailPage() {
  const { kennung } = useParams();
  const navigate = useNavigate();
  const { bundle, blocksById, search, labelOf, queueBlockForPlanner } = useCatalog();
  const merkliste = useMerkliste();
  const f3 = useSuchdaten();
  const profile = useProfile();
  const [copied, setCopied] = useState(false);

  if (!bundle || !search) return <div className="page-section">Lade…</div>;
  const b = kennung ? blocksById.get(kennung) : undefined;
  // An old link to a merged or renamed method leads to the current page.
  if (b && kennung && b.kennung !== kennung) return <Navigate to={`/methoden/${encodeURIComponent(b.kennung)}`} replace />;
  if (!b) {
    return (
      <div className="page-section">
        <h1>Methode nicht gefunden</h1>
        <p>Der Baustein „{kennung}“ existiert nicht im Katalog.</p>
        <Link to="/katalog/methoden" className="btn">
          ← Zurück zum Katalog
        </Link>
      </div>
    );
  }

  const m3 = f3.methode(b.kennung);
  const profileAnzeige = profile.anzeige(b.kennung);
  const beitrag = beitragNachWFeld(b, bundle, labelOf);
  const eignung = eignungNachWFeld(b, bundle, labelOf);
  const einordnung = einordnungNachWFeld(b, bundle, labelOf);
  const plaetze = kettenPlaetze(b, bundle, labelOf);
  const grade = search.bestGrade(b);

  // Evidence: the 3.0 entries (with proposed direction) when loaded, else those of 2.1; reference and counter-position
  // exist only in 2.1 and are joined by the finding's text.
  const alt21 = new Map((b.evidenz || []).map((e) => [e.befund, e]));
  const zu21 = (befund: string) => {
    const e = alt21.get(befund);
    return { bezug: e?.evidenzBezug ? EVIDENZBEZUG_TEXT[e.evidenzBezug] : undefined, umstritten: e?.umstritten };
  };
  const evidenz: EvidenzEintrag[] = m3
    ? m3.evidenz.map((e) => ({ grad: e.grad, befund: e.befund, geltung: e.geltung, quelle: e.quelle, richtung_vorschlag: e.richtung_vorschlag, ...zu21(e.befund) }))
    : (b.evidenz || []).map((e) => ({ grad: e.grad, befund: e.befund, geltung: e.geltung, quelle: e.quelle, ...zu21(e.befund) }));

  const renderFacetVal = (f: FacetMeta) => {
    const val = b[f.feld];
    if (f.feld === 'steuerung' && b.steuerung) {
      return ['organisation', 'lernweg', 'inhalt', 'sozial', 'bewertung']
        .map((d) => `${labelOf('steuerungsdimension', d)}: ${labelOf('steuerungstraeger', b.steuerung![d] || 'lehrkraft')}`)
        .join(' · ');
    }
    if (Array.isArray(val) && val.length) {
      return val.map((c) => labelOf(f.schema, String(c))).join(', ');
    }
    return '–';
  };

  const begriff = (code: string): string | undefined => {
    for (const v of f3.suchkern?.vokabulare ?? []) {
      const t = v.terms.find((x) => x.id === code);
      if (t) return t.pref_label_de;
    }
    const l = labelOf('lernfunktion', code);
    return l && l !== code ? l : undefined;
  };
  const ziele: Array<[string, string]> = [
    ['durchfuehrung', 'Durchführung'],
    ...(istHilfe(b) ? [] : ([['anschluss', 'Anschluss']] as Array<[string, string]>)),
    ...(f3.suchkern?.typisierung ? ([['art', 'Art und Einsatzzweck']] as Array<[string, string]>) : []),
    ['eigenschaften', 'Eigenschaften'],
    ['evidenz', 'Evidenz'],
    ['funktionsketten', 'Funktionsketten'],
    ['quellen', 'Quellen']
  ];

  const citation = `${b.name} (FMT-Baustein ${b.kennung}), Jan Schachtschabel, Facettierte Methodentaxonomie v${bundle.version}, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), ${window.location.origin}/baustein/${b.kennung}`;

  const copyCitation = async () => {
    try {
      await navigator.clipboard.writeText(citation);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <div className="page-section">
      <div style={{ marginBottom: 14 }}>
        <Link to="/katalog/methoden" className="btn btn-sm">
          ← Alle Methoden
        </Link>
      </div>

      {/* Kopf: links Name, Kurzbeschreibung, Marken und Aktionen; rechts die Eckdaten, die bei jeder Methode vorkommen. */}
      <div className="methode-kopf">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
            <MethodPictogram type={b.piktogramm} size={40} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="range-badge">
                {b.reichweite.toUpperCase()} {labelOf('reichweite', b.reichweite)}
              </span>
              {istHilfe(b) && <span className="status-badge">Hilfe</span>}
              {b.komposit && <span className="status-badge">Kompositbaustein</span>}
              {b.ki && <span className="status-badge">KI-Beteiligung</span>}
              <EvidenceBadge grade={grade} />
            </div>
          </div>

          <h1 data-katalogtext>{b.name}</h1>
          {b.alternativname.length > 0 && (
            <p className="muted methode-alias">
              Auch bekannt als: <span data-katalogtext>{b.alternativname.join(' · ')}</span>
            </p>
          )}
          <p className="methode-kurz" data-katalogtext>
            {b.kurzbeschreibung}
          </p>

          <ul className="chips" style={{ margin: '10px 0 14px' }}>
            {b.ansatz.map((a) => (
              <li key={a} className="chip chip-d">
                <span className="sr-only">Ansatz: </span>
                {labelOf('ansatz', a)}
              </li>
            ))}
            {b.lernfunktion.map((f) => (
              <li key={f} className="chip chip-a">
                <span className="sr-only">Lernfunktion: </span>
                {labelOf('lernfunktion', f)}
              </li>
            ))}
            {(b.fachbereich || []).map((f) => (
              <li key={`fb-${f}`} className="chip">
                <span className="sr-only">Fachbereich: </span>
                {labelOf('fachbereich', f)}
              </li>
            ))}
            <li className="chip-info">
              <InfoKnopf thema="Marken">{MARKEN_INFO}</InfoKnopf>
            </li>
          </ul>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {istHilfe(b) ? (
              <p className="muted" style={{ margin: 0, maxWidth: 'var(--prosa)' }}>
                Eine Hilfe ist keine eigene Phase. Im Baukasten ordnest du sie in Schritt 3 den Phasen zu.
              </p>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  queueBlockForPlanner(b.kennung);
                  navigate('/');
                }}
              >
                + In den Baukasten übernehmen
              </button>
            )}
            {/* Vergleichen geht über die Merkliste, wie bei den Kacheln im Katalog. */}
            <button
              type="button"
              className="btn merken"
              aria-pressed={merkliste.kennungen.includes(b.kennung)}
              onClick={() => merkliste.umschalten(b.kennung)}
            >
              {merkliste.kennungen.includes(b.kennung) ? 'Gemerkt' : 'Merken'}
            </button>
            <a className="btn" href={`/bausteine/${b.kennung}.jsonld`} target="_blank" rel="noreferrer">
              JSON-LD öffnen
            </a>
          </div>
        </div>

        <aside className="card methode-eckdaten" aria-label="Eckdaten">
          <dl>
            <div>
              <dt>Dauer</dt>
              <dd>
                {b.dauerMin}–{b.dauerMax} min
              </dd>
            </div>
            <div>
              <dt>Vorbereitung</dt>
              <dd>ca. {b.vorbereitungMin} min</dd>
            </div>
            <div>
              <dt>Lerngruppe</dt>
              <dd>{gruppenspanne(b, 'Pers.')}</dd>
            </div>
            <div>
              <dt>Technik</dt>
              <dd>
                {labelOf('technikbedarf', b.technik)}
                {b.internet ? ' + Internet' : ''}
              </dd>
            </div>
          </dl>
        </aside>
      </div>

      <Sprungleiste ziele={ziele} />

      {/* Durchführung über die volle Breite: Ablauf links, Material, Varianten und Hinweis rechts. */}
      <section id="durchfuehrung" className="card methode-durchfuehrung">
        <h2>Durchführung &amp; Praxis</h2>
        <div className="methode-durchfuehrung-raster">
          <div>
            {b.problem && (
              <p>
                <strong>Didaktisches Problem:</strong> <span data-katalogtext>{b.problem}</span>
              </p>
            )}
            <ol className="methode-schritte">
              {b.durchfuehrung.map((step, i) => (
                <li key={i} data-katalogtext>
                  {step}
                </li>
              ))}
            </ol>
          </div>
          <div className="methode-praxis">
            <p>
              <strong>Material:</strong> <span data-katalogtext>{b.material.join(', ')}</span>
            </p>
            {b.variante && b.variante.length > 0 && (
              <p>
                <strong>Varianten:</strong> <span data-katalogtext>{b.variante.join(' · ')}</span>
              </p>
            )}
            {b.hinweis && (
              <p style={{ marginBottom: 0 }}>
                <strong>Hinweis zum Einsatz:</strong> <span data-katalogtext>{b.hinweis}</span>
              </p>
            )}
          </div>
        </div>
        <MaterialEntwurfMethode bundle={bundle} kennung={b.kennung} material={b.material} />
        <SchrittAuszeichnung kennung={b.kennung} labelFunktion={(c) => labelOf('lernfunktion', c)} bundle={bundle} />
      </section>
      {istHilfe(b) && (
        <div className="card methode-hilfe" role="region" aria-label="Was die Hilfe stützt">
          <h3>Was die Hilfe stützt</h3>
          <p>{HILFE_ERKLAERUNG}</p>
          {b.lernfunktion.length > 0 && (
            <p>
              <strong>Stützt Lernende in Phasen mit der Funktion:</strong>{' '}
              {b.lernfunktion.map((f) => labelOf('lernfunktion', f)).join(', ')}
            </p>
          )}
          {b.problem && (
            <p style={{ marginBottom: 0 }}>
              <strong>Wobei sie hilft:</strong> <span data-katalogtext>{b.problem}</span>
            </p>
          )}
        </div>
      )}

      {/* Interface Flow (a help has no phase, so no neighbours) */}
      {!istHilfe(b) && (
        <section id="anschluss" style={{ marginTop: 28 }}>
          <h2>Schnittstelle &amp; Anschlussfähigkeit</h2>
          {/* On narrow screens the flow scrolls sideways instead of widening the page. */}
          <div className="scroll" style={{ marginTop: 0 }}>
            <InterfaceFlow baustein={b} allBlocks={bundle.bausteine} labelOf={labelOf} />
          </div>
        </section>
      )}

      {/* Typisierung der Planungsinstrumente 3.2.9: Art, Einsatzzweck, Handlungsebene (Vorschlag) */}
      {f3.suchkern?.typisierung && (
        <section id="art" style={{ marginTop: 28 }} data-suchkern-bereich>
          <h2>Art und Einsatzzweck</h2>
          <Typisierung daten={f3.suchkern.typisierung} kennung={b.kennung} begriff={begriff} />
        </section>
      )}

      {/* The properties of the method by the W-fields of the profile; curation details stay below (Jan, 2026-12-03) */}
      <section id="eigenschaften" style={{ marginTop: 28 }} className="methode-eigenschaften">
        <h2>Eigenschaften der Methode</h2>
        <p className="muted suchkern-intro">
          Geordnet nach den Fragen der Planung. „Bedingung“ heißt: Das muss gegeben sein, damit die Methode geht. Vorschläge
          sind noch ungeprüft und filtern nie.
        </p>
        {profileAnzeige ? (
          <EigenschaftenNachWFeldern anzeige={profileAnzeige} />
        ) : profile.loading ? (
          <p className="muted">Die Eigenschaften werden geladen …</p>
        ) : (
          <p className="muted">{profile.error ?? 'Zu dieser Methode sind keine Eigenschaften erfasst.'}</p>
        )}
      </section>

      {/* Features set by language models (data/elementmerkmale.json); facets shown above are left out. */}
      {!profile.loading && <ElementMerkmale id="merkmale" element={`methode:${b.kennung}`} ohneFacetten={new Set(profileAnzeige?.felder.flatMap((f) => f.eintraege.map((e) => e.facette)))} />}

      {/* Evidence as catalogue statements (replaces Q4) */}
      <section id="evidenz" style={{ marginTop: 28 }} data-suchkern-bereich>
        <h2>Evidenz (ungeprüft)</h2>
        <p className="muted suchkern-intro">
          Befunde, Geltung und Quelle, wie der Katalog sie führt (ungeprüfte Angaben).{' '}
          {f3.suchkern?.uiTexte.zusagegrenzen.lernwirksamkeit ?? 'Keine Aussage über Lernwirksamkeit.'}
        </p>
        <EvidenzListe eintraege={evidenz} />
        {(b.fachbereich || []).includes('aesthetik') && (
          <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>
            {AESTHETIK_EIGENWERT}
          </p>
        )}
      </section>

      {/* Place in the chains */}
      <section id="funktionsketten" style={{ marginTop: 28 }}>
        <h2>Einordnung in Funktionsketten</h2>
        {istHilfe(b) ? (
          <p>Eine Hilfe füllt keinen Kettenschritt; sie gehört zu der Methode, in der sie Lernende stützt.</p>
        ) : plaetze.length === 0 ? (
          <p>Die Methode füllt keinen Schritt der Funktionsketten (keine passende Lernfunktion mit der gebundenen Wissensart).</p>
        ) : (
          <>
            <Klappe
              kopf={<h3>{plaetze.length === 1 ? 'Passt in eine Kette' : `Passt in ${plaetze.length} Ketten`}</h3>}
              kurz={`${plaetze.slice(0, 4).map((k) => k.label).join(', ')}${plaetze.length > 4 ? ' und weitere' : ''}`}
            >
            <p className="muted" style={{ fontSize: 13, maxWidth: 'var(--prosa)' }}>
              Schritte, die die Methode füllen kann: Der Schritt verlangt eine ihrer Lernfunktionen, und sie trägt die
              Wissensart, die der Schritt bindet. Vorher und Nachher stehen in der Lesart der Zielart der Kette.
            </p>
            <div className="scroll">
              <table aria-label="Einordnung in Funktionsketten" style={{ fontSize: 13 }}>
                <thead>
                  <tr>
                    <th>Kette (Zielart)</th>
                    <th>Schritt und gebundene Wissensart</th>
                    <th>Vorher → Nachher in dieser Lesart</th>
                  </tr>
                </thead>
                <tbody>
                  {plaetze.map((k) => (
                    <tr key={k.kette}>
                      <td>
                        <strong>{k.label}</strong>
                        <div>
                          <Link to={`/katalog/ablaufmuster?kette=${encodeURIComponent(k.kette)}`} style={{ fontSize: 12 }}>
                            Ablaufmuster ansehen
                          </Link>
                        </div>
                        {k.zielart && <div className="muted">{k.zielart}</div>}
                      </td>
                      <td>
                        <ul style={{ margin: 0, paddingLeft: 18 }}>
                          {k.schritte.map((st) => (
                            <li key={st.id}>
                              {st.label} <span className="muted">({st.wissensart})</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td>
                        {k.vorher.join(', ') || '–'} → {k.nachher.join(', ') || '–'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </Klappe>
          </>
        )}
      </section>

      {/* Sources & CC-BY Attribution */}
      <section id="quellen" style={{ marginTop: 28 }} className="card">
        <div style={{ padding: 16 }}>
          <h2>Quellen &amp; Lizenz (CC BY 4.0)</h2>
          <ul style={{ paddingLeft: 20 }}>
            {b.quellen.map((q, i) => (
              <li key={i} style={{ marginBottom: 4 }}>
                <span data-katalogtext>
                  {q.url ? (
                    <a href={q.url} target="_blank" rel="noreferrer">
                      {q.titel}
                    </a>
                  ) : (
                    q.titel
                  )}
                </span>{' '}
                <span className="status-badge">{q.quelltyp}</span>
                {q.lizenz && <span className="muted" style={{ fontSize: 12 }}> ({q.lizenz})</span>}
              </li>
            ))}
          </ul>
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--grid)', fontSize: 13 }}>
            <div style={{ marginBottom: 6 }}>
              <strong>Zitierhinweis (CC BY 4.0):</strong> <span data-katalogtext>{citation}</span>
            </div>
            <button type="button" className="btn btn-sm" onClick={copyCitation}>
              {copied ? '✓ Zitierhinweis kopiert' : 'Zitierhinweis kopieren'}
            </button>
          </div>
        </div>
      </section>

      <EintragPruefstandKarte baustein={b} />

      {/*
       * Kuration ganz unten und zugeklappt: Nutzende interessiert sie nicht (Jan, 2026-12-03). Hier stehen
       * Redaktionsstatus, Stand der Angaben, Herkunft jeder Aussage, Feldvorschläge, offene Punkte und weitere Angaben.
       */}
      <details className="methode-kuration">
        <summary>
          <span>Angaben zur Kuration</span>{' '}
          <span className="muted">Redaktionsstatus, Herkunft der Werte, Vorschläge, offene Punkte, weitere Angaben</span>
        </summary>

        <p className="methode-redaktion" data-suchkern-bereich>
          <span className="muted">Redaktionsstatus:</span>{' '}
          <span className={`status-badge ${b.status === 'kuratiert' ? 'status-kuratiert' : ''}`}>
            {b.status === 'kuratiert' ? 'Kuratiert' : 'Ersterfassung'}
          </span>
          <InfoKnopf thema="Redaktionsstatus">{REDAKTIONSSTATUS_INFO}</InfoKnopf>
        </p>

        <section className="methode-stand" data-suchkern-bereich>
          {m3 && f3.suchkern ? (
            <SuchkernStand methode={m3} data={f3.suchkern} />
          ) : (
            <div className="card suchkern-stand" role="region" aria-label="Stand der Angaben">
              <h3>Stand der Angaben</h3>
              <SuchkernZustand state={f3} methode={m3} />
            </div>
          )}
        </section>

        {m3 && f3.suchkern && (
          <section data-suchkern-bereich>
            <h3>Herkunft der Werte</h3>
            <HerkunftDerAussagen methode={m3} data={f3.suchkern} />
          </section>
        )}

        {/* Suggestions of the FMT 2.2 check list: shown, never filtering */}
        <section data-suchkern-bereich>
          <h3>Feldvorschläge (ungeprüft)</h3>
          <p className="muted suchkern-intro">
            Feldvorschläge der Prüfliste. Sie stehen hier als Arbeitsstand für die Kuration: Vorschläge filtern
            nie und wirken nie als Bedingung, weder im Katalog noch in der Methodensuche.
          </p>
          {m3 && f3.suchkern ? <Vorschlaege22 methode={m3} bestand={b} labelOf={labelOf} /> : <SuchkernZustand state={f3} methode={m3} />}
        </section>

        {/* Work list of the curation */}
        <section data-suchkern-bereich>
          <h3>Offene Kurationspunkte</h3>
          {m3 && f3.suchkern ? <KurationOffen methode={m3} /> : <SuchkernZustand state={f3} methode={m3} />}
        </section>

      {/* Fields of the building block that the profile view above does not show, folded */}
      <details className="suchkern-altbestand">
        <summary>
          <span>Weitere Angaben des Bausteins</span>{' '}
          <span className="muted">Kurzprofil, W-Raster, Steuerungsort, Kernkomponenten</span>
        </summary>
        <p className="muted suchkern-intro">
          Diese Angaben stehen im Baustein der Methode, den der Ablaufplaner liest. Die Eigenschaften oben gehen vor.
        </p>

        <section>
          <h3>Kurzprofil</h3>
          <div className="scroll">
            <table aria-label="Kurzprofil">
              <thead>
                <tr>
                  <th>Facette</th>
                  <th>Ausprägung</th>
                  <th>Kodierung</th>
                </tr>
              </thead>
              <tbody>
                {bundle.facetten.map((f) => (
                  <tr key={f.id}>
                    <td style={{ fontFamily: 'var(--display)', fontWeight: 600 }}>
                      {f.id} {f.name}
                    </td>
                    <td>{renderFacetVal(f)}</td>
                    <td>
                      <span className="status-badge">{f.inferenz}-inferent</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {beitrag.length > 0 && (
          <section>
            <h3>Was die Methode beiträgt (W-Raster)</h3>
            <RasterTabelle label="Beitrag nach W-Feld" zeilen={beitrag} />
          </section>
        )}

        <section>
          <h3>Was die Methode braucht (W-Raster)</h3>
          <p className="muted" style={{ fontSize: 14, maxWidth: 'var(--prosa)' }}>
            Der Bedarf der Methode, geordnet nach den Fragen des W-Rasters. Nennt dein Szenario das Gegenstück (etwa einen
            Raum ohne freie Fläche), scheidet die Methode im Baukasten aus.
          </p>
          <RasterTabelle label="Bedarf nach W-Feld" zeilen={bedarfNachWFeld(b, bundle, labelOf)} />
        </section>

        <section>
          <h3>Eignung (W-Raster)</h3>
          <p className="muted" style={{ fontSize: 14, maxWidth: 'var(--prosa)' }}>
            Für wen die Methode weniger passt. Nennt dein Szenario eine solche Stufe, ein solches Vorwissen oder einen solchen
            Fachbereich, bleibt die Methode wählbar, trägt aber einen Hinweis mit dieser Grundlage.
          </p>
          {eignung.length === 0 ? (
            <p>Keine Einschränkung nach Bildungsstufe, Vorwissen oder Fachbereich erfasst.</p>
          ) : (
            <div className="card" style={{ padding: 0 }}>
              <table aria-label="Eignung nach W-Feld" style={{ margin: 0 }}>
                <tbody>
                  {eignung.map((row) => (
                    <tr key={row.wfeld}>
                      <th scope="row" style={{ width: '24%', verticalAlign: 'top' }}>
                        {row.name}
                        <div className="muted" style={{ fontSize: 13, fontWeight: 400 }}>
                          {row.frage}
                        </div>
                      </th>
                      <td>
                        <ul style={{ margin: 0, paddingLeft: 18 }}>
                          {row.zeilen.map((e) => (
                            <li key={e.art}>
                              <strong>{e.merkmal}:</strong> {e.aussage}
                              {e.grund && <div data-katalogtext>{e.grund}</div>}
                              <div className="muted" style={{ fontSize: 13 }}>
                                Grundlage: {e.grundlage}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section>
          <h3>Einordnung (W-Raster)</h3>
          <RasterTabelle label="Einordnung nach W-Feld" zeilen={einordnung} />
        </section>

        <section className="split-2">
          <div className="card" style={{ padding: 18 }}>
            <h3>B2 Steuerungsort (in Anlehnung an Peschel)</h3>
            <ControlBars steuerung={b.steuerung} />
          </div>
          <div className="card" style={{ padding: 18 }}>
            <h3>Kernkomponenten &amp; Risiken</h3>
            <p style={{ fontSize: 15 }}>
              <strong>Q1 Kernkomponenten (Regel R-10):</strong>{' '}
              {b.kernkomponente.length ? <span data-katalogtext>{b.kernkomponente.map((k) => k.name).join(' · ')}</span> : 'Keine (Kontrast-Baustein)'}
            </p>
            {b.qualitaetsrisiko && b.qualitaetsrisiko.length > 0 && (
              <div style={{ fontSize: 15 }}>
                <strong>Q3 Qualitätsrisiken</strong>{' '}
                <span className="muted">(nach Basisdimensionen der Unterrichtsqualität, Zuordnung ungeprüft)</span>
                <ul aria-label="Qualitätsrisiken nach Dimension" style={{ marginBottom: 0 }}>
                  {fmt4.qualitaetsHinweise(b.qualitaetsrisiko, bundle.qualitaetEntwurf?.zuordnung).map((g) => (
                    <li key={g.dimension}>
                      {fmt4.DIMENSION_TEXT[g.dimension]}: <span data-katalogtext>{g.texte.join(' · ')}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      </details>
      </details>
    </div>
  );
}
