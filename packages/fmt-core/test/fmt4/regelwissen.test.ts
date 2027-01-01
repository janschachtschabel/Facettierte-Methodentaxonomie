/**
 * FMT 4.1 – Regelwissen als Daten.
 *
 * - Das Kontextmalus-Modul nennt keine Methodenkennung; was E3–E8 an Kennungen hing, steht als Facette in den Profilen.
 * - Situationssignale (data/vocab.json, Schema situationssignal) kompilieren, verweisen nur auf bekannte Signale und
 *   lesen den gefalteten Text so, wie die Regeln es verlangen.
 * - Jeder Code der Regelfelder an einer Methode stammt aus seinem Schema.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { compileSituationssignale, type SignalKontext } from '../../src/situationssignale.js';
import { loadFmtData } from '../../src/load-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const lese = compileSituationssignale(D.schemes);
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
const kontext = (text: string, felder: Record<string, unknown> = {}, extra: Partial<SignalKontext> = {}): SignalKontext => ({
  text: fold(text),
  felder,
  bereich: '',
  kettePruefung: false,
  technikNichtGefragt: false,
  schrittWissensart: [],
  ...extra
});
const codes = (id: string) => new Set((D.schemes.find((s) => s.id === id)?.werte || []).map((w) => w.id));

describe('FMT 4.1 Regelwissen', () => {
  it('das Kontextmalus-Modul nennt keine Methodenkennung', () => {
    const quelle = fs.readFileSync(path.join(ROOT, 'packages', 'fmt-core', 'src', 'kontextmalus.ts'), 'utf8');
    const genannt = D.bausteine.map((b) => b.kennung).filter((k) => new RegExp(`['"\`]${k}['"\`]`).test(quelle));
    expect(genannt).toEqual([]);
  });

  it('zuordnung.ts enthält die E8-Kennungslisten nicht mehr', () => {
    const quelle = fs.readFileSync(path.join(ROOT, 'packages', 'fmt-core', 'src', 'zuordnung.ts'), 'utf8');
    for (const k of ['positionslinie', 'egg-race', 'pair-programming', 'live-abstimmung', 'karikatur-bildanalyse', 'supervision-gruppe']) {
      expect(quelle.includes(`'${k}'`), k).toBe(false);
    }
    for (const schalter of ['isSensibleText', 'isHazardChem', 'isKlasse12', 'RUBRIC_FAMILY', 'GALLERY_FAMILY']) expect(quelle.includes(schalter), schalter).toBe(false);
  });

  it('jedes Situationssignal kompiliert und verweist nur auf bekannte Signale', () => {
    expect(() => compileSituationssignale(D.schemes)).not.toThrow();
    const s = lese(kontext(''));
    for (const id of codes('situationssignal')) expect(typeof s.gilt(id)).toBe('boolean');
  });

  it('Regelfelder an Methoden nennen nur Codes ihres Schemas', () => {
    const felder: Array<[keyof (typeof D.bausteine)[number], string]> = [
      ['einsatzposition', 'einsatzposition'],
      ['exposition', 'exposition'],
      ['familie', 'methodenfamilie'],
      ['anlass', 'situationssignal'],
      ['anlassUnpassend', 'situationssignal'],
      ['kanal', 'kanal'],
      ['geraetearbeit', 'geraetearbeit']
    ];
    const fehler: string[] = [];
    for (const b of D.bausteine) {
      for (const [feld, schema] of felder) {
        for (const c of (b[feld] as string[] | undefined) || []) if (!codes(schema).has(c)) fehler.push(`${b.kennung}.${String(feld)}: ${c}`);
      }
    }
    expect(fehler).toEqual([]);
  });

  it('gesperrtBei nennt nur bekannte Signale', () => {
    const signale = codes('situationssignal');
    const fehler = D.schemes
      .flatMap((s) => (s.werte || []).map((w) => ({ s: s.id, w })))
      .flatMap(({ s, w }) => (w.gesperrtBei || []).filter((g) => !signale.has(g)).map((g) => `${s}/${w.id}: ${g}`));
    expect(fehler).toEqual([]);
  });

  it('jede E8-Regel hat ihre Methoden in den Daten', () => {
    const mit = (feld: 'einsatzposition' | 'exposition' | 'familie' | 'anlass' | 'anlassUnpassend' | 'kanal' | 'geraetearbeit', code: string) =>
      D.bausteine.filter((b) => (b[feld] || []).includes(code)).map((b) => b.kennung).sort();
    expect(mit('einsatzposition', 'abschluss')).toEqual(['cool-down-auswertung', 'exit-ticket', 'fuenf-finger-feedback', 'one-minute-paper', 'votum-ei']);
    expect(mit('exposition', 'positionierung')).toEqual(['ampelspiel', 'positionslinie', 'vier-ecken-methode']);
    expect(mit('familie', 'kriterienraster')).toEqual(['kompetenzraster-diagnose', 'kriteriales-rubric', 'selbstevaluation-bogen']);
    expect(mit('anlass', 'theater')).toEqual(['forumtheater', 'jeux-dramatiques', 'standbild', 'stegreiftheater', 'switch-rollentausch', 'szenische-interpretation']);
    expect(mit('geraetearbeit', 'online-werkzeug')).toEqual(['live-abstimmung']);
    expect(D.bausteine.find((b) => b.kennung === 'poster-session')?.mindestKlasse).toBe(11);
  });

  it('Signale lesen Text, Felder und Zustand wie die Regeln', () => {
    expect(lese(kontext('Cybermobbing in Klasse 8')).gilt('sensibel')).toBe(true);
    expect(lese(kontext('Bruchrechnung ohne PC')).gilt('kein-pc')).toBe(true);
    expect(lese(kontext('Bruchrechnung')).gilt('kein-pc')).toBe(false);
    expect(lese(kontext('Python lernen', { raum: 'computerraum' })).gilt('programmieren-im-rechnerraum')).toBe(true);
    expect(lese(kontext('Python lernen ohne Rechner', { raum: 'computerraum' })).gilt('programmieren-im-rechnerraum')).toBe(false);
    expect(lese(kontext('Brainstorming', {})).gilt('kreativ')).toBe(true);
    expect(lese(kontext('', { ansatz: ['kreativ'] })).gilt('kreativ')).toBe(true);
    expect(lese(kontext('', {}, { kettePruefung: true })).gilt('test')).toBe(true);
    expect(lese(kontext('', {}, { technikNichtGefragt: true })).gilt('technik-nicht-gefragt')).toBe(true);
    expect(lese(kontext('Zeichnen und Bildanalyse', {}, { bereich: 'aesthetik' })).gilt('zeichnen-ohne-bewegung')).toBe(true);
    expect(lese(kontext('Zeichnen und Tanz', {}, { bereich: 'aesthetik' })).gilt('zeichnen-ohne-bewegung')).toBe(false);
  });

  it('die Klasse kommt aus den Klassensignalen und nur mit passender Stufe', () => {
    expect(lese(kontext('Mathe Klasse 1', { bildungsstufe: 'primar' })).klasse).toBe(1);
    expect(lese(kontext('2. Klasse Sachunterricht', { bildungsstufe: 'primar' })).klasse).toBe(2);
    expect(lese(kontext('Klasse 6 Englisch', { bildungsstufe: 'sek1' })).klasse).toBe(5);
    expect(lese(kontext('Klasse 1', { bildungsstufe: 'sek1' })).klasse).toBeUndefined();
    expect(lese(kontext('Englisch', { bildungsstufe: 'sek1' })).klasse).toBeUndefined();
  });

  // FMT 4.1, B1: until 4.1 the E8 patterns with umlauts and the code 'keine' never matched.
  it('Muster mit Umlauten greifen im gefalteten Text', () => {
    expect(lese(kontext('Arbeitssicherheit an der Formatkreissäge')).gilt('maschinensicherheit')).toBe(true);
    expect(lese(kontext('Zwei Lernende tragen ein Hörgerät')).gilt('hoerbeeintraechtigung')).toBe(true);
    expect(lese(kontext('Verhütung in Klasse 9')).gilt('sensibel')).toBe(true);
    expect(lese(kontext('Mathe ohne Geräte')).gilt('kein-pc')).toBe(true);
    expect(lese(kontext('Kochen in der Lehrküche')).gilt('praxis-handwerk')).toBe(true);
    expect(lese(kontext('Bruchrechnung')).gilt('maschinensicherheit')).toBe(false);
  });

  it('kein-pc folgt dem Feld maxTechnik mit seinem Code', () => {
    expect(lese(kontext('Bruchrechnung', { maxTechnik: 't-keine' })).gilt('kein-pc')).toBe(true);
    expect(lese(kontext('Bruchrechnung', { maxTechnik: 't-einzeln' })).gilt('kein-pc')).toBe(false);
  });

  it('Feldwerte der Situationssignale sind Codes ihres Schemas', () => {
    const felder = (b: Record<string, unknown> | undefined): Array<[string, unknown]> =>
      b ? [...Object.entries((b.feld as Record<string, unknown>) || {}), ...Object.entries((b.nichtFeld as Record<string, unknown>) || {}), ...((b.oder as Record<string, unknown>[]) || []).flatMap(felder)] : [];
    const schemaFuer: Record<string, string> = { maxTechnik: 'technikbedarf', ansatz: 'ansatz', hauptarbeitsform: 'hauptarbeitsform' };
    // Traits without a scheme of their own take their values from data/elementmerkmale.json.
    const merkmale = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'elementmerkmale.json'), 'utf8')).merkmale as { id: string; werte: Record<string, string> }[];
    const werteVon = (feld: string) => (schemaFuer[feld] ? codes(schemaFuer[feld]) : new Set(Object.keys(merkmale.find((m) => m.id === feld)?.werte ?? {})));
    let geprueft = 0;
    for (const w of D.schemes.find((s) => s.id === 'situationssignal')!.werte as unknown as Record<string, unknown>[]) {
      for (const [feld, wert] of felder(w)) {
        if (typeof wert === 'boolean') continue;
        expect(werteVon(feld).size, `${w.id}: Feld ${feld} ohne Werteliste`).toBeGreaterThan(0);
        for (const code of [wert].flat()) expect(werteVon(feld).has(String(code)), `${w.id}: ${feld}=${code}`).toBe(true);
        geprueft++;
      }
    }
    expect(geprueft).toBeGreaterThan(0);
  });
});
