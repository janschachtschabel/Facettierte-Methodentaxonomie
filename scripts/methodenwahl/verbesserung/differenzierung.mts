/**
 * D des Messplans evaluation/methodenwahl/verbesserung/PLAN.md: Erkennt die App Merkmale der Binnendifferenzierung direkt aus der Eingabe?
 * Je Text: Regeln allein (wie die Weboberfläche heute: leseDifferenzierung, frageNachUnterschied, wunschAusText ohne Lesung,
 * teilgruppenAusText) und Regeln mit dem Etikett als fehlerfreier Lesung (was ein Stundenleser liefern könnte). Nur Zählungen.
 *
 *   npx tsx scripts/methodenwahl/verbesserung/differenzierung.mts <ausgabe.json> <name>=<texte.jsonl>|<etiketten.jsonl> ...
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const core = (p: string) => import(pathToFileURL(path.join(ROOT, 'packages/fmt-core/src', p)).href);
const { leseDifferenzierung } = await core('lerngruppe.ts');
const { frageNachUnterschied, teilgruppenAusText } = await core('adaptScenario.ts');
const { wunschAusText } = await core('wuensche.ts');
const { alsAppWerte, zaehle, FELDER } = await import(pathToFileURL(path.join(ROOT, 'scripts/differenzierung/lesen_messen.mts')).href);

const KOEPFE = ['differenzierungsart', 'heterogenitaet', 'unterschied', 'zielstruktur', 'zuweisung', 'lernstandskenntnis'];
const jsonl = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const hash = (p: string) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const prozent = (a: number, b: number) => (b ? Math.round((1000 * a) / b) / 10 : null);

/** Etikett {kopf: [wert oder [werte], sicherheit]} als Lesung {kopf: {wert: 1}}. */
function alsLesung(m: Record<string, any>): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const k of KOEPFE) {
    const v = m[k];
    if (!Array.isArray(v)) continue;
    const werte: string[] = Array.isArray(v[0]) ? v[0] : [v[0]];
    const w = werte.filter((x) => typeof x === 'string' && x !== 'keine-angabe');
    if (w.length) out[k] = Object.fromEntries(w.map((x) => [x, 1]));
  }
  return out;
}

const angabenWerte = (a: any) => ({
  formen: a.formen.map((f: any) => f.id),
  spannweite: a.spannweite ? [a.spannweite.wert] : [],
  dimensionen: a.spannweite?.dimensionen ?? [],
  steuerung: a.steuerung ? [a.steuerung.wert] : [],
  ziel: a.ziel ? [a.ziel.wert] : [],
  grundlage: a.grundlage ? [a.grundlage.wert] : []
});

const [aus, ...saetze] = process.argv.slice(2);
const ergebnis: Record<string, any> = {};
const pruefsummen: Record<string, any> = {};
for (const s of saetze) {
  const [name, dateien] = s.split('=');
  const [texteDatei, etikettDatei] = dateien.split('|');
  pruefsummen[name] = { texte: hash(texteDatei), etiketten: hash(etikettDatei) };
  const etikett = new Map(jsonl(etikettDatei).map((d) => [d.fall, d.m]));
  const faelle = jsonl(texteDatei).filter((d) => etikett.has(d.fall));
  const satz: Record<string, any> = { texte: faelle.length };
  const gold = (d: any) => alsAppWerte(etikett.get(d.fall));
  const mitUnterschied = (d: any) => {
    const g = gold(d);
    return g.spannweite.includes('verschieden') || g.dimensionen.length > 0;
  };
  const mitForm = (d: any) => gold(d).formen.length > 0;
  satz.etikett = {
    unterschied: faelle.filter(mitUnterschied).length,
    art_der_differenzierung: faelle.filter(mitForm).length,
    irgendein_kopf: faelle.filter((d) => Object.keys(alsLesung(etikett.get(d.fall))).length > 0).length
  };
  const tg = new Map(faelle.map((d) => [d.fall, teilgruppenAusText(d.text).length]));
  for (const [variante, lesung] of [
    ['Regeln allein (Weboberfläche heute)', (_: any) => undefined],
    ['Regeln und Etikett als Lesung', (d: any) => alsLesung(etikett.get(d.fall))]
  ] as const) {
    const z = zaehle(faelle.map((d) => ({ gold: gold(d), lesung: angabenWerte(leseDifferenzierung(d.text, lesung(d))) })));
    const felder = Object.fromEntries(
      FELDER.filter((f: string) => z[f]).map((f: string) => [f, { ...z[f], bestaetigt_prozent: prozent(z[f].bestaetigt, z[f].behauptet), gefunden_prozent: prozent(z[f].gefunden, z[f].etiketten) }])
    );
    const u = faelle.filter(mitUnterschied);
    const frage = new Map(u.map((d) => [d.fall, frageNachUnterschied(d.text, lesung(d))]));
    const wunschForm = faelle.filter(mitForm);
    const wunsch = wunschForm.filter((d) => (wunschAusText(d.text, lesung(d))?.gewuenscht.length ?? 0) > 0).length;
    const teil = u.filter((d) => tg.get(d.fall)! > 0).length;
    const nurFrage = u.filter((d) => tg.get(d.fall) === 0 && frage.get(d.fall)).length;
    satz[variante] = {
      felder,
      bei_etikett_unterschied: {
        texte: u.length,
        teilgruppe_erkannt: teil,
        rueckfrage_ohne_teilgruppe: nurFrage,
        nichts: u.length - teil - nurFrage,
        prozent: { teilgruppe: prozent(teil, u.length), rueckfrage: prozent(nurFrage, u.length), nichts: prozent(u.length - teil - nurFrage, u.length) }
      },
      bei_etikett_art: { texte: wunschForm.length, wunsch_erkannt: wunsch, prozent: prozent(wunsch, wunschForm.length) }
    };
  }
  satz.teilgruppe_ohne_etikett_unterschied = faelle.filter((d) => !mitUnterschied(d) && tg.get(d.fall)! > 0).length;
  ergebnis[name] = satz;
}
fs.writeFileSync(aus, JSON.stringify({ stand: '2026-12-31', messplan: 'evaluation/methodenwahl/verbesserung/PLAN.md (D)', pruefsummen, saetze: ergebnis }, null, 1) + '\n');
console.log(JSON.stringify(ergebnis, null, 1));
