/**
 * FMT 4.1 – Entscheidungsrecht (`decision.authority`) hat je Methode und Bereich genau eine Wahrheit.
 *
 * Bis 2026-12-10 standen an 281 Methoden aktive Werte aus FMT 2.1 (Bereich, Träger) neben offenen KI-Vorschlägen aus
 * FMT 3 (Bereich, Modus, Halter), die sich an 271 Methoden widersprachen. Die Suche übernahm den Vorschlag, Planung und
 * Anzeige den aktiven Wert. Die Entscheidungen stehen als Korrekturen K41-DA… in `data/fmt4/freigabe/datenkorrekturen.json`.
 * Offen bleibt nur der Bereich `decision.goals`, den das Vokabular `steuerungsdimension` nicht kennt.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const readJson = (rel: string) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const methodenDir = path.join(ROOT, 'data', 'fmt4', 'methoden');
const profile = fs
  .readdirSync(methodenDir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(methodenDir, f), 'utf8')));

const BEREICH: Record<string, string> = {
  'decision.organization': 'organisation',
  'decision.path': 'lernweg',
  'decision.content': 'inhalt',
  'decision.social': 'sozial',
  'decision.assessment': 'bewertung'
};

const aussagen = (p: any) => (p.aussagen as any[]).filter((a) => a.facette === 'decision.authority');

describe('Entscheidungsrecht: eine Wahrheit je Bereich', () => {
  it('kein offener Vorschlag in einem Bereich des Vokabulars steuerungsdimension', () => {
    const offen = profile.flatMap((p) =>
      aussagen(p)
        .filter((a) => a.stand === 'vorschlag' && BEREICH[a.wert?.bereich])
        .map((a) => `${p.kennung}: ${a.wert.bereich}`)
    );
    expect(offen).toEqual([]);
  });

  it('jede Methode mit Entscheidungsrecht nennt jeden der fünf Bereiche genau einmal aktiv', () => {
    const fehler: string[] = [];
    for (const p of profile) {
      const aktiv = aussagen(p).filter((a) => a.stand === 'aktiv');
      if (!aktiv.length) continue;
      for (const b of Object.values(BEREICH)) {
        const n = aktiv.filter((a) => a.wert?.bereich === b).length;
        if (n !== 1) fehler.push(`${p.kennung}: ${b} ×${n}`);
      }
    }
    expect(fehler).toEqual([]);
  });

  it('alle freigegebenen Korrekturen K41-DA… sind im Profil protokolliert', () => {
    const korrekturen = readJson('data/fmt4/freigabe/datenkorrekturen.json').korrekturen.filter((k: any) => k.id.startsWith('K41-DA'));
    expect(korrekturen.length).toBeGreaterThan(250);
    const fehlt = korrekturen
      .filter((k: any) => {
        const p = profile.find((x) => x.kennung === k.kennung);
        return !(p?.provenienz?.korrekturen_4_0 ?? []).some((x: any) => x.id === k.id);
      })
      .map((k: any) => k.id);
    expect(fehlt).toEqual([]);
  });

  it('das Freigaberegister führt keine erledigten Vorschläge mehr', () => {
    const reg = readJson('data/fmt4/freigabe/fmt3-vorschlaege.json');
    const erledigt = reg.eintraege.filter((e: any) => e.facette === 'decision.authority' && BEREICH[e.wert?.bereich]);
    expect(erledigt).toEqual([]);
    expect(reg.anzahl).toBe(reg.eintraege.length);
  });
});
