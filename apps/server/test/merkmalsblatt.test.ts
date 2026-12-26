import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogStore } from '../src/catalog-store.js';
import { MERKMALSBLATT_FELDER, merkmalsblatt, merkmalsblattText } from '../src/merkmalsblatt.js';
import { buildTranslateBriefing } from '../src/llm/briefings.js';

/** Merkmalsblatt (2026-12-26): alle Werte, die ein Sprachmodell für Kettenwahl und Ansatz lesen soll, mit Erklärung. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const store = loadCatalogStore(path.join(ROOT, 'dist-data'));

describe('Merkmalsblatt', () => {
  const blatt = merkmalsblatt(store);

  it('nennt die neun Merkmale der Ablaufwahl, den didaktischen Ansatz und die direkte Kettennennung', () => {
    expect(blatt.merkmale.map((m) => m.feld)).toEqual([
      'ausgangspunkt',
      'arbeitsgegenstand',
      'hauptarbeitsform',
      'stundenprodukt',
      'stundenfunktion',
      'sozialform',
      'vorlauf',
      'zielart',
      'handlung',
      'ansatzfamilie',
      'kettennennung'
    ]);
    expect(blatt.merkmale.map((m) => m.feld)).toEqual([...MERKMALSBLATT_FELDER]);
    expect(blatt.merkmale.filter((m) => m.hoechstens > 1).map((m) => m.feld)).toEqual(['ansatzfamilie', 'kettennennung']);
  });

  it('enthält genau die Werte, die die Anfrage nimmt, jeden mit Bezeichnung und Erklärung', () => {
    const felder = new Map(store.matcher.felder().map((f) => [f.feld, f.werte?.map((w) => w.code)]));
    for (const m of blatt.merkmale) {
      const codes = m.werte.map((w) => w.code);
      for (const c of codes) expect(store.matcher.pruefeFeld(m.feld, c), `${m.feld}: ${c}`).toBeNull();
      // zielart nimmt auch alte Codes, handlung jede Lernhandlung des Katalogs: hier zählt nur, dass jeder Blattwert gilt.
      if (m.feld !== 'handlung' && m.feld !== 'zielart') expect(codes.sort(), m.feld).toEqual([...(felder.get(m.feld) ?? [])].sort());
      for (const w of m.werte) expect(w.label && w.definition, `${m.feld}: ${w.code}`).toBeTruthy();
      expect(m.frage, m.feld).toMatch(/\?$/);
    }
  });

  it('erklärt jede Kette mit ihrer Schrittfolge', () => {
    const ketten = blatt.merkmale.find((x) => x.feld === 'kettennennung')!.werte;
    for (const k of store.bundle.ketten) expect(ketten.find((w) => w.code === k.id)?.definition, k.id).toBe(`${k.schritte.map((s) => s.label).join(' → ')}.`);
  });

  it('sagt nichts über den Umbau der Daten', () => {
    expect(JSON.stringify(blatt)).not.toMatch(/Kettenfix|kettenwerte\.json|Fassung \d/);
  });

  it('steht als Text im Auftrag an das Sprachmodell, im Server wie direkt aus dem Browser', () => {
    const text = merkmalsblattText(store);
    for (const m of blatt.merkmale) {
      expect(text).toContain(`"${m.feld}"`);
      for (const w of m.werte) expect(text).toContain(w.code);
    }
    const { systemPrompt } = buildTranslateBriefing(store, 'Geschichte Klasse 9, 90 Minuten').llmBriefing;
    expect(systemPrompt).toContain(text);
  });
});
