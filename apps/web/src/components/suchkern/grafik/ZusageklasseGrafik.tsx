import type { ReactNode } from 'react';
import { GrafikRahmen, PfeilMarker, TextZeilen, umbrechen, useBreite, zeichenJeZeile } from './gemeinsam.js';

export interface Ablaufschritt {
  titel: string;
  text: string;
}

export interface Abzweig {
  /** Index des Schritts, von dem der Abzweig ausgeht. */
  nach: number;
  titel: string;
  text: string;
}

export interface Klasse {
  /** Kennung der Klasse (Schlüssel in ui_texte.klassen). */
  id: string;
  label: string;
  erklaerung: string;
}

export interface ZusageklasseDaten {
  schritte: Ablaufschritt[];
  abzweige: Abzweig[];
  klassen: Klasse[];
  achsen: Array<{ label: string; text: string }>;
  rueckfrage: { titel: string; text: string };
}

/** Kleines Zeichen je Klasse, damit die Klasse nie nur an Farbe oder Lage hängt. */
function KlassenZeichen({ id, x, y }: { id: string; x: number; y: number }) {
  const s = { stroke: 'var(--ink)', strokeWidth: 2.2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const kreis = <circle cx={x} cy={y} r={11} fill="var(--surface-2)" stroke="var(--ink)" strokeWidth={1.5} />;
  let inhalt: ReactNode;
  switch (id) {
    case 'gestützt':
      inhalt = <path d={`M${x - 5} ${y}l3.5 4l6.5 -8`} {...s} />;
      break;
    case 'gestützt mit Vorbehalt':
      inhalt = (
        <>
          <path d={`M${x - 6} ${y}l3 3.5l5 -7`} {...s} />
          <path d={`M${x + 5} ${y - 6}v6`} {...s} />
          <circle cx={x + 5} cy={y + 4.5} r={1.3} fill="var(--ink)" />
        </>
      );
      break;
    case 'zu klären':
      inhalt = (
        <text x={x} y={y + 5} fontSize={15} fontWeight={700} textAnchor="middle">
          ?
        </text>
      );
      break;
    case 'Idee':
      inhalt = (
        <>
          <circle cx={x} cy={y - 6} r={1.5} fill="var(--ink)" />
          <path d={`M${x} ${y - 2}v8`} {...s} />
        </>
      );
      break;
    default:
      inhalt = <path d={`M${x - 5} ${y - 5}l10 10M${x + 5} ${y - 5}l-10 10`} {...s} />;
  }
  return (
    <g aria-hidden="true">
      {kreis}
      {inhalt}
    </g>
  );
}

/**
 * Grafik 5: von der Angabe zur Zusageklasse. Der Ablauf der Methodensuche in Schritten, die Abzweige (Eingabefehler,
 * fehlende Lernhandlung), die fünf Zusageklassen mit ihren Erklärungen, die drei Achsen und die nächste Rückfrage.
 */
export function ZusageklasseGrafik({ daten }: { daten: ZusageklasseDaten }) {
  const [ref, W] = useBreite();
  const breit = W >= 900;
  const pad = 10;
  const gap = breit ? 22 : 0;
  const n = daten.schritte.length;
  const sw = breit ? (W - gap * (n - 1)) / n : W;
  const vPfeil = 26;

  const schrittL = daten.schritte.map((s, i) => {
    const titelZ = umbrechen(`${i + 1} ${s.titel}`, zeichenJeZeile(sw - 2 * pad, 14.5));
    const textZ = umbrechen(s.text, zeichenJeZeile(sw - 2 * pad, 12.5));
    return { s, titelZ, textZ, h: pad + titelZ.length * 18 + 4 + textZ.length * 16 + pad };
  });
  const abzW = breit ? Math.min(sw * 1.6, 260) : W - 30;
  const abzL = daten.abzweige.map((a) => {
    const titelZ = umbrechen(a.titel, zeichenJeZeile(abzW - 2 * pad, 13.5));
    const textZ = umbrechen(a.text, zeichenJeZeile(abzW - 2 * pad, 12.5));
    return { a, titelZ, textZ, h: pad + titelZ.length * 17 + 2 + textZ.length * 16 + pad };
  });

  // Klassen
  const kSpalten = W >= 900 ? daten.klassen.length : W >= 560 ? 2 : 1;
  const kGap = 10;
  const kw = (W - kGap * (kSpalten - 1)) / kSpalten;
  const kL = daten.klassen.map((k) => {
    const textZ = umbrechen(k.erklaerung, zeichenJeZeile(kw - 2 * pad, 12.5));
    const labelZ = umbrechen(k.label, zeichenJeZeile(kw - 2 * pad - 30, 15.5));
    return { k, textZ, labelZ, h: pad + Math.max(24, labelZ.length * 19) + 8 + textZ.length * 16 + pad };
  });
  const kReihen = Math.ceil(kL.length / kSpalten);
  const kReiheH = Array.from({ length: kReihen }, (_, r) => Math.max(...kL.slice(r * kSpalten, r * kSpalten + kSpalten).map((l) => l.h)));

  // Achsen und Rückfrage
  const aBoxen = [...daten.achsen.map((a) => ({ titel: a.label, text: a.text, frage: false })), { titel: daten.rueckfrage.titel, text: daten.rueckfrage.text, frage: true }];
  const aSpalten = W >= 900 ? aBoxen.length : W >= 560 ? 2 : 1;
  const aw = (W - kGap * (aSpalten - 1)) / aSpalten;
  const aL = aBoxen.map((a) => {
    const titelZ = umbrechen(a.titel, zeichenJeZeile(aw - 2 * pad, 14));
    const textZ = umbrechen(a.text, zeichenJeZeile(aw - 2 * pad, 12.5));
    return { a, titelZ, textZ, h: pad + titelZ.length * 18 + 4 + textZ.length * 16 + pad };
  });
  const aReihen = Math.ceil(aL.length / aSpalten);
  const aReiheH = Array.from({ length: aReihen }, (_, r) => Math.max(...aL.slice(r * aSpalten, r * aSpalten + aSpalten).map((l) => l.h)));

  // Senkrechte Lage
  const elemente: ReactNode[] = [];
  let y = 0;
  let klassenTop: number;
  let letzterAnschluss: { x: number; y: number };

  if (breit) {
    const sh = Math.max(...schrittL.map((l) => l.h));
    schrittL.forEach((l, i) => {
      const x = i * (sw + gap);
      elemente.push(
        <g key={`s${i}`}>
          <rect x={x + 1} y={1} width={sw - 2} height={sh - 2} rx={7} fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.5} />
          <TextZeilen zeilen={l.titelZ} x={x + pad} y={pad + 13} schrift={14.5} zeilenhoehe={18} gewicht={700} />
          <TextZeilen zeilen={l.textZ} x={x + pad} y={pad + l.titelZ.length * 18 + 4 + 11} schrift={12.5} zeilenhoehe={16} className="t2" />
          {i < n - 1 && <path d={`M${x + sw + 2} ${sh / 2} H${x + sw + gap - 2}`} stroke="var(--ink-2)" strokeWidth={2} markerEnd="url(#zk-pfeil)" />}
        </g>
      );
    });
    y = sh;
    const abzTop = y + 34;
    const abzH = Math.max(0, ...abzL.map((l) => l.h));
    abzL.forEach((l, j) => {
      const sx = l.a.nach * (sw + gap) + sw / 2;
      const x = Math.min(Math.max(0, l.a.nach * (sw + gap)), W - abzW);
      elemente.push(
        <g key={`a${j}`}>
          <path d={`M${sx} ${y + 2} V${abzTop - 2}`} stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="4 3" markerEnd="url(#zk-pfeil)" />
          <rect x={x + 1} y={abzTop + 1} width={abzW - 2} height={l.h - 2} rx={7} fill="var(--surface)" stroke="var(--ink-2)" strokeDasharray="5 4" />
          <TextZeilen zeilen={l.titelZ} x={x + pad} y={abzTop + pad + 12} schrift={13.5} zeilenhoehe={17} gewicht={700} />
          <TextZeilen zeilen={l.textZ} x={x + pad} y={abzTop + pad + l.titelZ.length * 17 + 2 + 11} schrift={12.5} zeilenhoehe={16} />
        </g>
      );
    });
    letzterAnschluss = { x: (n - 1) * (sw + gap) + sw / 2, y: sh };
    y = abzTop + abzH + 40;
  } else {
    schrittL.forEach((l, i) => {
      const y0 = y;
      elemente.push(
        <g key={`s${i}`}>
          <rect x={1} y={y0 + 1} width={W - 2} height={l.h - 2} rx={7} fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.5} />
          <TextZeilen zeilen={l.titelZ} x={pad} y={y0 + pad + 13} schrift={14.5} zeilenhoehe={18} gewicht={700} />
          <TextZeilen zeilen={l.textZ} x={pad} y={y0 + pad + l.titelZ.length * 18 + 4 + 11} schrift={12.5} zeilenhoehe={16} className="t2" />
        </g>
      );
      y += l.h;
      for (const a of abzL.filter((x) => x.a.nach === i)) {
        const ya = y + 18;
        elemente.push(
          <g key={`a${a.a.titel}`}>
            <path d={`M${14} ${y + 2} V${ya + a.h / 2} H${28}`} stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="4 3" fill="none" markerEnd="url(#zk-pfeil)" />
            <rect x={31} y={ya + 1} width={abzW - 2} height={a.h - 2} rx={7} fill="var(--surface)" stroke="var(--ink-2)" strokeDasharray="5 4" />
            <TextZeilen zeilen={a.titelZ} x={30 + pad} y={ya + pad + 12} schrift={13.5} zeilenhoehe={17} gewicht={700} />
            <TextZeilen zeilen={a.textZ} x={30 + pad} y={ya + pad + a.titelZ.length * 17 + 2 + 11} schrift={12.5} zeilenhoehe={16} />
          </g>
        );
        y = ya + a.h;
      }
      if (i < n - 1) {
        elemente.push(<path key={`p${i}`} d={`M${W / 2} ${y + 3} V${y + vPfeil - 3}`} stroke="var(--ink-2)" strokeWidth={2} markerEnd="url(#zk-pfeil)" />);
        y += vPfeil;
      }
    });
    letzterAnschluss = { x: W / 2, y };
    y += 34;
  }

  // Verteiler zu den Klassen
  klassenTop = y;
  const kMitten = kL.map((_, i) => (i % kSpalten) * (kw + kGap) + kw / 2).slice(0, kSpalten);
  const busY = klassenTop - 14;
  elemente.push(
    <g key="bus">
      <path d={`M${letzterAnschluss.x} ${letzterAnschluss.y + 2} V${busY}`} stroke="var(--ink-2)" strokeWidth={2} fill="none" />
      <path d={`M${Math.min(kMitten[0], letzterAnschluss.x)} ${busY} H${Math.max(kMitten[kMitten.length - 1], letzterAnschluss.x)}`} stroke="var(--ink-2)" strokeWidth={2} />
      {kMitten.map((mx) => (
        <path key={mx} d={`M${mx} ${busY} V${klassenTop - 2}`} stroke="var(--ink-2)" strokeWidth={2} markerEnd="url(#zk-pfeil)" />
      ))}
    </g>
  );
  kL.forEach((l, i) => {
    const r = Math.floor(i / kSpalten);
    const c = i % kSpalten;
    const x = c * (kw + kGap);
    const y0 = klassenTop + kReiheH.slice(0, r).reduce((s, h) => s + h, 0) + r * kGap;
    const gestuetzt = l.k.id === 'gestützt';
    elemente.push(
      <g key={`k${l.k.id}`}>
        <rect
          x={x + 1}
          y={y0 + 1}
          width={kw - 2}
          height={kReiheH[r] - 2}
          rx={8}
          fill={gestuetzt ? 'var(--surface-2)' : 'var(--surface)'}
          stroke="var(--ink)"
          strokeWidth={gestuetzt ? 2.5 : 1.2}
        />
        <KlassenZeichen id={l.k.id} x={x + pad + 11} y={y0 + pad + 12} />
        <TextZeilen zeilen={l.labelZ} x={x + pad + 30} y={y0 + pad + 17} schrift={15.5} zeilenhoehe={19} gewicht={700} />
        <TextZeilen zeilen={l.textZ} x={x + pad} y={y0 + pad + Math.max(24, l.labelZ.length * 19) + 8 + 11} schrift={12.5} zeilenhoehe={16} />
      </g>
    );
  });
  y = klassenTop + kReiheH.reduce((s, h) => s + h, 0) + kGap * (kReihen - 1) + 22;
  const aTop = y;
  aL.forEach((l, i) => {
    const r = Math.floor(i / aSpalten);
    const c = i % aSpalten;
    const x = c * (aw + kGap);
    const y0 = aTop + aReiheH.slice(0, r).reduce((s, h) => s + h, 0) + r * kGap;
    elemente.push(
      <g key={`x${l.a.titel}`}>
        <rect
          x={x + 1}
          y={y0 + 1}
          width={aw - 2}
          height={aReiheH[r] - 2}
          rx={7}
          fill="var(--surface)"
          stroke={l.a.frage ? 'var(--ink)' : 'var(--rule)'}
          strokeWidth={l.a.frage ? 1.5 : 1}
          strokeDasharray={l.a.frage ? '2 3' : undefined}
        />
        <TextZeilen zeilen={l.titelZ} x={x + pad} y={y0 + pad + 13} schrift={14} zeilenhoehe={18} gewicht={700} />
        <TextZeilen zeilen={l.textZ} x={x + pad} y={y0 + pad + l.titelZ.length * 18 + 4 + 11} schrift={12.5} zeilenhoehe={16} className="t2" />
      </g>
    );
  });
  const H = aTop + aReiheH.reduce((s, h) => s + h, 0) + kGap * (aReihen - 1) + 2;

  return (
    <GrafikRahmen
      breiteRef={ref}
      label="Grafik: von der Angabe zur Zusageklasse"
      beschriftung={
        <>
          Die Grafik zeigt den Weg einer Anfrage durch die Methodensuche: vom Eingabevertrag über Projektion, Bindung und
          Prüfung bis zu einer der fünf Zusageklassen, dazu die drei Achsen und die nächste Rückfrage.
        </>
      }
      alternative={
        <div>
          <ol>
            {daten.schritte.map((s) => (
              <li key={s.titel}>
                {s.titel}: {s.text}
              </li>
            ))}
          </ol>
          <ul>
            {daten.abzweige.map((a) => (
              <li key={a.titel}>
                Abzweig nach Schritt {a.nach + 1}, {a.titel}: {a.text}
              </li>
            ))}
          </ul>
          <ul>
            {daten.achsen.map((a) => (
              <li key={a.label}>
                {a.label}: {a.text}
              </li>
            ))}
            <li>
              {daten.rueckfrage.titel}: {daten.rueckfrage.text}
            </li>
          </ul>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="zk-titel">
        <title id="zk-titel">Von der Angabe zur Zusageklasse: {daten.klassen.map((k) => k.label).join(', ')}</title>
        <PfeilMarker id="zk-pfeil" />
        {elemente}
      </svg>
    </GrafikRahmen>
  );
}
