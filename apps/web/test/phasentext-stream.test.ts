import { describe, it, expect } from 'vitest';
import { lesePhasentextAntwort, type PhasentextFortschritt } from '../src/lib/phasentextStream.js';

// Phasentexte vom kleinen Modell (2026-12-28): NDJSON {typ:'start'} {typ:'phase'} … {typ:'ende'} oder {typ:'fehler'}.
function antwort(teile: string[], status = 200): Response {
  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      for (const t of teile) c.enqueue(enc.encode(t));
      c.close();
    }
  });
  return new Response(stream, { status, headers: { 'Content-Type': 'application/x-ndjson' } });
}

describe('lesePhasentextAntwort', () => {
  it('meldet Start und jede Phase mit Restzeit und liefert am Ende Tabelle und Ausarbeitung', async () => {
    const stand: PhasentextFortschritt[] = [];
    const ende = await lesePhasentextAntwort(
      antwort([
        '{"typ":"start","phasen":2,"schaetzungMs":4000}\n{"typ":"pha',
        'se","key":"step-0","nr":1,"von":2,"text":"A","restMs":2000}\n',
        '{"typ":"phase","key":"step-1","nr":2,"von":2,"text":"B","restMs":0}\n{"typ":"ende","quelle":"modell","ausarbeitung":"# E","thematischeTabelle":[{"key":"step-0"}],"meta":{"dauerMs":3900}}\n'
      ]),
      (f) => stand.push({ ...f })
    );
    expect(stand).toEqual([
      { fertig: 0, gesamt: 2, restMs: 4000 },
      { fertig: 1, gesamt: 2, restMs: 2000 },
      { fertig: 2, gesamt: 2, restMs: 0 }
    ]);
    expect(ende).toEqual({ ausarbeitung: '# E', thematischeTabelle: [{ key: 'step-0' }], dauerMs: 3900 });
  });

  it('gibt eine Fehlerzeile und einen Abbruch als Fehler zurück', async () => {
    expect(await lesePhasentextAntwort(antwort(['{"typ":"fehler","fehler":"kaputt"}\n']), () => {})).toEqual({ fehler: 'kaputt' });
    expect((await lesePhasentextAntwort(antwort(['{"typ":"start","phasen":1,"schaetzungMs":1}\n']), () => {})).fehler).toMatch(/abgebrochen/);
  });

  it('liest eine 503-Antwort ohne Modell als Fehler mit Kennzeichen', async () => {
    const res = new Response(JSON.stringify({ fehler: 'Das Phasentext-Modell ist auf diesem Server nicht geladen.' }), { status: 503 });
    const ende = await lesePhasentextAntwort(res, () => {});
    expect(ende).toEqual({ fehler: 'Das Phasentext-Modell ist auf diesem Server nicht geladen.', ohneModell: true });
  });
});
