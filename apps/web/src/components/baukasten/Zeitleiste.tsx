/**
 * Zeitleiste des Baukastens (Paket 7): die Spur „Alle“ mit den Phasen als Blöcken (Breite nach Dauer, Mindestbreite),
 * darüber das Minutenlineal, darunter je Teilgruppe eine Spur, die nur zeigt, wo die Gruppe anders arbeitet. Phasen
 * außerhalb des Hauptablaufs (Wiederkehr, Begleitstrang) stehen leise darunter. Die Blöcke sind Knöpfe; Pfeiltasten,
 * Pos1 und Ende bewegen Auswahl und Fokus ohne Animation (onBewegen); Klick, Enter oder Leertaste wählen die Phase
 * (onWahl, in der schmalen Ansicht öffnet das das Blatt).
 */
import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import type { LearnerGroup } from '../../planner/scenarioModel.js';
import { linealMarken, naechsterIndex, spaltenVorlage, type ZeitleisteModell } from '../../planner/zeitleiste.js';
import type { Spur, SpurZelle } from '../../planner/teilgruppenSpur.js';

export interface SpurEintrag {
  gruppe: LearnerGroup;
  /** Abweichungen der Gruppe; null, solange die Spur ausgeschaltet ist. */
  spur: Spur | null;
  /** Die Spur wurde gerade eingeschaltet (einmalige, kurze Einblendung). */
  neu?: boolean;
  /** Warum die Gruppe nicht geprüft werden kann (etwa: kein Profil); statt „Abweichungen prüfen“. */
  hinweis?: string;
}

const ZELL_ART: Record<SpurZelle['art'], string> = { gleich: 'wie alle', hilfe: 'Hilfe', tausch: 'andere Methode', eigen: 'eigene Methode', mehrere: 'mehrere Abweichungen' };
const STATUS: Record<SpurZelle['status'], string> = { offen: 'Entscheidung offen', uebernommen: 'übernommen', abgelehnt: 'nicht übernommen' };
const ZELL_KOPF: Record<SpurZelle['art'], string> = { gleich: 'Wie alle', hilfe: 'Hilfe', tausch: 'Andere Methode', eigen: 'Eigene Methode', mehrere: 'Abweichungen' };
/** Der Inhalt einer Zelle ohne die vorangestellte Art („Hilfe: …“ wird zu „…“). */
const zellInhalt = (text: string) => text.replace(/^(Hilfe|Andere Methode|Eigene Methode):\s*/, '');

export function Zeitleiste({
  modell,
  ausgewaehlt,
  onWahl,
  onBewegen,
  markeVon,
  spuren,
  veraltet,
  onSchalten,
  onAnzahl,
  onZelle,
  onPruefen,
  onEinrichten,
  zelleAktiv
}: {
  modell: ZeitleisteModell;
  ausgewaehlt: string | null;
  onWahl: (key: string) => void;
  /** Pfeiltasten, Pos1 und Ende: nur Auswahl und Fokus bewegen (ohne sie gilt onWahl). */
  onBewegen?: (key: string) => void;
  /** Kleine Marke am Block (z. B. eine abweichende Zusageklasse); ohne sie bleibt der Block ruhig. */
  markeVon?: (methodId: string) => ReactNode;
  spuren: SpurEintrag[];
  /** Die letzte Prüfung der Teilgruppen passt nicht mehr zu Ablauf oder Gruppen. */
  veraltet: boolean;
  onSchalten: (groupId: string, an: boolean) => void;
  onAnzahl: (groupId: string, anzahl: number | undefined) => void;
  onZelle: (stepKey: string, groupId: string) => void;
  onPruefen: () => void;
  /** Ohne ihn (Schritt „Methoden“) gibt es keinen Knopf zum Einrichten der Teilgruppen. */
  onEinrichten?: () => void;
  zelleAktiv?: { stepKey: string; groupId: string } | null;
}) {
  const strecke = useRef<HTMLDivElement | null>(null);
  const haupt = modell.haupt;
  const minuten = haupt.map((p) => p.minuten);
  const spalten = spaltenVorlage(minuten);
  const { starts, ende } = linealMarken(minuten);
  const index = Math.max(0, haupt.findIndex((p) => p.key === ausgewaehlt));

  const onTaste = (e: KeyboardEvent<HTMLDivElement>) => {
    const ziel = naechsterIndex(index, e.key, haupt.length);
    if (ziel === index || ziel < 0 || !['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    (onBewegen ?? onWahl)(haupt[ziel].key);
    strecke.current?.querySelectorAll<HTMLButtonElement>('.bk-block')[ziel]?.focus();
  };

  const name = (stepKey: string) => haupt.find((p) => p.key === stepKey);

  return (
    <div className="bk-zeitleiste">
      {/* Viele kurze Phasen passen nicht in die Breite: dann rollt die Zeitleiste waagrecht, statt in die Seitenleiste zu laufen. */}
      <div className="bk-spuren-rolle">
      <div className="bk-spuren" style={{ minWidth: `calc(180px + var(--s4) + ${haupt.length} * var(--bk-block-min) + ${Math.max(0, haupt.length - 1) * 3}px)` }}>
        <div className="bk-spur" aria-hidden="true">
          <span />
          <div className="bk-strecke bk-lineal" style={{ gridTemplateColumns: spalten }}>
            {starts.map((s, i) => (
              <span key={haupt[i].key} className="bk-num">
                {s}
              </span>
            ))}
            <span className="bk-lineal-ende bk-num">{ende} min</span>
          </div>
        </div>

        <div className="bk-spur">
          <div className="bk-spurname">
            <span>
              Alle
              <small>
                {haupt.length === 1 ? '1 Phase' : `${haupt.length} Phasen`} · {modell.gesamt} min{modell.neben.length ? ' im Hauptablauf' : ''}
              </small>
            </span>
          </div>
          <div
            ref={strecke}
            className="bk-strecke"
            role="group"
            aria-label="Phasen für alle"
            style={{ gridTemplateColumns: spalten }}
            onKeyDown={onTaste}
          >
            {haupt.map((p, i) => (
              <button
                key={p.key}
                type="button"
                className="bk-block"
                aria-pressed={p.key === ausgewaehlt}
                tabIndex={i === index ? 0 : -1}
                aria-label={`Phase ${p.nr}: ${p.name}, ${p.minuten} Minuten`}
                onClick={() => onWahl(p.key)}
              >
                <b data-katalogtext>{p.name}</b>
                <span className="bk-block-fuss">
                  <span className="bk-min bk-num">
                    <span className="bk-phasennr" aria-hidden="true">{p.nr}</span>
                    {p.minuten} min
                    {p.zweige.length ? ` · ${p.zweige.length + 1} Zweige` : ''}
                    {p.eingebettet.length ? ` · ${p.eingebettet.length} eingebettet` : ''}
                  </span>
                  {markeVon?.(p.methodId)}
                </span>
              </button>
            ))}
          </div>
        </div>

        {spuren.map(({ gruppe, spur, neu, hinweis }) => {
          const an = Boolean(spur);
          return (
            <div key={gruppe.id} className="bk-spur" data-neu={neu || undefined}>
              <div className="bk-spurname bk-spurname--gruppe">
                <span>
                  {gruppe.label}
                  {an && spur ? (
                    <small>
                      {!spur.geprueft
                        ? 'noch nicht geprüft'
                        : spur.abweichungen === 0
                          ? 'arbeitet überall wie alle'
                          : `${spur.abweichungen} ${spur.abweichungen === 1 ? 'Abweichung' : 'Abweichungen'}${spur.offen ? `, ${spur.offen} offen` : ''}`}
                    </small>
                  ) : (
                    <small>ausgeschaltet</small>
                  )}
                </span>
                <span className="bk-spur-steuer">
                  <button
                    type="button"
                    role="switch"
                    className="bk-schalter"
                    aria-checked={an}
                    // Fester Name; der Zustand steht in aria-checked.
                    aria-label={`Spur ${gruppe.label}`}
                    onClick={() => onSchalten(gruppe.id, !an)}
                  />
                  <span className="bk-spur-anzahl">
                    <label htmlFor={`bk-anzahl-${gruppe.id}`}>
                      Lernende<span className="sr-only"> in {gruppe.label}</span>
                    </label>
                    <input
                      id={`bk-anzahl-${gruppe.id}`}
                      className="bk-feld bk-num"
                      type="number"
                      min={1}
                      inputMode="numeric"
                      placeholder="–"
                      value={gruppe.count ?? ''}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        onAnzahl(gruppe.id, e.target.value && n > 0 ? Math.round(n) : undefined);
                      }}
                    />
                  </span>
                </span>
              </div>
              {an && spur && spur.geprueft && !veraltet ? (
                <div className="bk-strecke" role="group" aria-label={`Abweichungen von ${gruppe.label}`} style={{ gridTemplateColumns: spalten }}>
                  {spur.zellen.map((z) => {
                    const phase = name(z.stepKey);
                    if (z.art === 'gleich')
                      return (
                        <span key={z.stepKey} className="bk-zelle bk-zelle--gleich">
                          <span className="sr-only">
                            Phase {phase?.nr}: wie alle
                          </span>
                        </span>
                      );
                    const aktiv = zelleAktiv?.stepKey === z.stepKey && zelleAktiv.groupId === gruppe.id;
                    // Gebündelt: mehrere Abweichungen an dieser Phase (samt eingebetteter Methoden und Zweige).
                    const mehrere = z.art === 'mehrere' ? (z.teile?.length ?? 0) : 0;
                    const kopf = mehrere ? `${mehrere} Abweichungen` : ZELL_KOPF[z.art];
                    const inhalt = mehrere ? (z.teile ?? []).map((t) => ZELL_ART[t.art]).join(', ') : zellInhalt(z.text);
                    const art = mehrere ? `${mehrere} Abweichungen` : `${ZELL_ART[z.art]}${z.ort ? ` (${z.ort})` : ''}`;
                    return (
                      <button
                        key={z.stepKey}
                        type="button"
                        className="bk-zelle bk-zelle--diff"
                        data-status={z.status}
                        aria-pressed={aktiv}
                        aria-label={`${gruppe.label}, Phase ${phase?.nr}: ${art}, ${STATUS[z.status]}`}
                        onClick={() => onZelle(z.stepKey, gruppe.id)}
                      >
                        {/* Kurz in der Spur: Art und höchstens zwei Zeilen Inhalt; der volle Text steht in der Seitenleiste. */}
                        <b>{kopf}</b>
                        <span className="bk-zelle-text" aria-hidden="true">
                          {inhalt}
                        </span>
                        <small aria-hidden="true">{STATUS[z.status]}</small>
                      </button>
                    );
                  })}
                </div>
              ) : an && hinweis ? (
                <div className="bk-spur-leer">
                  <span>{hinweis}</span>
                  <button type="button" className="bk-btn bk-btn--klein" onClick={onEinrichten ?? onPruefen}>
                    Profil wählen
                  </button>
                </div>
              ) : an ? (
                <div className="bk-spur-leer">
                  <span>{veraltet ? 'Ablauf oder Teilgruppen haben sich geändert.' : 'Abweichungen dieser Teilgruppe sind noch nicht geprüft.'}</span>
                  <button type="button" className="bk-btn bk-btn--klein" onClick={onPruefen}>
                    {veraltet ? 'Abweichungen neu prüfen' : 'Abweichungen prüfen'}
                  </button>
                </div>
              ) : (
                <div className="bk-spur-leer">
                  <span>Ausgeschaltet: die Gruppe arbeitet wie alle.</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      </div>

      {onEinrichten && (
        <div className="bk-zuschalten">
          <button type="button" className="bk-btn bk-btn--klein" onClick={onEinrichten}>
            {spuren.length ? 'Teilgruppen bearbeiten' : 'Teilgruppen einrichten'}
          </button>
          {!spuren.length && <span className="muted bk-klein">Nur nötig, wenn ein Teil der Klasse etwas anderes braucht.</span>}
        </div>
      )}

      {modell.neben.length > 0 && (
        <div className="bk-neben" aria-label="Außerhalb des Hauptablaufs">
          <span className="muted bk-klein">Außerhalb des Hauptablaufs:</span>
          {modell.neben.map((n) => {
            // Teilgruppen, die hier anders arbeiten (nur nach einer aktuellen Prüfung oder wenn etwas übernommen ist).
            const anders = spuren.filter(
              ({ spur }) => spur && (spur.geprueft ? !veraltet : true) && spur.alle.some((z) => z.stepKey === n.key && z.art !== 'gleich')
            );
            return (
            <button
              key={n.key}
              type="button"
              className="bk-btn bk-btn--klein"
              aria-pressed={n.key === ausgewaehlt}
              title={n.beschreibung}
              onClick={() => onWahl(n.key)}
            >
              <span data-katalogtext>{n.name}</span>
              <span className="muted">
                · {n.art === 'wiederkehr' ? 'Wiederkehr' : 'Begleitstrang'}
                {n.minuten > 0 ? <span className="bk-num">, {n.minuten} min</span> : null}
              </span>
              {anders.length ? <span className="muted">· anders für {anders.map((a) => a.gruppe.label).join(', ')}</span> : null}
            </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
