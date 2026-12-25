import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createMatcher } from '../src/zuordnung.js';
import { createValidator } from '../src/validate.js';
import { loadFmtData } from '../src/load-data.js';
import type { AblaufMatchResult, MatchRequest } from '../src/types.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const matcher = createMatcher(data, createValidator(data));
const plan = (a: MatchRequest) => matcher.zuordnen({ modus: 'ablauf', ...a }) as AblaufMatchResult;
const block = (id: string) => data.bausteine.find((b) => b.kennung === id)!;

describe('Begründung der Methodenwahl je Schritt', () => {
  it('nennt Platz, Gründe und Nachrücker; der Platz passt zu den ausgeschiedenen Methoden', () => {
    const r = plan({ text: 'Chemie, Klasse 8, 45 Minuten: Warum rostet Eisen?', zieltyp: 'experiment' });
    expect(r.schritte!.length).toBeGreaterThan(3);
    for (const s of r.schritte!) {
      const g = s.begruendung!;
      expect(g.platz).toBeGreaterThan(0);
      expect(g.kandidaten).toBeGreaterThanOrEqual(g.platz);
      expect(g.davor).toHaveLength(Math.min(3, g.platz - 1));
      expect(g.davor.every((d) => d.grund)).toBe(true);
      expect(g.danach).not.toContain(s.name);
      const typisch = data.ketten.find((k) => k.id === 'experiment')!.schritte.find((k) => k.id === s.schritt)?.methoden ?? [];
      expect(g.dafuer.includes('typische Methode für diesen Schritt')).toBe(typisch.includes(s.baustein));
    }
  });

  it('eine genannte Methode nennt das als ersten Grund', () => {
    const r = plan({ text: 'Politik, Klasse 9, 90 Minuten, Urteil zum Tempolimit mit Fishbowl', zieltyp: 'urteilsbildung' });
    expect(r.schritte!.find((s) => s.baustein === 'fishbowl')?.begruendung?.dafuer[0]).toBe('im Text genannt');
  });

  it('nennt Lernhandlungen mit Namen, nie als Code', () => {
    const r = plan({ text: 'Politik, Klasse 9, 90 Minuten, Urteil zum Tempolimit mit Fishbowl', zieltyp: 'urteilsbildung' });
    const gruende = r.schritte!.flatMap((s) => s.begruendung?.dafuer ?? []);
    expect(gruende.some((t) => t.includes('Begründen'))).toBe(true);
    expect(gruende.join()).not.toContain('act.');
  });

  it('sagt für und gegen den Ansatz nur, was an der Methode steht', () => {
    const r = plan({ text: 'Biologie, Klasse 8, 90 Minuten, Verdauung', zielart: 'konzepte', ansatz: ['kooperativ'] });
    for (const s of r.schritte!.filter((x) => x.begruendung)) {
      const passt = block(s.baustein).ansatz.includes('kooperativ');
      expect(s.begruendung!.dafuer.some((t) => t.startsWith('passt zum Ansatz'))).toBe(passt);
      expect(s.begruendung!.dagegen.includes('gehört nicht zum gewünschten Ansatz')).toBe(!passt);
    }
  });
});
