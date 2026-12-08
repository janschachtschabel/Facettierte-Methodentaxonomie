/** Führt Lesetest, Fachnamen-Reihe und Taxonomietest zusammen aus (für Bericht und Testlauf). */
import fs from 'node:fs';
import path from 'node:path';
import { loadSuchkernData } from '../../../src/suchkern/laden.js';
import { erstelleSuche32 } from '../../../src/suchkern/suche32.js';
import { bevorzugtAusSuche } from '../../../src/suchkern/anzeige.js';
import { loadFmtData } from '../../../src/load-data.js';
import type { Angabe } from './lesetest.js';
import type { FmtMatcher } from '../../../src/zuordnung.js';
import { bewerteLesen, leseAngaben, type Goldsatz, type LeseErgebnis } from './lesetest.js';
import { FACHNAMEN, fachSatz } from './fachnamen.js';
import { bewerteZuordnung, KRITERIEN, type FallUrteil, type ZuordnungsUrteil } from './taxonomietest.js';

export interface Getrennt {
  gold: Goldsatz;
  handlungenVon: (m: string) => string[];
  /** Vorauswahl der Suche 3.2.8 für die Angaben, wie der Baukasten sie der Ablaufplanung mitgibt (bevorzugt). */
  bevorzugtVon: (angaben: Angabe[]) => string[];
}

export function ladeGetrennt(root: string): Getrennt {
  const gold = JSON.parse(fs.readFileSync(path.join(root, 'packages', 'fmt-core', 'test', 'qualitaet', 'lesen', 'goldsatz_3.2.json'), 'utf8')) as Goldsatz;
  const F3 = loadSuchkernData(path.join(root, 'data'));
  const h = new Map<string, string[]>();
  for (const m of F3.methoden)
    h.set(
      m.kennung,
      m.merkmale.filter((a) => a.merkmal === 'F03' && typeof a.wert === 'string').map((a) => a.wert as string)
    );
  const D = loadFmtData(path.join(root, 'data'));
  const bausteine = new Map(D.bausteine.map((b) => [b.kennung, b]));
  const suche = erstelleSuche32(F3, (k) => bausteine.get(k) as never);
  const bevorzugtVon = (angaben: Angabe[]) => {
    const a = Object.fromEntries(angaben.filter(([k]) => k === 'handlung' || k === 'handlung2'));
    if (!a.handlung) return [];
    try {
      return bevorzugtAusSuche(suche.sucheJson({ id: 'test', angaben: a } as never, 'streng', { vorlaeufig: true }));
    } catch {
      return [];
    }
  };
  return { gold, handlungenVon: (m) => h.get(m) ?? [], bevorzugtVon };
}

type Zaehler = Record<string, { ja: number; anwendbar: number }>;
interface Summe {
  faelle: number;
  gut: number;
  kriterien: Zaehler;
  /** dieselben Zahlen getrennt nach Form des Ergebnisses (Ablauf oder einzelne Phase) */
  jeArt: Record<'ablauf' | 'phase', { faelle: number; gut: number; kriterien: Zaehler }>;
}
const leer = (): Zaehler => Object.fromEntries(KRITERIEN.map((k) => [k, { ja: 0, anwendbar: 0 }]));
const summe = (us: ZuordnungsUrteil[]): Summe => {
  const kriterien = leer();
  const jeArt = { ablauf: { faelle: 0, gut: 0, kriterien: leer() }, phase: { faelle: 0, gut: 0, kriterien: leer() } };
  for (const u of us) {
    const a = u.art === 'keins' ? undefined : jeArt[u.art];
    if (a) {
      a.faelle++;
      if (u.gut) a.gut++;
    }
    for (const k of KRITERIEN) {
      if (u.kriterien[k] === null) continue;
      for (const z of a ? [kriterien, a.kriterien] : [kriterien]) {
        z[k].anwendbar++;
        if (u.kriterien[k]) z[k].ja++;
      }
    }
  }
  return { faelle: us.length, gut: us.filter((u) => u.gut).length, kriterien, jeArt };
};
const zaehle = (xs: string[]) => {
  const m = new Map<string, number>();
  xs.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1));
  return [...m].sort((a, b) => b[1] - a[1]);
};

export interface GetrenntErgebnis {
  goldVersion: string;
  lesen: LeseErgebnis;
  fachnamen: { gesamt: number; treffer: number; fehlend: Array<[string, string[]]> };
  zuordnung: {
    faelle: FallUrteil[];
    ausWerten: Summe;
    ausText: Summe;
    ursache: { lesen: number; zuordnung: number; textBesser: number };
    gruendeWerte: Array<[string, number]>;
    ohneFeld: Array<[string, number]>;
  };
}

export function pruefeGetrennt(M: Pick<FmtMatcher, 'lesen' | 'zuordnen'>, g: Getrennt): GetrenntErgebnis {
  const lesen = bewerteLesen(g.gold, (t) => leseAngaben(t, M));

  let gesamt = 0;
  let treffer = 0;
  const fehlend: Array<[string, string[]]> = [];
  for (const [fach, namen] of FACHNAMEN) {
    const fehl: string[] = [];
    for (const n of namen) {
      gesamt++;
      const f = leseAngaben(fachSatz(n), M).find(([k]) => k === 'fach')?.[1];
      if (f === fach) treffer++;
      else fehl.push(f ? `${n} → ${f}` : n);
    }
    if (fehl.length) fehlend.push([fach, fehl]);
  }

  const faelle = bewerteZuordnung(g.gold.faelle, M, g.handlungenVon, g.bevorzugtVon, (f) => lesen.gelesen[f.id] ?? []);
  const ursache = { lesen: 0, zuordnung: 0, textBesser: 0 };
  for (const f of faelle) {
    if (f.ausWerten.gut && !f.ausText.gut) ursache.lesen++;
    else if (!f.ausWerten.gut && !f.ausText.gut) ursache.zuordnung++;
    else if (!f.ausWerten.gut && f.ausText.gut) ursache.textBesser++;
  }
  return {
    goldVersion: g.gold.version,
    lesen,
    fachnamen: { gesamt, treffer, fehlend },
    zuordnung: {
      faelle,
      ausWerten: summe(faelle.map((f) => f.ausWerten)),
      ausText: summe(faelle.map((f) => f.ausText)),
      ursache,
      gruendeWerte: zaehle(faelle.flatMap((f) => f.ausWerten.gruende.map((x) => x.replace(/\d+ min bei \d+ min/, 'außerhalb des Zeitbudgets').replace(/ \([^)]*\)$/, '')))),
      ohneFeld: zaehle(faelle.flatMap((f) => f.ohneFeld))
    }
  };
}
