import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createMatcher } from '../src/zuordnung.js';
import { createValidator } from '../src/validate.js';
import { loadFmtData } from '../src/load-data.js';
import type { AblaufMatchResult, MatchRequest } from '../src/types.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const m = createMatcher(data, createValidator(data));
const plan = (merkmalsverteilung: Record<string, Record<string, number>>) =>
  m.zuordnen({ modus: 'ablauf', text: 'Eine Unterrichtsstunde zum Thema', merkmalsverteilung } as unknown as MatchRequest) as AblaufMatchResult;
/** Gelesene Stundenmerkmale ohne starken Ausschlag, damit ein weiteres Merkmal zum tragenden Grund werden kann. */
const schwach = { sozialform: { plenum: 0.34 }, vorlauf: { keiner: 0.34 }, stundenfunktion: { erarbeitung: 0.34 } };

/** Merkmale der Gewichtstabelle mit dem Wert, der am stärksten für eine Kette spricht. */
const staerkste = new Map<string, { wert: string; g: number }>();
for (const [zeile, spalten] of Object.entries(data.kettenwerte!.gewichte)) {
  const i = zeile.indexOf('=');
  const g = Math.max(...spalten);
  const feld = zeile.slice(0, i);
  if (g > (staerkste.get(feld)?.g ?? -Infinity)) staerkste.set(feld, { wert: zeile.slice(i + 1), g });
}

describe('Gründe der Ablaufwahl aus gelesenen Merkmalen', () => {
  it('nennt das gelesene Fach in Klartext, statt abzubrechen', () => {
    const r = plan({ ...schwach, fach: { [staerkste.get('fach')!.wert]: 1 } });
    expect(JSON.stringify(r)).toContain(`Fach „${staerkste.get('fach')!.wert}“`);
  });

  it.each([...staerkste].map(([feld, { wert }]) => [feld, wert]))('%s als Grund bricht nicht ab', (feld, wert) => {
    expect(plan({ ...schwach, [feld]: { [wert]: 1 } }).schritte!.length).toBeGreaterThan(0);
  });
});
