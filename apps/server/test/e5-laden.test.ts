import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '@fmt/core/load-data';
import { e5Texte, schreibeVektordatei, type TextEncoder } from '../src/embeddings/e5-index.js';

// Fake encoder instead of the model: ladeE5 gets it from loadE5Encoder.
const fake: TextEncoder & { aufrufe: number } = {
  modelId: 'fake',
  pruefsumme: 'fake-1',
  dim: 2,
  aufrufe: 0,
  async encode(texts: string[]) {
    fake.aufrufe += texts.length;
    return texts.map((t) => Float32Array.from([1, t.length % 7]));
  }
};
vi.mock('../src/embeddings/e5.js', () => ({ loadE5Encoder: async () => fake }));

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const data = loadFmtData(path.join(ROOT, 'data'));

describe('E5 laden mit Vektordatei und Cache', () => {
  it('Vektordatei veraltet (ohne textHash) → erster Start kodiert neu, zweiter Start kodiert 0', async () => {
    const { ladeE5, e5Vektordatei } = await import('../src/embeddings/e5-laden.js');
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'e5-dist-'));
    const modell = fs.mkdtempSync(path.join(os.tmpdir(), 'e5-modell-'));
    const texte = e5Texte(data);
    const eintraege = Object.fromEntries(texte.map((t) => [`${t.art}:${t.schema ?? ''}:${t.code}`, Float32Array.from([1, 0])]));
    // Same model checksum, but written before text hashes existed.
    schreibeVektordatei(e5Vektordatei(dist, 'fp32'), { modelId: 'fake', pruefsumme: 'fake-1', dim: 2, eintraege });
    const env = { FMT_E5_MODEL_DIR: modell };
    const erster = await ladeE5(dist, data, env, () => {});
    expect(erster!.neuBerechnet).toBe(texte.length);
    const zweiter = await ladeE5(dist, data, env, () => {});
    expect(zweiter!.neuBerechnet).toBe(0);
  });
});
