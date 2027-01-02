/**
 * Messung zum Plan evaluation/methodenwahl/schrittwahl/PLAN.md: Pläne je Variante von FMT_SCHRITTWAHL (heute, v1, v2, v3).
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/messen.mts <falten-a2> <daten> <ausgabe.jsonl> [--satz=wlo,zurueck] [--n=…]
 *
 * falten-a2: Tabellen je Falte und Fälle {fall, gruppe, methoden, m, merkmale} (verbesserung/plan_faelle.py).
 * daten: privater Datenordner mit urteile-wlo.jsonl, faelle-wlo.jsonl (d2), faelle-zurueck.jsonl, urteile-zurueck.jsonl.
 * WLO: jede Falte mit ihrer Tabelle. Zurückgehaltene Abläufe: ausgelieferte Tabellen (data/), sie kennen die Abläufe nicht.
 * Werte, die die App als Anfrage ablehnt, werden je Fall entfernt und gezählt. Ausgabe je Fall und Variante: Plan und Zählungen.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, elementwahlAus, type FmtData, type MatchRequest } from '../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../packages/fmt-core/src/load-data.js';
import { passtSozialform, schrittwahl, ZAHL_GRENZEN } from '../../../packages/fmt-core/src/zuordnung.js';
import { METHODENWERTE_FELDER } from '../../../packages/fmt-core/src/methodenwerte.js';
import { baueSchrittwerte } from '../../../packages/fmt-core/src/schrittwerte.js';

// FMT_MESS_SPEZIAL_BLEIBT=k1,k2: für diese Methoden bleibt spezialOhneAnlass auch bei „X“ (Stufe S1.5X-eng).
if (process.env.FMT_MESS_SPEZIAL_BLEIBT) (globalThis as any).__fmtSpezialBleibt = new Set(process.env.FMT_MESS_SPEZIAL_BLEIBT.split(','));
// FMT_MESS_REGEL=S2 / X / S1.5X: dieselbe Lockerung wie --regeln für alle Varianten des Laufs (lokale Messpunkte in zuordnung.ts).
if (process.env.FMT_MESS_REGEL) {
  const r = process.env.FMT_MESS_REGEL, m = /^S([\d.]+)/.exec(r);
  (globalThis as any).__fmtSchrittFaktor = m ? Number(m[1]) : undefined;
  (globalThis as any).__fmtOhneSpezial = r.includes('X');
}
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const json = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const argv = process.argv.slice(2);
const opt = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [ordner, daten, aus] = argv.filter((a) => !a.startsWith('--'));
const SAETZE = (opt.satz ?? 'wlo,zurueck').split(',');
// --phase: Phasenteil aus (ohne) gegen an (mit), Schrittwahl wie ausgeliefert; sonst die Arten der Schrittwahl.
// --tafeln=name=datei,…: Phasenteil aus (ohne) gegen je eine Tabelle des Phasenteils (an).
const TAFELN: Record<string, any> = opt.tafeln ? Object.fromEntries(String(opt.tafeln).split(',').map((x) => { const i = x.indexOf(':'); return [x.slice(0, i), JSON.parse(fs.readFileSync(x.slice(i + 1), 'utf8'))]; })) : {};
// --folge=<pmi.json>:<λ,…>: Term „vorheriger Schritt“ (Abfolge der Sozialformen) über einen lokalen Messpunkt in zuordnung.ts
// (globalThis.__fmtFolge, nicht Teil der App); Varianten ohne und F<λ>.
const FOLGE = opt.folge ? (() => { const i = String(opt.folge).lastIndexOf(':'); return { pmi: JSON.parse(fs.readFileSync(String(opt.folge).slice(0, i), 'utf8')), l: String(opt.folge).slice(i + 1).split(',') }; })() : null;
// --regeln=S1.5,S2,S99,X,S1.5X: Lockerung über lokale Messpunkte in zuordnung.ts (Schrittzeit-Faktor S…, X = „spezialisiert ohne Anlass“ aus).
const REGELN = opt.regeln ? String(opt.regeln).split(',') : null;
// --dauer=<dauer.json> ({fall: Minuten}, dauer/dauer_faelle.py): Varianten ohne (wie bisher, die App nimmt 45 Minuten an) und
// dauer (zeitMin = echte Dauer). Nur Fälle mit bekannter Dauer im erlaubten Bereich (ZAHL_GRENZEN.zeitMin) werden gerechnet.
const DAUER: Record<string, number> | null = opt.dauer ? json(String(opt.dauer)) : null;
let ZEIT: number | undefined;
const zeitVon = (fall: string) => { const m = DAUER?.[fall]; return m != null && m >= ZAHL_GRENZEN.zeitMin.min && m <= ZAHL_GRENZEN.zeitMin.max! ? Math.round(m) : undefined; };
// --zeitfest=45,60,90: Empfindlichkeit, zeitMin fest für alle Fälle (Varianten ohne, Z45, Z60, Z90).
const ZEITFEST = opt.zeitfest ? String(opt.zeitfest).split(',').map(Number) : null;
// --leit=aus,erste-5,summe-3,…: Leitmethode zuerst (schrittwahl.leitmethode, leitAnzahl), leitmethode/PLAN.md.
const LEIT = opt.leit ? String(opt.leit).split(',') : null;
// --mitdauer=<dauer.json>: zeitMin = echte Dauer in allen Varianten, wo bekannt (sonst keine Angabe, die App nimmt 45 Minuten an).
const MITDAUER: Record<string, number> | null = opt.mitdauer ? json(String(opt.mitdauer)) : null;
const mitZeit = (fall: string) => { const m = MITDAUER?.[fall]; return m != null && m >= ZAHL_GRENZEN.zeitMin.min && m <= ZAHL_GRENZEN.zeitMin.max! ? Math.round(m) : undefined; };
const VARIANTEN: readonly string[] = LEIT ? LEIT : DAUER ? ['ohne', 'dauer'] : ZEITFEST ? ['ohne', ...ZEITFEST.map((z) => 'Z' + z)] : REGELN ? ['ohne', ...REGELN] : FOLGE ? ['ohne', ...FOLGE.l.map((l) => 'F' + l)] : opt.tafeln ? ['ohne', ...Object.keys(TAFELN)] : 'phase' in opt ? ['ohne', 'mit'] : ['heute', 'v1', 'v2', 'v3'];
const formen = (b: any) => (FOLGE?.pmi.formen as string[]).filter((f) => passtSozialform(b, f));
const folgeTerm = (lam: number) => (p: any, b: any) => {
  if (!p) return 0;
  const fp = formen(p), fb = formen(b);
  if (!fp.length || !fb.length) return 0;
  let s = 0;
  for (const x of fp) for (const y of fb) s += FOLGE!.pmi.pmi[x][y];
  return (lam * s) / (fp.length * fb.length);
};
// --sw=T1=<gewichte.json>,T2=<…>: gelernte Schrittwerte (lernen_lehrlisten.py --tabelle, gebaut mit baueSchrittwerte). Mit --leit
// heißen die Varianten dann etwa aus, T1, T2, T1+erste-10: Tabelle (oder keine) und Leitmethode (ohne Angabe aus).
const SW_ROH = argv.find((x) => x.startsWith('--sw='))?.slice(5);
const SW_GEW: Record<string, any> = SW_ROH ? Object.fromEntries(SW_ROH.split(',').map((x) => { const i = x.indexOf('='); return [x.slice(0, i), json(x.slice(i + 1))]; })) : {};
// Mit --leit: Variante „…+text“ gibt der App dazu den Text der Anfrage (anfrage.text = „Ziel (Anfrage)“ aus texte*.jsonl, wie im
// Opus-Plan und im Urteil von L3); Merkmale, Stufe, Fach, Dauer und Kette bleiben gesetzt wie ohne Text (2027-01-01).
// „…+h<x>“: Zuschlag für ähnliche Ausdrücke im Text (schrittwahl.hinweisGewicht, ab 146f5661; ohne: Standard des Kerns), etwa „M1+text+h0“.
// G5-Zeit d (lokaler Messpatch in zuordnung.ts): „sf<x>“ Schrittfaktor, „ha<x>“ Zeitanteil der Hauptschritte ×x, „sh“ Schrittzeit-
// Sperre am Hauptschritt nur über die Stundenzeit, „p10“ dauerMin der Methoden aus --p10=<g5-zeit-a.json> (zu_hoch) auf das
// 10. Perzentil (auf 5 Minuten gerundet, mindestens 5), „sz“ restliche Stundenzeit sperrt nur, wenn eine Zeit genannt ist (sonst
// nimmt die App 45 Minuten an).
// H1 (lokaler Messpatch): „st<n>“ angenommene Stundenlänge ohne Zeitangabe n Minuten (sonst 45), „stauto“ 45, aber 90, wenn am
// Hauptschritt die Methode mit dem höchsten Wert (ohne Zeitsperren) nicht in 45 Minuten passt; „stber“ Standard je Bildungsbereich.
// H2 (lokaler Messpatch in kontextmalus.ts): „aus:<regel>“ schaltet eine Kontextregel ab, etwa „M1+text+aus:monolith“.
const teileVariante = (v: string) => {
  const teil = v.split('+');
  const tab = teil.find((x) => x in SW_GEW) ?? null;
  const hw = teil.find((x) => /^h[\d.]+$/.test(x));
  const sf = teil.find((x) => /^sf[\d.]+$/.test(x));
  const ha = teil.find((x) => /^ha[\d.]+$/.test(x));
  const st = teil.find((x) => /^st(\d+|auto|ber)$/.test(x));
  const zeitTeile = new Set([hw, sf, ha, 'sh', 'p10', 'sz', st]);
  const regelAus = teil.filter((x) => x.startsWith('aus:')).map((x) => x.slice(4));
  const leit = teil.find((x) => !(x in SW_GEW) && x !== 'text' && !zeitTeile.has(x) && !x.startsWith('aus:')) ?? 'aus';
  return { tab, leit, text: teil.includes('text'), hinweis: hw ? Number(hw.slice(1)) : H0, schrittFaktor: sf ? Number(sf.slice(2)) : SF0,
    hauptAnteil: ha ? Number(ha.slice(2)) : 1, sperreHaupt: teil.includes('sh'), p10: teil.includes('p10'), nurMitZeit: teil.includes('sz'), stunde: st ? st.slice(2) : null, regelAus };
};
const TEXTE = new Map<string, string>();
if (LEIT?.some((v) => v.split('+').includes('text')))
  for (const t of [...(SAETZE.includes('wlo') ? ['texte-wlo'] : []), ...(SAETZE.includes('zurueck') ? [opt.zsatz === 'train' ? 'texte' : 'texte-zurueck'] : [])]) {
    const p = path.join(daten, `${t}.jsonl`);
    if (!fs.existsSync(p)) continue;
    for (const z of fs.readFileSync(p, 'utf8').split('\n')) {
      if (!z.trim()) continue;
      const d = JSON.parse(z);
      const k: string = d.kopf ?? '';
      const i = k.indexOf('Ziel (Anfrage):');
      if (i >= 0) TEXTE.set(d.fall, k.slice(i + 'Ziel (Anfrage):'.length).trim());
    }
  }
let TEXT: string | undefined;
let STUNDE_AUTO = false;
// Reihenfolge der Erzeugung, nicht des Alters; geprüft an fach-je-ablauf.jsonl. Bis 2.1.2027 waren B3 bis B7 vertauscht (H1).
const STUFE_KENNUNG: Record<string, string> = { B1: 'elementar', B2: 'primar', B3: 'erwachsenenbildung', B4: 'berufsbildung', B5: 'sek2', B6: 'sek1', B7: 'hochschule' };
// H1 „stber“ (Jan 1.1.2027): ohne Zeitangabe Schule 45 Minuten, Berufsbildung, Hochschule und Erwachsenenbildung 90.
const STANDARD_JE_BEREICH: Record<string, number> = { primar: 45, sek1: 45, sek2: 45, berufsbildung: 90, hochschule: 90, erwachsenenbildung: 90 };
const setze = (v: string, fall?: string) => {
  if (LEIT) {
    const { tab, leit, text, hinweis, schrittFaktor, hauptAnteil, sperreHaupt, p10, nurMitZeit, stunde, regelAus } = teileVariante(v);
    (globalThis as any).__fmtRegelAus = regelAus.length ? new Set(regelAus) : undefined;
    STUNDE_AUTO = stunde === 'auto';
    (globalThis as any).__fmtStandardMin = stunde && stunde !== 'auto' && stunde !== 'ber' ? Number(stunde) : undefined;
    (globalThis as any).__fmtStandardJe = stunde === 'ber' ? STANDARD_JE_BEREICH : undefined;
    if ('stundeNurMitZeit' in schrittwahl) (schrittwahl as any).stundeNurMitZeit = nurMitZeit;
    schrittwahl.schrittFaktor = schrittFaktor;
    if ('hauptAnteil' in schrittwahl) (schrittwahl as any).hauptAnteil = hauptAnteil;
    if ('schrittSperreHaupt' in schrittwahl) (schrittwahl as any).schrittSperreHaupt = sperreHaupt ? 'stunde' : 'immer';
    for (const b of D.bausteine) if (DM0.has(b.kennung)) b.dauerMin = p10 && P10.has(b.kennung) ? P10.get(b.kennung)! : DM0.get(b.kennung)!;
    if ('hinweisGewicht' in schrittwahl) (schrittwahl as any).hinweisGewicht = hinweis;
    schrittwahl.schrittwerte = tab != null;
    TEXT = text && fall ? TEXTE.get(fall) : undefined;
    // --text-ohne-zeit (H1): Zeitangaben aus dem Text nehmen („30 Minuten“, „Doppelstunde“), damit die App keine Zeit liest.
    if (TEXT && 'text-ohne-zeit' in opt) TEXT = TEXT.replace(/,?\s*\b\d{1,3}(?:\s*(?:-|–|bis)\s*\d{1,3})?\s*(?:Minuten|Min\.|min)\b/gi, '').replace(/,?\s*\b(?:Doppel|Einzel)stunden?\b/gi, '');
    const [art, k] = leit.split('-');
    schrittwahl.leitmethode = art as any;
    if (k) schrittwahl.leitAnzahl = Number(k);
    ZEIT = fall ? mitZeit(fall) : undefined;
    return;
  }
  if (DAUER) { ZEIT = v === 'dauer' && fall ? zeitVon(fall) : undefined; return; }
  if (ZEITFEST) { ZEIT = v === 'ohne' ? undefined : Number(v.slice(1)); return; }
  if (REGELN) {
    const m = /^S([\d.]+)/.exec(v);
    (globalThis as any).__fmtSchrittFaktor = v !== 'ohne' && m ? Number(m[1]) : undefined;
    (globalThis as any).__fmtOhneSpezial = v !== 'ohne' && v.includes('X');
    return;
  }
  if (FOLGE) { (globalThis as any).__fmtFolge = v === 'ohne' ? undefined : folgeTerm(Number(v.slice(1))); return; }
  if (v === 'ohne' || v === 'mit' || v in TAFELN) schrittwahl.phasenteil = v !== 'ohne';
  else schrittwahl.art = v as any;
};
/** Je Variante ein Matcher; bei --tafeln mit der Tabelle der Variante. */
const matcherJe = (d: FmtData) => Object.fromEntries(VARIANTEN.map((v) => {
  const tab = LEIT ? teileVariante(v).tab : null;
  const x = v in TAFELN ? { ...d, phasenteil: TAFELN[v] } : tab ? { ...d, schrittwerte: baueSchrittwerte(SW_GEW[tab], d.bausteine, d.elementwahl?.profile) } : d;
  return [v, createMatcher(x as FmtData, createValidator(x as FmtData))];
}));
const abw = opt.ab ? Number(opt.ab) : 0;
const abz = opt.abz ? Number(opt.abz) : 0;
const nz = opt.nz ? Number(opt.nz) : undefined;
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const SF0 = schrittwahl.schrittFaktor;
const H0 = Number((schrittwahl as any).hinweisGewicht ?? 0);
const P10 = new Map<string, number>(opt.p10 ? (json(String(opt.p10)).zu_hoch as any[]).map((z) => [z.methode, Math.max(5, Math.round(z.p10 / 5) * 5)]) : []);
const DM0 = new Map<string, number>(D.bausteine.filter((b) => P10.has(b.kennung)).map((b) => [b.kennung, b.dauerMin]));
const ROLLEN = new Map<string, { id: string; rolle?: string }[]>((D as any).ketten.map((k: any) => [k.id, k.schritte]));
const istGross = new Set(D.bausteine.filter((b) => ['r3', 'r4'].includes(b.reichweite) && b.eintragsart !== 'hilfe').map((b) => b.kennung));
const em = json(path.join(ROOT, 'data/elementmerkmale.json'));
const elementIds = new Set<string>(em.merkmale.map((m: any) => m.id));
const typen = fs.readFileSync(path.join(ROOT, 'packages/fmt-core/src/types.ts'), 'utf8');
const ab = typen.indexOf('export interface MatchRequest {');
const anfrageFelder = new Set([...typen.slice(ab, typen.indexOf('\n}', ab)).matchAll(/^ {2}(\w+)\??:/gm)].map((x) => x[1]));
const KONFLIKT = new Set(['begleitziel', 'komplexitaet', 'rolle']);
/** Stundenmerkmale und Felder der Wertetabellen sind Felder der Anfrage, auch wenn MatchRequest sie nicht nennt. */
const STUNDE = new Set<string>(METHODENWERTE_FELDER);
const weg = new Map<string, number>();
const zaehl = (k: string) => weg.set(k, (weg.get(k) ?? 0) + 1);

/** m (Namen der Lesungen) in Anfragefelder und Elementmerkmale teilen wie plan_faelle.py. */
function teilen(m: Record<string, string[]>) {
  const oben: Record<string, string[]> = {}, merk: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(m)) {
    if ((anfrageFelder.has(k) && !KONFLIKT.has(k)) || STUNDE.has(k) || k === 'kette' || k === 'fachbereich') oben[k] = [...v];
    if (elementIds.has(k)) merk[k] = [...v];
  }
  return { m: oben, merkmale: merk };
}

/**
 * Anfragefelder als einzelner Wert wie aus der Oberfläche: Die Stundenmerkmale zählen nur als Zeichenkette
 * (kettenwerte.ts, stundenmerkmaleGesetzt); bei mehreren Werten zählt der erste. Elementmerkmale bleiben Listen.
 */
const EINZELN = process.env.LISTEN !== 'ja';
function anfrage(c: { m: Record<string, string[]>; merkmale?: Record<string, string[]> }): MatchRequest {
  const { kette, fachbereich, ...roh } = c.m as any;
  // Fälle aus plan_faelle.py tragen die Stundenmerkmale nur unter merkmale: auch als Feld der Anfrage geben.
  for (const k of STUNDE) if (!(k in roh) && c.merkmale?.[k]?.length && k !== 'fachbereich') roh[k] = c.merkmale[k];
  const rest = EINZELN ? Object.fromEntries(Object.entries(roh).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) : roh;
  return {
    ...rest,
    ...(fachbereich && fachbereich[0] !== 'uebergreifend' ? { fachbereich: EINZELN ? fachbereich[0] : fachbereich } : {}),
    ...(kette ? { zieltyp: kette[0] } : {}),
    ...(ZEIT != null ? { zeitMin: ZEIT } : {}),
    ...(c.merkmale && Object.keys(c.merkmale).length ? { merkmale: c.merkmale } : {}),
    ...(TEXT ? { text: TEXT } : {})
  } as MatchRequest;
}

// --verbleib: für die erste Variante je Schritt der Messpunkt des lokalen Patches (globalThis.__fmtVerlust, __fmtTop) mit den
// verwendeten Methoden des Falls als Liste: Rang, Wert und Sperrgründe, wo sie Kandidat sind, sonst die Gründe, warum nicht
// (gewichte/g0_verbleib.py). Braucht den lokalen Messpatch in zuordnung.ts, der nicht zur App gehört.
const VERBLEIB = 'verbleib' in opt;
let VERB_ZIELE: string[] | null = null;
/** Plant; lehnt die App einen Wert ab, wird er entfernt (im Fall selbst, gilt dann für alle Varianten). */
function planen(m: any, c: { m: Record<string, string[]>; merkmale: Record<string, string[]> }) {
  const G = globalThis as any;
  for (let i = 0; i < 30; i++) {
    try {
      const spur: any[] = [];
      if (VERB_ZIELE) { G.__fmtVerlust = (x: any) => spur.push(x); G.__fmtTop = 1; G.__fmtZiel = new Set(VERB_ZIELE); G.__fmtTopListe = VERB_ZIELE.map((k) => ({ k, w: null })); }
      const t0 = performance.now();
      let r: any;
      let auto90 = false;
      try {
        if (STUNDE_AUTO) { G.__fmtStandardMin = 45; G.__fmtAutoSpur = { zuLang: false }; }
        r = m.zuordnen(anfrage(c));
        if (STUNDE_AUTO && G.__fmtAutoSpur.zuLang) { auto90 = true; G.__fmtAutoSpur = undefined; G.__fmtStandardMin = 90; r = m.zuordnen(anfrage(c)); }
      } finally { G.__fmtVerlust = G.__fmtTop = G.__fmtZiel = G.__fmtTopListe = G.__fmtAutoSpur = undefined; if (STUNDE_AUTO) G.__fmtStandardMin = undefined; }
      const ms = performance.now() - t0;
      const teile = (r.arrangement?.ablauf?.teile || []).filter((t: any) => t.baustein);
      const kette = ROLLEN.get(r.kette?.id ?? r.arrangement?.kette);
      const rollen: Record<string, number> = {};
      for (const t of teile) {
        const i = kette ? kette.findIndex((x) => x.id === t.kettenschritt) : -1;
        const ro = i < 0 ? 'zusatz' : kette![i].rolle === 'rand' ? (i === 0 ? 'einstieg' : 'abschluss') : kette![i].rolle ?? 'ohne';
        rollen[ro] = (rollen[ro] ?? 0) + (Number(t.dauerMin) || 0);
      }
      // FMT_MESS_BAUM=1: verschachtelte Teile (Großformen und ihre Plätze) als Baum mitschreiben.
      const knoten = (t: any): any => t.baustein && !t.ablauf && !t.teile ? t.baustein
        : { ...Object.fromEntries(Object.entries(t).filter(([, v]) => typeof v === 'string')), teile: (t.ablauf?.teile ?? t.teile ?? []).map(knoten) };
      return {
        ...(STUNDE_AUTO ? { auto90 } : {}),
        ...(VERB_ZIELE ? { verbleib: { ziele: VERB_ZIELE, schrittplan: (r.schritte || []).map((x: any) => [x.schritt, x.baustein]), schrittspur: spur } } : {}),
        ...(process.env.FMT_MESS_BAUM ? { baum: (r.arrangement?.ablauf?.teile || []).map(knoten) } : {}),
        plan: teile.map((t: any) => t.baustein as string),
        minuten: teile.reduce((s: number, t: any) => s + (Number(t.dauer ?? t.minuten ?? t.dauerMin) || 0), 0),
        // FMT_MESS_SCHRITTE=1: Schritte des Plans mit Aufgabe und Minuten (für die volle Beurteilung, leitmethode/l3_*.py).
        ...(process.env.FMT_MESS_SCHRITTE ? { kette: r.kette?.id ?? null, schrittliste: (r.schritte || []).map((x: any) => {
          const k = kette?.find((y: any) => y.id === x.schritt) as any;
          return { schritt: x.schritt, label: x.label, ziel: x.ziel, baustein: x.baustein, rolle: k?.rolle ?? null, funktion: k?.funktion ?? [],
            minuten: teile.filter((t: any) => t.kettenschritt === x.schritt).reduce((q: number, t: any) => q + (Number(t.dauerMin) || 0), 0) };
        }) } : {}),
        // FMT_MESS_WK=1: Art jedes Teils im Plan (Wiederkehr außerhalb des Budgets mit „*“), zur Prüfung der Minuten und Maße.
        ...(process.env.FMT_MESS_WK ? { typen: teile.map((t: any) => `${t.typ}${t.ausserhalbBudget ? '*' : ''}${t.kettenschritt ? '' : '+'}`),
          wk_min: teile.map((t: any) => Number(t.dauerMin) || 0) } : {}),
        ...(LEIT ? { wk: teile.map((t: any) => Boolean(t.ausserhalbBudget)), kid: r.kette?.id ?? r.arrangement?.kette ?? null, mit_text: TEXT != null, zeitAnnahme: (r.annahmen || []).find((x: string) => /Zeitangabe/.test(x)) ?? null, rollen, ms: Math.round(ms), meldungen: r.pruefung?.meldungen?.length ?? 0, befunde: r.ablaufBefunde?.length ?? 0,
          gueltig: r.pruefung?.gueltig ?? null, offen: (r.offen || []).length } : {})
      };
    } catch (e: any) {
      const x = /Feld „([^“]+)“: unbekannter Wert „([^“]+)“/.exec(String(e?.message));
      const y = /Feld „merkmale“: unbekanntes Merkmal „([^“]+)“/.exec(String(e?.message));
      if (y) { delete c.merkmale[y[1]]; zaehl(`nicht übergeben: merkmale.${y[1]}`); continue; }
      if (!x) throw e;
      let [, feld, wert] = x;
      const teil = feld.startsWith('merkmale.') ? c.merkmale : c.m;
      if (feld.startsWith('merkmale.')) feld = feld.slice(9);
      if (!teil[feld]?.includes(wert)) {
        const namen = Object.keys(teil).filter((k) => teil[k].includes(wert));
        if (namen.length !== 1) throw e;
        feld = namen[0];
      }
      teil[feld] = teil[feld].filter((w) => w !== wert);
      if (!teil[feld].length) delete teil[feld];
      zaehl(`abgelehnt: ${feld}=${wert}`);
    }
  }
  throw new Error('zu viele abgelehnte Werte');
}

const out = fs.createWriteStream(aus);
const schreib = (x: unknown) => out.write(JSON.stringify(x) + '\n');
const n = opt.n ? Number(opt.n) : Infinity;
// --faelle=<auswahl.json> ({wlo: [...], zurueck: [...]}): nur diese Fälle (leitmethode/l3_auswahl.py).
const NUR: Record<string, Set<string>> | null = opt.faelle ? Object.fromEntries(Object.entries(json(String(opt.faelle))).map(([k, v]) => [k, new Set(v as string[])])) : null;

if (SAETZE.includes('wlo')) {
  const urteil = new Map<string, Record<string, number>>(
    zeilen(path.join(daten, 'urteile-wlo.jsonl')).map((d) => [d.fall, Object.fromEntries(Object.entries(d.phasen[0].u).map(([k, v]) => [k, Number(v)]))])
  );
  const d2 = new Set(zeilen(path.join(daten, 'faelle-wlo.jsonl')).filter((d) => d.d2).map((d) => d.fall));
  for (let f = 0; f < 5; f++) {
    const elementwahl = elementwahlAus(em, json(path.join(ordner, `elementgewichte-${f}.json`)));
    const d = { ...D, methodenwerte: { merkmalFaktoren: D.methodenwerte?.merkmalFaktoren, ...json(path.join(ordner, `werte-${f}.json`)) }, elementwahl };
    const M = matcherJe(d);
    for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`)).slice(abw, abw + n)) {
      if (DAUER && zeitVon(c.fall) == null) continue;
      if (NUR && !NUR.wlo?.has(c.fall)) continue;
      const ms = (c.methoden as string[]).filter((k) => !istGross.has(k));
      for (const v of VARIANTEN) {
        setze(v, c.fall);
        VERB_ZIELE = VERBLEIB && v === VARIANTEN[0] ? ms : null;
        const { plan, minuten, baum, wk, ...mehr } = planen(M[v], c) as any;
        const u = urteil.get(c.fall) ?? {};
        const beurteilt = plan.filter((k) => k in u);
        // Neue Zählweise (2027-01-01): Wiederkehr außerhalb des Budgets ist kein Planschritt; die alte steht in den Feldern oben.
        const pn: string[] = wk ? plan.filter((_: string, i: number) => !wk[i]) : plan;
        const bn = pn.filter((k) => k in u);
        const neu = { plan: pn, schritte: pn.length, im_plan: ms.filter((k) => pn.includes(k)).length, beurteilt: bn.length, gut: bn.filter((k) => u[k] === 2).length };
        schreib({ satz: 'wlo', fall: c.fall, gruppe: c.gruppe, d2: d2.has(c.fall), v, plan, minuten, ...(baum ? { baum } : {}), ...(DAUER ? { zeit: zeitVon(c.fall) } : {}), ...(LEIT ? { zeit: mitZeit(c.fall) ?? null, ...mehr } : {}), schritte: plan.length,
          einzel: ms.length, im_plan: ms.filter((k) => plan.includes(k)).length,
          beurteilt: beurteilt.length, gut: beurteilt.filter((k) => u[k] === 2).length, ...(LEIT ? { neu } : {}) });
      }
    }
    console.log('WLO Falte', f, 'fertig');
  }
}

if (SAETZE.includes('zurueck')) {
  const M = matcherJe(D);
  const urteil = new Map<string, Record<string, number>>();
  // --zsatz=train: Trainingsabläufe (faelle.jsonl, urteile.jsonl) statt der zurückgehaltenen, etwa zur Wahl eines Gewichts.
  const zs = opt.zsatz === 'train' ? '' : '-zurueck';
  for (const d of zeilen(path.join(daten, `urteile${zs}.jsonl`))) {
    const u: Record<string, number> = {};
    for (const p of d.phasen) for (const [k, x] of Object.entries(p.u)) u[k] = Math.max(u[k] ?? 0, Number(x));
    urteil.set(d.fall, u);
  }
  let i = 0;
  // --train=<stichprobe.json>: genau diese Fälle (mit --zsatz=train, etwa die 2.000 zufälligen mit Seed 42).
  const alleZ = zeilen(path.join(daten, `faelle${zs}.jsonl`));
  const wahlZ = opt.train ? (() => { const je = new Map(alleZ.map((f) => [f.fall, f])); return (json(String(opt.train)) as string[]).map((k) => je.get(k)); })() : alleZ;
  for (const f of wahlZ.slice(abz, abz + (nz ?? n))) {
    if (DAUER && zeitVon(f.fall) == null) continue;
    if (NUR && !NUR.zurueck?.has(f.fall)) continue;
    const c = teilen(f.m);
    // --stufe-kennung (H1): Stufe der Trainingsabläufe aus der Kennung als Anfragefeld (sonst kennt die App sie nicht).
    if ('stufe-kennung' in opt) { const st = STUFE_KENNUNG[String(f.fall).split('-')[1]]; if (st) c.m.bildungsstufe = [st]; }
    const verwendet = new Set<string>(f.verwendet ?? []);
    for (const v of VARIANTEN) {
      setze(v, f.fall);
      VERB_ZIELE = VERBLEIB && v === VARIANTEN[0] ? [...verwendet].filter((k) => !istGross.has(k)) : null;
      const { plan, minuten, baum, wk, ...mehr } = planen(M[v], c) as any;
      const u = urteil.get(f.fall) ?? {};
      const beurteilt = plan.filter((k) => k in u);
      const pn: string[] = wk ? plan.filter((_: string, i: number) => !wk[i]) : plan;
      const bn = pn.filter((k) => k in u);
      const neu = { plan: pn, schritte: pn.length, im_ablauf: pn.filter((k) => verwendet.has(k)).length, beurteilt: bn.length, gut: bn.filter((k) => u[k] === 2).length };
      schreib({ satz: 'zurueck', fall: f.fall, gruppe: f.fall, v, plan, minuten, ...(baum ? { baum } : {}), ...(DAUER ? { zeit: zeitVon(f.fall) } : {}), ...(LEIT ? { zeit: mitZeit(f.fall) ?? null, ...mehr } : {}),
        schritte: plan.length, im_ablauf: plan.filter((k) => verwendet.has(k)).length,
        beurteilt: beurteilt.length, gut: beurteilt.filter((k) => u[k] === 2).length, ...(LEIT ? { neu } : {}) });
    }
    if (++i % 1000 === 0) console.log('zurückgehalten', i);
  }
}
out.end();
fs.writeFileSync(aus.replace(/\.jsonl$/, '-entfernt.json'), JSON.stringify(Object.fromEntries(weg), null, 1) + '\n');
console.log('fertig', JSON.stringify(Object.fromEntries(weg)));
