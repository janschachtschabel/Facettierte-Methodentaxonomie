import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator, extractSubjectAndTopic } from '../src/index.js';
import { pruefeAblauf, RAND_SPIEL, zeigtLernstand } from '../src/ablaufpruefung.js';
import type { AblaufMatchResult, EinsatzNode, WiederkehrNode } from '../src/types.js';
import { JAN10 } from './jan-szenarien.js';

/**
 * Ablaufvorschläge für Jans zehn Szenarien vom 2026-12-04, nach der Korrektur des Vorschlags: kein Vorprodukt fehlt,
 * Einstieg und Abschluss werden nicht gestreckt, die Wiederkehr nimmt eine andere Methode, und die Antwort trägt die
 * Ablaufprüfung.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const blocks = new Map(D.bausteine.map((b) => [b.kennung, b]));

const ergebnis = JAN10.map((text) => M.zuordnen({ text }) as AblaufMatchResult);
const teile = (r: AblaufMatchResult) => (r.arrangement!.ablauf as { teile: Array<EinsatzNode | WiederkehrNode> }).teile;
const einsaetze = (r: AblaufMatchResult) => teile(r).filter((n): n is EinsatzNode => n.typ === 'Einsatz');
const [deutsch, biologie, englisch, geschichte, physik, kunst, erdkunde] = ergebnis;

describe('Jans Szenarien: der Ablaufvorschlag nach der Korrektur', () => {
  it('alle zehn sind Abläufe, und die Antwort trägt die Ablaufprüfung', () => {
    for (const r of ergebnis) {
      expect(r.modus).toBe('ablauf');
      expect(r.ablaufBefunde).toEqual(pruefeAblauf(r.arrangement!, D));
    }
  });

  it('keine Methode ohne ihr Vorprodukt, keine Wiederholung, auch nicht in der Wiederkehr', () => {
    for (const r of ergebnis) {
      expect(r.ablaufBefunde!.filter((b) => b.art === 'voraussetzung' || b.art === 'wiederholung'), r.kette?.id).toEqual([]);
    }
    expect(einsaetze(geschichte).map((n) => n.baustein)).not.toContain('textlupe');
    expect(einsaetze(kunst).map((n) => n.baustein)).not.toContain('peer-feedback-rubric');
    const w = teile(physik).find((n): n is WiederkehrNode => n.typ === 'Wiederkehr');
    expect(einsaetze(physik).map((n) => n.baustein)).not.toContain(w?.baustein);
  });

  it('die Wiederkehr wiederholt verteilt: keine Methode, die nur direkt nach der Arbeit trägt', () => {
    const texte = [
      'Mathematik Klasse 4, 45 Minuten: Die Kinder unterscheiden Flächeninhalt und Umfang von Rechtecken.',
      'Biologie Klasse 6, 45 Minuten: Die Lernenden vergleichen die Merkmale der Wirbeltierklassen.',
      'Französisch Klasse 8, 45 Minuten: passé composé, die Lernenden erklären die Wahl von avoir oder être.',
      ...JAN10
    ];
    const wieder = texte
      .flatMap((text) => teile(M.zuordnen({ text }) as AblaufMatchResult))
      .filter((n): n is WiederkehrNode => n.typ === 'Wiederkehr')
      .map((n) => blocks.get(n.baustein)!);
    expect(wieder.length).toBeGreaterThan(3);
    expect(wieder.filter((b) => b.sequenz?.includes('massiert') && !b.sequenz.includes('verteilt')).map((b) => b.kennung)).toEqual([]);
  });

  it('nach dem Experiment sichert die Klasse das Ergebnis im Plenum', () => {
    const r = M.zuordnen({
      text: 'Physik Klasse 8, 90 Minuten: Die Lernenden untersuchen im Experiment, wovon die Schwingungsdauer eines Pendels abhängt.',
      zieltyp: 'experiment'
    }) as AblaufMatchResult;
    expect(einsaetze(r).find((n) => n.kettenschritt === 'x5')?.baustein).toBe('ergebnissicherung-plenum');
  });

  it('Einstieg und Abschluss bleiben nahe an der Mindestdauer ihrer Methode', () => {
    for (const r of [geschichte, kunst, biologie]) {
      const kette = D.ketten.find((k) => k.id === r.kette?.id)!;
      for (const n of einsaetze(r)) {
        if (kette.schritte.find((s) => s.id === n.kettenschritt)?.rolle !== 'rand') continue;
        expect(n.dauerMin!, n.baustein).toBeLessThanOrEqual(blocks.get(n.baustein)!.dauerMin + RAND_SPIEL);
      }
    }
  });

  it('Geschichte, 90 min: der Vortrag ist höchstens 20 min lang', () => {
    const vortrag = einsaetze(geschichte).find((n) => n.baustein === 'vortrag-prompts');
    expect(vortrag?.dauerMin ?? 0).toBeLessThanOrEqual(20);
  });

  it('Erdkunde: die Cocktail-Party hat Zeit für ihre Runden', () => {
    const c = einsaetze(erdkunde).find((n) => n.baustein === 'cocktail-party');
    expect(c?.dauerMin ?? 6).toBeGreaterThanOrEqual(6);
  });

  it('Englisch: keine rein passive Methode in einer Arbeitsphase', () => {
    expect(englisch.ablaufBefunde!.some((b) => b.art === 'phasenpassung')).toBe(false);
  });

  it('Kunst: „Lernstand feststellen“ mit einer Methode, die den Lernstand an Aufgaben zeigt', () => {
    const e5 = einsaetze(kunst).find((n) => n.kettenschritt === 'e5')!;
    expect(zeigtLernstand(blocks.get(e5.baustein)!)).toBe(true);
  });

  it('Deutsch: der Kurztransfer bleibt in seiner Höchstdauer', () => {
    // Seit eine kurze Stunde die Schlussreflexion auslässt (2026-12-11), bekommt der Kurztransfer freie Minuten bis zu
    // seiner Höchstdauer (12), nicht darüber.
    const k4 = einsaetze(deutsch).find((n) => n.baustein === 'blitz-anwendung');
    expect(k4?.dauerMin ?? 0).toBeLessThanOrEqual(blocks.get('blitz-anwendung')!.dauerMax);
  });

  it('nicht verplante Zeit sagt die Antwort, statt Methoden zu strecken', () => {
    for (const r of ergebnis) {
      const frei = (Number(r.kriterien.zeitMin) || 0) - r.pruefung!.dauerMin;
      const satz = (r.annahmen || []).find((x) => /min der Stunde sind nicht verplant/.test(x));
      if (frei >= 5) expect(satz, r.kette?.id).toMatch(new RegExp(`^${frei} min`));
      else expect(satz).toBeUndefined();
    }
  });
});

describe('Fach aus „…unterricht“ (Titel „Kunst:“ über einer Erdkundestunde)', () => {
  it('liest das Fach auch aus zusammengesetzten Wörtern', () => {
    const faecher = JAN10.map((t) => extractSubjectAndTopic(t).fach);
    expect(faecher).toEqual([
      'Deutsch',
      'Biologie',
      'Englisch',
      'Geschichte',
      'Physik',
      'Kunst',
      'Geografie',
      'Mathematik',
      'Sachunterricht',
      'Musik'
    ]);
    expect(extractSubjectAndTopic('Religionsunterricht Klasse 5: Schöpfung').fach).toBe('Religion');
    // Eine Geschichte ist kein Fach, ein Geschichtsbuch auch nicht.
    expect(extractSubjectAndTopic('Deutsch Klasse 3: die Geschichte vom kleinen Drachen').fach).toBe('Deutsch');
    expect(extractSubjectAndTopic('Mit dem Geschichtsbuch arbeiten, Klasse 7').fach).toBeNull();
  });

  it('ein Teil, der nur das Fach nennt, gehört nicht zum Thema', () => {
    expect(extractSubjectAndTopic('Geschichtsunterricht, Das Leben im alten Rom, 90 Minuten').thema).toBe('Das Leben im alten Rom');
  });
});
