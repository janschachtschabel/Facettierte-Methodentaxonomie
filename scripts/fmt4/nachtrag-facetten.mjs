#!/usr/bin/env node
/**
 * Nachtrag fehlender Methodenfacetten (Datenvorschlag docs/datenpflege/2026-12-10-facetten-datenvorschlag.md,
 * freigegeben von Jan am 2026-12-10). Schreibt Korrekturen K41-FN… in data/fmt4/freigabe/datenkorrekturen.json;
 * angewendet werden sie mit scripts/fmt4/freigabe-anwenden.mjs. Idempotent: vorhandene IDs werden ersetzt.
 *
 * Teil A: kleine Lücken mit konkreten Werten (aus dem Vorschlag).
 * Teil B: Kodierrunde aus Beschreibung und Durchführung (Regeln siehe unten), nur Methoden ohne aktiven Wert.
 *
 * Aufruf: node scripts/fmt4/nachtrag-facetten.mjs [--nur-a] [--bericht]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIR = path.join(ROOT, 'data', 'fmt4');
const KORR = path.join(DIR, 'freigabe', 'datenkorrekturen.json');
const HEUTE = '2026-12-10';
const QUELLE = 'Datenvorschlag docs/datenpflege/2026-12-10-facetten-datenvorschlag.md';
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const profil = (k) => readJson(path.join(DIR, 'methoden', `${k}.json`));
const aktiv = (p, f) => p.aussagen.filter((a) => a.facette === f && a.stand === 'aktiv');

/** Teil A: [facette, kennungen, werte, begründung, vorschläge erledigt?] */
const A = [
  ['delivery.time', ['case-based-learning', 'gradual-release', 'kooperatives-skript', 'lernprodukt-galerie', 'numbered-heads-together', 'rosenshine-daily-review'], ['synchron'], 'Läuft gemeinsam im Raum oder in der Videokonferenz; delivery.place ist gesetzt, die Zeit fehlte.'],
  ['task.demand_level', ['cognitive-apprenticeship'], ['afb2', 'afb3'], 'Modellieren bis Exploration, endet im Transfer.'],
  ['task.demand_level', ['flipped'], ['afb1', 'afb2'], 'Ersterwerb vorab, Anwendung in Präsenz.'],
  ['task.demand_level', ['gradual-release'], ['afb1', 'afb2'], 'Vom Nachvollzug zur selbstständigen Anwendung.'],
  ['task.demand_level', ['kooperatives-skript'], ['afb1', 'afb2'], 'Zusammenfassen und Erläutern eines Textes.'],
  ['task.demand_level', ['mastery-learning-bloom'], ['afb1', 'afb2'], 'Lernziele mit Diagnose und Korrektur.'],
  ['task.demand_level', ['microlearning-spaced'], ['afb1'], 'Abruf kurzer Einheiten.'],
  ['task.demand_level', ['numbered-heads-together'], ['afb1', 'afb2'], 'Gemeinsame Antwort auf Fragen.'],
  ['task.demand_level', ['rosenshine-daily-review'], ['afb1'], 'Abruf von Vorwissen.'],
  ['task.demand_level', ['station-rotation-blended'], ['afb1', 'afb2'], 'Instruktion, Übung, Anwendung.'],
  ['feedback.source', ['cognitive-apprenticeship', 'gradual-release', 'rosenshine-daily-review'], ['fb-lehrkraft'], 'Coaching bzw. Kontrolle durch die Lehrkraft ist Teil der Methode.'],
  ['feedback.source', ['erfindungsaufgabe'], ['fb-lehrkraft'], 'Die Rückmeldung kommt mit der anschließenden Instruktion (feedback.timing verzögert ist gesetzt).'],
  ['feedback.source', ['fuenf-finger-feedback'], ['peer'], 'Lernende geben einander und der Lehrkraft Rückmeldung.'],
  ['performance.action', ['amerikanische-debatte'], ['act.justify'], 'Vorhandener Vorschlag passt zur Beschreibung; ohne aktive Lernhandlung findet die Suche die Methode nicht.', true],
  ['performance.action', ['kreatives-schreiben'], ['act.create'], 'Vorhandener Vorschlag passt zur Beschreibung; ohne aktive Lernhandlung findet die Suche die Methode nicht.', true],
  ['performance.action', ['methodische-uebungsreihe', 'spielform-zielspiel'], ['act.perform_movement'], 'Vorhandener Vorschlag passt zur Beschreibung; ohne aktive Lernhandlung findet die Suche die Methode nicht.', true],
  ['performance.action', ['multiple-choice-test', 'vokabeltest-kurzkontrolle'], ['act.recall'], 'Vorhandener Vorschlag passt zur Beschreibung; ohne aktive Lernhandlung findet die Suche die Methode nicht.', true]
];

const neu = [];
/** Vorhandene FMT-3-Vorschläge werden an Ort und Stelle aktiviert (fmt3-freigaben.json), damit ihre Suchmerkmale bleiben. */
const fmt3Freigaben = [];
let n = 0;
const id = () => `K41-FN${String(++n).padStart(3, '0')}`;
for (const [facette, kennungen, werte, grund, vorschlag] of A) {
  for (const kennung of kennungen) {
    const p = profil(kennung);
    if (aktiv(p, facette).length) throw new Error(`${kennung} hat ${facette} schon aktiv – Vorschlag veraltet`);
    if (vorschlag) {
      for (const wert of werte) {
        if (!p.aussagen.some((a) => a.facette === facette && a.stand === 'vorschlag' && a.wert === wert)) throw new Error(`${kennung}: kein Vorschlag ${facette}=${wert}`);
        fmt3Freigaben.push({ kennung, facette, wert, freigegeben: HEUTE, begruendung: `Nachtrag Teil A: ${grund} (${QUELLE})` });
      }
      continue;
    }
    neu.push({
      id: id(),
      kennung,
      facette,
      hinzufuegen: werte,
      begruendung: `Nachtrag Teil A: ${grund} (${QUELLE})`,
      freigegeben: HEUTE,
      fmt3_abweichung: null
    });
  }
}

export const teilA = neu.length;
if (!process.argv.includes('--nur-a')) {
  const { teilB } = await import('./nachtrag-facetten-b.mjs');
  for (const k of teilB(profil)) neu.push({ id: id(), ...k, freigegeben: HEUTE, fmt3_abweichung: null });
}

fs.writeFileSync(path.join(DIR, 'freigabe', 'fmt3-freigaben.json'), JSON.stringify(fmt3Freigaben, null, 2) + '\n');
const korr = readJson(KORR);
korr.korrekturen = korr.korrekturen.filter((k) => !k.id.startsWith('K41-FN')).concat(neu);
fs.writeFileSync(KORR, JSON.stringify(korr, null, 2) + '\n');
console.log(`${neu.length} Korrekturen K41-FN… geschrieben (Teil A: ${teilA}), ${fmt3Freigaben.length} Vorschläge zur Aktivierung in fmt3-freigaben.json.`);
if (process.argv.includes('--bericht')) for (const k of neu) console.log(`${k.id}\t${k.kennung}\t${k.facette}\t${JSON.stringify(k.hinzufuegen)}\t${k.begruendung}`);
