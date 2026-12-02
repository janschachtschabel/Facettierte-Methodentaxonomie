/**
 * Spur einer Teilgruppe in der Zeitleiste (Paket 7): je Phase nur, wo die Gruppe anders arbeitet als alle (Hilfe in
 * derselben Methode, andere Methode, von Hand eingetragene Methode); sonst „wie alle“. Grundlage ist allein die letzte
 * Prüfung der Teilgruppen und was die Lehrkraft übernommen hat; die Spur trägt selbst nichts ein.
 */
import type { MethodAdjustment, PhasenAntwort } from '@fmt/core';
import { hilfeUebernommen, sichtbareHilfen, type TeilgruppenPruefung } from './differentiationFlow.js';
import type { GeneratedMaterialItem, SubgroupMethodMap } from './scenarioModel.js';

export type ZellArt = 'gleich' | 'hilfe' | 'tausch' | 'eigen';
export type ZellStatus = 'offen' | 'uebernommen' | 'abgelehnt';

export interface SpurZelle {
  stepKey: string;
  art: ZellArt;
  /** Kurzer Text der Abweichung („Hilfe: …“, „Andere Methode: …“). */
  text: string;
  status: ZellStatus;
  antwort?: PhasenAntwort;
  vorschlag?: MethodAdjustment;
}

export interface Spur {
  groupId: string;
  /** Es gibt eine aktuelle Prüfung; ohne sie zeigt die Spur nur von Hand eingetragene Methoden. */
  geprueft: boolean;
  zellen: SpurZelle[];
  /** Phasen mit Abweichung (alles außer „wie alle“). */
  abweichungen: number;
  offen: number;
}

/** Schlüssel einer abgelehnten Abweichung („Nicht übernehmen“). */
export const ablehnSchluessel = (stepKey: string, groupId: string) => `${stepKey}|${groupId}`;

export function teilgruppenSpur(opts: {
  groupId: string;
  phasen: string[];
  pruefung: TeilgruppenPruefung | null;
  subgroupMethods: SubgroupMethodMap;
  generatedMaterials: GeneratedMaterialItem[];
  abgelehnt: ReadonlySet<string>;
  methodName: (kennung: string) => string;
}): Spur {
  const { groupId, phasen, pruefung, subgroupMethods, generatedMaterials, abgelehnt, methodName } = opts;
  const zellen: SpurZelle[] = phasen.map((stepKey) => {
    const a = pruefung?.antworten.find((x) => x.stepKey === stepKey && x.groupId === groupId);
    const vorschlag = pruefung?.vorschlaege.find((v) => v.stepKey === stepKey && v.groupId === groupId);
    const eingetragen = subgroupMethods[stepKey]?.[groupId];
    const nein = abgelehnt.has(ablehnSchluessel(stepKey, groupId));
    if (eingetragen && (!vorschlag || vorschlag.zuKennung !== eingetragen)) {
      return { stepKey, art: 'eigen', text: `Eigene Methode: ${methodName(eingetragen)}`, status: 'uebernommen', ...(a ? { antwort: a } : {}) };
    }
    if (a?.antwort === 'tausch' && vorschlag) {
      const drin = eingetragen === vorschlag.zuKennung;
      return { stepKey, art: 'tausch', text: `Andere Methode: ${vorschlag.zuName}`, status: drin ? 'uebernommen' : nein ? 'abgelehnt' : 'offen', antwort: a, vorschlag };
    }
    if (a?.antwort === 'hilfe') {
      const hilfen = sichtbareHilfen(a);
      const drin = hilfeUebernommen(generatedMaterials, stepKey, groupId);
      return {
        stepKey,
        art: 'hilfe',
        text: hilfen.length ? `Hilfe: ${hilfen.map((h) => h.name).join(', ')}` : 'Hilfe nötig, keine hinterlegt',
        status: drin ? 'uebernommen' : nein ? 'abgelehnt' : 'offen',
        antwort: a
      };
    }
    return { stepKey, art: 'gleich', text: 'wie alle', status: 'uebernommen', ...(a ? { antwort: a } : {}) };
  });
  const abw = zellen.filter((z) => z.art !== 'gleich');
  return { groupId, geprueft: Boolean(pruefung), zellen, abweichungen: abw.length, offen: abw.filter((z) => z.status === 'offen').length };
}
