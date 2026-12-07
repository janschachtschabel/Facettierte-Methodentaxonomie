#!/usr/bin/env node
/**
 * FMT 4.1 – moves the rule knowledge of FMT 4.0 E3–E8 (zuordnung.ts, commits bb37ec3..beb8809) into the method profiles.
 *
 * E8 named 58 methods by id inside the engine. Each id check becomes a statement on a registered facet, with the rule it
 * came from as `grund`. The statements are active so that the engine keeps its behaviour; the list in
 * data/fmt4/freigabe/regelwissen-e3-e8.json asks for the confirmation of each (freigegeben: null until confirmed).
 *
 * Usage:  node scripts/fmt4/regelwissen.mjs            writes statements into data/fmt4/methoden and the approval list
 *         node scripts/fmt4/regelwissen.mjs --pruefen  exits 1 when a profile lacks a statement of the list
 * Afterwards: node scripts/fmt4/projektion.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const METHODEN = path.join(ROOT, 'data', 'fmt4', 'methoden');
const LISTE = path.join(ROOT, 'data', 'fmt4', 'freigabe', 'regelwissen-e3-e8.json');
const QUELLE = 'regel:e3-e8';
const COMMITS = 'bb37ec3..beb8809';

/** [facette, wert, rolle, regel in E8, kennungen] */
const REGELN = [
  ['sequencing.position', 'einstieg', 'bedingung', 'isWarmup: Aufwärmen und tägliche Wiederholung nur an erster Stelle (+3.0).', ['aufwaermen', 'spiral-wiederholung', 'rosenshine-daily-review']],
  ['sequencing.position', 'abschluss', 'bedingung', 'isClosingOnly: Ausstiegs- und Rückmeldemethoden nur an letzter Stelle (+3.0).', ['exit-ticket', 'cool-down-auswertung', 'fuenf-finger-feedback', 'votum-ei', 'one-minute-paper']],
  ['participation.exposure', 'positionierung', 'bedingung', 'Positionierungsmethoden nicht bei sensiblem Thema, Gefahrstoffen oder Maschinensicherheit (+3.5).', ['ampelspiel', 'positionslinie', 'vier-ecken-methode']],
  ['method.family', 'modellieren-ausblenden', 'hinweis', 'Lösungsbeispiele und Gradual Release nicht in derselben Stunde (+3.5).', ['loesungsbeispiele', 'gradual-release']],
  ['method.family', 'entdecken-induktiv', 'hinweis', 'Induktives Entdecken und entdeckendes Lernen nicht in derselben Stunde (+3.5).', ['induktives-entdecken', 'entdeckendes-lernen']],
  ['method.family', 'kriterienraster', 'hinweis', 'RUBRIC_FAMILY: höchstens ein Raster je Stunde (+3.5).', ['kompetenzraster-diagnose', 'kriteriales-rubric', 'selbstevaluation-bogen']],
  ['method.family', 'galerie', 'hinweis', 'GALLERY_FAMILY: höchstens ein Galerierundgang je Stunde (+3.5).', ['galeriemethode', 'lernprodukt-galerie', 'museumsgang']],
  ['selection.occasion', 'kontroverse', 'bedingung', 'Positionslinie und Vier Ecken nur bei Meinungs- oder Streitfrage (+3.2).', ['positionslinie', 'vier-ecken-methode']],
  ['selection.occasion', 'medienproduktion', 'bedingung', 'Medienproduktion nur, wenn ein Medienprodukt gewünscht ist (+3.5).', ['stop-motion-erklaerfilm', 'podcast-produktion', 'erklaervideo']],
  ['selection.occasion', 'programmieren', 'bedingung', 'Pair Programming nur bei einem Programmierthema (+3.2).', ['pair-programming']],
  ['selection.occasion', 'theater', 'bedingung', 'Theatermethoden nur bei Theater- oder Szenenanlass (+3.5).', ['forumtheater', 'stegreiftheater', 'standbild']],
  ['selection.occasion', 'karikatur', 'bedingung', 'Karikaturanalyse nur bei Karikatur oder Bildanalyse (+3.0).', ['karikatur-bildanalyse']],
  ['selection.occasion', 'tandem', 'bedingung', 'Tandemlernen nur bei Tandem- oder Austauschanlass (+3.0).', ['tandem-lernen']],
  ['selection.occasion', 'beratungskontext', 'bedingung', 'Supervision und kollegiale Fallberatung nur in Beratungsberufen (+3.0).', ['supervision-gruppe', 'kollegiale-fallberatung']],
  ['selection.occasion', 'kreativ', 'bedingung', 'FMT 4.1: Kreativ-Sperre aus E4 auf Ideenfindungsmethoden eingegrenzt (Hauptzweck Gestaltung laut Typisierung 3.2.9); E4 traf alle 35 Methoden mit Ansatz kreativ (+3.2).', ['bisoziation', 'brainstorming', 'brainwriting-635', 'collective-notebook', 'design-thinking', 'freinet-druckerei', 'kreatives-schreiben', 'morphologischer-kasten', 'nominal-group-technique', 'osborn-checkliste', 'provokationstechnik', 'reverse-brainstorming', 'scamper', 'synektik', 'walt-disney-methode', 'zukunftswerkstatt']],
  ['selection.occasion', 'debatte', 'bedingung', 'Pro-Contra-Debatte nur bei Debattenanlass (+3.2).', ['pro-contra-debatte']],
  ['selection.excluded_occasion', 'gefahrstoff', 'hinweis', 'Kein Freihandexperiment mit Gefahrstoffen (+4.0).', ['freihandexperiment']],
  ['selection.excluded_occasion', 'gefahrstoff-ungeschuetzt', 'hinweis', 'Kein Schülerexperiment mit Gefahrstoffen ohne Schutzausstattung (+4.0).', ['entdeckendes-lernen', 'experiment']],
  ['selection.excluded_occasion', 'maschinensicherheit', 'hinweis', 'Keine Peer-Anleitung bei Maschinensicherheit (+3.2).', ['peer-tutoring']],
  ['selection.excluded_occasion', 'theorie-wirtschaft-ethik', 'hinweis', 'Keine Vorführmethode in rein theoretischer Wirtschafts-, Rechts- oder Ethikstunde (+3.5).', ['vorfuehrung-rueckmeldung', 'demonstration-nachmachen']],
  ['selection.excluded_occasion', 'zeichnen-ohne-bewegung', 'hinweis', 'Vormachen und Nachmachen nicht im bildnerischen Kunstunterricht ohne Bewegung (+3.2).', ['demonstration-nachmachen']],
  ['selection.excluded_occasion', 'perspektivkonstruktion', 'hinweis', 'Keine offene Gestaltungsaufgabe bei konstruktivem Zeichnen (+3.0).', ['gestaltungsaufgabe-gruppen']],
  ['selection.excluded_occasion', 'latein', 'hinweis', 'Kein Sprachtandem in Latein oder Altgriechisch (+3.0).', ['tandem-lernen']],
  ['selection.excluded_occasion', 'programmieren-im-rechnerraum', 'hinweis', 'Kein Plakat oder Poster beim Programmieren im Rechnerraum (+3.2).', ['lernplakat', 'poster-session']],
  ['selection.excluded_occasion', 'schrift-gering', 'hinweis', 'Kooperatives Skript und Exzerpieren nicht bei sehr geringer Schriftsprache (+3.2).', ['kooperatives-skript', 'text-exzerpieren']],
  ['representation.channel', 'auditiv', 'angebot', 'Vortragsmethoden nicht bei Hörbeeinträchtigung oder schlechter Akustik (+3.5).', ['vortrag-prompts', 'lehrervortrag', 'vorlesung-klassisch', 'impulsreferat']],
  ['education.grade_min', 3, 'hinweis', 'isKlasse12: nicht in Klasse 1 und 2 (+3.2).', ['aktives-zuhoeren', 'text-exzerpieren', 'positionslinie', 'vier-ecken-methode']],
  ['education.grade_min', 5, 'hinweis', 'Nicht in der Primarstufe (+3.2).', ['egg-race']],
  ['education.grade_min', 7, 'hinweis', 'Nicht in der Primarstufe und nicht in Klasse 5 und 6 (+3.2).', ['case-based-learning']],
  ['education.grade_min', 11, 'hinweis', 'Poster-Session erst ab Sekundarstufe II (+3.2).', ['poster-session']],
  ['education.school_oriented', true, 'hinweis', 'Schulgeprägte Methoden nicht in Hochschule und Erwachsenenbildung (+3.2).', ['mystery-methode', 'concept-cartoon', 'lernplakat', 'aktuelle-stunde', 'zwei-sterne-ein-wunsch', 'fuenf-finger-feedback']],
  ['requirements.learner_devices', 'rechnerarbeit', 'bedingung', 'Pair Programming nicht ohne Rechner (+3.5).', ['pair-programming']],
  ['requirements.learner_devices', 'medienproduktion', 'bedingung', 'Medienproduktion nicht ohne Rechner (+3.5).', ['stop-motion-erklaerfilm', 'podcast-produktion', 'erklaervideo']],
  ['requirements.learner_devices', 'online-werkzeug', 'bedingung', 'Live-Abstimmung nur, wenn Geräte genannt sind und Internet da ist (+3.5).', ['live-abstimmung']]
];

/** Ids E8 named that are not in the catalogue (dead references, dropped). */
export const TOTE_KENNUNGEN = ['forschungszirkel', 'karikaturenanalyse', 'tandem-sprachlernen'];

const pfad = (k) => path.join(METHODEN, `${k}.json`);
const gleich = (a, facette, wert) => a.facette === facette && JSON.stringify(a.wert) === JSON.stringify(wert) && a.quelle === QUELLE;

function eintraege() {
  return REGELN.flatMap(([facette, wert, rolle, regel, kennungen]) => kennungen.map((kennung) => ({ kennung, facette, wert, rolle, regel })));
}

const istHaupt = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (istHaupt) {
  const pruefen = process.argv.includes('--pruefen');
  const fehlt = [];
  let neu = 0;
  for (const e of eintraege()) {
    if (!fs.existsSync(pfad(e.kennung))) throw new Error(`Unbekannte Methode ${e.kennung}`);
    const p = JSON.parse(fs.readFileSync(pfad(e.kennung), 'utf8'));
    if (p.aussagen.some((a) => gleich(a, e.facette, e.wert))) continue;
    if (pruefen) { fehlt.push(`${e.kennung}: ${e.facette}=${JSON.stringify(e.wert)}`); continue; }
    p.aussagen.push({ facette: e.facette, wert: e.wert, rolle: e.rolle, stand: 'aktiv', review: 'aus_code_uebernommen', quelle: QUELLE, regel: e.regel });
    fs.writeFileSync(pfad(e.kennung), JSON.stringify(p, null, 2) + '\n');
    neu++;
  }
  if (pruefen) {
    if (fehlt.length) { console.error(fehlt.join('\n')); process.exit(1); }
    console.log('Regelwissen vollständig in den Profilen.');
  } else {
    const liste = eintraege().map((e) => ({ ...e, quelle: QUELLE, commits: COMMITS, freigegeben: null }));
    fs.writeFileSync(
      LISTE,
      JSON.stringify(
        {
          hinweis:
            'FMT 4.1: Regelwissen aus zuordnung.ts (E3–E8), als aktive Aussagen in die Profile übernommen, damit die Zuordnung gleich bleibt. Bitte je Eintrag bestätigen (freigegeben: true) oder ablehnen (false); abgelehnte Einträge werden mit scripts/fmt4/freigabe-anwenden.mjs entfernt.',
          tote_kennungen: TOTE_KENNUNGEN,
          anzahl: liste.length,
          eintraege: liste
        },
        null,
        2
      ) + '\n'
    );
    console.log(`Regelwissen: ${neu} Aussagen neu, ${liste.length} in der Freigabeliste.`);
  }
}
