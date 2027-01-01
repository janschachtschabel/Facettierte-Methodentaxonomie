/** Teilen, Anfrage und Planen wie messen.mts (für spur_d.mts kopiert). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createValidator, elementwahlAus, type FmtData, type MatchRequest } from '../../../packages/fmt-core/src/index.js';
import { loadFmtData } from '../../../packages/fmt-core/src/load-data.js';
import { schrittwahl } from '../../../packages/fmt-core/src/zuordnung.js';
import { METHODENWERTE_FELDER } from '../../../packages/fmt-core/src/methodenwerte.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const json = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const em = json(path.join(ROOT, 'data/elementmerkmale.json'));
const elementIds = new Set<string>(em.merkmale.map((m: any) => m.id));
const typen = fs.readFileSync(path.join(ROOT, 'packages/fmt-core/src/types.ts'), 'utf8');
const ab = typen.indexOf('export interface MatchRequest {');
const anfrageFelder = new Set([...typen.slice(ab, typen.indexOf('\n}', ab)).matchAll(/^ {2}(\w+)\??:/gm)].map((x) => x[1]));
const KONFLIKT = new Set(['begleitziel', 'komplexitaet', 'rolle']);
/** Stundenmerkmale und Felder der Wertetabellen sind Felder der Anfrage, auch wenn MatchRequest sie nicht nennt. */
const STUNDE = new Set<string>(METHODENWERTE_FELDER);
const weg = new Map<string, number>();
/** zeitMin der Anfrage (Messung der Dauer, dauer/): undefined = keine Zeitangabe, die App nimmt dann 45 Minuten an. */
let ZEIT: number | undefined;
const setzeZeit = (z: number | undefined) => { ZEIT = z; };
const zaehl = (k: string) => weg.set(k, (weg.get(k) ?? 0) + 1);

/** m (Namen der Lesungen) in Anfragefelder und Elementmerkmale teilen wie plan_faelle.py. */
function teilen(m: Record<string, string[]>) {
  const oben: Record<string, string[]> = {}, merk: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(m)) {
    if ((anfrageFelder.has(k) && !KONFLIKT.has(k)) || STUNDE.has(k) || k === 'kette' || k === 'fachbereich') oben[k] = [...v];
    if (elementIds.has(k)) merk[k] = [...v];
  }
  return { m: oben, merkmale: merk };
}

/**
 * Anfragefelder als einzelner Wert wie aus der Oberfläche: Die Stundenmerkmale zählen nur als Zeichenkette
 * (kettenwerte.ts, stundenmerkmaleGesetzt); bei mehreren Werten zählt der erste. Elementmerkmale bleiben Listen.
 */
const EINZELN = process.env.LISTEN !== 'ja';
function anfrage(c: { m: Record<string, string[]>; merkmale?: Record<string, string[]> }): MatchRequest {
  const { kette, fachbereich, ...roh } = c.m as any;
  // Fälle aus plan_faelle.py tragen die Stundenmerkmale nur unter merkmale: auch als Feld der Anfrage geben.
  for (const k of STUNDE) if (!(k in roh) && c.merkmale?.[k]?.length && k !== 'fachbereich') roh[k] = c.merkmale[k];
  const rest = EINZELN ? Object.fromEntries(Object.entries(roh).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) : roh;
  return {
    ...rest,
    ...(fachbereich && fachbereich[0] !== 'uebergreifend' ? { fachbereich: EINZELN ? fachbereich[0] : fachbereich } : {}),
    ...(kette ? { zieltyp: kette[0] } : {}),
    ...(ZEIT != null ? { zeitMin: ZEIT } : {}),
    ...(c.merkmale && Object.keys(c.merkmale).length ? { merkmale: c.merkmale } : {})
  } as MatchRequest;
}

/** Plant; lehnt die App einen Wert ab, wird er entfernt (im Fall selbst, gilt dann für alle Varianten). */
function planen(m: any, c: { m: Record<string, string[]>; merkmale: Record<string, string[]> }) {
  for (let i = 0; i < 30; i++) {
    try {
      const r: any = m.zuordnen(anfrage(c));
      const teile = (r.arrangement?.ablauf?.teile || []).filter((t: any) => t.baustein);
      return {
        plan: teile.map((t: any) => t.baustein as string),
        minuten: teile.reduce((s: number, t: any) => s + (Number(t.dauer ?? t.minuten ?? t.dauerMin) || 0), 0)
      };
    } catch (e: any) {
      const x = /Feld „([^“]+)“: unbekannter Wert „([^“]+)“/.exec(String(e?.message));
      const y = /Feld „merkmale“: unbekanntes Merkmal „([^“]+)“/.exec(String(e?.message));
      if (y) { delete c.merkmale[y[1]]; zaehl(`nicht übergeben: merkmale.${y[1]}`); continue; }
      if (!x) throw e;
      let [, feld, wert] = x;
      const teil = feld.startsWith('merkmale.') ? c.merkmale : c.m;
      if (feld.startsWith('merkmale.')) feld = feld.slice(9);
      if (!teil[feld]?.includes(wert)) {
        const namen = Object.keys(teil).filter((k) => teil[k].includes(wert));
        if (namen.length !== 1) throw e;
        feld = namen[0];
      }
      teil[feld] = teil[feld].filter((w) => w !== wert);
      if (!teil[feld].length) delete teil[feld];
      zaehl(`abgelehnt: ${feld}=${wert}`);
    }
  }
  throw new Error('zu viele abgelehnte Werte');
}

export { teilen, anfrage, planen, weg, setzeZeit };
