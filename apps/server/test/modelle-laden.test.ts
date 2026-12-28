import { describe, expect, it } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import { loadCatalogStore } from '../src/catalog-store.js';
import { ladeModelle } from '../src/embeddings/modelle-laden.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DIST = path.join(ROOT, 'dist-data');

/** Der lokale MCP-Start (stdio) lud nur das Textmodell; der Stundenleser fehlte dort auch dann, wenn er bereitlag. */
describe('Modelle laden: HTTP-Server und lokaler MCP gleich', () => {
  it('meldet für beide Modelle, ob sie geladen wurden, und setzt die Schwelle des Lesers', async () => {
    const store = loadCatalogStore(DIST);
    const zeilen: string[] = [];
    const leer = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'fmt-modelle-'));
    fs.writeFileSync(path.join(leer, 'model.onnx'), 'kaputt'.repeat(20));
    fs.writeFileSync(path.join(leer, 'tokenizer.json'), 'kaputt'.repeat(20));
    fs.writeFileSync(path.join(leer, 'koepfe.json'), 'kaputt'.repeat(20));
    await ladeModelle(store, DIST, {
      env: { FMT_EMBEDDING_MODEL: 'none', FMT_STUNDENLESER_DIR: leer, FMT_STUNDENLESER_SCHWELLE: '0.7' },
      log: (z) => zeilen.push(z)
    });
    expect(store.stundenleserSchwelle).toBe(0.7);
    expect(store.stundenleser).toBeNull();
    expect(zeilen.join('\n')).toMatch(/Stundenleser nicht geladen/);
  });

  it('lädt auch das Phasentext-Modell und meldet einen Fehler, ohne zu werfen', async () => {
    const store = loadCatalogStore(DIST);
    const zeilen: string[] = [];
    const leer = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'fmt-phasentext-'));
    fs.mkdirSync(path.join(leer, 'onnx'));
    for (const f of ['config.json', 'generation_config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/encoder_model.onnx', 'onnx/decoder_model_merged.onnx']) {
      fs.writeFileSync(path.join(leer, f), 'kaputt'.repeat(20));
    }
    await ladeModelle(store, DIST, {
      env: { FMT_EMBEDDING_MODEL: 'none', FMT_STUNDENLESER_DIR: 'none', FMT_PHASENTEXT_DIR: leer },
      log: (z) => zeilen.push(z)
    });
    expect(store.phasentextModell).toBeNull();
    expect(zeilen.join('\n')).toMatch(/Phasentext-Modell nicht geladen/);
  });
});
