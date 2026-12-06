#!/usr/bin/env node
/**
 * FMT 4.0 – Freigegebene Korrekturen in die Methodenprofile übernehmen.
 *
 * Quellen:
 *  - data/fmt4/freigabe/datenkorrekturen.json   Korrekturen an aktiven Aussagen (hinzufügen/entfernen je Facette)
 *  - data/fmt4/freigabe/fmt3-freigaben.json     optional: Liste freigegebener FMT-3-Vorschläge
 *                                               [{ "kennung", "facette", "wert", "freigegeben": "YYYY-MM-DD" }]
 *
 * Nur Einträge mit gesetztem "freigegeben" (Datum) wirken. `fmt3_abweichung` pflegt die Abweichungsliste der
 * FMT-3-Referenz (data/fmt3/ergaenzungen/abweichungen.json): ergaenzen | austragen. Jede Übernahme wird im Profil unter
 * provenienz.korrekturen_4_0 protokolliert; danach wird data/bausteine neu projiziert.
 *
 * Aufruf: node scripts/fmt4/freigabe-anwenden.mjs [--trocken]
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FACETTEN } from './facetten.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIR = path.join(ROOT, 'data', 'fmt4');
const trocken = process.argv.includes('--trocken');
const facette = new Map(FACETTEN.map((f) => [f.id, f]));
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const profilPfad = (k) => path.join(DIR, 'methoden', `${k}.json`);
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let geaendert = 0;

/** Gelieferte FMT-3-Methoden: eine Datenänderung am Baustein ist eine dokumentierte Abweichung von der Referenz. */
const ABW = path.join(ROOT, 'data', 'fmt3', 'ergaenzungen', 'abweichungen.json');
function vermerkeAbweichung(kennung, { aktion, text }) {
  if (!fs.existsSync(path.join(ROOT, 'data', 'fmt3', 'methoden', `${kennung}.json`)) || !fs.existsSync(ABW)) return;
  const abw = readJson(ABW);
  const alt = abw.methoden[kennung];
  if (aktion === 'austragen') delete abw.methoden[kennung];
  else if (!(alt && alt.includes(text))) abw.methoden[kennung] = alt ? `${alt}; ${text}` : text;
  fs.writeFileSync(ABW, JSON.stringify(abw, null, 2) + '\n');
}
const protokoll = [];

const korrekturen = readJson(path.join(DIR, 'freigabe', 'datenkorrekturen.json')).korrekturen.filter((k) => k.freigegeben);
for (const k of korrekturen) {
  const p = readJson(profilPfad(k.kennung));
  if ((p.provenienz.korrekturen_4_0 || []).some((x) => x.id === k.id)) continue;
  const f = facette.get(k.facette);
  if (!f) throw new Error(`${k.id}: unbekannte Facette ${k.facette}`);
  const vorher = p.aussagen.filter((a) => a.facette === k.facette && a.stand === 'aktiv' && a.eignung !== 'not_recommended').map((a) => a.wert);
  p.aussagen = p.aussagen.filter((a) => !(a.facette === k.facette && a.stand === 'aktiv' && (k.entfernen || []).some((w) => gleich(w, a.wert))));
  // Neue Werte direkt hinter die letzte Aussage derselben Facette, damit die Reihenfolge im Baustein lesbar bleibt
  for (const w of k.hinzufuegen || []) {
    if (p.aussagen.some((a) => a.facette === k.facette && a.stand === 'aktiv' && gleich(a.wert, w))) continue;
    const neu = { facette: k.facette, wert: w, rolle: f.rolle, stand: 'aktiv', review: 'freigegeben', quelle: `freigabe:${k.id}`, ...(f.kraft === 'hart' ? { kraft: 'hart' } : {}) };
    const letzte = p.aussagen.map((a) => a.facette).lastIndexOf(k.facette);
    p.aussagen.splice(letzte >= 0 ? letzte + 1 : p.aussagen.length, 0, neu);
  }
  const nachher = p.aussagen.filter((a) => a.facette === k.facette && a.stand === 'aktiv' && a.eignung !== 'not_recommended').map((a) => a.wert);
  (p.provenienz.korrekturen_4_0 ||= []).push({ id: k.id, facette: k.facette, vorher, nachher, freigegeben: k.freigegeben, begruendung: k.begruendung });
  protokoll.push(`${k.id} ${k.kennung} ${k.facette}: ${JSON.stringify(vorher)} → ${JSON.stringify(nachher)}`);
  if (!trocken) {
    fs.writeFileSync(profilPfad(k.kennung), JSON.stringify(p, null, 2) + '\n');
    if (k.fmt3_abweichung) vermerkeAbweichung(k.kennung, k.fmt3_abweichung);
  }
  geaendert++;
}

const fmt3Datei = path.join(DIR, 'freigabe', 'fmt3-freigaben.json');
if (fs.existsSync(fmt3Datei)) {
  for (const e of readJson(fmt3Datei).filter((x) => x.freigegeben)) {
    const p = readJson(profilPfad(e.kennung));
    const a = p.aussagen.find((x) => x.stand === 'vorschlag' && x.facette === e.facette && gleich(x.wert, e.wert));
    if (!a) continue;
    a.stand = 'aktiv';
    a.review = 'freigegeben';
    a.freigegeben = e.freigegeben;
    protokoll.push(`FMT-3-Vorschlag ${e.kennung} ${e.facette}: aktiviert`);
    if (!trocken) fs.writeFileSync(profilPfad(e.kennung), JSON.stringify(p, null, 2) + '\n');
    geaendert++;
  }
}

console.log(protokoll.length ? protokoll.join('\n') : 'Keine neuen freigegebenen Korrekturen.');
if (geaendert && !trocken) {
  execFileSync('node', [path.join(ROOT, 'scripts', 'fmt4', 'projektion.mjs')], { stdio: 'inherit' });
  console.log('Danach: npm run build:data');
}
