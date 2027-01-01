/**
 * Gleichheit Kern gegen Nachbau (L7): pruefwerte.json (l7_pruefwerte.py) gegen schrittwert() aus dem Kern mit der gebauten
 * Tabelle (baueSchrittwerte), dazu die Ordnung der freien Kandidaten im echten Plan mit FMT_SCHRITTWERTE=an.
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/lehrdaten/l7_gleichheit.mts <pruefwerte.json> <kuenstlich.jsonl> <methodenmerkmale.json> <variante>=<gewichte.json> [...]
 *
 * 1. Wert: schrittwert(Tabelle, Zeilen aus pruefwerte, Kennung, Stundenwert, Phasenwert) gegen wert_<variante>.
 * 2. Plan: alle künstlichen Anfragen mit der Tabelle im Kern (Messpunkt __fmtLehr, lokaler Patch): am ersten Schritt jedes
 *    Plans die ganze Ordnung der freien Kandidaten, an allen Schritten der Wert jedes freien Kandidaten, gegen den Nachbau.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator } from '../../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../../packages/fmt-core/src/load-data.js';
import { schrittwahl } from '../../../../packages/fmt-core/src/zuordnung.js';
import { baueSchrittwerte, schrittwert, type Zeile } from '../../../../packages/fmt-core/src/schrittwerte.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const [pruefDatei, kuenstlich, MERKMALE, ...tabs] = process.argv.slice(2);
const ANFRAGEN = fs.readFileSync(kuenstlich, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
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
  // Plan mit der Tabelle im Kern: erster Schritt jedes Plans volle Ordnung der freien Kandidaten, alle Schritte gleiche
  // Werte. Der Vergleichswert ist unabhängig vom Kern gerechnet: Zeilen nach RECHENWEISE.md, Gewichte Merkmal × Merkmal.
  const gew = JSON.parse(fs.readFileSync(datei, 'utf8'));
  const MM = JSON.parse(fs.readFileSync(MERKMALE, 'utf8'));
  const band = (z: number | null) => (z == null ? 'unbekannt' : z <= 5 ? 'bis5' : z <= 10 ? 'bis10' : z <= 20 ? 'bis20' : z <= 45 ? 'bis45' : 'lang');
  const stelle = (i: number, n: number) => (i === 0 ? 'erste' : i === n - 1 ? 'letzte' : 'mitte');
  const nachbau = (le: any, k: string, stw: number | null, pw: number) => {
    const z: [string, number][] = [...le.funktion.map((f: string) => [`funktion=${f}`, 1]), ...['ziel', 'rolle', 'kette'].filter((x) => le[x] != null).map((x) => [`${x}=${le[x]}`, 1]),
      [`stelle=${stelle(le.stelle[0], le.stelle[1])}`, 1], [`dauer=${band(le.zeitSchritt)}`, 1], ...le.aufgabentyp.map((x: string) => [`aufgabentyp=${x}`, 1]),
      ...le.wissensart.map((x: string) => [`wissensart=${x}`, 1])];
    if (v !== 'T1') {
      for (const x of le.stunde ?? []) z.push(typeof x === 'string' ? ['S:' + x, 1] : ['S:' + x[0], x[1]]);
      for (const [feld, ws] of Object.entries(le.elemente ?? {})) for (const [w, g] of Object.entries(ws as Record<string, number>)) z.push([`E:${feld}=${w}`, g]);
    }
    const f = new Set<string>(MM[k] ? [...MM[k].m, ...MM[k].el] : []);
    let s = gew.beta * (stw ?? 0) + gew.gamma * pw + (gew.grund[k] ?? 0);
    for (const [x, g] of z) for (const [ff, w] of Object.entries(gew.gewichte[x] ?? {})) if (f.has(ff)) s += g * (w as number);
    return s;
  };
  schrittwahl.schrittwerte = true;
  const m = createMatcher({ ...D, schrittwerte: sw } as any, createValidator(D));
  let ersteGleich = 0, ersteZahl = 0, werteZahl = 0, werteMax = 0;
  const abw: any[] = [];
  for (const anf of ANFRAGEN) {
    spur = [];
    m.zuordnen(anf.anfrage);
    const schritte = spur.filter((y) => y.lehr && y.lehr.werte);
    const gesehen = new Set<string>();
    for (const x of schritte) {
      if (gesehen.has(x.s)) continue; // je Schritt die letzte Planung zählt nicht doppelt
      gesehen.add(x.s);
      const le = x.lehr;
      const alle = { ...le.w, ...le.wg };
      for (const k of le.frei_vor) {
        const [stw, pw, kern] = alle[k];
        const d = Math.abs(kern - nachbau(le, k, stw, pw));
        werteMax = Math.max(werteMax, d);
        werteZahl++;
        if (d > 0.01 && abw.length < 10) abw.push({ fall: anf.fall, schritt: x.s, kennung: k, kern, nachbau: nachbau(le, k, stw, pw) });
      }
      if (le.stelle[0] === 0) {
        ersteZahl++;
        const sollW = [...le.frei_vor].map((k: string, r: number) => ({ k, r, w: nachbau(le, k, alle[k][0], alle[k][1]) })).sort((a, b) => b.w - a.w || a.r - b.r);
        const soll = sollW.map((y) => y.k);
        if (JSON.stringify(soll) === JSON.stringify(le.frei_nach)) ersteGleich++;
        else {
          const i = soll.findIndex((k, j) => k !== le.frei_nach[j]);
          const j = soll.indexOf(le.frei_nach[i]);
          // Abstand im Nachbau zwischen den beiden vertauschten Kandidaten: klein = Gleichstand innerhalb der Rundung
          if (abw.length < 10) abw.push({ fall: anf.fall, schritt: x.s, platz: i + 1, von: soll.length, abstand: Math.round((sollW[i].w - sollW[j].w) * 1e5) / 1e5 });
        }
      }
    }
  }
  schrittwahl.schrittwerte = false;
  erg[v] = { pruefwerte: { werte: n, unbekannt, max_abweichung: Math.round(maxAbw * 1e5) / 1e5 },
    plan: { erste_schritte: ersteZahl, erste_ordnung_gleich: ersteGleich, werte: werteZahl, max_abweichung: Math.round(werteMax * 1e5) / 1e5 }, abweichungen: abw };
}
console.log(JSON.stringify(erg, null, 1));
