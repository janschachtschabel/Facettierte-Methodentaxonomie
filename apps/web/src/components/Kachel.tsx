import { Children, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import '../styles/kacheln.css';

/** Marke über dem Titel: dunkel (Hauptmerkmal), schlicht, kuratiert (grün) oder Hinweis (gestrichelt). */
export type KachelMarke = string | { text: string; art?: 'dunkel' | 'schlicht' | 'kuratiert' | 'hinweis'; titel?: string };

const MARKEN_KLASSE: Record<string, string> = {
  dunkel: 'range-badge',
  schlicht: 'status-badge',
  kuratiert: 'status-badge status-kuratiert',
  hinweis: 'status-badge kachel-marke-hinweis'
};

export interface KachelProps {
  titel: string;
  /** Symbol links neben den Marken: Piktogramm der Methode oder Symbol der Art. */
  symbol?: ReactNode;
  /** Marken über dem Titel (Art, Stand, Grundlage). */
  marken?: KachelMarke[];
  /** Eine Zeile unter dem Titel, etwa Lernfunktion oder Zielart. */
  neben?: string;
  /** Kennangabe der Art im hellen Kasten unter dem Text. */
  kasten?: ReactNode;
  /** null: Daten laden noch, dann steht „…“; fehlt die Angabe, gibt es keine Zahl. */
  zahl?: number | null;
  satz?: string;
  pruef?: string;
  fuss?: ReactNode;
  /** Knöpfe der Kachel (Merken, + Baukasten); nur zusammen mit `to`. */
  aktionen?: ReactNode;
  /** Knopf oben rechts (Merken); nur zusammen mit `to`. */
  ecke?: ReactNode;
  children?: ReactNode;
  /** Form Link: die ganze Fläche führt dorthin. */
  to?: string;
  /** Form Knopf: öffnet Details an Ort und Stelle. */
  onWaehle?: () => void;
  offen?: boolean;
  steuert?: string;
  ariaLabel?: string;
  /** Überschriftenebene des Titels in den Formen Link und ohne Ziel; Standard 2. */
  ebene?: 2 | 3;
  /** Titel, Satz und Fuß stammen aus den Daten (Wortlautprüfungen der Oberfläche lassen sie aus). */
  daten?: boolean;
}

/**
 * Die eine Kachel des Katalogs für alle Arten. Feste Plätze von oben: Symbol und Marken, Titel (zwei Zeilen),
 * Nebenzeile, Satz (drei Zeilen), Kasten, Fuß; Längeres wird gekürzt und steht vollständig in den Details. Vier Formen:
 * Link (`to`), Link mit eigenen Knöpfen (`to` und `aktionen`/`ecke`), Knopf (`onWaehle`, öffnet Details) oder ohne
 * Ziel. Im Knopf ist der Titel keine Überschrift, weil ein Knopf nur Fließtext enthalten darf.
 */
export function Kachel(p: KachelProps) {
  const { titel, symbol, marken, neben, kasten, zahl, satz, pruef, fuss, aktionen, ecke, children, to, onWaehle, offen, steuert, ariaLabel, ebene = 2 } = p;
  const mitKnoepfen = !!to && !!(aktionen || ecke);
  const knopf = !to && !!onWaehle;
  const Titel = ebene === 3 ? 'h3' : 'h2';
  const daten = p.daten ? { 'data-daten': true } : {};
  const kopf = symbol || (marken && marken.length > 0) || zahl !== undefined || ecke;
  const inhalt = (
    <>
      {kopf && (
        <span className="kachel-kopf">
          {symbol}
          {zahl !== undefined && <span className="kachel-zahl">{zahl === null ? '…' : zahl}</span>}
          {marken && marken.length > 0 && (
            <span className="kachel-marken">
              {marken.map((m) => {
                const x = typeof m === 'string' ? { text: m } : m;
                return (
                  <span key={x.text} className={MARKEN_KLASSE[x.art ?? 'schlicht']} title={x.titel}>
                    {x.text}
                  </span>
                );
              })}
            </span>
          )}
          {ecke && <span className="kachel-ecke">{ecke}</span>}
        </span>
      )}
      {knopf ? (
        <span className="kachel-titel" title={titel} {...daten}>
          {titel}
        </span>
      ) : (
        <Titel className="kachel-titel" title={titel} {...daten}>
          {mitKnoepfen ? (
            <Link to={to!} className="kachel-link">
              {titel}
            </Link>
          ) : (
            titel
          )}
        </Titel>
      )}
      {neben !== undefined && (
        <span className="kachel-neben" title={neben || undefined}>
          {neben || '\u00a0'}
        </span>
      )}
      {satz !== undefined && (
        <span className="kachel-satz" {...daten}>
          {satz}
        </span>
      )}
      {kasten && <span className="kachel-kasten">{kasten}</span>}
      {pruef && <span className="kachel-pruef">{pruef}</span>}
      {children}
      {(fuss || aktionen) && (
        <span className="kachel-fuss">
          <span className="kachel-fuss-text" {...daten}>
            {fuss}
          </span>
          {aktionen && <span className="kachel-aktionen">{aktionen}</span>}
        </span>
      )}
    </>
  );
  if (mitKnoepfen)
    return (
      <article className="kachel kachel--aktiv" aria-label={ariaLabel ?? titel}>
        {inhalt}
      </article>
    );
  if (to)
    return (
      <Link to={to} className="kachel" aria-label={ariaLabel}>
        {inhalt}
      </Link>
    );
  if (knopf)
    return (
      <button type="button" className="kachel" aria-expanded={!!offen} aria-controls={offen ? steuert : undefined} aria-label={ariaLabel} onClick={onWaehle}>
        {inhalt}
      </button>
    );
  return (
    <div className="kachel" aria-label={ariaLabel}>
      {inhalt}
    </div>
  );
}

/** So viele Kacheln zeigt eine lange Liste zuerst und je Klick auf „Weitere anzeigen“. */
export const KACHELN_JE_SCHUB = 48;
/** Auf dem Handy steht eine Kachel je Zeile: weniger auf einmal, sonst liegt der Seitenfuß unerreichbar tief. */
const jeSchub = () => (window.matchMedia?.('(max-width: 640px)').matches ? 16 : KACHELN_JE_SCHUB);

/** Gezeigte Länge je Liste und Adresse, damit „Zurück“ wieder dieselbe Seitenhöhe vorfindet. */
const laengen = new Map<string, number>();
/** Nur für Tests: vergisst die gezeigten Längen. */
export const vergissKachelLaengen = () => laengen.clear();

/**
 * Liste von Kacheln im gemeinsamen Raster; jedes Kind steht in einem Listenelement. Lange Listen zeigen zuerst
 * `jeSchub()` Kacheln, darunter „Weitere anzeigen“. `schluessel` trägt Suche und Filter: Ändern
 * sie sich, beginnt die Liste wieder vorn.
 */
export function KachelListe({ label, schluessel, children }: { label: string; schluessel?: string; children: ReactNode }) {
  const kinder = Children.toArray(children);
  const merk = `${typeof window === 'undefined' ? '' : window.location.pathname}|${label}|${schluessel ?? ''}`;
  const [, neu] = useState(0);
  const zeigt = laengen.get(merk) ?? jeSchub();
  const rest = kinder.length - zeigt;
  const liste = useRef<HTMLUListElement>(null);
  const mehr = (n: number) => {
    laengen.set(merk, n);
    neu((x) => x + 1);
    // Der Knopf rückt weg oder verschwindet: Der Fokus geht an die erste neue Kachel.
    setTimeout(() => liste.current?.children[zeigt]?.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true }), 0);
  };
  return (
    <>
      <ul ref={liste} className="kacheln kacheln--liste" aria-label={label}>
        {kinder.slice(0, zeigt).map((k, i) => (
          <li key={(k as { key?: string }).key ?? i}>{k}</li>
        ))}
      </ul>
      {rest > 0 && (
        <div className="kacheln-mehr">
          <button type="button" className="btn" onClick={() => mehr(zeigt + jeSchub())}>
            Weitere {Math.min(rest, jeSchub())} anzeigen
          </button>
          <button type="button" className="link-knopf" onClick={() => mehr(kinder.length)}>
            Alle {kinder.length} anzeigen
          </button>
          <span className="muted">
            {zeigt} von {kinder.length} gezeigt
          </span>
        </div>
      )}
    </>
  );
}
