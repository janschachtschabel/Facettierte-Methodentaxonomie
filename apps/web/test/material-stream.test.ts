import { describe, it, expect } from 'vitest';
import { leseMaterialAntwort } from '../src/lib/materialStream.js';

// Material per KI mit Streaming (2026-12-10): NDJSON-Zeilen {typ:'text'} … {typ:'ende'} oder {typ:'fehler'}.
function antwort(teile: string[]): Response {
  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      for (const t of teile) c.enqueue(enc.encode(t));
      c.close();
    }
  });
  return new Response(stream, { status: 200, headers: { 'Content-Type': 'application/x-ndjson' } });
}

describe('leseMaterialAntwort', () => {
  it('meldet den wachsenden Text und liefert am Ende das Material', async () => {
    const zwischen: string[] = [];
    const res = antwort([
      '{"typ":"text","text":"# Ti"}\n{"typ":"te',
      'xt","text":"tel"}\n',
      '{"typ":"ende","quelle":"llm","material":"# Titel komplett"}\n'
    ]);
    const ende = await leseMaterialAntwort(res, (t) => zwischen.push(t));
    expect(zwischen).toEqual(['# Ti', '# Titel']);
    expect(ende).toEqual({ material: '# Titel komplett' });
  });

  it('gibt eine Fehlerzeile als Fehler zurück', async () => {
    const ende = await leseMaterialAntwort(antwort(['{"typ":"text","text":"a"}\n{"typ":"fehler","fehler":"Zeitüberschreitung"}\n']), () => {});
    expect(ende).toEqual({ fehler: 'Zeitüberschreitung' });
  });

  it('meldet einen Abbruch ohne Endzeile', async () => {
    const ende = await leseMaterialAntwort(antwort(['{"typ":"text","text":"a"}\n']), () => {});
    expect(ende.fehler).toMatch(/abgebrochen/);
  });

  it('liest eine 400-Antwort als JSON-Fehler', async () => {
    const res = new Response(JSON.stringify({ fehler: 'Bitte einen gültigen FMT-Methodenbaustein auswählen.' }), { status: 400 });
    const ende = await leseMaterialAntwort(res, () => {});
    expect(ende.fehler).toContain('Methodenbaustein');
  });
});
