import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { createMatcher, createValidator, mitTextsignalen, planeAblauf, planungsDaten, type CatalogBundle, type FmtMatcher } from '@fmt/core';
import { buildApp } from '../src/app.js';

/**
 * Der Baukasten rechnet im Browser, API und MCP auf dem Server. Derselbe Text muss denselben Ablauf ergeben: der Browser
 * lädt /api/catalog, fragt /api/text-signals und plant mit denselben Kernfunktionen.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const TEXTE = (JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/server/test/qualitaet300/faelle.json'), 'utf8')).faelle as Array<{ text: string }>)
  .map((f) => f.text)
  .filter((_, i) => i % 10 === 3);

/** Ersatz für den Stundenleser: feste Merkmale, wie sie das Modell bei sicherer Lesung liefert. */
const LESER = {
  modelId: 'test',
  koepfe: { ziele: [], klassen: {}, max_len: 384 },
  lies: async () => ({
    ausgangspunkt: { wert: 'sachfrage', p: 0.9 },
    arbeitsgegenstand: { wert: 'sachinformation', p: 0.9 },
    hauptarbeitsform: { wert: 'diskutieren-abwaegen', p: 0.9 },
    stundenfunktion: { wert: 'einfuehrung', p: 0.9 },
    sozialform: { wert: 'gruppen-gleich', p: 0.9 },
    zielart: { wert: 'konzepte', p: 0.9 },
    handlung: { wert: 'act.explain', p: 0.9 }
  })
};

for (const [name, stundenleser] of [['ohne Modelle', null], ['mit Stundenleser', LESER]] as const) {
  describe(`Baukasten und API planen gleich (${name})`, () => {
    let app: Awaited<ReturnType<typeof buildApp>>;
    let matcher: FmtMatcher;
    beforeAll(async () => {
      app = await buildApp({ distDataDir: path.join(ROOT, 'dist-data'), textmodell: null, stundenleser: stundenleser as never });
      const katalog = (await app.inject({ url: '/api/catalog' })).json() as CatalogBundle;
      const daten = planungsDaten(katalog);
      matcher = createMatcher(daten, createValidator(daten));
    });
    afterAll(() => app.close());

    it('gleicher Text, gleicher Ablauf', async () => {
      const abweichend: string[] = [];
      let ablaeufe = 0;
      for (const text of TEXTE) {
        const api = (await app.inject({ method: 'POST', url: '/api/plan', payload: { text } })).json();
        const sig = (await app.inject({ method: 'POST', url: '/api/text-signals', payload: { text } })).json();
        const web = planeAblauf(matcher, mitTextsignalen({ text }, { text, ...sig }, matcher.lesen(text).kriterien)).ergebnis;
        if (web.modus === 'ablauf') ablaeufe++;
        const a = api.modus === 'phase' ? api.vorschlaege.map((v: { baustein: string }) => v.baustein) : api.maschinenlesbar.arrangement;
        const w = web.modus === 'phase' ? web.vorschlaege.slice(0, 10).map((v) => v.baustein) : web.arrangement;
        if (JSON.stringify(a) !== JSON.stringify(w)) abweichend.push(text);
      }
      expect(abweichend).toEqual([]);
      expect(ablaeufe).toBeGreaterThan(20);
    }, 60_000);
  });
}
