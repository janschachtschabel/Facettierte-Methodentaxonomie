import { z } from 'zod';
import { suchkern, istHilfe, type SearchCriteria } from '@fmt/core';
import { methodenTreffer } from '../../antworten.js';
import { kettenschrittFehler } from '../../eingaben.js';
import { suchkernInterneMeldung, suchkernSucheKompakt } from '../../suchkern-antworten.js';
import { SUCHE_LIMIT_MAX } from '../../routes/openapi.js';
import { applySubjectFilter } from '../../routes/api.js';
import { MAX_TEXT_CHARS } from '../../routes/validation.js';
import {
  codes,
  errorResult,
  facetten,
  feldZu,
  fehlerResult,
  freierText,
  ganzeZahl,
  kernfelderSuche,
  mitUebersetzt,
  normalFehler,
  normalisiereAnfrage,
  offen,
  text,
  textResult,
  type WerkzeugKontext
} from '../schema.js';

/** Anfragefelder, die die Suche nach Lernhandlung als Angabe liest (Feld → Kategorie des Suchvertrags). */
const ALS_ANGABE: Record<string, string> = { handlung: 'handlung', handlung2: 'handlung2', gruppe: 'anzahl', zeitMin: 'zeit', termine: 'termine', lehrende: 'lehrende' };

/** Argumente der Suche nach Lernhandlung (wie REST /api/search); Form und Inhalt prüft der Kern. */
const LERNHANDLUNG = {
  id: z.string().max(80).describe('Kennung der Anfrage (A–Z a–z 0–9 . _ : -); ohne Angabe „mcp“'),
  absicht: z.unknown().describe('zielpassung (Standard) oder suche (Ideensuche ohne Eignungszusage)'),
  angaben: z
    .preprocess((v, c) => {
      // Ein eigener Schlüssel „__proto__“ (stdio, JSON.parse) ginge in der Schemaprüfung still verloren: lieber ablehnen.
      if (typeof v === 'object' && v !== null && Object.prototype.hasOwnProperty.call(v, '__proto__'))
        c.addIssue({ code: 'custom', message: 'unbekannte Kategorie __proto__; der Vertrag ist geschlossen' });
      return v;
    }, z.unknown())
    .describe('Angaben nach dem Suchvertrag (describe_vocabulary feld "suchvertrag"), z. B. {"handlung":"act.explain","anzahl":26}'),
  verbindlichkeit: z.unknown().describe('{ kategorie: bedingung | wunsch | kontext | rueckfrage }'),
  umfang: z.enum(['kompakt', 'voll']).describe('kompakt (Standard) oder voll (Rohantwort mit Entscheidungsnachweis)')
};

export function registriere(ctx: WerkzeugKontext) {
  const { server, store } = ctx;
  const f3 = store.suchkern;
  const raumCodes = codes(store, 'raumBietet');
  const schrift = [...(store.bundle.schemes.find((s) => s.id === 'schriftbedarf')?.werte || []).map((w) => w.id), 'lesen', 'schreiben'];
  /** Suchfilter außerhalb der Anfragefelder (wie REST /api/methods). */
  const ZUSATZ: Record<string, readonly string[] | z.ZodTypeAny> = {
    status: codes(store, 'status'),
    minEvidenz: codes(store, 'minEvidenz'),
    eintragsart: codes(store, 'eintragsart'),
    fach: freierText,
    fuerFachbereich: codes(store, 'fachbereich'),
    maxDauer: ganzeZahl(0),
    raumbedarf: raumCodes,
    ohneRaumbedarf: raumCodes,
    'requirements.space': raumCodes,
    schriftbedarf: schrift,
    'requirements.literacy': schrift,
    adaptivitaet: codes(store, 'adaptivitaet'),
    aufgabe: codes(store, 'aufgabe'),
    kettenschritt: z.string().max(80)
  };
  const NAME: Record<string, string> = { 'requirements.space': 'raumbedarf', 'requirements.literacy': 'schriftbedarf' };
  /** Bedeutung der Suchfilter (describe_vocabulary feld "search_methods"). */
  const FILTER: Record<string, string> = {
    status: 'Status des Eintrags',
    minEvidenz: 'Mindestens dieser Evidenzgrad (A, B, C)',
    eintragsart: 'Nur Methoden (tragen eine Phase) oder nur Hilfen (stützen Lernende in einer Methode)',
    fach: 'Fachname, z. B. "Physik"; wirkt wie fuerFachbereich mit dem Fachbereich des Fachs',
    fuerFachbereich: 'Passend für einen Fachbereich: Methoden des Bereichs und fachübergreifende, ohne die ungeeigneten',
    maxDauer: 'Höchstdauer in Minuten',
    raumbedarf: 'Nur Methoden, die mindestens eine dieser Raumeigenschaften brauchen (auch requirements.space)',
    ohneRaumbedarf: 'Nur Methoden, die keine dieser Raumeigenschaften brauchen',
    schriftbedarf: 'Nur Methoden, die Lesen (liest) oder Schreiben (schreibt) brauchen; lesen/schreiben gehen auch',
    adaptivitaet: 'Adaptivität',
    aufgabe: 'Aufgabenstruktur',
    kettenschritt: 'Schritt-ID der Kette (z. B. k2), nur zusammen mit zieltyp: Methoden, die diesen Schritt füllen'
  };
  ctx.argumente.set('search_methods', {
    ...LERNHANDLUNG,
    ...Object.fromEntries(Object.entries(FILTER).map(([k, d]) => [k, z.unknown().describe(`modus katalog: ${d}`)]))
  });

  server.registerTool(
    'search_methods',
    {
      description:
        'Sucht Methoden und Hilfen im Katalog: Freitext (auch Synonym, Phasenname), Kernfelder und Facetten, Kette (zieltyp) mit kettenschritt. Treffer mit Bedarf, Eignung, Evidenz und Kettenschritten. ' +
        'modus lernhandlung: Suche nach dem, was die Lernenden tun, mit Zusageklassen (gestützt … Konflikt); braucht angaben (describe_vocabulary feld "suchvertrag"). ' +
        'Eine Stunde planen: plan_scenario.',
      inputSchema: offen({
        text: text('Suchwort, Synonym oder Phasenname').optional(),
        ...kernfelderSuche,
        facetten,
        modus: z.enum(['katalog', 'lernhandlung']).optional().describe('katalog (Standard) oder lernhandlung'),
        angaben: LERNHANDLUNG.angaben.optional().describe('modus lernhandlung: Angaben nach dem Suchvertrag, z. B. {"handlung":"act.explain","anzahl":26}'),
        limit: z.number().int().min(1).max(SUCHE_LIMIT_MAX).optional().describe('Höchstzahl der Treffer (katalog ≤ 100, Standard 20; lernhandlung Standard 10)')
      })
    },
    async (args) => {
      const { modus, limit, ...rest } = args as Record<string, unknown> & { modus?: string; limit?: number; text?: string };
      if (modus === 'lernhandlung') {
        // Unbekannte Schlüssel prüft der Kern nach dem Suchvertrag, damit der Fehler derselbe ist wie bei REST /api/search.
        const fremd = Object.fromEntries(Object.entries(rest).filter(([k]) => !['text', 'facetten'].includes(k) && !Object.hasOwn(LERNHANDLUNG, k) && !feldZu(store, k)));
        for (const k of Object.keys(fremd)) delete rest[k];
        const n = normalisiereAnfrage(store, rest, { eigene: LERNHANDLUNG, ohne: ['text'] });
        if ('fehler' in n) return normalFehler(n);
        const ungenutzt = Object.keys(n.anfrage).find((k) => !ALS_ANGABE[k]);
        if (ungenutzt) return errorResult(`Feld „${ungenutzt}“: im modus lernhandlung nicht verwendet; Angaben nach dem Suchvertrag in angaben (describe_vocabulary feld "suchvertrag").`);
        const { umfang, id, angaben, ...eingabe } = n.eigene as { umfang?: string; id?: string; angaben?: unknown };
        let alle = angaben;
        if (Object.keys(n.anfrage).length) {
          if (angaben != null && (typeof angaben !== 'object' || Array.isArray(angaben))) return errorResult('Feld „angaben“: erwartet wird ein Objekt.');
          alle = { ...Object.fromEntries(Object.entries(n.anfrage).map(([k, v]) => [ALS_ANGABE[k], v])), ...((angaben as object) ?? {}) };
        }
        let antwort: suchkern.SuchkernAntwort32;
        try {
          antwort = f3.suche32.sucheJson(
            { id: id ?? 'mcp', ...(rest.text !== undefined ? { text: rest.text } : {}), ...eingabe, ...fremd, ...(alle !== undefined ? { angaben: alle } : {}) } as suchkern.SuchkernEingabe32,
            f3.modusStandard
          );
        } catch (e) {
          if (e instanceof suchkern.SuchkernEingabeFehler) return fehlerResult({ ...suchkern.fehlerAntwort(e) });
          ctx.log?.error({ err: e }, 'Suche nach Lernhandlung: interner Fehler');
          return errorResult(suchkernInterneMeldung(e));
        }
        const extra = mitUebersetzt(n.uebersetzt, n.hinweise);
        if (umfang !== 'voll') return textResult({ ...suchkernSucheKompakt(f3, antwort, limit ?? 10), ...extra });
        // Wie REST /api/search?limit=: nur liste wird gekürzt, liste_gesamt nennt die Anzahl davor.
        if (limit !== undefined) return textResult({ ...antwort, liste: antwort.liste.slice(0, limit), liste_gesamt: antwort.liste.length, ...extra });
        return textResult({ ...antwort, ...extra });
      }
      if (limit !== undefined && limit > 100) return errorResult('Feld „limit“: im modus katalog höchstens 100.');
      const n = normalisiereAnfrage(store, rest, { zusatz: ZUSATZ, ohne: ['text'], liste: ['fachbereich', 'bildungsstufe', 'vorwissen', 'raum', 'maxTechnik'] });
      if ('fehler' in n) return normalFehler(n);
      const criteria: Record<string, unknown> = { ...(typeof rest.text === 'string' ? { text: rest.text.slice(0, MAX_TEXT_CHARS) } : {}) };
      for (const [k, v] of Object.entries(n.anfrage)) criteria[NAME[k] ?? k] = v;
      const badSchritt = kettenschrittFehler(store, criteria);
      if (badSchritt) return errorResult(badSchritt.fehler);
      const t0 = process.hrtime.bigint();
      const fachErkannt = applySubjectFilter(store, criteria as SearchCriteria);
      const hits = store.search.suche(criteria as SearchCriteria);
      const textQuery = typeof criteria.text === 'string' ? criteria.text.trim() : '';
      const semantic = textQuery && hits.length < 5 ? store.classifyText(textQuery) : null;
      const dauerMs = Math.round(Number(process.hrtime.bigint() - t0) / 1e4) / 100;
      const hilfenGesamt = store.bundle.bausteine.filter(istHilfe).length;
      const hilfenTreffer = hits.filter(istHilfe).length;
      const max = limit ?? 20;
      return textResult({
        gesamt: store.bundle.bausteine.length,
        gesamtMethoden: store.bundle.bausteine.length - hilfenGesamt,
        gesamtHilfen: hilfenGesamt,
        anzahl: hits.length,
        anzahlMethoden: hits.length - hilfenTreffer,
        anzahlHilfen: hilfenTreffer,
        angezeigt: Math.min(hits.length, max),
        dauerMs,
        ...(fachErkannt !== undefined ? { fachErkannt } : {}),
        ...mitUebersetzt(n.uebersetzt, n.hinweise),
        treffer: hits.slice(0, max).map((b) => methodenTreffer(store, b)),
        ...(semantic ? { semantischeVorschlaege: semantic.methodenVorschlaege.slice(0, 6), skalenHinweise: semantic.skalen } : {}),
        lizenz: `${store.bundle.licenseName} (${store.bundle.creator})`
      });
    }
  );
}
