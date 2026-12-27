/**
 * Schritt 3: verbindet Pläne und WLO-Treffer zu einer Zeile je Phase mit der Eingabe des Modells; Zieltexte fehlen noch.
 *
 *   npx tsx scripts/phasentexte/zusammenstellen.mts <plaene.jsonl> <treffer.jsonl> <phasen.jsonl> [<versuch.jsonl>]
 *
 * versuch.jsonl ist die Stichprobe für den Versuch: 2.400 Phasen Training, 300 Auswahl, 300 Test, Themen getrennt. Dazu kommen 100
 * Testphasen mit Methoden, die in den 3.000 nicht vorkommen (neueMethode).
 */
import fs from 'node:fs';
import readline from 'node:readline';
import { brauchtThemenmaterial, waehlePhasenmaterial } from '@fmt/core';
import { STUFE_JE_BEREICH, eingabeText, stichprobe, teilNachThema, zurueckgehalteneMethode, type Phase, type Rahmen } from './bausteine.mjs';
import { loadCatalogStore } from '../../apps/server/src/catalog-store.js';
import { normalizeWloNodes } from '../../apps/server/src/routes/oer.js';

const { bundle } = loadCatalogStore('dist-data') as any;
const [einPlaene, einTreffer, aus, ausVersuch] = process.argv.slice(2);
type Plan = Rahmen & { fall: string; bereich: string; kette: string | null; begriffe: string[]; suche: string | null; phasen: Phase[] };
const zeilen = (p: string) => readline.createInterface({ input: fs.createReadStream(p, 'utf8'), crlfDelay: Infinity });

// Die Trefferdatei ist zu groß für einen String und wird Zeile für Zeile ausgewertet; Pläne warten nach Suche geordnet.
const jeSuche = new Map<string, Plan[]>();
const ohneSuche: Plan[] = [];
for await (const z of zeilen(einPlaene)) {
  if (!z) continue;
  const p: Plan = JSON.parse(z);
  if (!p.suche) ohneSuche.push(p);
  else jeSuche.set(p.suche, [...(jeSuche.get(p.suche) ?? []), p]);
}

const o = fs.openSync(aus, 'w');
const zahl = { ablaeufe: 0, sucheFehlt: 0, ohneTreffer: 0, ohneMaterial: 0, phasen: 0, bedarf: 0, unsicher: 0, material1: 0, material2: 0 };
const laengen: number[] = [];
const alle: ReturnType<typeof schreibe> = [];

function schreibe(p: Plan, nodes: any[]) {
  // Dieselbe Auswahl wie in der App; Unsicheres (alternativen) kommt nicht in die Daten.
  const rahmen = { thema: p.thema, fach: p.fach ?? undefined, bildungsstufe: STUFE_JE_BEREICH[p.bereich] };
  const wahl = waehlePhasenmaterial(bundle, p.phasen.map((ph) => ({ key: String(ph.nr), methodId: ph.kennung })), rahmen, { treffer: normalizeWloNodes(nodes) });
  const material = wahl.map((w) => w.treffer);
  zahl.ablaeufe++;
  if (p.suche && !nodes.length) zahl.ohneTreffer++;
  if (!material.some((m) => m.length)) zahl.ohneMaterial++;
  return p.phasen.map((ph, i) => {
    const m = material[i].map(({ id, titel, beschreibung, inhaltstyp, wwwurl, lizenz }) => ({ id, titel, beschreibung, inhaltstyp, wwwurl, lizenz }));
    const eingabe = eingabeText(p, p.phasen, i, material[i]);
    laengen.push(eingabe.length);
    zahl.phasen++;
    const bedarf = brauchtThemenmaterial(bundle, ph.kennung);
    if (bedarf) zahl.bedarf++;
    if (wahl[i].luecke === 'unsicher') zahl.unsicher++;
    if (m.length === 1) zahl.material1++;
    if (m.length === 2) zahl.material2++;
    const zeile = {
      id: `${p.fall}-${ph.nr}`, fall: p.fall, teil: teilNachThema(p.begriffe[0] ?? p.thema), bereich: p.bereich, fach: p.fach, thema: p.thema, kette: p.kette, phase: ph.phase,
      methode: ph.kennung, dauerMin: ph.dauerMin, brauchtThemenmaterial: bedarf, material: m, eingabe
    };
    fs.writeSync(o, JSON.stringify(zeile) + '\n');
    return zeile;
  });
}

for (const p of ohneSuche) alle.push(...schreibe(p, []));
for await (const z of zeilen(einTreffer)) {
  if (!z) continue;
  const { suche, nodes } = JSON.parse(z);
  for (const p of jeSuche.get(suche) ?? []) alle.push(...schreibe(p, nodes));
  jeSuche.delete(suche);
}
for (const p of [...jeSuche.values()].flat()) {
  zahl.sucheFehlt++;
  alle.push(...schreibe(p, []));
}
if (ausVersuch) {
  const neu = (z: { methode: string }) => zurueckgehalteneMethode(z.methode);
  const wahl = [
    ...stichprobe(alle.filter((z) => !neu(z)), { training: 2400, auswahl: 300, test: 300 }, 0.5, 60).map((z) => ({ ...z, neueMethode: false })),
    ...stichprobe(alle.filter(neu), { training: 0, auswahl: 0, test: 100 }, 0.5, 20).map((z) => ({ ...z, neueMethode: true }))
  ];
  fs.writeFileSync(ausVersuch, wahl.map((z) => JSON.stringify(z) + '\n').join(''));
  console.log(JSON.stringify({ versuch: wahl.length, ablaeufe: new Set(wahl.map((z) => z.fall)).size, methoden: new Set(wahl.map((z) => z.methode)).size, mitMaterial: wahl.filter((z) => z.material.length).length }));
}
laengen.sort((a, b) => a - b);
const q = (x: number) => laengen[Math.floor((laengen.length - 1) * x)];
console.log(JSON.stringify({ ...zahl, zeichen: { median: q(0.5), p95: q(0.95), max: q(1) } }));
