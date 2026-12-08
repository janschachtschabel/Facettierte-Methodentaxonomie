/**
 * Schritt 3 nach FMT 3.0 (D7, D8): baut aus den Antworten der App (teilgruppenAntworten) die Eingabe des Adapters
 * baueDifferenzierungspruefungFuerPlan und prüft im Browser (reine Funktion des Kerns; das Bündel enthält Tabelle,
 * Oberflächentexte, Vokabulare und die Aussagen je Methode).
 *
 * Teilgruppen nur aus ausdrücklichen Angaben: geprüft werden nur die Teilgruppen, die der Aufrufer reicht (die
 * Regelgruppe nie). Lerngruppengröße und Lernhandlung kommen aus Schritt 1 und nur, wenn sie dort angegeben sind.
 */
import { suchkern, type Baustein, type MethodAdjustmentGroup, type PhasenAntwort, type TeilgruppenRegelsatz } from '@fmt/core';

export interface SuchkernTeilgruppenEingabe {
  bundle: suchkern.SuchkernBundle;
  regelsatz: TeilgruppenRegelsatz;
  /** Phasen des Plans (Schlüssel, geplante Methode, Dauer). */
  phasen: { key: string; label?: string; block?: Baustein; durationMin?: number }[];
  /** Teilgruppen mit ihrer Größe; die Hauptgruppe wird übersprungen. */
  gruppen: (MethodAdjustmentGroup & { anzahl?: number })[];
  antworten: PhasenAntwort[];
  baustein: (kennung: string) => Baustein | undefined;
  /** Größe der Lerngruppe (nur ausdrücklich). */
  anzahl?: number;
  /** Lernhandlung(en) aus Schritt 1. */
  handlungen?: string[];
  lehrende?: number;
  /** Ist die geplante Methode einer Phase für die Lerngruppe gestützt (Suche)? */
  gestuetzt?: (kennung: string) => boolean;
}

export function pruefeTeilgruppen3(e: SuchkernTeilgruppenEingabe): suchkern.PlanPruefung {
  const methoden = new Map(e.bundle.methoden.map((m) => [m.kennung, m]));
  const gruppen = e.gruppen.filter((g) => !g.isMain);
  const ids = new Set(gruppen.map((g) => g.id));
  return suchkern.baueDifferenzierungspruefungFuerPlan({
    tabelle: e.bundle.regeln.teilgruppenBedarf,
    uiTexte: e.bundle.uiTexte,
    vokabulare: e.bundle.vokabulare,
    regelsatz: e.regelsatz,
    ...(e.anzahl ? { anzahl: e.anzahl } : {}),
    ...(e.handlungen?.length ? { handlungen: e.handlungen } : {}),
    teilgruppen: gruppen,
    phasen: e.phasen.map((p) => ({
      key: p.key,
      ...(p.label ? { label: p.label } : {}),
      ...(p.block ? { block: p.block } : {}),
      ...(p.durationMin ? { durationMin: p.durationMin } : {}),
      ...(p.block && e.gestuetzt?.(p.block.kennung) ? { methodeGestuetzt: true } : {})
    })),
    antworten: e.antworten.filter((a) => ids.has(a.groupId)),
    methode3: (k) => methoden.get(k),
    baustein: e.baustein,
    ...(e.lehrende ? { lehrende: e.lehrende } : {})
  });
}
