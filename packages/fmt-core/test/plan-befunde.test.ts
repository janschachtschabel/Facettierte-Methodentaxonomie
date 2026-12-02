import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';
import type { MatchResult } from '../src/types.js';

/**
 * Befunde aus dem Szenariotest über POST /api/v1/plan (Zero-LLM-Planung aus Freitext), Kernseite.
 * B1 ohne Schrift, B2 Raumwörter, B4 Fehllesungen des Ziels, B5 Teilgruppen im Text.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const blocks = new Map(D.bausteine.map((b) => [b.kennung, b]));

/** Methoden der Antwort: Vorschläge einer Phase oder die Einsätze des Ablaufs. */
function methodenDer(r: MatchResult): string[] {
  if (r.modus === 'phase') return r.vorschlaege.map((v) => v.baustein);
  const out: string[] = [];
  const walk = (n: unknown) => {
    if (!n || typeof n !== 'object') return;
    const o = n as Record<string, unknown>;
    if (typeof o.baustein === 'string') out.push(o.baustein);
    for (const k of ['teile', 'begleitend', 'optionen']) if (Array.isArray(o[k])) (o[k] as unknown[]).forEach(walk);
    if (Array.isArray(o.belegung)) (o.belegung as Array<{ inhalt?: unknown }>).forEach((x) => walk(x.inhalt));
    if (o.haupt) walk(o.haupt);
  };
  walk(r.arrangement?.ablauf);
  return out;
}

describe('B1: ohne Schrift für die ganze Lerngruppe', () => {
  const PHASE = 'Deutsch Klasse 1, 22 Kinder, 20 Minuten, Bildergeschichte beschreiben, die Kinder können noch nicht lesen und schreiben';
  const ABLAUF = 'Deutsch Klasse 1, 22 Kinder, 45 Minuten, Bildergeschichte beschreiben, die Kinder können noch nicht lesen und schreiben';
  const OHNE_ANGABE = /Für die übrigen Methoden ist kein Schriftbedarf angegeben/;

  it('keine Methode mit Schriftbedarf Lesen oder Schreiben, weder als Phasenvorschlag noch im Ablauf', () => {
    for (const text of [PHASE, ABLAUF]) {
      const r = M.zuordnen({ text });
      expect(r.kriterien.ohneSchrift, text).toEqual(['lesen', 'schreiben']);
      const ids = methodenDer(r);
      expect(ids.length, text).toBeGreaterThan(0);
      for (const id of ids) expect(blocks.get(id)?.schriftbedarf || [], `${text}: ${id}`).toEqual([]);
    }
  });

  it('sagt in hinweise, dass für die übrigen Methoden kein Schriftbedarf angegeben ist und die Lehrkraft prüfen muss', () => {
    for (const text of [PHASE, ABLAUF]) {
      const h = (M.zuordnen({ text }).hinweise || []).find((x) => OHNE_ANGABE.test(x));
      expect(h, text).toBeTruthy();
      expect(h).toMatch(/Lesen oder Schreiben/);
      expect(h).toMatch(/prüfe/);
      expect(h).not.toMatch(/geeignet|empfohlen|wirksam/);
    }
    // Nur Schreiben fehlt: der Satz nennt nur Schreiben.
    const nurSchreiben = M.zuordnen({ text: 'Kunst Klasse 1, die Kinder können noch nicht schreiben, 45 Minuten' });
    const h = (nurSchreiben.hinweise || []).find((x) => OHNE_ANGABE.test(x));
    expect(h).toBeTruthy();
    expect(h).not.toMatch(/Lesen/);
  });

  it('ohne ohneSchrift kein solcher Satz', () => {
    const r = M.zuordnen({ text: 'Deutsch Klasse 1, 22 Kinder, 45 Minuten, Bildergeschichte beschreiben' });
    expect((r.hinweise || []).some((x) => OHNE_ANGABE.test(x))).toBe(false);
  });

  it('bleibt durch den Filter nichts übrig, sagt die Antwort es klar', () => {
    const anfrage = { modus: 'phase' as const, liefert: ['lernen-reflektiert', 'wissen-konsolidiert'] };
    expect(M.zuordnen(anfrage).modus === 'phase' && (M.zuordnen(anfrage) as { vorschlaege: unknown[] }).vorschlaege.length).toBeGreaterThan(0);
    const r = M.zuordnen({ ...anfrage, ohneSchrift: ['lesen', 'schreiben'] });
    expect(r.modus).toBe('phase');
    if (r.modus !== 'phase') return;
    expect(r.vorschlaege).toEqual([]);
    expect(r.hinweise).toContainEqual(expect.stringMatching(/^Keine Methode übrig: \d+ Methoden? scheide[nt] aus, weil sie Lesen oder Schreiben verlang/));
  });
});
