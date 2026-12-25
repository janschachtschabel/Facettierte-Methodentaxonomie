import { z } from 'zod';
import { klassifikationsAntwort } from '../../antworten.js';
import { BEGRIFFE_MAX, begriffeAus } from '../../eingaben.js';
import { errorResult, text, textResult, type WerkzeugKontext } from '../schema.js';

export function registriere(ctx: WerkzeugKontext) {
  const { server, store } = ctx;
  server.registerTool(
    'resolve_terms',
    {
      description:
        'Übersetzt Wörter in Codes der Anfragefelder („Klasse 7“ → bildungsstufe sek1, „Beamer“ → maxTechnik t-projektion); status eindeutig, mehrdeutig (nachfragen) oder unbekannt. ' +
        'Mit text liest es einen Freitext: erkannte Felder, Fach, Thema, passende Methoden und pflichtangaben (fehlt: danach fragen; angenommen: als Annahme nennen).',
      inputSchema: {
        begriffe: z
          .array(z.union([z.string().max(200), z.object({ begriff: z.string().max(200), feld: z.string().max(80).optional() })]))
          .max(BEGRIFFE_MAX)
          .optional()
          .describe(`Bis zu ${BEGRIFFE_MAX} Begriffe, je Text oder {begriff, feld} (feld: Anfragefeld oder Facetten-ID)`),
        text: text('Freitext der Unterrichtsidee mit Rahmen, Ziel und Lerngruppe').optional()
      }
    },
    async ({ begriffe, text: roh }) => {
      const t = roh?.trim();
      if (!begriffe?.length && !t) return errorResult('Bitte begriffe oder text übergeben.');
      const out: Record<string, unknown> = {};
      if (begriffe?.length) {
        // Eine Facetten-ID als feld meint das Anfragefeld, das sie trägt.
        const zuFeld = (f?: string) => (f ? store.fmt4.anfragevertrag.find((a) => a.facette === f)?.feld ?? f : f);
        const liste = begriffeAus({ begriffe: begriffe.map((b) => (typeof b === 'string' ? b : { ...b, feld: zuFeld(b.feld) })) });
        if (typeof liste === 'string') return errorResult(liste);
        out.aufloesungen = store.begriffe.aufloesen(liste);
      }
      if (t) Object.assign(out, await klassifikationsAntwort(store, t));
      return textResult(out);
    }
  );
}
