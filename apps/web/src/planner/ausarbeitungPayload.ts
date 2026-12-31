/**
 * Was der Server für eine Ausarbeitung des Plans braucht (POST /api/assistant/elaborate und /phasentexte): Phasen,
 * Teilgruppen mit Matrix-Maßnahmen, Material, OER und die Angaben des Entwurfs. Rein, damit der letzte Schritt des
 * Baukastens und das Entwurfsstudio denselben Auftrag schicken.
 */
import { scoreDifferentiationMatrix, type Arrangement } from '@fmt/core';
import { getOerWwwUrl, type EntwurfMeta, type GeneratedMaterialItem, type LearnerGroup, type ScenarioPhaseRow } from './scenarioModel.js';

export interface AusarbeitungsEingaben {
  arrangement: Arrangement;
  thema: string;
  fach: string;
  didaktischerAnsatz?: string;
  lernziele: string;
  problemstellung: string;
  hinweise: string;
  groups: LearnerGroup[];
  scenarioRows: ScenarioPhaseRow[];
  generatedMaterials: GeneratedMaterialItem[];
  lehrendeZeile?: string;
  exportProfil?: { lehrende?: string } | null;
  maxTechnik?: string;
  ohneInternet?: boolean;
  ohneKI?: boolean;
  entwurfMeta: EntwurfMeta;
}

export function baueAusarbeitungsPayload(e: AusarbeitungsEingaben) {
  const { arrangement, thema, fach, didaktischerAnsatz, lernziele, problemstellung, hinweise, groups, scenarioRows, generatedMaterials, lehrendeZeile, exportProfil, maxTechnik, ohneInternet, ohneKI, entwurfMeta } = e;
  const totalLearners = groups.filter((g) => g.active).reduce((s, g) => s + (g.count || 0), 0);
  const activeGroups = groups.filter((g) => g.active);
  const diffPayload = activeGroups.map((g) => {
    const mRes = scoreDifferentiationMatrix({ personaId: g.personaId, selectedValues: g.matrixValues, maxTechnik: maxTechnik || undefined, ohneInternet, ohneKI, limit: 5 });
    return {
      id: g.id,
      gruppe: g.label,
      profil: g.profile,
      anzahl: g.count,
      matrixMassnahmen: mRes.topRecommendations.map((r) => `${r.name} (+${r.score})`)
    };
  });

  const oerPayload = scenarioRows.flatMap((r) =>
    r.oerResources.map((o) => ({
      stepKey: r.key,
      titel: o.title,
      wwwurl: getOerWwwUrl(o),
      url: getOerWwwUrl(o),
      lizenz: o.license || null,
      inhaltstyp: o.resourceType || undefined,
      beschreibung: o.description?.slice(0, 280) || undefined,
      notiz: o.note || undefined
    }))
  );

  const matPayload = generatedMaterials.map((m) => ({
    stepKey: m.stepKey,
    titel: m.title,
    typ: m.materialType,
    kurzinhalt: m.content.slice(0, 320)
  }));

  const phasenPayload = scenarioRows.map((r) => ({
    key: r.key,
    orderLabel: r.orderLabel,
    phaseLabel: r.phaseLabel,
    durationMin: r.durationMin,
    methodId: r.methodId,
    methodName: r.methodName,
    subgroupMethods: Object.fromEntries(
      Object.entries(r.subgroupMethods).map(([gid, sm]) => [gid, { methodId: sm.methodId, methodName: sm.methodName }])
    )
  }));

  const akteureSummary = [
    lehrendeZeile || exportProfil?.lehrende || '1 Lehrkraft',
    totalLearners ? `${totalLearners} Lernende gesamt` : '',
    activeGroups.map((g) => `${g.label}${g.count ? ` (${g.count})` : ''}`).join(', ')
  ]
    .filter(Boolean)
    .join(' · ');

  const elaboratePayload = {
    arrangement,
    thema,
    fach,
    didaktischerAnsatz: didaktischerAnsatz || undefined,
    akteure: akteureSummary || undefined,
    lernziele: lernziele.trim() || undefined,
    problemstellung: problemstellung.trim() || undefined,
    hinweise: hinweise.trim() || undefined,
    differenzierung: diffPayload,
    oerRessourcen: oerPayload,
    materialien: matPayload,
    phasen: phasenPayload,
    bildungsstufe: arrangement.kontext?.bildungsstufe || undefined,
    // An assumed profile stays marked as assumed; the plan details fill the core fields as in the structured text.
    planungsprofil: entwurfMeta.planungsprofil,
    planungsprofilAngenommen: entwurfMeta.planungsprofilAngenommen || undefined,
    raum: entwurfMeta.raum,
    anzahl: entwurfMeta.anzahl,
    einheit: entwurfMeta.einheit,
    nachweis: entwurfMeta.nachweis,
    bewertet: entwurfMeta.bewertet,
    // Rule messages in the plan's form; the server lists them with rule, effect and basis (as the local draft does).
    regelmeldungen: entwurfMeta.regelmeldungen?.length ? entwurfMeta.regelmeldungen : undefined,
    // Accompanying goals and the proposed strand (labels; the server reads labels as well), for the field Ziele.
    begleitziel: entwurfMeta.begleitziele?.length ? entwurfMeta.begleitziele : undefined,
    begleitstrang: entwurfMeta.begleitstrang?.length
      ? entwurfMeta.begleitstrang.map((s) => ({ begleitziel: s.begleitziel, baustein: s.baustein, name: s.methode, dauerMin: s.dauerMin }))
      : undefined
  };
  return elaboratePayload;
}
