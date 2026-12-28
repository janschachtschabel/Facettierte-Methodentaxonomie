import type { CatalogStore } from '../catalog-store.js';
import type { PhasentextModell } from '../embeddings/phasentextmodell.js';
import type { ElaboratePayload, ThematicTableRow } from '../routes/assistant.js';
import { ausarbeitungZusammensetzen, buildElaborateBriefing, buildEntwurfFuerAusarbeitung } from './briefings.js';
import { phasentextEingaben } from './phasentext-eingaben.js';

/** More phases than this in one request are not written by the model (a lesson has far fewer). */
export const PHASENTEXT_MAX_PHASEN = 24;
/** The server takes no new request while this many phases are already waiting. */
export const PHASENTEXT_MAX_WARTEND = 60;

export type PhasentextMeldung =
  | { typ: 'start'; phasen: number; schaetzungMs: number }
  | { typ: 'phase'; key: string; nr: number; von: number; text: string; restMs: number };

export interface PhasentexteErgebnis {
  quelle: 'modell';
  modell: string;
  pruefung: ReturnType<typeof buildElaborateBriefing>['pruefung'];
  ausarbeitung: string;
  thematischeTabelle: ThematicTableRow[];
  entwurf: ReturnType<typeof buildElaborateBriefing>['entwurf'];
  meta: { phasen: number; dauerMs: number; msJePhase: number };
}

/**
 * The Sofort draft with the model's text as the procedure (Ablauf) of each phase; teacher and learner columns and the
 * frame stay from the Sofort draft. Without a language model. melde gets the start and each finished phase in order.
 */
export async function phasentexteSchreiben(
  store: CatalogStore,
  body: ElaboratePayload,
  modell: PhasentextModell,
  melde: (m: PhasentextMeldung) => void = () => undefined
): Promise<PhasentexteErgebnis> {
  const startedAt = Date.now();
  const briefing = buildElaborateBriefing(store, body);
  const eingaben = phasentextEingaben(store, body, briefing.fallbackTable).slice(0, PHASENTEXT_MAX_PHASEN);
  const w = modell.warteschlange;
  melde({ typ: 'start', phasen: eingaben.length, schaetzungMs: w.schaetzungMs(eingaben.length) });
  // All phases join the queue at once, so a second request waits behind the whole plan, not between its phases.
  const laeufe = eingaben.map((e) => modell.schreibe(e.eingabe));
  const texte = new Map<string, string>();
  for (const [i, e] of eingaben.entries()) {
    const text = (await laeufe[i]).trim();
    if (text) texte.set(e.key, text);
    melde({ typ: 'phase', key: e.key, nr: e.nr, von: e.von, text, restMs: (eingaben.length - i - 1) * w.msJePhase });
  }
  const zeilen = briefing.fallbackTable.map((r) => (texte.has(r.key) ? { ...r, methodProcedure: texte.get(r.key)! } : r));
  return {
    quelle: 'modell',
    modell: modell.modelId,
    pruefung: briefing.pruefung,
    ausarbeitung: ausarbeitungZusammensetzen(store, body, briefing.pruefung, zeilen, null),
    thematischeTabelle: zeilen,
    entwurf: buildEntwurfFuerAusarbeitung(store, body, briefing.pruefung, zeilen).entwurf,
    meta: { phasen: eingaben.length, dauerMs: Date.now() - startedAt, msJePhase: w.msJePhase }
  };
}
