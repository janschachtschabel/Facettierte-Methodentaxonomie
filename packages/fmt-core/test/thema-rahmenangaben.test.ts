import { describe, expect, it } from 'vitest';
import { extractSubjectAndTopic } from '../src/index.js';

/**
 * Gemeinsamer Test 2026-12-24: Angaben zu Teilgruppen und „Fach + Klassenzahl“ gerieten ins Thema und standen danach
 * in Überschriften, in jedem Schritttext und im Suchbegriff für WirLernenOnline.
 */
describe('Rahmenangaben gehören nicht ins Thema', () => {
  it.each([
    ['Berufsschule Medizinische Fachangestellte (MFA): Blutentnahme vorbereiten und Patienten aufklären, 90 min, Übungsraum, 20 Azubis, 4 davon mit DaZ', 'Blutentnahme vorbereiten und Patienten aufklären'],
    ['Mathe 7. Klasse, Prozentrechnung wiederholen und üben, 45 Minuten, 26 Schüler, 4 davon mit DaZ', 'Prozentrechnung wiederholen und üben'],
    ['Deutsch 6. Klasse, Fabeln, 90 min, zwei Schüler mit Lese-Rechtschreib-Schwäche', 'Fabeln'],
    ['Deutsch 6. Klasse, Fabeln, 90 min, zwei davon mit LRS', 'Fabeln'],
    ['Englisch 8, Berufe und Hobbys, 45 Minuten', 'Berufe und Hobbys'],
    ['Ethik 9: Leben mit 5 Euro am Tag, 45 min', 'Leben mit 5 Euro am Tag']
  ])('%s', (text, thema) => {
    expect(extractSubjectAndTopic(text).thema).toBe(thema);
  });

  it.each([
    ['Biologie Klasse 9, Leben mit Diabetes, 45 min', 'Leben mit Diabetes'],
    ['Musik Klasse 8, Musik der 80er Jahre, 45 min', 'Musik der 80er Jahre'],
    ['Deutsch Klasse 5, Zwei Freunde mit Geheimnis, 45 min', 'Zwei Freunde mit Geheimnis']
  ])('das Thema bleibt wörtlich: %s', (text, thema) => {
    expect(extractSubjectAndTopic(text).thema).toBe(thema);
  });
});
