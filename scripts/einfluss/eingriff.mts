/**
 * Eingriff in die App: Was ändert sich an Kette und Methoden, wenn ein Anfragefeld fehlt oder einen fremden Wert trägt?
 *
 *   npx tsx scripts/einfluss/eingriff.mts <felder.jsonl> <texte.jsonl> <ausgabe.jsonl> [mit|ohne]
 *
 * felder.jsonl: {fall, felder: {Anfragefeld: Wert}, tausch: {Anfragefeld: fremder Wert}, kette?} aus eingriff.py. „ohne“ plant ohne
 * Text, nur mit Feldern. Je Fall die Ausgangslage (feld = null) und je Feld „weg“ und „tausch“: gewählte Kette und Methode je
 * Kettenschritt. Wechselt die Kette, folgt ein zweiter Lauf mit der Ausgangskette (methodenFest): so trennt sich der direkte Einfluss
 * auf die Methoden vom Einfluss über die Kette. Kettenmodell und Wertetabelle über FMT_KETTENMODELL und FMT_KETTENWERTE.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { loadCatalogStore } = await import(pathToFileURL(path.join(ROOT, 'apps/server/src/catalog-store.ts')).href);
const [felderDatei, texteDatei, aus, text = 'mit'] = process.argv.slice(2);
const lies = (p: string) => fs.readFileSync(p, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z));
const texte = new Map(lies(texteDatei).map((d: any) => [d.fall, d.text]));
const store = loadCatalogStore(path.join(ROOT, 'dist-data'));

type Plan = { kette: string | null; methoden: Record<string, string> };
const plane = (fall: string, felder: Record<string, unknown>): Plan => {
  const r: any = store.matcher.zuordnen({ modus: 'ablauf', ...(text === 'mit' ? { text: texte.get(fall) } : {}), ...felder } as any);
  const teile = (r.arrangement?.ablauf?.teile || []).filter((t: any) => t.kettenschritt);
  return { kette: r.kette?.id ?? null, methoden: Object.fromEntries(teile.map((t: any) => [t.kettenschritt, t.baustein])) };
};

const ziel = fs.createWriteStream(aus);
for (const d of lies(felderDatei)) {
  // Ist die Kette vorgegeben (Methoden-Gold), bleibt sie in jedem Lauf.
  const fest = d.kette ? { zieltyp: d.kette } : {};
  const start = plane(d.fall, { ...d.felder, ...fest });
  ziel.write(JSON.stringify({ fall: d.fall, feld: null, art: 'start', ...start }) + '\n');
  for (const feld of Object.keys(d.felder)) {
    for (const art of ['weg', 'tausch']) {
      if (art === 'tausch' && !(feld in d.tausch)) continue;
      const felder = { ...d.felder };
      if (art === 'weg') delete felder[feld];
      else felder[feld] = d.tausch[feld];
      const plan = plane(d.fall, { ...felder, ...fest });
      const methodenFest = plan.kette === start.kette ? plan.methoden : plane(d.fall, { ...felder, zieltyp: start.kette }).methoden;
      ziel.write(JSON.stringify({ fall: d.fall, feld, art, ...plan, methodenFest }) + '\n');
    }
  }
}
await new Promise((ok) => ziel.end(ok));
