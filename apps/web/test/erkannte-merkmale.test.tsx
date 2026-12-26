import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createMatcher, createValidator, mitTextsignalen, planeAblauf, type MatchRequest } from '@fmt/core';
import { loadFmtData } from '@fmt/core/load-data';
import { ErkannteMerkmale } from '../src/components/baukasten/ErkannteMerkmale.js';
import { erkannteMerkmale, type LeseStand } from '../src/planner/erkannt.js';

const data = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const blocks = new Map(data.bausteine.map((b) => [b.kennung, b]));
const matcher = createMatcher(data, createValidator(data));
const labelOf = (s: string, c: string) => {
  const x = data.schemes.find((y) => y.id === s);
  return (x?.werte ?? x?.gruppen?.flatMap((g) => g.werte) ?? []).find((w) => w.id === c)?.label ?? c;
};
const TEXT = 'Chemie, Klasse 8, 45 Minuten: Die Schüler untersuchen im Versuch, warum Eisen rostet.';
const LESUNG = {
  modell: 'GeistBERT (fp16)',
  schwelle: 0.5,
  merkmale: {
    ausgangspunkt: { wert: 'sachfrage', p: 0.91 },
    arbeitsgegenstand: { wert: 'versuch', p: 0.97 },
    hauptarbeitsform: { wert: 'experimentieren', p: 0.88 },
    sozialform: { wert: 'partner', p: 0.41 },
    handlung: { wert: 'act.explain', p: 0.7 },
    vorwissen: { wert: 'keine-angabe', p: 0.9 },
    ansatz: { wert: 'forschend', p: 0.3, werte: [] },
    kette: { wert: 'experiment', p: 0.8 }
  }
};

function lies(gewaehlt: Partial<MatchRequest> = {}, stand: Partial<LeseStand> = { lesung: LESUNG }, imAblauf?: Set<string>) {
  const anfrage = { text: TEXT, ...gewaehlt } as MatchRequest;
  const felder = stand.lesung
    ? Object.fromEntries(['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'handlung'].map((f) => [f, LESUNG.merkmale[f as 'handlung'].wert]))
    : {};
  const r = planeAblauf(matcher, mitTextsignalen(anfrage, { text: TEXT, felder }, matcher.lesen(TEXT).kriterien)).ergebnis;
  return erkannteMerkmale(r, { gewaehlt: anfrage as never, ...stand }, labelOf, data.ketten, blocks, imAblauf ?? new Set(r.modus === 'ablauf' ? r.schritte?.map((s) => s.baustein) : []));
}
const zeile = (e: ReturnType<typeof lies>, feld: string) => e.merkmale.find((m) => m.feld === feld)!;

describe('Warum dieser Vorschlag?', () => {
  afterEach(cleanup);

  it('nennt den Ablauf mit den tragenden Werten und je Merkmal Wert und Herkunft', () => {
    const e = lies();
    expect(e.ablauf?.label).toContain('Experimentieren');
    expect(e.ablauf?.grund).toContain('tragend');
    expect(e.merkmale).toHaveLength(9);
    expect(zeile(e, 'arbeitsgegenstand')).toMatchObject({ wert: labelOf('arbeitsgegenstand', 'versuch'), herkunft: 'lokales Modell, 97 %' });
    // The reader's learning action goes before the one the text names.
    expect(zeile(e, 'handlung').herkunft).toBe('lokales Modell, 70 %');
  });

  it('zeigt Lernmerkmale nur, wenn sie angegeben oder gelesen sind', () => {
    const e = lies({ lernprozess: 'urteilen' }, { lesung: LESUNG, ki: { verfahren: 'debatte' } });
    expect(e.merkmale).toHaveLength(10);
    expect(zeile(e, 'lernprozess')).toMatchObject({ titel: 'Art des Lernens', wert: labelOf('lernprozess', 'urteilen'), herkunft: 'von dir gewählt' });
    const mitKi = lies({ verfahren: 'debatte' }, { lesung: LESUNG, gewaehlt: {}, ki: { verfahren: 'debatte' } });
    expect(zeile(mitKi, 'verfahren')).toMatchObject({ wert: labelOf('verfahren', 'debatte'), herkunft: 'Sprachmodell' });
  });

  it('zeigt unsichere Lesungen als nicht verwendet', () => {
    expect(zeile(lies(), 'sozialform')).toMatchObject({ wert: null, herkunft: 'zu unsicher, nicht verwendet', nebenbei: expect.stringContaining('41 %') });
  });

  it('sagt, dass eine unsichere Lesung anteilig zählt, wenn die Wahrscheinlichkeiten in die Wahl eingehen', () => {
    const verteilung = { sozialform: { partner: 0.41, plenum: 0.35 } };
    const r = planeAblauf(matcher, mitTextsignalen({ text: TEXT } as MatchRequest, { text: TEXT, felder: { arbeitsgegenstand: 'versuch', hauptarbeitsform: 'experimentieren', ausgangspunkt: 'sachfrage' }, merkmalsverteilung: verteilung }, matcher.lesen(TEXT).kriterien)).ergebnis;
    const e = erkannteMerkmale(r, { gewaehlt: { text: TEXT }, lesung: LESUNG }, labelOf, data.ketten, blocks, new Set());
    expect(e.merkmale.find((m) => m.feld === 'sozialform')).toMatchObject({ wert: null, herkunft: 'unsicher, zählt nur anteilig' });
  });

  it('die eigene Auswahl geht vor, die abweichende Lesung bleibt sichtbar', () => {
    expect(zeile(lies({ arbeitsgegenstand: 'quelle-daten' }), 'arbeitsgegenstand')).toMatchObject({
      wert: labelOf('arbeitsgegenstand', 'quelle-daten'),
      herkunft: 'von dir gewählt',
      nebenbei: expect.stringContaining('97 %')
    });
    expect(lies({ zieltyp: 'konzeptaufbau' }).ablauf?.grund).toBe('Von dir gewählt.');
  });

  it('nennt Werte des Sprachmodells als solche', () => {
    const e = lies({}, { lesung: LESUNG, ki: { hauptarbeitsform: 'experimentieren' } });
    expect(zeile(e, 'hauptarbeitsform').herkunft).toBe('Sprachmodell');
  });

  it('trennt, was das Modell sonst liest, und stellt seinen eigenen Ablauf voran', () => {
    const { weitere } = lies();
    expect(weitere.map((w) => w.feld)).toEqual(['kette', 'vorwissen', 'ansatz']);
    expect(weitere[1].wert).toBe('keine Angabe');
    expect(weitere[2].sicher).toBe(false);
  });

  it('nennt eine abweichende direkte Schätzung des Modells als Kontrolle, eine gleiche nicht', () => {
    expect(lies().ablauf?.kontrolle).toBeUndefined();
    expect(lies({ zieltyp: 'konzeptaufbau' }).ablauf?.kontrolle).toMatch(/Experimentieren.*80 %.*entscheidet nicht mit/);
  });

  it('begründet Ansatz und jede Methode aus der Rangfolge des Kerns', () => {
    const e = lies();
    expect(e.ansatz).toContain('nur aus dem Text vermutet');
    expect(e.schritte.length).toBeGreaterThan(3);
    for (const s of e.schritte.filter((x) => x.begruendung)) {
      expect(s.ersetzt).toBe(false);
      expect(s.begruendung!.dafuer.length).toBeGreaterThan(0);
      expect(s.begruendung!.platz).toBeGreaterThan(0);
      expect(s.begruendung!.davor.every((d) => d.grund)).toBe(true);
    }
    expect(lies({ ansatz: ['forschend'] }).ansatz).toContain('von dir gewählt');
  });

  it('eine danach getauschte Methode ist als ersetzt gekennzeichnet', () => {
    expect(lies({}, { lesung: LESUNG }, new Set()).schritte.every((s) => s.ersetzt || !s.methode)).toBe(true);
  });

  it('ohne Modell bleiben Text und Regeln', () => {
    const e = lies({}, {});
    expect(e.modell).toBeUndefined();
    expect(e.weitere).toEqual([]);
    expect(e.ablauf?.grund).not.toBe('');
    expect(zeile(e, 'handlung').herkunft).toBe('aus dem Text: „untersuchen“');
  });

  it('ist zugeklappt und zeigt die Tabelle beim Aufklappen', () => {
    render(<ErkannteMerkmale erkannt={lies()} />);
    expect(screen.getByText('Warum dieser Vorschlag?').closest('details')!.open).toBe(false);
    expect(screen.queryByRole('table', { hidden: true })).toBeNull();
    fireEvent.click(screen.getByText('Warum dieser Vorschlag?'));
    expect(screen.getByRole('table', { name: 'Merkmale für die Wahl des Ablaufs', hidden: true })).toBeTruthy();
  });
});
