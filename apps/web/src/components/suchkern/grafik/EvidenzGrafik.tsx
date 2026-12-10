import { useId } from 'react';
import { BEZUEGE, BEZUG_TEXT, GRADE, type Bezug, type Grad } from '../../../data/belege.js';
import { GrafikRahmen, SchaubildLink, TextZeilen, umbrechen, useBreite, zeichenJeZeile } from './gemeinsam.js';
import '../../../styles/suchkern-anzeige.css';

export interface EvidenzGrafikDaten {
  /** Alle Evidenzaussagen; die Balken zeigen den Anteil daran. */
  aussagen: number;
  jeGrad: Record<Grad, number>;
  gradBezug: Record<Grad, Record<Bezug, number>>;
  /** Satz je Grad, etwa „Evidenzgrad A: Mindestens zwei unabhängige Synthesen …“. */
  gradText: Record<Grad, string>;
}

/** Farbe je Bezug; dazu stehen die Zahlen immer als Text neben dem Balken (Farbe ist nie die einzige Angabe). */
const FARBE: Record<Bezug, string> = {
  methode: 'var(--dA)',
  prinzip: 'var(--dC)',
  programm: 'var(--dD)',
  ohne: 'var(--ink-2)'
};
const DECKKRAFT: Record<Bezug, number> = { methode: 1, prinzip: 1, programm: 1, ohne: 0.4 };

const zahl = (n: number) => n.toLocaleString('de-DE');
const prozent = (n: number, von: number) => (von ? Math.round((n / von) * 100) : 0);

/** Der Satz ohne das vorangestellte „Evidenzgrad A:“. */
const satzVon = (t: string) => t.replace(/^Evidenzgrad [ABC]:\s*/, '');

/** „24 Befunde zur Methode“, aber „1 Befund zum Wirkprinzip“ (Mehrzahl ab 2). */
const bezugMitZahl = (b: Bezug, n: number) => `${zahl(n)} ${n === 1 ? BEZUG_TEXT[b] : BEZUG_TEXT[b].replace(/^Befund /, 'Befunde ')}`;

/** „24 Befunde zur Methode, 12 Befunde zum Wirkprinzip“ (nur Bezüge mit Aussagen, in fester Reihenfolge). */
const teileText = (z: Record<Bezug, number>) =>
  BEZUEGE.filter((b) => z[b] > 0)
    .map((b) => bezugMitZahl(b, z[b]))
    .join(', ');

const BALKEN = 22;
const SATZ = 13.5;
const SATZ_LH = 18;
const ZAHL_SCHRIFT = 13.5;
const ZAHL_LH = 18;

/**
 * Evidenzgrade A, B und C: je Grad eine Zeile mit dem Satz des Grads und einem Balken, dessen Länge der Anteil an allen
 * Evidenzaussagen ist, geteilt nach dem Bezug des Befunds (Methode, Wirkprinzip, Programm, ohne Angabe). Die Zahlen
 * stehen als Text daneben. Jede Zeile führt zu den Belegen dieses Grads. Ab 640 px stehen Satz und Balken nebeneinander.
 */
export function EvidenzGrafik({ daten }: { daten: EvidenzGrafikDaten }) {
  const [ref, W] = useBreite();
  const id = useId();
  const breit = W >= 640;
  const d = daten;

  // Legende oben: Farbfeld und Name je Bezug, umbrechend.
  const legende: Array<{ b: Bezug; x: number; y: number }> = [];
  {
    let x = 0;
    let y = 0;
    for (const b of BEZUEGE) {
      const w = 14 + 6 + BEZUG_TEXT[b].length * 13 * 0.5 + 22;
      if (x > 0 && x + w > W) {
        x = 0;
        y += 22;
      }
      legende.push({ b, x, y });
      x += w;
    }
  }
  const legendeH = (legende.length ? legende[legende.length - 1].y : 0) + 14 + 18;

  const labelW = breit ? Math.min(400, Math.round(W * 0.4)) : W;
  const balkenX = breit ? labelW + 28 : 14;
  const balkenMax = W - balkenX - 14;
  const satzZeichen = zeichenJeZeile(labelW - 44, SATZ);
  const zahlZeichen = zeichenJeZeile(balkenMax, ZAHL_SCHRIFT);

  let y = legendeH;
  const zeilen = GRADE.map((g) => {
    const satzZ = umbrechen(satzVon(d.gradText[g]), satzZeichen);
    const n = d.jeGrad[g];
    const kopf = `${zahl(n)} Evidenzaussagen (${prozent(n, d.aussagen)} %)`;
    const teile = teileText(d.gradBezug[g]);
    const teileZ = teile ? umbrechen(teile, zahlZeichen) : [];
    const linksH = 24 + satzZ.length * SATZ_LH;
    const rechtsH = BALKEN + 8 + ZAHL_LH + teileZ.length * ZAHL_LH;
    const h = (breit ? Math.max(linksH, rechtsH) : linksH + 10 + rechtsH) + 20;
    const z = { g, y, h, satzZ, kopf, teileZ, linksH };
    y += h + 10;
    return z;
  });
  const H = y - 10;

  const beschreibung =
    `Von ${zahl(d.aussagen)} Evidenzaussagen haben ` +
    GRADE.map((g) => `${zahl(d.jeGrad[g])} den Grad ${g}${teileText(d.gradBezug[g]) ? ` (${teileText(d.gradBezug[g])})` : ''}`).join('; ') +
    '.';

  return (
    <GrafikRahmen
      breiteRef={ref}
      label="Evidenzgrade A, B und C"
      beschriftung={
        <>
          Je Grad ein Balken: seine Länge ist der Anteil an allen {zahl(d.aussagen)} Evidenzaussagen, geteilt nach dem Bezug des
          Befunds. Jede Zeile führt zu den Belegen dieses Grads.
        </>
      }
    >
      <svg className="suchkern-schaubild" viewBox={`-4 -4 ${W + 8} ${H + 8}`} role="group" aria-labelledby={`${id}-titel`} aria-describedby={`${id}-desc`}>
        <title id={`${id}-titel`}>Evidenzgrade A, B und C</title>
        <desc id={`${id}-desc`}>{beschreibung}</desc>
        <g aria-hidden="true">
          {legende.map(({ b, x, y: ly }) => (
            <g key={b}>
              <rect x={x} y={ly} width={14} height={14} rx={2} fill={FARBE[b]} fillOpacity={DECKKRAFT[b]} />
              <text x={x + 20} y={ly + 12} fontSize={13} className="t2">
                {BEZUG_TEXT[b]}
              </text>
            </g>
          ))}
        </g>
        {zeilen.map((z) => {
          const n = d.jeGrad[z.g];
          const bx = balkenX;
          const by = breit ? z.y + 12 : z.y + 12 + z.linksH + 10;
          const laenge = d.aussagen ? (n / d.aussagen) * balkenMax : 0;
          let sx = bx;
          const label = `${d.gradText[z.g]}. ${z.kopf}${z.teileZ.length ? `: ${z.teileZ.join(' ')}` : ''}. Zu den Belegen mit Grad ${z.g}.`;
          return (
            <SchaubildLink key={z.g} to={`/katalog/belege?grad=${z.g}`} label={label}>
              <rect className="fokus" x={-3} y={z.y - 3} width={W + 6} height={z.h + 6} rx={11} fill="none" />
              <rect className="kasten" x={0.5} y={z.y + 0.5} width={W - 1} height={z.h - 1} rx={8} />
              {/* Grad und Satz */}
              <text x={14} y={z.y + 12 + 22} fontSize={26} fontWeight={600}>
                {z.g}
              </text>
              <text x={44} y={z.y + 12 + 14} fontSize={14} fontWeight={600}>
                Grad {z.g}
              </text>
              <TextZeilen zeilen={z.satzZ} x={44} y={z.y + 12 + 14 + SATZ_LH} schrift={SATZ} zeilenhoehe={SATZ_LH} className="t2" />
              {/* Balken: Spur = alle Evidenzaussagen, Füllung = dieser Grad, geteilt nach Bezug */}
              <g>
                <rect x={bx} y={by} width={balkenMax} height={BALKEN} rx={3} fill="none" stroke="var(--rule)" />
                {BEZUEGE.map((b) => {
                  const w = n ? (d.gradBezug[z.g][b] / n) * laenge : 0;
                  const x0 = sx;
                  sx += w;
                  return w > 0 ? (
                    <rect key={b} x={x0} y={by} width={w} height={BALKEN} fill={FARBE[b]} fillOpacity={DECKKRAFT[b]} stroke="var(--surface)" strokeWidth={1.5} />
                  ) : null;
                })}
                <text x={bx} y={by + BALKEN + 8 + 13} fontSize={ZAHL_SCHRIFT} fontWeight={600}>
                  {z.kopf}
                </text>
                <TextZeilen zeilen={z.teileZ} x={bx} y={by + BALKEN + 8 + 13 + ZAHL_LH} schrift={ZAHL_SCHRIFT} zeilenhoehe={ZAHL_LH} className="t2" />
              </g>
            </SchaubildLink>
          );
        })}
      </svg>
    </GrafikRahmen>
  );
}
