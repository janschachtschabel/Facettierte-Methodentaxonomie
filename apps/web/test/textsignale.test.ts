import { describe, it, expect, vi } from 'vitest';
import { mitTextsignalen } from '@fmt/core';
import { holeTextsignale } from '../src/planner/textsignale.js';

const antwort = (body: unknown, ok = true) => vi.fn(async () => ({ ok, json: async () => body }));

describe('Textsignale im Baukasten', () => {
  it('holt Zielart und Methodenwerte vom Server', async () => {
    const abruf = antwort({ zielart: 'urteilen', semanticScores: { 'pro-contra-debatte': 0.4, x: 'kaputt' }, engine: 'e5' });
    const sig = await holeTextsignale('Wir diskutieren', 'Ethik', abruf);
    expect(abruf).toHaveBeenCalledWith('/api/text-signals', expect.objectContaining({ method: 'POST', body: JSON.stringify({ text: 'Wir diskutieren', fach: 'Ethik' }) }));
    expect(sig).toEqual({ text: 'Wir diskutieren', zielart: 'urteilen', semanticScores: { 'pro-contra-debatte': 0.4 } });
  });

  it('gibt ohne Server, bei Fehler oder leerem Text null zurück', async () => {
    expect(await holeTextsignale('Text', '', vi.fn(async () => Promise.reject(new Error('offline'))))).toBeNull();
    expect(await holeTextsignale('Text', '', antwort({}, false))).toBeNull();
    const abruf = antwort({});
    expect(await holeTextsignale('  ', '', abruf)).toBeNull();
    expect(abruf).not.toHaveBeenCalled();
  });

  it('setzt die Zielart nur, wenn weder Anfrage noch Text eine nennen', () => {
    const sig = { text: 'T', zielart: 'urteilen', semanticScores: { a: 0.3 } };
    expect(mitTextsignalen({ text: 'T' }, sig, {})).toEqual({ text: 'T', zielart: 'urteilen', zielartAusText: true, semanticScores: { a: 0.3 } });
    expect(mitTextsignalen({ text: 'T', zielart: 'fakten' }, sig, {}).zielart).toBe('fakten');
    expect(mitTextsignalen({ text: 'T', zieltyp: 'prozedur' }, sig, {}).zielart).toBeUndefined();
    expect(mitTextsignalen({ text: 'T' }, sig, { zielart: 'konzepte' }).zielart).toBeUndefined();
  });

  it('übernimmt E5-Felder nur in leere Felder', async () => {
    const sig = await holeTextsignale('T', '', antwort({ felder: { sprachniveau: 'a2', ansatz: ['kooperativ'], kaputt: 3 } }));
    expect(sig?.felder).toEqual({ sprachniveau: 'a2', ansatz: ['kooperativ'] });
    expect(mitTextsignalen({ text: 'T' }, sig, {})).toMatchObject({ sprachniveau: 'a2', ansatz: ['kooperativ'] });
    expect(mitTextsignalen({ text: 'T', sprachniveau: 'b1' }, sig, {}).sprachniveau).toBe('b1');
    expect(mitTextsignalen({ text: 'T' }, sig, { ansatz: ['offen'] }).ansatz).toBeUndefined();
  });

  it('nimmt Signale eines anderen Texts nicht', () => {
    expect(mitTextsignalen({ text: 'neu' }, { text: 'alt', zielart: 'urteilen' }, {})).toEqual({ text: 'neu' });
  });
});
