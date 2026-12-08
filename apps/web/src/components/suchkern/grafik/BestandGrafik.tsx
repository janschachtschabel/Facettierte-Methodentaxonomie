import { suchkern } from '@fmt/core';
import { GrafikRahmen, SichtSymbol, TextZeilen, sichtFarbe, umbrechen, useBreite, zeichenJeZeile } from './gemeinsam.js';

export interface BalkenZeile {
  id: string;
  label: string;
  sicht: suchkern.SichtId;
  anzahl: number;
}

const zahl = (n: number) => n.toLocaleString('de-DE');

/**
 * Aussagen je Merkmal als liegende Balken (eine Achse, Balken am Nullpunkt verankert), gekennzeichnet nach Sicht
 * (Farbe und Symbol); Wert am Balkenende, Kennung und Bezeichnung links.
 */
export function AussagenBalken({ zeilen, sichten }: { zeilen: BalkenZeile[]; sichten: Array<{ id: suchkern.SichtId; label: string }> }) {
  const [ref, W] = useBreite();
  const schmal = W < 560;
  const labelW = schmal ? 66 : Math.min(330, W * 0.36);
  const wertW = 50;
  const zh = 26;
  const bh = 14;
  const max = Math.max(1, ...zeilen.map((z) => z.anzahl));
  const plotW = W - labelW - wertW;
  const vorhanden = sichten.filter((s) => zeilen.some((z) => z.sicht === s.id));
  // Legende bricht um, wenn die Breite nicht reicht.
  const legende: Array<{ s: (typeof vorhanden)[number]; x: number; y: number }> = [];
  {
    let lx = 0;
    let ly = 0;
    for (const s of vorhanden) {
      const breite = 16 + s.label.length * 6.4 + 14;
      if (lx > 0 && lx + breite > W) {
        lx = 0;
        ly += 20;
      }
      legende.push({ s, x: lx, y: ly });
      lx += breite;
    }
  }
  const legendeH = 24 + (legende.length ? legende[legende.length - 1].y : 0);
  const H = legendeH + zeilen.length * zh + 6;
  const kuerze = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
  const maxZeichen = Math.floor((labelW - 26) / (13 * 0.5));

  return (
    <GrafikRahmen
      breiteRef={ref}
      label="Diagramm: Aussagen je Merkmal"
      beschriftung={<>Das Diagramm zeigt, wie viele Aussagen der Methodendatenbank jedes Merkmal trägt; Merkmale ohne Aussage fehlen.</>}
      alternative={
        <table>
          <caption>Aussagen je Merkmal</caption>
          <tbody>
            {zeilen.map((z) => (
              <tr key={z.id}>
                <th scope="row">
                  {z.id} {z.label}
                </th>
                <td>{z.anzahl}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="balken-titel">
        <title id="balken-titel">Aussagen je Merkmal: {zeilen.map((z) => `${z.id} ${z.anzahl}`).join(', ')}</title>
        {legende.map(({ s, x, y }) => (
          <g key={s.id}>
            <SichtSymbol sicht={s.id} x={x + 6} y={y + 9} r={5.5} />
            <text x={x + 16} y={y + 13} fontSize={12.5} className="t2">
              {s.label}
            </text>
          </g>
        ))}
        <line x1={labelW} x2={labelW} y1={legendeH - 2} y2={H - 4} stroke="var(--rule)" />
        {zeilen.map((z, i) => {
          const y = legendeH + i * zh;
          const w = Math.max(2, (z.anzahl / max) * plotW);
          return (
            <g key={z.id}>
              <title>{`${z.id} ${z.label}: ${zahl(z.anzahl)} Aussagen`}</title>
              <rect x={0} y={y} width={W} height={zh} fill="transparent" />
              <SichtSymbol sicht={z.sicht} x={6} y={y + zh / 2} r={5} />
              <text x={16} y={y + zh / 2 + 4.5} fontSize={13}>
                <tspan fontWeight={700}>{z.id}</tspan>
                {!schmal && <tspan className="t2"> {kuerze(z.label, maxZeichen - 4)}</tspan>}
              </text>
              <path
                d={
                  w > 6
                    ? `M${labelW} ${y + (zh - bh) / 2} h${w - 4} a4 4 0 0 1 4 4 v${bh - 8} a4 4 0 0 1 -4 4 h${-(w - 4)} Z`
                    : `M${labelW} ${y + (zh - bh) / 2} h${w} v${bh} h${-w} Z`
                }
                fill={sichtFarbe(z.sicht)}
              />
              <text x={labelW + w + 6} y={y + zh / 2 + 4.5} fontSize={13} fontWeight={600}>
                {zahl(z.anzahl)}
              </text>
            </g>
          );
        })}
      </svg>
    </GrafikRahmen>
  );
}

export interface Segment {
  id: string;
  label: string;
  anzahl: number;
}

/** Suchfähigkeit als ein geteilter Balken (Anteile am Ganzen) mit Beschriftung je Teil. */
export function SuchfaehigkeitBalken({ segmente }: { segmente: Segment[] }) {
  const [ref, W] = useBreite();
  const summe = Math.max(1, segmente.reduce((s, x) => s + x.anzahl, 0));
  const bh = 30;
  // Abstufung eines Tons (geordnet: Pilot, Vorschlag, keine Lernhandlung), dazu Muster als zweites Merkmal.
  const fuellung = ['var(--ink)', 'var(--ink-2)', 'url(#such-muster)'];
  let x = 0;
  const lagen = segmente.map((s) => {
    const w = (s.anzahl / summe) * W;
    const l = { s, x, w };
    x += w;
    return l;
  });
  const spalte = W / Math.max(1, segmente.length);
  const texte = segmente.map((s) => umbrechen(`${zahl(s.anzahl)} ${s.label}`, zeichenJeZeile(spalte - 14, 13)));
  const H = bh + 28 + Math.max(...texte.map((t) => t.length)) * 17 + 4;
  return (
    <GrafikRahmen
      breiteRef={ref}
      label="Diagramm: Suchfähigkeit der Einträge"
      beschriftung={<>Der Balken zeigt, wie viele Einträge eine Lernhandlung tragen und damit für die Methodensuche taugen.</>}
      alternative={
        <ul>
          {segmente.map((s) => (
            <li key={s.id}>
              {s.label}: {s.anzahl}
            </li>
          ))}
        </ul>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="such-titel">
        <title id="such-titel">Suchfähigkeit: {segmente.map((s) => `${s.label} ${s.anzahl}`).join(', ')}</title>
        <defs>
          <pattern id="such-muster" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill="var(--surface-2)" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="var(--ink-2)" strokeWidth="2" />
          </pattern>
        </defs>
        {lagen.map((l, i) => (
          <g key={l.s.id}>
            <title>{`${l.s.label}: ${l.s.anzahl}`}</title>
            <rect x={l.x + (i ? 1 : 0)} y={0} width={Math.max(2, l.w - (i ? 1 : 0) - (i < lagen.length - 1 ? 1 : 0))} height={bh} rx={4} fill={fuellung[i] ?? 'var(--rule)'} stroke="var(--ink-2)" strokeWidth={0.8} />
          </g>
        ))}
        {lagen.map((l, i) => {
          // Beschriftungen unter dem Balken, nebeneinander; sie verschieben sich, damit schmale Teile lesbar bleiben.
          const tx = i * spalte;
          return (
            <g key={`b${l.s.id}`}>
              <path d={`M${l.x + l.w / 2} ${bh + 2} V${bh + 10} H${tx + 6}`} stroke="var(--ink-2)" fill="none" />
              <TextZeilen zeilen={texte[i]} x={tx + 8} y={bh + 27} schrift={13} zeilenhoehe={17} />
            </g>
          );
        })}
      </svg>
    </GrafikRahmen>
  );
}
