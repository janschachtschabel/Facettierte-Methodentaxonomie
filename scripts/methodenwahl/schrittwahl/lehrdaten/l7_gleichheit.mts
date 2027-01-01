/**
 * Gleichheit Kern gegen Nachbau (L7): pruefwerte.json (l7_pruefwerte.py) gegen schrittwert() aus dem Kern mit der gebauten
 * Tabelle (baueSchrittwerte), dazu die Ordnung der freien Kandidaten im echten Plan mit FMT_SCHRITTWERTE=an.
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/lehrdaten/l7_gleichheit.mts <pruefwerte.json> <variante>=<gewichte.json> [...]
 *
 * 1. Wert: schrittwert(Tabelle, Zeilen aus pruefwerte, Kennung, Stundenwert, Phasenwert) gegen wert_<variante>.
 * 2. Plan: dieselbe Anfrage mit der Tabelle im Kern; die Ordnung der freien Kandidaten am Schritt (Messpunkt __fmtLehr,
 *    lokaler Patch) gegen frei_nach_neu der Prüfwerte.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator } from '../../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../../packages/fmt-core/src/load-data.js';
import { schrittwahl } from '../../../../packages/fmt-core/src/zuordnung.js';
import { baueSchrittwerte, schrittwert, type Zeile } from '../../../../packages/fmt-core/src/schrittwerte.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const [pruefDatei, ...tabs] = process.argv.slice(2);
const P = JSON.parse(fs.readFileSync(pruefDatei, 'utf8'));
const D = loadFmtData(path.join(ROOT, 'data'));
const G = globalThis as any;
let spur: any[] = [];
G.__fmtVerlust = (x: any) => spur.push(x);
G.__fmtLehr = true;
const erg: Record<string, any> = {};
for (const t of tabs) {
  const [v, datei] = t.split('=');
  const sw = baueSchrittwerte(JSON.parse(fs.readFileSync(datei, 'utf8')), D.bausteine, D.elementwahl?.profile);
  let maxAbw = 0, n = 0, unbekannt = 0;
  for (const s of P.schritte) {
    const zeilen: Zeile[] = [...s.schrittzeilen.map((x: string) => [x, 1] as Zeile), ...(v === 'T1' ? [] : s.stundenzeilen)];
    for (const k of s.kandidaten) {
      const w = schrittwert(sw, zeilen, k.kennung, k.stundenwert ?? 0, k.phasenwert);
      if (w == null) { unbekannt++; continue; }
      maxAbw = Math.max(maxAbw, Math.abs(w - k['wert_' + v]));
      n++;
    }
  }
  // Plan mit der Tabelle im Kern
  schrittwahl.schrittwerte = true;
  const m = createMatcher({ ...D, schrittwerte: sw } as any, createValidator(D));
  let gleich = 0, erster = 0, zahl = 0;
  const abw: any[] = [];
  for (const s of P.schritte) {
    spur = [];
    m.zuordnen(s.anfrage);
    const x = spur.find((y) => y.s === s.schritt && y.lehr);
    if (!x) { abw.push({ fall: s.fall, schritt: s.schritt, grund: 'Schritt nicht im Plan' }); continue; }
    const kern: string[] = x.lehr.frei_nach;
    const soll: string[] = s.frei_nach_neu[v];
    zahl++;
    if (JSON.stringify(kern) === JSON.stringify(soll)) gleich++;
    else abw.push({ fall: s.fall, schritt: s.schritt, erste_abweichung: kern.findIndex((k, i) => k !== soll[i]), kern: kern.slice(0, 5), soll: soll.slice(0, 5) });
    if (kern[0] === soll[0]) erster++;
  }
  schrittwahl.schrittwerte = false;
  erg[v] = { werte: n, unbekannt, max_abweichung: Math.round(maxAbw * 1e5) / 1e5, plan_schritte: zahl, reihenfolge_gleich: gleich, erster_gleich: erster, abweichungen: abw.slice(0, 10) };
}
console.log(JSON.stringify(erg, null, 1));
