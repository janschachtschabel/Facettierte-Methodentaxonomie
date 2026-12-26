/** Ziele und Wünsche aus dem Text verändern die Hilfen der Teilgruppen (Binnendifferenzierung 2026-12-26). */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadFmtData } from '../src/load-data.js';
import {
  adaptScenario,
  QUICK_LEARNER_GROUP_PROFILES,
  schnellprofilGruppe,
  teilgruppenAntworten,
  wunschAusText,
  type PhasenAntwort
} from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const regelsatz = { teilgruppen: D.teilgruppen, regeln: D.regeln, schemes: D.schemes };
const UEBEN = 'einzelarbeit-uebung';
const VORTRAG = 'lehrervortrag';

function antwort(preset: string, methode: string, text = ''): PhasenAntwort {
  const p = QUICK_LEARNER_GROUP_PROFILES.find((x) => x.id === preset)!;
  const g = { ...schnellprofilGruppe(p), id: p.id, label: p.label };
  const block = D.bausteine.find((x) => x.kennung === methode)!;
  return teilgruppenAntworten(D.bausteine, [{ key: 's', block, durationMin: 20 }], [g], { wunsch: wunschAusText(text) }, regelsatz)[0];
}
const ids = (a: PhasenAntwort) => a.hilfen.map((h) => h.id);

describe('wunschAusText', () => {
  it('liest Formen, Mindestziel und Ausgeschlossenes; ohne Angabe undefined', () => {
    expect(wunschAusText('Alle sollen mindestens die Grundaufgaben schaffen. Mit Tippkarten, ohne Wahlaufgaben.')).toEqual({
      gewuenscht: ['mindestziel', 'hilfen'],
      ausgeschlossen: ['wahl']
    });
    expect(wunschAusText('Mathe Klasse 6, Brüche')).toBeUndefined();
  });
});

describe('Wunsch verändert die Hilfen', () => {
  it.each([
    ['Alle sollen mindestens die Grundaufgaben schaffen.', 'vorwissen-gering', 'methode:pflichtkern'],
    ['Es gibt Tippkarten.', 'struktur', 'modifikation-hilfe'],
    ['Aufgaben in drei Niveaus', 'vorwissen-gering', 'komplexitaet-gestuft'],
    ['Wer fertig ist, macht Zusatzaufgaben.', 'vertiefung', 'methode:weiterfuehrend'],
    ['Mit Zeitzuschlag', 'tempo-langsam', 'bearbeitungszeit-langsam'],
    ['Es gibt Wahlaufgaben.', 'vertiefung', 'offenheit-halboffen'],
    ['Danach Fördergruppen bilden', 'vorwissen-gering', 'unterstuetzungsintensitaet-temporaer'],
    ['Satzanfänge liegen bereit', 'daz', 'sprachliche-unterstuetzung-wortschatz']
  ])('%s stellt für %s %s nach vorn', (text, preset, id) => {
    const a = antwort(preset, UEBEN, text);
    const liste = a.antwort === 'tausch' ? a.sonstHilfen! : a.hilfen;
    expect(liste[0]).toMatchObject({ id, wunsch: true, name: expect.any(String), abbau: expect.any(String) });
    expect(new Set(liste.map((h) => h.id)).size).toBe(liste.length);
    expect(a.grund).toMatch(/Im Text gewünscht:/);
  });

  it('wirkt nur bei passendem Bedarf: Tippkarten ändern nichts für die Vertiefungsgruppe', () => {
    expect(antwort('vertiefung', UEBEN, 'Es gibt Tippkarten.')).toEqual(antwort('vertiefung', UEBEN));
  });
  it('wirkt nicht, wo die Lernenden nur zuhören', () => {
    expect(antwort('vorwissen-gering', VORTRAG, 'Es gibt Tippkarten.')).toEqual(antwort('vorwissen-gering', VORTRAG));
  });
  it('ändert die Entscheidung über einen Methodentausch nicht', () => {
    for (const p of QUICK_LEARNER_GROUP_PROFILES) {
      const ohne = antwort(p.id, UEBEN);
      const mit = antwort(p.id, UEBEN, 'Tippkarten, Satzanfänge, Zusatzaufgaben und Zeitzuschlag');
      expect(mit.antwort === 'tausch', p.id).toBe(ohne.antwort === 'tausch');
      expect(mit.alternativen, p.id).toEqual(ohne.alternativen);
    }
  });
});

describe('Ausgeschlossenes', () => {
  it('ohne Tippkarten: eine andere Stütze statt der Tippkarten', () => {
    expect(ids(antwort('vorwissen-gering', 'partnerabgleich'))).toContain('methode:loesungsbeispiel');
    const a = antwort('vorwissen-gering', 'partnerabgleich', 'Bitte ohne Tippkarten.');
    expect(a.hilfen.length).toBeGreaterThan(0);
    expect(a.hilfen.map((h) => h.name).join()).not.toMatch(/Tippkarten|Gestufte Hilfe/);
    // Das Lösungsbeispiel bleibt, nur ohne die Karten.
    expect(antwort('vorwissen-gering', UEBEN, 'Bitte ohne Tippkarten.').hilfen[0].name).toMatch(/^Ausgearbeitetes Lösungsbeispiel zu „/);
  });
  it('ohne Zusatzaufgaben: die schnelle Gruppe bekommt keine, und der Grund sagt warum', () => {
    const a = antwort('tempo-schnell', UEBEN, 'Keine Zusatzaufgaben.');
    expect(a.antwort).toBe('passt');
    expect(a.grund).toMatch(/ausgeschlossen/);
  });
});

it('adaptScenario liest den Wunsch aus dem Szenariotext', () => {
  const plan = (text: string) =>
    adaptScenario(D, { scenarioText: text, phasen: [{ key: 'a', phaseLabel: 'Üben', baustein: UEBEN, durationMin: 20 }] })
      .phasenAnpassungen[0].teilgruppenImpulse.find((x) => x.groupId === 'vorwissen-gering')!;
  const basis = 'Mathe Klasse 6. Fünf Kinder haben große Lücken in den Grundlagen.';
  expect(plan(basis).hilfen[0].id).not.toBe('methode:pflichtkern');
  expect(plan(`${basis} Alle sollen mindestens die Grundaufgaben schaffen.`).hilfen[0].id).toBe('methode:pflichtkern');
});
