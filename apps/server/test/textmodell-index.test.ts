import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '@fmt/core/load-data';
import { buildTextmodellIndex, textmodellTexte, leseVektordatei, schreibeVektordatei, type TextEncoder } from '../src/embeddings/textmodell-index.js';
import { textmodellProfil } from '../src/embeddings/textmodell-profile.js';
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
    profil: 'e5-small' as const,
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

describe('Textmodell-Index', () => {
  it('nennt Zielarten, Methoden und alle Vokabelwerte als Texte', () => {
    const texte = textmodellTexte(data);
    expect(texte.filter((t) => t.art === 'zielart').map((t) => t.code)).toContain('urteilen');
    expect(texte.some((t) => t.art === 'methode' && t.code === 'design-thinking')).toBe(true);
    const werte = texte.filter((t) => t.art === 'wert');
    expect(werte.length).toBeGreaterThan(200);
    expect(werte.every((t) => t.schema && t.text.trim())).toBe(true);
  });

  it('nennt mit FMT 3.0 die Werte der Kategorien des Eingabevertrags', () => {
    const texte = textmodellTexte(data, f3).filter((t) => t.schema?.startsWith('eingabe:'));
    const handlung = texte.filter((t) => t.schema === 'eingabe:handlung');
    expect(handlung.length).toBeGreaterThan(20);
    expect(handlung.find((t) => t.code === 'act.explore')?.text).toMatch(/Offen erkunden/);
    expect(texte.some((t) => t.schema === 'eingabe:handlung2')).toBe(false);
    expect(texte.find((t) => t.schema === 'eingabe:raum' && t.code === 'schreibplatz')).toBeTruthy();
    expect(texte.find((t) => t.schema === 'eingabe:risiko' && t.code === 'offene_flamme')?.text).toMatch(/offene Flamme/i);
    expect(texte.some((t) => t.schema === 'eingabe:zeit')).toBe(false);
  });

  it('nennt alle Begriffe aller Vokabulardateien (Schema vokabular:<id>)', () => {
    const texte = textmodellTexte(data, f3).filter((t) => t.schema?.startsWith('vokabular:'));
    expect(texte.length).toBe(f3.vokabulare.reduce((n, v) => n + v.terms.length, 0));
    expect(texte.find((t) => t.schema === 'vokabular:accessibility_features' && t.code === 'access.captions')?.text).toMatch(/Untertitel/);
  });

  it('ein Cache mit den früheren Schlüsseln fmt3:<id> wird nicht verwendet und fällt beim Speichern weg', async () => {
    const voll = (await buildTextmodellIndex(fake('a'), data, null, f3)).vektoren();
    const neu = 'wert:vokabular:actions:act.explain';
    const alt = 'wert:fmt3:actions:act.explain';
    expect(voll.eintraege[neu]).toBeDefined();
    // Nur unter dem alten Schlüssel: gleicher Text (Hash), aber der neue Schlüssel fehlt im Cache.
    const cache = { ...voll, eintraege: { ...voll.eintraege, [alt]: voll.eintraege[neu] }, textHash: { ...voll.textHash!, [alt]: voll.textHash![neu] } };
    delete cache.eintraege[neu];
    delete cache.textHash[neu];
    const index = await buildTextmodellIndex(fake('a'), data, cache, f3);
    expect(index.neuBerechnet).toBe(1);
    expect(Object.keys(index.vektoren().eintraege).some((k) => k.includes(':fmt3:'))).toBe(false);
  });

  it('ordnet die Zielart nach Ähnlichkeit zum Text', async () => {
    const index = await buildTextmodellIndex(fake(), data);
    const r = await index.analyse('Wir diskutieren eine Streitfrage');
    expect(r.zielart[0][0]).toBe('urteilen');
    expect(r.zielart[0][1]).toBeGreaterThan(r.zielart[1][1]);
    expect(Object.keys(r.methods).length).toBeGreaterThan(0);
  });

  it('liefert für leeren Text keine Treffer und ruft das Modell nicht auf', async () => {
    const enc = fake();
    const index = await buildTextmodellIndex(enc, data);
    const vorher = enc.aufrufe;
    const r = await index.analyse('   ');
    expect(r.zielart).toEqual([]);
    expect(r.methods).toEqual({});
    expect(enc.aufrufe).toBe(vorher);
  });

  it('nutzt vorberechnete Vektoren nur bei gleicher Prüfsumme', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-'));
    const datei = path.join(dir, 'textmodell-vektoren.json');
    const erster = await buildTextmodellIndex(fake('a'), data);
    schreibeVektordatei(datei, erster.vektoren());

    const gleich = fake('a');
    await buildTextmodellIndex(gleich, data, leseVektordatei(datei));
    expect(gleich.aufrufe).toBe(0);

    const anders = fake('b');
    await buildTextmodellIndex(anders, data, leseVektordatei(datei));
    expect(anders.aufrufe).toBe(textmodellTexte(data).length);
  });

  it('kodiert einen Vektor neu, wenn sich sein Text bei gleichem Schlüssel geändert hat', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-'));
    const datei = path.join(dir, 'textmodell-vektoren.json');
    schreibeVektordatei(datei, (await buildTextmodellIndex(fake('a'), data)).vektoren());
    const enc = fake('a');
    const index = await buildTextmodellIndex(enc, geaendert, leseVektordatei(datei));
    expect(enc.aufrufe).toBe(1);
    expect(index.neuBerechnet).toBe(1);
    expect(index.vektoren().textHash?.['methode::design-thinking']).toMatch(/^[0-9a-f]{16}$/);
  });

  it('kodiert eine Vektordatei ohne Texthash (älterer Stand) ganz neu', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-'));
    const datei = path.join(dir, 'textmodell-vektoren.json');
    schreibeVektordatei(datei, (await buildTextmodellIndex(fake('a'), data)).vektoren());
    const roh = JSON.parse(fs.readFileSync(datei, 'utf8'));
    delete roh.textHash;
    fs.writeFileSync(datei, JSON.stringify(roh));
    const enc = fake('a');
    await buildTextmodellIndex(enc, data, leseVektordatei(datei));
    expect(enc.aufrufe).toBe(textmodellTexte(data).length);
  });

  it('ignoriert eine fehlende oder kaputte Vektordatei', () => {
    expect(leseVektordatei('/gibt/es/nicht.json')).toBeNull();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-'));
    const datei = path.join(dir, 'kaputt.json');
    fs.writeFileSync(datei, '{"nicht":');
    expect(leseVektordatei(datei)).toBeNull();
  });
});

describe('Textmodell-Lader', () => {
  it('gibt ohne Modelldateien null zurück', async () => {
    const { loadTextEncoder } = await import('../src/embeddings/textmodell.js');
    expect(await loadTextEncoder(fs.mkdtempSync(path.join(os.tmpdir(), 'tm-leer-')), 'q8', textmodellProfil())).toBeNull();
  });

  it('kodiert mit ONNX Runtime: Präfix, Mittelwert über Tokens, Länge 1', async () => {
    const { loadTextEncoder } = await import('../src/embeddings/textmodell.js');
    const enc = await loadTextEncoder(path.join(ROOT, 'apps/server/test/fixtures/textmodell-mini'), 'q8', textmodellProfil('e5-small'));
    expect(enc).not.toBeNull();
    expect(enc!.dim).toBe(4);
    expect(enc!.pruefsumme).toMatch(/^e5-small-q8-[0-9a-f]{16}$/);
    const [v] = await enc!.encode(['Wir diskutieren'], 'anfrage');
    // <s> query : wir diskutieren </s> → mean of rows 0, 3, 8, 6, 4, 1 of the fixture's table, normalised
    [-0.8758, 0.3339, -0.3451, -0.0482].forEach((x, i) => expect(v[i]).toBeCloseTo(x, 3));
    const sehrLang = await enc!.encode(['wir '.repeat(2000)], 'anfrage');
    expect(Math.hypot(...sehrLang[0])).toBeCloseTo(1, 5);
  });

  it('nimmt bei Arctic den Vektor des ersten Tokens und setzt das Präfix nur vor Anfragen', async () => {
    const { loadTextEncoder } = await import('../src/embeddings/textmodell.js');
    const dir = path.join(ROOT, 'apps/server/test/fixtures/textmodell-mini');
    const arctic = textmodellProfil('arctic-embed-m-v2');
    const cls = (await loadTextEncoder(dir, 'fp32', arctic))!;
    // CLS is <s> for every text of the fixture's lookup table, so all vectors are equal.
    const [a, b] = await cls.encode(['Wir diskutieren', 'Wir üben'], 'anfrage');
    expect([...a]).toEqual([...b]);
    const mittel = (await loadTextEncoder(dir, 'fp32', { ...arctic, pooling: 'mean' }))!;
    const [anfrage] = await mittel.encode(['Wir diskutieren'], 'anfrage');
    const [eintrag] = await mittel.encode(['Wir diskutieren'], 'eintrag');
    const [mitPraefix] = await mittel.encode(['query: Wir diskutieren'], 'eintrag');
    expect([...anfrage]).not.toEqual([...eintrag]);
    expect([...anfrage]).toEqual([...mitPraefix]);
  });
});

describe('Textmodell laden', () => {
  const MINI = path.join(ROOT, 'apps/server/test/fixtures/textmodell-mini');
  it('ist mit FMT_EMBEDDING_MODEL_DIR=none abgeschaltet und ohne Modell null', async () => {
    const { ladeTextmodell } = await import('../src/embeddings/textmodell-laden.js');
    expect(await ladeTextmodell(os.tmpdir(), data, { FMT_EMBEDDING_MODEL_DIR: 'none' })).toBeNull();
    expect(await ladeTextmodell(os.tmpdir(), data, { FMT_EMBEDDING_MODEL_DIR: path.join(os.tmpdir(), 'gibt-es-nicht') })).toBeNull();
  });

  it('lädt Modell und vorberechnete Vektoren der gewählten Variante', async () => {
    const { ladeTextmodell, textmodellVektordatei } = await import('../src/embeddings/textmodell-laden.js');
    const { loadTextEncoder } = await import('../src/embeddings/textmodell.js');
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-dist-'));
    const vorher = await buildTextmodellIndex((await loadTextEncoder(MINI, 'q8', textmodellProfil('e5-small')))!, data);
    schreibeVektordatei(textmodellVektordatei(dist, textmodellProfil('e5-small'), 'q8'), vorher.vektoren());
    const index = await ladeTextmodell(dist, data, { FMT_EMBEDDING_MODEL: 'e5-small', FMT_EMBEDDING_MODEL_DIR: MINI, FMT_EMBEDDING_DTYPE: 'q8' });
    expect(index?.modelId).toBe('textmodell-mini (q8)');
    const r = await index!.analyse('wir diskutieren');
    expect(r.zielart).toHaveLength(12);
    expect(Object.keys(r.werte).length).toBeGreaterThan(20);
  });

  it('legt selbst berechnete Vektoren neben dem Modell ab und nutzt sie beim nächsten Start', async () => {
    const { ladeTextmodell } = await import('../src/embeddings/textmodell-laden.js');
    const modell = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-modell-'));
    fs.cpSync(MINI, modell, { recursive: true });
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-dist-'));
    const env = { FMT_EMBEDDING_MODEL: 'e5-small', FMT_EMBEDDING_MODEL_DIR: modell, FMT_EMBEDDING_DTYPE: 'q8' };
    const erster = await ladeTextmodell(dist, data, env, () => {});
    expect(erster!.neuBerechnet).toBe(textmodellTexte(data).length);
    expect(fs.existsSync(path.join(modell, 'fmt-vektoren.q8.json'))).toBe(true);
    const zweiter = await ladeTextmodell(dist, data, env, () => {});
    expect(zweiter!.neuBerechnet).toBe(0);
  });

  it('kodiert beim Laden aus dem Cache neben dem Modell einen geänderten Text neu und legt ihn ab', async () => {
    const { ladeTextmodell } = await import('../src/embeddings/textmodell-laden.js');
    const modell = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-modell-'));
    fs.cpSync(MINI, modell, { recursive: true });
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-dist-'));
    const env = { FMT_EMBEDDING_MODEL: 'e5-small', FMT_EMBEDDING_MODEL_DIR: modell, FMT_EMBEDDING_DTYPE: 'q8' };
    await ladeTextmodell(dist, data, env, () => {});
    const zweiter = await ladeTextmodell(dist, geaendert, env, () => {});
    expect(zweiter!.neuBerechnet).toBe(1);
    const dritter = await ladeTextmodell(dist, geaendert, env, () => {});
    expect(dritter!.neuBerechnet).toBe(0);
  });

  it('wählt Mozilla in q8 als Standard, lässt sich abschalten und lehnt unbekannte Modelle ab', async () => {
    const { ladeTextmodell, textmodellEinstellung } = await import('../src/embeddings/textmodell-laden.js');
    const std = textmodellEinstellung('/app/dist-data', {});
    expect(std.profil.id).toBe('moz-de-en');
    expect(std.variante).toBe('q8');
    expect(textmodellEinstellung('/app/dist-data', { FMT_EMBEDDING_MODEL: 'e5-small', FMT_EMBEDDING_DTYPE: '' }).variante).toBe('fp32');
    expect(textmodellEinstellung('/app/dist-data', { FMT_EMBEDDING_DTYPE: 'fp32' }).variante).toBe('fp32');
    expect(std.dir).toBe(path.resolve('/app/models/moz-embeddings-de-en'));
    for (const env of [{ FMT_EMBEDDING_MODEL: 'none' }, { FMT_EMBEDDING_MODEL_DIR: 'none' }, { FMT_E5_MODEL_DIR: 'none' }])
      expect(textmodellEinstellung('/app/dist-data', { ...env, FMT_EMBEDDING_DOWNLOAD: '1' })).toMatchObject({ dir: null, herunterladen: false });
    expect(textmodellEinstellung('/app/dist-data', { FMT_EMBEDDING_DOWNLOAD: '1', FMT_E5_DOWNLOAD: '0' }).herunterladen).toBe(false);
    const zeilen: string[] = [];
    expect(await ladeTextmodell(os.tmpdir(), data, { FMT_EMBEDDING_MODEL: 'gibt-es-nicht' }, (z) => zeilen.push(z))).toBeNull();
    expect(zeilen.join()).toContain('Unbekanntes Textmodell');
  });
});
