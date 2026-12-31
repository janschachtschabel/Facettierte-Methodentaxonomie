import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { elementwahlAus, GRUPPE_NUR_STUNDE, systematikMerkmale, type EinflussAuszug, type Elementmerkmale } from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const lies = <T,>(datei: string): T => JSON.parse(fs.readFileSync(path.join(ROOT, datei), 'utf8')) as T;

const DATEN: Elementmerkmale = {
  hinweis: 'h',
  merkmale: [
    { id: 'sozialform', name: 'Sozialform', frage: 'Wie?', gruppe: 'Zusammenarbeit', werte: { a: 'A', b: 'B' } },
    { id: 'wer-mit-wem', name: 'Wer mit wem', frage: 'Mit wem?', gruppe: 'Zusammenarbeit', werte: { x: 'X' } },
    { id: 'aufwand', name: 'Aufwand', frage: 'Wie viel?', gruppe: 'Rahmen', werte: { k: 'klein', g: 'groß', m: 'mittel' } }
  ],
  elemente: {
    'methode:a': { sozialform: ['a'], 'wer-mit-wem': ['x'], aufwand: [] },
    'methode:b': { sozialform: ['+b'] },
    'hilfe:h': { aufwand: ['k'] },
    'kette:k': { sozialform: ['a'] }
  }
};

describe('systematikMerkmale', () => {
  it('zählt Belegung je Elementart, erkennt Tabelle und Elementteil und liest den Einfluss unter dem Namen am Element', () => {
    const einfluss: EinflussAuszug = {
      hinweis: '',
      stand: '2026-12-29',
      quelle: 'q',
      ziele: { kette: { faelle: 10, treffer: 50, merkmale: { sozialform: { wechsel: 12.5, treffer: -1, p_holm: 0.01 }, interaktion: { wechsel: 3, treffer: 0, p_holm: 1 } } } }
    };
    const r = systematikMerkmale({
      elementmerkmale: DATEN,
      kettenwerte: { gewichte: { 'sozialform=a': [1], 'interaktion=x': [1] } },
      methodenwerte: { gewichte: { 'sozialform=a': [1], 'fach=mathe': [1] } },
      elementwahl: elementwahlAus(DATEN, { version: 1, arten: { methode: { sozialform: [1, -1] }, kette: { 'wer-mit-wem': [1, -1] } } }),
      einfluss
    });
    const je = Object.fromEntries(r.merkmale.map((m) => [m.id, m]));
    expect(je.sozialform).toMatchObject({ stunde: true, werte: 2, belegt: { methode: 2, kette: 1 }, wirkt: { kette: ['tabelle'], methode: ['tabelle', 'element'] }, einfluss: { kette: 12.5 } });
    expect(je['wer-mit-wem']).toMatchObject({ stunde: true, wirkt: { kette: ['tabelle', 'element'] }, einfluss: { kette: 3 } });
    expect(je.aufwand).toMatchObject({ stunde: false, belegt: { hilfe: 1 }, wirkt: { hilfe: ['element'] } });
    expect(je.fach).toMatchObject({ gruppe: GRUPPE_NUR_STUNDE, name: 'Fach', stunde: true, werte: 0, wirkt: { methode: ['tabelle'] } });
    expect(r.elemente).toEqual({ methode: 2, hilfe: 1, kette: 1 });
    expect(r.tabellen).toEqual({ kette: 2, methode: 2 });
    expect(r.einfluss).toEqual({ stand: '2026-12-29', quelle: 'q', faelle: { kette: 10 } });
  });

  it('ohne Daten bleibt die Liste leer', () => {
    expect(systematikMerkmale({}).merkmale).toEqual([]);
  });
});

describe('systematikMerkmale mit den echten Daten', () => {
  const em = lies<Elementmerkmale>('data/elementmerkmale.json');
  const r = systematikMerkmale({
    elementmerkmale: em,
    kettenwerte: lies('data/kettenwerte.json'),
    ansatzwerte: lies('data/ansatzwerte.json'),
    methodenwerte: lies('data/methodenwerte.json'),
    elementwahl: elementwahlAus(em, lies('data/elementgewichte.json')),
    einfluss: lies('data/einfluss-auszug.json')
  });

  it('führt jedes Elementmerkmal und jeden Kopf der Tabellen genau einmal', () => {
    const ids = r.merkmale.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of em.merkmale) expect(ids).toContain(m.id);
    expect(ids).toEqual(expect.arrayContaining(['fach', 'planungsprofil', 'kette']));
    expect(r.merkmale.filter((m) => m.gruppe === GRUPPE_NUR_STUNDE).every((m) => m.name !== m.id)).toBe(true);
  });

  it('jedes Merkmal der Stunde wirkt in mindestens einer Wahl, und die Sozialform wirkt messbar auf die Methodenwahl', () => {
    for (const m of r.merkmale.filter((x) => x.stunde)) expect(Object.keys(m.wirkt).length, m.id).toBeGreaterThan(0);
    const sozial = r.merkmale.find((m) => m.id === 'sozialform')!;
    expect(sozial.einfluss.einzel).toBeGreaterThan(10);
  });

  it('der Auszug der Einflussmessung stimmt mit der Messung überein', () => {
    const quelle = path.join(ROOT, 'evaluation/einfluss/alle-merkmale.json');
    if (!fs.existsSync(quelle)) return;
    const w = JSON.parse(fs.readFileSync(quelle, 'utf8')).wirkung_in_der_app;
    const auszug = lies<EinflussAuszug>('data/einfluss-auszug.json');
    expect(auszug.stand).toBe(w.stand);
    for (const [ziel, z] of Object.entries(w.ziele) as Array<[string, { faelle: number; merkmale: Record<string, { wechsel: number }> }]>) {
      expect(auszug.ziele[ziel as 'kette']?.faelle).toBe(z.faelle);
      for (const [name, m] of Object.entries(z.merkmale)) if (!name.startsWith('Gruppe:')) expect(auszug.ziele[ziel as 'kette']?.merkmale[name]?.wechsel, `${ziel} ${name}`).toBe(m.wechsel);
    }
  });
});
