/**
 * Vorprüfung: wählt Phasen aus dem Trainingsteil der Stichprobe und legt je Phase die heutige Ausarbeitung der App dazu.
 *
 *   npx tsx scripts/phasentexte/vorpruefung.mts <versuch.jsonl> <aus.jsonl> [Anzahl|alle] [<ohne.jsonl>]
 *
 * Voreingestellt sind 30 Phasen; Phasen aus ohne.jsonl werden nicht noch einmal gewählt. „alle“ nimmt die ganze Stichprobe. Gleich viele je Bildungsbereich, die Hälfte mit Material, jede Methode höchstens einmal. Der Testteil bleibt unberührt.
 */
import fs from 'node:fs';
import { gestaltePhase, phasenVorlage } from '@fmt/core';
import { loadCatalogStore } from '../../apps/server/src/catalog-store.js';
import { mitMaterialzeile, ohneWerbung, stichprobe } from './bausteine.mjs';

const [ein, aus, anzahl = '30', ohne] = process.argv.slice(2);
const store: any = loadCatalogStore('dist-data');
const zeilen = (p: string): any[] => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const schon = new Set(ohne ? zeilen(ohne).map((z) => z.id) : []);
const offen = zeilen(ein).filter((z) => !schon.has(z.id));
const wahl = (anzahl === 'alle' ? offen : stichprobe(offen, { training: Number(anzahl), auswahl: 0, test: 0 }, 0.5, 1)).map((z) => {
  const titel = z.material.map((m: { titel: string }) => ohneWerbung(m.titel));
  const b = store.blocksById.get(z.methode);
  const t = gestaltePhase(b, { thema: z.thema, dauerMin: z.dauerMin, eingesetzt: titel }, phasenVorlage(store.bundle, b.kennung));
  return { id: z.id, bereich: z.bereich, methode: z.methode, material: titel, eingabe: mitMaterialzeile(z.eingabe, z.material), heute: `Lehrkraft: ${t.teacherAction} Lernende: ${t.learnerAction}` };
});
fs.writeFileSync(aus, wahl.map((z) => JSON.stringify(z) + '\n').join(''));
console.log(JSON.stringify({ phasen: wahl.length, mitMaterial: wahl.filter((z) => z.material.length).length, bereiche: new Set(wahl.map((z) => z.bereich)).size }));
