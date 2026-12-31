/**
 * Schritt „Material“ (Jan, 31.12.2026): oben drei gleichrangige Wege, „Automatisch zuordnen“ (alle leeren Phasen auf
 * einmal), „Bei WirLernenOnline suchen“ und „Selbst erstellen“ (beide für die gewählte Phase). Darunter je Phase eine
 * Zeile (Phase, Methode, Dauer, zugeordnetes Material); die ganze Zeile wählt die Phase, beim Betreten ist es die erste.
 * Gesucht und erstellt wird in der Tafel daneben, die beim Rollen stehen bleibt; in der schmalen Ansicht steht sie
 * direkt unter der gewählten Phase. Übernommene Hilfen für Teilgruppen stehen als Material ihrer Phase mit dem Namen der Gruppe.
 */
import type { ReactNode } from 'react';
import { ListPlus, PenLine, Search } from 'lucide-react';
import { AutoErgebnis, type AutoErgebnisDaten } from './autoMaterial.js';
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
  /** „Automatisch zuordnen“ (useAutoMaterial). */
  auto: { laeuft: boolean; ergebnis: AutoErgebnisDaten | null; fehler: string | null; starte: () => void };
  /** Ein Sprachmodell ist hinterlegt: Phasen, die eine Vorlage brauchen, bekommen sie von der KI. */
  mitVorlagen?: boolean;
  onUebernehmen: (stepKey: string, item: OerResource) => void;
}

const WEGE: Array<{ art: MaterialArt; titel: string; zusatz: string }> = [
  { art: 'oer', titel: 'Bei WirLernenOnline suchen', zusatz: 'Freies Material für die gewählte Phase' },
  { art: 'material', titel: 'Selbst erstellen', zusatz: 'Vorlage ohne KI oder mit KI, für die gewählte Phase' }
];

export function MaterialSchritt({ phasen, aktiv, art, oerByStep, generatedMaterials, gruppeVon, onWahl, onOerEntfernen, onMaterialEntfernen, panel, schmal, auto, mitVorlagen, onUebernehmen }: Props) {
  const aktivePhase = phasen.find((p) => p.key === aktiv) ?? null;
  const seite = aktivePhase ? (
    <aside className="bk-mat-seite" aria-labelledby="bk-mat-seite-titel">
      <h3 id="bk-mat-seite-titel">
        <span className="bk-mat-seite-art">{art === 'oer' ? 'Freies Material für' : 'Eigenes Material für'}</span>{' '}
        <span data-katalogtext>{aktivePhase.methode}</span>
        <span className="muted bk-num bk-mat-seite-phase">
          {' '}
          · Phase {aktivePhase.nr}
          {aktivePhase.minuten > 0 ? ` · ${aktivePhase.minuten} min` : ''}
        </span>
      </h3>
      <div className="bk-mat-panel">{panel}</div>
    </aside>
  ) : null;

  return (
    <>
    <div className="bk-mat-wege no-print" role="group" aria-label="Wie du Material zuordnest">
      <button type="button" className="bk-mat-weg bk-mat-weg--auto" disabled={auto.laeuft || !phasen.length} onClick={() => auto.starte()}>
        <ListPlus className="ikon" size={18} strokeWidth={1.5} aria-hidden />
        <span>
          <strong>{auto.laeuft ? (mitVorlagen ? 'Ordnet zu und erstellt Vorlagen …' : 'Ordnet Material zu …') : 'Automatisch zuordnen'}</strong>
          <small>Für alle leeren Phasen auf einmal, je Phase höchstens zwei{mitVorlagen ? '; Vorlagen wie Beobachtungsbögen erstellt die KI' : ''}</small>
        </span>
      </button>
      {WEGE.map((w) => (
        <button
          key={w.art}
          type="button"
          className="bk-mat-weg"
          aria-pressed={art === w.art}
          disabled={!aktivePhase}
          onClick={() => aktivePhase && onWahl(aktivePhase.key, w.art)}
        >
          {w.art === 'oer' ? <Search className="ikon" size={18} strokeWidth={1.5} aria-hidden /> : <PenLine className="ikon" size={18} strokeWidth={1.5} aria-hidden />}
          <span>
            <strong>{w.titel}</strong>
            <small>{w.zusatz}</small>
          </span>
        </button>
      ))}
    </div>
    <AutoErgebnis ergebnis={auto.ergebnis} fehler={auto.fehler} oerByStep={oerByStep} onUebernehmen={onUebernehmen} />
    <div className="bk-mat" data-aktiv={aktivePhase ? true : undefined}>
      <ol className="bk-mat-liste" aria-label="Material je Phase">
        {phasen.map((p) => {
          const keys = [p.key, ...p.unter];
          const oer = keys.flatMap((k) => (oerByStep[k] || []).map((o) => ({ k, o })));
          const eigen = generatedMaterials.filter((m) => keys.includes(m.stepKey));
          const istAktiv = p.key === aktiv;
          return (
            <li key={p.key} className="bk-mat-zeile" data-aktiv={istAktiv || undefined}>
              <button
                type="button"
                className="bk-mat-kopf"
                aria-pressed={istAktiv}
                aria-label={`Phase ${p.nr} wählen: ${p.methode}`}
                onClick={() => onWahl(p.key, art)}
              >
                <span className="muted bk-klein bk-num bk-mat-kopf-zeile">
                  <span>
                    {p.nr} · <span data-katalogtext>{p.phaseLabel}</span>
                    {p.minuten > 0 ? ` · ${p.minuten} min` : ''}
                  </span>
                  {istAktiv && <span className="bk-mat-gewaehlt">Gewählt</span>}
                </span>
                <h3 data-katalogtext>{p.methode}</h3>
              </button>
              <div className="bk-mat-grp">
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
              {schmal && istAktiv ? seite : null}
            </li>
          );
        })}
      </ol>
      {schmal ? null : (
        seite ?? (
          <aside className="bk-mat-seite bk-mat-seite--leer" aria-label="Material zuordnen">
            <p className="muted">Wähle links eine Phase. Gesucht und erstellt wird dann hier.</p>
          </aside>
        )
      )}
    </div>
    </>
  );
}
