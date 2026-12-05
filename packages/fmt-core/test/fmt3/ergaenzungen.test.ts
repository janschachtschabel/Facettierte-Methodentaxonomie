import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../../src/load-data.js';
import { loadFmt3Data } from '../../src/fmt3/laden.js';
import { suchdatenAusFmt3 } from '../../src/fmt3/suche-daten.js';
import os from 'node:os';
import { merkmaleAusBaustein, projektion, schreibeErgaenzungen, KI_PRUEFUNG, STAND } from '../../scripts/fmt3-ergaenzung.js';

/**
 * Neue Methoden der App nach der Lieferung 3.2.7 (data/fmt3/ergaenzungen, aufgenommen 2026-12-04 nach Entscheidung von
 * Jan Schachtschabel). Die Abbildung Baustein → Merkmale und Suchprojektion folgt den Regeln der Referenz; der erste Block
 * zeigt, dass sie für den ganzen Bestand dasselbe ergibt wie die gelieferte Datenbank.
 */
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HERE, '..', '..', '..', '..', 'data');
const F3 = loadFmt3Data(DATA);
const D = loadFmtData(DATA);
const baustein = (k: string) => JSON.parse(fs.readFileSync(path.join(DATA, 'bausteine', `${k}.json`), 'utf8')) as Record<string, unknown>;
const norm = (a: Record<string, unknown>) => JSON.stringify([a.merkmal, a.wert, a.rolle, a.kraft ?? null, a.hinweis ?? null]);
const ERG = F3.methoden.filter((m) => m.ergaenzung);
/** Test 300 (2026-12-05): Bausteine gelieferter Methoden, die die App korrigiert hat (Vorschläge für die Referenz). */
const ABWEICHUNGEN = Object.keys(
  (JSON.parse(fs.readFileSync(path.join(DATA, 'fmt3', 'ergaenzungen', 'abweichungen.json'), 'utf8')) as { methoden: Record<string, string> }).methoden
);
const ergDatei = JSON.parse(fs.readFileSync(path.join(DATA, 'fmt3', 'ergaenzungen', 'ergaenzungen.json'), 'utf8')) as { reihenfolge: string[] };

describe('Abbildung Baustein → FMT 3 wie in der Referenz', () => {
  const geliefert = F3.methoden.filter((m) => !m.ergaenzung && !m.aufgegangenIn);

  it('ergibt für alle 310 gelieferten, nicht aufgegangenen Methoden genau die aus dem Baustein übernommenen Aussagen, außer bei den dokumentierten Abweichungen', () => {
    const abweichend: string[] = [];
    for (const m of geliefert) {
      const soll = [...m.merkmale, ...(m.abgeloeste_merkmale ?? [])]
        .filter((a) => a.quelle.startsWith('app-2.1'))
        .map((a) => norm(a as never))
        .sort();
      const ist = merkmaleAusBaustein(baustein(m.kennung), (f) => f).merkmale.map(norm).sort();
      if (JSON.stringify(soll) !== JSON.stringify(ist)) abweichend.push(m.kennung);
    }
    expect(geliefert.length).toBe(310);
    // Exactly the documented ones: a listed method that matches again leaves the list.
    expect(abweichend.sort()).toEqual([...ABWEICHUNGEN].sort());
  });

  it('ergibt für die Methoden außerhalb des Pilots die gelieferten Bedingungen und Sozialformen', () => {
    for (const m of geliefert.filter((x) => x.suchfaehig !== 'pilot' && !ABWEICHUNGEN.includes(x.kennung))) {
      const p = projektion(m.kennung, baustein(m.kennung), [], []) as { facts: { key: string; value: unknown }[]; requirements: Record<string, unknown>[] };
      const o = m.operativ[0];
      const rq = (r: Record<string, unknown>[]) => r.map((x) => JSON.stringify([x.id, x.key, x.operator, x.expected])).sort();
      expect(rq(p.requirements), m.kennung).toEqual(rq(o.requirements as never));
      for (const key of ['grouping', 'allowed_contexts', 'ai_use', 'material_types'])
        expect(p.facts.find((f) => f.key === key)?.value, `${m.kennung} ${key}`).toEqual(o.facts.find((f) => f.key === key)?.value);
    }
  });
});

describe('Ergänzungen der App', () => {
  it('stehen hinter den gelieferten Methoden, je mit Baustein gleicher Kennung; die Lieferung bleibt unverändert', () => {
    expect(ERG.length).toBeGreaterThan(0);
    expect(ERG.map((m) => m.kennung)).toEqual(ergDatei.reihenfolge);
    expect(F3.methoden.slice(-ERG.length).map((m) => m.kennung)).toEqual(ergDatei.reihenfolge);
    expect(F3.kopf.reihenfolge.some((k) => ergDatei.reihenfolge.includes(k))).toBe(false);
    const bausteine = new Set(D.bausteine.map((b) => b.kennung));
    for (const m of ERG) {
      expect(bausteine.has(m.kennung), m.kennung).toBe(true);
      expect(m.ergaenzung).toMatchObject({ stand: STAND, pruefung: KI_PRUEFUNG });
    }
  });

  it('die aus dem Baustein abgeleiteten Aussagen passen zum heutigen Baustein', () => {
    for (const m of ERG) {
      const soll = merkmaleAusBaustein(baustein(m.kennung), (f) => f).merkmale.map(norm).sort();
      const ist = m.merkmale.filter((a) => a.status === 'abgeleitet').map((a) => norm(a as never)).sort();
      expect(ist, m.kennung).toEqual(soll);
    }
  });

  it('jede hat eine Lernhandlung, Schritte und eine Typisierung; alles ungeprüft, KI-Teile als ki_geprueft', () => {
    for (const m of ERG) {
      expect(m.merkmale.filter((a) => a.merkmal === 'F03').length, m.kennung).toBeGreaterThan(0);
      expect(new Set(m.merkmale.map((a) => a.status)), m.kennung).toEqual(new Set(['abgeleitet', 'ki_geprueft']));
      expect(m.merkmale.every((a) => a.review === 'unreviewed')).toBe(true);
      expect(m.ki_kuration?.schritte_3_2_5.length, m.kennung).toBeGreaterThan(1);
      expect(m.ki_kuration?.review).toBe('unreviewed');
      const t = F3.typisierung!.methoden[m.kennung];
      expect(t?.zweck_quelle, m.kennung).toBe('ergaenzung');
      expect(t?.review).toBe('unreviewed');
    }
  });

  it('jeder Begriffswert existiert im Vokabular', () => {
    const begriffe = new Set(F3.vokabulare.flatMap((v) => v.terms.map((t) => t.id)));
    const BEGRIFF = /^[a-z_]+\.[a-z_]+$/;
    const werte = (x: unknown): string[] =>
      typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(werte) : x && typeof x === 'object' ? Object.values(x).flatMap(werte) : [];
    const unbekannt = ERG.flatMap((m) => m.merkmale.flatMap((a) => werte(a.wert))).filter((w) => BEGRIFF.test(w) && !begriffe.has(w));
    expect([...new Set(unbekannt)]).toEqual([]);
  });

  it('Namen und Alternativnamen sind im ganzen Katalog eindeutig', () => {
    const fold = (s: string) => s.toLowerCase().replace(/[^a-z0-9äöüß]/g, '');
    const je = new Map<string, Set<string>>();
    for (const b of D.bausteine) for (const n of [b.name, ...(b.alternativname ?? [])]) je.set(fold(n), new Set([...(je.get(fold(n)) ?? []), b.kennung]));
    const mehrfach = [...je].filter(([, k]) => k.size > 1).map(([n, k]) => `${n}: ${[...k].join(', ')}`);
    const neu = new Set(ERG.map((m) => m.kennung));
    expect(mehrfach.filter((z) => [...neu].some((k) => z.includes(k)))).toEqual([]);
  });

  it('die Suche der App führt sie, die Abnahme gegen die Lieferung (mitAufgegangenen) nicht', () => {
    const b = (k: string) => (fs.existsSync(path.join(DATA, 'bausteine', `${k}.json`)) ? baustein(k) : {}) as never;
    const app = suchdatenAusFmt3(F3, b);
    const lieferung = suchdatenAusFmt3(F3, b, { mitAufgegangenen: true });
    expect(lieferung.katalog.length).toBe(315);
    for (const m of ERG) {
      expect(app.katalog.some((c) => c.variant_id === m.kennung), m.kennung).toBe(true);
      expect(lieferung.katalog.some((c) => c.variant_id === m.kennung), m.kennung).toBe(false);
    }
  });
});

describe('Erzeugung und Laden der Ergänzungen', () => {
  /** Kopie der Daten, die eine Probe verändern darf. */
  const kopie = () => {
    const ziel = fs.mkdtempSync(path.join(os.tmpdir(), 'erg-'));
    fs.cpSync(DATA, ziel, { recursive: true });
    return ziel;
  };
  /** Ein Entwurf aus den heutigen Daten der Ergänzung `k`, als Ordner mit dieser einen Datei. */
  const entwurfOrdner = (k: string, aendern: (e: Record<string, any>) => void = () => {}) => {
    const m = F3.methoden.find((x) => x.kennung === k)!;
    const t = F3.typisierung!.methoden[k] as unknown as Record<string, any>;
    const kk = m.ki_kuration as unknown as Record<string, any>;
    const e: Record<string, any> = {
      kennung: k,
      baustein: baustein(k),
      ki: { ...kk.baustein_3_2_2, handlungen: [], schritte: kk.schritte_3_2_5, merkmale: [], suche: kk.suche_3_2_6 },
      typisierung: { klasse: t.klasse, klasse_grund: t.klasse_grund, zwecke: t.zwecke, zweck_grund: 'x', ebene: t.ebene, ansatz: t.ansatz ?? null }
    };
    aendern(e);
    const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'entwurf-'));
    fs.writeFileSync(path.join(ordner, `${k}.json`), JSON.stringify(e));
    return ordner;
  };
  const reihenfolge = (d: string) => (JSON.parse(fs.readFileSync(path.join(d, 'fmt3', 'ergaenzungen', 'ergaenzungen.json'), 'utf8')) as { reihenfolge: string[] }).reihenfolge;

  it('ein zweiter Lauf behält frühere Ergänzungen und hängt neue nur einmal an', () => {
    const d = kopie();
    const k = ergDatei.reihenfolge[0];
    expect(schreibeErgaenzungen(entwurfOrdner(k), d)).toEqual(ergDatei.reihenfolge);
    expect(reihenfolge(d)).toEqual(ergDatei.reihenfolge);
  });

  it('verweigert eine gelieferte Kennung, einen fremden Baustein und eine unvollständige Steuerung, ohne etwas zu schreiben', () => {
    const d = kopie();
    const vorher = fs.readFileSync(path.join(d, 'fmt3', 'typisierung', 'typisierung_3.2.9.json'), 'utf8');
    const k = ergDatei.reihenfolge[0];
    expect(() => schreibeErgaenzungen(entwurfOrdner(k, (e) => (e.kennung = 'experiment')), d)).toThrow(/gelieferten Datenbank/);
    fs.writeFileSync(path.join(d, 'bausteine', 'neu-ohne-ergaenzung.json'), '{}');
    expect(() => schreibeErgaenzungen(entwurfOrdner(k, (e) => (e.kennung = 'neu-ohne-ergaenzung')), d)).toThrow(/Baustein besteht schon/);
    expect(() => schreibeErgaenzungen(entwurfOrdner(k, (e) => delete e.baustein.steuerung.bewertung), d)).toThrow(/steuerung\.bewertung/);
    expect(fs.readFileSync(path.join(d, 'fmt3', 'typisierung', 'typisierung_3.2.9.json'), 'utf8')).toBe(vorher);
    expect(reihenfolge(d)).toEqual(ergDatei.reihenfolge);
  });

  it('der Lader weist doppelte Ergänzungen ab und markiert eine weitergeleitete Ergänzung als aufgegangen', () => {
    const d = kopie();
    const pfad = path.join(d, 'fmt3', 'ergaenzungen', 'ergaenzungen.json');
    const erg = JSON.parse(fs.readFileSync(pfad, 'utf8'));
    const [a, b] = erg.reihenfolge as string[];
    fs.writeFileSync(pfad, JSON.stringify({ ...erg, reihenfolge: [...erg.reihenfolge, a] }));
    expect(() => loadFmt3Data(d)).toThrow(/doppelt/);
    fs.writeFileSync(pfad, JSON.stringify(erg));
    const wl = path.join(d, 'weiterleitungen.json');
    fs.writeFileSync(wl, JSON.stringify({ ...JSON.parse(fs.readFileSync(wl, 'utf8')), [a]: b }));
    expect(loadFmt3Data(d).methoden.find((m) => m.kennung === a)?.aufgegangenIn).toBe(b);
  });
});
