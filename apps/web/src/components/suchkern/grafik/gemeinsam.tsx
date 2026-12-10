import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useHref, useLinkClickHandler } from 'react-router-dom';
import { suchkern } from '@fmt/core';

type SichtId = suchkern.SichtId;
const SICHT_REIHENFOLGE = suchkern.SICHT_REIHENFOLGE;

/**
 * Gemeinsame Bausteine der FMT-3.0-Grafiken: Farben und Symbole der sechs Sichten, Messung der Breite,
 * Zeilenumbruch für SVG-Text und der Rahmen (figure) mit Titel, Textalternative und Bildunterschrift.
 *
 * Farben der Sichten: sechs kategoriale Töne in fester Reihenfolge (Reihenfolge der Sichten), je Modus eigens gewählt
 * und mit dem Prüfskript der Datenvisualisierung geprüft (benachbarte Paare: Abstand für Farbfehlsichtige ≥ 10, normal
 * ≥ 22). Drei helle Töne liegen unter 3:1 zum Hintergrund; deshalb trägt jede Sicht immer auch ein Symbol und eine
 * Beschriftung, nie nur Farbe. Text steht immer in den Textfarben der App (--ink, --ink-2), nie in der Sichtfarbe.
 */

const HELL: Record<SichtId, string> = {
  goals_contents: '#257de0',
  participants: '#e76624',
  activities: '#00a888',
  resources: '#6a4ce2',
  time: '#d28e05',
  feedback: '#e24d8b'
};
const DUNKEL: Record<SichtId, string> = {
  goals_contents: '#338ced',
  participants: '#e76624',
  activities: '#00a888',
  resources: '#9887ef',
  time: '#d28e05',
  feedback: '#e24d8b'
};

const vars = (f: Record<SichtId, string>) => SICHT_REIHENFOLGE.map((s) => `--sicht-${s}: ${f[s]};`).join(' ');

/** CSS der Grafiken: Sichtfarben hell/dunkel (wie tokens.css: Betriebssystem und Umschalter data-theme). */
export const GRAFIK_CSS = `
.suchkern-grafik, .suchkern-grafik-marke { ${vars(HELL)} }
.suchkern-grafik { margin: 18px 0 8px; position: relative; }
@media (prefers-color-scheme: dark) { :root:not([data-theme='light']) :is(.suchkern-grafik, .suchkern-grafik-marke) { ${vars(DUNKEL)} } }
:root[data-theme='dark'] :is(.suchkern-grafik, .suchkern-grafik-marke) { ${vars(DUNKEL)} }
.suchkern-grafik svg { display: block; width: 100%; height: auto; overflow: visible; }
.suchkern-grafik svg text { font-family: var(--display); fill: var(--ink); }
.suchkern-grafik svg .t2 { fill: var(--ink-2); }
.suchkern-grafik svg .mono { font-family: var(--mono); }
.suchkern-grafik svg [role='button'] { cursor: pointer; outline: none; }
.suchkern-grafik figcaption { font-size: 14px; color: var(--ink-2); margin-top: 8px; max-width: 76ch; }
.suchkern-grafik .sr-alt { position: absolute; left: 0; top: 0; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`;

/** Farbe einer Sicht als CSS-Variable. */
export const sichtFarbe = (s: SichtId | string) => `var(--sicht-${s})`;

/** Feste Symbole der Sichten (zusätzlich zur Farbe): Ziel, Person, Raute, Quadrat, Dreieck, Stern. */
export const SICHT_SYMBOLNAME: Record<SichtId, string> = {
  goals_contents: 'Zielscheibe',
  participants: 'Kreis',
  activities: 'Raute',
  resources: 'Quadrat',
  time: 'Dreieck',
  feedback: 'Stern'
};

/** Symbol einer Sicht, zentriert auf (x, y), Größe r (halbe Kantenlänge). */
export function SichtSymbol({ sicht, x, y, r = 7 }: { sicht: SichtId | string; x: number; y: number; r?: number }) {
  const f = sichtFarbe(sicht);
  const rand = { stroke: 'var(--surface)', strokeWidth: 1 };
  switch (sicht) {
    case 'goals_contents':
      return (
        <g aria-hidden="true">
          <circle cx={x} cy={y} r={r} fill={f} {...rand} />
          <circle cx={x} cy={y} r={r * 0.45} fill="var(--surface)" />
          <circle cx={x} cy={y} r={r * 0.2} fill={f} />
        </g>
      );
    case 'participants':
      return <circle aria-hidden="true" cx={x} cy={y} r={r} fill={f} {...rand} />;
    case 'activities':
      return <path aria-hidden="true" d={`M${x} ${y - r * 1.15}L${x + r * 1.15} ${y}L${x} ${y + r * 1.15}L${x - r * 1.15} ${y}Z`} fill={f} {...rand} />;
    case 'resources':
      return <rect aria-hidden="true" x={x - r * 0.9} y={y - r * 0.9} width={r * 1.8} height={r * 1.8} rx={1.5} fill={f} {...rand} />;
    case 'time':
      return <path aria-hidden="true" d={`M${x} ${y - r * 1.1}L${x + r * 1.1} ${y + r * 0.85}L${x - r * 1.1} ${y + r * 0.85}Z`} fill={f} {...rand} />;
    default: {
      const pts = Array.from({ length: 10 }, (_, i) => {
        const rr = i % 2 === 0 ? r * 1.15 : r * 0.5;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        return `${(x + rr * Math.cos(a)).toFixed(2)},${(y + rr * Math.sin(a)).toFixed(2)}`;
      }).join(' ');
      return <polygon aria-hidden="true" points={pts} fill={f} {...rand} />;
    }
  }
}

/** Symbol als eigenständiges kleines SVG neben HTML-Text (Tabellen, Listen). */
export function SichtMarke({ sicht, groesse = 14 }: { sicht: SichtId | string; groesse?: number }) {
  return (
    <>
      <style href="suchkern-grafik" precedence="default">
        {GRAFIK_CSS}
      </style>
    <svg
      className="suchkern-grafik-marke"
      viewBox="0 0 16 16"
      width={groesse}
      height={groesse}
      aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: '-2px', marginRight: 5, flex: 'none' }}
    >
      <SichtSymbol sicht={sicht} x={8} y={8} r={6} />
    </svg>
    </>
  );
}

/**
 * Breite des Behälters in Pixeln. Die Grafiken zeichnen mit viewBox = gemessene Breite, damit die Schrift in jeder
 * Breite ihre echte Größe behält und das Layout umbricht (statt zu schrumpfen). Ohne ResizeObserver (Tests): Vorgabe.
 */
export function useBreite(vorgabe = 960): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [breite, setBreite] = useState(vorgabe);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const miss = () => {
      const w = Math.round(el.getBoundingClientRect().width);
      if (w > 0) setBreite(w);
    };
    miss();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(miss);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, breite];
}

/** Geschätzte Zeichenbreite der Anzeigeschrift (Barlow Semi Condensed) als Anteil der Schriftgröße, mit Reserve. */
const ZEICHEN = 0.49;

/** Höchstzahl Zeichen je Zeile für eine Breite in Pixeln und eine Schriftgröße. */
export const zeichenJeZeile = (breite: number, schrift: number, faktor = ZEICHEN) => Math.max(4, Math.floor(breite / (schrift * faktor)));

/**
 * Bricht Text in Zeilen von höchstens `max` Zeichen um (an Leerzeichen, Bindestrichen und Schrägstrichen; ein Wort,
 * das länger ist als eine Zeile, wird hart getrennt). Nichts wird abgeschnitten.
 */
export function umbrechen(text: string, max: number): string[] {
  const teile = text.split(/(?<=[\s/-])/).filter(Boolean);
  const zeilen: string[] = [];
  let z = '';
  const schiebe = () => {
    if (z.trim()) zeilen.push(z.trimEnd());
    z = '';
  };
  for (let t of teile) {
    while (t.trimEnd().length > max) {
      if (z) schiebe();
      zeilen.push(t.slice(0, max));
      t = t.slice(max);
    }
    if ((z + t).trimEnd().length > max) schiebe();
    z += t;
  }
  schiebe();
  return zeilen.length ? zeilen : [''];
}

/** Mehrzeiliger SVG-Text ab Grundlinie (x, y). */
export function TextZeilen({
  zeilen,
  x,
  y,
  schrift = 13,
  zeilenhoehe,
  className,
  gewicht,
  anker = 'start'
}: {
  zeilen: string[];
  x: number;
  y: number;
  schrift?: number;
  zeilenhoehe?: number;
  className?: string;
  gewicht?: number;
  anker?: 'start' | 'middle' | 'end';
}) {
  const lh = zeilenhoehe ?? Math.round(schrift * 1.3);
  return (
    <text x={x} y={y} fontSize={schrift} fontWeight={gewicht} className={className} textAnchor={anker}>
      {zeilen.map((z, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : lh}>
          {z}
        </tspan>
      ))}
    </text>
  );
}

/** Pfeilspitze als Marker; einmal je SVG mit eigener Kennung einbinden. */
export function PfeilMarker({ id, farbe = 'var(--ink-2)' }: { id: string; farbe?: string }) {
  return (
    <defs>
      <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10Z" fill={farbe} />
      </marker>
    </defs>
  );
}

/**
 * Rahmen jeder Grafik: figure mit Stil (einmal je Seite, React 19 hängt ihn in den Kopf), gemessene Breite,
 * Bildunterschrift (ein Satz, was die Grafik zeigt) und eine Textalternative für Screenreader.
 */
export function GrafikRahmen({
  breiteRef,
  beschriftung,
  alternative,
  children,
  label
}: {
  breiteRef: RefObject<HTMLDivElement | null>;
  beschriftung: ReactNode;
  alternative?: ReactNode;
  children: ReactNode;
  label: string;
}) {
  return (
    <figure className="suchkern-grafik" aria-label={label}>
      <style href="suchkern-grafik" precedence="default">
        {GRAFIK_CSS}
      </style>
      <div ref={breiteRef}>{children}</div>
      {alternative ? <div className="sr-alt">{alternative}</div> : null}
      <figcaption>{beschriftung}</figcaption>
    </figure>
  );
}

/** Link in einer SVG-Grafik, der in der App bleibt (wie Link von React Router). */
export function SchaubildLink({ to, label, children }: { to: string; label: string; children: ReactNode }) {
  const href = useHref(to);
  const onClick = useLinkClickHandler(to);
  return (
    <a href={href} onClick={onClick} aria-label={label} className="suchkern-schaubild-link">
      {children}
    </a>
  );
}
