import { GrafikRahmen, PfeilMarker, TextZeilen, umbrechen, useBreite, zeichenJeZeile } from './gemeinsam.js';

export interface VertragSpalte {
  /** Wer spricht, z. B. „Lehrkraft“. */
  wer: string;
  titel: string;
  satz: string;
  punkte: Array<{ titel: string; text: string }>;
  /** Gestrichelter Rahmen: spezifiziert, nicht umgesetzt. */
  offen?: boolean;
}

export interface Verbindlichkeit {
  titel: string;
  zahl: string;
  text: string;
  /** Strichart des Kästchens als zweites Merkmal neben der Beschriftung. */
  strich: 'voll' | 'fein' | 'punkt' | 'strich';
}

export interface VertraegeDaten {
  spalten: [VertragSpalte, VertragSpalte, VertragSpalte];
  /** Beschriftung der Pfeile: zwischen Anfrage und Katalog, zwischen Katalog und Plan. */
  pfeile: [string[], string[]];
  verbindlichkeiten: Verbindlichkeit[];
}

const STRICH: Record<Verbindlichkeit['strich'], { w: number; d?: string }> = {
  voll: { w: 2.5 },
  fein: { w: 1 },
  punkt: { w: 1.5, d: '1.5 3' },
  strich: { w: 1.5, d: '6 4' }
};

/**
 * Grafik 4: drei Verträge. Anfrage (Lehrkraft), Katalog (Methodendatenbank) und Plan (Baukasten) sprechen dieselbe
 * Sprache aus Merkmalen; zwischen Anfrage und Katalog steht die Prüfung, zwischen Katalog und Plan die Komposition
 * (Stufe 2, nicht umgesetzt). Darunter die Verbindlichkeiten einer Angabe.
 */
export function VertraegeGrafik({ daten }: { daten: VertraegeDaten }) {
  const [ref, W] = useBreite();
  const breit = W >= 820;
  const pfeilW = breit ? (W >= 1100 ? 168 : 140) : 0;
  const bw = breit ? (W - 2 * pfeilW) / 3 : W;
  const pad = 12;
  const pfeilH = breit ? 0 : 74;

  const spaltenLayout = daten.spalten.map((s) => {
    const titelZ = umbrechen(s.titel, zeichenJeZeile(bw - 2 * pad, 19, 0.56));
    const satzZ = umbrechen(s.satz, zeichenJeZeile(bw - 2 * pad, 13));
    const punkte = s.punkte.map((p) => ({ ...p, z: umbrechen(p.text, zeichenJeZeile(bw - 2 * pad - 10, 13)) }));
    const h = 30 + titelZ.length * 23 + 4 + satzZ.length * 17 + 10 + punkte.reduce((n, p) => n + 18 + p.z.length * 17 + 8, 0) + pad;
    return { s, titelZ, satzZ, punkte, h };
  });
  const boxH = breit ? Math.max(...spaltenLayout.map((l) => l.h)) : 0;

  const vbSpalten = W >= 760 ? 4 : W >= 420 ? 2 : 1;
  const vbGap = 10;
  const vbW = (W - vbGap * (vbSpalten - 1)) / vbSpalten;
  const vbLayout = daten.verbindlichkeiten.map((v) => ({ v, z: umbrechen(v.text, zeichenJeZeile(vbW - 2 * pad, 12.5)) }));
  const vbReihen = Math.ceil(vbLayout.length / vbSpalten);
  const vbReiheH = Array.from({ length: vbReihen }, (_, r) =>
    Math.max(...vbLayout.slice(r * vbSpalten, r * vbSpalten + vbSpalten).map((l) => 12 + 18 + 20 + l.z.length * 16 + pad))
  );

  const obenH = breit ? boxH : spaltenLayout.reduce((n, l) => n + l.h, 0) + 2 * pfeilH;
  const vbTop = obenH + 44;
  const H = vbTop + vbReiheH.reduce((s, h) => s + h, 0) + vbGap * (vbReihen - 1) + 2;

  const box = (l: (typeof spaltenLayout)[number], x: number, y: number, h: number) => {
    let yy = y + 30 + l.titelZ.length * 23 + 4 + l.satzZ.length * 17 + 10;
    return (
      <g key={l.s.titel}>
        <rect
          x={x + 1}
          y={y + 1}
          width={bw - 2}
          height={h - 2}
          rx={8}
          fill="var(--surface)"
          stroke="var(--ink)"
          strokeWidth={l.s.offen ? 1.5 : 2}
          strokeDasharray={l.s.offen ? '7 5' : undefined}
        />
        <text x={x + pad} y={y + 22} fontSize={12} fontWeight={700} className="t2" letterSpacing={0.6}>
          {l.s.wer.toUpperCase()}
        </text>
        <TextZeilen zeilen={l.titelZ} x={x + pad} y={y + 30 + 17} schrift={19} zeilenhoehe={23} gewicht={700} />
        <TextZeilen zeilen={l.satzZ} x={x + pad} y={y + 30 + l.titelZ.length * 23 + 4 + 12} schrift={13} zeilenhoehe={17} className="t2" />
        {l.punkte.map((p) => {
          const y0 = yy;
          yy += 18 + p.z.length * 17 + 8;
          return (
            <g key={p.titel}>
              <rect x={x + pad} y={y0 + 4} width={4} height={14 + p.z.length * 17} rx={2} fill="var(--ink-2)" />
              <text x={x + pad + 10} y={y0 + 15} fontSize={14} fontWeight={700}>
                {p.titel}
              </text>
              <TextZeilen zeilen={p.z} x={x + pad + 10} y={y0 + 15 + 17} schrift={13} zeilenhoehe={17} />
            </g>
          );
        })}
      </g>
    );
  };

  const pfeilText = (zeilen: string[], x: number, y: number, anker: 'middle' | 'start') => (
    <TextZeilen zeilen={zeilen} x={x} y={y} schrift={12.5} zeilenhoehe={16} anker={anker} gewicht={600} />
  );

  return (
    <GrafikRahmen
      breiteRef={ref}
      label="Grafik: drei Verträge"
      beschriftung={
        <>
          Die Grafik zeigt, wer in FMT 3.0 was sagt: die Anfrage der Lehrkraft, die Aussagen der Methodendatenbank und
          die Aussagen eines Plans, dazwischen die Prüfung und die (noch nicht umgesetzte) Komposition, darunter die vier
          Verbindlichkeiten einer Angabe.
        </>
      }
      alternative={
        <div>
          {daten.spalten.map((s) => (
            <p key={s.titel}>
              {s.wer}, {s.titel}: {s.satz} {s.punkte.map((p) => `${p.titel}: ${p.text}`).join(' ')}
            </p>
          ))}
          <p>Zwischen Anfrage und Katalog: {daten.pfeile[0].join(' ')}. Zwischen Katalog und Plan: {daten.pfeile[1].join(' ')}.</p>
          <ul>
            {daten.verbindlichkeiten.map((v) => (
              <li key={v.titel}>
                {v.titel} ({v.zahl}): {v.text}
              </li>
            ))}
          </ul>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="vertraege-titel">
        <title id="vertraege-titel">Drei Verträge: Anfrage, Katalog, Plan</title>
        <PfeilMarker id="vertrag-pfeil" />
        {breit ? (
          <>
            {spaltenLayout.map((l, i) => box(l, i * (bw + pfeilW), 0, boxH))}
            {/* Prüfung: Doppelpfeil zwischen Anfrage und Katalog */}
            <path
              d={`M${bw + 6} ${boxH / 2} H${bw + pfeilW - 6}`}
              stroke="var(--ink-2)"
              strokeWidth={2}
              markerStart="url(#vertrag-pfeil)"
              markerEnd="url(#vertrag-pfeil)"
            />
            {pfeilText(daten.pfeile[0], bw + pfeilW / 2, boxH / 2 - 14 - (daten.pfeile[0].length - 1) * 16, 'middle')}
            <path
              d={`M${2 * bw + pfeilW + 6} ${boxH / 2} H${2 * bw + 2 * pfeilW - 6}`}
              stroke="var(--ink-2)"
              strokeWidth={2}
              strokeDasharray="5 4"
              markerEnd="url(#vertrag-pfeil)"
            />
            {pfeilText(daten.pfeile[1], 2 * bw + pfeilW + pfeilW / 2, boxH / 2 - 14 - (daten.pfeile[1].length - 1) * 16, 'middle')}
          </>
        ) : (
          (() => {
            let y = 0;
            return spaltenLayout.map((l, i) => {
              const y0 = y;
              y += l.h + pfeilH;
              return (
                <g key={l.s.titel}>
                  {box(l, 0, y0, l.h)}
                  {i < 2 && (
                    <>
                      <path
                        d={`M${28} ${y0 + l.h + 6} V${y0 + l.h + pfeilH - 6}`}
                        stroke="var(--ink-2)"
                        strokeWidth={2}
                        strokeDasharray={i === 1 ? '5 4' : undefined}
                        markerStart={i === 0 ? 'url(#vertrag-pfeil)' : undefined}
                        markerEnd="url(#vertrag-pfeil)"
                      />
                      {pfeilText(daten.pfeile[i], 46, y0 + l.h + pfeilH / 2 - ((daten.pfeile[i].length - 1) * 16) / 2 + 4, 'start')}
                    </>
                  )}
                </g>
              );
            });
          })()
        )}
        <text x={0} y={obenH + 30} fontSize={15} fontWeight={700}>
          Wie eine Angabe der Anfrage bindet
        </text>
        {vbLayout.map((l, i) => {
          const r = Math.floor(i / vbSpalten);
          const c = i % vbSpalten;
          const x = c * (vbW + vbGap);
          const y = vbTop + vbReiheH.slice(0, r).reduce((s, h) => s + h, 0) + r * vbGap;
          const st = STRICH[l.v.strich];
          return (
            <g key={l.v.titel}>
              <rect
                x={x + 1}
                y={y + 1}
                width={vbW - 2}
                height={vbReiheH[r] - 2}
                rx={6}
                fill="var(--surface)"
                stroke="var(--ink)"
                strokeWidth={st.w}
                strokeDasharray={st.d}
              />
              <text x={x + pad} y={y + 12 + 13} fontSize={14.5} fontWeight={700}>
                {l.v.titel}
              </text>
              <text x={x + pad} y={y + 12 + 18 + 15} fontSize={13} fontWeight={600} className="t2">
                {l.v.zahl}
              </text>
              <TextZeilen zeilen={l.z} x={x + pad} y={y + 12 + 18 + 20 + 13} schrift={12.5} zeilenhoehe={16} />
            </g>
          );
        })}
      </svg>
    </GrafikRahmen>
  );
}
