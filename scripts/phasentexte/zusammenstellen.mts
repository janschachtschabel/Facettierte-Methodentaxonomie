/**
 * Schritt 3: verbindet Pläne und WLO-Treffer zu einer Zeile je Phase mit der Eingabe des Modells; Zieltexte fehlen noch.
 *
 *   npx tsx scripts/phasentexte/zusammenstellen.mts <plaene.jsonl> <treffer.jsonl> <phasen.jsonl>
 */
import fs from 'node:fs';
import { normalizeWloNodes } from '../../apps/server/src/routes/oer.js';
import { eingabeText, materialJePhase, type Phase, type Rahmen, type Treffer } from './bausteine.mjs';

const [einPlaene, einTreffer, aus] = process.argv.slice(2);
const zeilen = (p: string): any[] => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const treffer = new Map<string, Treffer[]>(zeilen(einTreffer).map((d) => [d.suche, normalizeWloNodes(d.nodes)]));
const plaene: Array<Rahmen & { fall: string; bereich: string; kette: string | null; begriffe: string[]; suche: string | null; phasen: Phase[] }> = zeilen(einPlaene);

const o = fs.openSync(aus, 'w');
const zahl = { ablaeufe: plaene.length, ohneTreffer: 0, phasen: 0, bedarf: 0, material1: 0, material2: 0, trefferDatei: treffer.size };
const laengen: number[] = [];
for (const p of plaene) {
  const liste = (p.suche && treffer.get(p.suche)) || [];
  if (p.suche && !liste.length) zahl.ohneTreffer++;
  const material = materialJePhase(p.phasen, liste, p.begriffe);
  p.phasen.forEach((ph, i) => {
    const m = material[i].map(({ id, titel, beschreibung, inhaltstyp, wwwurl, lizenz }) => ({ id, titel, beschreibung, inhaltstyp, wwwurl, lizenz }));
    const eingabe = eingabeText(p, p.phasen, i, material[i]);
    laengen.push(eingabe.length);
    zahl.phasen++;
    if (ph.brauchtThemenmaterial) zahl.bedarf++;
    if (m.length === 1) zahl.material1++;
    if (m.length === 2) zahl.material2++;
    fs.writeSync(o, JSON.stringify({ id: `${p.fall}-${ph.nr}`, fall: p.fall, bereich: p.bereich, fach: p.fach, kette: p.kette, methode: ph.kennung, dauerMin: ph.dauerMin, brauchtThemenmaterial: ph.brauchtThemenmaterial, material: m, eingabe }) + '\n');
  });
}
laengen.sort((a, b) => a - b);
const q = (x: number) => laengen[Math.floor((laengen.length - 1) * x)];
console.log(JSON.stringify({ ...zahl, zeichen: { median: q(0.5), p95: q(0.95), max: q(1) } }));
