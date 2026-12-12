import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '@fmt/core/load-data';
import { buildE5Index, e5Texte, leseVektordatei, schreibeVektordatei, type TextEncoder } from '../src/embeddings/e5-index.js';
import type { suchkern } from '@fmt/core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const data = loadFmtData(path.join(ROOT, 'data'));
const f3 = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'suchkern.data.json'), 'utf8')) as suchkern.SuchkernData;
/** Same keys as `data`, but the text of one method changed. */
const geaendert = { ...data, bausteine: data.bausteine.map((b) => (b.kennung === 'design-thinking' ? { ...b, name: `${b.name} (geändert)` } : b)) };

// Fake encoder: one dimension per keyword, so similarity is predictable without a model.
const WOERTER = ['diskutier', 'experiment', 'vokabel', 'üben', 'sport'];
const fake = (pruefsumme = 'fake-1'): TextEncoder & { aufrufe: number } => {
  const enc = {
    modelId: 'fake',
    pruefsumme,
    dim: WOERTER.length + 1,
    aufrufe: 0,
    async encode(texts: string[]) {
      enc.aufrufe += texts.length;
      return texts.map((t) => {
        const v = new Float32Array(WOERTER.length + 1);
        const low = t.toLowerCase();
        WOERTER.forEach((w, i) => (v[i] = low.includes(w) ? 1 : 0));
        v[WOERTER.length] = 0.1;
        const n = Math.hypot(...v);
        return v.map((x) => x / n);
      });
    }
  };
  return enc;
};

describe('E5-Index', () => {
  it('nennt Zielarten, Methoden und alle Vokabelwerte als Texte', () => {
    const texte = e5Texte(data);
    expect(texte.filter((t) => t.art === 'zielart').map((t) => t.code)).toContain('urteilen');
    expect(texte.some((t) => t.art === 'methode' && t.code === 'design-thinking')).toBe(true);
    const werte = texte.filter((t) => t.art === 'wert');
    expect(werte.length).toBeGreaterThan(200);
    expect(werte.every((t) => t.schema && t.text.trim())).toBe(true);
  });

  it('nennt mit FMT 3.0 die Werte der Kategorien des Eingabevertrags', () => {
    const texte = e5Texte(data, f3).filter((t) => t.schema?.startsWith('eingabe:'));
    const handlung = texte.filter((t) => t.schema === 'eingabe:handlung');
    expect(handlung.length).toBeGreaterThan(20);
    expect(handlung.find((t) => t.code === 'act.explore')?.text).toMatch(/Offen erkunden/);
    expect(texte.some((t) => t.schema === 'eingabe:handlung2')).toBe(false);
    expect(texte.find((t) => t.schema === 'eingabe:raum' && t.code === 'schreibplatz')).toBeTruthy();
    expect(texte.find((t) => t.schema === 'eingabe:risiko' && t.code === 'offene_flamme')?.text).toMatch(/offene Flamme/i);
    expect(texte.some((t) => t.schema === 'eingabe:zeit')).toBe(false);
  });

  it('nennt alle Begriffe aller Vokabulardateien (Schema vokabular:<id>)', () => {
    const texte = e5Texte(data, f3).filter((t) => t.schema?.startsWith('vokabular:'));
    expect(texte.length).toBe(f3.vokabulare.reduce((n, v) => n + v.terms.length, 0));
    expect(texte.find((t) => t.schema === 'vokabular:accessibility_features' && t.code === 'access.captions')?.text).toMatch(/Untertitel/);
  });

  it('ein Cache mit den früheren Schlüsseln fmt3:<id> wird nicht verwendet und fällt beim Speichern weg', async () => {
    const voll = (await buildE5Index(fake('a'), data, null, f3)).vektoren();
    const neu = 'wert:vokabular:actions:act.explain';
    const alt = 'wert:fmt3:actions:act.explain';
    expect(voll.eintraege[neu]).toBeDefined();
    // Nur unter dem alten Schlüssel: gleicher Text (Hash), aber der neue Schlüssel fehlt im Cache.
    const cache = { ...voll, eintraege: { ...voll.eintraege, [alt]: voll.eintraege[neu] }, textHash: { ...voll.textHash!, [alt]: voll.textHash![neu] } };
    delete cache.eintraege[neu];
    delete cache.textHash[neu];
    const index = await buildE5Index(fake('a'), data, cache, f3);
    expect(index.neuBerechnet).toBe(1);
    expect(Object.keys(index.vektoren().eintraege).some((k) => k.includes(':fmt3:'))).toBe(false);
  });

  it('ordnet die Zielart nach Ähnlichkeit zum Text', async () => {
    const index = await buildE5Index(fake(), data);
    const r = await index.analyse('Wir diskutieren eine Streitfrage');
    expect(r.zielart[0][0]).toBe('urteilen');
    expect(r.zielart[0][1]).toBeGreaterThan(r.zielart[1][1]);
    expect(Object.keys(r.methods).length).toBeGreaterThan(0);
  });

  it('liefert für leeren Text keine Treffer und ruft das Modell nicht auf', async () => {
    const enc = fake();
    const index = await buildE5Index(enc, data);
    const vorher = enc.aufrufe;
    const r = await index.analyse('   ');
    expect(r.zielart).toEqual([]);
    expect(r.methods).toEqual({});
    expect(enc.aufrufe).toBe(vorher);
  });

  it('nutzt vorberechnete Vektoren nur bei gleicher Prüfsumme', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e5-'));
    const datei = path.join(dir, 'e5-vektoren.json');
    const erster = await buildE5Index(fake('a'), data);
    schreibeVektordatei(datei, erster.vektoren());

    const gleich = fake('a');
    await buildE5Index(gleich, data, leseVektordatei(datei));
    expect(gleich.aufrufe).toBe(0);

    const anders = fake('b');
    await buildE5Index(anders, data, leseVektordatei(datei));
    expect(anders.aufrufe).toBe(e5Texte(data).length);
  });

  it('kodiert einen Vektor neu, wenn sich sein Text bei gleichem Schlüssel geändert hat', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e5-'));
    const datei = path.join(dir, 'e5-vektoren.json');
    schreibeVektordatei(datei, (await buildE5Index(fake('a'), data)).vektoren());
    const enc = fake('a');
    const index = await buildE5Index(enc, geaendert, leseVektordatei(datei));
    expect(enc.aufrufe).toBe(1);
    expect(index.neuBerechnet).toBe(1);
    expect(index.vektoren().textHash?.['methode::design-thinking']).toMatch(/^[0-9a-f]{16}$/);
  });

  it('kodiert eine Vektordatei ohne Texthash (älterer Stand) ganz neu', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e5-'));
    const datei = path.join(dir, 'e5-vektoren.json');
    schreibeVektordatei(datei, (await buildE5Index(fake('a'), data)).vektoren());
    const roh = JSON.parse(fs.readFileSync(datei, 'utf8'));
    delete roh.textHash;
    fs.writeFileSync(datei, JSON.stringify(roh));
    const enc = fake('a');
    await buildE5Index(enc, data, leseVektordatei(datei));
    expect(enc.aufrufe).toBe(e5Texte(data).length);
  });

  it('ignoriert eine fehlende oder kaputte Vektordatei', () => {
    expect(leseVektordatei('/gibt/es/nicht.json')).toBeNull();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e5-'));
    const datei = path.join(dir, 'kaputt.json');
    fs.writeFileSync(datei, '{"nicht":');
    expect(leseVektordatei(datei)).toBeNull();
  });
});

describe('E5-Lader', () => {
  it('gibt ohne Modelldateien null zurück', async () => {
    const { loadE5Encoder } = await import('../src/embeddings/e5.js');
    expect(await loadE5Encoder(fs.mkdtempSync(path.join(os.tmpdir(), 'e5-leer-')))).toBeNull();
  });

  it('kodiert mit ONNX Runtime: Präfix, Mittelwert über Tokens, Länge 1', async () => {
    const { loadE5Encoder } = await import('../src/embeddings/e5.js');
    const enc = await loadE5Encoder(path.join(ROOT, 'apps/server/test/fixtures/e5-mini'), 'q8');
    expect(enc).not.toBeNull();
    expect(enc!.dim).toBe(4);
    expect(enc!.pruefsumme).toMatch(/^q8-[0-9a-f]{16}$/);
    const [v] = await enc!.encode(['Wir diskutieren']);
    // <s> query : wir diskutieren </s> → mean of rows 0, 3, 8, 6, 4, 1 of the fixture's table, normalised
    [-0.8758, 0.3339, -0.3451, -0.0482].forEach((x, i) => expect(v[i]).toBeCloseTo(x, 3));
    const sehrLang = await enc!.encode(['wir '.repeat(2000)]);
    expect(Math.hypot(...sehrLang[0])).toBeCloseTo(1, 5);
  });
});

describe('E5 laden', () => {
  const MINI = path.join(ROOT, 'apps/server/test/fixtures/e5-mini');
  it('ist mit FMT_E5_MODEL_DIR=none abgeschaltet und ohne Modell null', async () => {
    const { ladeE5 } = await import('../src/embeddings/e5-laden.js');
    expect(await ladeE5(os.tmpdir(), data, { FMT_E5_MODEL_DIR: 'none' })).toBeNull();
    expect(await ladeE5(os.tmpdir(), data, { FMT_E5_MODEL_DIR: path.join(os.tmpdir(), 'gibt-es-nicht') })).toBeNull();
  });

  it('lädt Modell und vorberechnete Vektoren der gewählten Variante', async () => {
    const { ladeE5, e5Vektordatei } = await import('../src/embeddings/e5-laden.js');
    const { loadE5Encoder } = await import('../src/embeddings/e5.js');
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'e5-dist-'));
    const vorher = await buildE5Index((await loadE5Encoder(MINI, 'q8'))!, data);
    schreibeVektordatei(e5Vektordatei(dist, 'q8'), vorher.vektoren());
    const index = await ladeE5(dist, data, { FMT_E5_MODEL_DIR: MINI, FMT_E5_DTYPE: 'q8' });
    expect(index?.modelId).toBe('e5-mini (q8)');
    const r = await index!.analyse('wir diskutieren');
    expect(r.zielart).toHaveLength(12);
    expect(Object.keys(r.werte).length).toBeGreaterThan(20);
  });

  it('legt selbst berechnete Vektoren neben dem Modell ab und nutzt sie beim nächsten Start', async () => {
    const { ladeE5 } = await import('../src/embeddings/e5-laden.js');
    const modell = fs.mkdtempSync(path.join(os.tmpdir(), 'e5-modell-'));
    fs.cpSync(MINI, modell, { recursive: true });
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'e5-dist-'));
    const env = { FMT_E5_MODEL_DIR: modell, FMT_E5_DTYPE: 'q8' };
    const erster = await ladeE5(dist, data, env, () => {});
    expect(erster!.neuBerechnet).toBe(e5Texte(data).length);
    expect(fs.existsSync(path.join(modell, 'fmt-vektoren.q8.json'))).toBe(true);
    const zweiter = await ladeE5(dist, data, env, () => {});
    expect(zweiter!.neuBerechnet).toBe(0);
  });

  it('kodiert beim Laden aus dem Cache neben dem Modell einen geänderten Text neu und legt ihn ab', async () => {
    const { ladeE5 } = await import('../src/embeddings/e5-laden.js');
    const modell = fs.mkdtempSync(path.join(os.tmpdir(), 'e5-modell-'));
    fs.cpSync(MINI, modell, { recursive: true });
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'e5-dist-'));
    const env = { FMT_E5_MODEL_DIR: modell, FMT_E5_DTYPE: 'q8' };
    await ladeE5(dist, data, env, () => {});
    const zweiter = await ladeE5(dist, geaendert, env, () => {});
    expect(zweiter!.neuBerechnet).toBe(1);
    const dritter = await ladeE5(dist, geaendert, env, () => {});
    expect(dritter!.neuBerechnet).toBe(0);
  });
});
