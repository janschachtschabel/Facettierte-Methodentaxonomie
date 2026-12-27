/**
 * Vorprüfung: wählt Phasen aus dem Trainingsteil der Stichprobe und legt je Phase die heutige Ausarbeitung der App dazu.
 *
 *   npx tsx scripts/phasentexte/vorpruefung.mts <versuch.jsonl> <aus.jsonl> [Anzahl, voreingestellt 30]
 *
 * Gleich viele je Bildungsbereich, die Hälfte mit Material, jede Methode höchstens einmal. Der Testteil bleibt unberührt.
 */
import fs from 'node:fs';
import { gestaltePhase, phasenVorlage } from '@fmt/core';
import { loadCatalogStore } from '../../apps/server/src/catalog-store.js';
import { stichprobe } from './bausteine.mjs';

const [ein, aus, anzahl = '30'] = process.argv.slice(2);
const store: any = loadCatalogStore('dist-data');
const zeilen = fs.readFileSync(ein, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const wahl = stichprobe(zeilen, { training: Number(anzahl), auswahl: 0, test: 0 }, 0.5, 1).map((z) => {
  const b = store.blocksById.get(z.methode);
  const t = gestaltePhase(b, { thema: z.thema, dauerMin: z.dauerMin, eingesetzt: z.material.map((m: { titel: string }) => m.titel) }, phasenVorlage(store.bundle, b.kennung));
  return { id: z.id, bereich: z.bereich, methode: z.methode, material: z.material.map((m: { titel: string }) => m.titel), eingabe: z.eingabe, heute: `Lehrkraft: ${t.teacherAction} Lernende: ${t.learnerAction}` };
});
fs.writeFileSync(aus, wahl.map((z) => JSON.stringify(z) + '\n').join(''));
console.log(JSON.stringify({ phasen: wahl.length, mitMaterial: wahl.filter((z) => z.material.length).length, bereiche: new Set(wahl.map((z) => z.bereich)).size }));
