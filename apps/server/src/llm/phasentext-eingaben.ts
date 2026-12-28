import { eingabeText, gestaltePhase, phasenVorlage, stufeFuerPhasentext, type PhasentextMaterial, type PhasentextPhase } from '@fmt/core';
import { schemeValues, type CatalogStore } from '../catalog-store.js';
import type { ElaboratePayload, ThematicTableRow } from '../routes/assistant.js';

/** At most this many goals and materials per phase, as in training (lernziele, waehlePhasenmaterial). */
const MAX_ZIELE = 3;
const MAX_MATERIAL = 2;

/** Goals from the free goal field: one per line or per semicolon, without list marks and markup. */
export function zieleFuerPhasentext(lernziele: string | undefined): string[] {
  return (lernziele ?? '')
    .split(/\n|;/)
    .map((z) => z.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim().replace(/[.;,]$/, ''))
    .filter(Boolean)
    .slice(0, MAX_ZIELE);
}

export interface PhasentextEingabe {
  key: string;
  nr: number;
  von: number;
  eingabe: string;
}

/**
 * One model input per phase of the Sofort table, built as in training (scripts/phasentexte/plane.mts): teacher and learner
 * lines from gestaltePhase without material, social forms from the method, materials of the phase from oerRessourcen. Rows
 * without minutes in this lesson (distributed repetitions) are left out, as in training.
 */
export function phasentextEingaben(store: CatalogStore, body: ElaboratePayload, tabelle: readonly ThematicTableRow[]): PhasentextEingabe[] {
  const thema = body.thema?.trim() || body.arrangement.name;
  const interaktion = new Map(schemeValues(store.bundle, 'interaktion').map((w) => [w.id, w.label]));
  const zeilen = tabelle.filter((r) => !r.wiederkehr && r.durationMin > 0 && store.blocksById.has(r.methodId));
  const phasen: PhasentextPhase[] = zeilen.map((r, i) => {
    const b = store.blocksById.get(r.methodId)!;
    const text = gestaltePhase(b, { thema, dauerMin: r.durationMin }, phasenVorlage(store.bundle, b.kennung));
    return {
      nr: i + 1,
      von: zeilen.length,
      phase: r.phaseLabel,
      dauerMin: r.durationMin,
      sozialform: (b.interaktion ?? []).map((x) => interaktion.get(x) ?? x),
      kennung: b.kennung,
      methode: b.name,
      kurz: b.kurzbeschreibung,
      schritte: b.durchfuehrung ?? [],
      lehrkraft: text.teacherAction,
      lernende: text.learnerAction
    };
  });
  const rahmen = {
    thema,
    fach: body.fach?.trim() || null,
    stufe: stufeFuerPhasentext(body.bildungsstufe || body.arrangement.kontext?.bildungsstufe),
    ziele: zieleFuerPhasentext(body.lernziele)
  };
  return zeilen.map((r, i) => {
    const material: PhasentextMaterial[] = (body.oerRessourcen ?? [])
      .filter((m) => m.stepKey === r.key && m.titel?.trim())
      .slice(0, MAX_MATERIAL)
      .map((m) => ({ titel: m.titel, inhaltstyp: m.inhaltstyp?.trim() || null, beschreibung: m.beschreibung?.trim() || null }));
    return { key: r.key, nr: i + 1, von: zeilen.length, eingabe: eingabeText(rahmen, phasen, i, material) };
  });
}
