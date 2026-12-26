import { describe, it, expect, vi, afterEach } from 'vitest';
import { runDirectTranslate } from '../src/lib/directLlm.js';
import type { ByokSettings } from '../src/data/CatalogContext.js';

afterEach(() => vi.unstubAllGlobals());

const byok = { enabled: true, directBrowser: true, provider: 'openai', apiKey: 'k', model: 'm', baseUrl: 'https://api.openai.com/v1' } as unknown as ByokSettings;

/** Server and model as the browser sees them: the calls to the own server are recorded, the model answers with `antwort`. */
function stelleNach(antwort: unknown) {
  const rufe: Array<{ url: string; body: Record<string, any> }> = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { body?: string }) => {
      const json = (x: unknown) => ({ ok: true, status: 200, json: async () => x });
      if (!url.startsWith('/api/')) return json({ choices: [{ message: { content: JSON.stringify(antwort) } }] });
      const body = JSON.parse(init?.body || '{}');
      rufe.push({ url, body });
      return json(body.task === 'translate' ? { llmBriefing: { systemPrompt: 's', userPrompt: 'u', maxTokens: 1600 } } : { quelle: 'llm', ergebnis: { modus: 'ablauf' } });
    })
  );
  return rufe;
}

describe('runDirectTranslate (KI direkt aus dem Browser)', () => {
  it('lässt den Server die Antwort des Modells auswerten, mit dem Text der Anfrage (Runde 5, P1)', async () => {
    const rufe = stelleNach({ modus: 'ablauf', zieltyp: 'kooperatives-lernen' });
    const text = 'Geschichte Klasse 9 mit einem Gruppenpuzzle, 90 Minuten';
    const j = await runDirectTranslate(byok, text);
    expect(rufe.map((r) => [r.url, r.body.task])).toEqual([
      ['/api/assistant/briefing', 'translate'],
      ['/api/assistant/briefing', 'translate-auswerten']
    ]);
    expect(rufe[1].body.payload).toEqual({ text, antwort: { modus: 'ablauf', zieltyp: 'kooperatives-lernen' } });
    expect(j.ergebnis).toEqual({ modus: 'ablauf' });
  });

  it('gibt die gesetzten Felder getrennt von der Antwort des Modells mit, damit sie Vorrang haben (App-Nachzug N3)', async () => {
    const rufe = stelleNach({ zielart: 'verstehen', bildungsstufe: 'sek2' });
    await runDirectTranslate(byok, 'etwas über Pflanzen', { bildungsstufe: 'primar', zeitMin: 45 });
    expect(rufe[0].body).toEqual({ task: 'translate', payload: { bildungsstufe: 'primar', zeitMin: 45, text: 'etwas über Pflanzen' } });
    expect(rufe[1].body.payload).toEqual({
      bildungsstufe: 'primar',
      zeitMin: 45,
      text: 'etwas über Pflanzen',
      antwort: { zielart: 'verstehen', bildungsstufe: 'sek2' }
    });
  });
});
