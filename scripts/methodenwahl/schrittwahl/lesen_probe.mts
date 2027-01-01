/**
 * Bekannte gegen gelesene Merkmale an den Prüffällen D2 (evaluation/methodenwahl/schrittwahl/lesen-gegen-bekannt/PLAN.md), dazu
 * App-Eingänge und Betriebsprobe. Immer mit dem Text der Anfrage.
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/lesen_probe.mts <falten-a2> <daten> <aus.jsonl> --varianten=A,A1,B,B1,C,D,W,WB,… \
 *     [--mitdauer=<dauer.json>] [--ersatz] [--teil=i/n]
 *
 * Varianten (je Fall gepaart; „+h<x>“ hängt ein Hinweisgewicht an, etwa C+h0):
 *   A   bekannt, alle Felder und Elementmerkmale (wie messen.mts), Kette, Stufe und Fach vorgegeben
 *   A1  bekannt in der Form der Lesung: die neun Felder des Stundenlesers als Felder, die übrigen Köpfe des Lesers als Verteilung p = 1
 *   B, B1  wie A, A1 ohne Kette, Stufe und Fach
 *   C   gelesen (GeistBERT-Dev, evaluation/elementwahl/geistbert-d2-dev.jsonl) wie im Server: neun Felder mit p ≥ 0,5, alle Köpfe als Verteilung
 *   D   wie C ohne Kette, Stufe und Fach (Betrieb)
 *   W, WB  Wortmuster-Leser W (sieben Felder, messen_leser.mts), mit bzw. ohne Kette, Stufe und Fach
 * --ersatz: dazu je Kopf „C~<kopf>“ = C mit diesem einen Kopf bekannt statt gelesen (nur Köpfe, in denen ≥ 30 Fälle abweichen).
 * Nur Fälle mit beiden Lesungen. Ausgabe privat: je Fall und Variante Plan, Treffer, Urteile, Kette.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, elementwahlAus, type FmtData, type MatchRequest } from '../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../packages/fmt-core/src/load-data.js';
import { schrittwahl } from '../../../packages/fmt-core/src/zuordnung.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const json = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const argv = process.argv.slice(2);
const opt = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), ''] : [a.slice(2, i), a.slice(i + 1)]; }));
const [ordner, daten, aus] = argv.filter((a) => !a.startsWith('--'));
const { anfrage, planen, setzeZeit } = await import('./messen_teile.mts');
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const em = json(path.join(ROOT, 'data/elementmerkmale.json'));
const istGross = new Set(D.bausteine.filter((b) => b.eintragsart !== 'hilfe' && ['r3', 'r4'].includes(b.reichweite)).map((b) => b.kennung));
const NEUN = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf', 'zielart', 'handlung'];
const SIEBEN = NEUN.slice(0, 7);
const RAHMEN = ['kette', 'bildungsstufe', 'fachbereich'];
const SCHWELLE = 0.5;
const KA = 'keine-angabe';
const H0 = Number((schrittwahl as any).hinweisGewicht ?? 0);
const MITDAUER: Record<string, number> = opt.mitdauer ? json(String(opt.mitdauer)) : {};
const zeitVon = (f: string) => { const m = MITDAUER[f]; return m != null && m >= 1 && m <= 20000 ? Math.round(m) : undefined; };

const G = new Map<string, Record<string, any>>(zeilen(path.join(ROOT, 'evaluation/elementwahl/geistbert-d2-dev.jsonl')).map((d) => [d.fall, d]));
const W = new Map<string, Record<string, [string, number][]>>(zeilen(path.join(ROOT, 'evaluation/kettenfix/parameterlisten/lesungen/W.jsonl')).map((d) => [d.fall, d.m]));
const d2 = new Set(zeilen(path.join(daten, 'faelle-wlo.jsonl')).filter((d) => d.d2).map((d) => d.fall));
const urteil = new Map<string, Record<string, number>>(
  zeilen(path.join(daten, 'urteile-wlo.jsonl')).map((d) => [d.fall, Object.fromEntries(Object.entries(d.phasen[0].u).map(([k, v]) => [k, Number(v)]))])
);
const TEXT = new Map<string, string>();
for (const d of zeilen(path.join(daten, 'texte-wlo.jsonl'))) {
  const k: string = d.kopf ?? '';
  const i = k.indexOf('Ziel (Anfrage):');
  if (i >= 0) TEXT.set(d.fall, k.slice(i + 15).trim());
}
const elementIds = new Set<string>(em.merkmale.map((m: any) => m.id));

/** Bekannter Wert je Kopf (erster Wert aus m oder merkmale). */
const bekannt = (c: any, k: string): string | undefined => c.m?.[k]?.[0] ?? c.merkmale?.[k]?.[0];
/** Verteilung eines gelesenen Kopfes ohne „keine-angabe“. */
const vertG = (l: any) => Object.fromEntries((l.top3 as [string, number][]).filter(([w]) => w !== KA).map(([w, p]) => [w, p]));
// „fach“ (Fachname im Klartext) geht mit wie im Server; ohne den lokalen Messpatch in label() (zuordnung.ts) bricht der Kern
// an ihm beim Text der Kettengründe ab (gemeldet).
const OHNE_KOPF = new Set(['fall']);
const leserKoepfe = (g: Record<string, any>) => Object.keys(g).filter((k) => !OHNE_KOPF.has(k) && g[k]?.top3);

function rahmen(c: any, mit: boolean): Partial<MatchRequest> {
  if (!mit) return {};
  const st = c.m.bildungsstufe?.[0], fb = c.m.fachbereich?.[0], ke = c.m.kette?.[0];
  return { ...(st ? { bildungsstufe: st } : {}), ...(fb && fb !== 'uebergreifend' ? { fachbereich: fb } : {}), ...(ke ? { zieltyp: ke } : {}) } as any;
}

/** Anfrage in der Form des Servers: Felder, Verteilung; `ersetzt` = Köpfe, die bekannt statt gelesen eingehen. */
/**
 * Zusatz (Rückfrage 1.1.): liste = gelesene Köpfe, die Elementmerkmale sind, zusätzlich als Liste in merkmale:
 * { p: x } alle Werte mit p ≥ x aus top3 (C1), { erster: true } nur der erste Wert bei p ≥ 0,5 (C2). schwelle: für die neun Felder (C4).
 */
type Zusatz = { liste?: { p?: number; erster?: boolean }; schwelle?: number };
function ausLesung(c: any, g: Record<string, any>, quelle: 'gelesen' | 'bekannt', ersetzt?: string, z: Zusatz = {}): MatchRequest {
  const merk: Record<string, string[]> = {};
  const felder: Record<string, string> = {};
  const vert: Record<string, Record<string, number>> = {};
  for (const k of leserKoepfe(g)) {
    if (RAHMEN.includes(k)) continue;
    const bek = quelle === 'bekannt' || k === ersetzt;
    if (bek) {
      const w = bekannt(c, k);
      if (w == null || w === KA) continue;
      vert[k] = { [w]: 1 };
      if (NEUN.includes(k)) felder[k] = w;
    } else {
      const l = g[k];
      const v = vertG(l);
      if (Object.keys(v).length) vert[k] = v;
      if (NEUN.includes(k) && l.p >= (z.schwelle ?? SCHWELLE) && l.wert !== KA) felder[k] = l.wert;
      if (z.liste && elementIds.has(k)) {
        const ws = z.liste.erster ? (l.p >= SCHWELLE && l.wert !== KA ? [l.wert] : []) : (l.top3 as [string, number][]).filter(([w, p]) => w !== KA && p >= (z.liste!.p ?? 0.3)).map(([w]) => w);
        if (ws.length) merk[k] = ws;
      }
    }
  }
  return { ...felder, merkmalsverteilung: vert, ...(Object.keys(merk).length ? { merkmale: merk } : {}) } as MatchRequest;
}

function ausW(c: any): MatchRequest {
  const l = W.get(c.fall)!;
  const gesetzt: Record<string, string> = {};
  const vert: Record<string, Record<string, number>> = {};
  for (const k of SIEBEN) {
    const v = l[k];
    if (!Array.isArray(v) || !v.length) continue;
    vert[k] = Object.fromEntries(v.filter(([w]) => w !== KA).map(([w, p]) => [w, p]));
    if (v[0][1] >= SCHWELLE && v[0][0] !== KA) gesetzt[k] = v[0][0];
  }
  return { ...gesetzt, merkmalsverteilung: vert } as MatchRequest;
}

/**
 * Zerlegung von A − A1 (Rückfrage 1.1.): Köpfe, die in A belegt sind, aber kein Kopf des Stundenlesers (und kein Rahmen).
 *   A0  A ohne diese Köpfe (sonst unverändert: alle Werte, gleiche Form)
 *   A0e wie A0, je Merkmal nur der erste Wert
 *   A-<kopf>  A ohne nur diesen einen Kopf (Rangfolge)
 */
const belegt = (v: unknown) => Array.isArray(v) ? v.some((w) => w != null && w !== KA) : v != null && v !== KA;
const fehlend = (c: any, g: Record<string, any>): string[] => {
  const lk = new Set(leserKoepfe(g));
  const ks = new Set<string>([...Object.keys(c.m ?? {}), ...Object.keys(c.merkmale ?? {})]);
  return [...ks].filter((k) => !lk.has(k) && !RAHMEN.includes(k) && (belegt(c.m?.[k]) || belegt(c.merkmale?.[k]))).sort();
};
function ohneKoepfe(c: any, ks: Set<string>, erster = false) {
  const m: Record<string, string[]> = {}, merk: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(c.m as Record<string, string[]>)) if (!ks.has(k)) m[k] = erster && Array.isArray(v) ? v.slice(0, 1) : v;
  for (const [k, v] of Object.entries((c.merkmale ?? {}) as Record<string, string[]>)) if (!ks.has(k)) merk[k] = erster && Array.isArray(v) ? v.slice(0, 1) : v;
  return { m, merkmale: merk };
}
const basisVarianten = String(opt.varianten || 'A,A1,B,B1,C,D').split(',').filter(Boolean);
const out = fs.createWriteStream(aus);
const FEHLT: Record<string, { faelle: number; werte: number; mehr_als_einer: number; ort: string }> = {};
const MEHR: { faelle: number; geliefert_mehr: Record<string, number> } = { faelle: 0, geliefert_mehr: {} };
const zahl: Record<string, number> = { faelle: 0, ohne_lesung: 0, fehler: 0 };
// Köpfe für --ersatz: erst zählen, in wie vielen Fällen der erste gelesene Wert vom bekannten abweicht.
const alleFaelle: any[] = [];
for (let f = 0; f < 5; f++) for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`))) if (d2.has(c.fall)) alleFaelle.push({ ...c, falte: f });
const abw: Record<string, number> = {};
for (const c of alleFaelle) {
  const g = G.get(c.fall);
  if (!g || !W.get(c.fall)) continue;
  for (const k of leserKoepfe(g)) { const w = bekannt(c, k); if (w != null && w !== g[k].wert) abw[k] = (abw[k] ?? 0) + 1; }
}
const ERSATZ = 'ersatz' in opt ? Object.entries(abw).filter(([k, n]) => n >= 30 && !RAHMEN.includes(k)).map(([k]) => k).sort() : [];
const ALLE = [...basisVarianten, ...ERSATZ.map((k) => `C~${k}`)];
// --teil=i/n: nur jede n-te Variante ab i (Fälle und Pläne sind je Variante dieselben; die Auswertung legt die Teile zusammen).
const [TI, TN] = String(opt.teil || '0/1').split('/').map(Number);
const VARIANTEN = ALLE.filter((_, i) => i % TN === TI);
console.log('Varianten', VARIANTEN.length, 'Ersatzköpfe', ERSATZ.length);

for (let f = 0; f < 5; f++) {
  const d = { ...D, methodenwerte: { merkmalFaktoren: D.methodenwerte?.merkmalFaktoren, ...json(path.join(ordner, `werte-${f}.json`)) }, elementwahl: elementwahlAus(em, json(path.join(ordner, `elementgewichte-${f}.json`))) };
  const m = createMatcher(d, createValidator(d));
  for (const c0 of alleFaelle.filter((x) => x.falte === f)) {
    const g = G.get(c0.fall);
    if (!g || !W.get(c0.fall)) { zahl.ohne_lesung++; continue; }
    zahl.faelle++;
    const c = { m: structuredClone(c0.m), merkmale: structuredClone(c0.merkmale ?? {}) };
    const ms = (c0.methoden as string[]).filter((k) => !istGross.has(k));
    const u = urteil.get(c0.fall) ?? {};
    const zeit = zeitVon(c0.fall);
    setzeZeit(zeit);
    try { planen(m, c); } catch { zahl.fehler++; } // abgelehnte bekannte Werte entfernen wie messen.mts
    for (const k of fehlend(c, g)) {
      FEHLT[k] ??= { faelle: 0, werte: 0, mehr_als_einer: 0, ort: k in c.m ? 'feld' : 'merkmale' };
      const v = (c.m as any)[k] ?? (c.merkmale as any)[k];
      const n = Array.isArray(v) ? v.filter((w: string) => w !== KA).length : 1;
      FEHLT[k].faelle++; FEHLT[k].werte += n; FEHLT[k].mehr_als_einer += +(n > 1);
    }
    MEHR.faelle++; for (const [k, v] of Object.entries(c.merkmale as Record<string, string[]>)) if (!fehlend(c, g).includes(k) && Array.isArray(v) && v.filter((w) => w !== KA).length > 1) MEHR.geliefert_mehr[k] = (MEHR.geliefert_mehr[k] ?? 0) + 1;
    for (const v of VARIANTEN) {
      const [art, ...zusatz] = v.split('+');
      const hw = zusatz.find((x) => /^h[\d.]+$/.test(x));
      if ('hinweisGewicht' in schrittwahl) (schrittwahl as any).hinweisGewicht = hw ? Number(hw.slice(1)) : H0;
      let a: MatchRequest;
      if (art === 'A0' || art === 'A0e') a = anfrage(ohneKoepfe(c, new Set(fehlend(c, g)), art === 'A0e'));
      else if (art.startsWith('A-')) a = anfrage(ohneKoepfe(c, new Set([art.slice(2)])));
      else if (art === 'A' || art === 'B') {
        const x: any = anfrage(c);
        if (art === 'B') { delete x.zieltyp; delete x.bildungsstufe; delete x.fachbereich; }
        a = x;
      } else if (art === 'A1' || art === 'B1') a = { ...ausLesung(c0, g, 'bekannt'), ...rahmen(c0, art === 'A1') } as MatchRequest;
      else if (/^C[1-4](:[\d.]+)?$/.test(art)) {
        const [n, x] = art.slice(1).split(':');
        const zs: Zusatz = n === '1' ? { liste: { p: x ? Number(x) : 0.3 } } : n === '2' ? { liste: { erster: true } } : n === '4' ? { schwelle: x ? Number(x) : 0.35 } : {};
        a = { ...ausLesung(c0, g, 'gelesen', undefined, zs), ...rahmen(c0, true) } as MatchRequest;
        if (n === '3') {
          // C plus die bekannten Köpfe, die der Leser nicht liefert, in der Form von A (Felder erster Wert, Elementmerkmale als Liste).
          const fk = new Set(fehlend(c, g));
          const nur = (o: Record<string, string[]>) => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => fk.has(k)));
          const x: any = anfrage({ m: nur(c.m), merkmale: nur(c.merkmale) });
          const { merkmale: xm, zieltyp: _z, zeitMin: _t, fachbereich: _f, ...xf } = x;
          a = { ...a, ...xf, ...(xm ? { merkmale: { ...((a as any).merkmale ?? {}), ...xm } } : {}) } as MatchRequest;
        }
      }
      else if (art === 'C' || art === 'D') a = { ...ausLesung(c0, g, 'gelesen'), ...rahmen(c0, art === 'C') } as MatchRequest;
      else if (art.startsWith('C~')) a = { ...ausLesung(c0, g, 'gelesen', art.slice(2)), ...rahmen(c0, true) } as MatchRequest;
      else if (art === 'W' || art === 'WB') a = { ...ausW(c0), ...rahmen(c0, art === 'W') } as MatchRequest;
      else throw new Error('unbekannte Variante ' + v);
      const t = TEXT.get(c0.fall);
      a = { ...a, ...(t ? { text: t } : {}), ...(zeit != null ? { zeitMin: zeit } : {}) } as MatchRequest;
      let r: any;
      let fehler: string | null = null;
      try { r = m.zuordnen(a); } catch (e: any) { zahl.fehler++; r = {}; fehler = String(e?.message ?? e).slice(0, 160); if (process.env.STAPEL) { console.log(e?.stack); process.exit(1); } }
      const teile = (r.arrangement?.ablauf?.teile || []).filter((x: any) => x.baustein);
      const plan = teile.map((x: any) => x.baustein as string);
      const beurteilt = plan.filter((k: string) => k in u);
      out.write(JSON.stringify({ satz: 'wlo', fall: c0.fall, gruppe: c0.gruppe, d2: true, v, plan, minuten: teile.reduce((s: number, x: any) => s + (Number(x.dauerMin) || 0), 0),
        einzel: ms.length, im_plan: ms.filter((k) => plan.includes(k)).length, beurteilt: beurteilt.length, gut: beurteilt.filter((k: string) => u[k] === 2).length,
        kette: r.kette?.id ?? r.arrangement?.kette ?? null, kette_fall: c0.m.kette?.[0] ?? null, zeit: zeit ?? null, schritte: plan.length,
        felder: NEUN.filter((k) => (a as any)[k] != null).length, mit_text: Boolean(t), modus: r.modus ?? null, fehler }) + '\n');
    }
  }
}
out.end();
// Lesegüte je Kopf (Trefferanteil des ersten Werts, Anteil mit p ≥ 0,5) — nur Zählungen, für die Ergebnisdatei.
const guete: Record<string, { n: number; gleich: number; sicher: number; sicher_gleich: number }> = {};
for (const c of alleFaelle) {
  const g = G.get(c.fall);
  if (!g || !W.get(c.fall)) continue;
  for (const k of leserKoepfe(g)) {
    const w = bekannt(c, k);
    if (w == null) continue;
    const x = (guete[k] ??= { n: 0, gleich: 0, sicher: 0, sicher_gleich: 0 });
    x.n++; x.gleich += +(g[k].wert === w); x.sicher += +(g[k].p >= SCHWELLE); x.sicher_gleich += +(g[k].p >= SCHWELLE && g[k].wert === w);
  }
}
fs.writeFileSync(aus.replace(/\.jsonl$/, '-guete.json'), JSON.stringify({ zahl, abweichend: abw, guete, fehlende_koepfe: FEHLT, mehrere_werte: MEHR }, null, 1) + '\n');
console.log('fertig', JSON.stringify(zahl));
