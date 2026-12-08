import { z } from 'zod';
import { FMT_GUARDRAILS, MELDUNG_LAGE_FELDER, suchkern, type Arrangement, type MatchRequest } from '@fmt/core';
import { ERSATZ_AUSGESCHLOSSEN_MAX, ersatzAntwort, pruefungsAntwort } from '../../antworten.js';
import { pruefSituationFehler, situationFehler } from '../../kandidaten.js';
import { suchkernInterneMeldung } from '../../suchkern-antworten.js';
import { MAX_TEXT_CHARS } from '../../routes/validation.js';
import {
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
  textResult,
  type WerkzeugKontext
} from '../schema.js';

const PRUEFUNGEN = ['regeln', 'ersatz', 'ablauf', 'auftrag'] as const;
type Pruefung = (typeof PRUEFUNGEN)[number];

const EIGENE = {
  pfad: z
    .string()
    .max(MAX_TEXT_CHARS)
    .describe(
      `ersatz: JSON-Pfad des Knotens, z. B. "/ablauf/teile/0". Jeder Kandidat ist gegen R-00..R-12 geprüft, eine Methode (keine Hilfe) und nennt raumbedarf, schriftbedarf und termineMin; ausgeschlossen nennt bis zu ${ERSATZ_AUSGESCHLOSSEN_MAX} übrige Methoden mit baustein, merkmal und grund, ausgeschlossenGesamt ihre Zahl`
    ),
  bausteine: z.array(z.unknown()).max(500).describe('ablauf, auftrag: eigene Bausteine (id, handlungen, dauer, produziert, konsumiert …)'),
  situation: z
    .record(z.string(), z.unknown())
    .describe(
      `Situation als Objekt (z. B. kriterien einer Antwort von plan_scenario); Felder auf oberster Ebene gehen vor. regeln liest ${MELDUNG_LAGE_FELDER.join(', ')} (fach wie fachbereich) und meldet dazu sicherheitshinweis und begleitziel-braucht-termine; ersatz prüft Raum, Schrift, Termine, Zeit, Gruppe und Technik.`
    ),
  arrangement: plan.describe('Früherer Name von plan (regeln, ersatz)'),
  auftrag: plan.describe('Früherer Name von plan (auftrag)'),
  fach: z.string().max(MAX_TEXT_CHARS).describe('Fachname; zählt wie fachbereich')
};

export function registriere(ctx: WerkzeugKontext) {
  const { server, store } = ctx;
  const f3 = store.suchkern;
  ctx.argumente.set('check_plan', EIGENE);
  /** Katalog der Bausteine: die Methoden der Datenbank, ergänzt um mitgeschickte (wie REST /api/checks/plan). */
  const katalogMit = (bausteine?: unknown[]): suchkern.Katalog31 => {
    if (!bausteine) return f3.katalog31;
    const k: suchkern.Katalog31 = { ...f3.katalog31 };
    for (const x of bausteine) {
      const id = (x as { id?: unknown } | null)?.id;
      if (!x || typeof x !== 'object' || typeof id !== 'string' || !id || ['__proto__', 'constructor', 'prototype'].includes(id))
        throw new suchkern.SuchkernKompositionFehler('bausteine: jeder Baustein braucht eine id');
      k[id] = x as never;
    }
    return k;
  };
  const intern = (e: unknown) => {
    if (e instanceof suchkern.SuchkernKompositionFehler) return fehlerResult({ fehler: 'EingabeFehler', meldung: e.message });
    ctx.log?.error({ err: e }, 'check_plan: interner Fehler');
    return errorResult(suchkernInterneMeldung(e));
  };

  server.registerTool(
    'check_plan',
    {
      description:
        'Prüft einen Plan. regeln (Standard): Arrangement gegen R-00 bis R-12 mit Grundlage, mit der Situation (Kernfelder, facetten, situation) auch regelmeldungen der Passungsregeln. ' +
        'ersatz (braucht pfad): geprüfte Ersatzmethoden am Knoten, deren Bedarf die Situation deckt. ablauf: Kompositionsplan (K1–K16); auftrag: Planungsauftrag (K17–K19); beide nehmen bausteine. ' +
        'Keine Aussage über Lernwirksamkeit.',
      inputSchema: offen({
        plan: plan.optional().describe('Arrangement (JSON-LD), Kompositionsplan oder Planungsauftrag'),
        pruefen: z.array(z.enum(PRUEFUNGEN)).min(1).max(4).optional().describe('regeln (Standard), ersatz, ablauf, auftrag'),
        pfad: EIGENE.pfad.optional().describe('ersatz: JSON-Pfad des Knotens, z. B. "/ablauf/teile/0"'),
        bausteine: EIGENE.bausteine.optional().describe('ablauf, auftrag: eigene Bausteine mit id'),
        ...kernfelder,
        facetten
      })
    },
    async (args) => {
      const { plan: p, pruefen, ...rest } = args as Record<string, unknown> & { pruefen?: Pruefung[] };
      const n = normalisiereAnfrage(store, rest, { eigene: EIGENE });
      if ('fehler' in n) return normalFehler(n);
      const e = n.eigene as { pfad?: string; bausteine?: unknown[]; situation?: Record<string, unknown>; arrangement?: unknown; auftrag?: unknown; fach?: string };
      // Eine Situation als Objekt (früher) wird wie die Felder auf oberster Ebene gelesen; diese gehen vor.
      let situation: Record<string, unknown> | undefined;
      const uebersetzt = [...n.uebersetzt];
      if (e.situation) {
        const s = normalisiereAnfrage(store, e.situation, { zusatz: { fach: freierText } });
        if ('fehler' in s) return normalFehler(s);
        situation = s.anfrage;
        uebersetzt.push(...s.uebersetzt);
      }
      if (Object.keys(n.anfrage).length || e.fach) situation = { ...(situation ?? {}), ...n.anfrage, ...(e.fach ? { fach: e.fach } : {}) };
      const bad = pruefSituationFehler(store, situation);
      if (bad) return errorResult(bad.fehler);
      const schritte: Pruefung[] = pruefen?.length ? [...new Set(pruefen)] : ['regeln'];
      const gegeben = (p ?? e.arrangement ?? e.auftrag) as Record<string, unknown> | undefined;
      if (!gegeben) return errorResult('Bitte ein Feld "plan" übergeben.');
      const ergebnis: Record<string, unknown> = {};
      for (const s of schritte) {
        try {
          if (s === 'regeln') ergebnis.regeln = { ...pruefungsAntwort(store, gegeben as unknown as Arrangement, situation), leitplanken: FMT_GUARDRAILS };
          else if (s === 'ersatz') {
            if (!e.pfad) return errorResult('Feld „pfad“: für ersatz den JSON-Pfad des Knotens angeben, z. B. "/ablauf/teile/0".');
            const sit = situation ? (({ fach: _f, ...x }) => x)(situation) : undefined;
            const badS = situationFehler(store, sit as MatchRequest | undefined);
            if (badS) return errorResult(badS.fehler);
            ergebnis.ersatz = ersatzAntwort(store, gegeben as unknown as Arrangement, e.pfad, sit as MatchRequest | undefined);
          } else if (s === 'ablauf') ergebnis.ablauf = f3.komposition.oeffentlich(f3.komposition.pruefePlan(gegeben as never, katalogMit(e.bausteine)));
          else ergebnis.auftrag = f3.auftrag.pruefeAuftrag(gegeben as never, katalogMit(e.bausteine));
        } catch (err) {
          if (s === 'ablauf' || s === 'auftrag') return intern(err);
          return errorResult(err instanceof Error ? err.message : s === 'ersatz' ? 'Ungültiger Pfad.' : 'Ungültiges Arrangement.');
        }
      }
      // Ein Prüfschritt: sein Ergebnis direkt; mehrere: je Schritt ein Feld.
      const antwort = schritte.length === 1 ? (ergebnis[schritte[0]] as Record<string, unknown>) : ergebnis;
      return textResult({ ...antwort, ...mitUebersetzt(uebersetzt, n.hinweise) });
    }
  );
}
