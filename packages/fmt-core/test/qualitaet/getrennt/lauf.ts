/** Führt Lesetest, Fachnamen-Reihe und Taxonomietest zusammen aus (für Bericht und Testlauf). */
import fs from 'node:fs';
import path from 'node:path';
import { loadFmt3Data } from '../../../src/fmt3/laden.js';
import type { FmtMatcher } from '../../../src/zuordnung.js';
import { bewerteLesen, leseAngaben, type Goldsatz, type LeseErgebnis } from './lesetest.js';
import { FACHNAMEN, fachSatz } from './fachnamen.js';
import { bewerteZuordnung, KRITERIEN, type FallUrteil, type ZuordnungsUrteil } from './taxonomietest.js';

export interface Getrennt {
  gold: Goldsatz;
  handlungenVon: (m: string) => string[];
}

export function ladeGetrennt(root: string): Getrennt {
  const gold = JSON.parse(fs.readFileSync(path.join(root, 'packages', 'fmt-core', 'test', 'qualitaet', 'lesen', 'goldsatz_3.2.json'), 'utf8')) as Goldsatz;
  const F3 = loadFmt3Data(path.join(root, 'data'));
  const h = new Map<string, string[]>();
  for (const m of F3.methoden)
    h.set(
      m.kennung,
      m.merkmale.filter((a) => a.merkmal === 'F03' && typeof a.wert === 'string').map((a) => a.wert as string)
    );
  return { gold, handlungenVon: (m) => h.get(m) ?? [] };
}

interface Summe {
  faelle: number;
  gut: number;
  kriterien: Record<string, { ja: number; anwendbar: number }>;
}
const summe = (us: ZuordnungsUrteil[]): Summe => {
  const kriterien = Object.fromEntries(KRITERIEN.map((k) => [k, { ja: 0, anwendbar: 0 }]));
  for (const u of us)
    for (const k of KRITERIEN) {
      if (u.kriterien[k] === null) continue;
      kriterien[k].anwendbar++;
      if (u.kriterien[k]) kriterien[k].ja++;
    }
  return { faelle: us.length, gut: us.filter((u) => u.gut).length, kriterien };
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

  const faelle = bewerteZuordnung(g.gold.faelle, M, g.handlungenVon);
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
