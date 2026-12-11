import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../../src/load-data.js';
import { loadSuchkernData } from '../../src/suchkern/laden.js';
import { suchdatenAusSuchkern } from '../../src/suchkern/suche-daten.js';

/**
 * Neue Methoden der App nach der Lieferung 3.2.7 (aufgenommen 2026-12-04 nach Entscheidung von Jan Schachtschabel). Seit
 * FMT 4.1 sind sie Profile wie jede andere; die Liste stammt aus dem früheren data/fmt3 (Fixture archiv-auszug.json).
 */
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HERE, '..', '..', '..', '..', 'data');
const F3 = loadSuchkernData(DATA);
const D = loadFmtData(DATA);
const baustein = (k: string) => JSON.parse(fs.readFileSync(path.join(DATA, 'bausteine', `${k}.json`), 'utf8')) as Record<string, unknown>;
const ergDatei = {
  reihenfolge: (JSON.parse(fs.readFileSync(path.join(HERE, '..', 'fixtures', 'fmt3', 'archiv-auszug.json'), 'utf8')) as { ergaenzungen: string[] }).ergaenzungen
};
/** Die 35 Methoden, die die App nach der Lieferung aufgenommen hat; seit der Umstellung ein Profil wie jede andere. */
const ERG = F3.methoden.filter((m) => ergDatei.reihenfolge.includes(m.kennung));

describe('Ergänzungen der App', () => {
  it('alle 35 haben ein Profil und einen Baustein gleicher Kennung', () => {
    expect(ERG.map((m) => m.kennung).sort()).toEqual([...ergDatei.reihenfolge].sort());
    expect(ERG.length).toBe(35);
    const bausteine = new Set(D.bausteine.map((b) => b.kennung));
    for (const m of ERG) expect(bausteine.has(m.kennung), m.kennung).toBe(true);
  });

  it('jede hat eine Lernhandlung, Schritte und eine Typisierung; alles ungeprüft, KI-Teile als ki_geprueft', () => {
    for (const m of ERG) {
      expect(m.merkmale.filter((a) => a.merkmal === 'F03').length, m.kennung).toBeGreaterThan(0);
      // Seit der Umstellung kommen die Aussagen aus dem Profil: aus dem Baustein übernommene heißen „migriert“.
      expect(new Set(m.merkmale.map((a) => a.status)), m.kennung).toEqual(new Set(['migriert', 'ki_geprueft']));
      expect(m.merkmale.every((a) => a.review === 'unreviewed')).toBe(true);
      expect(m.ki_kuration?.schritte_3_2_5.length, m.kennung).toBeGreaterThan(1);
      expect(m.ki_kuration?.review).toBe('unreviewed');
      const t = F3.typisierung!.methoden[m.kennung];
      expect(t?.zweck_quelle, m.kennung).toBe('ergaenzung');
      expect(['unreviewed', 'freigegeben']).toContain(t?.review);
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

  it('die Suche der App führt sie', () => {
    const b = (k: string) => (fs.existsSync(path.join(DATA, 'bausteine', `${k}.json`)) ? baustein(k) : {}) as never;
    const app = suchdatenAusSuchkern(F3, b);
    for (const m of ERG) expect(app.katalog.some((c) => c.variant_id === m.kennung), m.kennung).toBe(true);
  });
});
