/**
 * Alle Parameter der Wahl auf einen Blick (Systematik-Seite, GET /api/systematik/merkmale, 31.12.2026): je Merkmal, ob die Stunde
 * es hat, an wie vielen Elementen jeder Art es belegt ist, in welcher Wahl es wirkt und wie stark es dort gemessen wirkt.
 * Nur gezählt und nachgeschlagen, nichts geschätzt: Merkmale und Belegung aus data/elementmerkmale.json, die Tabellen der Stunde
 * aus kettenwerte, ansatzwerte und methodenwerte (Köpfe der Gewichte „merkmal=wert“), die Elementteile aus data/elementgewichte.json
 * (Hilfen: jedes Merkmal mit Angabe, gleiche Gewichte), der Einfluss aus data/einfluss-auszug.json (evaluation/einfluss).
 */
import type { Elementmerkmale } from './elementmerkmale.js';
import { merkmalAmElement, type Elementwahl } from './elementgewichte.js';

/** Die vier gemessenen Wahlen: Ablaufmuster, Ansatz, Methode im Schritt, Großform. */
export type EinflussZiel = 'kette' | 'ansatz' | 'einzel' | 'gross';
export const EINFLUSS_ZIELE: readonly EinflussZiel[] = ['kette', 'ansatz', 'einzel', 'gross'];

export interface EinflussAuszug {
  hinweis: string;
  stand: string;
  quelle: string;
  ziele: Partial<Record<EinflussZiel, { faelle: number; treffer: number; merkmale: Record<string, { wechsel: number; treffer: number; p_holm: number }> }>>;
}

/** Wo ein Merkmal in die Wahl eingeht. */
export type Wahl = 'kette' | 'ansatz' | 'methode' | 'hilfe';
/** tabelle: Wert der Stunde × Element, gelernt; element: Wert der Stunde gegen die Angabe am Element. */
export type Weg = 'tabelle' | 'element';

export interface SystematikMerkmal {
  id: string;
  name: string;
  frage: string;
  gruppe: string;
  /** Zahl der Werte; 0, wenn das Merkmal keine feste Liste hat (z. B. Fach). */
  werte: number;
  /** Die Stunde hat dieses Merkmal (Angabe, Stundenleser oder Sprachmodell). */
  stunde: boolean;
  /** Je Elementart (methode, ansatz, kette, hilfe, teilgruppe) die Zahl der Elemente mit Angabe. */
  belegt: Record<string, number>;
  wirkt: Partial<Record<Wahl, Weg[]>>;
  /** Je gemessener Wahl der Anteil der Fälle in Prozent, in denen die erste Wahl ohne das Merkmal wechselt. */
  einfluss: Partial<Record<EinflussZiel, number>>;
}

export interface SystematikMerkmale {
  hinweis: string;
  merkmale: SystematikMerkmal[];
  /** Je Elementart die Zahl der Elemente mit Merkmalen. */
  elemente: Record<string, number>;
  /** Zahl der gelernten Gewichte je Tabelle (Wert der Stunde × Element). */
  tabellen: Partial<Record<'kette' | 'ansatz' | 'methode', number>>;
  einfluss?: { stand: string; quelle: string; faelle: Partial<Record<EinflussZiel, number>> };
}

/** Merkmale, die nur die Stunde hat (Köpfe der Tabellen ohne Gegenstück am Element). */
const NUR_STUNDE: Record<string, { name: string; frage: string }> = {
  fach: { name: 'Fach', frage: 'Welches Schulfach oder Hochschulfach nennt die Anfrage?' },
  planungsprofil: { name: 'Planungsprofil', frage: 'Welche Art Planung ist gewünscht (z. B. Einzelstunde, Projekt, Prüfungsvorbereitung)?' },
  kette: { name: 'Ablaufmuster der Stunde', frage: 'Welches Ablaufmuster hat die Wahl davor ergeben? Es ordnet die Methoden der Schritte.' }
};
export const GRUPPE_NUR_STUNDE = 'Rahmen der Anfrage';

const koepfe = (w?: { gewichte: Record<string, unknown> }) => new Set(Object.keys(w?.gewichte ?? {}).map((k) => merkmalAmElement(k.split('=')[0])));

export function systematikMerkmale(eingabe: {
  elementmerkmale?: Elementmerkmale;
  kettenwerte?: { gewichte: Record<string, unknown> };
  ansatzwerte?: { gewichte: Record<string, unknown> };
  methodenwerte?: { gewichte: Record<string, unknown> };
  elementwahl?: Elementwahl;
  einfluss?: EinflussAuszug;
}): SystematikMerkmale {
  const { elementmerkmale: em, elementwahl: ew, einfluss } = eingabe;
  const tabelle: Record<'kette' | 'ansatz' | 'methode', Set<string>> = {
    kette: koepfe(eingabe.kettenwerte),
    ansatz: koepfe(eingabe.ansatzwerte),
    methode: koepfe(eingabe.methodenwerte)
  };
  const elementteil: Record<Wahl, Set<string>> = {
    kette: new Set(Object.keys(ew?.kette?.gewichte ?? {})),
    ansatz: new Set(Object.keys(ew?.ansatz?.gewichte ?? {})),
    methode: new Set(Object.keys(ew?.gewichte ?? {})),
    hilfe: new Set(Object.keys(ew?.hilfe?.gewichte ?? {}))
  };
  const stunde = new Set([...tabelle.kette, ...tabelle.ansatz, ...tabelle.methode]);

  const belegt = new Map<string, Record<string, number>>();
  const elemente: Record<string, number> = {};
  for (const [kennung, angaben] of Object.entries(em?.elemente ?? {})) {
    const art = kennung.split(':')[0];
    elemente[art] = (elemente[art] ?? 0) + 1;
    for (const [m, w] of Object.entries(angaben)) {
      if (!w.length) continue;
      const je = belegt.get(m) ?? {};
      je[art] = (je[art] ?? 0) + 1;
      belegt.set(m, je);
    }
  }

  // Der Einfluss steht unter dem Namen an der Stunde (interaktion), die Merkmale unter dem am Element (wer-mit-wem).
  const einflussJe = new Map<string, Partial<Record<EinflussZiel, number>>>();
  for (const ziel of EINFLUSS_ZIELE)
    for (const [name, m] of Object.entries(einfluss?.ziele[ziel]?.merkmale ?? {})) {
      const id = merkmalAmElement(name);
      einflussJe.set(id, { ...einflussJe.get(id), [ziel]: m.wechsel });
    }

  const zeile = (id: string, name: string, frage: string, gruppe: string, werte: number): SystematikMerkmal => {
    const wirkt: Partial<Record<Wahl, Weg[]>> = {};
    for (const wahl of ['kette', 'ansatz', 'methode', 'hilfe'] as const) {
      const wege: Weg[] = [];
      if (wahl !== 'hilfe' && tabelle[wahl].has(id)) wege.push('tabelle');
      if (elementteil[wahl].has(id)) wege.push('element');
      if (wege.length) wirkt[wahl] = wege;
    }
    return { id, name, frage, gruppe, werte, stunde: stunde.has(id), belegt: belegt.get(id) ?? {}, wirkt, einfluss: einflussJe.get(id) ?? {} };
  };

  const merkmale = (em?.merkmale ?? []).map((m) => zeile(m.id, m.name, m.frage, m.gruppe, Object.keys(m.werte).length));
  const bekannt = new Set(merkmale.map((m) => m.id));
  for (const id of [...stunde].filter((k) => !bekannt.has(k)).sort()) {
    const text = NUR_STUNDE[id] ?? { name: id, frage: '' };
    merkmale.push(zeile(id, text.name, text.frage, GRUPPE_NUR_STUNDE, 0));
  }

  return {
    hinweis:
      'Je Merkmal: ob die Stunde es hat, an wie vielen Elementen es belegt ist, in welcher Wahl es wirkt (tabelle: aus Abläufen und WLO gelernte Gewichte je Wert der Stunde; element: Wert der Stunde gegen die Angabe am Element) und wie oft die erste Wahl ohne das Merkmal wechselt (einfluss, Prozent der Fälle).',
    merkmale,
    elemente,
    tabellen: Object.fromEntries(
      Object.entries({ kette: eingabe.kettenwerte, ansatz: eingabe.ansatzwerte, methode: eingabe.methodenwerte }).flatMap(([t, w]) =>
        w ? [[t, Object.keys(w.gewichte).length]] : []
      )
    ),
    ...(einfluss
      ? {
          einfluss: {
            stand: einfluss.stand,
            quelle: einfluss.quelle,
            faelle: Object.fromEntries(EINFLUSS_ZIELE.flatMap((z) => (einfluss.ziele[z] ? [[z, einfluss.ziele[z]!.faelle]] : [])))
          }
        }
      : {})
  };
}
