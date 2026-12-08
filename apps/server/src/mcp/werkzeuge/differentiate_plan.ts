import { z } from 'zod';
import {
  DIFF_MATRIX_PERSONAS,
  MEASURE_LEVEL_ORDER,
  QUICK_LEARNER_GROUP_PROFILES,
  suchkern,
  scoreDifferentiationMatrix,
  type Arrangement,
  type MeasureEffort,
  type MeasureLevel
} from '@fmt/core';
import { merkmalsEntscheidungenFuerAnfrage } from '../../catalog-store.js';
import { anpassungsAnfrage, situationAus, situationFehler, teilgruppenAlternativen } from '../../kandidaten.js';
import { anpassungLeerFehler, bausteinFehler, kettenschrittFehler, SCORE_LIMIT } from '../../eingaben.js';
import { buildAdaptScenarioZeroLlm } from '../../llm/briefings.js';
import { suchkernInterneMeldung } from '../../suchkern-antworten.js';
import { MAX_TEXT_CHARS } from '../../routes/validation.js';
import {
  codes,
  errorResult,
  facetten,
  fehlerResult,
  freierText,
  kernfelder,
  mitUebersetzt,
  normalFehler,
  normalisiereAnfrage,
  offen,
  plan,
  teilgruppen,
  text,
  textResult,
  type WerkzeugKontext
} from '../schema.js';

const ARTEN = ['anpassen', 'matrix', 'pruefen'] as const;
const kurz = z.string().max(MAX_TEXT_CHARS);
const ebenen = z.array(z.enum(Object.keys(MEASURE_LEVEL_ORDER) as [MeasureLevel, ...MeasureLevel[]])).max(3).describe('unterricht-sofort, material-planung, organisation-system');

export function registriere(ctx: WerkzeugKontext) {
  const { server, store } = ctx;
  const f3 = store.suchkern;
  const enumVon = (feld: string) => z.enum(codes(store, feld) as [string, ...string[]]);
  const gemeinsam = {
    maxAufwand: enumVon('maxAufwand').describe('Höchster Vorbereitungsaufwand der Maßnahmen'),
    includeSystemMeasures: z.boolean().describe('true: auch Schul- und Systemmaßnahmen'),
    ebenen,
    fach: kurz.describe('Fachname; daraus der Fachbereich'),
    situation: z.record(z.string(), z.unknown()).describe('Situation als Objekt (früher); Felder auf oberster Ebene gehen vor')
  };
  /** Weitere Argumente je Art (nicht im Schema gelistet; describe_vocabulary feld "differentiate_plan"). */
  const EIGENE = {
    anpassen: {
      ...gemeinsam,
      scenarioText: kurz.describe('Früherer Name von text'),
      lerngruppenText: kurz.describe('Lernvoraussetzungen in eigenen Worten, z. B. "26 Kinder: 5 DaZ, 2 ADHS"'),
      arrangement: plan.describe('Früherer Name von plan'),
      phasen: z
        .array(
          z.object({
            key: kurz.optional(),
            phaseLabel: kurz,
            durationMin: z.number().int().min(1).optional(),
            baustein: kurz.optional(),
            lernfunktion: kurz.optional(),
            beschreibung: kurz.optional()
          })
        )
        .max(100)
        .describe('Eigene Phasenliste, auch ohne Kennungen'),
      gruppen: teilgruppen.describe('Früherer Name von teilgruppen'),
      anfrage: z.record(z.string(), z.unknown()).describe('Anfrage des Plans (erkannteKriterien aus plan_scenario)')
    },
    matrix: {
      ...gemeinsam,
      quickProfileId: enumVon('quickProfileId').describe('Schnellprofil, z. B. daz, adhs, lrs, vertiefung'),
      personaId: enumVon('personaId').describe('Persona'),
      selectedValues: z.record(kurz, kurz).describe('Ausprägungen je Merkmal, z. B. {"vorwissen":"vorwissen-gering"}'),
      minScore: z.number().int(),
      limit: z.number().int().min(SCORE_LIMIT.min).max(SCORE_LIMIT.max!),
      ohneBewegung: z.boolean().describe('Die Teilgruppe kann sich nicht frei bewegen'),
      kettenschritt: kurz.describe('Schritt-ID der Kette (mit zieltyp)'),
      dauerMin: z.number().int().min(1).describe('Minuten der Phase')
    },
    pruefen: {
      anfrage: z.record(z.string(), z.unknown()).describe('anzahl, handlungen, teilgruppen [{id, anzahl, bedarf}], ueberlappungen'),
      variante: z.record(z.string(), z.unknown()).describe('variant_id, handlungen, braucht'),
      anpassungen: z.array(z.unknown()).max(500).describe('[{id, teilgruppe, art, deckt, mittel, uebernimmt, handlung_nachher, beleg?, ressourcen?}]'),
      verfuegbar: z.record(z.string(), z.number()).describe('verfügbare Ressourcen je Kennung')
    }
  };
  ctx.argumente.set('differentiate_plan', { ...EIGENE.anpassen, ...EIGENE.matrix, ...EIGENE.pruefen });

  server.registerTool(
    'differentiate_plan',
    {
      description:
        'Differenziert für Teilgruppen (Anzahl und Merkmale, keine Einzelnen). anpassen (Standard): je Gruppe und Phase passt, Hilfe oder Tausch mit Beleg, UDL-Basis, parallele Methoden, Zusatzphasen. ' +
        'matrix (quickProfileId, personaId oder selectedValues): Maßnahmen der Punkte-Matrix, mit baustein Alternativen. pruefen (anfrage, variante, anpassungen): Anpassungen einer Variante prüfen.',
      inputSchema: offen({
        art: z.enum(ARTEN).optional().describe('anpassen (Standard), matrix oder pruefen'),
        text: text('Unterrichtsvorhaben oder Entwurf').optional(),
        plan: plan.optional().describe('Arrangement aus plan_scenario (maschinenlesbar)'),
        baustein: z.string().max(200).optional().describe('Kennung einer einzelnen Methode'),
        teilgruppen,
        quickProfileId: z.string().max(80).optional().describe('matrix: Schnellprofil, z. B. daz, adhs, lrs (describe_vocabulary feld "differenzierung")'),
        personaId: z.string().max(80).optional().describe('matrix: Persona (describe_vocabulary feld "differenzierung")'),
        selectedValues: EIGENE.matrix.selectedValues.optional().describe('matrix: Ausprägung je Merkmal, z. B. {"vorwissen":"vorwissen-gering"}'),
        anfrage: EIGENE.pruefen.anfrage.optional().describe('pruefen: anzahl, handlungen, teilgruppen, ueberlappungen; anpassen: erkannteKriterien des Plans'),
        variante: EIGENE.pruefen.variante.optional().describe('pruefen: variant_id, handlungen, braucht'),
        anpassungen: EIGENE.pruefen.anpassungen.optional().describe('pruefen: [{id, teilgruppe, art, deckt, mittel, uebernimmt, handlung_nachher}]'),
        ...kernfelder,
        facetten
      })
    },
    async (args) => {
      const { art = 'anpassen', ...rest } = args as Record<string, unknown> & { art?: (typeof ARTEN)[number] };
      const n = normalisiereAnfrage(store, rest, { eigene: EIGENE[art], ohne: ['text', 'plan', 'baustein', 'teilgruppen'] });
      if ('fehler' in n) return normalFehler(n);
      const extra = mitUebersetzt(n.uebersetzt, n.hinweise);
      const e = n.eigene as Record<string, unknown>;
      const baustein = rest.baustein as string | undefined;
      const gruppen = (rest.teilgruppen ?? e.gruppen) as Array<Record<string, unknown>> | undefined;

      if (art === 'pruefen') {
        if (Object.keys(n.anfrage).length) return errorResult(`Feld „${Object.keys(n.anfrage)[0]}“: art pruefen liest nur anfrage, variante, anpassungen und verfuegbar.`);
        try {
          return textResult(f3.differenzierung.pruefe((e.anfrage ?? {}) as never, (e.variante ?? {}) as never, (e.anpassungen ?? []) as never, (e.verfuegbar ?? null) as never));
        } catch (err) {
          if (err instanceof suchkern.SuchkernDifferenzierungFehler) return fehlerResult({ fehler: 'EingabeFehler', meldung: err.message });
          ctx.log?.error({ err }, 'differentiate_plan: interner Fehler');
          return errorResult(suchkernInterneMeldung(err));
        }
      }

      // Eine Situation als Objekt (früher) zählt wie die Felder auf oberster Ebene; diese gehen vor.
      let sit: Record<string, unknown> = {};
      if (e.situation) {
        const s = normalisiereAnfrage(store, e.situation as Record<string, unknown>);
        if ('fehler' in s) return normalFehler(s);
        sit = s.anfrage;
      }
      const felder = { ...sit, ...n.anfrage };

      if (art === 'matrix') {
        const g = gruppen?.[0] ?? {};
        const quickProfileId = e.quickProfileId as string | undefined;
        const quickProfile = quickProfileId ? QUICK_LEARNER_GROUP_PROFILES.find((p) => p.id === quickProfileId) : undefined;
        const personaId = (e.personaId as string | undefined) ?? (g.personaId as string | undefined) ?? quickProfile?.personaId;
        const mergedSelected = { ...(quickProfile?.selectedValues || {}), ...((g.selectedValues as Record<string, string>) || {}), ...((e.selectedValues as Record<string, string>) || {}) };
        // Dieselbe Prüfung der Situation und des Katalogs wie REST /api/differentiation/score.
        const situation = situationAus(felder) || {};
        const bad = situationFehler(store, situation) || kettenschrittFehler(store, { ...felder, ...e }) || bausteinFehler(store, baustein);
        if (bad) return errorResult(bad.fehler);
        const scoreResult = scoreDifferentiationMatrix({
          personaId,
          selectedValues: Object.keys(mergedSelected).length ? mergedSelected : undefined,
          gesperrt: store.bundle.teilgruppen.gesperrt,
          minScore: e.minScore as number | undefined,
          limit: (e.limit as number | undefined) ?? 12,
          maxTechnik: felder.maxTechnik as string | undefined,
          ohneInternet: felder.ohneInternet as boolean | undefined,
          ohneKI: felder.ohneKI as boolean | undefined,
          includeSystemMeasures: (e.includeSystemMeasures as boolean | undefined) ?? false,
          maxAufwand: e.maxAufwand as MeasureEffort | undefined,
          ebenen: e.ebenen as MeasureLevel[] | undefined
        } as never);
        const ohneSchrift = felder.ohneSchrift ?? g.ohneSchrift;
        const pruefung = teilgruppenAlternativen(store, {
          matrix: scoreResult,
          baustein,
          personaId,
          selectedValues: mergedSelected,
          ohneSchrift: (ohneSchrift == null ? undefined : [ohneSchrift].flat()) as Array<'lesen' | 'schreiben'> | undefined,
          ohneBewegung: (e.ohneBewegung ?? g.ohneBewegung) === true,
          situation,
          lehrende: felder.lehrende as number | undefined,
          zieltyp: felder.zieltyp as string | undefined,
          kettenschritt: e.kettenschritt as string | undefined,
          dauerMin: e.dauerMin as number | undefined
        });
        return textResult({
          ...scoreResult,
          ...merkmalsEntscheidungenFuerAnfrage(store.bundle, personaId, mergedSelected),
          alternativeMethoden: pruefung.alternativen,
          ...(baustein ? { alternativenPruefung: { gleichwertigGeprueft: pruefung.gleichwertigGeprueft, hinweis: pruefung.hinweis, ausgeschlossen: pruefung.ausgeschlossen.slice(0, 10) } } : {}),
          verfuegbareSchnellProfile: QUICK_LEARNER_GROUP_PROFILES.map((p) => ({ id: p.id, label: p.label, profile: p.profile })),
          verfuegbarePersonas: DIFF_MATRIX_PERSONAS.map((p) => ({ id: p.id, name: p.name, description: p.description })),
          ...extra
        });
      }

      // anpassen: dieselben Prüfungen wie REST /api/adapt.
      let anfrageObjekt: Record<string, unknown> | undefined;
      if (e.anfrage) {
        const a = normalisiereAnfrage(store, e.anfrage as Record<string, unknown>, { zusatz: { fach: freierText } });
        if ('fehler' in a) return normalFehler(a);
        anfrageObjekt = a.anfrage;
      }
      const body: Record<string, unknown> = {
        ...e,
        ...felder,
        ...(rest.text !== undefined ? { text: rest.text } : {}),
        ...(baustein !== undefined ? { baustein } : {}),
        ...(gruppen ? { gruppen } : {}),
        ...((rest.plan ?? e.arrangement) ? { arrangement: rest.plan ?? e.arrangement } : {}),
        ...(anfrageObjekt ? { anfrage: anfrageObjekt } : {})
      };
      delete body.situation;
      const anfrage = anpassungsAnfrage(body);
      const bad = anpassungLeerFehler(body) || situationFehler(store, anfrage) || bausteinFehler(store, baustein);
      if (bad) return errorResult(bad.fehler);
      try {
        const res = buildAdaptScenarioZeroLlm(store, {
          ...body,
          includeSystemMeasures: (body.includeSystemMeasures as boolean | undefined) ?? false,
          arrangement: body.arrangement as unknown as Arrangement | undefined,
          ebenen: body.ebenen as MeasureLevel[] | undefined,
          ...(anfrage ? { anfrage } : {})
        } as never);
        return textResult({ ...res, ablaufvorlage: suchkern.SUCHKERN_ABLAUF_HINWEIS, ...extra });
      } catch (err) {
        return errorResult(err instanceof Error ? err.message : 'Anpassung fehlgeschlagen.');
      }
    }
  );
}
