import { Link } from 'react-router-dom';
import { FMT_RULES, istHilfe, nurMethoden, traegtBegleitziel, type Passungsregel } from '@fmt/core';
import { katalogZahlenText } from '../../../data/katalogZahlen.js';
import { useCatalog } from '../../../data/CatalogContext.js';
import { InfoKnopf } from '../../InfoKnopf.js';

/*
 * Ablaufplanung der Systematik: womit der Baukasten Methoden zu einem Ablauf zusammensetzt (Operatoren, Lernzustände,
 * Zielarten und Funktionsketten, Zuordnung in fünf Stufen, Kompositions- und Passungsregeln, Teilgruppen).
 * Abläufe sind „ungeprüfte Ablaufvorlagen“ (Regel K9 der Baukastenregeln): Die Planstufe ist beschrieben, aber nicht
 * abgenommen.
 */

/** Columns of the table "Lesarten": reading key of vocab lernzustand[].lesart and its heading. */
const LESART_SPALTEN = [
  { id: 'wissen', titel: 'Wissen und Konzepte' },
  { id: 'bewegung', titel: 'Bewegung und Fertigkeit' },
  { id: 'urteilen', titel: 'Urteilen und Werten' },
  { id: 'gestalten', titel: 'Gestalten und Produzieren' },
  { id: 'handlung', titel: 'Berufliche Handlung' }
] as const;

/** Readable names of the subgroup rows in data/teilgruppen.json (table "Tausch oder Hilfe"). */
const TEILGRUPPE_NAME: Record<string, string> = {
  'vorwissen-gering': 'Geringes Vorwissen oder Leistungsniveau',
  'vorwissen-hoch': 'Hohes Vorwissen oder Leistungsniveau',
  lernschwierigkeiten: 'Förderbedarf Lernen',
  sprachstand: 'Sprachstand und Ausdruck',
  'sehen-hoeren': 'Sehen und Hören',
  arbeitsgedaechtnis: 'Langsame Verarbeitung (Arbeitsgedächtnis)',
  'motivation-interesse': 'Motivation und Interesse',
  'emotional-sozial': 'Emotional-soziale Entwicklung',
  'selbstregulation-gering': 'Geringe Selbstregulation',
  'kann-sich-nicht-frei-bewegen': 'Kann sich nicht frei bewegen'
};

/** Readable names of the planning profiles in data/planungsprofile.json. */
const PROFIL_NAME: Record<string, string> = {
  schule: 'Schule',
  berufsschule: 'Berufsschule',
  betrieb: 'Betrieb',
  hochschule: 'Hochschule',
  erwachsenenbildung: 'Erwachsenenbildung'
};

export const GRUNDLAGE_TEXT: Record<string, string> = {
  formal: 'formal (ablesbar)',
  E: 'belegt (E)',
  S: 'gefolgert (S)',
  A: 'gesetzt (A)',
  U: 'ungeklärt (U)',
  Recht: 'Recht'
};

const WIRKUNG_TEXT: Record<string, string> = {
  'schliesst-aus': 'schließt aus',
  warnt: 'warnt',
  ordnet: 'ordnet',
  'weist-hin': 'weist hin'
};

/** The four effects in the order they act on the rank of a method (spec 6, "Reihenfolge der Wirkung"). */
const WIRKUNG_REIHE: Array<[string, string]> = [
  ['schliesst-aus', 'Die Methode kommt nicht in Frage, weil etwas Ablesbares nicht passt.'],
  ['warnt', 'Die Methode bleibt wählbar und trägt einen Hinweis mit Grundlage. Sie steht weiter hinten, außer die Regel sieht keinen Tausch vor oder die Lehrkraft hat sie selbst genannt.'],
  ['ordnet', 'Die Methode rückt nach vorn oder hinten; nichts fällt weg.'],
  ['weist-hin', 'Ein Hinweis für die Lehrkraft; die Rangfolge ändert sich nicht.']
];

const ROLE_LABEL: Record<string, string> = { rand: 'Rand', haupt: 'Haupt', sicherung: 'Sicherung' };

/** Rules that act in stage 1 (binding) and 2 (needs); every other fit rule acts in stage 4. */
const REGEL_STUFE: Record<string, number> = { 'zielart-bindung': 1, 'bedarf-gedeckt': 2 };

/**
 * The five stages of the assignment. Stage 4 names every fit rule of the data with its effect (besides suitability),
 * stage 5 says that an accompanying goal orders only inside the tolerance of equivalent methods.
 */
export function zuordnungsStufen(regeln: ReadonlyArray<Pick<Passungsregel, 'id' | 'name' | 'wirkung'>>): string[][] {
  const namen = (stufe: number) =>
    regeln
      .filter((r) => (REGEL_STUFE[r.id] ?? 4) === stufe)
      .map((r) => `${r.name} (${WIRKUNG_TEXT[r.wirkung] || r.wirkung})`)
      .join(', ');
  const wirkungen4 = [...new Set(regeln.filter((r) => (REGEL_STUFE[r.id] ?? 4) === 4).map((r) => WIRKUNG_TEXT[r.wirkung] || r.wirkung))];
  const regel = (stufe: number) => (namen(stufe) ? `; Regel: ${namen(stufe)}` : '');
  return [
    ['1 Funktion', 'Was soll die Phase oder Reihe leisten?', `Beitrag: Zielart, Lernfunktion, gewünschter Lernzustand; Wissensart je Kettenschritt${regel(1)}`, 'schließt aus', 'Klauer & Leutner 2012; Oser & Baeriswyl 2001'],
    ['2 Rahmen', 'Was ist praktisch möglich?', `Bedarf gegen Rahmenbedingungen: Zeit, Termine, Gruppengröße, Technik, Raum mit Eigenschaften, Lesen und Schreiben, Vorbereitung, ohne KI/Internet${regel(2)}`, 'schließt aus (ein angenommener Raum nur ordnend)', 'formal'],
    ['3 Anschluss', 'Was bringen die Lernenden mit?', 'Bedarf: Vorbedingungen gegen vorhandene Lernzustände', 'schließt aus', 'Loibl et al. 2024'],
    [
      '4 Passung',
      'Für welche Lerngruppe kommt sie in Frage?',
      `Eignung: Vorwissen (Expertise-Reversal), Bildungsstufe, Fachbereich; Passungsregeln: ${namen(4)}`,
      `warnt (Eignung); je Regel: ${wirkungen4.join(', ')}`,
      'je Regel (Tabelle Passungsregeln); Tetzlaff et al. 2025; Sinha & Kapur 2021'
    ],
    [
      '5 Auswahl',
      'Welcher der verbleibenden?',
      'Punktzahl aus Fachbereich, Ansatz, Anleitung, Zeit, Technik, Textnähe und Evidenz (Studie zur Methode vor abgeleitetem Prinzip); im Text genannte Methoden haben Vorrang. Ein Begleitziel ordnet nur innerhalb der Toleranz, in der Methoden als gleichwertig gelten; es verdrängt keine Methode, die dem Ziel näher steht',
      'ordnet (Lehrkraft entscheidet)',
      'Setzung'
    ]
  ];
}

const LLM_BOUNDARY = [
  ['Bausteine filtern, Anschluss prüfen, Rangfolge bilden', 'Nein – deterministischer Code (< 1 ms)'],
  ['Ablauf entlang einer Funktionskette zusammensetzen & prüfen', 'Nein – deterministischer Prüfer (R-00..R-12)'],
  ['Freitext in Kriterien übersetzen', 'Optional – Regeln lesen explizite Angaben, LLM versteht Umschreibungen (Schema-geprüft)'],
  ['Ablaufvorlage fachlich für Thema & Lerngruppe ausformulieren', 'Ja – konkrete Aufgaben, Übergänge, Moderation & Quellen'],
  ['Neue Methoden erfassen & kodieren', 'Als Entwurf mit menschlicher Prüfung']
];

const OBSOLETE = [
  ['Lernstile und Lerntypen als Kriterium der Methodenwahl', 'Belastbare Evidenz für die Passung fehlt.', 'Pashler et al. 2008'],
  ['Lernpyramide mit festen Behaltensquoten (10 %, 20 %, 90 %)', 'Die Prozentwerte gehen auf keine belastbare Studie zurück.', 'Subramony et al. 2014'],
  ['Sichtbare Aktivität = kognitive Aktivierung', 'Verhalten zeigt tiefes Verarbeiten nicht zuverlässig an.', 'Thurn et al. 2023; Praetorius et al. 2018'],
  ['Entdecken ohne Anleitung ist überlegen', 'Ohne Unterstützung im Mittel schlechter als explizite Instruktion (d ≈ −0,38).', 'Alfieri et al. 2011'],
  ['„Direkte Instruktion“ ist als Ganzes belegt', 'Die große Synthese gilt Engelmanns ausgearbeiteten Programmen, nicht jedem Frontalunterricht.', 'Stockard et al. 2018'],
  ['Leistung mit KI = Lernen', 'Bessere Übungsleistung mit ungeführter KI kann Prüfung ohne KI verschlechtern (−17 %).', 'Bastani et al. 2025'],
  ['ChatGPT-Meta-Analyse (g ≈ 0,87)', 'Die vielzitierte Synthese wurde am 22. April 2026 zurückgezogen.', 'Wang & Fan 2025; Rückzugsvermerk 2026']
];

function OperatorGlyph({ id }: { id: string }) {
  const box = (x: number, y: number, w: number, h: number, fill: string, key: string) => (
    <rect key={key} x={x} y={y} width={w} height={h} rx={3} fill={fill} stroke="var(--ink)" strokeWidth={1} />
  );
  return (
    <svg viewBox="0 0 132 46" aria-hidden="true" style={{ width: 132, height: 46, display: 'block', marginBottom: 8 }}>
      {id === 'sequenz' && (
        <>
          {box(2, 14, 36, 18, 'var(--dA-soft)', 's1')}
          {box(48, 14, 36, 18, 'var(--dA-soft)', 's2')}
          {box(94, 14, 36, 18, 'var(--dA-soft)', 's3')}
        </>
      )}
      {id === 'schachtelung' && (
        <>
          {box(2, 4, 128, 38, 'var(--dC-soft)', 'c1')}
          {box(12, 16, 46, 18, 'var(--surface)', 'c2')}
          {box(66, 16, 46, 18, 'var(--surface)', 'c3')}
        </>
      )}
      {id === 'parallel' && (
        <>
          {box(2, 6, 128, 16, 'var(--dA-soft)', 'p1')}
          {box(2, 28, 128, 10, 'var(--dD-soft)', 'p2')}
        </>
      )}
      {id === 'wiederkehr' && (
        <>
          {box(2, 14, 128, 18, 'var(--surface)', 'w0')}
          {[20, 58, 96].map((x) => box(x, 18, 14, 10, 'var(--dB)', `w${x}`))}
        </>
      )}
      {id === 'alternative' && (
        <>
          {box(2, 14, 30, 18, 'var(--dA-soft)', 'a1')}
          {box(52, 2, 36, 16, 'var(--dC-soft)', 'a2')}
          {box(52, 28, 36, 16, 'var(--dC-soft)', 'a3')}
          <path d="M32 23 L52 10 M32 23 L52 36" stroke="var(--ink)" fill="none" />
          {box(100, 14, 30, 18, 'var(--dA-soft)', 'a4')}
        </>
      )}
      {id === 'verweis' && (
        <>
          {box(2, 4, 128, 38, 'var(--surface)', 'v1')}
          {box(10, 12, 56, 22, 'var(--dD-soft)', 'v2')}
          <path d="M74 23 h40 m-8 -6 l8 6 l-8 6" stroke="var(--ink)" fill="none" />
        </>
      )}
    </svg>
  );
}

const unterabschnitt = { marginTop: 34, paddingTop: 22, borderTop: '1px dashed var(--rule)' } as const;

export function Ablaufplanung() {
  const { bundle, valuesOf, labelOf } = useCatalog();
  if (!bundle) return <p className="muted">Lade die Daten der Ablaufplanung …</p>;
  const lernzustaende = valuesOf('lernzustand');
  return (
    <div>

      <section style={unterabschnitt}>
        <h3>Bausteine kombinieren: {valuesOf('kompositionsoperator').length} Operatoren und {lernzustaende.length} Lernzustände</h3>
        <p style={{ maxWidth: 'var(--prosa)' }}>
          Der Baukasten setzt Methoden wie Bausteine zusammen. Jede Methode hat eine Schnittstelle:{' '}
          <strong>Vorbedingungen</strong> nennen, welcher Lernzustand vorliegen muss, <strong>Nachbedingungen</strong>,
          welcher danach erreicht sein soll. Diese Operatoren verbinden die Bausteine.{' '}
          <InfoKnopf thema="Operatoren und Merkmal F35">
            Größere Bausteine haben Plätze (Slots) für kleinere. In der Merkmalsliste entspricht den Operatoren das Merkmal F35
            (Kompositionsoperator); seine Prüfung (K1–K9) ist beschrieben, aber noch nicht umgesetzt.
          </InfoKnopf>
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14, marginTop: 14 }}>
          {valuesOf('kompositionsoperator').map((op) => (
            <div key={op.id} className="card" style={{ padding: 16 }}>
              <OperatorGlyph id={op.id} />
              <strong style={{ fontFamily: 'var(--display)', fontSize: 18 }}>{op.label}</strong>
              <p className="muted" style={{ fontSize: 14.5, margin: '4px 0 0' }}>
                {op.definition}
              </p>
            </div>
          ))}
        </div>

        <div className="card" style={{ padding: 16, marginTop: 18 }}>
          <h4 style={{ marginBottom: 6 }}>Die {lernzustaende.length} Lernzustände als Schnittstelle</h4>
          <p className="muted" style={{ fontSize: 14.5, marginBottom: 10 }}>
            Die Zustände modellieren grobes Zwischenwissen zwischen Phasen; stärkere Zustände implizieren schwächere.{' '}
            <strong>Wichtig:</strong> Hilfe zählt nicht als Lernen – ein ungeführter KI-Antwortgeber erzeugt keinen Lernzustand.{' '}
            <InfoKnopf thema="Lernzustände">
              Grundlage: Loibl et al. 2024; Koedinger et al. 2012. Beispiel: <em>Konzept verstanden und gesichert</em> impliziert{' '}
              <em>Erstwissen erworben</em>.
            </InfoKnopf>
          </p>
          <ul className="chips">
            {lernzustaende.map((z) => (
              <li key={z.id} className="chip chip-c">
                {z.label}
                {z.impliziert?.length ? (
                  <>
                    {' ('}
                    <span aria-hidden="true">⊃</span>
                    <span className="sr-only">impliziert</span> {z.impliziert.map((x) => labelOf('lernzustand', x)).join(', ')})
                  </>
                ) : null}
              </li>
            ))}
          </ul>
          <h5 style={{ margin: '16px 0 6px', fontSize: 15 }}>Lesarten je Zielart</h5>
          <p className="muted" style={{ fontSize: 14.5, marginBottom: 8 }}>
            Je Zielart bekommt ein Lernstand eine Lesart, damit Anzeige und Entwurf die Sprache des Fachs sprechen. Wo keine
            eigene Lesart steht, gilt die Bezeichnung des Lernstands.{' '}
            <InfoKnopf thema="Lesarten">
              Die Lesarten für Bewegung folgen den Phasen des motorischen Lernens (Meinel &amp; Schnabel 2007), die für die
              berufliche Handlung dem Modell der vollständigen Handlung und der Vier-Stufen-Methode. Fehlvorstellungen sichtbar
              liest sich in allen Zielarten als „Ausgangslage sichtbar“: Fehlvorstellung, Fehlerbild einer Bewegung oder Vorurteil.
            </InfoKnopf>
          </p>
          <div className="scroll">
            <table aria-label="Lesarten der Lernstände" style={{ fontSize: 14 }}>
              <thead>
                <tr>
                  <th>Lernstand (Kennung)</th>
                  {LESART_SPALTEN.map((sp) => (
                    <th key={sp.id}>{sp.titel}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lernzustaende.map((z) => {
                  const texte = typeof z.lesart === 'object' && z.lesart ? z.lesart : {};
                  return (
                    <tr key={z.id}>
                      <th scope="row" style={{ fontWeight: 600 }}>
                        {z.label} <code style={{ fontSize: 12 }}>{z.id}</code>
                      </th>
                      {LESART_SPALTEN.map((sp) =>
                        texte[sp.id] ? (
                          <td key={sp.id}>{texte[sp.id]}</td>
                        ) : (
                          <td key={sp.id} className="muted">
                            {z.label}
                          </td>
                        )
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 12 }}>
            <Link to="/planer" className="btn btn-primary btn-sm">
              Im Szenario-Baukasten ausprobieren →
            </Link>
          </div>
        </div>
      </section>

      <section style={unterabschnitt}>
        <h3>Funktionsketten: Zielarten, Rollen und Zeitanteile</h3>
        <h4 style={{ marginTop: 18 }}>Wozu wird gelernt? Zielarten, Ketten und Wissensart je Schritt</h4>
        <p style={{ maxWidth: 'var(--prosa)' }}>
          Die Zielart wählt die Funktionskette des Ablaufs und legt fest, woran sich der Lernerfolg zeigt (Nachweis). Jeder
          tragende Schritt einer Kette ist an eine Wissensart (D1) gebunden: Eine Methode festigt dort nur, was sie auch trägt.
        </p>
        <div className="scroll">
          <table aria-label="Zielarten">
            <thead>
              <tr>
                <th>Zielart</th>
                <th>Wissensart</th>
                <th>Nachweis</th>
                <th>Ketten mit Wissensart je Schritt</th>
              </tr>
            </thead>
            <tbody>
              {valuesOf('zielart').map((z) => {
                const ketten = bundle.ketten.filter((k) => (k.zielart || []).includes(z.id));
                return (
                  <tr key={z.id}>
                    <td style={{ fontFamily: 'var(--display)', fontWeight: 700 }}>{z.label}</td>
                    <td style={{ fontSize: 13.5 }}>{(z.wissensart || []).map((x) => labelOf('aufgabenstruktur', x)).join(', ')}</td>
                    <td style={{ fontSize: 13.5 }}>{(z.nachweis || []).map((x) => labelOf('nachweisform', x)).join(', ') || 'offen'}</td>
                    <td style={{ fontSize: 13.5 }}>
                      {ketten.length === 0
                        ? '–'
                        : ketten.map((k) => (
                            <div key={k.id} style={{ marginBottom: 6 }}>
                              <strong>{k.label}</strong>
                              <ol style={{ margin: '2px 0 0', paddingLeft: 18 }}>
                                {k.schritte.map((st) => (
                                  <li key={st.id}>
                                    {st.label}
                                    {st.wissensart?.length ? (
                                      <span className="muted"> – {st.wissensart.map((x) => labelOf('aufgabenstruktur', x)).join(', ')}</span>
                                    ) : null}
                                  </li>
                                ))}
                              </ol>
                            </div>
                          ))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="muted" style={{ maxWidth: 'var(--prosa)', fontSize: 14 }}>
          Gesetzt und nicht empirisch geprüft sind die Bindung der Wissensart je Schritt und die
          Form des Nachweises je Zielart. Sie stehen als Setzung in den Daten. Zwei unabhängige Kodierende und eine Prüfung
          durch Fachlehrkräfte fehlen noch.
        </p>
        <h4 style={{ marginTop: 18 }}>Wie viel Zeit bekommt welcher Schritt?</h4>
        <p style={{ maxWidth: 'var(--prosa)' }}>
          Jeder Schritt einer Funktionskette hat eine Rolle: <strong>Rand</strong> (Einstieg oder Abschluss),{' '}
          <strong>Haupt</strong> (die eigentliche Arbeit) oder <strong>Sicherung</strong>. Dazu kommt ein Zeitanteil. Daraus
          verteilt die Zuordnung das Zeitbudget, statt alle Schritte gleich lang zu machen. Wiederholungen in Folgestunden
          zählen nicht zum Budget der geplanten Stunde.
        </p>
        <div className="scroll">
          <table aria-label="Funktionsketten">
            <thead>
              <tr>
                <th>Funktionskette</th>
                <th>Schritte mit Rolle und Zeitanteil</th>
              </tr>
            </thead>
            <tbody>
              {bundle.ketten.map((k) => {
                const total = k.schritte.reduce((n, st) => n + (st.zeitanteil || 0), 0);
                return (
                  <tr key={k.id}>
                    <td>
                      <span style={{ fontFamily: 'var(--display)', fontWeight: 700 }}>{k.label}</span>
                      {k.grundlage ? (
                        <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
                          Grundlage: {GRUNDLAGE_TEXT[k.grundlage] || k.grundlage}
                          {k.quelle ? (
                            <>
                              {' – '}
                              <span data-zitat>{k.quelle}</span>
                            </>
                          ) : null}
                        </div>
                      ) : null}
                    </td>
                    <td>
                      <ul className="chips">
                        {k.schritte.map((st) => (
                          <li
                            key={st.id}
                            className={`chip ${st.rolle === 'haupt' ? 'chip-a' : st.rolle === 'sicherung' ? 'chip-b' : ''}`}
                          >
                            {st.label} · {ROLE_LABEL[st.rolle || ''] || 'ohne Rolle'}
                            {st.zeitanteil && total ? ` · ${Math.round((st.zeitanteil / total) * 100)} %` : ''}
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      {/* 5. 5 Stufen der Zuordnung & Rolle des Sprachmodells */}
      <section style={unterabschnitt}>
        <h3>Zuordnung in fünf Stufen und Rolle des Sprachmodells</h3>
        <p style={{ maxWidth: 'var(--prosa)' }}>
          So wählt der Baukasten die Methoden für die Schritte einer Kette. Auswahl und Prüfung laufen in Daten und Regeln,
          ohne Sprachmodell. Die Zuordnung ist nicht die Methodensuche: Sie vergibt keine Zusageklasse.{' '}
          <InfoKnopf thema="Zuordnung und Methodensuche">
            Die Zuordnung ordnet in Stufe 5 auch nach Evidenz, was die Methodensuche ausschließt. Ein Sprachmodell übersetzt auf
            Wunsch freien Text ins Anfrageschema und formuliert eine Ablaufvorlage fachlich aus.
          </InfoKnopf>
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Stufe</th>
                <th>Leitfrage</th>
                <th>Geprüfte Merkmale</th>
                <th>Wirkung</th>
                <th>Grundlage</th>
              </tr>
            </thead>
            <tbody>
              {zuordnungsStufen(bundle.regeln).map(([s, q, m, w, g]) => (
                <tr key={s}>
                  <td style={{ fontFamily: 'var(--display)', fontWeight: 700, whiteSpace: 'nowrap' }}>{s}</td>
                  <td>{q}</td>
                  <td>{m}</td>
                  <td><strong>{w}</strong></td>
                  <td className="muted">{g}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ maxWidth: 'var(--prosa)', marginTop: 12 }}>
          Liegen mehrere Methoden in Stufe 5 praktisch gleichauf, gelten sie als gleichwertig. Der Baukasten wählt dann für
          dieselbe Anfrage immer dieselbe, und <strong>„Anderer Vorschlag“</strong> liefert die nächste gleichwertige
          Kombination. Nennt die Anfrage eine Methode beim Namen, wird sie im passenden Schritt fest eingeplant.
        </p>
        <div className="scroll" style={{ marginTop: 14 }}>
          <table>
            <thead>
              <tr>
                <th>Teilaufgabe</th>
                <th>Sprachmodell nötig?</th>
              </tr>
            </thead>
            <tbody>
              {LLM_BOUNDARY.map(([task, need]) => (
                <tr key={task}>
                  <td><strong>{task}</strong></td>
                  <td>{need}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {/* 7. Die 13 Kompositionsregeln */}
      <section style={unterabschnitt}>
        <h3>Die 13 Kompositionsregeln (R-00 bis R-12)</h3>
        <p className="muted" style={{ maxWidth: 'var(--prosa)' }}>
          Jede Regel weist ihre Grundlage aus: <code>formal</code> (Daten-/Strukturkonsistenz), <code>[E]</code> (empirisch belegt),{' '}
          <code>[S]</code> (theoretisch gefolgert) oder <code>[A]</code> (didaktische Setzung). Der Prüfer filtert Pläne – er ersetzt kein
          didaktisches Qualitätsurteil. Auch ein Ablauf, der alle Regeln besteht, bleibt eine ungeprüfte Ablaufvorlage
          (Regel K9), bis die Komposition K1–K8 abgenommen ist.
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Regel</th>
                <th>Prüft</th>
                <th>Schwere</th>
                <th>Grundlage</th>
              </tr>
            </thead>
            <tbody>
              {FMT_RULES.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontFamily: 'var(--display)', fontWeight: 700, whiteSpace: 'nowrap' }}>{r.id}</td>
                  <td>{r.prueft}</td>
                  <td>{r.schwere}</td>
                  <td>
                    <span className="basis-tag">{r.grundlage === 'formal' ? 'formal' : `[${r.grundlage}]`}</span>
                    {r.begruendung}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {/* 7b. Passungsregeln (data/regeln.json, live from the bundle) */}
      <section style={unterabschnitt}>
        <h3>Passungsregeln</h3>
        <p style={{ maxWidth: 'var(--prosa)' }}>
          Die Kompositionsregeln prüfen einen fertigen Ablauf. Die Passungsregeln verbinden die Situation mit der Methode:
          Sie lesen, was die Lehrkraft angibt (Vorwissen, Bildungsstufe, Inhalt, Sprachniveau, Fach, Raum), und sagen, was
          das für eine Methode heißt.{' '}
          <InfoKnopf thema="Grundlage der Passungsregeln">
            Jede Regel nennt ihre Wirkung und ihre Grundlage. Eine Regel mit Grundlage „belegt“ nennt die Studie, eine Setzung
            bleibt als Setzung sichtbar. Im Baukasten steht unter jedem Hinweis, welche Regel ihn auslöst und worauf sie sich
            stützt.
          </InfoKnopf>
        </p>
        <h4 style={{ marginTop: 22 }}>Welche Wirkung hat welche Art</h4>
        <p className="muted" style={{ maxWidth: 'var(--prosa)', fontSize: 14 }}>
          In dieser Reihenfolge wirken die Angaben in der Rangfolge einer Methode. Ein genannter Wunsch der Lehrkraft steht
          vor den Warnungen.
        </p>
        <div className="scroll">
          <table aria-label="Welche Wirkung hat welche Art">
            <thead>
              <tr>
                <th>Wirkung</th>
                <th>Was in der Zuordnung geschieht</th>
                <th>Art der Aussage</th>
                <th>Passungsregeln</th>
              </tr>
            </thead>
            <tbody>
              {WIRKUNG_REIHE.map(([w, tut]) => {
                const text = WIRKUNG_TEXT[w];
                const arten = (bundle.arten || []).filter((a) => a.wirkung.includes(text));
                const regeln = (bundle.regeln || []).filter((r) => r.wirkung === w);
                return (
                  <tr key={w}>
                    <th scope="row" style={{ fontFamily: 'var(--display)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {text}
                    </th>
                    <td>{tut}</td>
                    <td>{arten.length ? arten.map((a) => a.name).join(', ') : '–'}</td>
                    <td>{regeln.length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <h4 style={{ marginTop: 22 }}>Die {(bundle.regeln || []).length} Passungsregeln</h4>
        <div className="scroll">
          <table aria-label="Passungsregeln">
            <thead>
              <tr>
                <th>Regel</th>
                <th>Sagt</th>
                <th>Wirkung</th>
                <th>Grundlage</th>
              </tr>
            </thead>
            <tbody>
              {(bundle.regeln || []).map((r) => (
                <tr key={r.id}>
                  <td style={{ fontFamily: 'var(--display)', fontWeight: 700 }}>
                    {r.name}
                    <div className="muted" style={{ fontFamily: 'var(--mono)', fontWeight: 400, fontSize: 11.5 }}>
                      {r.id}
                    </div>
                  </td>
                  <td>
                    {r.text
                      // An example in parentheses ("(z. B. {methode})") names no method here: left out.
                      .replace(/\s*\(z\.\s*B\.\s*\{methode\}\)/g, '')
                      .replace(/^\{methode\}/, 'Die Methode')
                      .replace(/\{methode\}/g, 'die Methode')
                      // The goal is filled in when the rule fires; in the table it stays general.
                      .replace(/\{Begleitziel\}/g, 'ein Begleitziel')}
                    {r.keinTausch && (
                      <div className="muted" style={{ fontSize: 12.5 }}>
                        Warnt und zeigt Hilfe, die Methode bleibt im Ablauf.
                      </div>
                    )}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{WIRKUNG_TEXT[r.wirkung] || r.wirkung}</td>
                  <td>
                    {GRUNDLAGE_TEXT[r.grundlage] || r.grundlage}
                    {r.quelle && (
                      <div className="muted" style={{ fontSize: 12.5 }} data-zitat>
                        {r.quelle}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {/* 7c. Subgroups, planning profiles and accompanying goals (live from the bundle) */}
      <section style={unterabschnitt}>
        <h3>Teilgruppen, Planungsprofile und Begleitziele</h3>
        <h4 style={{ marginTop: 22 }}>Tausch oder Hilfe: was ein Merkmal der Lernenden bewirkt</h4>
        <p style={{ maxWidth: 'var(--prosa)' }}>
          Ein Merkmal einer Teilgruppe tauscht die Methode nur, wo ein Befund eine Grenze der Methode zeigt. Sonst bleibt die
          Methode, und die Teilgruppe bekommt eine Hilfe in derselben Methode. Jede Hilfe und jeder Tausch gilt als Anpassung
          nach E50 und wird mit den drei Befunden geprüft (Abschnitt Binnendifferenzierung); solange kein Beleg fachlich
          geprüft ist, bleibt die Anpassung „zu klären“.{' '}
          <InfoKnopf thema="Tausch oder Hilfe">
            Jede Zeile nennt ihre Grundlage. Eine Hilfe wird wieder zurückgenommen, sobald sie nicht mehr nötig ist.
          </InfoKnopf>
        </p>
        <div className="scroll">
          <table aria-label="Tausch oder Hilfe" style={{ fontSize: 14 }}>
            <thead>
              <tr>
                <th>Merkmal</th>
                <th>Antwort</th>
                <th>Was geschieht</th>
                <th>Grundlage</th>
              </tr>
            </thead>
            <tbody>
              {bundle.teilgruppen.merkmale.map((m) => (
                <tr key={m.id}>
                  <th scope="row" style={{ fontWeight: 600 }}>
                    {TEILGRUPPE_NAME[m.id] || m.id} <code style={{ fontSize: 12 }}>{m.id}</code>
                  </th>
                  <td style={{ whiteSpace: 'nowrap' }}>{m.antwort === 'tausch' ? 'Tausch' : 'Hilfe'}</td>
                  <td>{m.wohin}</td>
                  <td>
                    {GRUNDLAGE_TEXT[m.grundlage] || m.grundlage}
                    {m.quelle && (
                      <div className="muted" style={{ fontSize: 12.5 }} data-zitat>
                        {m.quelle}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              <tr>
                <th scope="row" style={{ fontWeight: 600 }}>
                  Alle übrigen Ausprägungen <code style={{ fontSize: 12 }}>sonst</code>
                </th>
                <td>Hilfe</td>
                <td>{bundle.teilgruppen.sonst.wohin}</td>
                <td>{GRUNDLAGE_TEXT[bundle.teilgruppen.sonst.grundlage]}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="muted" style={{ maxWidth: 'var(--prosa)', fontSize: 14 }}>
          Gesperrt: {bundle.teilgruppen.gesperrtText} Durchschnittliche oder unauffällige Ausprägungen ({bundle.teilgruppen.neutral.length})
          lösen nichts aus.
        </p>

        <h4 style={{ marginTop: 22 }}>Eintragsart Hilfe</h4>
        <p style={{ maxWidth: 'var(--prosa)' }}>
          Der Katalog führt zwei Eintragsarten. Eine <strong>Methode</strong> trägt eine Phase. Eine <strong>Hilfe</strong>{' '}
          trägt keine Phase: Sie hat keine Nachbedingung, erscheint in keinem Kettenschritt und kommt nie als eigener Schritt
          in einen Ablauf. Sie stützt Lernende innerhalb einer Methode. Gezählt wird getrennt ({katalogZahlenText(bundle.bausteine)}).{' '}
          <InfoKnopf thema="Eintragsart Hilfe">
            Sieht die Tabelle „Tausch oder Hilfe“ für ein Merkmal eine Hilfe vor, schlägt Schritt 3 des Baukastens sie der
            Teilgruppe vor, mit dem Satz, wann sie entfällt. Im Katalog hat die Eintragsart einen eigenen Filter. Die Maßnahmen
            der Binnendifferenzierungsmatrix gelten ebenfalls als Hilfen.
          </InfoKnopf>
        </p>
        <ul className="chips" aria-label="Hilfen im Katalog">
          {bundle.bausteine.filter(istHilfe).map((h) => (
            <li key={h.kennung}>
              <Link className="chip" to={`/methoden/${h.kennung}`}>
                {h.name}
              </Link>
            </li>
          ))}
        </ul>

        <h4 style={{ marginTop: 22 }}>Planungsprofile: {bundle.planungsprofile.profile.length} Bereiche, {bundle.planungsprofile.kernfelder.length} Kernfelder</h4>
        <p style={{ maxWidth: 'var(--prosa)' }}>
          Der Entwurf eines Plans hat in jedem Bereich dieselben Kernfelder. Das Planungsprofil gibt ihnen die Begriffe des
          Bereichs und ergänzt eigene Module. Es folgt aus der Bildungsstufe (in der Berufsbildung auch aus Wörtern wie
          „Betrieb“ im Text) oder wird angegeben; ein nur angenommenes Profil nennt die Antwort unter <code>pflichtangaben</code>.
        </p>
        <ol aria-label="Kernfelder des Entwurfs" style={{ paddingLeft: 20, fontSize: 14.5 }}>
          {bundle.planungsprofile.kernfelder.map((k) => (
            <li key={k.id}>{k.name}</li>
          ))}
        </ol>
        <div className="scroll">
          <table aria-label="Planungsprofile" style={{ fontSize: 14 }}>
            <thead>
              <tr>
                <th>Profil</th>
                <th>Bildungsstufe</th>
                <th>Einheit und größere Einheit</th>
                <th>Dokument</th>
                <th>Eigene Module</th>
                <th>Verbindlichkeit</th>
              </tr>
            </thead>
            <tbody>
              {bundle.planungsprofile.profile.map((p) => (
                <tr key={p.id}>
                  <th scope="row" style={{ fontWeight: 600 }}>
                    {PROFIL_NAME[p.id] || p.id} <code style={{ fontSize: 12 }}>{p.id}</code>
                  </th>
                  <td>{p.bildungsstufe.map((x) => labelOf('bildungsstufe', x)).join(', ')}</td>
                  <td>
                    {p.einheit}
                    <div className="muted" style={{ fontSize: 12.5 }}>
                      in: {p.groessereEinheit}
                    </div>
                  </td>
                  <td>{p.dokument}</td>
                  <td>{p.module.map((m) => m.name).join(', ')}</td>
                  <td className="muted">{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {bundle.planungsprofile.hinweis && (
          <p className="muted" style={{ maxWidth: 'var(--prosa)', fontSize: 14 }}>
            {bundle.planungsprofile.hinweis}
          </p>
        )}

        <h4 style={{ marginTop: 22 }}>Begleitziele: was nebenbei gefördert wird</h4>
        <p style={{ maxWidth: 'var(--prosa)' }}>
          Ein Begleitziel wählt nie die Kette und verdrängt keine Methode, die dem Ziel näher steht. Es ordnet nur unter
          gleichwertigen Methoden und schlägt für soziales Lernen und Selbstregulation einen kurzen Begleitstrang am Ende vor,
          den die Lehrkraft übernehmen kann.{' '}
          <InfoKnopf thema="Begleitziele">
            Für die Sprache nennt der Baukasten Hilfen, die in Schritt 3 den Phasen zugeordnet werden. Belegte Wirkungen stammen
            aus Programmen über mehrere Wochen; ein Begleitziel in einer einzelnen Stunde meldet die Regel „Begleitziel braucht
            Termine“.
          </InfoKnopf>
        </p>
        <div className="scroll">
          <table aria-label="Begleitziele" style={{ fontSize: 14 }}>
            <thead>
              <tr>
                <th>Begleitziel</th>
                <th>Was gemeint ist und woran die Methode es trägt</th>
                <th>Methoden, die es tragen</th>
              </tr>
            </thead>
            <tbody>
              {valuesOf('begleitziel').map((w) => (
                <tr key={w.id}>
                  <th scope="row" style={{ fontWeight: 600 }}>
                    {w.label} <code style={{ fontSize: 12 }}>{w.id}</code>
                  </th>
                  <td>{w.definition}</td>
                  <td>{nurMethoden(bundle.bausteine).filter((b) => traegtBegleitziel(b, w.id)).length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={unterabschnitt}>
        <h3>Überholt, aber im Umlauf</h3>
        <p style={{ maxWidth: 'var(--prosa)' }}>
          Diese Behauptungen tauchen in Methodensammlungen oft auf. Die App stützt sich nicht auf sie; Lerntypen sind als
          Merkmal einer Teilgruppe gesperrt.
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Verbreitete Behauptung</th>
                <th>Forschungsstand</th>
                <th>Beleg</th>
              </tr>
            </thead>
            <tbody>
              {OBSOLETE.map(([claim, status, ref]) => (
                <tr key={claim}>
                  <td><strong>{claim}</strong></td>
                  <td>{status}</td>
                  <td className="muted">{ref}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
