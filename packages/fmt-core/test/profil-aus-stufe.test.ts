import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator, type MatchRequest } from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));

const methoden = (anfrage: MatchRequest) => M.zuordnen({ modus: 'ablauf', zeitMin: 90, ...anfrage }).schritte?.map((s) => s.baustein);

const STUNDEN: MatchRequest[] = [
  { zielart: 'konzepte', handlung: 'act.explain', sozialform: 'gruppen-gleich', hauptarbeitsform: 'zuhoeren-erarbeiten', ausgangspunkt: 'sachfrage', stundenprodukt: 'ergebnissicherung' },
  { zielart: 'urteilen', handlung: 'act.judge', sozialform: 'plenum', hauptarbeitsform: 'diskutieren-abwaegen', ausgangspunkt: 'streitfrage', stundenprodukt: 'urteil' },
  { zielart: 'prozeduren', handlung: 'act.execute_procedure', sozialform: 'einzeln', hauptarbeitsform: 'ueben-anwenden', ausgangspunkt: 'koennen', stundenprodukt: 'loesung' }
] as MatchRequest[];

// The planning profile follows from the Bildungsstufe (planungsprofil.ts). The weight table of the methods has rows for it, so a
// derived profile has to count like a stated one.
describe('Planungsprofil aus der Bildungsstufe zählt in der Methodenwahl', () => {
  it.each([
    ['sek1', 'schule'],
    ['berufsbildung', 'berufsschule'],
    ['hochschule', 'hochschule'],
    ['erwachsenenbildung', 'erwachsenenbildung']
  ])('%s wie mit angegebenem Profil %s', (bildungsstufe, planungsprofil) => {
    for (const s of STUNDEN) {
      const ohne = methoden({ ...s, bildungsstufe });
      expect(ohne?.length).toBeGreaterThan(2);
      expect(ohne).toEqual(methoden({ ...s, bildungsstufe, planungsprofil }));
    }
  });

  it('nennt der Text einen Ausbildungsbetrieb, zählt das Profil betrieb', () => {
    for (const s of STUNDEN) {
      const a = { ...s, bildungsstufe: 'berufsbildung', text: 'Kundengespräche in unserer Lehrwerkstätten-Gruppe' };
      expect(methoden(a)).toEqual(methoden({ ...a, planungsprofil: M.zuordnen({ modus: 'ablauf', zeitMin: 90, ...a }).planungsprofil }));
    }
  });

  it('ein angegebenes Profil geht vor', () => {
    const r = M.zuordnen({ modus: 'ablauf', zeitMin: 90, ...STUNDEN[0], bildungsstufe: 'berufsbildung', planungsprofil: 'betrieb' });
    expect(r.planungsprofil).toBe('betrieb');
  });

  it('ohne Bildungsstufe wird kein Profil in die Wahl genommen', () => {
    const r = M.zuordnen({ modus: 'ablauf', zeitMin: 45, ...STUNDEN[0] });
    expect(r.kriterien?.planungsprofil).toBeUndefined();
  });
});
