import { useId, useState, type ReactNode } from 'react';
import { trifftSuche } from '../data/trifftSuche.js';
import { AktiveFilter, FilterKnopf, type AktiverFilter } from './Filterfeld.js';
import '../styles/baukasten.css';
import '../styles/katalog.css';

export { trifftSuche };
export type { AktiverFilter };

/**
 * Suchzeile einer Katalog-Art im Aussehen der Methoden-Suche: Suchfeld mit Lupe, optional ein Umschalter (`segment`),
 * der Knopf „Filter“ und rechts „n von m“. Die Filter (`children`) stehen in einem Feld darunter, das der Knopf auf- und
 * zuklappt; gesetzte Filter (`aktiv`) stehen als Chips unter der Zeile.
 */
export function ArtSuche(p: {
  wert: string;
  onWert: (s: string) => void;
  treffer: number;
  gesamt: number;
  /** Wort hinter der Zahl, etwa „Facetten“. */
  einheit: string;
  platzhalter?: string;
  /** Umschalter in der Zeile, etwa „Evidenzaussagen / Quellen“. */
  segment?: ReactNode;
  /** Gesetzte Filter als Chips; ohne Angabe keine Chipzeile. */
  aktiv?: AktiverFilter[];
  /** Setzt alle Filter und die Suche zurück (Knopf „Alle zurücksetzen“ in der Chipzeile). */
  onZuruecksetzen?: () => void;
  /** Startet mit offenem Filterfeld. */
  offen?: boolean;
  children?: ReactNode;
}) {
  const id = useId();
  const feldId = useId();
  const [offen, setOffen] = useState(Boolean(p.offen));
  const aktiv = p.aktiv ?? [];
  return (
    <>
      <section className="bk kat kat-suche art-suche" aria-label="Suche">
        <div className="art-suchleiste">
          <div className="kat-suchfeld">
            <label htmlFor={id} className="sr-only">
              Suchen
            </label>
            <div className="kat-suchrahmen">
              <svg className="kat-lupe" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                <circle cx="8.5" cy="8.5" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path d="m13 13 4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <input
                id={id}
                type="search"
                className="bk-feld kat-sucheingabe"
                autoComplete="off"
                placeholder={p.platzhalter}
                value={p.wert}
                onChange={(e) => p.onWert(e.target.value)}
              />
            </div>
          </div>
          {p.segment}
          {p.children && <FilterKnopf offen={offen} anzahl={aktiv.length} steuert={feldId} onUmschalten={() => setOffen((o) => !o)} />}
          <p className="kat-trefferzahl art-treffer" aria-live="polite">
            <span data-testid="art-treffer">
              <strong className="bk-num">{p.treffer}</strong> von {p.gesamt}
            </span>{' '}
            {p.einheit}
          </p>
        </div>
        {p.children && (
          <div id={feldId} className="art-filterfeld" data-offen={offen ? '' : undefined} role="group" aria-label="Filter">
            {p.children}
          </div>
        )}
      </section>
      {p.aktiv && <AktiveFilter filter={aktiv} onAlle={() => p.onZuruecksetzen?.()} />}
    </>
  );
}

/** Hinweis, wenn die Suche nichts findet. */
export function KeineTreffer() {
  return (
    <p className="muted" role="status">
      Keine Treffer.
    </p>
  );
}
