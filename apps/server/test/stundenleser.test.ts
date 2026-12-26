import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  STUNDENLESER_ANFRAGEFELDER,
  STUNDENLESER_FELDER,
  felderAusLesung,
  lesungAusAusgaben,
  ladeStundenleser,
  ladeStundenleserHerunter,
  stundenleserDateien,
  stundenleserEinstellung,
  stundenleserVollstaendig,
  type StundenleserKoepfe
} from '../src/embeddings/stundenleser.js';

const KOEPFE: StundenleserKoepfe = {
  ziele: ['ausgangspunkt', 'sozialform', 'handlung'],
  klassen: { ausgangspunkt: ['koennen', 'sachfrage'], sozialform: ['plenum', 'partner', 'einzeln'], handlung: ['act.explain', 'act.create'] },
  max_len: 384
};

describe('Stundenleser (lokaler Merkmalsleser, Kettenfix 2026-12-17)', () => {
  it('liest je Kopf den wahrscheinlichsten Wert mit seiner Wahrscheinlichkeit', () => {
    const l = lesungAusAusgaben(KOEPFE, {
      ausgangspunkt: Float32Array.from([0.2, 0.8]),
      sozialform: Float32Array.from([0.1, 0.3, 0.6]),
      handlung: Float32Array.from([0.55, 0.45])
    });
    expect(l.ausgangspunkt).toMatchObject({ wert: 'sachfrage', p: expect.closeTo(0.8, 5) });
    expect(l.sozialform.wert).toBe('einzeln');
    expect(l.handlung.wert).toBe('act.explain');
  });

  it('ein Kopf mit mehreren Werten nennt alle ab 0,5, der stärkste zuerst', () => {
    const koepfe: StundenleserKoepfe = { ziele: ['weltbezug', 'ansatz'], klassen: { weltbezug: ['andere', 'gegenstand', 'selbst'], ansatz: ['forschend', 'offen'] }, mehrfach: ['weltbezug', 'ansatz'], max_len: 384 };
    const l = lesungAusAusgaben(koepfe, { weltbezug: Float32Array.from([0.625, 0.875, 0.25]), ansatz: Float32Array.from([0.25, 0.125]) });
    expect(l.weltbezug).toEqual({ wert: 'gegenstand', p: 0.875, werte: ['gegenstand', 'andere'], verteilung: { andere: 0.625, gegenstand: 0.875, selbst: 0.25 } });
    // „Keiner davon“ ist eine Aussage: kein Wert, der ein Feld füllen könnte.
    expect(l.ansatz).toEqual({ wert: 'forschend', p: 0.25, werte: [], verteilung: { forschend: 0.25, offen: 0.125 } });
    expect(felderAusLesung(l, {}, 0.5, ['weltbezug', 'ansatz'])).toEqual({ weltbezug: ['gegenstand', 'andere'] });
    expect(felderAusLesung(l, {}, 0.1, ['ansatz'])).toEqual({});
    expect(felderAusLesung(l, { weltbezug: ['selbst'] }, 0.5, ['weltbezug'])).toEqual({});
    expect(felderAusLesung(l, { weltbezug: [] }, 0.5, ['weltbezug'])).toEqual({ weltbezug: ['gegenstand', 'andere'] });
  });

  it('Köpfe mit einem Wert nennen dazu die Verteilung ab einem Prozent', () => {
    const l = lesungAusAusgaben({ ziele: ['vorlauf'], klassen: { vorlauf: ['x', 'y', 'z'] }, max_len: 8 }, { vorlauf: new Float32Array([0.25, 0.745, 0.005]) });
    expect(l.vorlauf.wert).toBe('y');
    expect(Object.keys(l.vorlauf.verteilung ?? {})).toEqual(['x', 'y']);
  });

  it('die Angabe „keine-angabe“ füllt kein Feld', () => {
    expect(felderAusLesung({ vorwissen: { wert: 'keine-angabe', p: 0.99 } }, {}, 0.5, ['vorwissen'])).toEqual({});
  });

  it('ein Kopf ohne Ausgabe fehlt in der Lesung', () => {
    const l = lesungAusAusgaben(KOEPFE, { ausgangspunkt: Float32Array.from([0.9, 0.1]) });
    expect(Object.keys(l)).toEqual(['ausgangspunkt']);
  });

  it('füllt nur Stundenmerkmale über der Schwelle und nie gesetzte Felder', () => {
    const lesung = { ausgangspunkt: { wert: 'sachfrage', p: 0.8 }, sozialform: { wert: 'einzeln', p: 0.3 }, handlung: { wert: 'act.create', p: 0.9 } };
    expect(felderAusLesung(lesung, {}, 0.5)).toEqual({ ausgangspunkt: 'sachfrage' });
    expect(felderAusLesung(lesung, { ausgangspunkt: 'koennen' }, 0.5)).toEqual({});
    expect(felderAusLesung(lesung, {}, 0.2)).toEqual({ ausgangspunkt: 'sachfrage', sozialform: 'einzeln' });
    expect(felderAusLesung(lesung, {}, 0.5, STUNDENLESER_ANFRAGEFELDER)).toEqual({ ausgangspunkt: 'sachfrage', handlung: 'act.create' });
  });

  it('kennt genau die sieben Stundenmerkmale der Kettenwahl', () => {
    expect(STUNDENLESER_FELDER).toEqual(['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform', 'vorlauf']);
  });

  it('Einstellung: Standardordner neben dist-data, "none" schaltet ab, int8 wählbar', () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-'));
    expect(stundenleserEinstellung(path.join(d, 'dist-data'), {}).dir).toBe(path.join(d, 'models', 'stundenleser'));
    expect(stundenleserEinstellung(d, { FMT_STUNDENLESER_DIR: 'none' }).dir).toBeNull();
    expect(stundenleserEinstellung(d, { FMT_STUNDENLESER_DTYPE: 'int8' }).variante).toBe('int8');
    expect(stundenleserEinstellung(d, {}).variante).toBe('fp32');
    expect(stundenleserEinstellung(d, { FMT_STUNDENLESER_DTYPE: 'fp16' }).variante).toBe('fp16');
    expect(stundenleserDateien('fp16')).toContain('model.fp16.onnx');
  });

  it('ein Modell zum Herunterladen bekommt je Repository und Fassung einen eigenen Ordner', () => {
    // Sonst bliebe nach einem Modellwechsel koepfe.json des alten Modells im Volume liegen und würde weiterbenutzt.
    const o = (env: NodeJS.ProcessEnv) => path.relative(path.join('/a', 'models', 'stundenleser'), stundenleserEinstellung(path.join('/a', 'dist-data'), env).dir!);
    expect(o({ FMT_STUNDENLESER_REPO: 'jan/leser-neu', FMT_STUNDENLESER_REVISION: '07f51d03501a1fe4' })).toBe('leser-neu-07f51d03');
    expect(o({ FMT_STUNDENLESER_REPO: 'jan/leser-neu' })).toBe('leser-neu-main');
    expect(stundenleserEinstellung('/a/dist-data', { FMT_STUNDENLESER_REPO: 'jan/x', FMT_STUNDENLESER_DIR: '/eigener' }).dir).toBe('/eigener');
  });
});

describe('Stundenleser herunterladen', () => {
  const antwort = (inhalt: string) => ({ ok: true, status: 200, arrayBuffer: async () => new TextEncoder().encode(inhalt).buffer });

  it('lädt die fehlenden Dateien der Variante aus dem genannten Repository, mit Token', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-dl-'));
    const aufrufe: Array<[string, Record<string, string> | undefined]> = [];
    const abruf = async (url: string, init?: { headers?: Record<string, string> }) => (aufrufe.push([url, init?.headers]), antwort('x'.repeat(100)));
    await ladeStundenleserHerunter(dir, 'fp32', { modelId: 'jan/stundenleser', token: 'geheim', abruf });
    expect(aufrufe.map(([u]) => u)).toEqual([
      'https://huggingface.co/jan/stundenleser/resolve/main/tokenizer.json',
      'https://huggingface.co/jan/stundenleser/resolve/main/koepfe.json',
      'https://huggingface.co/jan/stundenleser/resolve/main/model.onnx'
    ]);
    expect(aufrufe[0][1]).toEqual({ Authorization: 'Bearer geheim' });
    expect(stundenleserVollstaendig(dir, 'fp32')).toBe(true);
    expect(stundenleserVollstaendig(dir, 'int8')).toBe(false);
  });

  it('meldet im Protokoll, warum der Download scheitert, statt still ohne Leser zu laufen', async () => {
    const zeilen: string[] = [];
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-'));
    const leser = await ladeStundenleser(d, { FMT_STUNDENLESER_DIR: path.join(d, 'm'), FMT_STUNDENLESER_REPO: 'x/y' }, (z) => zeilen.push(z), async () => ({ ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) }));
    expect(leser).toBeNull();
    expect(zeilen.at(-1)).toMatch(/^Stundenleser nicht geladen .*HTTP 404/);
  });

  it('Einstellung: Download nur mit Repository', () => {
    expect(stundenleserEinstellung('/x/dist-data', {}).repo).toBeUndefined();
    const e = stundenleserEinstellung('/x/dist-data', { FMT_STUNDENLESER_REPO: 'jan/stundenleser', HF_TOKEN: 't' });
    expect(e.repo).toBe('jan/stundenleser');
    expect(e.token).toBe('t');
  });
});
