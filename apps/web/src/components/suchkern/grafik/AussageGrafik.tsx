import { useId } from 'react';
import { GrafikRahmen, TextZeilen, umbrechen, useBreite, zeichenJeZeile } from './gemeinsam.js';

export interface AussageTeil {
  /** Name des Bestandteils, z. B. „Rolle“. */
  feld: string;
  /** Wert an dieser Aussage im Klartext. */
  wert: string;
  /** Ein Satz, was der Bestandteil bedeutet. */
  erklaerung: string;
  /** Wert in Schreibmaschinenschrift (Kennungen, Quellen). */
  mono?: boolean;
}

export interface AussageGrafikDaten {
  methode: string;
  /** Kennung der Facette, z. B. „requirements.space“. */
  facetteId: string;
  facetteLabel: string;
  /** W-Felder der Facette im Klartext. */
  wFeld: string;
  wert: string;
  /** Bestandteile links und rechts der Aussage (Reihenfolge: zuerst links). */
  teile: AussageTeil[];
}

/**
 * Anatomie einer Aussage. Eine echte Aussage der Methodenprofile in der Mitte, ringsum ihre Bestandteile mit Wert und
 * Bedeutung. Schmal: die Aussage oben, die Bestandteile darunter.
 */
export function AussageGrafik({ daten }: { daten: AussageGrafikDaten }) {
  const titelId = `${useId()}-aussage-titel`;
  const [ref, W] = useBreite();
  const breit = W >= 760;
  const mitteW = breit ? Math.min(300, W * 0.32) : W;
  const pad = 14;

  // Mitte: Methode, Facette, Wert.
  const mitteInnen = mitteW - 2 * pad;
  const methZ = umbrechen(daten.methode, zeichenJeZeile(mitteInnen, 15));
  const merkZ = umbrechen(daten.facetteLabel, zeichenJeZeile(mitteInnen, 14));
  const idZ = umbrechen(daten.facetteId, zeichenJeZeile(mitteInnen, 12.5, 0.62));
  const wertZ = umbrechen(daten.wert, zeichenJeZeile(mitteInnen, 22, 0.56));
  const mitteH = pad + 16 + methZ.length * 19 + 8 + merkZ.length * 18 + idZ.length * 16 + 14 + wertZ.length * 27 + 22 + pad;

  const links = breit ? daten.teile.slice(0, Math.ceil(daten.teile.length / 2)) : daten.teile;
  const rechts = breit ? daten.teile.slice(Math.ceil(daten.teile.length / 2)) : [];
  const abstand = breit ? 40 : 0;
  const tw = breit ? (W - mitteW - 2 * abstand) / 2 : W;

  const teilLayout = (t: AussageTeil) => {
    const wertZ = umbrechen(t.wert, zeichenJeZeile(tw - 16, 14, t.mono ? 0.62 : 0.53));
    const erkZ = umbrechen(t.erklaerung, zeichenJeZeile(tw - 16, 12.5));
    const h = 8 + 15 + wertZ.length * 18 + 4 + erkZ.length * 16 + 10;
    return { t, wertZ, erkZ, h };
  };
  const L = links.map(teilLayout);
  const R = rechts.map(teilLayout);
  const tg = 10;
  const spalteH = (xs: typeof L) => xs.reduce((s, x) => s + x.h, 0) + tg * Math.max(0, xs.length - 1);
  const H = breit ? Math.max(mitteH, spalteH(L), spalteH(R)) + 4 : mitteH + 16 + spalteH(L) + 4;
  const mitteX = breit ? (W - mitteW) / 2 : 0;
  const mitteY = breit ? (H - mitteH) / 2 : 0;

  // Anschluss an der Aussage: auf die Höhe der Karte begrenzt, mit kleinem Abstand je Bestandteil.
  const ziel = (y: number) => Math.min(Math.max(y, mitteY + 22), mitteY + mitteH - 22);
  const spalte = (xs: typeof L, x0: number, seite: 'links' | 'rechts' | 'unten') => {
    const gesamt = spalteH(xs);
    let y = seite === 'unten' ? mitteH + 16 : (H - gesamt) / 2;
    return xs.map((l) => {
      const y0 = y;
      y += l.h + tg;
      const anschlussY = y0 + l.h / 2;
      return (
        <g key={l.t.feld}>
          <rect x={x0 + 0.5} y={y0 + 0.5} width={tw - 1} height={l.h - 1} rx={6} fill="var(--surface)" stroke="var(--rule)" />
          <text x={x0 + 8} y={y0 + 8 + 12} fontSize={12} fontWeight={700} className="t2" letterSpacing={0.6}>
            {l.t.feld.toUpperCase()}
          </text>
          <TextZeilen zeilen={l.wertZ} x={x0 + 8} y={y0 + 8 + 15 + 14} schrift={14} zeilenhoehe={18} gewicht={600} className={l.t.mono ? 'mono' : undefined} />
          <TextZeilen zeilen={l.erkZ} x={x0 + 8} y={y0 + 8 + 15 + l.wertZ.length * 18 + 4 + 12} schrift={12.5} zeilenhoehe={16} className="t2" />
          {seite === 'links' && (
            <path d={`M${x0 + tw} ${anschlussY} H${x0 + tw + abstand / 2} V${ziel(anschlussY)} H${mitteX - 4}`} stroke="var(--ink-2)" strokeWidth={1.2} fill="none" />
          )}
          {seite === 'rechts' && (
            <path d={`M${x0} ${anschlussY} H${x0 - abstand / 2} V${ziel(anschlussY)} H${mitteX + mitteW + 4}`} stroke="var(--ink-2)" strokeWidth={1.2} fill="none" />
          )}
          {seite !== 'unten' && <circle cx={seite === 'links' ? mitteX - 4 : mitteX + mitteW + 4} cy={ziel(anschlussY)} r={3} fill="var(--ink-2)" />}
        </g>
      );
    });
  };

  return (
    <GrafikRahmen
      breiteRef={ref}
      label="Grafik: Anatomie einer Aussage"
      beschriftung={
        <>
          Die Grafik zeigt eine echte Aussage der Methodenprofile („{daten.methode}“, Facette „{daten.facetteLabel}“) mit
          den Bestandteilen, die jede Aussage trägt.
        </>
      }
      alternative={
        <dl>
          <dt>Aussage</dt>
          <dd>
            {daten.methode}, {daten.facetteLabel}: {daten.wert}
          </dd>
          {daten.teile.map((t) => (
            <div key={t.feld}>
              <dt>{t.feld}</dt>
              <dd>
                {t.wert}. {t.erklaerung}
              </dd>
            </div>
          ))}
        </dl>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={titelId}>
        <title id={titelId}>
          Anatomie einer Aussage: {daten.methode}, {daten.facetteLabel} = {daten.wert}
        </title>
        <g>
          <rect x={mitteX + 1} y={mitteY + 1} width={mitteW - 2} height={mitteH - 2} rx={10} fill="var(--surface-2)" stroke="var(--ink)" strokeWidth={2} />
          <rect x={mitteX + 2} y={mitteY + 2} width={mitteW - 4} height={6} rx={3} fill="var(--dA)" />
          <text x={mitteX + pad} y={mitteY + pad + 14} fontSize={12} fontWeight={700} className="t2" letterSpacing={0.6}>
            AUSSAGE AN DER METHODE
          </text>
          <TextZeilen zeilen={methZ} x={mitteX + pad} y={mitteY + pad + 16 + 16} schrift={15} zeilenhoehe={19} gewicht={700} />
          <TextZeilen zeilen={merkZ} x={mitteX + pad} y={mitteY + pad + 16 + methZ.length * 19 + 8 + 13} schrift={14} zeilenhoehe={18} gewicht={600} />
          <TextZeilen
            zeilen={idZ}
            x={mitteX + pad}
            y={mitteY + pad + 16 + methZ.length * 19 + 8 + merkZ.length * 18 + 12}
            schrift={12.5}
            zeilenhoehe={16}
            className="t2 mono"
          />
          <TextZeilen
            zeilen={wertZ}
            x={mitteX + pad}
            y={mitteY + pad + 16 + methZ.length * 19 + 8 + merkZ.length * 18 + idZ.length * 16 + 14 + 20}
            schrift={22}
            zeilenhoehe={27}
            gewicht={700}
          />
          <text x={mitteX + pad} y={mitteY + mitteH - pad - 2} fontSize={12.5} className="t2">
            W-Feld: {daten.wFeld}
          </text>
        </g>
        {breit ? (
          <>
            {spalte(L, 0, 'links')}
            {spalte(R, W - tw, 'rechts')}
          </>
        ) : (
          spalte(L, 0, 'unten')
        )}
      </svg>
    </GrafikRahmen>
  );
}
