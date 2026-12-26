import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createMatcher, createValidator, planeAblauf, type MatchRequest } from '../src/index.js';
import { loadFmtData } from '../src/load-data.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const matcher = createMatcher(data, createValidator(data));
const plane = (a: Partial<MatchRequest>) => {
  const r = planeAblauf(matcher, { zeitMin: 90, ...a } as MatchRequest).ergebnis;
  if (r.modus !== 'ablauf') throw new Error(`kein Ablauf: ${r.modus}`);
  return r;
};
/** Versuch mit klaren Merkmalen: das Experiment liegt weit vorn. */
const KLAR = { ausgangspunkt: 'sachfrage', arbeitsgegenstand: 'versuch', hauptarbeitsform: 'experimentieren', stundenfunktion: 'erarbeitung', zielart: 'konzepte' };

describe('Weitere Abläufe zur Wahl aus den Merkmalen', () => {
  it('stellt die nächstbesten Ketten der Gewichtstabelle voran, mit Gründen', () => {
    const r = plane(KLAR);
    expect(r.kette?.id).toBe('experiment');
    expect(r.kettenWahlKnapp).toBeUndefined();
    const vorn = r.weitereKetten!.slice(0, 2);
    expect(vorn.every((k) => typeof k.p === 'number' && k.gruende!.length > 0)).toBe(true);
    expect(vorn[0].p!).toBeGreaterThanOrEqual(vorn[1].p!);
    const ids = r.weitereKetten!.map((k) => k.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain('experiment');
  });

  it('meldet eine knappe Wahl, wenn die Merkmale zwischen zwei Abläufen liegen', () => {
    const r = plane({
      merkmalsverteilung: {
        arbeitsgegenstand: { versuch: 0.5, 'quelle-daten': 0.5 },
        hauptarbeitsform: { experimentieren: 0.5, analysieren: 0.5 },
        stundenfunktion: { erarbeitung: 1 },
        zielart: { konzepte: 1 }
      }
    });
    if (r.kettenGrund !== 'werte') throw new Error(String(r.kettenGrund));
    expect(r.kettenWahlKnapp).toBe(true);
  });

  it('eine gewählte Kette ist nie knapp', () => {
    expect(plane({ ...KLAR, zieltyp: 'konzeptaufbau' }).kettenWahlKnapp).toBeUndefined();
  });

  it('nennt neben einer gewählten Kette zuerst, was nach den Merkmalen besser passt', () => {
    const r = plane({ ...KLAR, zieltyp: 'konzeptaufbau' });
    expect(r.kette?.id).toBe('konzeptaufbau');
    expect(r.weitereKetten![0]).toMatchObject({ id: 'experiment', p: expect.any(Number) });
    expect(r.weitereKetten![0].gruende!.length).toBeGreaterThan(0);
  });
});

describe('Vom Sprachmodell direkt genannte Kette (kettennennung)', () => {
  it('entscheidet nicht, sondern steht als zweiter Ablauf vorn', () => {
    const ohne = plane(KLAR);
    const r = plane({ ...KLAR, kettennennung: ['problemloesen'] });
    expect(r.kette?.id).toBe('experiment');
    expect(r.kettenGrund).toBe(ohne.kettenGrund);
    expect(r.weitereKetten![0]).toMatchObject({ id: 'problemloesen', genannt: true });
    expect(new Set(r.weitereKetten!.map((k) => k.id)).size).toBe(r.weitereKetten!.length);
    expect(r.weitereKetten!.filter((k) => k.genannt)).toHaveLength(1);
  });

  it('steht schon eine der nächstbesten Ketten da, behält sie Wahrscheinlichkeit und Gründe', () => {
    const zweite = plane(KLAR).weitereKetten![1];
    expect(plane({ ...KLAR, kettennennung: zweite.id }).weitereKetten![0]).toEqual({ ...zweite, genannt: true });
  });

  it('nennt das Modell zuerst die gewählte Kette, zählt seine zweite nicht', () => {
    const r = plane({ ...KLAR, kettennennung: ['experiment', 'problemloesen'] });
    expect(r.weitereKetten!.some((k) => k.genannt)).toBe(false);
  });

  it('verdrängt die Nennung die knappe zweite Kette, gilt die Wahl nicht mehr als knapp zur ersten der Liste', () => {
    const knapp: Partial<MatchRequest> = {
      merkmalsverteilung: {
        arbeitsgegenstand: { versuch: 0.5, 'quelle-daten': 0.5 },
        hauptarbeitsform: { experimentieren: 0.5, analysieren: 0.5 },
        stundenfunktion: { erarbeitung: 1 },
        zielart: { konzepte: 1 }
      }
    };
    const zweite = plane(knapp).weitereKetten![0].id;
    expect(plane({ ...knapp, kettennennung: [zweite] }).kettenWahlKnapp).toBe(true);
    const r = plane({ ...knapp, kettennennung: ['diagnose-nachsteuerung'] });
    expect(r.weitereKetten!.slice(0, 2).map((k) => k.id)).toEqual(['diagnose-nachsteuerung', zweite]);
    expect(r.kettenWahlKnapp).toBeUndefined();
  });

  it('neben einer gewünschten Kette zählt die Nennung nicht', () => {
    const r = plane({ ...KLAR, zieltyp: 'konzeptaufbau', kettennennung: ['problemloesen'] });
    expect(r.kette?.id).toBe('konzeptaufbau');
    expect(r.weitereKetten!.some((k) => k.genannt)).toBe(false);
  });

  it('eine Kette, die nicht in die Zeit passt, wird nicht angeboten', () => {
    const r = plane({ ...KLAR, zeitMin: 25, kettennennung: ['diagnose-nachsteuerung'] });
    expect(r.weitereKetten!.some((k) => k.genannt)).toBe(false);
  });

  it('lehnt erfundene Ketten ab und führt das Feld mit allen Ketten', () => {
    expect(() => plane({ ...KLAR, kettennennung: ['erfunden'] })).toThrow(/kettennennung/);
    expect(matcher.felder().find((f) => f.feld === 'kettennennung')!.werte).toHaveLength(data.ketten.length);
  });
});
