import { z } from 'zod';
import { DIFF_MATRIX_PERSONAS, getDifferentiationMetaSummary } from '@fmt/core';
import { differenzierungsMerkmale } from '../../catalog-store.js';
import { vokabularUebersicht } from '../../antworten.js';
import { merkmalsliste } from '../../elementmerkmale.js';
import { merkmalsblatt } from '../../merkmalsblatt.js';
import { suchkernVertrag, suchkernVokabular } from '../../suchkern-antworten.js';
import { MAX_TEXT_CHARS } from '../../routes/validation.js';
import { aehnlichste, argumenteAlsSchema, fehlerResult, textResult, type WerkzeugKontext } from '../schema.js';

/** Höchstens so viele Werte je Seite; größere Vokabulare kommen ohne Angabe seitenweise. */
export const PRO_SEITE_MAX = 100;

/** Einträge außerhalb der Vokabulare, die describe_vocabulary ebenfalls liefert. */
const WEITERE: Record<string, string> = {
  differenzierung: 'Lernvoraussetzungen, Schnellprofile, Personas und Handlungsebenen der Differenzierung (suche = Oberkategorie)',
  katalog: 'Ketten mit Schritten, Passungsregeln, Planungsprofile, W-Felder, Teilgruppen-Tabelle, Zahl der Methoden',
  stundenmerkmale: 'Merkmalsblatt: neun Kernmerkmale der Ablaufwahl und didaktischer Ansatz (die übrigen unter elementmerkmale) mit allen Werten, Erklärungen und Leseregeln',
  elementmerkmale: 'Merkmale der Methoden, Ansätze, Abläufe, Hilfen und Teilgruppen mit ihren Fragen (suche = Merkmal, dann mit Werten)',
  suchvertrag: 'Angaben der Suche nach Lernhandlung (search_methods modus lernhandlung) mit Werten und Beispiel'
};

/** Was ein Feld ohne Werteliste nimmt, je Typ. */
const TYP_HINWEIS: Record<string, string> = {
  zahl: 'ganze Zahl innerhalb der Grenzen; eine Zahl als Text („30“) geht auch',
  bool: 'true oder false',
  text: `freier Text, höchstens ${MAX_TEXT_CHARS} Zeichen`,
  kennungen: 'Kennung oder Liste von Kennungen aus dem Katalog (search_methods, get_methods)'
};

/** Kurze Übersicht (≤ 8.000 Zeichen): je Feld und Facette Name, Zahl der Werte und Bezeichnung. */
function uebersicht(ctx: WerkzeugKontext) {
  const u = ctx.store.vokabular.uebersicht();
  const zeile = (name: string, label: string, n: number, typ?: string) => `${name}${n ? ` (${n})` : typ && typ !== 'code' ? ` (${typ})` : ''}: ${label}`;
  return {
    hinweis:
      'Mit feld (Anfragefeld, Facetten-ID oder Vokabular-ID) kommen die Werte mit Bezeichnung, Definition, altLabels und Verweisen. ' +
      'In Anfragen nimmt jedes Codefeld Code, Bezeichnung, altLabel oder URI; Facetten-IDs als Schlüssel in facetten werden zum Anfragefeld.',
    anfragefelder: u.anfragefelder.map((a) => zeile(a.feld, a.label, a.werte, a.typ)),
    facetten: u.facetten.filter((f) => f.werte).map((f) => zeile(f.id, f.label, f.werte)),
    weitere: { ...WEITERE, werkzeuge: `weitere Argumente eines Werkzeugs: ${[...ctx.argumente.keys()].join(', ')}` }
  };
}

export function registriere(ctx: WerkzeugKontext) {
  const { server, store } = ctx;
  server.registerTool(
    'describe_vocabulary',
    {
      description:
        'Vokabular der Anfragen: ohne feld die Übersicht der Anfragefelder und Facetten; mit feld (Anfragefeld, Facetten-ID, Vokabular-ID) die Werte mit Bezeichnung, Definition, altLabels und Verweisen, seitenweise. ' +
        'Dazu feld "stundenmerkmale" (was du aus dem Text lesen sollst), "elementmerkmale", "differenzierung", "katalog", "suchvertrag" oder ein Werkzeugname (weitere Argumente).',
      inputSchema: {
        feld: z.string().max(120).optional().describe('Anfragefeld, Facetten-ID, Vokabular-ID oder Name aus der Übersicht'),
        suche: z.string().max(200).optional().describe('Nur Werte, deren Code, Bezeichnung, altLabel oder Definition dies enthält'),
        seite: z.number().int().min(1).optional(),
        proSeite: z.number().int().min(1).max(PRO_SEITE_MAX).optional().describe(`Werte je Seite (höchstens ${PRO_SEITE_MAX})`)
      }
    },
    async ({ feld, suche, seite, proSeite }) => {
      if (!feld) return textResult(uebersicht(ctx));
      if (feld === 'differenzierung') {
        const { variables, gesperrteKategorien } = differenzierungsMerkmale(store.bundle, suche);
        return textResult({
          ...getDifferentiationMetaSummary(),
          personas: DIFF_MATRIX_PERSONAS.map((p) => ({ id: p.id, name: p.name, description: p.description })),
          anpassungsvariablen: variables,
          gesperrteKategorien
        });
      }
      if (feld === 'katalog') return textResult({ schemes: store.bundle.schemes.map((s) => ({ id: s.id, titel: s.titel })), ...vokabularUebersicht(store) });
      if (feld === 'stundenmerkmale') return textResult(merkmalsblatt(store));
      if (feld === 'elementmerkmale') return textResult(merkmalsliste(store, suche));
      if (feld === 'suchvertrag') {
        const { version: _v, ergaenzung_3_2: ergaenzung, ...vertrag } = suchkernVertrag(store.suchkern);
        return textResult({ ...vertrag, ergaenzung });
      }
      const argumente = ctx.argumente.get(feld);
      if (argumente) return textResult({ werkzeug: feld, argumente: argumenteAlsSchema(argumente) });
      const gross = store.vokabular.vokabular(feld, suche ? { suche } : {});
      if (gross) {
        const ps = proSeite ?? (gross.gesamt > PRO_SEITE_MAX ? PRO_SEITE_MAX : undefined);
        return textResult(ps || seite ? store.vokabular.vokabular(feld, { seite, proSeite: ps ?? PRO_SEITE_MAX, ...(suche ? { suche } : {}) }) : gross);
      }
      // Vokabulare der Lernhandlungssuche, die das Register noch nicht führt.
      const alt = suchkernVokabular(store.suchkern, feld);
      if (alt) return textResult(alt);
      const u = store.vokabular.uebersicht();
      // Anfragefelder ohne Werteliste (Zahl, Ja/Nein, Text, Kennungen): Typ und Grenzen.
      const ohneListe = u.anfragefelder.find((a) => !a.vokabular && (a.feld === feld || a.facette === feld));
      if (ohneListe) {
        const { feld: name, facette, label, typ, grenzen } = ohneListe;
        return textResult({ feld: name, ...(facette ? { facette } : {}), label, typ, ...(grenzen ? { grenzen } : {}), hinweis: TYP_HINWEIS[typ] ?? 'freier Wert' });
      }
      const namen = [...u.anfragefelder.map((a) => a.feld), ...u.facetten.map((f) => f.id), ...Object.keys(store.fmt4.vokabulare), ...Object.keys(WEITERE)];
      const nah = aehnlichste(feld, namen).map((n) => ({ code: n, label: u.anfragefelder.find((a) => a.feld === n)?.label ?? u.facetten.find((f) => f.id === n)?.label ?? n }));
      return fehlerResult({
        fehler: `Unbekanntes Feld oder Vokabular „${feld}“.`,
        feld: 'feld',
        eingabe: feld,
        // Ohne ähnlichen Namen die nächsten Vokabulare des Vokabulardiensts: nie ohne Vorschlag.
        vorschlaege: nah.length ? nah : store.vokabular.naechsteVokabulare(feld, 3)
      });
    }
  );
}
