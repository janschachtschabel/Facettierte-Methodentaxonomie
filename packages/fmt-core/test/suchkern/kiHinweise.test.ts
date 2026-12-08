import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { suchkern } from '../../src/index.js';

// Hinweise an KI-Clients für FMT 3.0 (D6, D9): Inhalt und Sprachregeln aus ui_texte_3.1.json.

const HIER = path.dirname(fileURLToPath(import.meta.url));
const UI = JSON.parse(fs.readFileSync(path.resolve(HIER, '..', '..', '..', '..', 'data', 'fmt4', 'regeln', 'texte.json'), 'utf8')) as {
  verbotene_wendungen: string[];
  erlaubte_ausnahmen: string[];
  nicht_gestuetzt_verboten: string[];
};

describe('suchkernKiHinweise', () => {
  // Stand heute: keine geprüfte Aussage, daher mit dem Satz „alles ungeprüft“.
  const alle = suchkern.suchkernKiHinweise(true);
  const ganz = alle.join('\n');

  it('ist eine Liste von Sätzen aus Regeln und der Aufzählung des zu Vermeidenden', () => {
    expect(alle).toEqual([...suchkern.suchkernKiRegeln(true), ...suchkern.SUCHKERN_KI_ZU_VERMEIDEN]);
    expect(suchkern.suchkernKiRegeln(true).length).toBeGreaterThanOrEqual(7);
  });

  it('der Satz „alle Katalogangaben ungeprüft“ steht nur, solange er stimmt (K6)', () => {
    expect(alle).toContain(suchkern.SUCHKERN_KI_UNGEPRUEFT);
    const teils = suchkern.suchkernKiHinweise(false);
    expect(teils).not.toContain(suchkern.SUCHKERN_KI_UNGEPRUEFT);
    expect(teils.join('\n')).not.toMatch(/Alle Katalogangaben sind derzeit ungeprüft/);
    expect(teils).toContain(suchkern.SUCHKERN_KI_TEILWEISE_GEPRUEFT);
    expect(teils.length).toBe(alle.length);
  });

  it('katalogAlleUngeprueft und methodeAlleUngeprueft leiten den Prüfstand aus den Daten ab', () => {
    const m = {
      kennung: 'x',
      merkmale: [{ review: 'unreviewed', status: 'migriert' }],
      evidenz: [{ review: 'unreviewed' }],
      operativ: []
    } as unknown as suchkern.Methode3;
    expect(suchkern.methodeAlleUngeprueft(m)).toBe(true);
    const geprueft = { ...m, merkmale: [{ review: 'reviewed', status: 'migriert' }] } as unknown as suchkern.Methode3;
    expect(suchkern.methodeAlleUngeprueft(geprueft)).toBe(false);
    // Ein Vorschlag bleibt ungeprüft, auch wenn review gesetzt wäre.
    const vorschlag = { ...m, merkmale: [{ review: 'reviewed', status: 'vorschlag' }] } as unknown as suchkern.Methode3;
    expect(suchkern.methodeAlleUngeprueft(vorschlag)).toBe(true);
    const kur = { katalogrevision: 1, assertions: [{ scope: { variant_ref: 'x:a' }, attribute_id: 'F03', value: 1, review: { status: 'reviewed' } }] };
    expect(suchkern.methodeAlleUngeprueft(m, kur)).toBe(false);
    expect(suchkern.methodeAlleUngeprueft({ ...m, kennung: 'y' } as suchkern.Methode3, kur)).toBe(true);
    expect(suchkern.katalogAlleUngeprueft({ methoden: [m] })).toBe(true);
    expect(suchkern.katalogAlleUngeprueft({ methoden: [m, geprueft] })).toBe(false);
    expect(suchkern.katalogAlleUngeprueft({ methoden: [m], kuratiert: kur })).toBe(false);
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
    const vermeiden = suchkern.SUCHKERN_KI_ZU_VERMEIDEN.join('\n');
    for (const w of [...UI.verbotene_wendungen, ...UI.nicht_gestuetzt_verboten]) expect(vermeiden, w).toContain(`„${w}“`);
  });

  it('die übrigen Sätze enthalten keine verbotene Wendung und kein Passungswort (außer den erlaubten Ausnahmen)', () => {
    const verboten = [...UI.verbotene_wendungen, ...UI.nicht_gestuetzt_verboten];
    for (const satz of [...suchkern.suchkernKiRegeln(true), suchkern.SUCHKERN_KI_TEILWEISE_GEPRUEFT]) {
      let rest = satz;
      for (const a of UI.erlaubte_ausnahmen) rest = rest.split(a).join('');
      const klein = rest.toLowerCase();
      for (const w of verboten) expect(klein.includes(w.toLowerCase()), `„${w}“ in: ${satz}`).toBe(false);
    }
  });

  it('der Hinweis zur Ablaufvorlage nennt Regel K9 und die Suche nach Lernhandlung', () => {
    expect(suchkern.SUCHKERN_ABLAUF_HINWEIS).toMatch(/ungeprüfte Ablaufvorlage/);
    expect(suchkern.SUCHKERN_ABLAUF_HINWEIS).toMatch(/K9/);
    expect(suchkern.SUCHKERN_ABLAUF_HINWEIS).toMatch(/search_methods mit modus lernhandlung/);
  });
});
