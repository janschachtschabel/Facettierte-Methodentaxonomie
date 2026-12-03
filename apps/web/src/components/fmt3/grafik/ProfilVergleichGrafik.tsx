import { useId, useState } from 'react';
import { fmt3 } from '@fmt/core';
import { vergleichGruppen, wFragen } from '../fmt3Ansicht.js';
import { GrafikRahmen, SichtMarke, sichtFarbe, useBreite } from './gemeinsam.js';
import { InfoKnopf } from '../../InfoKnopf.js';
import '../../../styles/profil-vergleich.css';

type Bundle = fmt3.Fmt3Bundle;
type Methode = Pick<fmt3.Methode3Anzeige, 'merkmale'>;

/**
 * Profilstreifen: zwei Methoden in einer Ansicht. Eine Zeile je Merkmal, das mindestens eine der beiden trägt,
 * geordnet nach den sechs Sichten. Links der Wert von A, rechts der Wert von B (Klartext wie in der Vergleichstabelle),
 * in der Mitte das Merkmal mit seinem Status. Spannen (Personen, Dauer) zusätzlich als zwei Balken auf einer Skala.
 * Die Grafik zählt nur Übereinstimmungen der Aussagen; sie bewertet keine Methode.
 */

export type ProfilStatus = 'gleich' | 'verschieden' | 'nurA' | 'nurB';

export const STATUS_TEXT: Record<ProfilStatus, string> = {
  gleich: 'gleich',
  verschieden: 'verschieden',
  nurA: 'nur A',
  nurB: 'nur B'
};

/** Status einer Zeile aus den Klartextwerten beider Seiten (Reihenfolge der Werte zählt nicht). */
export function profilStatus(a: string[], b: string[]): ProfilStatus {
  if (a.length && !b.length) return 'nurA';
  if (!a.length && b.length) return 'nurB';
  const gleich = a.length === b.length && [...a].sort().join('\n') === [...b].sort().join('\n');
  return gleich ? 'gleich' : 'verschieden';
}

export interface Spanne {
  min: number;
  /** null: ohne Obergrenze. */
  max: number | null;
  einheit: 'Personen' | 'Minuten';
}

/** Zahlenspanne eines Merkmals (F14 Personen, F37 Dauer in Minuten), sonst null. */
export function spanneAus(m: Methode, merkmal: string): Spanne | null {
  for (const a of m.merkmale.filter((x) => x.merkmal === merkmal)) {
    const w = a.wert as Record<string, unknown> | null;
    if (!w || typeof w !== 'object') continue;
    if (typeof w.min === 'number' && (typeof w.max === 'number' || w.max === null) && 'max' in w) {
      return { min: w.min, max: w.max as number | null, einheit: 'Personen' };
    }
    if (typeof w.min_s === 'number' && typeof w.max_s === 'number') {
      return { min: w.min_s / 60, max: w.max_s / 60, einheit: 'Minuten' };
    }
  }
  return null;
}

export interface ProfilZeile {
  id: string;
  label: string;
  a: string[];
  b: string[];
  status: ProfilStatus;
  spanneA: Spanne | null;
  spanneB: Spanne | null;
}

export interface ProfilSicht {
  sicht: fmt3.SichtId;
  label: string;
  w: string[];
  zeilen: ProfilZeile[];
}

/** Zeilen beider Methoden nach den sechs Sichten (ohne F47, das als Altwert in der Tabelle steht). */
export function profilVergleich(ma: Methode, mb: Methode, data: Bundle): ProfilSicht[] {
  return vergleichGruppen(ma, mb, data)
    .filter((g): g is typeof g & { sicht: fmt3.SichtId } => g.sicht !== 'altwerte')
    .map((g) => ({
      sicht: g.sicht,
      label: g.label,
      w: g.w,
      zeilen: g.zeilen.map((z) => ({
        id: z.id,
        label: z.label,
        a: z.a,
        b: z.b,
        status: profilStatus(z.a, z.b),
        spanneA: spanneAus(ma, z.id),
        spanneB: spanneAus(mb, z.id)
      }))
    }));
}

export type Zaehlung = Record<ProfilStatus, number>;

const leer = (): Zaehlung => ({ gleich: 0, verschieden: 0, nurA: 0, nurB: 0 });

/** Anzahl je Status für jede Sicht und gesamt; „gemeinsam“ heißt: beide Methoden tragen das Merkmal. */
export function zusammenfassung(sichten: ProfilSicht[]) {
  const jeSicht = sichten.map((s) => {
    const z = leer();
    for (const r of s.zeilen) z[r.status]++;
    return { sicht: s.sicht, label: s.label, ...z };
  });
  const gesamt = leer();
  for (const s of jeSicht) for (const k of Object.keys(gesamt) as ProfilStatus[]) gesamt[k] += s[k];
  return { jeSicht, gesamt, gemeinsam: gesamt.gleich + gesamt.verschieden };
}

type Filter = 'alle' | 'unterschiede' | 'gemeinsam';

const FILTER: Array<{ id: Filter; label: string; passt: (s: ProfilStatus) => boolean }> = [
  { id: 'alle', label: 'Alle', passt: () => true },
  { id: 'unterschiede', label: 'Nur Unterschiede', passt: (s) => s !== 'gleich' },
  { id: 'gemeinsam', label: 'Nur Gemeinsames', passt: (s) => s === 'gleich' || s === 'verschieden' }
];

export const PROFIL_INFO =
  'Die Aussagen zu den Methoden sind ungeprüft. „gleich“ heißt: beide Methoden tragen zu diesem Merkmal dieselben Werte. ' +
  'Die Grafik zählt nur Übereinstimmungen der Aussagen; über die Methoden selbst sagt sie nichts aus.';

/** Form des Status (zusätzlich zum Text): voller Kreis, geteilter Kreis, linke oder rechte Hälfte. */
export function StatusMarke({ status, groesse = 16 }: { status: ProfilStatus; groesse?: number }) {
  const links = 'M8 2A6 6 0 0 0 8 14Z';
  const rechts = 'M8 2A6 6 0 0 1 8 14Z';
  return (
    <svg className="pv-marke" data-status={status} viewBox="0 0 16 16" width={groesse} height={groesse} style={{ width: groesse, height: groesse, display: 'inline-block' }} aria-hidden="true">
      {status === 'gleich' && <circle cx={8} cy={8} r={6} fill="var(--ink)" />}
      {status === 'verschieden' && (
        <>
          <path d={links} fill="var(--ink)" transform="translate(-1.6 0)" />
          <path d={rechts} fill="none" stroke="var(--ink)" strokeWidth={1.4} transform="translate(1.6 0)" />
        </>
      )}
      {(status === 'nurA' || status === 'nurB') && (
        <>
          <circle cx={8} cy={8} r={5.4} fill="none" stroke="var(--ink-2)" strokeWidth={1.2} strokeDasharray="2 1.6" />
          <path d={status === 'nurA' ? links : rechts} fill="var(--ink)" />
        </>
      )}
    </svg>
  );
}

/** Obergrenze der Skala: nächster runder Wert über dem größten Wert. */
function skalaMax(x: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(x, 1)));
  for (const f of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (f * p >= x) return f * p;
  return 10 * p;
}

function SpannenBalken({ a, b, sicht }: { a: Spanne | null; b: Spanne | null; sicht: string }) {
  const spannen = [a, b].filter((s): s is Spanne => !!s);
  if (!spannen.length) return null;
  const offen = spannen.some((s) => s.max === null);
  const groesster = Math.max(...spannen.map((s) => s.max ?? s.min));
  const max = skalaMax(offen ? groesster * 1.25 : groesster);
  const zahl = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
  const balken = (s: Spanne | null, seite: 'A' | 'B') => (
    <div className="pv-balkenzeile" key={seite}>
      <span className="pv-balken-seite">{seite}</span>
      <span className="pv-spur">
        {s && (
          <span
            data-balken={seite}
            className={`pv-balken pv-balken--${seite.toLowerCase()}${s.max === null ? ' pv-balken--offen' : ''}`}
            style={{
              left: `${(s.min / max) * 100}%`,
              width: s.max === null ? `${100 - (s.min / max) * 100}%` : `max(3px, ${((s.max - s.min) / max) * 100}%)`,
              ['--pv-farbe' as string]: sichtFarbe(sicht)
            }}
          />
        )}
      </span>
    </div>
  );
  return (
    <div className="pv-balken-box" aria-hidden="true">
      {balken(a, 'A')}
      {balken(b, 'B')}
      <div className="pv-skala">
        <span>0</span>
        <span>
          {zahl(max)}
          {offen ? '+' : ''} {spannen[0].einheit}
        </span>
      </div>
    </div>
  );
}

function Werte({ werte, seite, name }: { werte: string[]; seite: 'A' | 'B'; name: string }) {
  return (
    <div className={`pv-wert pv-wert--${seite.toLowerCase()}`}>
      <span className="pv-seite" aria-hidden="true">
        {seite}
      </span>
      <span className="sr-only">
        Methode {seite}, {name}:{' '}
      </span>
      {werte.length === 0 ? (
        <span className="muted">keine Aussage</span>
      ) : werte.length === 1 ? (
        <span>{werte[0]}</span>
      ) : (
        <ul className="pv-werteliste">
          {werte.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ProfilVergleichGrafik({
  a,
  b,
  nameA,
  nameB,
  data
}: {
  a: Methode;
  b: Methode;
  nameA: string;
  nameB: string;
  data: Bundle;
}) {
  const [filter, setFilter] = useState<Filter>('alle');
  const [ref] = useBreite();
  const basis = useId();
  const sichten = profilVergleich(a, b, data);
  const z = zusammenfassung(sichten);
  const alle = sichten.flatMap((s) => s.zeilen);
  const passt = FILTER.find((f) => f.id === filter)!.passt;
  const anzahl = (f: (typeof FILTER)[number]) => alle.filter((r) => f.passt(r.status)).length;

  return (
    <GrafikRahmen
      breiteRef={ref}
      label="Grafik: Profilvergleich"
      beschriftung={
        <>
          Profilstreifen: je Merkmal links der Wert von A ({nameA}), rechts der Wert von B ({nameB}), in der Mitte das
          Merkmal und ob die Aussagen gleich sind, verschieden oder nur an einer der beiden Methoden stehen. Die Altwerte
          aus FMT 2.1 (F47) stehen in der Tabelle darunter.
        </>
      }
    >
      <div className="titel-mit-info">
        <h2>Profile im Vergleich</h2>
        <InfoKnopf thema="Datengrundlage des Profilvergleichs">{PROFIL_INFO}</InfoKnopf>
      </div>

      <p className="pv-gesamt">
        <strong>
          {z.gemeinsam} Merkmale gemeinsam, davon {z.gesamt.gleich} gleich
        </strong>
        <span>
          {' '}
          · {z.gesamt.nurA} nur bei A ({nameA}) · {z.gesamt.nurB} nur bei B ({nameB})
        </span>
      </p>

      <ul className="pv-kacheln" aria-label="Zusammenfassung je Sicht">
        {z.jeSicht.map((s, i) => (
          <li key={s.sicht} className="pv-kachel">
            <span className="pv-kachel-titel">
              <SichtMarke sicht={s.sicht} />
              {s.label}
            </span>
            <span className="pv-fingerabdruck" aria-hidden="true">
              {sichten[i].zeilen.map((r) => (
                <StatusMarke key={r.id} status={r.status} groesse={14} />
              ))}
            </span>
            <span className="pv-zahlen">
              {(Object.keys(STATUS_TEXT) as ProfilStatus[]).map((k) => (
                <span key={k} className={s[k] ? '' : 'pv-null'}>
                  <StatusMarke status={k} groesse={13} /> {s[k]} {STATUS_TEXT[k]}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>

      <div className="pv-filter" role="group" aria-label="Zeilen filtern">
        {FILTER.map((f) => (
          <button
            key={f.id}
            type="button"
            className="btn btn-sm"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
          >
            {f.label} ({anzahl(f)})
          </button>
        ))}
      </div>

      <div className="pv-kopf" aria-hidden="true">
        <span className="pv-kopf-a">
          <span className="pv-seite">A</span> {nameA}
        </span>
        <span className="pv-kopf-m">Merkmal</span>
        <span className="pv-kopf-b">
          <span className="pv-seite">B</span> {nameB}
        </span>
      </div>

      {sichten.map((s) => {
        const zeilen = s.zeilen.filter((r) => passt(r.status));
        const id = `${basis}-${s.sicht}`;
        return (
          <section key={s.sicht} className="pv-sicht" aria-labelledby={id}>
            <h3 id={id} className="pv-sicht-titel" style={{ ['--pv-farbe' as string]: sichtFarbe(s.sicht) }}>
              <SichtMarke sicht={s.sicht} groesse={16} />
              {s.label} {s.w.length > 0 && <span className="pv-w">{wFragen(s.w)}</span>}
            </h3>
            {zeilen.length === 0 ? (
              <p className="muted pv-leer">
                {s.zeilen.length === 0 ? 'Für diese Sicht gibt es an beiden Methoden noch keine Aussage.' : 'Keine Zeile in dieser Auswahl.'}
              </p>
            ) : (
              <ul className="pv-liste" aria-label={`${s.label}: Merkmale im Vergleich`}>
                {zeilen.map((r) => (
                  <li key={r.id} className={`pv-zeile pv-zeile--${r.status}`} data-testid={`profil-${r.id}`}>
                    <Werte werte={r.a} seite="A" name={nameA} />
                    <div className="pv-mitte">
                      <span className="pv-merkmal">
                        <span className="fmt3-kennung">{r.id}</span> {r.label}
                      </span>
                      <span className="pv-status">
                        <StatusMarke status={r.status} /> {STATUS_TEXT[r.status]}
                      </span>
                      <SpannenBalken a={r.spanneA} b={r.spanneB} sicht={s.sicht} />
                    </div>
                    <Werte werte={r.b} seite="B" name={nameB} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </GrafikRahmen>
  );
}
