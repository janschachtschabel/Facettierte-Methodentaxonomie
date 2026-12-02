import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fmt3 } from '../../src/index.js';

// Hinweise an KI-Clients für FMT 3.0 (D6, D9): Inhalt und Sprachregeln aus ui_texte_3.0.json.

const HIER = path.dirname(fileURLToPath(import.meta.url));
const UI = JSON.parse(fs.readFileSync(path.resolve(HIER, '..', '..', '..', '..', 'data', 'fmt3', 'regeln', 'ui_texte_3.0.json'), 'utf8')) as {
  verbotene_wendungen: string[];
  erlaubte_ausnahmen: string[];
  nicht_gestuetzt_verboten: string[];
};

describe('FMT3_KI_HINWEISE', () => {
  const alle = fmt3.FMT3_KI_HINWEISE;
  const ganz = alle.join('\n');

  it('ist eine Liste von Sätzen aus Regeln und der Aufzählung des zu Vermeidenden', () => {
    expect(alle).toEqual([...fmt3.FMT3_KI_REGELN, ...fmt3.FMT3_KI_ZU_VERMEIDEN]);
    expect(fmt3.FMT3_KI_REGELN.length).toBeGreaterThanOrEqual(7);
  });

  it('nennt alle verlangten Punkte', () => {
    expect(ganz).toMatch(/Nur Einträge der Klasse „gestützt“/);
    for (const k of ['„zu klären“', '„Idee“', '„Konflikt“']) expect(ganz).toContain(k);
    for (const w of ['„passt“', '„geeignet“', '„empfohlen“']) expect(ganz).toContain(w);
    expect(ganz).toContain('Keine Aussage über Lernwirksamkeit.');
    expect(ganz).toMatch(/Lernhandlung.*frag/i);
    expect(ganz).toMatch(/einzelne Lernende/);
    expect(ganz).toMatch(/Anzahl/);
    expect(ganz).toMatch(/ungeprüft/);
    expect(ganz).toMatch(/Zusagegrenzen/);
  });

  it('die Aufzählung des zu Vermeidenden nennt alle verbotenen Wendungen und die Wörter, die nur „gestützt“ tragen darf', () => {
    const vermeiden = fmt3.FMT3_KI_ZU_VERMEIDEN.join('\n');
    for (const w of [...UI.verbotene_wendungen, ...UI.nicht_gestuetzt_verboten]) expect(vermeiden, w).toContain(`„${w}“`);
  });

  it('die übrigen Sätze enthalten keine verbotene Wendung und kein Passungswort (außer den erlaubten Ausnahmen)', () => {
    const verboten = [...UI.verbotene_wendungen, ...UI.nicht_gestuetzt_verboten];
    for (const satz of fmt3.FMT3_KI_REGELN) {
      let rest = satz;
      for (const a of UI.erlaubte_ausnahmen) rest = rest.split(a).join('');
      const klein = rest.toLowerCase();
      for (const w of verboten) expect(klein.includes(w.toLowerCase()), `„${w}“ in: ${satz}`).toBe(false);
    }
  });

  it('der Hinweis zur Ablaufvorlage nennt Regel K9 und fmt3_search', () => {
    expect(fmt3.FMT3_ABLAUF_HINWEIS).toMatch(/ungeprüfte Ablaufvorlage/);
    expect(fmt3.FMT3_ABLAUF_HINWEIS).toMatch(/K9/);
    expect(fmt3.FMT3_ABLAUF_HINWEIS).toMatch(/fmt3_search/);
  });
});
