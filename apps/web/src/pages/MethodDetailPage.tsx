import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { gruppenspanne, istHilfe, type FacetMeta } from '@fmt/core';
import { useCatalog } from '../data/CatalogContext.js';
import { useFmt3 } from '../data/Fmt3Context.js';
import { MethodPictogram } from '../components/MethodPictogram.js';
import { ControlBars } from '../components/ControlBars.js';
import { InterfaceFlow } from '../components/InterfaceFlow.js';
import { EvidenceBadge } from '../components/EvidenceBadge.js';
import { InfoKnopf } from '../components/InfoKnopf.js';
import {
  EvidenzListe,
  Fmt3Stand,
  Fmt3Zustand,
  KurationOffen,
  MerkmaleNachSichten,
  Vorschlaege22,
  type EvidenzEintrag
} from '../components/fmt3/MethodeFmt3.js';
import { bedarfNachWFeld } from '../planner/bedarfAnzeige.js';
import { beitragNachWFeld, eignungNachWFeld, einordnungNachWFeld, kettenPlaetze, type RasterZeile } from '../planner/methodeRaster.js';
import { EVIDENZBEZUG_TEXT } from '../planner/evidenz.js';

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
                <div className="muted" style={{ fontSize: 12.5, fontWeight: 400 }}>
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
  'Redaktionsstatus aus FMT 2.1: „Kuratiert“ oder „Ersterfassung“. Er sagt nichts über eine fachliche Prüfung der Angaben.';
/** Was die Farben der Marken unter der Kurzbeschreibung bedeuten (früher je Marke als title). */
export const MARKEN_INFO = 'Lila: didaktischer Ansatz. Blau: Lernfunktion (Altwert aus FMT 2.1). Grau mit Rand: Fachbereich.';

export function MethodDetailPage() {
  const { kennung } = useParams();
  const navigate = useNavigate();
  const { bundle, blocksById, search, labelOf, setComparePair, comparePair, queueBlockForPlanner } = useCatalog();
  const f3 = useFmt3();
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
        <Link to="/" className="btn">
          ← Zurück zum Katalog
        </Link>
      </div>
    );
  }

  const m3 = f3.methode(b.kennung);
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
        <Link to="/" className="btn btn-sm">
          ← Alle Methoden
        </Link>
      </div>

      {/* Hero Header */}
      <div className="split-2">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
            <MethodPictogram type={b.piktogramm} size={46} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="range-badge">
                {b.reichweite.toUpperCase()} {labelOf('reichweite', b.reichweite)}
              </span>
              {istHilfe(b) && <span className="status-badge">Hilfe</span>}
              {b.komposit && <span className="status-badge">Kompositbaustein</span>}
              {b.ki && <span className="status-badge">KI-Beteiligung</span>}
              <span className={`status-badge ${b.status === 'kuratiert' ? 'status-kuratiert' : ''}`}>
                {b.status === 'kuratiert' ? 'Kuratiert' : 'Ersterfassung'}
              </span>
              <InfoKnopf thema="Redaktionsstatus">{REDAKTIONSSTATUS_INFO}</InfoKnopf>
              <EvidenceBadge grade={grade} />
            </div>
          </div>

          <h1 data-katalogtext>{b.name}</h1>
          {b.alternativname.length > 0 && (
            <p className="muted" style={{ fontFamily: 'var(--display)', fontSize: 16, marginTop: 4 }}>
              Auch bekannt als: <span data-katalogtext>{b.alternativname.join(' · ')}</span>
            </p>
          )}
          <p style={{ fontSize: 18, marginTop: 10 }} data-katalogtext>
            {b.kurzbeschreibung}
          </p>

          <ul className="chips" style={{ margin: '12px 0 18px' }}>
            {b.ansatz.map((a) => (
              <li key={a} className="chip chip-d">
                <span className="sr-only">Ansatz: </span>
                {labelOf('ansatz', a)}
              </li>
            ))}
            {b.lernfunktion.map((f) => (
              <li key={f} className="chip chip-a">
                <span className="sr-only">Lernfunktion (Altwert aus FMT 2.1): </span>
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
          {/* Practical Quick-Facts */}
          <div
            className="card"
            style={{
              padding: 14,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
              gap: 10,
              fontFamily: 'var(--display)'
            }}
          >
            <div>
              <div className="muted" style={{ fontSize: 12.5 }}>DAUER</div>
              <strong>{b.dauerMin}–{b.dauerMax} min</strong>
            </div>
            <div>
              <div className="muted" style={{ fontSize: 12.5 }}>VORBEREITUNG</div>
              <strong>ca. {b.vorbereitungMin} min</strong>
            </div>
            <div>
              <div className="muted" style={{ fontSize: 12.5 }}>LERNGRUPPE</div>
              <strong>{gruppenspanne(b, 'Pers.')}</strong>
            </div>
            <div>
              <div className="muted" style={{ fontSize: 12.5 }}>TECHNIK</div>
              <strong>
                {labelOf('technikbedarf', b.technik)}
                {b.internet ? ' + Internet' : ''}
              </strong>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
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
                  navigate('/planer');
                }}
              >
                + In Szenario-Baukasten übernehmen
              </button>
            )}
            <button
              type="button"
              className="btn"
              onClick={() => {
                setComparePair([b.kennung, comparePair[0] === b.kennung ? comparePair[1] : comparePair[0]]);
                navigate('/vergleich');
              }}
            >
              Mit anderer Methode vergleichen
            </button>
            <a className="btn" href={`/bausteine/${b.kennung}.jsonld`} target="_blank" rel="noreferrer">
              JSON-LD öffnen
            </a>
          </div>
        </div>

        {/* Right column: how to carry the method out; a help also says what it supports (it has no phase). */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="card" style={{ padding: 18 }}>
            <h2>Durchführung &amp; Praxis</h2>
            {b.problem && (
              <p>
                <strong>Didaktisches Problem:</strong> <span data-katalogtext>{b.problem}</span>
              </p>
            )}
            <ol style={{ paddingLeft: 20 }}>
              {b.durchfuehrung.map((step, i) => (
                <li key={i} style={{ marginBottom: 6 }} data-katalogtext>
                  {step}
                </li>
              ))}
            </ol>
            <p style={{ fontSize: 15 }}>
              <strong>Material:</strong> <span data-katalogtext>{b.material.join(', ')}</span>
            </p>
            {b.variante && b.variante.length > 0 && (
              <p style={{ fontSize: 15 }}>
                <strong>Varianten:</strong> <span data-katalogtext>{b.variante.join(' · ')}</span>
              </p>
            )}
            {b.hinweis && (
              <p style={{ fontSize: 15, marginBottom: 0 }}>
                <strong>Hinweis zum Einsatz:</strong> <span data-katalogtext>{b.hinweis}</span>
              </p>
            )}
          </section>
          {istHilfe(b) && (
            <div className="card" style={{ padding: 18 }} role="region" aria-label="Was die Hilfe stützt">
              <h3>Was die Hilfe stützt</h3>
              <p style={{ fontSize: 15 }}>{HILFE_ERKLAERUNG}</p>
              {b.lernfunktion.length > 0 && (
                <p style={{ fontSize: 15 }}>
                  <strong>Stützt Lernende in Phasen mit der Funktion:</strong>{' '}
                  {b.lernfunktion.map((f) => labelOf('lernfunktion', f)).join(', ')}
                </p>
              )}
              {b.problem && (
                <p style={{ fontSize: 15, marginBottom: 0 }}>
                  <strong>Wobei sie hilft:</strong> <span data-katalogtext>{b.problem}</span>
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Interface Flow (a help has no phase, so no neighbours) */}
      {!istHilfe(b) && (
        <section style={{ marginTop: 32 }}>
          <h2>Schnittstelle &amp; Anschlussfähigkeit</h2>
          {/* On narrow screens the flow scrolls sideways instead of widening the page. */}
          <div className="scroll" style={{ marginTop: 0 }}>
            <InterfaceFlow baustein={b} allBlocks={bundle.bausteine} labelOf={labelOf} />
          </div>
        </section>
      )}

      {/* FMT 3.0 leads: the statements of the method by the six views (D10) */}
      <section style={{ marginTop: 32 }} data-fmt3-bereich>
        <h2>Merkmale nach FMT 3.0</h2>
        <p className="muted fmt3-intro">
          Die Aussagen der Methode, geordnet nach den sechs Sichten des Modells. Jede Aussage nennt ihren Wert, ihre Rolle
          (Bedingung, Angebot, Interpretation oder Hinweis), ihren Status und ihren Prüfstand. Noch ist keine Aussage
          fachlich geprüft.
        </p>
        {m3 && f3.fmt3 ? <MerkmaleNachSichten methode={m3} data={f3.fmt3} /> : <Fmt3Zustand state={f3} methode={m3} />}
      </section>

      {/* State of the entry in the model: below the statements, it matters for curation, not for use */}
      <section className="methode-stand" data-fmt3-bereich>
        {m3 && f3.fmt3 ? (
          <Fmt3Stand methode={m3} data={f3.fmt3} />
        ) : (
          <div className="card fmt3-stand" role="region" aria-label="Stand im Modell FMT 3.0">
            <h3>Stand im Modell FMT 3.0</h3>
            <Fmt3Zustand state={f3} methode={m3} />
          </div>
        )}
      </section>


      {/* Evidence as unreviewed catalogue statements (replaces Q4) */}
      <section style={{ marginTop: 32 }} data-fmt3-bereich>
        <h2>Evidenz (ungeprüft)</h2>
        <p className="muted fmt3-intro">
          Jeder Eintrag ist eine ungeprüfte Angabe aus dem Katalog: Befund, Geltung und Quelle stehen wörtlich so, wie der
          Katalog sie führt. Die App prüft und gewichtet sie nicht; Grad und Richtung sind Vorschläge für die Kuration.{' '}
          {f3.fmt3?.uiTexte.zusagegrenzen.lernwirksamkeit ?? 'Keine Aussage über Lernwirksamkeit.'}
        </p>
        <EvidenzListe eintraege={evidenz} />
        {(b.fachbereich || []).includes('aesthetik') && (
          <p className="muted" style={{ fontSize: 14.5, marginTop: 10 }}>
            {AESTHETIK_EIGENWERT}
          </p>
        )}
      </section>

      {/* Place in the chains */}
      <section style={{ marginTop: 32 }}>
        <h2>Einordnung in Funktionsketten</h2>
        {istHilfe(b) ? (
          <p>Eine Hilfe füllt keinen Kettenschritt; sie gehört zu der Methode, in der sie Lernende stützt.</p>
        ) : plaetze.length === 0 ? (
          <p>Die Methode füllt keinen Schritt der Funktionsketten (keine passende Lernfunktion mit der gebundenen Wissensart).</p>
        ) : (
          <>
            <p className="muted" style={{ fontSize: 14, maxWidth: 'var(--prosa)' }}>
              Schritte, die die Methode füllen kann: Der Schritt verlangt eine ihrer Lernfunktionen, und sie trägt die
              Wissensart, die der Schritt bindet. Vorher und Nachher stehen in der Lesart der Zielart der Kette.
            </p>
            <div className="scroll">
              <table aria-label="Einordnung in Funktionsketten" style={{ fontSize: 14.5 }}>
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
          </>
        )}
      </section>

      {/* Suggestions of the FMT 2.2 check list: shown, never filtering */}
      <section style={{ marginTop: 32 }} data-fmt3-bereich>
        <h2>Vorschläge aus FMT 2.2 (ungeprüft)</h2>
        <p className="muted fmt3-intro">
          Feldvorschläge der Prüfliste aus FMT 2.2. Sie stehen hier als Arbeitsstand für die Kuration: Vorschläge filtern
          nie und wirken nie als Bedingung, weder im Katalog noch in der Methodensuche.
        </p>
        {m3 && f3.fmt3 ? <Vorschlaege22 methode={m3} bestand={b} labelOf={labelOf} /> : <Fmt3Zustand state={f3} methode={m3} />}
      </section>

      {/* Work list of the curation */}
      <section style={{ marginTop: 32 }} data-fmt3-bereich>
        <h2>Offene Kurationspunkte</h2>
        {m3 && f3.fmt3 ? <KurationOffen methode={m3} /> : <Fmt3Zustand state={f3} methode={m3} />}
      </section>

      {/* FMT 2.1: what 3.0 does not carry, folded; nothing is lost, but 3.0 leads */}
      <details className="fmt3-altbestand">
        <summary>
          <span>Weitere Angaben aus FMT 2.1 (Altbestand)</span>{' '}
          <span className="muted">13 Facetten, W-Raster, Steuerungsort, Kernkomponenten</span>
        </summary>
        <p className="muted fmt3-intro">
          Diese Angaben stammen aus dem Bestand von FMT 2.1. Der Ablaufplaner liest sie weiter; die Ordnung nach FMT 3.0
          oben geht vor.
        </p>

        <section>
          <h3>Profil nach den 13 Facetten</h3>
          <div className="scroll">
            <table aria-label="13 Facetten">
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
                        <div className="muted" style={{ fontSize: 12.5, fontWeight: 400 }}>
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
              <p style={{ fontSize: 15, marginBottom: 0 }}>
                <strong>Q3 Qualitätsrisiken:</strong> <span data-katalogtext>{b.qualitaetsrisiko.join(' · ')}</span>
              </p>
            )}
          </div>
        </section>
      </details>

      {/* Sources & CC-BY Attribution */}
      <section style={{ marginTop: 32 }} className="card">
        <div style={{ padding: 18 }}>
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
                {q.lizenz && <span className="muted" style={{ fontSize: 13 }}> ({q.lizenz})</span>}
              </li>
            ))}
          </ul>
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--grid)', fontSize: 14 }}>
            <div style={{ marginBottom: 6 }}>
              <strong>Zitierhinweis (CC BY 4.0):</strong> <span data-katalogtext>{citation}</span>
            </div>
            <button type="button" className="btn btn-sm" onClick={copyCitation}>
              {copied ? '✓ Zitierhinweis kopiert' : 'Zitierhinweis kopieren'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
