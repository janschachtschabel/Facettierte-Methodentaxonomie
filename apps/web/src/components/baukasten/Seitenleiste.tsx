/**
 * Seitenleiste der Arbeitsfläche (Paket 7) zur gewählten Phase: Ablauf der Methode Schritt für Schritt nach Rollen
 * (dazu, was aktive Teilgruppen anders tun), Prüfung für die Methode, Teilgruppen in dieser Phase mit
 * „Übernehmen“ und „Nicht übernehmen“, Material und der Weg zur Methodenseite, und „Methode tauschen“ mit nur den
 * Methoden, die in den Rahmen dieser Phase gehen.
 */
import type { ReactNode } from 'react';
import { SOZIALFORM_LABEL } from '../../planner/sozialformSchritt.js';
import { Link } from 'react-router-dom';
import { suchkern, type Baustein } from '@fmt/core';
import { useSuchdaten } from '../../data/SuchdatenContext.js';
import { TeilgruppenKarte } from '../suchkern/Baukasten3.js';
import { HINWEIS_ROLLEN, schritteNachRollen } from '../../planner/ablaufRollen.js';
import type { LearnerGroup, ScenarioPhaseRow } from '../../planner/scenarioModel.js';
import type { SpurZelle } from '../../planner/teilgruppenSpur.js';
import type { TauschKandidat } from '../../planner/tauschKandidaten.js';
import { KlassenMarke } from './KlassenMarke.js';

export interface PhasenGruppe {
  gruppe: LearnerGroup;
  /** Es gibt eine aktuelle Prüfung für diese Gruppe. */
  geprueft: boolean;
  /**
   * Die Stellen dieser Phase für die Gruppe (zellenAn): an einer Phase des Hauptablaufs auch eingebettete Methoden und
   * Zweige. Ohne Prüfung nur, was übernommen oder von Hand eingetragen ist.
   */
  zellen: SpurZelle[];
  /** Befunde des Adapters nach FMT 3.0 für diese Phase und Gruppe. */
  befund?: suchkern.TeilgruppenPruefung;
}

export interface TauschZustand {
  offen: boolean;
  /** Warum diese Phase nicht hier getauscht wird (eingebettete Methode, Zweig, Phase außerhalb des Hauptablaufs). */
  nichtHier?: string;
  kandidaten: TauschKandidat[] | null;
}

/** Freiwillige Sozialform je Phase (Jan, 2026-12-31): Werte wie im Kern (SOZIALFORMEN_SCHRITT), leer heißt frei. */
const SOZIALFORM_OPTIONEN: Array<[string, string]> = [['', 'frei (Vorschlag)'], ...Object.entries(SOZIALFORM_LABEL)];

export function Seitenleiste({
  row,
  block,
  begriffe,
  pruefung3,
  gruppen,
  blocksById,
  ohneAuswahl,
  materialZahl,
  tausch,
  onTauschOeffnen,
  onTauschen,
  onUebernehmen,
  onNichtUebernehmen,
  onZuruecknehmen,
  onMaterial,
  onTeilgruppen,
  klassenLabel,
  teilgruppenZuerst,
  nurKlasse,
  sozialform
}: {
  row: ScenarioPhaseRow | null;
  block?: Baustein;
  begriffe: { lehrende: string; lernende: string };
  pruefung3: ReactNode;
  gruppen: PhasenGruppe[];
  blocksById: Map<string, Baustein>;
  ohneAuswahl?: ReactNode;
  materialZahl: number;
  tausch: TauschZustand;
  onTauschOeffnen: () => void;
  onTauschen: (k: TauschKandidat) => void;
  /** Freiwillige Sozialform dieser Phase (leer: frei); ohne Angabe gibt es die Wahl nicht (etwa ohne Vorschlag des Kerns). */
  sozialform?: { wert: string; onWahl: (wert: string) => void; /** Formen, die Anzahl und Raum laut Eingabe zulassen; die übrigen bekommen nur einen Hinweis. */ moeglich?: readonly string[]; /** Erkannte Anzahl und Raum, für den Hinweis. */ rahmen?: string };
  onUebernehmen: (z: SpurZelle, g: LearnerGroup) => void;
  onNichtUebernehmen: (z: SpurZelle, g: LearnerGroup) => void;
  onZuruecknehmen: (z: SpurZelle, g: LearnerGroup) => void;
  onMaterial: () => void;
  onTeilgruppen: () => void;
  klassenLabel: (klasse: string) => string;
  /** Eine Zelle einer Teilgruppe ist gewählt: dann stehen die Teilgruppen gleich unter dem Kopf. */
  teilgruppenZuerst?: boolean;
  /**
   * Schritt „Methoden“: nur der Ablauf für die ganze Klasse. Teilgruppen und Materialsuche stehen dann nicht hier,
   * sondern in ihren eigenen Schritten; die Seitenleiste verweist nur darauf.
   */
  nurKlasse?: boolean;
}) {
  const { suchkern: b3, methode } = useSuchdaten();
  if (!row) {
    return (
      <aside className="bk-seite" aria-labelledby="bk-seite-titel">
        <h2 id="bk-seite-titel">Phase</h2>
        {ohneAuswahl ?? <p className="muted">Wähle eine Phase in der Zeitleiste.</p>}
      </aside>
    );
  }
  const schritte = schritteNachRollen(block?.durchfuehrung || []);
  // Im Ablauf stehen nur Gruppen, die eine andere Methode mit eigenen Schritten haben; Hilfen stehen einmal, unter „Teilgruppen in dieser Phase“.
  const abweichend = gruppen.flatMap(({ gruppe, zellen }) =>
    zellen.filter((z) => z.stepKey === row.key && (z.art === 'tausch' || z.art === 'eigen')).map((zelle) => ({ gruppe, zelle }))
  );
  /** Text einer Stelle samt Ort, wenn sie in einer eingebetteten Methode oder einem Zweig liegt. */
  const mitOrt = (z: SpurZelle) => (z.ort ? `${z.ort}: ${z.text}` : z.text);
  const schritteVon = (k?: string) => (k ? blocksById.get(k)?.durchfuehrung || [] : []);

  const teilgruppenTeil = (
      <section aria-labelledby="bk-seite-teilgruppen">
        <h3 id="bk-seite-teilgruppen">Teilgruppen in dieser Phase</h3>
        {gruppen.length === 0 ? (
          <p className="muted bk-klein">
            Keine Teilgruppe eingeschaltet.{' '}
            <button type="button" className="bk-link bk-klein" onClick={onTeilgruppen}>
              Teilgruppen einrichten
            </button>
          </p>
        ) : (
          gruppen.map(({ gruppe, geprueft, zellen, befund }) => {
            const abw = zellen.filter((z) => z.art !== 'gleich');
            return (
            <div key={gruppe.id} className="bk-abweichung">
              <strong>{gruppe.label}</strong>
              {!geprueft ? (
                <p className="bk-klein">{abw.length ? 'Noch nicht geprüft. Bisher übernommen:' : 'Noch nicht geprüft.'}</p>
              ) : !abw.length ? (
                <p className="bk-klein">Arbeitet wie alle.</p>
              ) : null}
              {abw.map((zelle) => (
                <div key={zelle.stepKey}>
                  <p className="bk-klein">
                    {mitOrt(zelle)}
                    {zelle.status !== 'offen' ? ` (${zelle.status === 'uebernommen' ? 'übernommen' : 'nicht übernommen'})` : ''}
                  </p>
                  {(zelle.art === 'hilfe' || zelle.art === 'tausch') && (
                    <div className="bk-aktionen">
                      {zelle.status === 'offen' ? (
                        <>
                          <button type="button" className="bk-btn bk-btn--klein" aria-label={`${mitOrt(zelle)} für ${gruppe.label} übernehmen`} onClick={() => onUebernehmen(zelle, gruppe)}>
                            Übernehmen
                          </button>
                          <button type="button" className="bk-btn bk-btn--klein" aria-label={`${mitOrt(zelle)} für ${gruppe.label} nicht übernehmen`} onClick={() => onNichtUebernehmen(zelle, gruppe)}>
                            Nicht übernehmen
                          </button>
                        </>
                      ) : (
                        <button type="button" className="bk-btn bk-btn--klein" aria-label={`Entscheidung zu ${mitOrt(zelle)} für ${gruppe.label} zurücknehmen`} onClick={() => onZuruecknehmen(zelle, gruppe)}>
                          Entscheidung zurücknehmen
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
              {befund && b3 && (
                <details className="bk-auf" style={{ marginTop: 'var(--s2)' }}>
                  <summary>Befunde der Prüfung</summary>
                  <div data-suchkern-bereich="teilgruppe-phase">
                    <TeilgruppenKarte t={befund} ui={b3.uiTexte} phase={`${row.orderLabel} · ${row.methodName}`} />
                  </div>
                </details>
              )}
            </div>
            );
          })
        )}
        {gruppen.length > 0 && (
          <p className="bk-klein" style={{ marginTop: 'var(--s2)' }}>
            <button type="button" className="bk-link bk-klein" onClick={onTeilgruppen}>
              Alle Möglichkeiten, auch eine andere Methode je Teilgruppe, im Schritt „Teilgruppen“
            </button>
          </p>
        )}
      </section>
  );

  const ablaufTeil = (
      <section aria-labelledby="bk-seite-ablauf">
        <h3 id="bk-seite-ablauf">So läuft die Methode ab</h3>
        {schritte.length ? (
          <>
            <ol className="bk-rollen">
              {schritte.map((s) => (
                <li key={s.nr}>
                  <span className="bk-rollen-nr bk-num">{s.nr}</span>
                  <dl className="bk-rolle">
                    {s.wer === 'gemeinsam' ? (
                      <>
                        <dt>Gemeinsam</dt>
                        <dd data-katalogtext>{s.text}</dd>
                      </>
                    ) : s.wer === 'vorbereitung' ? (
                      <>
                        <dt>Vorbereitung</dt>
                        <dd data-katalogtext>{s.text}</dd>
                      </>
                    ) : (
                      // Nur die Rolle, die laut Katalog handelt; die allgemeine Begleitung der anderen steht einmal darunter.
                      <>
                        <dt>{s.wer === 'lehrkraft' ? begriffe.lehrende : begriffe.lernende}</dt>
                        <dd data-katalogtext>{s.text}</dd>
                      </>
                    )}
                  </dl>
                </li>
              ))}
            </ol>
            <p className="muted bk-klein" style={{ marginTop: 'var(--s3)' }}>
              {HINWEIS_ROLLEN}
            </p>
          </>
        ) : (
          <p className="muted">Der Katalog nennt für diese Methode keine Schritte.</p>
        )}
        {abweichend.map(({ gruppe, zelle }) => (
          <div key={gruppe.id} className="bk-abweichung">
            <strong>{gruppe.label}</strong>
            <p>
              {zelle.text}
              {zelle.status === 'offen' ? ' (Vorschlag, noch nicht entschieden)' : zelle.status === 'abgelehnt' ? ' (nicht übernommen)' : ''}
            </p>
            {zelle.art === 'tausch' && zelle.vorschlag && (
              <ol className="bk-klein" style={{ margin: 'var(--s1) 0 0', paddingLeft: '1.2em' }}>
                {schritteVon(zelle.vorschlag.zuKennung).map((t) => (
                  <li key={t} data-katalogtext>
                    {t}
                  </li>
                ))}
              </ol>
            )}
          </div>
        ))}
        {(block?.material?.length || block?.hinweis) && (
          <details className="bk-auf" style={{ marginTop: 'var(--s3)' }}>
            <summary>Material und Hinweise der Methode</summary>
            {block?.material?.length ? (
              <p className="bk-klein">
                <strong>Material:</strong> <span data-katalogtext>{block.material.join(', ')}</span>
              </p>
            ) : null}
            {block?.hinweis ? (
              <p className="bk-klein" style={{ marginTop: 'var(--s2)' }} data-katalogtext>
                {block.hinweis}
              </p>
            ) : null}
          </details>
        )}
      </section>
  );

  // Lernhandlungen, die die Methode laut Katalog anbietet (F03): eine Eigenschaft der Methode, nicht des Vorhabens.
  const m3 = row.methodId ? methode(row.methodId) : undefined;
  const lhMethode = m3 && b3 ? [...new Set(suchkern.lernhandlungen(m3).map((l) => suchkern.begriffLabel(l.handlung, b3)))] : [];

  const tauschListe = tausch.kandidaten ? (
              <div data-suchkern-bereich="tausch">
                {tausch.kandidaten.length === 0 ? (
                  <p className="bk-klein" style={{ marginTop: 'var(--s3)' }}>
                    Keine weitere Methode für diese Phase: Keine andere Methode deckt Lernfunktion, Zeit, Gruppengröße und Raum dieser Phase.
                  </p>
                ) : (
                  <ul className="bk-kandidaten">
                    {tausch.kandidaten.map((k) => (
                      <li key={k.baustein}>
                        <span>
                          <span data-katalogtext>{k.name}</span>
                          <small>
                            <span className="bk-num">{k.dauerMin} min</span>
                            {k.klasse ? (
                              <>
                                {' · '}
                                <KlassenMarke klasse={k.klasse} label={klassenLabel(k.klasse)} />
                              </>
                            ) : null}
                            {k.warnungen.length ? ` · ${k.warnungen.length} ${k.warnungen.length === 1 ? 'Hinweis' : 'Hinweise'}` : ''}
                          </small>
                        </span>
                        <button type="button" className="bk-btn bk-btn--klein" aria-label={`${k.name} einsetzen`} onClick={() => onTauschen(k)}>
                          Einsetzen
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
  ) : null;

  const sozialformWahl = sozialform ? (
    <label className="bk-klein bk-seite-sozialform">
      <span className="muted">Sozialform dieser Phase</span>{' '}
      <select value={sozialform.wert} onChange={(e) => sozialform.onWahl(e.target.value)}>
        {SOZIALFORM_OPTIONEN.map(([wert, label]) => {
          // Nur ein Hinweis, keine Sperre: Anzahl und Raum können falsch gelesen sein, die Wahl der Lehrkraft gilt.
          const eherNicht = wert !== '' && sozialform.moeglich != null && !sozialform.moeglich.includes(wert);
          return (
            <option
              key={wert}
              value={wert}
              title={
                eherNicht
                  ? `Laut Eingabe${sozialform.rahmen ? ` (erkannt: ${sozialform.rahmen})` : ''} gibt es für diese Phase keine Methode in dieser Form. Du kannst sie trotzdem wählen.`
                  : undefined
              }
            >
              {eherNicht ? `${label} (laut Eingabe eher nicht)` : label}
            </option>
          );
        })}
      </select>
    </label>
  ) : null;

  const tauschTeil = (
      <section aria-labelledby="bk-seite-tausch">
        <h3 id="bk-seite-tausch">Andere Methode</h3>
        {tausch.nichtHier ? (
          <p className="bk-klein muted">{tausch.nichtHier}</p>
        ) : (
          <>
            {sozialformWahl}
            <button type="button" className="bk-btn bk-btn--klein" aria-expanded={tausch.offen} onClick={onTauschOeffnen}>
              Methode tauschen
            </button>
            {tausch.offen && tausch.kandidaten && tauschListe}
          </>
        )}
      </section>
  );

  // Schritt Methoden (Jan, 2026-12-03): Ablauf breit, rechts schmal die Prüfung; Tausch und Methodenseite im Kopf;
  // Material kommt erst im Schritt Material.
  if (nurKlasse) {
    return (
      <aside className="bk-seite bk-seite--methoden" aria-labelledby="bk-seite-titel">
        <section className="bk-seite-kopf bk-seite-kopf--zeile">
          <div>
            <p className="muted bk-klein">
              Phase {row.orderLabel} · <span data-katalogtext>{row.phaseLabel}</span> · <span className="bk-num">{row.durationMin} min</span>
            </p>
            <h2 id="bk-seite-titel" data-katalogtext>
              {row.methodName}
            </h2>
            {row.socialForm ? (
              <p className="muted bk-klein" data-katalogtext>
                {row.socialForm}
              </p>
            ) : null}
          </div>
          <div className="bk-aktionen bk-seite-kopf-aktionen">
            {tausch.nichtHier ? null : (
              <button type="button" className="bk-btn bk-btn--klein" aria-expanded={tausch.offen} onClick={onTauschOeffnen}>
                Methode tauschen
              </button>
            )}
            {row.methodId && (
              <Link className="bk-link bk-klein" to={`/methoden/${row.methodId}`}>
                Zur Methodenseite
              </Link>
            )}
          </div>
        </section>
        {tausch.nichtHier ? <p className="bk-klein muted bk-seite-voll">{tausch.nichtHier}</p> : null}
        {sozialformWahl ? <div className="bk-seite-voll">{sozialformWahl}</div> : null}
        {tausch.offen && tausch.kandidaten ? <div className="bk-seite-voll">{tauschListe}</div> : null}
        {ablaufTeil}
        {b3 && (
          <section aria-labelledby="bk-seite-pruefung" className="bk-seite-pruefung">
            <h3 id="bk-seite-pruefung">Prüfung dieser Methode</h3>
            {lhMethode.length > 0 && (
              <p className="bk-klein">
                <span className="muted">Lernhandlung der Methode:</span> {lhMethode.join(', ')}
              </p>
            )}
            {pruefung3}
          </section>
        )}
      </aside>
    );
  }

  return (
    <aside className="bk-seite" aria-labelledby="bk-seite-titel">
      <section className="bk-seite-kopf">
        <p className="muted bk-klein">
          Phase {row.orderLabel} · <span data-katalogtext>{row.phaseLabel}</span> · <span className="bk-num">{row.durationMin} min</span>
        </p>
        <h2 id="bk-seite-titel" data-katalogtext>
          {row.methodName}
        </h2>
        {row.socialForm ? (
          <p className="muted bk-klein" data-katalogtext>
            {row.socialForm}
          </p>
        ) : null}
      </section>

      {teilgruppenZuerst ? teilgruppenTeil : null}

      {ablaufTeil}

      {b3 && (
        <section aria-labelledby="bk-seite-pruefung">
          <h3 id="bk-seite-pruefung">Prüfung dieser Methode</h3>
          {pruefung3}
        </section>
      )}

      {teilgruppenZuerst || nurKlasse ? null : teilgruppenTeil}

      {nurKlasse ? (
        <section aria-labelledby="bk-seite-material">
          <h3 id="bk-seite-material">Material</h3>
          <p className="bk-klein muted">
            {materialZahl ? `${materialZahl} ${materialZahl === 1 ? 'Material' : 'Materialien'} angehängt. ` : ''}Material ordnest du im Schritt Material zu.
          </p>
          {row.methodId && (
            <p className="bk-klein" style={{ marginTop: 'var(--s2)' }}>
              <Link className="bk-link bk-klein" to={`/methoden/${row.methodId}`}>
                Zur Methodenseite
              </Link>
            </p>
          )}
        </section>
      ) : (
      <section aria-labelledby="bk-seite-material">
        <h3 id="bk-seite-material">Material und freie Inhalte</h3>
        <p className="bk-klein muted">
          {materialZahl ? `${materialZahl} ${materialZahl === 1 ? 'Material' : 'Materialien'} angehängt.` : 'Noch nichts angehängt.'}
        </p>
        <div className="bk-aktionen">
          <button type="button" className="bk-btn bk-btn--klein" onClick={onMaterial}>
            Material für diese Phase suchen
          </button>
          {row.methodId && (
            <Link className="bk-link bk-klein" to={`/methoden/${row.methodId}`}>
              Zur Methodenseite
            </Link>
          )}
        </div>
      </section>
      )}

      {tauschTeil}
    </aside>
  );
}
