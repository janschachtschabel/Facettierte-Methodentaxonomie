import { useId, useState } from 'react';
import type { fmt4 } from '@fmt/core';
import { GrafikRahmen, useBreite } from '../suchkern/grafik/gemeinsam.js';
import { InfoKnopf } from '../InfoKnopf.js';
import '../../styles/profil-vergleich.css';

/**
 * Profilstreifen: zwei Methoden in einer Ansicht. Eine Zeile je Facette, die mindestens eine der beiden trägt, geordnet
 * nach den W-Feldern. Links der Wert von A, rechts der Wert von B, in der Mitte die Facette mit ihrem Status. Spannen
 * (Personen, Dauer) zusätzlich als zwei Balken auf einer Skala. Die Grafik zählt nur Übereinstimmungen der Angaben; sie
 * bewertet keine Methode.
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

export interface ProfilZeile {
  id: string;
  label: string;
  a: string[];
  b: string[];
  status: ProfilStatus;
  spanneA: Spanne | null;
  spanneB: Spanne | null;
}

export interface ProfilGruppe {
  /** W-Feld */
  id: string;
  label: string;
  frage?: string;
  zeilen: ProfilZeile[];
}

/** Gruppengröße und Dauer einer Methode (aus dem Baustein), als Spannen für den Vergleich. */
export interface Spannen {
  personen?: Spanne | null;
  dauer?: Spanne | null;
  /** Mindestzahl der Termine (Baustein `termineMin`). */
  termine?: number | null;
}

/** Klartext eines Eintrags für den Vergleich. */
export const eintragText = (e: fmt4.ProfilEintrag) =>
  `${e.ungeeignet ? `nicht für ${e.wertLabel}` : e.wertLabel}${e.vorschlag ? ' (Vorschlag)' : ''}`;

const EINZAHL: Record<Spanne['einheit'], string> = { Personen: 'Person', Minuten: 'Minute' };
const einheit = (n: number, e: Spanne['einheit']) => (n === 1 ? EINZAHL[e] : e);
const spanneText = (s: Spanne | null | undefined) =>
  !s
    ? []
    : [
        s.max === null
          ? `ab ${s.min} ${einheit(s.min, s.einheit)}, ohne Obergrenze`
          : s.min === s.max
            ? `${s.min} ${einheit(s.min, s.einheit)}`
            : `${s.min} bis ${s.max} ${s.einheit}`
      ];

/**
 * Zeilen beider Methoden nach W-Feldern, in der Reihenfolge von `wFelder`: je Facette die Werte von A und B, dazu
 * Gruppengröße (Lernende) und Dauer (Zeit) aus dem Baustein. Leere W-Felder fehlen.
 */
export function profilVergleich(
  a: fmt4.ProfilAnzeige | undefined,
  b: fmt4.ProfilAnzeige | undefined,
  wFelder: readonly fmt4.WFeld[],
  spannen: { a?: Spannen; b?: Spannen } = {}
): ProfilGruppe[] {
  const werte = (p: fmt4.ProfilAnzeige | undefined, w: string) => {
    const m = new Map<string, { label: string; werte: string[] }>();
    for (const e of p?.felder.find((f) => f.wFeld === w)?.eintraege ?? []) {
      const x = m.get(e.facette) ?? m.set(e.facette, { label: e.label, werte: [] }).get(e.facette)!;
      x.werte.push(eintragText(e));
    }
    return m;
  };
  const gruppen: ProfilGruppe[] = [];
  for (const w of wFelder) {
    const zeilen: ProfilZeile[] = [];
    const zusatz = (id: string, label: string, sa: Spanne | null | undefined, sb: Spanne | null | undefined) => {
      const za = spanneText(sa);
      const zb = spanneText(sb);
      if (za.length + zb.length) zeilen.push({ id, label, a: za, b: zb, status: profilStatus(za, zb), spanneA: sa ?? null, spanneB: sb ?? null });
    };
    if (w.id === 'lernende') zusatz('gruppengroesse', 'Gruppengröße', spannen.a?.personen, spannen.b?.personen);
    if (w.id === 'zeit') {
      zusatz('dauer', 'Dauer', spannen.a?.dauer, spannen.b?.dauer);
      const t = (n: number | null | undefined) => (n ? [`mindestens ${n} Termine`] : []);
      const ta = t(spannen.a?.termine);
      const tb = t(spannen.b?.termine);
      if (ta.length + tb.length) zeilen.push({ id: 'termine', label: 'Termine', a: ta, b: tb, status: profilStatus(ta, tb), spanneA: null, spanneB: null });
    }
    const wa = werte(a, w.id);
    const wb = werte(b, w.id);
    for (const id of new Set([...wa.keys(), ...wb.keys()])) {
      const za = wa.get(id)?.werte ?? [];
      const zb = wb.get(id)?.werte ?? [];
      zeilen.push({ id, label: (wa.get(id) ?? wb.get(id))!.label, a: za, b: zb, status: profilStatus(za, zb), spanneA: null, spanneB: null });
    }
    if (zeilen.length) gruppen.push({ id: w.id, label: w.name, ...(w.frage ? { frage: w.frage } : {}), zeilen });
  }
  return gruppen;
}

export type Zaehlung = Record<ProfilStatus, number>;

const leer = (): Zaehlung => ({ gleich: 0, verschieden: 0, nurA: 0, nurB: 0 });

/** Anzahl je Status für jedes W-Feld und gesamt; „gemeinsam“ heißt: beide Methoden tragen die Facette. */
export function zusammenfassung(gruppen: ProfilGruppe[]) {
  const jeGruppe = gruppen.map((g) => {
    const z = leer();
    for (const r of g.zeilen) z[r.status]++;
    return { id: g.id, label: g.label, ...z };
  });
  const gesamt = leer();
  for (const s of jeGruppe) for (const k of Object.keys(gesamt) as ProfilStatus[]) gesamt[k] += s[k];
  return { jeGruppe, gesamt, gemeinsam: gesamt.gleich + gesamt.verschieden };
}

type Filter = 'alle' | 'unterschiede' | 'gemeinsam';

const FILTER: Array<{ id: Filter; label: string; passt: (s: ProfilStatus) => boolean }> = [
  { id: 'alle', label: 'Alle', passt: () => true },
  { id: 'unterschiede', label: 'Nur Unterschiede', passt: (s) => s !== 'gleich' },
  { id: 'gemeinsam', label: 'Nur Gemeinsames', passt: (s) => s === 'gleich' || s === 'verschieden' }
];

export const PROFIL_INFO =
  'Die Angaben zu den Methoden sind ungeprüft. „gleich“ heißt: beide Methoden tragen zu dieser Facette dieselben Werte. ' +
  'Die Grafik zählt nur Übereinstimmungen der Angaben; über die Methoden selbst sagt sie nichts aus.';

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

function SpannenBalken({ a, b }: { a: Spanne | null; b: Spanne | null }) {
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
              width: s.max === null ? `${100 - (s.min / max) * 100}%` : `max(3px, ${((s.max - s.min) / max) * 100}%)`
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

export function ProfilVergleichGrafik({ gruppen, nameA, nameB }: { gruppen: ProfilGruppe[]; nameA: string; nameB: string }) {
  const [filter, setFilter] = useState<Filter>('alle');
  const [ref] = useBreite();
  const basis = useId();
  const z = zusammenfassung(gruppen);
  const alle = gruppen.flatMap((s) => s.zeilen);
  const passt = FILTER.find((f) => f.id === filter)!.passt;
  const anzahl = (f: (typeof FILTER)[number]) => alle.filter((r) => f.passt(r.status)).length;

  return (
    <GrafikRahmen
      breiteRef={ref}
      label="Grafik: Profilvergleich"
      beschriftung={
        <>
          Profilstreifen: je Facette links der Wert von A ({nameA}), rechts der Wert von B ({nameB}), in der Mitte die
          Facette und ob die Angaben gleich sind, verschieden oder nur an einer der beiden Methoden stehen.
        </>
      }
    >
      <div className="titel-mit-info">
        <h2>Profile im Vergleich</h2>
        <InfoKnopf thema="Datengrundlage des Profilvergleichs">{PROFIL_INFO}</InfoKnopf>
      </div>

      <p className="pv-gesamt">
        <strong>
          {z.gemeinsam} Facetten gemeinsam, davon {z.gesamt.gleich} gleich
        </strong>
        <span>
          {' '}
          · {z.gesamt.nurA} nur bei A ({nameA}) · {z.gesamt.nurB} nur bei B ({nameB})
        </span>
      </p>

      <ul className="pv-kacheln" aria-label="Zusammenfassung je W-Feld">
        {z.jeGruppe.map((s, i) => (
          <li key={s.id} className="pv-kachel">
            <span className="pv-kachel-titel">{s.label}</span>
            <span className="pv-fingerabdruck" aria-hidden="true">
              {gruppen[i].zeilen.map((r) => (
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
          <button key={f.id} type="button" className="btn btn-sm" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label} ({anzahl(f)})
          </button>
        ))}
      </div>

      <div className="pv-kopf" aria-hidden="true">
        <span className="pv-kopf-a">
          <span className="pv-seite">A</span> {nameA}
        </span>
        <span className="pv-kopf-m">Facette</span>
        <span className="pv-kopf-b">
          <span className="pv-seite">B</span> {nameB}
        </span>
      </div>

      {gruppen.map((s) => {
        const zeilen = s.zeilen.filter((r) => passt(r.status));
        const id = `${basis}-${s.id}`;
        return (
          <section key={s.id} className="pv-sicht" aria-labelledby={id}>
            <h3 id={id} className="pv-sicht-titel">
              {s.label} {s.frage && <span className="pv-w">{s.frage}</span>}
            </h3>
            {zeilen.length === 0 ? (
              <p className="muted pv-leer">Keine Zeile in dieser Auswahl.</p>
            ) : (
              <ul className="pv-liste" aria-label={`${s.label}: Facetten im Vergleich`}>
                {zeilen.map((r) => (
                  <li key={r.id} className={`pv-zeile pv-zeile--${r.status}`} data-testid={`profil-${r.id}`}>
                    <Werte werte={r.a} seite="A" name={nameA} />
                    <div className="pv-mitte">
                      <span className="pv-merkmal">{r.label}</span>
                      <span className="pv-status">
                        <StatusMarke status={r.status} /> {STATUS_TEXT[r.status]}
                      </span>
                      <SpannenBalken a={r.spanneA} b={r.spanneB} />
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
