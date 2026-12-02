import { useState } from 'react';
import { fmt3 } from '@fmt/core';
import { GrafikRahmen, SichtSymbol, TextZeilen, sichtFarbe, umbrechen, useBreite, zeichenJeZeile } from './gemeinsam.js';

type SichtId = fmt3.SichtId;

export interface SichtKachel {
  id: SichtId;
  label: string;
  w: string[];
  /** Merkmale mit dieser Standardsicht. */
  merkmale: string[];
  /** Merkmale, die zusätzlich in dieser Sicht erscheinen (Standardsicht anderswo). */
  weitere: string[];
}

/** Kacheln der sechs Sichten aus sichten_3.0.json, in fester Reihenfolge. */
export function sichtKacheln(sichten: fmt3.Sichten): SichtKachel[] {
  const nr = (id: string) => Number(id.replace(/\D/g, ''));
  return fmt3.SICHT_REIHENFOLGE.map((s) => ({
    id: s,
    label: sichten.views[s].label,
    w: sichten.views[s].w,
    merkmale: sichten.assignments.filter((z) => z.default_view === s).map((z) => z.attribute_id).sort((a, b) => nr(a) - nr(b)),
    weitere: sichten.assignments.filter((z) => z.additional_views.includes(s)).map((z) => z.attribute_id).sort((a, b) => nr(a) - nr(b))
  }));
}

const fragen = (w: string[]) => w.map((x) => `${x}?`).join(' ');

/**
 * Grafik 1: die sechs Sichten mit ihren W-Fragen und Merkmalen. Jede Kachel ist eine Schaltfläche; die Auswahl zeigt
 * die Seite darunter als Liste der Merkmale.
 */
export function SichtenGrafik({ kacheln, ausgewaehlt, onWaehle }: { kacheln: SichtKachel[]; ausgewaehlt: SichtId; onWaehle: (s: SichtId) => void }) {
  const [ref, W] = useBreite();
  const [fokus, setFokus] = useState<SichtId | null>(null);
  const spalten = W >= 900 ? 6 : W >= 560 ? 3 : 2;
  const gap = 12;
  const kw = (W - gap * (spalten - 1)) / spalten;
  const pad = 12;
  const chipW = 40;
  const chipH = 22;
  const chipGap = 5;
  const chipsJeZeile = Math.max(1, Math.floor((kw - 2 * pad + chipGap) / (chipW + chipGap)));

  const layout = kacheln.map((k) => {
    const labelZ = umbrechen(k.label, zeichenJeZeile(kw - 2 * pad, 14));
    const wZ = umbrechen(fragen(k.w), zeichenJeZeile(kw - 2 * pad - 26, 21, 0.52));
    const alle = [...k.merkmale.map((id) => ({ id, weitere: false })), ...k.weitere.map((id) => ({ id, weitere: true }))];
    const chipZeilen = Math.ceil(alle.length / chipsJeZeile);
    const kopf = 16 + wZ.length * 25;
    const hoehe = kopf + labelZ.length * 18 + 10 + 18 + 8 + chipZeilen * (chipH + chipGap) + pad;
    return { k, labelZ, wZ, alle, kopf, hoehe };
  });
  const zeilen = Math.ceil(layout.length / spalten);
  const zeilenHoehe = Array.from({ length: zeilen }, (_, r) => Math.max(...layout.slice(r * spalten, r * spalten + spalten).map((l) => l.hoehe)));
  const H = zeilenHoehe.reduce((s, h) => s + h, 0) + gap * (zeilen - 1) + 30;

  const waehle = (s: SichtId) => onWaehle(s);

  return (
    <GrafikRahmen
      breiteRef={ref}
      label="Grafik: sechs Sichten und W-Fragen"
      beschriftung={
        <>
          Die Grafik zeigt die sechs Sichten mit ihren W-Fragen und den Merkmalen, die dort ihre Standardsicht haben
          (gefüllte Kennung) oder zusätzlich erscheinen (gestrichelte Kennung). Eine Sicht antippen, um ihre Merkmale
          darunter zu lesen.
        </>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-labelledby="sichten-titel" aria-describedby="sichten-desc">
        <title id="sichten-titel">Sechs Sichten und W-Fragen</title>
        <desc id="sichten-desc">
          {kacheln.map((k) => `${k.label} (${k.w.join(', ')}): ${k.merkmale.length} Merkmale`).join('; ')}
        </desc>
        {layout.map((l, i) => {
          const r = Math.floor(i / spalten);
          const c = i % spalten;
          const x = c * (kw + gap);
          const y = zeilenHoehe.slice(0, r).reduce((s, h) => s + h, 0) + r * gap;
          const h = zeilenHoehe[r];
          const an = ausgewaehlt === l.k.id;
          const yLabel = y + l.kopf + 14;
          const yZahl = yLabel + (l.labelZ.length - 1) * 18 + 24;
          const yChips = yZahl + 12;
          return (
            <g
              key={l.k.id}
              role="button"
              tabIndex={0}
              aria-pressed={an}
              aria-label={`${l.k.label} (${l.k.w.join(', ')}): ${l.k.merkmale.length} Merkmale`}
              onClick={() => waehle(l.k.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  waehle(l.k.id);
                }
              }}
              onFocus={() => setFokus(l.k.id)}
              onBlur={() => setFokus(null)}
            >
              <rect
                x={x + 0.5}
                y={y + 0.5}
                width={kw - 1}
                height={h - 1}
                rx={8}
                fill={an ? 'var(--surface-2)' : 'var(--surface)'}
                stroke={an ? 'var(--ink)' : 'var(--rule)'}
                strokeWidth={an ? 2 : 1}
              />
              {fokus === l.k.id && <rect x={x - 3} y={y - 3} width={kw + 6} height={h + 6} rx={10} fill="none" stroke="var(--focus)" strokeWidth={2} />}
              <rect x={x + 1} y={y + 1} width={kw - 2} height={5} rx={2} fill={sichtFarbe(l.k.id)} />
              <SichtSymbol sicht={l.k.id} x={x + pad + 9} y={y + 16 + 13} r={9} />
              <TextZeilen zeilen={l.wZ} x={x + pad + 26} y={y + 16 + 20} schrift={21} zeilenhoehe={25} gewicht={700} />
              <TextZeilen zeilen={l.labelZ} x={x + pad} y={yLabel} schrift={14} zeilenhoehe={18} gewicht={600} />
              <text x={x + pad} y={yZahl} fontSize={13} className="t2">
                {l.k.merkmale.length} Merkmale{l.k.weitere.length ? `, dazu ${l.k.weitere.length} weitere` : ''}
              </text>
              {l.alle.map((m, j) => {
                const cx = x + pad + (j % chipsJeZeile) * (chipW + chipGap);
                const cy = yChips + Math.floor(j / chipsJeZeile) * (chipH + chipGap);
                return (
                  <g key={`${m.id}-${m.weitere}`}>
                    <rect
                      x={cx}
                      y={cy}
                      width={chipW}
                      height={chipH}
                      rx={4}
                      fill={m.weitere ? 'none' : sichtFarbe(l.k.id)}
                      fillOpacity={m.weitere ? undefined : 0.2}
                      stroke={sichtFarbe(l.k.id)}
                      strokeDasharray={m.weitere ? '3 2' : undefined}
                    />
                    <text x={cx + chipW / 2} y={cy + 15.5} fontSize={12.5} textAnchor="middle" fontWeight={600}>
                      {m.id}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
        <g transform={`translate(0 ${H - 12})`}>
          <rect x={0} y={-11} width={26} height={14} rx={3} fill="var(--ink-2)" fillOpacity={0.2} stroke="var(--ink-2)" />
          <text x={32} y={0} fontSize={12.5} className="t2">
            Standardsicht
          </text>
          <rect x={130} y={-11} width={26} height={14} rx={3} fill="none" stroke="var(--ink-2)" strokeDasharray="3 2" />
          <text x={162} y={0} fontSize={12.5} className="t2">
            erscheint zusätzlich hier
          </text>
        </g>
      </svg>
    </GrafikRahmen>
  );
}
