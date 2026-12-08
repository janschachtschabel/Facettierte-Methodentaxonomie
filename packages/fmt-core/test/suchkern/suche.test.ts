import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { ladeSuche, ladeSuchdaten } from '../../src/suchkern/suche-laden.js';
import { suchdatenAusSuchkern } from '../../src/suchkern/suche-daten.js';
import { erstelleSuche, type SuchkernSuche } from '../../src/suchkern/suche.js';
import { SuchkernEingabeFehler, fehlerAntwort, pruefeEingabe } from '../../src/suchkern/vertrag.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HERE, '..', '..', '..', '..', 'data');
const FMT4 = path.join(DATA, 'fmt4');
const lies = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));

let suche: SuchkernSuche;
beforeAll(() => {
  suche = ladeSuche(DATA);
});

function fehlerVon(f: () => unknown): SuchkernEingabeFehler {
  try {
    f();
  } catch (e) {
    if (e instanceof SuchkernEingabeFehler) return e;
    throw e;
  }
  throw new Error('kein Eingabefehler');
}

describe('Beispiele des Entwicklerpakets gegen die Antwort- und Fehlerschemas', () => {
  const ajv = new Ajv2020({ strict: false, validateFormats: false, allErrors: true });
  const antwortSchema = ajv.compile(lies(path.join(FMT4, 'suche', 'schemas', 'antwort.schema.json')));
  const fehlerSchema = ajv.compile(lies(path.join(FMT4, 'suche', 'schemas', 'fehler.schema.json')));
  const eingabeSchema = ajv.compile(lies(path.join(FMT4, 'suche', 'schemas', 'eingabe.schema.json')));
  const dateien = fs.readdirSync(path.join(FMT4, 'suche', 'beispiele')).filter((f) => f.endsWith('.eingabe.json')).sort();

  it('sieben Beispiele', () => expect(dateien).toHaveLength(7));

  for (const datei of dateien) {
    it(datei, () => {
      const eingabe = lies(path.join(FMT4, 'suche', 'beispiele', datei));
      const erwartet = lies(path.join(FMT4, 'suche', 'beispiele', datei.replace('.eingabe.', '.antwort.')));
      let antwort: unknown;
      try {
        antwort = suche.beantworten(eingabe);
      } catch (e) {
        antwort = fehlerAntwort(e, eingabe);
      }
      if ('fehler' in (antwort as object)) {
        expect(fehlerSchema(antwort), JSON.stringify(fehlerSchema.errors)).toBe(true);
        expect((antwort as { meldung: string }).meldung).toBe(erwartet.meldung);
        return;
      }
      expect(eingabeSchema(eingabe), JSON.stringify(eingabeSchema.errors)).toBe(true);
      expect(antwortSchema(antwort), JSON.stringify(antwortSchema.errors?.slice(0, 3))).toBe(true);
      const a = antwort as { ergebnis: string; liste: { variant_id: string; klasse: string }[] };
      expect(a.ergebnis).toBe(erwartet.ergebnis);
    });
  }
});

describe('Schema-Vorprüfung der Eingabeform (geschlossener Vertrag)', () => {
  it('unbekanntes Feld auf oberster Ebene ist ein Eingabefehler', () => {
    const e = fehlerVon(() => suche.beantworten({ id: 'T1', angaben: { anzahl: 3 }, extra: 1 } as never));
    expect(e.message).toBe("T1: unbekannte Felder ['extra']; der Vertrag ist geschlossen");
  });
  it('fehlendes angaben ist ein Eingabefehler', () => {
    const e = fehlerVon(() => suche.beantworten({ id: 'T2', text: 'x' } as never));
    expect(e.message).toBe('T2: angaben fehlt');
  });
  it('angaben ohne Paare ist ein Eingabefehler', () => {
    expect(fehlerVon(() => suche.beantworten({ id: 'T3', angaben: {} })).message).toBe('T3: angaben enthält keine Angabe');
  });
  it('fehlende oder ungültige Kennung ist ein Eingabefehler', () => {
    expect(fehlerVon(() => suche.beantworten({ angaben: { anzahl: 3 } } as never)).message).toBe('Eingabe: id fehlt oder ist ungültig');
  });
  it('Objektform: Reihenfolge der Schlüssel ist die Reihenfolge der Paare', () => {
    const p = pruefeEingabe({ id: 'T4', angaben: { zeit: 45, handlung: 'act.explain' } }, suche.vertrag, suche.aktionen);
    expect(p.paare).toEqual([
      ['zeit', 45],
      ['handlung', 'act.explain']
    ]);
  });
  it('Paarform: Kategorie mehrfach (nur mit der internen Option paarform)', () => {
    const e = fehlerVon(() => suche.beantworten({ id: 'T5', angaben: [['anzahl', 2], ['anzahl', 3]] }, 'streng', { paarform: true }));
    expect(e.message).toBe('T5: Kategorie anzahl mehrfach angegeben; mehrere Lernhandlungen über handlung2 oder handlung_zuhause');
  });
  it('Paarform ohne Option (Aufruf von außen, REST und MCP): angaben muss ein Objekt sein wie im Schema', () => {
    const e = fehlerVon(() => suche.beantworten({ id: 'T7', angaben: [['handlung', 'act.explain']] }));
    expect(e.message).toBe('T7: angaben muss ein Objekt sein');
    expect(() => pruefeEingabe({ id: 'T7', angaben: [['handlung', 'act.explain']] }, suche.vertrag, suche.aktionen)).toThrow(/muss ein Objekt sein/);
    expect(pruefeEingabe({ id: 'T7', angaben: [['handlung', 'act.explain']] }, suche.vertrag, suche.aktionen, { paarform: true }).paare).toEqual([
      ['handlung', 'act.explain']
    ]);
  });
  it('fehlerAntwort nach fehler_3.0', () => {
    const e = fehlerVon(() => suche.beantworten({ id: 'T6', angaben: { anzahl: true } } as never));
    expect(fehlerAntwort(e, {})).toEqual({ fehler: 'EingabeFehler', meldung: 'T6: anzahl = True liegt nicht im zulässigen Bereich 1…100000 (Ganzzahl)', kategorie: 'anzahl' });
    expect(() => fehlerAntwort(new Error('anders'), {})).toThrow('anders');
  });
});

describe('Modi und Laufzeit', () => {
  const eingabe = { id: 'M1', text: 'Die Lernenden erklären sich gegenseitig Begriffe', angaben: { handlung: 'act.explain', anzahl: 24, zeit: 45 } };

  it('pilot wird nicht angeboten', () => {
    expect(() => suche.beantworten(eingabe, 'pilot' as never)).toThrow(/pilot/);
  });

  it('kuratiert ohne geprüfte Aussagen verhält sich wie streng', () => {
    const s = suche.beantworten(eingabe) as { liste: unknown[]; katalogstand: Record<string, unknown> };
    const k = suche.beantworten(eingabe, 'kuratiert') as { liste: unknown[]; katalogstand: Record<string, unknown> };
    expect(k.liste).toEqual(s.liste);
    expect(k.katalogstand).toEqual({ ...s.katalogstand, modus: 'kuratiert' });
  });

  it('kuratiert: ungeprüfte Aussagen wirken nie, geprüfte bestätigen einen Katalogausschluss', () => {
    const daten = ladeSuchdaten(DATA);
    const aussage = (status: string) => ({
      scope: { variant_ref: 'variant:abc-liste:grundform' },
      subject_ref: 's1',
      attribute_id: 'F15',
      value: { capability: 'cap.create_text' },
      review: { status }
    });
    const ein = { id: 'M2', text: '', angaben: { handlung: 'act.recall', faehigkeit_schreiben: false } };
    const finde = (s: SuchkernSuche) =>
      (s.beantworten(ein, 'kuratiert') as { liste: { variant_id: string; status: string }[]; katalogstand: { katalogrevision: unknown } });
    const roh = finde(erstelleSuche({ ...daten, kuratiert: { katalogrevision: 3, assertions: [aussage('draft')] } }));
    const geprueft = finde(erstelleSuche({ ...daten, kuratiert: { katalogrevision: 3, assertions: [aussage('reviewed')] } }));
    expect(roh.liste.find((c) => c.variant_id === 'abc-liste')!.status).not.toBe('infeasible');
    expect(geprueft.liste.find((c) => c.variant_id === 'abc-liste')!.status).toBe('infeasible');
    expect(geprueft.katalogstand.katalogrevision).toBe(3);
  });

  it('eine Anfrage gegen den Gesamtkatalog dauert unter 2 s', () => {
    const t0 = performance.now();
    suche.beantworten({
      id: 'L1',
      text: 'Debatte ohne Gruppenarbeit, nicht schreiben',
      angaben: { handlung: 'act.negotiate', handlung2: 'act.justify', anzahl: 28, zeit: 45, raum: ['schreibplatz', 'stellflaeche'], funktion: 'transfer' }
    });
    expect(performance.now() - t0).toBeLessThan(2000);
  });
});

describe('Namen aufgegangener Methoden im Suchdokument der behaltenen (K7)', () => {
  type Liste = { liste: { variant_id: string; rang: { textnaehe_negativ: number } }[] };
  const platz = (s: SuchkernSuche, text: string, kennung: string) => {
    const a = s.beantworten({ id: 'K7', absicht: 'suche', text, angaben: { anzahl: 20 } }) as unknown as Liste;
    const i = a.liste.findIndex((e) => e.variant_id.split(':')[0] === kennung);
    const naehe = (e: Liste['liste'][number]) => -e.rang.textnaehe_negativ;
    // Platz nach Textnähe: wie viele Einträge eine größere Textnähe haben (+1).
    return { platz: i + 1, platzTextnaehe: a.liste.filter((e) => naehe(e) > naehe(a.liste[i])).length + 1, textnaehe: naehe(a.liste[i]) };
  };

  for (const [text, ziel] of [
    ['Partnerinterview', 'drei-schritt-interview'],
    ['Kopfstandmethode', 'reverse-brainstorming'],
    ['Umkehrmethode', 'reverse-brainstorming']
  ]) {
    // Die Textnähe ordnet erst nach den offenen Klärungen: drei-schritt-interview hat seit FMT 4 drei statt einer (der Baustein
    // verlangt Schreiben und nennt Gruppengrößen; PR 3, Grund a) und steht darum hinter Methoden ohne Klärung. Geprüft wird
    // daher, dass der alte Name die größte Textnähe ergibt.
    it(`Ideensuche „${text}“ findet ${ziel} mit der größten Textnähe`, () => {
      const p = platz(suche, text, ziel);
      expect(p.textnaehe).toBeGreaterThan(0);
      expect(p.platzTextnaehe).toBe(1);
      if (text !== 'Partnerinterview') expect(p.platz).toBe(1);
    });
  }

  it('die Namen stehen nur im produktiven Aufbau, nicht im Aufbau mit den aufgegangenen Methoden (Goldtest)', () => {
    const prod = ladeSuchdaten(DATA);
    expect(prod.dokumente['drei-schritt-interview']).toMatch(/Partnerinterview/);
    expect(prod.dokumente['quellenkritik-faktencheck']).toMatch(/Kriteriengeleitete Quellen- & Informationsprüfung/);
    // Der Goldaufbau (mitAufgegangenen) bringt seinen Katalog mit; die Dokumente bleiben die der Referenz, ohne Suchnamen.
    const quelle = {
      eingabevertrag: suche.vertrag,
      vokabulare: [{ id: 'actions', terms: [] }],
      methoden: [{ kennung: 'neu', name: 'Neu', suchnamen: ['Altname'], operativ: [{ variant_id: 'neu', label: 'Neu' }] }]
    };
    const baustein = () => ({ kurzbeschreibung: 'k', durchfuehrung: 'd' });
    expect(suchdatenAusSuchkern(quelle, baustein).dokumente).toEqual({ neu: 'Neu k d Altname' });
    expect(suchdatenAusSuchkern(quelle, baustein, { mitAufgegangenen: true }).dokumente).toEqual({ neu: 'Neu k d' });
  });
});
