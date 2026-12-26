import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadCatalogStore } from '../src/catalog-store.js';
import { buildScenarioPlanZeroLlm } from '../src/llm/briefings.js';

/** Der Plan über API und MCP rechnet Ziele und Wünsche aus dem Text in die Hilfen der Teilgruppen ein. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const store = loadCatalogStore(path.join(ROOT, 'dist-data'));
store.textmodell = null;

const TEXT = 'Mathematik Klasse 7, Prozentrechnung üben, 45 Minuten, 24 Kinder. Fünf Kinder haben große Lücken in den Grundlagen.';
const hilfen = async (text: string) => {
  const plan: any = await buildScenarioPlanZeroLlm(store, { text, umfang: 'voll' } as any);
  return plan.teilgruppenHilfen.flatMap((h: any) => h.hilfen) as Array<{ id: string; name: string; wunsch?: true }>;
};

describe('Wünsche im Plan', () => {
  it('Mindestziel: der Pflichtkern steht als gewünschte Hilfe im Plan, ohne die Angabe nicht', async () => {
    const mit = await hilfen(`${TEXT} Alle sollen mindestens die Grundaufgaben schaffen.`);
    expect(mit.filter((h) => h.wunsch).map((h) => h.id)).toContain('methode:pflichtkern');
    expect((await hilfen(TEXT)).some((h) => h.wunsch)).toBe(false);
  });
  it('ohne Tippkarten: keine Hilfe nennt sie', async () => {
    expect((await hilfen(TEXT)).map((h) => h.name).join()).toMatch(/Tippkarten/);
    expect((await hilfen(`${TEXT} Bitte ohne Tippkarten.`)).map((h) => h.name).join()).not.toMatch(/Tippkarten/);
  });
});
