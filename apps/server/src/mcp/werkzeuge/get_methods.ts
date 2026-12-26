import { z } from 'zod';
import { KennungIndex, type Baustein } from '@fmt/core';
import { evidenzBezugVon, methodenDetail, methodenTreffer } from '../../antworten.js';
import { suchkernMethode } from '../../suchkern-antworten.js';
import { angabenKurz, angabenZu } from '../../elementmerkmale.js';
import type { CatalogStore } from '../../catalog-store.js';
import { aehnlichste, fehlerResult, textResult, type WerkzeugKontext } from '../schema.js';
import { ohneHerkunft } from '../../herkunft.js';

/** Felder außer den Facetten, die ein Vergleich nebeneinanderstellt: Eintragsart, Bedarf, Eignung, Evidenzbezug. */
const VERGLICHEN: Array<[string, string, (x: Baustein) => unknown]> = [
  ['eintragsart', 'Eintragsart', (x) => x.eintragsart || 'methode'],
  ['raumbedarf', 'Bedarf: Raum', (x) => x.raumbedarf || []],
  ['fachausstattungArt', 'Bedarf: Fachausstattung', (x) => x.fachausstattungArt],
  ['schriftbedarf', 'Bedarf: Schrift', (x) => x.schriftbedarf || []],
  ['termineMin', 'Bedarf: Termine', (x) => x.termineMin],
  ['fachbereich', 'Eignung: Fachbereich', (x) => x.fachbereich || []],
  ['fachbereichUngeeignet', 'Eignung: ungeeignet für Fachbereich', (x) => x.fachbereichUngeeignet || []],
  ['ungeeignetBeiStufe', 'Eignung: ungeeignet für Bildungsstufe', (x) => x.ungeeignetBeiStufe || []],
  ['ungeeignetBeiVorwissen', 'Eignung: ungeeignet bei Vorwissen', (x) => x.ungeeignetBeiVorwissen || []],
  ['eignungsgrund', 'Eignung: Begründung', (x) => x.eignungsgrund],
  ['evidenzBezug', 'Evidenzbezug', evidenzBezugVon]
];

/** Vergleich zweier Einträge Facette für Facette und in Bedarf, Eignung und Evidenzbezug. */
export function vergleiche(store: CatalogStore, a: Baustein, b: Baustein) {
  const unterschiede: Array<{ facette: string; label: string; a: unknown; b: unknown }> = [];
  const gemeinsam: string[] = [];
  const verglichen: string[] = [];
  const vergleich = (feld: string, label: string, va: unknown, vb: unknown) => {
    verglichen.push(feld);
    if (JSON.stringify(va ?? null) !== JSON.stringify(vb ?? null)) unterschiede.push({ facette: feld, label, a: va ?? null, b: vb ?? null });
    else gemeinsam.push(label);
  };
  for (const f of store.bundle.facetten) vergleich(f.feld, f.name, a[f.feld], b[f.feld]);
  for (const [feld, label, wert] of VERGLICHEN) vergleich(feld, label, wert(a), wert(b));
  const kopf = (x: Baustein) => ({ kennung: x.kennung, name: x.name, reichweite: x.reichweite, evidenzgrad: store.search.bestGrade(x) });
  return { methodeA: kopf(a), methodeB: kopf(b), unterschiede, gemeinsam, verglichen };
}

export function registriere(ctx: WerkzeugKontext) {
  const { server, store } = ctx;
  const profile = new KennungIndex(store.fmt4.methoden.map((m) => [m.kennung, m] as const), store.bundle.weiterleitungen);
  const f3 = store.suchkern;
  server.registerTool(
    'get_methods',
    {
      description:
        'Liefert Einträge des Katalogs: kurz die Trefferzeile, voll (Standard) Durchführung, Schnittstellen, Risiken, Bedarf, Eignung, Evidenz, Quellen, Facettenprofil, Prüfstand und Lernhandlungen, ' +
        'merkmale die Merkmale (Kern, möglich, eher nicht), auch von Ansätzen (ansatz:spielbasiert). ' +
        'Mit mehreren Kennungen nennt vergleich die Unterschiede zur ersten. Frühere Kennungen führen zur aktuellen Methode.',
      inputSchema: {
        kennungen: z.array(z.string().max(200)).min(1).max(5).describe('1 bis 5 Kennungen, z. B. ["gruppenpuzzle","abrufquiz"]'),
        umfang: z.enum(['kurz', 'voll', 'merkmale']).optional().describe('kurz, voll (Standard) oder merkmale')
      }
    },
    async ({ kennungen, umfang }) => {
      if (umfang === 'merkmale') {
        const angaben = kennungen.map((k) => angabenZu(store, k));
        const fehlt = kennungen.find((_, i) => !angaben[i]);
        if (fehlt !== undefined) return fehlerResult({ fehler: `Zu „${fehlt}“ gibt es keine Merkmale.`, feld: 'kennungen', eingabe: fehlt });
        return textResult({ hinweis: angaben[0]!.hinweis, elemente: angaben.map((a) => ({ element: a!.element, merkmale: angabenKurz(a!.merkmale) })) });
      }
      const bausteine: Baustein[] = [];
      for (const roh of kennungen) {
        const b = store.blocksById.get(roh.split(':')[0]);
        if (!b) {
          return fehlerResult({
            fehler: `Unbekannte Kennung „${roh}“.`,
            feld: 'kennungen',
            eingabe: roh,
            vorschlaege: aehnlichste(roh, store.bundle.bausteine.map((x) => x.kennung)).map((k) => ({ code: k, label: store.blocksById.get(k)!.name }))
          });
        }
        bausteine.push(b);
      }
      const eintrag = (b: Baustein, angefragt: string) => {
        if (umfang === 'kurz') return methodenTreffer(store, b);
        const m = f3.methodenById.get(angefragt.split(':')[0]) ?? f3.methodenById.get(b.kennung);
        // Prüfstand und Lernhandlungen der Methode; die Aussagen selbst stehen im Facettenprofil.
        const { sichten: _s, suchfaehig: _f, kennung: _k, name: _n, alternativnamen: _a, kurzbeschreibung: _b, angefragt: frueher, hinweis_kennung, ...pruefung } = m
          ? suchkernMethode(f3, m, angefragt.split(':')[0])
          : ({} as Partial<ReturnType<typeof suchkernMethode>>);
        const profil = profile.get(b.kennung);
        return {
          ...methodenDetail(store, b),
          ...(frueher ? { angefragt: frueher, hinweis_kennung } : {}),
          ...(m ? { pruefstand: pruefung } : {}),
          // Herkunftsangaben früherer Fassungen (Merkmalskennung, Migrationsquelle) bleiben im Datenkern; nach außen zählt die Facette.
          ...(profil ? { profil: ohneHerkunft(profil.aussagen) } : {})
        };
      };
      const methoden = bausteine.map((b, i) => eintrag(b, kennungen[i]));
      const vergleich = bausteine.length > 1 ? bausteine.slice(1).map((b) => vergleiche(store, bausteine[0], b)) : undefined;
      return textResult({ methoden, ...(vergleich ? { vergleich } : {}) });
    }
  );
}
