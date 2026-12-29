/**
 * Binnendifferenzierung: Wie gut liest die App die sechs Merkmale (Messplan evaluation/merkmale-texte/BINNENDIFFERENZIERUNG.md)?
 * Verglichen werden die Regeln im Text allein (leseDifferenzierung ohne Lesung) und Regeln plus Stundenleser, gegen die Lesung
 * durch Sonnet in Werten der App. Nur Zahlen gehen in die Ausgabe.
 *
 *   npx tsx scripts/differenzierung/lesen_messen.mts <texte.jsonl {fall,text}> <geistbert.jsonl> <etiketten.jsonl {fall,m}> <ausgabe.json>
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const FORM: Record<string, string> = { niveaus: 'niveaus', hilfen: 'hilfen', umfang: 'umfang', zeit: 'zeit', sprache: 'sprachhilfen', gruppen: 'gruppen', lernweg: 'wahl', zugang: 'material' };
const DIM: Record<string, string> = {
  grundlagen: 'vorwissen', leistung: 'leistung', unterforderung: 'leistung', 'tempo-langsam': 'tempo', 'tempo-schnell': 'tempo', 'deutsch-gering': 'sprache',
  fachsprache: 'sprache', lesen: 'lesen', selbststaendigkeit: 'selbststaendigkeit', konzentration: 'selbststaendigkeit', motivation: 'motivation', interesse: 'interesse', alter: 'alter'
};
export const FELDER = ['formen', 'spannweite', 'dimensionen', 'ziel', 'steuerung', 'grundlage'] as const;
type Werte = Partial<Record<(typeof FELDER)[number], string[]>>;

const liste = (v: unknown): string[] => (Array.isArray(v) ? (Array.isArray(v[0]) ? v[0] : v.length ? [v[0]] : []) : []).filter((x: unknown) => typeof x === 'string' && x !== 'keine-angabe');

/** Etiketten der sechs Merkmale (Lesung, {merkmal: [wert oder [werte], sicherheit]}) in Werten der App. */
export function alsAppWerte(m: Record<string, unknown>): Required<Werte> {
  const u = liste(m.unterschied);
  const het = liste(m.heterogenitaet)[0];
  const dims = [...new Set(u.map((w) => DIM[w]).filter(Boolean))];
  return {
    formen: [...new Set(liste(m.differenzierungsart).map((w) => FORM[w]).filter(Boolean))],
    spannweite: u.length || het === 'verschieden' ? ['verschieden'] : het === 'aehnlich' ? ['aehnlich'] : [],
    dimensionen: dims,
    steuerung: liste(m.zuweisung).filter((w) => w === 'lehrkraft' || w === 'lernende').slice(0, 1),
    ziel: liste(m.zielstruktur).slice(0, 1),
    grundlage: liste(m.lernstandskenntnis).slice(0, 1)
  };
}

/** Je Feld: behauptete Werte, davon bestätigt, Etiketten, davon gefunden. */
export function zaehle(paare: Array<{ gold: Werte; lesung: Werte }>): Record<string, { behauptet: number; bestaetigt: number; etiketten: number; gefunden: number }> {
  const out: Record<string, { behauptet: number; bestaetigt: number; etiketten: number; gefunden: number }> = {};
  for (const { gold, lesung } of paare) {
    for (const f of FELDER) {
      const g = new Set(gold[f] ?? []);
      const l = new Set(lesung[f] ?? []);
      if (!g.size && !l.size && !(f in gold) && !(f in lesung)) continue;
      const z = (out[f] ??= { behauptet: 0, bestaetigt: 0, etiketten: 0, gefunden: 0 });
      const treffer = [...l].filter((x) => g.has(x)).length;
      z.behauptet += l.size;
      z.bestaetigt += treffer;
      z.etiketten += g.size;
      z.gefunden += treffer;
    }
  }
  return out;
}

const ausAngaben = (a: any): Required<Werte> => ({
  formen: a.formen.map((f: any) => f.id),
  spannweite: a.spannweite ? [a.spannweite.wert] : [],
  dimensionen: a.spannweite?.dimensionen ?? [],
  steuerung: a.steuerung ? [a.steuerung.wert] : [],
  ziel: a.ziel ? [a.ziel.wert] : [],
  grundlage: a.grundlage ? [a.grundlage.wert] : []
});

const prozent = (a: number, b: number) => (b ? Math.round((1000 * a) / b) / 10 : null);

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [texte, gbDatei, etiketten, aus] = process.argv.slice(2);
  const { leseDifferenzierung } = await import(pathToFileURL(path.join(ROOT, 'packages/fmt-core/src/lerngruppe.ts')).href);
  const jsonl = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
  const gold = new Map(jsonl(etiketten).map((d) => [d.fall, alsAppWerte(d.m)]));
  const gb = new Map(
    jsonl(gbDatei).map((d) => [d.fall, Object.fromEntries(Object.entries(d).filter(([k]) => k !== 'fall').map(([k, v]: [string, any]) => [k, Object.fromEntries(v.top3)]))])
  );
  const faelle = jsonl(texte).filter((d) => gold.has(d.fall) && gb.has(d.fall));
  const varianten: Record<string, (d: any) => Werte> = {
    'Regeln im Text': (d) => ausAngaben(leseDifferenzierung(d.text)),
    'Regeln und Stundenleser': (d) => ausAngaben(leseDifferenzierung(d.text, gb.get(d.fall))),
    'Stundenleser allein': (d) => ausAngaben(leseDifferenzierung('', gb.get(d.fall)))
  };
  const ergebnis: Record<string, any> = {};
  for (const [name, lies] of Object.entries(varianten)) {
    const z = zaehle(faelle.map((d) => ({ gold: gold.get(d.fall)!, lesung: lies(d) })));
    ergebnis[name] = Object.fromEntries(
      Object.entries(z).map(([f, x]) => [f, { ...x, bestaetigt_prozent: prozent(x.bestaetigt, x.behauptet), gefunden_prozent: prozent(x.gefunden, x.etiketten) }])
    );
  }
  const hash = (p: string) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  fs.writeFileSync(
    aus,
    JSON.stringify({ stand: '2026-12-29', faelle: faelle.length, pruefsummen: { texte: hash(texte), geistbert: hash(gbDatei), etiketten: hash(etiketten) }, varianten: ergebnis }, null, 1) + '\n'
  );
  for (const [n, e] of Object.entries(ergebnis)) {
    console.log(n);
    for (const [f, x] of Object.entries<any>(e)) console.log(`  ${f.padEnd(12)} behauptet ${x.behauptet}, bestätigt ${x.bestaetigt_prozent} %, gefunden ${x.gefunden} von ${x.etiketten} (${x.gefunden_prozent} %)`);
  }
}
