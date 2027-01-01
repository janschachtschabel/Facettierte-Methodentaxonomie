/**
 * M1b′: Dauer der WLO-Messfälle mit dem Zeitleser der App (matcher.lesen, Feld zeitMin) aus dem Kopf der offenen Fälle.
 * Gelesen wird nur das letzte Feld des Kopfs, „Ziel (Anfrage): …“, die Anfrage in Worten einer Lehrkraft: die Felder davor
 * sind Metadaten, „Dauer: …“ ist aus eingabe.dauer_min gebaut (die Prüfung an den 30 Fällen wäre sonst zirkulär). Nur Fälle mit teil = offen (auswertung-auswahl.csv), die Sperrliste vor dem Parsen.
 * Ausgabe (privat): je Fall zeitMin, Beleg des Lesers und 80 Zeichen davor, zur Prüfung auf Phasenminuten.
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/dauer/dauer_leser.mts <falten-a2> <texte-wlo.jsonl> <aus.jsonl>
 *   npx tsx scripts/methodenwahl/schrittwahl/dauer/dauer_leser.mts --ablaeufe <faelle.json|-> <texte.jsonl> <aus.jsonl>
 *
 * --ablaeufe: synthetische Abläufe (texte.jsonl, texte-zurueck.jsonl); gelesen wird ebenso nur „Ziel (Anfrage)“, die
 * Kurzanfrage. Optional nur die Fälle einer Liste (JSON-Liste von Kennungen), „-“ für alle.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, type FmtData } from '../../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../../packages/fmt-core/src/load-data.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const ABL = process.argv.includes('--ablaeufe');
const [ordner, texte, aus] = process.argv.slice(2).filter((x) => x !== '--ablaeufe');
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const offen = ABL ? null : new Set(fs.readFileSync(path.join(ROOT, 'scripts/wlo-praxis/daten/auswertung-auswahl.csv'), 'utf8').split('\n').slice(1)
  .map((z) => z.split(',')).filter((s) => s[3] === 'offen').map((s) => s[0]));
const faelle = new Set<string>();
if (!ABL) for (let f = 0; f < 5; f++) for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`))) faelle.add(c.fall);
else if (ordner !== '-') for (const k of JSON.parse(fs.readFileSync(ordner, 'utf8'))) faelle.add(k);
const D = loadFmtData(path.join(ROOT, 'data')) as FmtData;
const m = createMatcher(D, createValidator(D));
const out: string[] = [];
for (const z of fs.readFileSync(texte, 'utf8').split('\n')) {
  if (!z.trim()) continue;
  const fall = /"fall":\s*"([^"]+)"/.exec(z)?.[1];
  if (!fall || (!ABL && (!faelle.has(fall) || !offen!.has(fall))) || (ABL && faelle.size && !faelle.has(fall))) continue;
  const voll = String(JSON.parse(z).kopf || ''), ab = voll.indexOf('Ziel (Anfrage):');
  const kopf = ab >= 0 ? voll.slice(ab + 'Ziel (Anfrage):'.length) : '';
  const r = m.lesen(kopf);
  const e = r.erkannt.find((x) => x.feld === 'zeitMin');
  const k = kopf.toLowerCase(), i = e ? k.search(new RegExp('\\b' + String(e.beleg).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))) : -1;
  out.push(JSON.stringify({ fall, zeit: r.kriterien.zeitMin ?? null, beleg: e?.beleg ?? null, davor: i >= 0 ? k.slice(Math.max(0, i - 80), i) : null }));
}
fs.writeFileSync(aus, out.join('\n') + '\n');
console.log('Fälle', out.length, 'mit zeitMin', out.filter((x) => JSON.parse(x).zeit != null).length);
