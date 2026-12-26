import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { METHODEN_HILFE_IDS, methodenHilfen, teilgruppenAntworten, schnellprofilGruppe, QUICK_LEARNER_GROUP_PROFILES } from '../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const b = (k: string) => D.bausteine.find((x) => x.kennung === k)!;
const namen = (h: Array<{ name: string }>) => h.map((x) => x.name).join(' | ');

/** M6 (Musterszenarien 2026-12-03): Hilfen nach dem Bedarf der Methode statt für jede Methode gleich. */
describe('Hilfen aus dem Bedarf der Methode', () => {
  const schreibt = D.bausteine.find((x) => (x.schriftbedarf || []).includes('schreibt') && !(x.schriftbedarf || []).includes('liest'))!;
  const liest = D.bausteine.find((x) => (x.schriftbedarf || []).includes('liest'))!;
  const partner = D.bausteine.find((x) => x.interaktion.length === 1 && x.interaktion[0] === 'partner' && !(x.schriftbedarf || []).length)!;

  it('LRS: eine Schreibmethode bekommt eine Schreibhilfe, eine Lesemethode eine Lesehilfe, beide mit Bezug zur Methode', () => {
    const w = ['ausdrucksfaehigkeit-eingeschraenkt'];
    const s = methodenHilfen(schreibt, w);
    const l = methodenHilfen(liest, w);
    expect(namen(s)).toMatch(/Schreib|Satzanf|mündlich/i);
    expect(namen(l)).toMatch(/vorlesen|Audio|Text/i);
    expect(namen(s)).not.toEqual(namen(l));
    expect([...s, ...l].every((h) => h.bezug === 'methode' && h.name.includes(h.name))).toBe(true);
  });

  it('DaZ in einer Partnermethode: Redemittel für das Gespräch', () => {
    expect(namen(methodenHilfen(partner, ['sprachkompetenz-gering']))).toMatch(/Redemittel|Satzmuster/);
  });

  it('ohne passenden Bedarf keine Methodenhilfe', () => {
    expect(methodenHilfen(partner, ['vorwissen-mittel'])).toEqual([]);
  });

  it('in teilgruppenAntworten unterscheiden sich die Hilfen für DaZ zwischen einer Schreib- und einer Gesprächsmethode', () => {
    const daz = QUICK_LEARNER_GROUP_PROFILES.find((p) => p.id === 'daz')!;
    const g = { ...schnellprofilGruppe(daz), id: 'daz', label: daz.label };
    const regelsatz = { teilgruppen: D.teilgruppen, regeln: D.regeln, schemes: D.schemes };
    const a = (blk: ReturnType<typeof b>) =>
      teilgruppenAntworten(D.bausteine, [{ key: 's', block: blk, durationMin: blk.dauerMin }], [g], {}, regelsatz).find((x) => x.groupId === 'daz')!;
    expect(namen(a(schreibt).hilfen)).not.toEqual(namen(a(partner).hilfen));
    expect(a(schreibt).hilfen.some((h) => h.bezug === 'methode')).toBe(true);
  });

  it('Leistungsstarke bekommen dort, wo die Methode passt, eine Vertiefung in derselben Methode', () => {
    const stark = QUICK_LEARNER_GROUP_PROFILES.find((p) => p.id === 'vertiefung')!;
    const g = { ...schnellprofilGruppe(stark), id: 'stark', label: stark.label };
    const regelsatz = { teilgruppen: D.teilgruppen, regeln: D.regeln, schemes: D.schemes };
    const antworten = D.bausteine.slice(0, 80).map((blk) =>
      teilgruppenAntworten(D.bausteine, [{ key: 's', block: blk, durationMin: blk.dauerMin }], [g], {}, regelsatz)[0]
    );
    expect(antworten.some((x) => x.antwort === 'passt')).toBe(false);
    expect(antworten.filter((x) => x.antwort === 'hilfe').every((x) => x.hilfen.some((h) => /Vertiefung|Experten|Transfer/.test(h.name)))).toBe(true);
  });
});

describe('Hilfen aus dem Bedarf der Methode: Zuordnung für die Prüfung nach FMT 3.0', () => {
  it('jede Hilfe, die irgendeine Methode für irgendeinen Bedarf liefert, steht in METHODEN_HILFE_IDS', () => {
    const alle = ['sprachkompetenz-gering', 'ausdrucksfaehigkeit-eingeschraenkt', 'foerderbedarf-sehen-deutlich', 'foerderbedarf-hoeren-taub',
      'foerderbedarf-koerperlich-deutlich', 'strukturierung-stark', 'selbstwirksamkeit-gering', 'vorwissen-gering', 'vorwissen-hoch',
      'denkverarbeitung-langsam', 'denkverarbeitung-schnell', 'anschauung-noetig'];
    const ids = new Set<string>();
    for (const blk of D.bausteine) for (const w of alle) for (const h of methodenHilfen(blk, [w], 45, 99)) ids.add(h.id);
    expect([...ids].sort()).toEqual([...METHODEN_HILFE_IDS].sort());
  });
});
