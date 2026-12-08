#!/usr/bin/env node
/**
 * FMT 4.1 – hebt Daten aus dem Archivblock `kuration.fmt3` und der Typisierung 3.2.9 in kanonische Stellen der Profile.
 * Alles als Vorschlag: nichts davon wirkt auf die Projektion 2.1 oder die Zuordnung, bis es freigegeben ist.
 *
 * - Typisierung 3.2.9 (Archiv: fmt3/typisierung/typisierung_3.2.9.json, scripts/fmt4/archiv.mjs) → Aussagen method.class, method.purpose (mit Rang),
 *   method.action_level
 * - kuration.fmt3.ki.schritte_3_2_5 → komposition.schritte (Akteur, Lernhandlungen, Anforderungsbereich)
 * - kuration.fmt3.ki.baustein_3_2_2.produziert → komposition.erzeugt (Lernprodukte)
 * Im Archiv bleibt ein Verweis, damit es nur eine Quelle gibt.
 *
 * Aufruf: node scripts/fmt4/archiv-heben.mjs   (idempotent; schreibt data/fmt4/freigabe/typisierung-vorschlaege.json)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { archiv } from './archiv.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const METHODEN = path.join(ROOT, 'data', 'fmt4', 'methoden');
const lies = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const QUELLE_TYP = 'fmt3:typisierung_3.2.9';
const VERWEIS = 'in FMT 4.1 nach komposition verschoben';

const typisierung = archiv().liesJson('fmt3/typisierung/typisierung_3.2.9.json').methoden;
const weiterleitungen = fs.existsSync(path.join(ROOT, 'data', 'weiterleitungen.json')) ? lies('data/weiterleitungen.json') : {};

/** Typing per profile id: own entry first; a redirected FMT 3 entry only when the target has none. */
const typFuer = new Map();
for (const [kennung, t] of Object.entries(typisierung)) if (!weiterleitungen[kennung]) typFuer.set(kennung, t);
for (const [alt, neu] of Object.entries(weiterleitungen)) if (typisierung[alt] && !typFuer.has(neu)) typFuer.set(neu, typisierung[alt]);

const freigabe = [];
const zaehler = { typisiert: 0, schritte: 0, profileMitSchritten: 0, produkte: 0, profileMitProdukten: 0 };

for (const datei of fs.readdirSync(METHODEN).filter((f) => f.endsWith('.json')).sort()) {
  const pfad = path.join(METHODEN, datei);
  const p = JSON.parse(fs.readFileSync(pfad, 'utf8'));
  let geaendert = false;

  const t = typFuer.get(p.kennung);
  if (t && !p.aussagen.some((a) => a.quelle === QUELLE_TYP)) {
    const basis = { rolle: 'hinweis', stand: 'vorschlag', review: t.review || 'unreviewed', quelle: QUELLE_TYP };
    const neu = [
      { facette: 'method.class', wert: t.klasse, ...basis, ...(t.klasse_grund ? { beleg: t.klasse_grund } : {}) },
      ...(t.zwecke || []).map((z, i) => ({ facette: 'method.purpose', wert: z, ...basis, rang: i + 1, ...(t.zweck_quelle ? { beleg: `zweck_quelle: ${t.zweck_quelle}` } : {}) })),
      ...(t.ebene ? [{ facette: 'method.action_level', wert: t.ebene, ...basis }] : [])
    ];
    p.aussagen.push(...neu);
    freigabe.push(...neu.map((a) => ({ kennung: p.kennung, facette: a.facette, wert: a.wert, ...(a.rang ? { rang: a.rang } : {}), quelle: QUELLE_TYP, freigegeben: null })));
    zaehler.typisiert++;
    geaendert = true;
  }

  const ki = p.kuration?.fmt3?.ki;
  const schritte = ki?.schritte_3_2_5;
  if (Array.isArray(schritte) && schritte.length) {
    p.komposition = p.komposition || {};
    p.komposition.schritte = schritte.map((s) => ({ ...s, stand: 'vorschlag' }));
    ki.schritte_3_2_5 = VERWEIS;
    zaehler.schritte += schritte.length;
    zaehler.profileMitSchritten++;
    geaendert = true;
  }
  const produziert = ki?.baustein_3_2_2?.produziert;
  if (Array.isArray(produziert) && produziert.length) {
    p.komposition = p.komposition || {};
    p.komposition.erzeugt = produziert.map((e) => ({ ...e, stand: 'vorschlag', quelle: 'fmt3:ki_kuration_3.2.2' }));
    ki.baustein_3_2_2.produziert = VERWEIS;
    zaehler.produkte += produziert.length;
    zaehler.profileMitProdukten++;
    geaendert = true;
  }

  if (geaendert) fs.writeFileSync(pfad, JSON.stringify(p, null, 2) + '\n');
}

if (freigabe.length) {
  fs.writeFileSync(
    path.join(ROOT, 'data', 'fmt4', 'freigabe', 'typisierung-vorschlaege.json'),
    JSON.stringify(
      {
        hinweis:
          'FMT 4.1: Typisierung 3.2.9 als Vorschläge in den Profilen (method.class, method.purpose, method.action_level). Wirkt erst nach Freigabe; Grundlage für den Elementtyp Format (klasse.geruest).',
        anzahl: freigabe.length,
        eintraege: freigabe
      },
      null,
      2
    ) + '\n'
  );
}
console.log(JSON.stringify(zaehler));
