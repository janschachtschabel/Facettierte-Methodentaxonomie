/**
 * FMT 4.0 – Konsistenz des kanonischen Datenkerns (data/fmt4).
 *
 * - data/bausteine ist eine Projektion von data/fmt4/methoden und darf nicht von Hand abweichen.
 * - Jede Aussage nennt eine registrierte Facette; 2.1-Codes stammen aus ihrem Vokabular.
 * - Konstruktfehler aus FMT 2/3 bleiben behoben (kein dqr an Methoden).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
// @ts-expect-error – ESM-Skript ohne Typdeklaration
import { projiziere21, ladeProfile } from '../../../../scripts/fmt4/projektion.mjs';
import { NEUAUFNAHMEN } from '../neuaufnahmen.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const readJson = (rel: string) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const profile = ladeProfile(path.join(ROOT, 'data', 'fmt4', 'methoden')) as any[];
const register = readJson('data/fmt4/facetten.json');
const facetten = new Map<string, any>(register.methoden_facetten.map((f: any) => [f.id, f]));
const vocab = readJson('data/vocab.json');
const schemes = new Map<string, any>(vocab.schemes.map((s: any) => [s.id, s]));
const werteVon = (schema: string, gruppe?: string) => {
  const s = schemes.get(schema);
  const werte = gruppe ? (s.gruppen || []).find((g: any) => g.id === gruppe)?.werte || [] : s.werte || (s.gruppen || []).flatMap((g: any) => g.werte);
  return new Set(werte.map((w: any) => w.id));
};

describe('FMT 4.0 Datenkern', () => {
  it('führt genau ein Profil je Baustein', () => {
    const bausteine = fs.readdirSync(path.join(ROOT, 'data', 'bausteine')).filter((f) => f.endsWith('.json'));
    expect(profile.length).toBe(bausteine.length);
    expect(new Set(profile.map((p) => p.kennung)).size).toBe(profile.length);
  });

  it('data/bausteine entspricht exakt der Projektion aus data/fmt4/methoden', () => {
    const abweichend = profile.filter((p) => {
      const datei = path.join(ROOT, 'data', 'bausteine', `${p.kennung}.json`);
      return fs.readFileSync(datei, 'utf8') !== JSON.stringify(projiziere21(p), null, 2) + '\n';
    });
    expect(abweichend.map((p) => p.kennung)).toEqual([]);
  });

  it('eine einzelne Bildungsstufe steht nur als Ausschluss, sonst schließt die Projektion gerade die passenden Stufen aus', () => {
    const verdreht = profile.flatMap((p) =>
      p.aussagen.filter((a) => a.facette === 'education.sector' && typeof a.wert === 'string' && a.eignung !== 'not_recommended').map((a) => `${p.kennung}: ${a.wert}`)
    );
    expect(verdreht).toEqual([]);
  });

  it('jede Aussage nennt eine registrierte Facette, einen gültigen Stand und eine Quelle', () => {
    const fehler: string[] = [];
    for (const p of profile) {
      for (const a of p.aussagen) {
        if (!facetten.has(a.facette)) fehler.push(`${p.kennung}: unbekannte Facette ${a.facette}`);
        if (!['aktiv', 'vorschlag'].includes(a.stand)) fehler.push(`${p.kennung}: Stand ${a.stand}`);
        if (!a.quelle) fehler.push(`${p.kennung}: ${a.facette} ohne Quelle`);
      }
    }
    expect(fehler).toEqual([]);
  });

  it('2.1-Codes stammen aus dem Vokabular ihrer Facette', () => {
    const fehler: string[] = [];
    for (const p of profile) {
      for (const a of p.aussagen) {
        const f = facetten.get(a.facette);
        if (a.quelle !== 'fmt2.1' || f?.werttyp !== 'code' || f.vokabular?.quelle !== 'vocab') continue;
        if (!werteVon(f.vokabular.schema, f.vokabular.gruppe).has(a.wert)) fehler.push(`${p.kennung}: ${a.facette}=${a.wert}`);
      }
    }
    expect(fehler).toEqual([]);
  });

  it('kein DQR an Methoden (Konstruktfehler behoben)', () => {
    const bausteine = profile.map((p) => projiziere21(p));
    expect(bausteine.filter((b: any) => 'dqr' in b).map((b: any) => b.kennung)).toEqual([]);
    expect(profile.flatMap((p) => p.aussagen).filter((a: any) => a.facette === 'context.qualification_level')).toEqual([]);
  });

  it('Vorschläge aus FMT 3 wirken nicht auf die Projektion', () => {
    for (const p of profile) {
      const ohneVorschlaege = { ...p, aussagen: p.aussagen.filter((a: any) => a.stand === 'aktiv') };
      expect(projiziere21(ohneVorschlaege)).toEqual(projiziere21(p));
    }
  });

  it('jedes Profil weist seine Herkunft aus FMT 2.1 und FMT 3 aus', () => {
    // Neuaufnahmen (provenienz.neu_4_1) haben keine Herkunft aus FMT 2.1 und FMT 3.
    const alt = profile.filter((p) => !NEUAUFNAHMEN.has(p.kennung));
    expect(alt.filter((p) => !p.provenienz?.fmt21?.datei).map((p) => p.kennung)).toEqual([]);
    const ohneSuchkern = alt.filter((p) => !(p.provenienz?.fmt3 || []).length).map((p) => p.kennung);
    expect(ohneSuchkern).toEqual([]);
  });
});
