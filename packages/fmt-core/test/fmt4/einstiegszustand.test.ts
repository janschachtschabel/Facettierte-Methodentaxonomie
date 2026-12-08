import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../../src/load-data.js';
import { createMatcher, createValidator } from '../../src/index.js';
import type { AblaufMatchResult, EinsatzNode, MatchResult } from '../../src/types.js';
import { THEMEN, szenarioText } from '../golden-szenarien.js';

/**
 * Decision 2 (Jan, 2026-12-07): states that an opening (Einstieg) delivers do not fulfil practice or application steps;
 * this holds generally, without a change of data.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const M = createMatcher(D, createValidator(D));
const byId = new Map(D.bausteine.map((b) => [b.kennung, b]));
const implies = new Map(
  (D.schemes.find((s) => s.id === 'lernzustand')!.werte || []).map((w) => [w.id, w.impliziert || []] as const)
);
const closure = (states: string[], into = new Set<string>()) => {
  const stack = [...states];
  while (stack.length) {
    const s = stack.pop()!;
    if (into.has(s)) continue;
    into.add(s);
    (implies.get(s) || []).forEach((x) => stack.push(x));
  }
  return into;
};
const PRAXIS = ['konsolidierung', 'anwendung'];
/** Steps of practice or application: main or securing steps whose first function is konsolidierung or anwendung. */
const uebungsschritt = (st: { rolle?: string; funktion: string[] }) => st.rolle !== 'rand' && PRAXIS.includes(st.funktion[0]);
/** States that a practice or application step of any chain has as its target. */
const UEBUNGSZUSTAENDE = new Set(D.ketten.flatMap((k) => k.schritte.filter(uebungsschritt).map((st) => st.ziel)));

/**
 * Practice steps of a plan whose target or whose method's preconditions only hold because an opening delivered a
 * practice state.
 */
function nurDurchEinstieg(r: MatchResult): string[] {
  if (r.modus !== 'ablauf' || !r.arrangement || !r.kette) return [];
  const kette = D.ketten.find((k) => k.id === r.kette!.id)!;
  const ersterHaupt = kette.schritte.findIndex((st) => st.rolle !== 'rand');
  const einstieg = new Set(kette.schritte.slice(0, ersterHaupt < 0 ? 0 : ersterHaupt).map((st) => st.id));
  const top = r.arrangement.ablauf.typ === 'Sequenz' ? r.arrangement.ablauf.teile : [r.arrangement.ablauf];
  const ohne = new Set<string>(r.arrangement.kontext?.vorhanden || []);
  const befunde: string[] = [];
  for (const n of top.filter((x): x is EinsatzNode => x.typ === 'Einsatz')) {
    const b = byId.get(n.baustein)!;
    const st = kette.schritte.find((x) => x.id === n.kettenschritt);
    const fehlt = (b.vorbedingung || []).filter((z) => !ohne.has(z));
    const liefert = n.kettenschritt && einstieg.has(n.kettenschritt)
      ? (b.nachbedingung || []).filter((z) => !UEBUNGSZUSTAENDE.has(z))
      : b.nachbedingung || [];
    closure(liefert, ohne);
    if (st && uebungsschritt(st) && (fehlt.length || !ohne.has(st.ziel))) {
      befunde.push(`${st.id} ${n.baustein}: ${fehlt.length ? `Vorbedingung ${fehlt.join(', ')}` : `Ziel ${st.ziel}`}`);
    }
  }
  return befunde;
}

describe('Entscheidung 2: Einstiegszustände erfüllen keine Übungs- oder Anwendungsschritte', () => {
  it('Sport ohne Bewegungsraum: t2 und t3 bleiben offen', () => {
    const r = M.zuordnen({
      text: 'Sport Klasse 8, Ausdauerlauf, 45 Minuten',
      fachbereich: 'sport',
      raum: 'klassenraum',
      raumBietet: [],
      zielart: 'kondition'
    }) as AblaufMatchResult;
    expect((r.offenGruende || []).map((g) => g.schritt)).toEqual(expect.arrayContaining(['t2', 't3']));
    expect(nurDurchEinstieg(r)).toEqual([]);
  });

  it('Vorwissenszustände eines Einstiegs bleiben wirksam', () => {
    expect(UEBUNGSZUSTAENDE.has('vorwissen-aktiviert')).toBe(false);
    expect(UEBUNGSZUSTAENDE.has('fehlvorstellungen-sichtbar')).toBe(false);
    expect(UEBUNGSZUSTAENDE.has('problem-erschlossen')).toBe(false);
    expect(UEBUNGSZUSTAENDE.has('erstwissen-ungesichert')).toBe(false);
    expect([...UEBUNGSZUSTAENDE].sort()).toEqual(['leistung-trainiert', 'loesungsversuche', 'prozedur-gelaeufig', 'transfer-gezeigt', 'wissen-konsolidiert']);
  });

  it('kein Übungsschritt der Golden-Szenarien ist allein durch einen Einstieg erfüllt', { timeout: 60000 }, () => {
    const befunde: string[] = [];
    for (const zeit of [45, 90]) {
      for (const [f, t] of THEMEN) {
        const text = szenarioText(f, t, zeit);
        const u = nurDurchEinstieg(M.zuordnen({ text }));
        if (u.length) befunde.push(`${text}: ${u.join('; ')}`);
      }
    }
    expect(befunde).toEqual([]);
  });
});

describe('Entscheidung 2 im öffentlichen Validator', () => {
  const V = createValidator(D);
  const arrangement = (teile: EinsatzNode[]) => ({
    typ: 'Arrangement' as const,
    name: 'fremd',
    reichweite: 'r3',
    zieltyp: 'problemloesen',
    ablauf: { typ: 'Sequenz' as const, teile }
  });

  it('nennt den Einstieg als Grund, wenn eine Vorbedingung nur deshalb fehlt', () => {
    // Bisoziation in the opening q1 delivers loesungsversuche, which the Mathekonferenz on q2 needs.
    const r = V.validate(
      arrangement([
        { typ: 'Einsatz', baustein: 'bisoziation', kettenschritt: 'q1' },
        { typ: 'Einsatz', baustein: 'mathekonferenz', kettenschritt: 'q2' }
      ])
    );
    const r03 = r.meldungen.filter((m) => m.regel === 'R-03');
    expect(r03).toHaveLength(1);
    expect(r03[0].meldung).toMatch(/loesungsversuche/);
    expect(r03[0].meldung).toMatch(/liefert nur ein Einstieg; Einstiege zählen nicht für Übungszustände/);
  });

  it('nennt keinen Einstieg, wenn kein Einstieg den Zustand geliefert hätte', () => {
    const r = V.validate(arrangement([{ typ: 'Einsatz', baustein: 'mathekonferenz', kettenschritt: 'q2' }]));
    const r03 = r.meldungen.filter((m) => m.regel === 'R-03');
    expect(r03).toHaveLength(1);
    expect(r03[0].meldung).not.toMatch(/Einstieg/);
  });
});
