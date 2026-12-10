import { z } from 'zod';
import { wloInhaltstypenFuerMethode } from '@fmt/core';
import { KACHEL_FELDER, WLO_INHALTSTYPEN, searchWloOer } from '../../routes/oer.js';
import { MAX_TEXT_CHARS } from '../../routes/validation.js';
import { errorResult, kernfelder, mitUebersetzt, normalFehler, normalisiereAnfrage, textResult, type WerkzeugKontext } from '../schema.js';

export function registriere(ctx: WerkzeugKontext) {
  const { server, store } = ctx;
  server.registerTool(
    'search_oer',
    {
      description:
        `Sucht freie Bildungsmaterialien (OER) live auf WirLernenOnline nach Thema, Fach, Bildungsstufe und Inhaltstyp. Treffer im Kachel-Format (${KACHEL_FELDER.join(', ')}); wwwurl ist der Link, immer genau übernehmen. ` +
        'einordnung sagt, dass die Treffer nicht fachlich auf eine Methode geprüft sind.',
      inputSchema: {
        query: z.string().max(MAX_TEXT_CHARS).describe('Suchbegriff oder Thema, z. B. "Bruchrechnen"'),
        fach: z.string().max(MAX_TEXT_CHARS).optional().describe('Fachname, z. B. "Physik"'),
        fachbereich: kernfelder.fachbereich,
        bildungsstufe: kernfelder.bildungsstufe,
        inhaltstyp: z.string().max(40).optional().describe('Filtert auf einen Inhaltstyp, z. B. arbeitsblatt, uebung, video, interaktiv, quiz, experiment'),
        methode: z
          .string()
          .max(120)
          .optional()
          .describe('Kennung der Methode (z. B. "erklaervideo"): Treffer ihrer Materialart stehen vorn, andere bleiben'),
        nurOffeneLizenz: z.boolean().optional(),
        maxItems: z.number().int().min(1).max(15).optional().describe('Höchstzahl der Treffer (Standard 6)')
      }
    },
    async ({ query, fach, fachbereich, bildungsstufe, inhaltstyp, methode, nurOffeneLizenz, maxItems }) => {
      const n = normalisiereAnfrage(store, { fachbereich, bildungsstufe, ...(inhaltstyp !== undefined ? { inhaltstyp } : {}) }, { zusatz: { inhaltstyp: WLO_INHALTSTYPEN } });
      if ('fehler' in n) return normalFehler(n);
      if (Array.isArray(n.anfrage.fachbereich)) return errorResult('Feld „fachbereich“: nur ein Wert erlaubt.');
      try {
        const res = await searchWloOer({
          query,
          ...(fach !== undefined ? { fach } : {}),
          ...(n.anfrage as { fachbereich?: string; bildungsstufe?: string; inhaltstyp?: (typeof WLO_INHALTSTYPEN)[number] }),
          ...(methode ? { inhaltstypen: wloInhaltstypenFuerMethode(store.data, methode.trim()) } : {}),
          nurOffeneLizenz: nurOffeneLizenz ?? false,
          maxItems: maxItems ?? 6
        });
        return textResult({ ...res, ...mitUebersetzt(n.uebersetzt, n.hinweise) });
      } catch (e) {
        return errorResult(e instanceof Error ? e.message : 'WLO-OER-Suche fehlgeschlagen.');
      }
    }
  );
}
