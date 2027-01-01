/**
 * M1a: Trägt die Anfrage der Messung (messen.mts, verlust.mts) eine Zeitangabe? Zählt je Satz die Fälle mit zeitMin in der
 * gebauten Anfrage und die Felder der Lesungen, die nach Zeit aussehen. Liest nur Kennungen und Merkmale, keine Texte.
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/dauer/anfrage_zeit.mts <falten-a2> <daten>
 */
import fs from 'node:fs';
import path from 'node:path';
const { teilen, anfrage } = await import('../messen_teile.mts');
const zeilen = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const [ordner, daten] = process.argv.slice(2);
const ZEITIG = /zeit|dauer|minut|granular/i;
const erg: Record<string, any> = {};
const zaehle = (satz: string, c: any) => {
  const e = (erg[satz] ??= { faelle: 0, mit_zeitMin: 0, felder: {} as Record<string, number> });
  e.faelle++;
  if ((anfrage(c) as any).zeitMin != null) e.mit_zeitMin++;
  for (const k of [...Object.keys(c.m), ...Object.keys(c.merkmale ?? {})]) if (ZEITIG.test(k)) e.felder[k] = (e.felder[k] ?? 0) + 1;
};
const d2 = new Set(zeilen(path.join(daten, 'faelle-wlo.jsonl')).filter((d) => d.d2).map((d) => d.fall));
for (let f = 0; f < 5; f++) for (const c of zeilen(path.join(ordner, `faelle-${f}.jsonl`))) { zaehle('wlo', c); if (d2.has(c.fall)) zaehle('d2', c); }
for (const f of zeilen(path.join(daten, 'faelle-zurueck.jsonl'))) zaehle('zurueck', teilen(f.m));
for (const f of zeilen(path.join(daten, 'faelle.jsonl')).slice(0, 2000)) zaehle('train-2000', teilen(f.m));
console.log(JSON.stringify(erg, null, 1));
