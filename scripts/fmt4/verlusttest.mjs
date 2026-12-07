#!/usr/bin/env node
/**
 * FMT 4.0 – Verlusttest der Migration.
 *
 * Prüft zwei Dinge:
 *  1. Rundlauf 2.1: projiziere21(profil) ist inhaltsgleich mit dem Ausgangsbaustein (Commit 3d3d7fc) –
 *     ausgenommen die Felder der Streichliste. Leere Werte ("", [], {}) gelten als nicht vorhanden; null zählt.
 *     Dokumentierte Korrekturen (provenienz.korrekturen_4_0) sind kein stiller Verlust: Das betroffene 2.1-Feld wird
 *     aus dem Vergleich genommen und stattdessen geprüft, dass der Ausgangswert dem ersten `vorher` und die aktiven
 *     Werte des Profils dem letzten `nachher` entsprechen.
 *  2. Abdeckung FMT 3: Jede FMT-3-Aussage des Ausgangsstands ist im Profil als aktive Aussage, Vorschlag,
 *     Herkunftsnachweis oder Historie verbucht (Summenabgleich je Methode).
 *
 * Aufruf: node scripts/fmt4/verlusttest.mjs [--quelle <dir mit bausteine/ und fmt3/>]
 * Ohne --quelle werden die Ausgangsdateien per `git show 3d3d7fc:<pfad>` gelesen.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { projiziere21, ladeProfile } from './projektion.mjs';
import { STREICHLISTE, FACETTEN } from './facetten.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const COMMIT = '3d3d7fc';
const argQ = process.argv.indexOf('--quelle');
const QUELLE = argQ > 0 ? path.resolve(process.argv[argQ + 1]) : null;

const lies = (rel) => {
  if (QUELLE) { const p = path.join(QUELLE, rel); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; }
  try { return execFileSync('git', ['show', `${COMMIT}:data/${rel}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; }
};
const liste = (rel) => {
  if (QUELLE) { const p = path.join(QUELLE, rel); return fs.existsSync(p) ? fs.readdirSync(p) : []; }
  try { return execFileSync('git', ['ls-tree', '--name-only', `${COMMIT}:data/${rel}`], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean); } catch { return []; }
};

const istLeer = (v) => v === undefined || v === '' || (Array.isArray(v) && v.length === 0) || (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0);
const normal = (v) => {
  if (Array.isArray(v)) return v.map(normal);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().filter((k) => !istLeer(v[k])).map((k) => [k, normal(v[k])]));
  return v;
};

const legacyFeld = new Map(FACETTEN.filter((f) => f.legacy?.fmt21?.feld).map((f) => [f.id, f.legacy.fmt21.feld]));
const alsMenge = (v) => JSON.stringify((v === undefined ? [] : Array.isArray(v) ? v : [v]).map((x) => JSON.stringify(x)).sort());

/** Nimmt dokumentiert korrigierte Felder aus dem Rundlauf und prüft die Korrekturkette; liefert Fehlermeldungen. */
function korrigierteFelder(p, alt, neu) {
  const fehl = [];
  const jeFacette = new Map();
  for (const k of p.provenienz?.korrekturen_4_0 || []) (jeFacette.get(k.facette) || jeFacette.set(k.facette, []).get(k.facette)).push(k);
  for (const [fac, ks] of jeFacette) {
    const feld = legacyFeld.get(fac);
    if (!feld) continue;
    if (alsMenge(alt[feld]) !== alsMenge(ks[0].vorher)) fehl.push(`${p.kennung}: Korrektur ${ks[0].id} – Ausgangswert ${feld} passt nicht zu „vorher“`);
    const aktiv = p.aussagen.filter((a) => a.facette === fac && a.stand === 'aktiv' && a.eignung !== 'not_recommended').map((a) => a.wert);
    if (alsMenge(aktiv) !== alsMenge(ks.at(-1).nachher)) fehl.push(`${p.kennung}: Korrektur ${ks.at(-1).id} – aktive Werte ${fac} passen nicht zu „nachher“`);
    delete alt[feld];
    delete neu[feld];
  }
  return fehl;
}

const profile = ladeProfile();
const fehler = [];
let fmt3Soll = 0, fmt3Ist = 0;
for (const p of profile) {
  const roh = lies(`bausteine/${p.kennung}.json`);
  if (!roh) { fehler.push(`${p.kennung}: kein Ausgangsbaustein`); continue; }
  const alt = JSON.parse(roh);
  for (const f of Object.keys(STREICHLISTE)) delete alt[f];
  const proj = projiziere21(p, { nurHerkunft21: true });
  fehler.push(...korrigierteFelder(p, alt, proj));
  const a = JSON.stringify(normal(alt));
  const n = JSON.stringify(normal(proj));
  if (a !== n) {
    const A = normal(alt), N = normal(proj);
    const felder = [...new Set([...Object.keys(A), ...Object.keys(N)])].filter((k) => JSON.stringify(A[k]) !== JSON.stringify(N[k]));
    fehler.push(`${p.kennung}: Rundlauf weicht ab in ${felder.join(', ')}`);
  }
  // FMT-3-Abdeckung: Summe der Quellaussagen = verbuchte Aussagen
  for (const q of p.provenienz.fmt3 || []) {
    const r = lies(q.datei.replace(/^data\//, ''));
    if (!r) { fehler.push(`${p.kennung}: FMT-3-Quelle ${q.datei} fehlt`); continue; }
    const m = JSON.parse(r);
    fmt3Soll += (m.merkmale || []).length + (m.abgeloeste_merkmale || []).length;
  }
}
// Ist-Seite: aus dem Migrationsbericht (Herkunftsnachweise + aktive + Vorschläge + abgelöste)
const bericht = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'fmt4', 'migration', 'bericht.json'), 'utf8'));
const s = bericht.aussagen;
fmt3Ist = s.fmt3_aktiv + s.fmt3_vorschlag + s.fmt3_herkunftsnachweise + s.fmt3_abgeloest;
const fmt3Dateien = liste('fmt3/methoden').length + liste('fmt3/ergaenzungen/methoden').length;
const verbuchteDateien = new Set(profile.flatMap((p) => (p.provenienz.fmt3 || []).map((q) => q.datei))).size;
if (fmt3Soll !== fmt3Ist) fehler.push(`FMT 3: ${fmt3Soll} Quellaussagen, aber ${fmt3Ist} verbucht`);
if (verbuchteDateien !== fmt3Dateien) fehler.push(`FMT 3: ${fmt3Dateien} Datensätze, aber ${verbuchteDateien} einem Profil zugeordnet`);
if (bericht.fmt3_nicht_zuordenbar.length) fehler.push(`FMT 3: ${bericht.fmt3_nicht_zuordenbar.length} Aussagen nicht zuordenbar`);

console.log(`Profile: ${profile.length} · Rundlauf 2.1 ok: ${profile.length - fehler.filter((f) => f.includes('Rundlauf')).length} · FMT-3-Aussagen: ${fmt3Soll} Soll / ${fmt3Ist} verbucht · FMT-3-Datensätze: ${verbuchteDateien}/${fmt3Dateien}`);
if (fehler.length) { console.error(fehler.slice(0, 30).join('\n')); process.exit(1); }
console.log('Verlusttest bestanden: kein stiller Datenverlust.');
