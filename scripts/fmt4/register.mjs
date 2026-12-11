#!/usr/bin/env node
/**
 * FMT 4.1 – writes data/fmt4/facetten.json from scripts/fmt4/facetten.mjs.
 *
 * Every method facet gets its carrier (traeger), W-fields and kind of statement (aussageart); the register also lists
 * the scenario facets, the request contract (every field the core reads) and the planned scenario facets.
 *
 * Usage:  node scripts/fmt4/register.mjs            writes the register
 *         node scripts/fmt4/register.mjs --pruefen  exits 1 when data/fmt4/facetten.json differs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FACETTEN, ORDNUNG, PFLEGE, SZENARIO_FACETTEN, ANFRAGEVERTRAG, SZENARIO_VORGESEHEN } from './facetten.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ZIEL = path.join(ROOT, 'data', 'fmt4', 'facetten.json');
const LERNZIEL = new Set(['objective.kind', 'objective.process']);

/** Builds the register object; throws when a method facet has no ordering. */
export function baueRegister() {
  const methoden_facetten = FACETTEN.map((f) => {
    const o = ORDNUNG[f.id];
    if (!o) throw new Error(`Facette ${f.id} hat keine Ordnung (W-Felder, Aussageart) in ORDNUNG.`);
    const [w_felder, aussageart] = o;
    const p = PFLEGE[f.id] ?? { pflege: 'gepflegt' };
    return { ...f, traeger: 'methode', w_felder, aussageart, pflege: p.pflege, ...(p.aus ? { pflege_aus: p.aus } : {}), ...(p.in ? { pflege_in: p.in } : {}), ...(p.regel ? { pflege_regel: p.regel } : {}) };
  });
  const unbenutzt = Object.keys(ORDNUNG).filter((id) => !FACETTEN.some((f) => f.id === id));
  if (unbenutzt.length) throw new Error(`ORDNUNG nennt unbekannte Facetten: ${unbenutzt.join(', ')}`);
  const szenario_facetten = SZENARIO_FACETTEN.map((f) => ({ ...f, traeger: LERNZIEL.has(f.id) ? 'lernziel' : 'szenario' }));
  return {
    schema_version: '4.1.0',
    hinweis: 'Erzeugt von scripts/fmt4/register.mjs aus scripts/fmt4/facetten.mjs; nicht von Hand ändern.',
    methoden_facetten,
    szenario_facetten,
    anfragevertrag: ANFRAGEVERTRAG,
    szenario_vorgesehen: SZENARIO_VORGESEHEN
  };
}

const istHaupt = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (istHaupt) {
  const text = JSON.stringify(baueRegister(), null, 2) + '\n';
  if (process.argv.includes('--pruefen')) {
    const ist = fs.existsSync(ZIEL) ? fs.readFileSync(ZIEL, 'utf8') : '';
    if (ist !== text) {
      console.error('data/fmt4/facetten.json weicht vom Register ab: node scripts/fmt4/register.mjs ausführen.');
      process.exit(1);
    }
    console.log('Register unverändert.');
  } else {
    fs.writeFileSync(ZIEL, text);
    const r = JSON.parse(text);
    console.log(`Register: ${r.methoden_facetten.length} Methodenfacetten, ${r.szenario_facetten.length} Szenariofacetten, ${r.anfragevertrag.length} Anfragefelder, ${r.szenario_vorgesehen.length} vorgesehen.`);
  }
}
