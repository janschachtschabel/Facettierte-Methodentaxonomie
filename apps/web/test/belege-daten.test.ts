import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import type { CatalogBundle } from '@fmt/core';
import { BEZUG_TEXT, GRADE, QUELLTYP_TEXT, belegAussagen, belegQuellen, belegZahlen, gradZeile } from '../src/data/belege.js';
import { ROOT } from './suchkern-hilfe.js';

const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;
const summe = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

describe('Belege aus dem Bündel', () => {
  const aussagen = belegAussagen(BUNDLE);
  const z = belegZahlen(BUNDLE);
  const alle = BUNDLE.bausteine.flatMap((b) => b.evidenz ?? []);

  it('zählt alle Evidenzaussagen aller Einträge', () => {
    expect(aussagen.length).toBe(BUNDLE.bausteine.reduce((n, b) => n + (b.evidenz?.length ?? 0), 0));
    expect(z.aussagen).toBe(aussagen.length);
    expect(z.eintraegeMitAussage).toBe(BUNDLE.bausteine.filter((b) => (b.evidenz?.length ?? 0) > 0).length);
  });

  it('Grade und Bezüge summieren sich zur Zahl der Aussagen', () => {
    expect(summe(z.jeGrad)).toBe(z.aussagen);
    expect(summe(z.jeBezug)).toBe(z.aussagen);
    for (const g of GRADE) expect(summe(z.gradBezug[g])).toBe(z.jeGrad[g]);
    expect(z.jeBezug.ohne).toBe(alle.filter((e) => !e.evidenzBezug).length);
  });

  it('ein Grad außerhalb A, B, C wirft nicht und wird nicht gezählt', () => {
    const b = JSON.parse(JSON.stringify(BUNDLE)) as CatalogBundle;
    (b.bausteine[0]!.evidenz ??= []).push({ ...(alle[0] as object), grad: 'Z' } as never);
    const zz = belegZahlen(b);
    expect(summe(zz.jeGrad)).toBe(z.aussagen);
    expect(zz.aussagen).toBe(z.aussagen + 1);
    for (const g of GRADE) expect(Number.isNaN(zz.jeGrad[g])).toBe(false);
  });

  it('gradZeile nennt die drei Grade', () => {
    expect(gradZeile(z)).toBe(`${z.jeGrad.A} A · ${z.jeGrad.B} B · ${z.jeGrad.C} C`);
  });

  it('zählt Quellenangaben, Quellen und Typen', () => {
    const nennungen = BUNDLE.bausteine.reduce((n, b) => n + (b.quellen?.length ?? 0), 0);
    const quellen = belegQuellen(BUNDLE);
    expect(z.nennungen).toBe(nennungen);
    expect(summe(z.jeQuelltyp)).toBe(nennungen);
    expect(z.quellen).toBe(quellen.length);
    expect(z.quellen).toBeLessThanOrEqual(nennungen);
    expect(quellen.reduce((n, q) => n + q.methoden.length, 0)).toBe(nennungen);
  });

  it('Grad A steht zuerst, die Kennungen sind eindeutig', () => {
    expect(aussagen[0].grad).toBe('A');
    expect(new Set(aussagen.map((a) => a.id)).size).toBe(aussagen.length);
    const quellen = belegQuellen(BUNDLE);
    expect(new Set(quellen.map((q) => q.id)).size).toBe(quellen.length);
    expect(aussagen.every((a) => a.bezug in BEZUG_TEXT)).toBe(true);
    expect(Object.keys(QUELLTYP_TEXT)).toEqual(['wikipedia', 'fachliteratur', 'institution', 'oer']);
  });

  it('ohne Bündel keine Zahlen', () => {
    expect(belegZahlen(null).aussagen).toBe(0);
    expect(belegAussagen(null)).toEqual([]);
    expect(belegQuellen(null)).toEqual([]);
  });
});
