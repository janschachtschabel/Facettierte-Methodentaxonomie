/**
 * Lernzielniveaustufen & gemeinsames 3-Stufen-Anspruchsband (Entwurf 2026-12-04, review: unreviewed).
 *
 * - Handlung (F03) und Niveau bleiben getrennte Achsen eines Lernziels.
 * - Niveausysteme (Bloom revidiert, KMK AFB, Dave, Simpson, Harrow, Meinel & Schnabel, Fitts & Posner, Miller, SOLO)
 *   werden überlappend auf das gemeinsame Anspruchsband 1..3 abgebildet.
 * - Kontextsysteme (DQR/EQR, GER, Krathwohl affektiv, Dreyfus) werden bewusst NICHT auf das Band abgebildet.
 * - Wirkung in der Suche: nur Rangfolge (Wunsch), kein Ausschluss. Höher geht nach unten, nicht umgekehrt.
 */

export type Anspruchsband = 1 | 2 | 3;

export interface NiveauAngabe {
  system: string;
  stufe: string;
  herkunft?: 'lehrplan' | 'lehrkraft' | 'abgeleitet';
  beleg?: string;
}

export const SYSTEM_BAENDER: Record<string, Record<string, readonly Anspruchsband[]>> = {
  bloom_revidiert: {
    erinnern: [1],
    verstehen: [1, 2],
    anwenden: [2],
    analysieren: [2, 3],
    bewerten: [3],
    erschaffen: [3]
  },
  kmk_afb: {
    i: [1],
    '1': [1],
    ii: [2],
    '2': [2],
    iii: [3],
    '3': [3]
  },
  psychomotorisch_dave: {
    imitation: [1],
    manipulation: [1],
    praezision: [2],
    handlungsgliederung: [3],
    naturalisierung: [3]
  },
  psychomotorisch_simpson: {
    wahrnehmung: [1],
    bereitschaft: [1],
    gelenkte_ausfuehrung: [1],
    mechanismus: [2],
    komplexe_ausfuehrung: [2],
    anpassung: [3],
    neuschoepfung: [3]
  },
  psychomotorisch_harrow: {
    reflexbewegungen: [1],
    grundbewegungen: [1],
    wahrnehmungsfaehigkeiten: [1],
    koerperliche_faehigkeiten: [2],
    fertige_bewegungen: [2, 3],
    ausdrucksbewegung: [3]
  },
  motorik_meinel_schnabel: {
    grobkoordination: [1],
    feinkoordination: [2],
    stabilisierung_variable_verfuegbarkeit: [3]
  },
  motorik_fitts_posner: {
    kognitiv: [1],
    assoziativ: [2],
    autonom: [3]
  },
  miller: {
    weiss: [1],
    weiss_wie: [1],
    zeigt_wie: [2],
    handelt: [3]
  },
  solo: {
    praestrukturell: [1],
    unistrukturell: [1],
    multistrukturell: [1],
    relational: [2],
    erweitert_abstrakt: [3]
  }
};

/**
 * Systeme, die bewusst NICHT auf das 1..3-Anspruchsband abgebildet werden,
 * fachlich getrennt nach Konstrukt (affektive Taxonomie vs. Skill Proficiency vs. Qualifikations-/Sprachkontext).
 */
export const AFFEKTIVE_NIVEAUSYSTEME = new Set(['affektiv_krathwohl']);
export const PROFICIENCY_NIVEAUSYSTEME = new Set(['dreyfus']);
export const QUALIFIKATIONS_UND_SPRACHSYSTEME = new Set(['dqr', 'ger']);
export const KONTEXT_NIVEAUSYSTEME = new Set([
  ...QUALIFIKATIONS_UND_SPRACHSYSTEME,
  ...AFFEKTIVE_NIVEAUSYSTEME,
  ...PROFICIENCY_NIVEAUSYSTEME
]);

/** Typical band span per FMT 3.0 learning action (for plausibility checks only, never hard exclusion). */
export const HANDLUNG_BAENDER: Record<string, readonly Anspruchsband[]> = {
  'act.recall': [1],
  'act.observe': [1],
  'act.listen_watch': [1],
  'act.describe': [1, 2],
  'act.read': [1, 2],
  'act.predict': [1, 2],
  'act.execute_procedure': [1, 2],
  'act.communicate': [1, 2],
  'act.perform_movement': [1, 2],
  'act.present': [1, 2],
  'act.explain': [2, 3],
  'act.compare': [2, 3],
  'act.analyse': [2, 3],
  'act.investigate': [2, 3],
  'act.ask_questions': [2, 3],
  'act.explore': [2, 3],
  'act.justify': [2, 3],
  'act.judge': [2, 3],
  'act.plan': [2, 3],
  'act.create': [2, 3],
  'act.negotiate': [2, 3],
  'act.monitor_adjust': [2, 3],
  'act.give_feedback': [2, 3],
  'act.perform_artistic': [2, 3]
};

/** Maps a niveau tuple (system + stufe) to its 1..3 anspruchsband range; empty for context systems or unknown values. */
export function anspruchsbandAusNiveau(niveau?: NiveauAngabe | null): readonly Anspruchsband[] {
  if (!niveau?.system || !niveau?.stufe) return [];
  const sys = niveau.system.toLowerCase().trim();
  if (KONTEXT_NIVEAUSYSTEME.has(sys)) return [];
  const stufe = niveau.stufe.toLowerCase().trim();
  return SYSTEM_BAENDER[sys]?.[stufe] ?? [];
}

/** Highest anspruchsband (1..3) a method carries from its aufgabe AFB tags (afb1/afb2/afb3) and Bloom levels. */
export function methodenMaxBand(aufgabe?: string[], lernzielniveau?: string[]): Anspruchsband | null {
  const auf = new Set(aufgabe || []);
  let max: Anspruchsband | null = null;
  if (auf.has('afb3')) max = 3;
  else if (auf.has('afb2')) max = 2;
  else if (auf.has('afb1')) max = 1;
  for (const st of lernzielniveau || []) {
    for (const b of SYSTEM_BAENDER.bloom_revidiert[st] || []) {
      if (max == null || b > max) max = b;
    }
  }
  return max;
}

/**
 * Asymmetric band fit ("Höher geht nach unten, nicht umgekehrt"):
 * - Method covers the requested band (maxBand >= minRequestedBand): -0.55 bonus (or 0 if higher)
 * - Method only reaches lower band (maxBand < minRequestedBand): +0.70 soft penalty (never exclusion)
 */
export function bandPassungScore(
  zielBaender: readonly Anspruchsband[],
  methodenMax: Anspruchsband | null
): { delta: number; hinweis?: string } {
  if (!zielBaender.length || methodenMax == null) return { delta: 0 };
  const minWanted = Math.min(...zielBaender) as Anspruchsband;
  const maxWanted = Math.max(...zielBaender) as Anspruchsband;
  if (methodenMax >= minWanted && methodenMax <= maxWanted) {
    return { delta: -0.55 };
  }
  if (methodenMax > maxWanted) {
    // Higher reaches downward ("Höher geht nach unten")
    return { delta: -0.15 };
  }
  // Lower does not automatically reach higher: rank down softly and suggest raising task demand
  return {
    delta: 0.7,
    hinweis: 'Anspruch über die Aufgabe heben: Die Methode liegt typischerweise unter dem gewünschten Anspruchsband.'
  };
}

/** Plausibility check between learning action (F03) and requested band; returns a clarifying question if outside typical span. */
export function pruefeHandlungBandPlausibilitaet(
  handlung: string | undefined,
  zielBaender: readonly Anspruchsband[]
): string | null {
  if (!handlung || !zielBaender.length) return null;
  const spanne = HANDLUNG_BAENDER[handlung];
  if (!spanne?.length) return null;
  const overlap = zielBaender.some((b) => spanne.includes(b));
  if (overlap) return null;
  return `Rückfrage zum Niveau: „${handlung}“ liegt typischerweise auf Anspruchsband ${spanne.join('–')}, angefragt wurde Band ${zielBaender.join('–')}. Prüfe, ob Gegenstand/Aufgabe den Anspruch tragen oder eine andere Lernhandlung passt.`;
}
