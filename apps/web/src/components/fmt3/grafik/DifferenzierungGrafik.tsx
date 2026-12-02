import type { ReactNode } from 'react';
import { GrafikRahmen, PfeilMarker, TextZeilen, umbrechen, useBreite, zeichenJeZeile } from './gemeinsam.js';

export interface DifferenzierungDaten {
  /** Reihenfolge E50: Art der Anpassung und was sie heißt. */
  stufen: Array<{ titel: string; text: string }>;
  /** Die drei Befunde je Teilgruppe. */
  befunde: Array<{ titel: string; text: string }>;
  /** Satz zur Zusage (alle drei Befunde). */
  zusage: string;
  /** Was geschieht, wenn ein Befund fehlt. */
  sonst: string;
  /** Zielwirkung F50: erhalten, verändert, unbekannt. */
  zielwirkung: Array<{ titel: string; text: string }>;
}

/**
 * Grafik 6: Binnendifferenzierung. Links die Treppe der Anpassungen in der Reihenfolge E50 (erst der Zugang, zuletzt
 * der Methodenwechsel), rechts die drei Befunde je Teilgruppe, aus denen allein eine Zusage folgt; unten die
 * Zielwirkung F50.
 */
export function DifferenzierungGrafik({ daten }: { daten: DifferenzierungDaten }) {
  const [ref, W] = useBreite();
  const breit = W >= 820;
  const pad = 10;
  const el: ReactNode[] = [];

  const linksW = breit ? W * 0.56 : W;
  const n = daten.stufen.length;
  let H = 0;

  // Befunde und Zusage
  const rx = breit ? linksW + 50 : 0;
  const rw = breit ? W - rx : W;
  const bw = breit ? rw - 30 : W - 30;
  const befL = daten.befunde.map((b, i) => ({
    b,
    titelZ: umbrechen(`${i + 1}. ${b.titel}`, zeichenJeZeile(bw - 2 * pad - 26, 14.5)),
    textZ: umbrechen(b.text, zeichenJeZeile(bw - 2 * pad - 26, 12.5))
  }));
  const befH = (l: (typeof befL)[number]) => pad + l.titelZ.length * 18 + 2 + l.textZ.length * 16 + pad;
  const befGesamt = befL.reduce((n, l) => n + befH(l) + 8, -8);

  // Treppe
  const stufeW = breit ? (linksW - 30) / n : W - (n - 1) * 14;
  const stufenL = daten.stufen.map((s, i) => ({
    s,
    titelZ: umbrechen(`${i + 1} ${s.titel}`, zeichenJeZeile(stufeW - 2 * pad, 15)),
    textZ: umbrechen(s.text, zeichenJeZeile(stufeW - 2 * pad, 12.5))
  }));
  const textH = (l: (typeof stufenL)[number]) => pad + l.titelZ.length * 19 + 4 + l.textZ.length * 16 + pad;
  let treppeUnten = 0;
  if (breit) {
    const minH = Math.max(...stufenL.map(textH));
    const anstieg = Math.max(26, (befGesamt - minH) / Math.max(1, n - 1));
    const top = 30;
    treppeUnten = top + minH + anstieg * (n - 1);
    stufenL.forEach((l, i) => {
      const x = i * stufeW;
      const h = minH + anstieg * i;
      const y = treppeUnten - h;
      el.push(
        <g key={`t${i}`}>
          <rect x={x + 1} y={y} width={stufeW - 2} height={h} rx={4} fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.4} />
          <rect x={x + 1} y={y} width={stufeW - 2} height={5} rx={2} fill="var(--ink-2)" opacity={0.25 + 0.2 * i} />
          <TextZeilen zeilen={l.titelZ} x={x + pad} y={y + pad + 18} schrift={15} zeilenhoehe={19} gewicht={700} />
          <TextZeilen zeilen={l.textZ} x={x + pad} y={y + pad + 18 + l.titelZ.length * 19 + 2} schrift={12.5} zeilenhoehe={16} />
        </g>
      );
    });
    el.push(
      <g key="treppe-pfeil">
        <path d={`M8 ${18} H${linksW - 40}`} stroke="var(--ink-2)" strokeWidth={1.5} markerEnd="url(#bd-pfeil)" />
        <text x={8} y={12} fontSize={12.5} className="t2">
          erst die nächste Stufe, wenn die vorige nicht reicht
        </text>
      </g>
    );
  } else {
    let y = 22;
    el.push(
      <text key="treppe-satz" x={0} y={14} fontSize={12.5} className="t2">
        erst die nächste Stufe, wenn die vorige nicht reicht
      </text>
    );
    stufenL.forEach((l, i) => {
      const x = i * 14;
      const h = textH(l);
      el.push(
        <g key={`t${i}`}>
          <rect x={x + 1} y={y} width={stufeW - 2} height={h} rx={4} fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.4} />
          <TextZeilen zeilen={l.titelZ} x={x + pad} y={y + pad + 14} schrift={15} zeilenhoehe={19} gewicht={700} />
          <TextZeilen zeilen={l.textZ} x={x + pad} y={y + pad + 14 + l.titelZ.length * 19} schrift={12.5} zeilenhoehe={16} />
        </g>
      );
      y += h + 6;
    });
    treppeUnten = y;
  }

  let y = breit ? 30 : treppeUnten + 46;
  if (breit) {
    el.push(<path key="zu-befund" d={`M${n * stufeW + 4} ${treppeUnten - 40} H${rx - 6}`} stroke="var(--ink-2)" strokeWidth={2} markerEnd="url(#bd-pfeil)" />);
  } else {
    el.push(
      <g key="zu-befund">
        <path d={`M${W / 2} ${treppeUnten + 2} V${y - 22}`} stroke="var(--ink-2)" strokeWidth={2} markerEnd="url(#bd-pfeil)" />
        <text x={W / 2 + 10} y={treppeUnten + 22} fontSize={12.5} className="t2">
          jede Anpassung wird geprüft
        </text>
      </g>
    );
  }
  if (breit) {
    el.push(
      <text key="pruef" x={rx} y={16} fontSize={12.5} className="t2">
        jede Anpassung wird je Teilgruppe geprüft
      </text>
    );
  }
  const befTop = y;
  const ankerY: number[] = [];
  befL.forEach((l, i) => {
    const h = befH(l);
    el.push(
      <g key={`b${i}`}>
        <rect x={rx + 1} y={y} width={bw - 2} height={h} rx={6} fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.4} />
        <rect x={rx + pad} y={y + pad + 2} width={16} height={16} rx={3} fill="none" stroke="var(--ink)" strokeWidth={1.6} />
        <path d={`M${rx + pad + 3.5} ${y + pad + 10}l3.5 4l6 -7.5`} stroke="var(--ink)" strokeWidth={2} fill="none" strokeLinecap="round" />
        <TextZeilen zeilen={l.titelZ} x={rx + pad + 26} y={y + pad + 14} schrift={14.5} zeilenhoehe={18} gewicht={700} />
        <TextZeilen zeilen={l.textZ} x={rx + pad + 26} y={y + pad + 14 + l.titelZ.length * 18 + 1} schrift={12.5} zeilenhoehe={16} className="t2" />
      </g>
    );
    ankerY.push(y + h / 2);
    y += h + 8;
  });
  const befUnten = y - 8;
  // Klammer rechts
  const kx = rx + bw + 8;
  el.push(<path key="klammer" d={`M${rx + bw} ${befTop + 6} H${kx} V${befUnten - 6} H${rx + bw}`} stroke="var(--ink-2)" strokeWidth={1.5} fill="none" />);
  const zusZ = umbrechen(daten.zusage, zeichenJeZeile(rw - 2 * pad, 14));
  const sonstZ = umbrechen(daten.sonst, zeichenJeZeile(rw - 2 * pad, 12.5));
  const zusTop = befUnten + 30;
  const zusH = pad + zusZ.length * 18 + 6 + sonstZ.length * 16 + pad;
  el.push(
    <g key="zusage">
      <path d={`M${kx} ${(befTop + befUnten) / 2} H${kx + 12} V${zusTop - 12} H${rx + rw / 2} V${zusTop - 3}`} stroke="var(--ink-2)" strokeWidth={1.5} fill="none" markerEnd="url(#bd-pfeil)" />
      <rect x={rx + 1} y={zusTop} width={rw - 2} height={zusH} rx={8} fill="var(--surface-2)" stroke="var(--ink)" strokeWidth={2.5} />
      <TextZeilen zeilen={zusZ} x={rx + pad} y={zusTop + pad + 13} schrift={14} zeilenhoehe={18} gewicht={700} />
      <TextZeilen zeilen={sonstZ} x={rx + pad} y={zusTop + pad + 13 + zusZ.length * 18 + 4} schrift={12.5} zeilenhoehe={16} />
    </g>
  );
  H = Math.max(treppeUnten, zusTop + zusH) + 24;

  // Zielwirkung F50
  const zs = W >= 640 ? daten.zielwirkung.length : 1;
  const zg = 10;
  const zw = (W - zg * (zs - 1)) / zs;
  const zL = daten.zielwirkung.map((z) => ({ z, textZ: umbrechen(z.text, zeichenJeZeile(zw - 2 * pad, 12.5)) }));
  el.push(
    <text key="f50" x={0} y={H + 4} fontSize={15} fontWeight={700}>
      Zielwirkung einer Anpassung (F50)
    </text>
  );
  const zTop = H + 16;
  const zReihen = Math.ceil(zL.length / zs);
  const zH = Array.from({ length: zReihen }, (_, r) => Math.max(...zL.slice(r * zs, r * zs + zs).map((l) => pad + 18 + 4 + l.textZ.length * 16 + pad)));
  zL.forEach((l, i) => {
    const r = Math.floor(i / zs);
    const c = i % zs;
    const x = c * (zw + zg);
    const yy = zTop + zH.slice(0, r).reduce((s, h) => s + h, 0) + r * zg;
    el.push(
      <g key={`z${i}`}>
        <rect x={x + 1} y={yy} width={zw - 2} height={zH[r]} rx={6} fill="var(--surface)" stroke="var(--rule)" />
        <text x={x + pad} y={yy + pad + 14} fontSize={14.5} fontWeight={700}>
          {l.z.titel}
        </text>
        <TextZeilen zeilen={l.textZ} x={x + pad} y={yy + pad + 18 + 4 + 11} schrift={12.5} zeilenhoehe={16} />
      </g>
    );
  });
  H = zTop + zH.reduce((s, h) => s + h, 0) + zg * (zReihen - 1) + 2;

  return (
    <GrafikRahmen
      breiteRef={ref}
      label="Grafik: Binnendifferenzierung nach E50 und F50"
      beschriftung={
        <>
          Die Grafik zeigt die Reihenfolge der Anpassungen für eine Teilgruppe (E50), die drei Befunde, die jede
          Anpassung braucht, und die Zielwirkung (F50).
        </>
      }
      alternative={
        <div>
          <ol>
            {daten.stufen.map((s) => (
              <li key={s.titel}>
                {s.titel}: {s.text}
              </li>
            ))}
          </ol>
          <ul>
            {daten.befunde.map((b) => (
              <li key={b.titel}>
                {b.titel}: {b.text}
              </li>
            ))}
          </ul>
          <p>
            {daten.zusage} {daten.sonst}
          </p>
          <ul>
            {daten.zielwirkung.map((z) => (
              <li key={z.titel}>
                {z.titel}: {z.text}
              </li>
            ))}
          </ul>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="bd-titel">
        <title id="bd-titel">Binnendifferenzierung: Reihenfolge {daten.stufen.map((s) => s.titel).join(', ')}; Zusage nur mit allen drei Befunden</title>
        <PfeilMarker id="bd-pfeil" />
        {el}
      </svg>
    </GrafikRahmen>
  );
}
