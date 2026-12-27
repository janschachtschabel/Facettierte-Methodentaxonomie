/**
 * Schritt 1c: ergänzt die Pläne um Suchbegriffe und Suchkennung und schreibt die WLO-Suchen ohne Doppelte.
 *
 *   npx tsx scripts/phasentexte/suchen.mts <ein.jsonl aus vorbereiten.py> <aus-plaene.jsonl> <aus-suchen.jsonl> <plaene-0.jsonl> [<plaene-1.jsonl> …]
 *
 * Getrennt von der Planung, damit sich die Suche ändern lässt, ohne neu zu planen.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import { brauchtThemenmaterial } from '@fmt/core';
import { loadCatalogStore } from '../../apps/server/src/catalog-store.js';
import { suchstufen, type Phase } from './bausteine.mjs';

const [ein, ausPlaene, ausSuchen, ...teile] = process.argv.slice(2);
const { bundle } = loadCatalogStore('dist-data') as any;
const zeilen = (p: string): any[] => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const faelle = new Map(zeilen(ein).map((f) => [f.fall, { begriffe: f.begriffe as string[], fach: f.oeh_uri as string | null }]));
const suchen = new Map<string, unknown>();
const o = fs.openSync(ausPlaene, 'w');
let plaene = 0;
for (const p of teile.flatMap(zeilen)) {
  const { begriffe, fach } = faelle.get(p.fall)!;
  const stufen = p.phasen.some((ph: Phase) => brauchtThemenmaterial(bundle, ph.kennung)) ? suchstufen(begriffe, fach ? [fach] : []) : [];
  const suche = stufen.length ? crypto.createHash('sha1').update(JSON.stringify(stufen)).digest('hex').slice(0, 16) : null;
  if (suche) suchen.set(suche, { suche, stufen });
  plaene++;
  fs.writeSync(o, JSON.stringify({ ...p, begriffe, suche }) + '\n');
}
fs.writeFileSync(ausSuchen, [...suchen.values()].map((s) => JSON.stringify(s) + '\n').join(''));
console.log(JSON.stringify({ plaene, suchen: suchen.size }));
