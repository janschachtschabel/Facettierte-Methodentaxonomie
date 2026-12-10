import { useId, type ReactNode } from 'react';
import { trifftSuche } from '../data/trifftSuche.js';
import '../styles/baukasten.css';
import '../styles/katalog.css';

export { trifftSuche };

/**
 * Suche einer Katalog-Art im Aussehen der Methoden-Suche: Feld „Suchen“ mit Lupe, rechts „n von m“. Höchstens ein
 * Filter kommt als `children` dazu.
 */
export function ArtSuche(p: {
  wert: string;
  onWert: (s: string) => void;
  treffer: number;
  gesamt: number;
  /** Wort hinter der Zahl, etwa „Facetten“. */
  einheit: string;
  platzhalter?: string;
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <section className="bk kat kat-suche art-suche" aria-label="Suche">
      <div className="kat-suchzeile">
        <div className="art-suche-felder">
          <div className="kat-suchfeld">
            <label htmlFor={id} className="bk-lbl">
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
          {p.children}
        </div>
        <div className="kat-treffer">
          <p className="kat-trefferzahl" aria-live="polite">
            <span data-testid="art-treffer">
              <strong className="bk-num">{p.treffer}</strong> von {p.gesamt}
            </span>{' '}
            {p.einheit}
          </p>
        </div>
      </div>
    </section>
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
