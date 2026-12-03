/**
 * Spur einer Teilgruppe in der Zeitleiste (Paket 7): je Phase nur, wo die Gruppe anders arbeitet als alle (Hilfe in
 * derselben Methode, andere Methode, von Hand eingetragene Methode); sonst „wie alle“. Grundlage ist allein die letzte
 * Prüfung der Teilgruppen und was die Lehrkraft übernommen hat; die Spur trägt selbst nichts ein.
 *
 * Eingebettete Methoden (Slots) und weitere Zweige einer Phase haben eigene Prüfantworten; sie stehen gebündelt an
 * ihrer Elternphase (eine Zelle, bei mehreren „n Abweichungen“). Phasen außerhalb des Hauptablaufs (Begleitstrang,
 * Wiederkehr) haben keine Zelle in der Spur, zählen aber mit und sind über ihren Schlüssel zu finden (zellenAn).
 */
import type { MethodAdjustment, PhasenAntwort } from '@fmt/core';
import { hilfeUebernommen, sichtbareHilfen, type TeilgruppenPruefung } from './differentiationFlow.js';
import type { GeneratedMaterialItem, SubgroupMethodMap } from './scenarioModel.js';

/** 'mehrere': gebündelte Zelle einer Phase mit mehreren Abweichungen (in `teile`). */
export type ZellArt = 'gleich' | 'hilfe' | 'tausch' | 'eigen' | 'mehrere';
export type ZellStatus = 'offen' | 'uebernommen' | 'abgelehnt';

export interface SpurZelle {
  stepKey: string;
  art: ZellArt;
  /** Kurzer Text der Abweichung („Hilfe: …“, „Andere Methode: …“, „2 Abweichungen“). */
  text: string;
  status: ZellStatus;
  antwort?: PhasenAntwort;
  vorschlag?: MethodAdjustment;
  /** Wo in der Phase die Abweichung liegt, wenn nicht in der Phase selbst („Eingebettet: …“, „Zweig: …“). */
  ort?: string;
  /** Nur an Zellen der Spur: die einzelnen Abweichungen dieser Phase samt eingebetteter Methoden und Zweige. */
  teile?: SpurZelle[];
}

export interface Spur {
  groupId: string;
  /** Es gibt eine aktuelle Prüfung; ohne sie zeigt die Spur nur, was übernommen oder von Hand eingetragen ist. */
  geprueft: boolean;
  /** Eine Zelle je Phase des Hauptablaufs (gebündelt). */
  zellen: SpurZelle[];
  /** Jede Stelle einzeln: Phasen, eingebettete Methoden, Zweige und Phasen außerhalb des Hauptablaufs. */
  alle: SpurZelle[];
  /** Stellen mit Abweichung (alles außer „wie alle“), über alle Stellen gezählt. */
  abweichungen: number;
  offen: number;
}

/** Schlüssel einer abgelehnten Abweichung („Nicht übernehmen“). */
export const ablehnSchluessel = (stepKey: string, groupId: string) => `${stepKey}|${groupId}`;

/** Namen der Hilfen aus einem übernommenen Hilfe-Material (Zeilen „- **Name**“), sonst aus dem Titel. */
function hilfeNamenAusMaterial(m: GeneratedMaterialItem): string {
  const namen = [...m.content.matchAll(/^- \*\*(.+?)\*\*\s*$/gm)].map((x) => x[1]);
  if (namen.length) return namen.join(', ');
  const i = m.title.lastIndexOf(': ');
  return i >= 0 ? m.title.slice(i + 2) : m.title;
}

const gesamtStatus = (teile: SpurZelle[]): ZellStatus =>
  teile.some((t) => t.status === 'offen') ? 'offen' : teile.every((t) => t.status === 'abgelehnt') ? 'abgelehnt' : 'uebernommen';

export function teilgruppenSpur(opts: {
  groupId: string;
  phasen: string[];
  /** Eingebettete Methoden und weitere Zweige je Phase (Schlüssel der Zeilen). */
  unter?: Record<string, string[]>;
  /** Phasen außerhalb des Hauptablaufs (Begleitstrang, Wiederkehr). */
  neben?: string[];
  /** Ort einer eingebetteten Methode oder eines Zweigs für die Anzeige. */
  ortName?: (stepKey: string) => string | undefined;
  pruefung: TeilgruppenPruefung | null;
  subgroupMethods: SubgroupMethodMap;
  generatedMaterials: GeneratedMaterialItem[];
  abgelehnt: ReadonlySet<string>;
  methodName: (kennung: string) => string;
}): Spur {
  const { groupId, phasen, unter = {}, neben = [], ortName, pruefung, subgroupMethods, generatedMaterials, abgelehnt, methodName } = opts;

  const zelleFuer = (stepKey: string): SpurZelle => {
    const ort = ortName?.(stepKey);
    const mitOrt = ort ? { ort } : {};
    const a = pruefung?.antworten.find((x) => x.stepKey === stepKey && x.groupId === groupId);
    const vorschlag = pruefung?.vorschlaege.find((v) => v.stepKey === stepKey && v.groupId === groupId);
    const eingetragen = subgroupMethods[stepKey]?.[groupId];
    const nein = abgelehnt.has(ablehnSchluessel(stepKey, groupId));
    if (eingetragen && (!vorschlag || vorschlag.zuKennung !== eingetragen)) {
      return { stepKey, art: 'eigen', text: `Eigene Methode: ${methodName(eingetragen)}`, status: 'uebernommen', ...mitOrt, ...(a ? { antwort: a } : {}) };
    }
    if (a?.antwort === 'tausch' && vorschlag) {
      const drin = eingetragen === vorschlag.zuKennung;
      return { stepKey, art: 'tausch', text: `Andere Methode: ${vorschlag.zuName}`, status: drin ? 'uebernommen' : nein ? 'abgelehnt' : 'offen', ...mitOrt, antwort: a, vorschlag };
    }
    if (a?.antwort === 'hilfe') {
      const hilfen = sichtbareHilfen(a);
      const drin = hilfeUebernommen(generatedMaterials, stepKey, groupId);
      return {
        stepKey,
        art: 'hilfe',
        text: hilfen.length ? `Hilfe: ${hilfen.map((h) => h.name).join(', ')}` : 'Hilfe nötig, keine hinterlegt',
        status: drin ? 'uebernommen' : nein ? 'abgelehnt' : 'offen',
        ...mitOrt,
        antwort: a
      };
    }
    // Ohne aktuelle Prüfung (nach dem Laden, nach einem Tausch, nach Änderungen an Ablauf oder Gruppen) bleibt eine
    // übernommene Hilfe sichtbar: Sie steht als Material der Phase fest, auch für Vorschau und Druck.
    const material = !a ? generatedMaterials.find((m) => m.materialType === 'hilfe' && m.stepKey === stepKey && m.groupId === groupId) : undefined;
    if (material) return { stepKey, art: 'hilfe', text: `Hilfe: ${hilfeNamenAusMaterial(material)}`, status: 'uebernommen', ...mitOrt };
    return { stepKey, art: 'gleich', text: 'wie alle', status: 'uebernommen', ...mitOrt, ...(a ? { antwort: a } : {}) };
  };

  const alle: SpurZelle[] = [];
  const gesehen = new Set<string>();
  const erfasse = (k: string) => {
    if (gesehen.has(k)) return alle.find((z) => z.stepKey === k)!;
    gesehen.add(k);
    const z = zelleFuer(k);
    alle.push(z);
    return z;
  };

  const zellen: SpurZelle[] = phasen.map((stepKey) => {
    const eigene = erfasse(stepKey);
    const stellen = [eigene, ...(unter[stepKey] || []).map(erfasse)];
    const abw = stellen.filter((z) => z.art !== 'gleich');
    if (!abw.length) return eigene;
    if (abw.length === 1) return { ...abw[0], stepKey, teile: abw };
    return { stepKey, art: 'mehrere', text: `${abw.length} Abweichungen`, status: gesamtStatus(abw), teile: abw };
  });
  for (const k of neben) erfasse(k);

  const abw = alle.filter((z) => z.art !== 'gleich');
  return { groupId, geprueft: Boolean(pruefung), zellen, alle, abweichungen: abw.length, offen: abw.filter((z) => z.status === 'offen').length };
}

/**
 * Alle Stellen zu einem Schlüssel, wie die Seitenleiste sie braucht: an einer Phase des Hauptablaufs ihre einzelnen
 * Abweichungen (samt eingebetteter Methoden und Zweige) oder „wie alle“; sonst die Stelle selbst (etwa die Wiederkehr).
 */
export function zellenAn(spur: Spur, stepKey: string): SpurZelle[] {
  const haupt = spur.zellen.find((z) => z.stepKey === stepKey);
  if (haupt) return haupt.teile ?? [haupt];
  const eltern = spur.zellen.find((z) => z.teile?.some((t) => t.stepKey === stepKey));
  if (eltern) return eltern.teile!;
  return spur.alle.filter((z) => z.stepKey === stepKey);
}
