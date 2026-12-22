import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '@fmt/core/load-data';
import { textmodellTexte, schreibeVektordatei, type TextEncoder } from '../src/embeddings/textmodell-index.js';
import { textmodellProfil } from '../src/embeddings/textmodell-profile.js';

// Fake encoder instead of the model: ladeTextmodell gets it from loadTextEncoder.
const fake: TextEncoder & { aufrufe: number } = {
  modelId: 'fake',
  profil: 'arctic-embed-m-v2',
  pruefsumme: 'fake-1',
  dim: 2,
  aufrufe: 0,
  async encode(texts: string[]) {
    fake.aufrufe += texts.length;
    return texts.map((t) => Float32Array.from([1, t.length % 7]));
  }
};
vi.mock('../src/embeddings/textmodell.js', () => ({ loadTextEncoder: async () => fake }));

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const data = loadFmtData(path.join(ROOT, 'data'));

describe('Textmodell laden mit Vektordatei und Cache', () => {
  it('Vektordatei veraltet (ohne textHash) → erster Start kodiert neu, zweiter Start kodiert 0', async () => {
    const { ladeTextmodell, textmodellVektordatei } = await import('../src/embeddings/textmodell-laden.js');
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-dist-'));
    const modell = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-modell-'));
    const texte = textmodellTexte(data);
    const eintraege = Object.fromEntries(texte.map((t) => [`${t.art}:${t.schema ?? ''}:${t.code}`, Float32Array.from([1, 0])]));
    // Same model checksum, but written before text hashes existed.
    schreibeVektordatei(textmodellVektordatei(dist, textmodellProfil(), 'fp32'), { modelId: 'fake', pruefsumme: 'fake-1', dim: 2, eintraege });
    const env = { FMT_EMBEDDING_MODEL_DIR: modell };
    const erster = await ladeTextmodell(dist, data, env, () => {});
    expect(erster!.neuBerechnet).toBe(texte.length);
    const zweiter = await ladeTextmodell(dist, data, env, () => {});
    expect(zweiter!.neuBerechnet).toBe(0);
  });
});
