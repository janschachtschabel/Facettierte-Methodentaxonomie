import type { ReactNode } from 'react';
import { useHref, useLinkClickHandler } from 'react-router-dom';
import { GrafikRahmen, PfeilMarker, TextZeilen, umbrechen, useBreite, zeichenJeZeile } from './gemeinsam.js';
import '../../../styles/suchkern-anzeige.css';

export interface AufbauKasten {
  id: 'szenario' | 'ablaufmuster' | 'methoden' | 'hilfen' | 'teilgruppen';
  titel: string;
  /** Zahl aus den geladenen Daten; null, solange sie lädt („…“); ohne Angabe keine Zahl. */
  zahl?: number | null;
  text: string;
  /** Adresse in der App. */
  to: string;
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

const zahlText = (z: number | null | undefined) => (z === undefined ? '' : z === null ? '…' : z.toLocaleString('de-DE'));

/** Farbstreifen je Kasten (nur Zierde: Titel und Lage sagen dasselbe). */
const STREIFEN: Record<AufbauKasten['id'], string> = {
  szenario: 'var(--dA)',
  ablaufmuster: 'var(--dB)',
  methoden: 'var(--dC)',
  hilfen: 'var(--dD)',
  teilgruppen: 'var(--group)'
};

const PAD = 14;
const TITEL = 17;
const ZAHL = 28;
const TEXT = 14;
const TEXT_LH = 19;

interface Gesetzt {
  k: AufbauKasten;
  x: number;
  y: number;
  w: number;
  h: number;
  textZ: string[];
}

/** Höhe eines Kastens der Breite w. */
function kastenHoehe(k: AufbauKasten, w: number): { h: number; textZ: string[] } {
  const textZ = umbrechen(k.text, zeichenJeZeile(w - 2 * PAD, TEXT));
  const zahlH = k.zahl === undefined ? 0 : ZAHL + 6;
  return { h: PAD + 6 + TITEL + 8 + zahlH + textZ.length * TEXT_LH + PAD - 4, textZ };
}

function Kasten({ g }: { g: Gesetzt }) {
  const { k, x, y, w, h, textZ } = g;
  const z = zahlText(k.zahl);
  const yTitel = y + PAD + 6 + TITEL - 3;
  const yZahl = yTitel + 8 + ZAHL - 2;
  const yText = (k.zahl === undefined ? yTitel + 8 : yZahl + 6) + TEXT;
  const label = `${k.titel}${z ? ` (${z})` : ''}: ${k.text}`;
  return (
    <SchaubildLink to={k.to} label={label}>
      <rect className="fokus" x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={11} fill="none" />
      <rect className="kasten" x={x + 0.5} y={y + 0.5} width={w - 1} height={h - 1} rx={8} />
      <rect x={x + 1} y={y + 1} width={w - 2} height={5} rx={2.5} fill={STREIFEN[k.id]} aria-hidden="true" />
      <text x={x + PAD} y={yTitel} fontSize={TITEL} fontWeight={700}>
        {k.titel}
      </text>
      {z && (
        <text x={x + PAD} y={yZahl} fontSize={ZAHL} fontWeight={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
          {z}
        </text>
      )}
      <TextZeilen zeilen={textZ} x={x + PAD} y={yText} schrift={TEXT} zeilenhoehe={TEXT_LH} className="t2" />
    </SchaubildLink>
  );
}

/**
 * Gesamtbild der Systematik: Aus dem Szenario der Lehrkraft wählt der Baukasten ein Ablaufmuster, dessen Schritte
 * Methoden füllen; Hilfen und Teilgruppen begleiten (Band unter Ablaufmuster und Methoden). Unter 560 px stehen die
 * Kästen untereinander. Jeder Kasten führt in den Katalog.
 */
export function AufbauGrafik({ kaesten }: { kaesten: AufbauKasten[] }) {
  const [ref, W] = useBreite();
  const k = (id: AufbauKasten['id']) => kaesten.find((x) => x.id === id);
  const oben = (['szenario', 'ablaufmuster', 'methoden'] as const).map(k).filter((x): x is AufbauKasten => !!x);
  const band = (['hilfen', 'teilgruppen'] as const).map(k).filter((x): x is AufbauKasten => !!x);
  const breit = W >= 560;

  const BAND_KOPF = 30;
  const BAND_PAD = 12;
  const gesetztOben: Gesetzt[] = [];
  const gesetztBand: Gesetzt[] = [];
  let bandRahmen = { x: 0, y: 0, w: 0, h: 0 };
  const pfeile: Array<[number, number, number, number]> = [];
  const begleit: Array<[number, number, number, number]> = [];
  let H: number;

  if (breit) {
    const ag = 40;
    const cw = (W - ag * (oben.length - 1)) / Math.max(1, oben.length);
    const lagen = oben.map((x) => kastenHoehe(x, cw));
    const h1 = Math.max(0, ...lagen.map((l) => l.h));
    oben.forEach((x, i) => gesetztOben.push({ k: x, x: i * (cw + ag), y: 0, w: cw, h: h1, textZ: lagen[i].textZ }));
    for (let i = 1; i < gesetztOben.length; i++) pfeile.push([gesetztOben[i - 1].x + cw + 4, h1 / 2, gesetztOben[i].x - 4, h1 / 2]);
    // Band unter Ablaufmuster und Methoden (2. und 3. Spalte).
    const bx = gesetztOben.length > 1 ? gesetztOben[1].x : 0;
    const by = h1 + 30;
    const bw = W - bx;
    const iw = (bw - BAND_PAD * (band.length + 1)) / Math.max(1, band.length);
    const blagen = band.map((x) => kastenHoehe(x, iw));
    const h2 = Math.max(0, ...blagen.map((l) => l.h));
    band.forEach((x, i) => gesetztBand.push({ k: x, x: bx + BAND_PAD + i * (iw + BAND_PAD), y: by + BAND_KOPF, w: iw, h: h2, textZ: blagen[i].textZ }));
    bandRahmen = { x: bx, y: by, w: bw, h: BAND_KOPF + h2 + BAND_PAD };
    for (const g of gesetztOben.slice(1)) begleit.push([g.x + g.w / 2, h1 + 2, g.x + g.w / 2, by - 2]);
    H = by + bandRahmen.h;
  } else {
    const vg = 34;
    let y = 0;
    oben.forEach((x, i) => {
      const l = kastenHoehe(x, W);
      gesetztOben.push({ k: x, x: 0, y, w: W, h: l.h, textZ: l.textZ });
      if (i > 0) pfeile.push([W / 2, gesetztOben[i - 1].y + gesetztOben[i - 1].h + 3, W / 2, y - 3]);
      y += l.h + vg;
    });
    const by = y - vg + 24;
    const iw = W - 2 * BAND_PAD;
    let iy = by + BAND_KOPF;
    band.forEach((x) => {
      const l = kastenHoehe(x, iw);
      gesetztBand.push({ k: x, x: BAND_PAD, y: iy, w: iw, h: l.h, textZ: l.textZ });
      iy += l.h + BAND_PAD;
    });
    bandRahmen = { x: 0, y: by, w: W, h: iy - by };
    const letzter = gesetztOben[gesetztOben.length - 1];
    if (letzter) begleit.push([W / 2, letzter.y + letzter.h + 2, W / 2, by - 2]);
    H = by + bandRahmen.h;
  }

  const mitZahl = (x: AufbauKasten) => `${x.titel}${x.zahl === undefined ? '' : ` (${zahlText(x.zahl)})`}`;
  const beschreibung =
    `${oben.map(mitZahl).join(' → ')}. ` +
    oben.map((x) => `${x.titel}: ${x.text}.`).join(' ') +
    (band.length ? ` Ablaufmuster und Methoden werden begleitet von ${band.map(mitZahl).join(' und ')}. ${band.map((x) => `${x.titel}: ${x.text}.`).join(' ')}` : '');

  return (
    <GrafikRahmen
      breiteRef={ref}
      label="Gesamtbild: vom Szenario zur Methode"
      beschriftung={
        <>
          Vom Szenario der Lehrkraft über das Ablaufmuster zu den Methoden; Hilfen und Teilgruppen begleiten. Die Zahlen
          stammen aus dem Katalog; jeder Kasten führt dorthin.
        </>
      }
    >
      <svg className="suchkern-schaubild" viewBox={`-4 -4 ${W + 8} ${H + 8}`} role="group" aria-labelledby="aufbau-titel" aria-describedby="aufbau-desc">
        <title id="aufbau-titel">Gesamtbild: vom Szenario zur Methode</title>
        <desc id="aufbau-desc">{beschreibung}</desc>
        <PfeilMarker id="aufbau-pfeil" />
        {pfeile.map(([x1, y1, x2, y2], i) => (
          <path key={`p${i}`} d={`M${x1} ${y1}L${x2} ${y2}`} stroke="var(--ink-2)" strokeWidth={1.6} fill="none" markerEnd="url(#aufbau-pfeil)" />
        ))}
        {begleit.map(([x1, y1, x2, y2], i) => (
          <path key={`b${i}`} d={`M${x1} ${y1}L${x2} ${y2}`} stroke="var(--ink-2)" strokeWidth={1.2} strokeDasharray="3 3" fill="none" />
        ))}
        {band.length > 0 && (
          <g>
            <rect
              x={bandRahmen.x + 0.5}
              y={bandRahmen.y + 0.5}
              width={bandRahmen.w - 1}
              height={bandRahmen.h - 1}
              rx={10}
              fill="var(--surface-2)"
              stroke="var(--rule)"
              strokeDasharray="5 3"
            />
            <text x={bandRahmen.x + BAND_PAD} y={bandRahmen.y + 20} fontSize={12.5} fontWeight={700} className="t2" letterSpacing={0.6}>
              BEGLEITET VON
            </text>
          </g>
        )}
        {gesetztOben.map((g) => (
          <Kasten key={g.k.id} g={g} />
        ))}
        {gesetztBand.map((g) => (
          <Kasten key={g.k.id} g={g} />
        ))}
      </svg>
    </GrafikRahmen>
  );
}
