import { APP_NAME, KATALOG_NAME } from '../appName.js';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { kennzahlen } from './ArtKopf.js';
import type { KatalogArt } from '../data/katalogArten.js';
import type { BaukastenStand } from '../planner/BaukastenStand.js';
import { useHoeheAlsVariable } from './hoeheAlsVariable.js';
import { Menu } from 'lucide-react';

/** Speicherschlüssel: ob die Leiste im Baukasten auf- oder zugeklappt ist. */
export const LEISTE_SCHLUESSEL = 'fmt_leiste';

/** Breite, ab der die Leiste im Baukasten offen startet; darunter als Schiene. */
const SCHIENE_UNTER = 1440;

/** Liegt die Adresse im Baukasten? Die bisherige Adresse `/planer` leitet auf `/` weiter. */
export const istBaukastenPfad = (pfad: string) => pfad === '/';

function liesGespeichert(): 'schiene' | 'offen' | null {
  try {
    const v = window.localStorage.getItem(LEISTE_SCHLUESSEL);
    return v === 'schiene' || v === 'offen' ? v : null;
  } catch {
    return null;
  }
}

/**
 * Auf- oder zugeklappt: Nur im Baukasten kann die Leiste eine Schiene sein. Ohne gespeicherten Wert startet sie dort
 * unter 1440 px als Schiene; wer sie auf- oder zuklappt, dessen Wahl gilt danach (auch ohne Speicher für diese Sitzung).
 */
export function useLeistenZustand(): { schiene: boolean; setSchiene(s: boolean): void } {
  const imBaukasten = istBaukastenPfad(useLocation().pathname);
  const [gespeichert, setGespeichert] = useState(liesGespeichert);
  const schmal = typeof window !== 'undefined' && window.innerWidth < SCHIENE_UNTER;
  const schiene = imBaukasten && (gespeichert ? gespeichert === 'schiene' : schmal);
  const setSchiene = useCallback((s: boolean) => {
    const wert = s ? 'schiene' : 'offen';
    setGespeichert(wert);
    try {
      window.localStorage.setItem(LEISTE_SCHLUESSEL, wert);
    } catch {
      // ohne Speicher gilt die Wahl nur bis zum Neuladen
    }
  }, []);
  return { schiene, setSchiene };
}

function Marke() {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="14" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.5" />
      <path d="M16 16 L16 3 A13 13 0 0 1 29 16 Z" fill="var(--dA)" />
      <path d="M16 16 L29 16 A13 13 0 0 1 16 29 Z" fill="var(--dB)" />
      <path d="M16 16 L16 29 A13 13 0 0 1 3 16 Z" fill="var(--dC)" />
      <path d="M16 16 L3 16 A13 13 0 0 1 16 3 Z" fill="var(--dD)" />
      <circle cx="16" cy="16" r="5" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.4" />
    </svg>
  );
}

/** Einfache Strich-Symbole für die Schiene; der Name steht in aria-label und title des Links. */
function Symbol({ art }: { art: 'planen' | 'katalog' | 'verstehen' }) {
  return (
    <svg className="lt-symbol-bild" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {art === 'planen' && (
        <>
          <rect x="3" y="4" width="18" height="4" rx="1" />
          <rect x="3" y="10" width="11" height="4" rx="1" />
          <rect x="3" y="16" width="15" height="4" rx="1" />
        </>
      )}
      {art === 'katalog' && (
        <>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
        </>
      )}
      {art === 'verstehen' && (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M9.6 9.6a2.5 2.5 0 1 1 3.3 2.4c-.6.2-.9.7-.9 1.3v.7" />
          <circle cx="12" cy="16.9" r=".4" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

const FOKUSSIERBAR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function BaukastenSchritte({ stand, onGewaehlt }: { stand: BaukastenStand; onGewaehlt(): void }) {
  return (
    <>
      <nav className="lt-schritte" aria-label="Planungsschritte">
        <ol>
          {stand.stationen.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                className={`lt-schritt lt-schritt--${s.zustand}`}
                aria-current={s.id === stand.aktuell ? 'step' : undefined}
                disabled={s.zustand === 'gesperrt'}
                title={s.grund ?? s.label}
                onClick={() => {
                  // In der Schublade: erst schließen, dann springen; der Fokus geht an die Überschrift des Schritts.
                  onGewaehlt();
                  stand.zuStation(s.id);
                }}
              >
                <span className="lt-punkt" aria-hidden="true">
                  {s.zustand === 'erledigt' ? '✓' : s.id}
                </span>
                <span className="lt-name">
                  <span className="sr-only">Schritt {s.id}: </span>
                  {s.label}
                  {s.zustand === 'erledigt' && <span className="sr-only"> (erledigt)</span>}
                </span>
                {s.offen > 0 && (
                  <span className="lt-offen" title={s.offen === 1 ? '1 offener Punkt' : `${s.offen} offene Punkte`}>
                    {s.offen}
                    <span className="sr-only"> offen</span>
                  </span>
                )}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      {stand.naechster && (
        <p className="lt-hinweis">
          Als Nächstes: {stand.naechster.label} – {stand.naechster.sub}
        </p>
      )}
    </>
  );
}

function ArtEintrag({ art }: { art: KatalogArt }) {
  const g = art.geprueft;
  const titel = g?.text ?? (art.einheit && art.anzahl !== null ? kennzahlen(art) : undefined);
  return (
    <NavLink to={art.pfad} className="lt-eintrag" title={titel}>
      <span className="lt-name">{art.titel}</span> <span className="lt-zahl">{art.anzahl ?? '…'}</span>
      {g && g.anzahl > 0 && g.von > 0 && (
        <span className="lt-balken" aria-hidden="true">
          <i style={{ width: `${Math.round((g.anzahl / g.von) * 100)}%` }} />
        </span>
      )}
    </NavLink>
  );
}

/**
 * Feste Seitenleiste: Planen, Katalog, Verstehen. Ab 1100 px steht sie links; darunter öffnet „Menü“ in der Kopfzeile
 * sie als Schublade, die den Fokus hält und mit Esc schließt. Im Baukasten zeigt sie dessen Schritte.
 */
export function Seitenleiste(p: {
  arten: KatalogArt[];
  baukasten: BaukastenStand | null;
  schiene: boolean;
  onSchiene: (s: boolean) => void;
  /** Status, KI-Einstellungen und Farbschema. */
  fuss?: React.ReactNode;
  /** KI-Einstellungen und Farbschema als Symbolknöpfe für die Schiene. */
  schienenFuss?: React.ReactNode;
  /** Ein Dialog (etwa die KI-Einstellungen) ist offen: die Schublade gibt ihm den Fokus und schließt. */
  dialogOffen?: boolean;
}): React.JSX.Element {
  const { arten, baukasten, schiene, onSchiene, fuss, schienenFuss, dialogOffen } = p;
  const ort = useLocation();
  const imBaukasten = istBaukastenPfad(ort.pathname);
  const [schublade, setSchublade] = useState(false);
  const menueRef = useRef<HTMLButtonElement>(null);
  const leisteRef = useRef<HTMLElement>(null);
  // Höhe der klebenden Kopfzeile (unter 1100 px): Schrittleiste und Sprungziele des Baukastens rücken darunter.
  const kopfRef = useRef<HTMLDivElement>(null);
  useHoeheAlsVariable(kopfRef, '--lt-kopf-h');

  // Ein Seitenwechsel schließt die Schublade.
  useEffect(() => setSchublade(false), [ort.pathname]);

  // Öffnet ein Eintrag aus dem Fuß einen Dialog, räumt die Schublade den Platz, ohne den Fokus zurückzuholen.
  useEffect(() => {
    if (dialogOffen) setSchublade(false);
  }, [dialogOffen]);

  const schliessen = useCallback(() => {
    setSchublade(false);
    menueRef.current?.focus();
  }, []);

  useEffect(() => {
    const leiste = leisteRef.current;
    if (!schublade || !leiste) return;
    const ziele = () => Array.from(leiste.querySelectorAll<HTMLElement>(FOKUSSIERBAR));
    ziele()[0]?.focus();
    const taste = (e: KeyboardEvent) => {
      // Tasten aus einem modalen Dialog gehören dem Dialog, nicht der Schublade.
      if (e.target instanceof Element && e.target.closest('[aria-modal="true"]')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        schliessen();
        return;
      }
      if (e.key !== 'Tab') return;
      const f = ziele();
      if (!f.length) return;
      const jetzt = document.activeElement;
      const draussen = !leiste.contains(jetzt);
      if (e.shiftKey && (draussen || jetzt === f[0])) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && (draussen || jetzt === f[f.length - 1])) {
        e.preventDefault();
        f[0].focus();
      }
    };
    document.addEventListener('keydown', taste);
    // Wird das Fenster breit genug für die feste Leiste, ist die Schublade überflüssig.
    const breit = typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 1100px)') : null;
    const aufBreit = () => {
      if (breit?.matches) setSchublade(false);
    };
    breit?.addEventListener?.('change', aufBreit);
    return () => {
      document.removeEventListener('keydown', taste);
      breit?.removeEventListener?.('change', aufBreit);
    };
  }, [schublade, schliessen]);

  return (
    <>
      <div ref={kopfRef} className="lt-kopf">
        <button
          ref={menueRef}
          type="button"
          className="btn btn-sm"
          aria-expanded={schublade}
          aria-controls="leiste"
          onClick={() => (schublade ? schliessen() : setSchublade(true))}
        >
          <Menu className="ikon" size={16} strokeWidth={1.5} />Menü
        </button>
        <Link to="/" className="brand">
          <Marke />
          <span>{APP_NAME}</span>
        </Link>
      </div>
      {schublade && <div className="lt-abdeckung" aria-hidden="true" onClick={schliessen} />}

      <aside id="leiste" ref={leisteRef} className="leiste" data-schiene={String(schiene)} data-offen={String(schublade)}>
        <div className="lt-oben">
          <Link to="/" className="brand lt-marke" title={APP_NAME}>
            <Marke />
            <span className="lt-text">{APP_NAME}</span>
          </Link>
          {imBaukasten && (
            <button type="button" className="lt-klappe" title={schiene ? 'Leiste aufklappen' : 'Leiste einklappen'} onClick={() => onSchiene(!schiene)}>
              <span aria-hidden="true">{schiene ? '»' : '«'}</span>
              <span className="sr-only">{schiene ? 'Leiste aufklappen' : 'Leiste einklappen'}</span>
            </button>
          )}
        </div>

        {/* Schiene: je Gruppe ein Symbol-Link. Die volle Navigation darunter blendet das CSS in der Schiene aus; in der
            Schublade (unter 1100 px) ist es umgekehrt. */}
        {/* In der offenen Schublade (unter 1100 px) ist die Schiene versteckt; ihre Knöpfe dürfen nicht in die Fokusfalle. */}
        {schiene && !schublade && (
          <nav className="lt-schiene-nav" aria-label="Bereiche">
            <ul>
              <li>
                <Link to="/" className="lt-symbol" aria-label="Planen: Szenario planen" title="Szenario planen" aria-current={imBaukasten ? 'page' : undefined}>
                  <Symbol art="planen" />
                </Link>
              </li>
              <li>
                <NavLink to="/katalog" className="lt-symbol" aria-label="Methodenkatalog: Übersicht aller Arten" title={KATALOG_NAME}>
                  <Symbol art="katalog" />
                </NavLink>
              </li>
              <li>
                <NavLink to="/systematik" className="lt-symbol" aria-label="Verstehen: Systematik" title="Systematik">
                  <Symbol art="verstehen" />
                </NavLink>
              </li>
            </ul>
          </nav>
        )}

        <nav className="lt-nav" aria-label="Hauptnavigation">
          <div className="lt-gruppe lt-planen">
            <h2 className="lt-titel">Planen</h2>
            <ul className="lt-liste">
              <li>
                <Link to="/" className="lt-eintrag" aria-current={imBaukasten ? 'page' : undefined}>
                  <span className="lt-name">Szenario planen</span>
                </Link>
                {baukasten && <BaukastenSchritte stand={baukasten} onGewaehlt={() => setSchublade(false)} />}
              </li>
            </ul>
          </div>
          <div className="lt-gruppe">
            <h2 className="lt-titel">
              <NavLink to="/katalog" end title="Übersicht aller Arten">
                {KATALOG_NAME}
              </NavLink>
            </h2>
            <ul className="lt-liste">
              {arten.map((a) => (
                <li key={a.id}>
                  <ArtEintrag art={a} />
                </li>
              ))}
            </ul>
          </div>
          <div className="lt-gruppe">
            <h2 className="lt-titel">Verstehen</h2>
            <ul className="lt-liste">
              <li>
                <NavLink to="/systematik" className="lt-eintrag">
                  <span className="lt-name">Systematik</span>
                </NavLink>
              </li>
              <li>
                <NavLink to="/api-mcp" className="lt-eintrag">
                  <span className="lt-name">API &amp; MCP</span>
                </NavLink>
              </li>
            </ul>
          </div>
        </nav>

        {fuss && <div className="lt-fuss">{fuss}</div>}
        {schiene && !schublade && schienenFuss && <div className="lt-schiene-fuss">{schienenFuss}</div>}
      </aside>
    </>
  );
}
