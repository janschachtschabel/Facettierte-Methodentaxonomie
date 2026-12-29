/**
 * Hilfen nach den Merkmalen der Stunde (evaluation/merkmale-texte/HILFEN.md): Für jeden Text liest die App die Teilgruppe aus dem Text
 * (detectMatrixTraitsFromText) und nennt die ersten drei Hilfen der Matrix, einmal ohne und einmal mit der Passung der Hilfen zu den
 * gelesenen Merkmalen (Stundenleser). Wo sich die drei unterscheiden, entsteht ein Paar für das blinde Urteil, in zufälliger Reihenfolge.
 *
 *   npx tsx scripts/differenzierung/hilfen_paare.mts <texte.jsonl {fall,text}> <geistbert.jsonl> <paare.jsonl> <zusammenfassung.json>
 *
 * paare.jsonl enthält die Fallkennung, keine Texte; es bleibt trotzdem auf dem Rechner der Messung (zusammen mit den Texten urteilen).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const ANZAHL = 3;

/** Unterscheiden sich die ersten Hilfen? Reihenfolge innerhalb der ersten zählt nicht. */
export function verschieden(ohne: string[], mit: string[], n = ANZAHL): boolean {
  const a = new Set(ohne.slice(0, n));
  const b = mit.slice(0, n);
  return b.length !== a.size || b.some((x) => !a.has(x));
}

/** Reihenfolge A/B je Fall fest aus der Kennung, damit die Paare sich wiederholen lassen. */
export function mitZuerst(fall: string): boolean {
  return crypto.createHash('sha256').update(`hilfen|${fall}`).digest()[0] % 2 === 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [texte, gbDatei, paareDatei, aus] = process.argv.slice(2);
  const core = await import(pathToFileURL(path.join(ROOT, 'packages/fmt-core/src/index.ts')).href);
  const eg = await import(pathToFileURL(path.join(ROOT, 'packages/fmt-core/src/elementgewichte.ts')).href);
  const lese = (p: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', p), 'utf8'));
  const ew = eg.elementwahlAus(lese('elementmerkmale.json'), lese('elementgewichte.json'));
  const jsonl = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
  const gb = new Map(
    jsonl(gbDatei).map((d) => [d.fall, Object.fromEntries(Object.entries(d).filter(([k]) => k !== 'fall').map(([k, v]: [string, any]) => [k, Object.fromEntries(v.top3)]))])
  );
  const faelle = jsonl(texte).filter((d) => gb.has(d.fall));
  let mitGruppe = 0;
  const paare: unknown[] = [];
  for (const d of faelle) {
    const werte = core.detectMatrixTraitsFromText(d.text).selectedValues;
    if (!Object.keys(werte).length) continue;
    mitGruppe++;
    const name = (r: { id: string; name: string }) => ({ id: r.id, name: r.name });
    const ohne = core.scoreDifferentiationMatrix({ selectedValues: werte, limit: 12 }).topRecommendations.map(name);
    const passung = eg.hilfePassung(ew, eg.stundenwerte({}, gb.get(d.fall)));
    const mit = core.scoreDifferentiationMatrix({ selectedValues: werte, limit: 12, passung }).topRecommendations.map(name);
    if (!verschieden(ohne.map((x: any) => x.id), mit.map((x: any) => x.id))) continue;
    const zuerst = mitZuerst(d.fall);
    paare.push({ fall: d.fall, teilgruppe: werte, A: (zuerst ? mit : ohne).slice(0, ANZAHL), B: (zuerst ? ohne : mit).slice(0, ANZAHL), mit_ist: zuerst ? 'A' : 'B' });
  }
  fs.writeFileSync(paareDatei, paare.map((p) => JSON.stringify(p)).join('\n') + (paare.length ? '\n' : ''));
  const hash = (p: string) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  const z = { stand: '2026-12-29', faelle: faelle.length, mit_teilgruppe: mitGruppe, anders: paare.length, anzahl: ANZAHL, pruefsummen: { texte: hash(texte), geistbert: hash(gbDatei) } };
  fs.writeFileSync(aus, JSON.stringify(z, null, 1) + '\n');
  console.log(z);
}
