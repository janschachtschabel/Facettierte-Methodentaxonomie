import { describe, it, expect, vi, afterEach } from 'vitest';
import { runDirectElaborate } from '../src/lib/directLlm.js';

// Direkte Anbindung im Browser (2026-12-08): Rahmentext und Phasen-Teilprompts laufen gleichzeitig, der Server setzt
// den Entwurf zusammen; kein Aufruf schreibt den ganzen Entwurf neu.
describe('runDirectElaborate', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('nutzt Rahmenprompt und Phasen-Teilprompts und lässt den Server zusammensetzen', async () => {
    const llmAufrufe: string[] = [];
    let zusammensetzen: Record<string, unknown> | null = null;
    vi.stubGlobal('fetch', async (url: string, init: { body: string }) => {
      const body = JSON.parse(init.body);
      const antwort = (x: unknown) => ({ ok: true, json: async () => x });
      if (url === '/api/assistant/briefing' && body.task === 'elaborate') {
        return antwort({
          rahmenPrompt: { systemPrompt: 's', userPrompt: 'RAHMENTEXT', maxTokens: 100 },
          narrativePrompt: { systemPrompt: 's', userPrompt: 'GESAMT', maxTokens: 100 },
          tableBatches: [{ prompt: { systemPrompt: 'thematischeTabelle', userPrompt: 'p', maxTokens: 100 } }],
          fallbackTable: [{ key: 'step-0', methodProcedure: 'alt', groupAdaptations: {} }],
          fallbackMarkdown: 'FALLBACK'
        });
      }
      if (url === '/api/assistant/briefing' && body.task === 'elaborate-zusammensetzen') {
        zusammensetzen = body.payload;
        return antwort({ ausarbeitung: 'ZUSAMMEN', thematischeTabelle: body.payload.zeilen });
      }
      llmAufrufe.push(body.messages[1].content);
      const content = body.messages[0].content.includes('thematischeTabelle')
        ? JSON.stringify({ thematischeTabelle: [{ key: 'step-0', methodProcedure: 'neu' }] })
        : '## 1. Rahmendaten\nKI';
      return antwort({ choices: [{ message: { content } }] });
    });
    const r = await runDirectElaborate(
      { enabled: true, directBrowser: true, provider: 'custom', baseUrl: 'http://llm.test/v1', model: 'm', apiKey: '' } as never,
      { arrangement: { typ: 'Arrangement' } }
    );
    expect(llmAufrufe.sort()).toEqual(['RAHMENTEXT', 'p']);
    expect(r.ausarbeitung).toBe('ZUSAMMEN');
    expect(zusammensetzen!.rahmenText).toBe('## 1. Rahmendaten\nKI');
    expect((zusammensetzen!.zeilen as Array<{ methodProcedure: string }>)[0].methodProcedure).toBe('neu');
    expect(r.meta.teilprompts).toBe(2);
  });
});
