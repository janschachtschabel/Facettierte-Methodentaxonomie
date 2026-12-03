/**
 * Schritt „Material“: je Phase eine Zeile in voller Breite (Phase, Methode, Dauer, zugeordnetes Material) mit den
 * Knöpfen „Freies Material suchen“ und „Eigenes Material anlegen“. Gesucht und angelegt wird in der Seitenleiste
 * daneben, die beim Rollen stehen bleibt; in der schmalen Ansicht steht sie direkt unter der gewählten Phase.
 * Übernommene Hilfen für Teilgruppen stehen als Material ihrer Phase mit dem Namen der Gruppe.
 */
import type { ReactNode } from 'react';
import { getOerWwwUrl, type GeneratedMaterialItem, type OerResource } from '../../planner/scenarioModel.js';
import { safeExternalUrl } from '../../planner/safeUrl.js';

export interface MaterialPhase {
  key: string;
  nr: string;
  phaseLabel: string;
  methode: string;
  minuten: number;
  /** Eingebettete Methoden und Zweige: ihr Material steht bei dieser Phase. */
  unter: string[];
  neben?: boolean;
  /** Was Teilgruppen in dieser Phase anders tun (entschieden), je ein kurzer Satz. */
  gruppen: string[];
}

export type MaterialArt = 'oer' | 'material';

interface Props {
  phasen: MaterialPhase[];
  aktiv: string | null;
  art: MaterialArt;
  oerByStep: Record<string, OerResource[]>;
  generatedMaterials: GeneratedMaterialItem[];
  gruppeVon: (groupId: string) => string | undefined;
  onWahl: (key: string, art: MaterialArt) => void;
  onOerEntfernen: (stepKey: string, href: string) => void;
  onMaterialEntfernen: (id: string) => void;
  /** Suche und Anlegen für die gewählte Phase (ScenarioStudioPanel mode „resources“). */
  panel: ReactNode;
  schmal: boolean;
}

export function MaterialSchritt({ phasen, aktiv, art, oerByStep, generatedMaterials, gruppeVon, onWahl, onOerEntfernen, onMaterialEntfernen, panel, schmal }: Props) {
  const aktivePhase = phasen.find((p) => p.key === aktiv) ?? null;
  const seite = aktivePhase ? (
    <aside className="bk-mat-seite" aria-labelledby="bk-mat-seite-titel">
      <p className="muted bk-klein bk-num">
        Phase {aktivePhase.nr} · {aktivePhase.minuten} min
      </p>
      <h3 id="bk-mat-seite-titel">
        {art === 'oer' ? 'Freies Material für' : 'Eigenes Material für'} <span data-katalogtext>{aktivePhase.methode}</span>
      </h3>
      <div className="bk-mat-panel">{panel}</div>
    </aside>
  ) : null;

  return (
    <div className="bk-mat" data-aktiv={aktivePhase ? true : undefined}>
      <ol className="bk-mat-liste" aria-label="Material je Phase">
        {phasen.map((p) => {
          const keys = [p.key, ...p.unter];
          const oer = keys.flatMap((k) => (oerByStep[k] || []).map((o) => ({ k, o })));
          const eigen = generatedMaterials.filter((m) => keys.includes(m.stepKey));
          const istAktiv = p.key === aktiv;
          return (
            <li key={p.key} className="bk-mat-zeile" data-aktiv={istAktiv || undefined}>
              <div className="bk-mat-kopf">
                <p className="muted bk-klein bk-num">
                  {p.nr} · <span data-katalogtext>{p.phaseLabel}</span>
                  {p.minuten > 0 ? ` · ${p.minuten} min` : ''}
                </p>
                <h3 data-katalogtext>{p.methode}</h3>
                {p.gruppen.map((g) => (
                  <p key={g} className="bk-grp bk-klein">
                    {g}
                  </p>
                ))}
              </div>
              <div className="bk-mat-inhalt">
                {oer.length + eigen.length === 0 ? (
                  <p className="muted bk-klein">Noch kein Material.</p>
                ) : (
                  <ul className="bk-mat-items" aria-label={`Material zu ${p.methode}`}>
                    {oer.map(({ k, o }) => {
                      const href = getOerWwwUrl(o);
                      const sicher = safeExternalUrl(href);
                      return (
                        <li key={`${k}-${href}`}>
                          <span>
                            {sicher ? (
                              <a href={sicher} target="_blank" rel="noopener noreferrer">
                                {o.title}
                              </a>
                            ) : (
                              o.title
                            )}
                            <small>
                              {o.source === 'manual' ? 'Eigene Quelle' : 'Freies Material, WirLernenOnline'}
                              {o.license ? ` · ${o.license}` : ''}
                            </small>
                          </span>
                          <button type="button" className="bk-btn bk-btn--klein" aria-label={`${o.title} entfernen`} onClick={() => onOerEntfernen(k, href)}>
                            Entfernen
                          </button>
                        </li>
                      );
                    })}
                    {eigen.map((m) => {
                      const gruppe = m.groupId ? gruppeVon(m.groupId) : undefined;
                      return (
                        <li key={m.id}>
                          <span>
                            {m.title}
                            <small>
                              {m.materialType === 'hilfe' ? 'Hilfe' : 'Eigenes Material'}
                              {gruppe ? ` · für ${gruppe}` : ''}
                            </small>
                          </span>
                          <button type="button" className="bk-btn bk-btn--klein" aria-label={`${m.title} entfernen`} onClick={() => onMaterialEntfernen(m.id)}>
                            Entfernen
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              <div className="bk-mat-knoepfe no-print">
                <button
                  type="button"
                  className="bk-btn bk-btn--klein"
                  aria-pressed={istAktiv && art === 'oer'}
                  aria-label={`Freies Material suchen für ${p.methode}`}
                  onClick={() => onWahl(p.key, 'oer')}
                >
                  Freies Material suchen
                </button>
                <button
                  type="button"
                  className="bk-btn bk-btn--klein"
                  aria-pressed={istAktiv && art === 'material'}
                  aria-label={`Eigenes Material anlegen für ${p.methode}`}
                  onClick={() => onWahl(p.key, 'material')}
                >
                  Eigenes Material anlegen
                </button>
              </div>
              {schmal && istAktiv ? seite : null}
            </li>
          );
        })}
      </ol>
      {schmal ? null : (
        seite ?? (
          <aside className="bk-mat-seite bk-mat-seite--leer" aria-label="Material zuordnen">
            <p className="muted">Wähle bei einer Phase „Freies Material suchen“ oder „Eigenes Material anlegen“. Gesucht wird dann hier.</p>
          </aside>
        )
      )}
    </div>
  );
}
