import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const lies = (text: string) => M.lesen(text).kriterien as { raum?: string; raumzeit?: string[] };

// "Online" names a tool or a topic far more often than the setting of the lesson. Only the setting makes the lesson a
// remote one, which excludes every method that needs the group in one room.
describe('Online als Termin oder als Werkzeug', () => {
  it.each([
    'Biologie Klasse 8: Blut, Arbeitsergebnisse mit einem Online-Quiz selbst kontrollieren',
    'Erdkunde Klasse 7: Klimawandel, Daten aus einem Online-Portal auswerten',
    'Deutsch Klasse 9: Informationen online recherchieren',
    'Mathematik Klasse 9: GeoGebra-Arbeitsblätter (online), Arbeitsblatt',
    'Wirtschaft Klasse 10: Widerruf beim Online-Kauf',
    'Politik Klasse 9: Verlauf einer Online-Diskussion untersuchen',
    'Informatik Klasse 8: Einführung in den Online-Kurs zum Internet der Dinge',
    'Mathematik Klasse 6: Distanz zwischen zwei Punkten messen',
    'Sport Klasse 10: Distanz laufen und Tempo halten',
    'Musik Klasse 8: Rhythmus in Gruppen, auch online durchführbar',
    'Fortbildung zu KI, präsent oder online',
    'Englisch Klasse 8: Dialoge üben, auch im Distanzunterricht möglich',
    'Ethik Klasse 9: Erfahrungen aus der Zeit im Distanzlernen besprechen',
    'Erdkunde Klasse 7: Klima, Hausaufgabe: zu Hause am Rechner recherchieren',
    'Physik Klasse 9: Wirkung einer Kraft auf Distanz prüfen',
    'Seminar: Wie plant man Online-Lehre? Merkmale sammeln',
    'Deutsch Klasse 9: Werbung in verschiedenen Medien (Radio, online, Plakat)',
    'Wirtschaft: Anzeigen vergleichen: print, online, social media',
    'Chemie Klasse 8: Versuch zu Hause mit Haushaltsmaterial',
    'Deutsch Klasse 7: Schreiben über Distanzunterricht während der Pandemie'
  ])('Präsenz bleibt möglich: %s', (text) => {
    const k = lies(text);
    expect(k.raumzeit ?? []).not.toContain('distanz');
    expect(k.raum).not.toBe('digital');
  });

  it.each([
    'Online-Seminar Statistik, Studierende, 60 Minuten',
    'Onlineseminar Zeitmanagement, Erwachsenenbildung',
    'Universität Online-Vorlesung Einführung in die Statistik, 90 Min',
    'VHS Online-Kurs Spanisch A1, 90 Minuten',
    'Englisch Klasse 10, online, 45 Minuten',
    'Der Unterricht findet online statt, Klasse 9 Geschichte',
    'Geschichte Klasse 9 online unterrichten',
    'Online über Zoom: Argumentieren üben, Klasse 9',
    'Erdkunde Klasse 7 Plattentektonik im Distanzunterricht',
    'Englisch Klasse 10 per Videokonferenz',
    'Mathematik Klasse 8 im Fernunterricht',
    'Geschichte, 20 Teilnehmende, online',
    'Politik Klasse 9: in Sechserteams von zu Hause online arbeiten',
    'Erdkunde Klasse 7: jedes Kind recherchiert zu Hause am Rechner',
    'Geschichte Klasse 8 im Homeschooling',
    'Geschichte Klasse 9: Quellenarbeit über Zoom'
  ])('Distanz: %s', (text) => {
    const k = lies(text);
    expect(k.raumzeit).toContain('distanz');
  });

  it('Bei einem Online-Quiz bleiben Methoden im Raum Kandidaten', () => {
    const ohne = M.zuordnen({ text: 'Biologie Klasse 8: Blut, 45 Minuten', modus: 'ablauf' });
    const mit = M.zuordnen({ text: 'Biologie Klasse 8: Blut, mit Online-Quiz, 45 Minuten', modus: 'ablauf' });
    expect(mit.kriterien.raum ?? null).toBe(ohne.kriterien.raum ?? null);
    expect(mit.kriterien.raumzeit ?? null).toBe(ohne.kriterien.raumzeit ?? null);
  });
});
