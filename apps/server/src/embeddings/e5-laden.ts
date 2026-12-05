import path from 'node:path';
import type { FmtData } from '@fmt/core';
import { buildE5Index, leseVektordatei, type E5Index } from './e5-index.js';
import { loadE5Encoder, type E5Variante } from './e5.js';

export interface E5Einstellung {
  dir: string | null;
  variante: E5Variante;
}

/** FMT_E5_MODEL_DIR (default models/multilingual-e5-small next to dist-data; "none" turns E5 off), FMT_E5_DTYPE fp32|q8. */
export function e5Einstellung(distDataDir: string, env: NodeJS.ProcessEnv = process.env): E5Einstellung {
  const variante: E5Variante = env.FMT_E5_DTYPE === 'q8' ? 'q8' : 'fp32';
  if (env.FMT_E5_MODEL_DIR === 'none') return { dir: null, variante };
  return { dir: env.FMT_E5_MODEL_DIR || path.resolve(distDataDir, '..', 'models', 'multilingual-e5-small'), variante };
}

/** Vector file of a variant in dist-data (written by npm run build:e5). */
export const e5Vektordatei = (distDataDir: string, variante: E5Variante) => path.join(distDataDir, `e5-vektoren.${variante}.json`);

/**
 * Loads E5 when the model is there; precomputed vectors from dist-data are used when they belong to the same model
 * file. Any failure leaves the server without E5 (null), as before.
 */
export async function ladeE5(distDataDir: string, data: FmtData, env: NodeJS.ProcessEnv = process.env): Promise<E5Index | null> {
  const { dir, variante } = e5Einstellung(distDataDir, env);
  if (!dir) return null;
  try {
    const encoder = await loadE5Encoder(dir, variante);
    if (!encoder) return null;
    return await buildE5Index(encoder, data, leseVektordatei(e5Vektordatei(distDataDir, variante)));
  } catch (err) {
    console.warn(`E5 nicht geladen (${dir}, ${variante}): ${(err as Error).message}`);
    return null;
  }
}
