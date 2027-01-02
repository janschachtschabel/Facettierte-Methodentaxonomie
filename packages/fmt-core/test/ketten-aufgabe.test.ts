/**
 * Test 300 (2026-12-05): Ketten nach Aufgabe. Experimentieren und Sprechen üben haben eigene Ketten; ein Aufgabenwort im
 * Text wählt sie. Die typischen Methoden eines Schritts (KettenSchritt.methoden) können den Schritt füllen und erreichen
 * sein Ziel, sonst wäre der Vorzug wirkungslos oder der Ablauf ungültig.
 */
import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const blocks = new Map(D.bausteine.map((b) => [b.kennung, b]));
const WISSENSARTEN = ['fakten', 'konzepte', 'prozeduren', 'einstellungen', 'psychomotorik', 'metakognitiv'];
const implies = new Map<string, string[]>();
const lernzustand = D.schemes.find((x) => x.id === 'lernzustand') as unknown as { werte: Array<{ id: string; impliziert?: string[] }> };
for (const s of lernzustand.werte) implies.set(s.id, s.impliziert || []);
const erreicht = (states: string[], ziel: string) => states.includes(ziel) || states.some((s) => (implies.get(s) || []).includes(ziel));

describe('Typische Methoden der Kettenschritte', () => {
  const eintraege = D.ketten.flatMap((k) => k.schritte.flatMap((st) => (st.methoden || []).map((m) => ({ k: k.id, st, m }))));
  it('es gibt sie für Experimentieren, Sprechen üben, Urteilsbildung und die Entwurfsketten', () => {
    expect(new Set(eintraege.map((e) => e.k))).toEqual(new Set(['experiment', 'sprechen', 'urteilsbildung', 'erfahrung', 'simulation', 'rezeption', 'aufgabenbasiert', 'quellenarbeit', 'text-medienanalyse', 'diagnostizieren-foerdern', 'spielbasiert', 'design-zyklus', 'peer-review-feedback', 'pruefungsvorbereitung', 'flipped-qa', 'sel-regulation', 'erkundung', 'recherche', 'auftakt', 'entscheiden', 'angebot-unter-drei']));
  });
  // Der Kreis eröffnet das Angebot für Kinder unter drei; im Katalog führt er nur zu „lernen-reflektiert“. Die Liste ist so gemessen
  // (Kontrolle K1c, docs/qualitaet/2027-01-02-mindestdauern.md), der Randschritt verlangt das Ziel beim Planen nicht.
  const OHNE_ZIEL = new Set(['angebot-unter-drei/ukd2/gespraechskreis']);
  it.each(eintraege.map((e) => [`${e.k}/${e.st.id}/${e.m}`, e] as const))('%s füllt den Schritt und erreicht sein Ziel', (n, { st, m }) => {
    const b = blocks.get(m);
    expect(b, m).toBeDefined();
    expect(b!.eintragsart === 'hilfe').toBe(false);
    expect(b!.lernfunktion.some((f) => st.funktion.includes(f))).toBe(true);
    if (st.rolle !== 'rand' && st.wissensart?.length) expect((b!.aufgabe || []).some((w) => WISSENSARTEN.includes(w) && st.wissensart!.includes(w))).toBe(true);
    expect(erreicht(b!.nachbedingung || [], st.ziel)).toBe(!OHNE_ZIEL.has(n));
  });
});

describe('Aufgabenwörter wählen die Kette', () => {
  const kette = (text: string) => {
    const r = M.zuordnen({ text });
    return r.modus === 'ablauf' ? r.kette?.id : r.modus;
  };
  it.each([
    ['Physik Klasse 9, Ohmsches Gesetz experimentell herleiten, 90 min, Physikraum', 'experiment'],
    ['Chemie 9. Klasse: Säuren und Basen mit Rotkohlsaft als Indikator testen, 90 Min, Chemiefachraum', 'experiment'],
    ['Sachunterricht 3. Klasse: Stromkreis bauen mit Batterie, Kabeln und Glühbirne, 90 min', 'experiment'],
    ['Englisch 4. Klasse: At the restaurant – kurze Dialoge bestellen und bezahlen üben, 45 Min', 'sprechen'],
    ['Berufsschule Einzelhandel: Verkaufsgespräch – Bedarfsermittlung und Einwandbehandlung, 90 min', 'sprechen'],
    ['Medizin Skills Lab: Anamnesegespräch mit Simulationspatienten üben, 90 min, 8 Studierende', 'sprechen']
  ])('%s → %s', (text, id) => {
    expect(kette(text)).toBe(id);
  });
  it('ein Gedankenexperiment, eine Experimentalvorlesung, Farbexperimente in Kunst und eine Titration wählen sie nicht', () => {
    expect(M.lesen('Physik Klasse 10: Gedankenexperiment zum Zwillingsparadoxon, 45 Minuten').kriterien.zieltyp).toBeUndefined();
    expect(M.lesen('Universität Physik Experimentalvorlesung Thermodynamik, 90 Min, 140 Studierende').kriterien.zieltyp).toBeUndefined();
    expect(M.lesen('Kunst Klasse 5: mit Primärfarben experimentieren, 90 Minuten').kriterien.zieltyp).toBeUndefined();
    expect(kette('Chemie Q1 Titration im Labor, Schülerversuch, Doppelstunde')).toBe('fertigkeit-bewegung');
    expect(M.lesen('Geschichte Klasse 6: sich vorstellen, wie Kinder im Mittelalter lebten, 45 Minuten').kriterien.zieltyp).toBeUndefined();
  });
  it('der Experiment-Schritt nimmt ein echtes Experiment, der Sprechschritt Nachsprechen oder Rollenspiel', () => {
    const r = M.zuordnen({ text: 'Physik Klasse 9, Ohmsches Gesetz experimentell herleiten, 90 min, Physikraum' });
    const ids = r.modus === 'ablauf' ? (r.arrangement!.ablauf as { teile: Array<{ baustein?: string }> }).teile.map((n) => n.baustein) : [];
    expect(ids).toContain('experiment');
    expect(r.pruefung?.gueltig).toBe(true);
    const s = M.zuordnen({ text: 'Französisch 6. Klasse: Sich vorstellen und nach dem Befinden fragen, 45 Min., 24 SuS' });
    const sid = s.modus === 'ablauf' ? (s.arrangement!.ablauf as { teile: Array<{ baustein?: string }> }).teile.map((n) => n.baustein) : [];
    expect(sid).toContain('chorsprechen');
    expect(s.pruefung?.gueltig).toBe(true);
  });
});
