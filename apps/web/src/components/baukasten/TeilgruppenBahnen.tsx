/**
 * Schwimmbahnen der Teilgruppen im Schritt „Teilgruppen“: oben die Bahn „Alle“ mit den Phasen, darunter je Teilgruppe
 * eine Bahn. Jede Zelle zeigt den Vorschlag des Baukastens (wie alle, Hilfe in derselben Methode, andere Methode) und
 * eine Auswahlliste mit allen Möglichkeiten: Vorschlag übernehmen, offen lassen, wie alle arbeiten oder eine andere
 * Methode für genau diese Teilgruppe. Die Bahnen tragen selbst nichts ein; jede Wahl geht über die Handler der Seite.
 */
import { useMemo } from 'react';
import { HILFE_ALLGEMEIN, HILFE_METHODE, hilfenGeltung, scoreDifferentiationMatrix, type Baustein, type Hilfe } from '@fmt/core';
import { InfoKnopf } from '../InfoKnopf.js';
import type { LearnerGroup, ScenarioPhaseRow, SubgroupMethodMap } from '../../planner/scenarioModel.js';
import type { Spur, SpurZelle } from '../../planner/teilgruppenSpur.js';
import type { NebenPhase, ZeitPhase } from '../../planner/zeitleiste.js';
import { parallelMethoden, weitereMethoden, type KandidatenRahmen } from '../../planner/kandidaten.js';

export interface BahnGruppe {
  gruppe: LearnerGroup;
  spur: Spur | null;
  hinweis?: string;
}

interface Props {
  haupt: ZeitPhase[];
  /** Phasen außerhalb des Hauptablaufs (Wiederkehr, Begleitstrang): ihre Vorschläge stehen unter den Bahnen. */
  neben?: NebenPhase[];
  rows: ScenarioPhaseRow[];
  bahnen: BahnGruppe[];
  subgroupMethods: SubgroupMethodMap;
  veraltet: boolean;
  allBlocks: Baustein[];
  kandidaten?: KandidatenRahmen;
  maxTechnik?: string;
  ohneInternet?: boolean;
  ohneKI?: boolean;
  methodName: (kennung: string) => string;
  onUebernehmen: (z: SpurZelle, g: LearnerGroup) => void;
  onAblehnen: (z: SpurZelle, g: LearnerGroup) => void;
  onZuruecknehmen: (z: SpurZelle, g: LearnerGroup) => void;
  onMethode: (stepKey: string, groupId: string, kennung: string | null) => void;
  onPruefen: () => void;
  onProfil: () => void;
}

const KOPF: Record<SpurZelle['art'], string> = {
  gleich: 'Wie alle',
  hilfe: 'Hilfe in derselben Methode',
  tausch: 'Andere Methode',
  eigen: 'Eigene Methode',
  mehrere: 'Mehrere Abweichungen'
};

/** Der Inhalt ohne die vorangestellte Art („Hilfe: …“ wird zu „…“). */
const inhalt = (text: string) => text.replace(/^(Hilfe|Andere Methode|Eigene Methode):\s*/, '');

/** Grenze der Hilfe mit dem Namen der Methode: allgemein, für jede Methode gleich, nicht für diese ausgearbeitet. */
export function hilfeGrenze(methode?: string): string {
  if (!methode) return HILFE_ALLGEMEIN;
  return `Diese Hilfe ist allgemein: Sie kommt aus der Binnendifferenzierungsmatrix, ist für die Teilgruppe in jeder Methode gleich und nicht für „${methode}“ ausgearbeitet. Geprüft ist nur, dass sie der Sozialform der Methode nicht widerspricht. Du kannst sie annehmen und selbst an die Methode anpassen oder unten eine andere Methode für die Gruppe wählen.`;
}

/** Etikett und Info-Text der Hilfen einer Zelle: für die Methode abgeleitet, allgemein oder beides. */
export function hilfeEtikett(hilfen: readonly Hilfe[], methode?: string): { etikett: string; thema: string; text: string } {
  const g = hilfenGeltung(hilfen);
  if (g === 'methode') return { etikett: 'für diese Methode', thema: 'Hilfe für diese Methode', text: HILFE_METHODE };
  if (g === 'gemischt') {
    const eigen = hilfen.filter((h) => h.bezug === 'methode').length;
    return {
      etikett: 'teils allgemein',
      thema: 'Hilfen für diese Methode und allgemeine Hilfen',
      text: `${eigen === 1 ? 'Eine der Hilfen ist' : `${eigen} der Hilfen sind`} für diese Methode abgeleitet. ${HILFE_METHODE} Die übrigen sind allgemein. ${hilfeGrenze(methode)}`
    };
  }
  return { etikett: 'allgemein', thema: 'Allgemeine Hilfe', text: hilfeGrenze(methode) };
}

/** Die Zelle der Phase selbst (nicht eingebettete Methoden oder Zweige). */
function hauptZelle(z: SpurZelle, key: string): SpurZelle {
  if (!z.teile) return z;
  return z.teile.find((t) => t.stepKey === key) ?? { stepKey: key, art: 'gleich', text: 'wie alle', status: 'uebernommen' };
}

/** Wert der Auswahlliste für den Stand einer Zelle. */
export function auswahlWert(z: SpurZelle, eingetragen: string | undefined): string {
  if (z.art === 'eigen' && eingetragen) return `m:${eingetragen}`;
  if (z.art === 'hilfe' || z.art === 'tausch') {
    if (z.status === 'uebernommen') return 'vorschlag';
    if (z.status === 'abgelehnt') return 'gleich';
    return 'offen';
  }
  return 'gleich';
}

export function TeilgruppenBahnen({
  haupt,
  neben = [],
  rows,
  bahnen,
  subgroupMethods,
  veraltet,
  allBlocks,
  kandidaten,
  maxTechnik,
  ohneInternet,
  ohneKI,
  methodName,
  onUebernehmen,
  onAblehnen,
  onZuruecknehmen,
  onMethode,
  onPruefen,
  onProfil
}: Props) {
  const rowByKey = useMemo(() => new Map(rows.map((r) => [r.key, r])), [rows]);

  // Je Phase die Methoden, die die Lehrkraft für eine Teilgruppe wählen kann (gleiche Lernfunktion, passende Dauer,
  // vom Kern im Rahmen der Situation zugelassen); je Phase und Gruppe dazu die für diese Gruppe gleichwertigen.
  const weitere = useMemo(() => {
    const m = new Map<string, Baustein[]>();
    if (!kandidaten) return m;
    for (const p of haupt) {
      const r = rowByKey.get(p.key);
      if (r) m.set(p.key, weitereMethoden(r, allBlocks, kandidaten).slice(0, 40));
    }
    return m;
  }, [haupt, rowByKey, allBlocks, kandidaten]);

  const gleichwertig = useMemo(() => {
    const m = new Map<string, Array<{ kennung: string; name: string }>>();
    if (!kandidaten) return m;
    for (const { gruppe } of bahnen) {
      let matrix: ReturnType<typeof scoreDifferentiationMatrix> | null = null;
      try {
        matrix = scoreDifferentiationMatrix({ personaId: gruppe.personaId, selectedValues: gruppe.matrixValues, maxTechnik, ohneInternet, ohneKI, limit: 5 });
      } catch {
        matrix = null;
      }
      if (!matrix) continue;
      for (const p of haupt) {
        const r = rowByKey.get(p.key);
        if (!r?.block) continue;
        try {
          const alt = parallelMethoden(matrix, r, gruppe, allBlocks, kandidaten, 4).alternativen;
          m.set(`${p.key}|${gruppe.id}`, alt.map((a) => ({ kennung: a.kennung, name: a.name })));
        } catch {
          // ohne Prüfung keine gleichwertigen Methoden
        }
      }
    }
    return m;
  }, [bahnen, haupt, rowByKey, allBlocks, kandidaten, maxTechnik, ohneInternet, ohneKI]);

  const waehle = (z: SpurZelle, g: LearnerGroup, wert: string, eingetragen: string | undefined) => {
    const vorher = auswahlWert(z, eingetragen);
    if (wert === vorher) return;
    // Erst den bisherigen Stand lösen, dann den neuen setzen.
    if (z.art === 'eigen' || (eingetragen && !(z.art === 'tausch' && z.vorschlag?.zuKennung === eingetragen))) onMethode(z.stepKey, g.id, null);
    else if (z.status !== 'offen' && (z.art === 'hilfe' || z.art === 'tausch')) onZuruecknehmen(z, g);
    if (wert === 'vorschlag') onUebernehmen({ ...z, status: 'offen' }, g);
    else if (wert === 'gleich') {
      if (z.art === 'hilfe' || z.art === 'tausch') onAblehnen(z, g);
    } else if (wert.startsWith('m:')) {
      const k = wert.slice(2);
      if (z.art === 'tausch' && z.vorschlag?.zuKennung === k) onUebernehmen({ ...z, status: 'offen' }, g);
      else onMethode(z.stepKey, g.id, k);
    }
  };

  const nebenStellen = neben.flatMap((phase) =>
    bahnen.flatMap(({ gruppe, spur }) =>
      spur?.geprueft && !veraltet ? spur.alle.filter((z) => z.stepKey === phase.key && z.art !== 'gleich').map((zelle) => ({ gruppe, zelle, phase })) : []
    )
  );

  const spalten = `minmax(11rem, 14rem) repeat(${haupt.length}, minmax(13.5rem, 1fr))`;

  return (
    <div className="bk-bahnen-rolle">
      <div className="bk-bahnen" role="table" aria-label="Teilgruppen je Phase" style={{ gridTemplateColumns: spalten }}>
        <div role="row" className="bk-bahn bk-bahn--alle">
          <div role="columnheader" className="bk-bahn-name">
            Alle
            <small>
              {haupt.length === 1 ? '1 Phase' : `${haupt.length} Phasen`} · {haupt.reduce((s, p) => s + p.minuten, 0)} min
            </small>
          </div>
          {haupt.map((p) => (
            <div key={p.key} role="columnheader" className="bk-bahn-phase">
              <span className="bk-num muted bk-klein">
                Phase {p.nr} · {p.minuten} min
              </span>
              <b data-katalogtext>{p.name}</b>
            </div>
          ))}
        </div>

        {bahnen.map(({ gruppe, spur, hinweis }) => {
          const geprueft = Boolean(spur?.geprueft) && !veraltet;
          return (
            <div key={gruppe.id} role="row" className="bk-bahn">
              <div role="rowheader" className="bk-bahn-name">
                {gruppe.label}
                <small>
                  {gruppe.count ? `${gruppe.count} Lernende · ` : ''}
                  {!spur
                    ? 'ausgeschaltet'
                    : hinweis
                      ? 'ohne Profil'
                      : !geprueft
                        ? 'noch nicht geprüft'
                        : spur.abweichungen === 0
                          ? 'arbeitet überall wie alle'
                          : `${spur.abweichungen} ${spur.abweichungen === 1 ? 'Abweichung' : 'Abweichungen'}${spur.offen ? `, ${spur.offen} offen` : ''}`}
                </small>
              </div>
              {!spur ? (
                <div role="cell" className="bk-bahn-leer" style={{ gridColumn: `span ${haupt.length}` }}>
                  Ausgeschaltet: die Gruppe arbeitet wie alle.
                </div>
              ) : hinweis ? (
                <div role="cell" className="bk-bahn-leer" style={{ gridColumn: `span ${haupt.length}` }}>
                  <span>{hinweis}</span>
                  <button type="button" className="bk-btn bk-btn--klein" onClick={onProfil}>
                    Profil wählen
                  </button>
                </div>
              ) : !geprueft ? (
                <div role="cell" className="bk-bahn-leer" style={{ gridColumn: `span ${haupt.length}` }}>
                  <span>{veraltet ? 'Ablauf oder Teilgruppen haben sich geändert.' : 'Die Vorschläge für diese Teilgruppe fehlen noch.'}</span>
                  <button type="button" className="bk-btn bk-btn--klein" onClick={onPruefen}>
                    Vorschläge holen
                  </button>
                </div>
              ) : (
                spur.zellen.map((gebuendelt) => {
                  const p = haupt.find((x) => x.key === gebuendelt.stepKey);
                  const z = hauptZelle(gebuendelt, gebuendelt.stepKey);
                  const weitereStellen = (gebuendelt.teile ?? []).filter((t) => t.stepKey !== gebuendelt.stepKey && t.art !== 'gleich');
                  const eingetragen = subgroupMethods[z.stepKey]?.[gruppe.id];
                  const wert = auswahlWert(z, eingetragen || undefined);
                  const hatVorschlag = z.art === 'hilfe' || z.art === 'tausch';
                  const zustand = hatVorschlag ? z.status : z.art === 'eigen' ? 'uebernommen' : 'gleich';
                  const liste = weitere.get(z.stepKey) ?? [];
                  const gw = gleichwertig.get(`${z.stepKey}|${gruppe.id}`) ?? [];
                  const gwSet = new Set(gw.map((x) => x.kennung));
                  if (z.vorschlag) gwSet.add(z.vorschlag.zuKennung);
                  const eigeneDabei = eingetragen && ![...gwSet, ...liste.map((b) => b.kennung)].includes(eingetragen);
                  const label = `Andere Methode für ${gruppe.label} in Phase ${p?.nr ?? ''}`;
                  return (
                    <div key={gebuendelt.stepKey} role="cell" className="bk-bahn-zelle" data-art={z.art} data-zustand={zustand}>
                      <span className="bk-bahn-phasename bk-klein muted" data-katalogtext>
                        Phase {p?.nr} · {p?.name}
                      </span>
                      <span className="bk-bahn-kopf">
                        {hatVorschlag && z.status === 'offen' ? 'Vorschlag: ' : ''}
                        {KOPF[z.art]}
                        {z.art === 'hilfe' && (
                          <>
                            {' '}
                            {(() => {
                              const h = hilfeEtikett(z.antwort?.hilfen ?? [], rowByKey.get(z.stepKey)?.methodName || p?.name);
                              return (
                                <>
                                  <span className="bk-klein muted">· {h.etikett}</span> <InfoKnopf thema={h.thema}>{h.text}</InfoKnopf>
                                </>
                              );
                            })()}
                          </>
                        )}
                      </span>
                      {z.art !== 'gleich' && (
                        <span className="bk-bahn-text" title={z.text} data-katalogtext>
                          {inhalt(z.text)}
                        </span>
                      )}
                      {hatVorschlag && z.antwort?.grund && (
                        <span className="bk-bahn-grund bk-klein" data-katalogtext>
                          <b>Warum:</b> {z.antwort.grund}
                        </span>
                      )}
                      <div className="bk-bahn-aktion">
                        {hatVorschlag && wert === 'offen' && (
                          <>
                            <button
                              type="button"
                              className="bk-btn bk-btn--klein bk-btn--haupt"
                              aria-label={`Vorschlag für ${gruppe.label} in Phase ${p?.nr ?? ''} annehmen`}
                              onClick={() => waehle(z, gruppe, 'vorschlag', eingetragen || undefined)}
                            >
                              Vorschlag annehmen
                            </button>
                            <button
                              type="button"
                              className="bk-link bk-klein"
                              aria-label={`Vorschlag für ${gruppe.label} in Phase ${p?.nr ?? ''} nicht annehmen: wie alle`}
                              onClick={() => waehle(z, gruppe, 'gleich', eingetragen || undefined)}
                            >
                              Nicht nötig: wie alle
                            </button>
                          </>
                        )}
                        {hatVorschlag && wert === 'vorschlag' && (
                          <>
                            <span className="bk-bahn-stand">✓ Angenommen</span>
                            <button type="button" className="bk-link bk-klein" onClick={() => waehle(z, gruppe, 'offen', eingetragen || undefined)}>
                              zurücknehmen
                            </button>
                          </>
                        )}
                        {hatVorschlag && wert === 'gleich' && (
                          <>
                            <span className="bk-bahn-stand">Nicht angenommen: arbeitet wie alle</span>
                            <button type="button" className="bk-link bk-klein" onClick={() => waehle(z, gruppe, 'offen', eingetragen || undefined)}>
                              zurücknehmen
                            </button>
                          </>
                        )}
                        {z.art === 'eigen' && (
                          <>
                            <span className="bk-bahn-stand">✓ Selbst gewählt</span>
                            <button type="button" className="bk-link bk-klein" onClick={() => waehle(z, gruppe, 'gleich', eingetragen || undefined)}>
                              zurück zu „wie alle“
                            </button>
                          </>
                        )}
                      </div>
                      <label className="sr-only" htmlFor={`bk-wahl-${gruppe.id}-${z.stepKey}`}>
                        {label}
                      </label>
                      <select
                        id={`bk-wahl-${gruppe.id}-${z.stepKey}`}
                        className="bk-feld bk-bahn-wahl"
                        value={wert.startsWith('m:') ? wert : ''}
                        onChange={(e) => e.target.value && waehle(z, gruppe, e.target.value, eingetragen || undefined)}
                      >
                        <option value="">Andere Methode wählen …</option>
                        {eigeneDabei && <option value={`m:${eingetragen}`}>Eigene Methode: {methodName(eingetragen as string)}</option>}
                        {gw.length > 0 && (
                          <optgroup label="Für diese Gruppe gleichwertig geprüft">
                            {gw.map((a) => (
                              <option key={a.kennung} value={`m:${a.kennung}`}>
                                ★ {a.name}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        {liste.filter((b) => !gwSet.has(b.kennung)).length > 0 && (
                          <optgroup label="Gleicher Zweck, ohne Gleichwertigkeitsprüfung">
                            {liste
                              .filter((b) => !gwSet.has(b.kennung))
                              .map((b) => (
                                <option key={b.kennung} value={`m:${b.kennung}`}>
                                  {b.name}
                                </option>
                              ))}
                          </optgroup>
                        )}
                      </select>
                      {weitereStellen.length > 0 && (
                        <ul className="bk-bahn-weitere">
                          {weitereStellen.map((t) => (
                            <li key={t.stepKey}>
                              <span className="bk-klein">
                                {t.ort ? `${t.ort}: ` : ''}
                                {t.text}
                              </span>
                              {t.status === 'offen' && (t.art === 'hilfe' || t.art === 'tausch') ? (
                                <span className="bk-aktionen">
                                  <button type="button" className="bk-btn bk-btn--klein" aria-label={`${t.text} für ${gruppe.label} übernehmen`} onClick={() => onUebernehmen(t, gruppe)}>
                                    Übernehmen
                                  </button>
                                  <button type="button" className="bk-btn bk-btn--klein" aria-label={`${t.text} für ${gruppe.label} nicht übernehmen`} onClick={() => onAblehnen(t, gruppe)}>
                                    Nicht übernehmen
                                  </button>
                                </span>
                              ) : (
                                <button type="button" className="bk-link bk-klein" onClick={() => onZuruecknehmen(t, gruppe)}>
                                  {t.status === 'uebernommen' ? 'übernommen · zurücknehmen' : 'nicht übernommen · zurücknehmen'}
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
      {nebenStellen.length > 0 && (
        <div className="bk-bahnen-neben">
          <strong className="bk-klein">Außerhalb des Hauptablaufs</strong>
          <ul className="bk-bahn-weitere">
            {nebenStellen.map(({ gruppe, zelle, phase }) => (
              <li key={`${gruppe.id}|${zelle.stepKey}`}>
                <span className="bk-klein">
                  <b>{gruppe.label}</b> · <span data-katalogtext>{phase.name}</span> ({phase.art === 'wiederkehr' ? 'Wiederkehr' : 'Begleitstrang'}): {zelle.text}
                </span>
                {zelle.status === 'offen' && (zelle.art === 'hilfe' || zelle.art === 'tausch') ? (
                  <span className="bk-aktionen">
                    <button type="button" className="bk-btn bk-btn--klein" aria-label={`${zelle.text} für ${gruppe.label} in ${phase.name} übernehmen`} onClick={() => onUebernehmen(zelle, gruppe)}>
                      Übernehmen
                    </button>
                    <button type="button" className="bk-btn bk-btn--klein" aria-label={`${zelle.text} für ${gruppe.label} in ${phase.name} nicht übernehmen`} onClick={() => onAblehnen(zelle, gruppe)}>
                      Nicht übernehmen
                    </button>
                  </span>
                ) : (
                  <button type="button" className="bk-link bk-klein" onClick={() => onZuruecknehmen(zelle, gruppe)}>
                    {zelle.status === 'uebernommen' ? 'übernommen · zurücknehmen' : 'nicht übernommen · zurücknehmen'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}