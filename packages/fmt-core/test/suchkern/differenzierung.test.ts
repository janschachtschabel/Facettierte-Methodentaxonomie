import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  E50,
  SuchkernDifferenzierungFehler,
  erstelleDifferenzierungspruefung,
  teilmenge,
  type DiffErgebnis
} from '../../src/suchkern/differenzierung.js';

// Abnahme der Binnendifferenzierung (FMT 3.0, E50/F50, D1–D7) gegen die Python-Referenz differenzierung30.py:
// 1. die 33 Abnahmefälle wie faelle() der Referenz (Erwartung als Teilmenge, Fehler als Teilstring),
// 2. Volläquivalenz gegen differenzierung_gold.json (mit python3 -I aus der Referenz erzeugt, nie von Hand).

const HIER = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HIER, '..', '..', '..', '..');
const lies = (p: string) => JSON.parse(fs.readFileSync(p, 'utf-8'));
const begriffe = (vid: string): string[] =>
  lies(path.join(ROOT, 'data', 'fmt4', 'vokabulare', `${vid}.json`)).terms.map((t: { id: string }) => t.id);

const AKTIONEN = begriffe('actions');
const FAEHIGKEITEN = begriffe('capabilities');
const P = erstelleDifferenzierungspruefung({ aktionen: new Set(AKTIONEN), faehigkeiten: FAEHIGKEITEN });

interface Fall {
  id: string;
  fall: string;
  anfrage: unknown;
  variante: unknown;
  anpassungen: unknown;
  verfuegbar?: unknown;
  erwartung?: unknown;
  erwartung_fehler?: string;
}
const FAELLE: Fall[] = lies(path.join(ROOT, 'data', 'fmt4', 'regeln', 'differenzierung-faelle.json')).faelle;
const GOLD: {
  faelle: { id: string; ergebnis?: DiffErgebnis; fehler?: string }[];
  zusatz: { id: string; fall: string; eingabe: Fall; ergebnis?: DiffErgebnis; fehler?: string }[];
} = lies(path.join(HIER, 'differenzierung_gold.json'));

type Lauf = { ergebnis: DiffErgebnis } | { fehler: string };
function lauf(f: { anfrage: unknown; variante: unknown; anpassungen: unknown; verfuegbar?: unknown }): Lauf {
  // Eingaben kopieren: die Prüfung darf sie nicht verändern (wird unten zusätzlich geprüft).
  const k = structuredClone(f);
  try {
    return { ergebnis: P.pruefe(k.anfrage as never, k.variante as never, k.anpassungen as never, k.verfuegbar as never) };
  } catch (e) {
    if (e instanceof SuchkernDifferenzierungFehler) return { fehler: e.message };
    throw e;
  }
}

/** Auswertung wie faelle() der Referenz: Liste der Abweichungen, leer heißt bestanden. */
function abweichung(f: Fall): string[] {
  let r: Lauf;
  try {
    r = lauf(f);
  } catch (e) {
    return [`Absturz ${(e as Error).name}: ${(e as Error).message}`];
  }
  if ('ergebnis' in r) {
    return 'erwartung' in f ? teilmenge(r.ergebnis, f.erwartung) : ['Eingabefehler erwartet, aber angenommen'];
  }
  return f.erwartung_fehler && r.fehler.includes(f.erwartung_fehler) ? [] : [`Eingabefehler: ${r.fehler}`];
}

describe('suchkern/differenzierung: Abnahmefälle der Referenz', () => {
  it('es sind 33 Fälle: 11 für ungültige Eingaben (V1–V11), dazu 3 Regelverstöße mit Eingabefehler (B5c, D1, D3)', () => {
    expect(FAELLE).toHaveLength(33);
    const fehlerfaelle = FAELLE.filter((f) => 'erwartung_fehler' in f).map((f) => f.id);
    expect(fehlerfaelle.filter((id) => /^V\d+$/.test(id))).toHaveLength(11);
    expect(fehlerfaelle).toEqual(['B5c', 'D1', 'D3', ...Array.from({ length: 11 }, (_, i) => `V${i + 1}`)]);
  });
  for (const f of FAELLE) {
    it(`${f.id}: ${f.fall}`, () => {
      expect(abweichung(f)).toEqual([]);
    });
  }
  it('ein Fall ohne erwartung und ohne erwartung_fehler gilt wie in der Referenz', () => {
    const basis = FAELLE.find((f) => f.id === 'B2')!;
    const ohne = { ...basis, erwartung: undefined } as Fall;
    delete ohne.erwartung;
    expect(abweichung(ohne)).toEqual(['Eingabefehler erwartet, aber angenommen']);
    const fehlerfall = FAELLE.find((f) => f.id === 'V1')!;
    const ohneFehler = { ...fehlerfall } as Fall;
    delete ohneFehler.erwartung_fehler;
    expect(abweichung(ohneFehler)[0]).toMatch(/^Eingabefehler: Teilgruppenkennung 'tg:x' mehrfach/);
  });
});

describe('suchkern/differenzierung: Volläquivalenz mit der Referenz (Goldsatz)', () => {
  it('Goldsatz deckt alle 33 Fälle und mindestens 12 Zusatzfälle', () => {
    expect(GOLD.faelle.map((g) => g.id)).toEqual(FAELLE.map((f) => f.id));
    expect(GOLD.zusatz.length).toBeGreaterThanOrEqual(12);
  });
  const vergleiche = (eingabe: Fall, gold: { ergebnis?: DiffErgebnis; fehler?: string }) => {
    const vorher = structuredClone(eingabe);
    const r = lauf(eingabe);
    if (gold.fehler !== undefined) {
      expect(r).toStrictEqual({ fehler: gold.fehler });
    } else {
      expect(r).toStrictEqual({ ergebnis: gold.ergebnis });
    }
    expect(eingabe).toStrictEqual(vorher);
  };
  for (const g of GOLD.faelle) {
    it(`Abnahmefall ${g.id} vollständig gleich`, () => {
      vergleiche(FAELLE.find((f) => f.id === g.id)!, g);
    });
  }
  for (const g of GOLD.zusatz) {
    it(`Zusatzfall ${g.id}: ${g.fall}`, () => {
      vergleiche(g.eingabe, g);
    });
  }
});

describe('suchkern/differenzierung: typfest gegen JSON aus fremder Hand', () => {
  const tgOk = { id: 'tg:x', anzahl: 1, bedarf: ['cap.read_content'] };
  const anfrageOk = { anzahl: 24, handlungen: ['act.explain'], teilgruppen: [tgOk] };
  const varianteOk = { variant_id: 'v', handlungen: ['act.explain'], braucht: ['cap.read_content'] };
  const anpOk = {
    id: 'A1', teilgruppe: 'tg:x', art: 'zugang', deckt: 'cap.read_content', mittel: 'Großdruck', uebernimmt: [],
    handlung_nachher: ['act.explain'], beleg: { review: 'reviewed', quelle: 'q' }
  };
  const fehlerVon = (fn: () => unknown): string => {
    try {
      fn();
    } catch (e) {
      expect(e).toBeInstanceOf(SuchkernDifferenzierungFehler);
      expect((e as Error).name).toBe('SuchkernDifferenzierungFehler');
      return (e as Error).message;
    }
    throw new Error('kein Eingabefehler');
  };
  const pruefe = (a: unknown, v: unknown, p: unknown, verf?: unknown) =>
    P.pruefe(a as never, v as never, p as never, verf as never);

  it('Grundfall ist gestützt', () => {
    expect(pruefe(anfrageOk, varianteOk, [anpOk]).teilgruppen['tg:x'].stand).toBe('gestützt');
  });
  it('Wurzeln, die keine Objekte oder Listen sind, werden abgewiesen', () => {
    for (const x of [null, undefined, 3, 'x', [], true]) {
      expect(fehlerVon(() => pruefe(x, varianteOk, [anpOk]))).toContain('anfrage muss ein Objekt sein');
      expect(fehlerVon(() => pruefe(anfrageOk, x, [anpOk]))).toContain('variante muss ein Objekt sein');
    }
    for (const x of [null, undefined, 3, 'x', {}]) {
      expect(fehlerVon(() => pruefe(anfrageOk, varianteOk, x))).toContain('anpassungen muss eine Liste sein');
    }
    for (const x of [3, 'x', [], true]) {
      expect(fehlerVon(() => pruefe(anfrageOk, varianteOk, [anpOk], x))).toContain('verfuegbar muss ein Objekt sein');
    }
  });
  it('Listenfelder mit falschem Typ werden abgewiesen, null eingeschlossen', () => {
    for (const x of [null, 3, true, { a: 1 }, 'act.explain']) {
      expect(fehlerVon(() => pruefe({ ...anfrageOk, handlungen: x }, varianteOk, [anpOk]))).toContain('handlungen muss eine Liste sein');
      expect(fehlerVon(() => pruefe({ ...anfrageOk, pruefbezug: x }, varianteOk, [anpOk]))).toContain('pruefbezug muss eine Liste sein');
      expect(fehlerVon(() => pruefe({ ...anfrageOk, teilgruppen: x }, varianteOk, []))).toContain('teilgruppen muss eine Liste sein');
      expect(fehlerVon(() => pruefe({ ...anfrageOk, ueberlappungen: x }, varianteOk, [anpOk]))).toContain('ueberlappungen muss eine Liste sein');
      expect(fehlerVon(() => pruefe(anfrageOk, { ...varianteOk, braucht: x }, [anpOk]))).toContain('Variante: braucht muss eine Liste sein');
      expect(fehlerVon(() => pruefe(anfrageOk, { ...varianteOk, handlungen: x }, [anpOk]))).toContain('Variante: handlungen muss eine Liste sein');
      expect(fehlerVon(() => pruefe({ ...anfrageOk, teilgruppen: [{ ...tgOk, bedarf: x }] }, varianteOk, [anpOk]))).toContain('Teilgruppe tg:x: bedarf muss eine Liste sein');
      expect(fehlerVon(() => pruefe(anfrageOk, varianteOk, [{ ...anpOk, uebernimmt: x }]))).toContain('A1: uebernimmt muss eine Liste sein');
      expect(fehlerVon(() => pruefe(anfrageOk, varianteOk, [{ ...anpOk, ressourcen: x }]))).toContain('A1: ressourcen muss eine Liste sein');
    }
  });
  it('Listeneinträge, die keine Objekte sind, werden abgewiesen statt abzustürzen', () => {
    expect(fehlerVon(() => pruefe({ ...anfrageOk, teilgruppen: [tgOk, 'tg:y', null] }, varianteOk, [anpOk])))
      .toBe("Teilgruppe muss ein Objekt sein: 'tg:y'; Teilgruppe muss ein Objekt sein: None");
    expect(fehlerVon(() => pruefe({ ...anfrageOk, ueberlappungen: [7] }, varianteOk, [anpOk])))
      .toBe('Überlappung muss ein Objekt sein: 7');
    expect(fehlerVon(() => pruefe(anfrageOk, varianteOk, [anpOk, ['A2']])))
      .toBe("Anpassung muss ein Objekt sein: ['A2']");
    expect(fehlerVon(() => pruefe(anfrageOk, varianteOk, [{ ...anpOk, ressourcen: [null] }])))
      .toBe('A1: Ressource ohne Kennung oder Phase');
  });
  it('unhashbare Begriffe (Listen, Objekte) gelten als unbekannt', () => {
    expect(fehlerVon(() => pruefe({ ...anfrageOk, handlungen: [['act.explain']] }, varianteOk, [anpOk])))
      .toBe("unbekannte Handlung ['act.explain']");
    expect(fehlerVon(() => pruefe(anfrageOk, varianteOk, [{ ...anpOk, deckt: { a: [1, false] } }])))
      .toBe("A1: deckt {'a': [1, False]} ist kein Bedarf aus dem Vokabular");
  });
  it('Überlappung ohne oder mit falsch typisierten Teilgruppen ergibt Eingabefehler', () => {
    const zwei = { ...anfrageOk, teilgruppen: [tgOk, { id: 'tg:y', anzahl: 1 }] };
    expect(fehlerVon(() => pruefe({ ...zwei, ueberlappungen: [{ anzahl: 1 }] }, varianteOk, [anpOk])))
      .toBe('Überlappung None: genau zwei bekannte Teilgruppen nötig');
    expect(fehlerVon(() => pruefe({ ...zwei, ueberlappungen: [{ teilgruppen: 'ab', anzahl: 1 }] }, varianteOk, [anpOk])))
      .toBe('Überlappung ab: genau zwei bekannte Teilgruppen nötig');
    expect(fehlerVon(() => pruefe({ ...zwei, ueberlappungen: [{ teilgruppen: ['tg:x', ['tg:y']], anzahl: 1 }] }, varianteOk, [anpOk])))
      .toBe("Überlappung ['tg:x', ['tg:y']]: genau zwei bekannte Teilgruppen nötig");
  });
  it('true, Brüche und Texte sind keine ganzen Zahlen', () => {
    for (const x of [true, false, 1.5, '1', null]) {
      expect(fehlerVon(() => pruefe({ ...anfrageOk, anzahl: x }, varianteOk, [anpOk]))).toBe('anzahl muss eine ganze Zahl ≥ 1 sein');
    }
    expect(fehlerVon(() => pruefe({ ...anfrageOk, anzahl: undefined }, varianteOk, [anpOk]))).toBe('anzahl muss eine ganze Zahl ≥ 1 sein');
  });
  it('Kennung __proto__ wird wie jede andere Kennung behandelt', () => {
    const r = pruefe({ ...anfrageOk, teilgruppen: [{ ...tgOk, id: '__proto__' }] }, varianteOk, [{ ...anpOk, id: '__proto__', teilgruppe: '__proto__' }]);
    expect(Object.keys(r.teilgruppen)).toEqual(['__proto__']);
    expect(Object.keys(r.anpassungen)).toEqual(['__proto__']);
    expect(r.teilgruppen['__proto__'].stand).toBe('gestützt');
  });
  it('Python-repr: Anführungszeichen, Steuerzeichen und Zahlen', () => {
    const m = fehlerVon(() => pruefe({ ...anfrageOk, handlungen: ["it's", 'a\\b\n\t\u0001ä​', 1e-5, 2.5, 1e16, -0] }, varianteOk, [anpOk]));
    expect(m).toBe(
      'unbekannte Handlung "it\'s"; unbekannte Handlung \'a\\\\b\\n\\t\\x01ä\\u200b\'; unbekannte Handlung 1e-05; ' +
        'unbekannte Handlung 2.5; unbekannte Handlung 10000000000000000; unbekannte Handlung 0'
    );
  });
  it('Sortierung nach Codepoints, nicht nach Locale', () => {
    const m = fehlerVon(() =>
      pruefe({ ...anfrageOk, teilgruppen: ['b', 'B', 'ä', 'a', '\u{1F600}', '�'].flatMap((id) => [{ id, anzahl: 1 }, { id, anzahl: 1 }]) }, varianteOk, []));
    expect(m).toBe(
      ["B", "a", "b", "ä", "�", "\u{1F600}"].map((i) => `Teilgruppenkennung '${i}' mehrfach`).join('; ')
    );
  });
  it('Vokabular als Menge oder Liste; E50 in fester Reihenfolge', () => {
    const Q = erstelleDifferenzierungspruefung({ aktionen: AKTIONEN, faehigkeiten: new Set(FAEHIGKEITEN) });
    expect(Q.pruefe(anfrageOk as never, varianteOk as never, [anpOk] as never)).toStrictEqual(P.pruefe(anfrageOk as never, varianteOk as never, [anpOk] as never));
    expect(E50).toEqual(['zugang', 'unterstuetzung', 'rolle', 'methodenwechsel']);
  });
  it('teilmenge wie in der Referenz', () => {
    expect(teilmenge({ a: 1, b: { c: [1, { d: 2 }] } }, { b: { c: [1, { d: 2 }] } })).toEqual([]);
    expect(teilmenge({ a: 1 }, { a: 2, b: { c: 1 } })).toEqual(['a', 'b']);
    expect(teilmenge({ a: { b: 1 } }, { a: { b: 2 } })).toEqual(['a.b']);
    expect(teilmenge(5, { a: 1 })).toEqual(['$']);
    expect(teilmenge(true, 1)).toEqual([]);
  });
  it('Kernmodul nutzt kein node:fs', () => {
    const quelle = fs.readFileSync(path.join(ROOT, 'packages', 'fmt-core', 'src', 'suchkern', 'differenzierung.ts'), 'utf-8');
    expect(quelle).not.toMatch(/from ['"](node:)?fs['"]/);
  });
});
