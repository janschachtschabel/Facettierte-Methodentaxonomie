import { fmt3 } from '@fmt/core';
import { GrafikRahmen, SichtSymbol, TextZeilen, sichtFarbe, umbrechen, useBreite, zeichenJeZeile } from './gemeinsam.js';

export interface TraegerGrafikGruppe {
  id: string;
  label: string;
  /** Trägertypen im Klartext. */
  typen: string[];
  merkmale: Array<{ id: string; label: string; sicht: fmt3.SichtId }>;
}

/**
 * Grafik 2: Woran hängt eine Aussage? Je Gruppe von Trägern die Merkmale, die an diesem Träger stehen können,
 * gekennzeichnet nach ihrer Standardsicht (Farbe und Symbol). Ein Merkmal mit mehreren Trägern steht in mehreren
 * Gruppen.
 */
export function TraegerGrafik({ gruppen, sichten }: { gruppen: TraegerGrafikGruppe[]; sichten: Array<{ id: fmt3.SichtId; label: string }> }) {
  const [ref, W] = useBreite();
  const spalten = W >= 900 ? 3 : W >= 580 ? 2 : 1;
  const gap = 12;
  const kw = (W - gap * (spalten - 1)) / spalten;
  const pad = 12;
  const chipW = 50;
  const chipH = 22;
  const chipGap = 5;
  const chipsJeZeile = Math.max(1, Math.floor((kw - 2 * pad + chipGap) / (chipW + chipGap)));

  // Legende oben, umbrechend.
  const legende: Array<{ id: fmt3.SichtId; label: string; x: number; y: number }> = [];
  {
    let x = 0;
    let y = 14;
    for (const s of sichten) {
      const w = 22 + s.label.length * 13 * 0.5 + 18;
      if (x + w > W && x > 0) {
        x = 0;
        y += 22;
      }
      legende.push({ ...s, x, y });
      x += w;
    }
  }
  const legendeH = (legende.length ? legende[legende.length - 1].y : 0) + 18;

  const layout = gruppen.map((g) => {
    const titel = umbrechen(g.label, zeichenJeZeile(kw - 2 * pad - 80, 16));
    const typen = umbrechen(g.typen.join(' · '), zeichenJeZeile(kw - 2 * pad, 12.5));
    const zeilen = Math.ceil(g.merkmale.length / chipsJeZeile);
    const hoehe = pad + titel.length * 20 + 4 + typen.length * 16 + 10 + zeilen * (chipH + chipGap) + pad - chipGap;
    return { g, titel, typen, hoehe };
  });
  const reihen = Math.ceil(layout.length / spalten);
  const reiheH = Array.from({ length: reihen }, (_, r) => Math.max(...layout.slice(r * spalten, r * spalten + spalten).map((l) => l.hoehe)));
  const top = legendeH + 12;
  const H = top + reiheH.reduce((s, h) => s + h, 0) + gap * (reihen - 1) + 2;

  return (
    <GrafikRahmen
      breiteRef={ref}
      label="Grafik: Träger und Merkmale"
      beschriftung={
        <>
          Die Grafik zeigt, an welchen Trägern eine Aussage hängen kann: je Gruppe die Zahl der Merkmale und ihre
          Kennungen, gekennzeichnet nach ihrer Standardsicht. Ein Merkmal mit mehreren Trägern steht in mehreren Gruppen.
        </>
      }
      alternative={
        <ul>
          {gruppen.map((g) => (
            <li key={g.id}>
              {g.label} ({g.typen.join(', ')}): {g.merkmale.length} Merkmale, {g.merkmale.map((m) => `${m.id} ${m.label}`).join('; ')}
            </li>
          ))}
        </ul>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="traeger-titel">
        <title id="traeger-titel">Träger und Merkmale: {gruppen.map((g) => `${g.label} ${g.merkmale.length}`).join(', ')}</title>
        {legende.map((s) => (
          <g key={s.id}>
            <SichtSymbol sicht={s.id} x={s.x + 7} y={s.y - 4} r={6} />
            <text x={s.x + 18} y={s.y} fontSize={13} className="t2">
              {s.label}
            </text>
          </g>
        ))}
        {layout.map((l, i) => {
          const r = Math.floor(i / spalten);
          const c = i % spalten;
          const x = c * (kw + gap);
          const y = top + reiheH.slice(0, r).reduce((s, h) => s + h, 0) + r * gap;
          const yTyp = y + pad + l.titel.length * 20 + 4 + 8;
          const yChips = yTyp + (l.typen.length - 1) * 16 + 12;
          return (
            <g key={l.g.id}>
              <rect x={x + 0.5} y={y + 0.5} width={kw - 1} height={reiheH[r] - 1} rx={8} fill="var(--surface)" stroke="var(--rule)" />
              <TextZeilen zeilen={l.titel} x={x + pad} y={y + pad + 14} schrift={16} zeilenhoehe={20} gewicht={700} />
              <text x={x + kw - pad} y={y + pad + 15} fontSize={22} fontWeight={700} textAnchor="end">
                {l.g.merkmale.length}
              </text>
              <text x={x + kw - pad} y={y + pad + 30} fontSize={11.5} textAnchor="end" className="t2">
                Merkmale
              </text>
              <TextZeilen zeilen={l.typen} x={x + pad} y={yTyp} schrift={12.5} zeilenhoehe={16} className="t2" />
              {l.g.merkmale.map((m, j) => {
                const cx = x + pad + (j % chipsJeZeile) * (chipW + chipGap);
                const cy = yChips + Math.floor(j / chipsJeZeile) * (chipH + chipGap);
                return (
                  <g key={m.id}>
                    <title>{`${m.id} ${m.label}`}</title>
                    <rect x={cx} y={cy} width={chipW} height={chipH} rx={4} fill={sichtFarbe(m.sicht)} fillOpacity={0.16} stroke={sichtFarbe(m.sicht)} />
                    <SichtSymbol sicht={m.sicht} x={cx + 10} y={cy + chipH / 2} r={5} />
                    <text x={cx + 19} y={cy + 15.5} fontSize={12.5} fontWeight={600}>
                      {m.id}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </GrafikRahmen>
  );
}
