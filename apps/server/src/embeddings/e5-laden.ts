import fs from 'node:fs';
import path from 'node:path';
import type { FmtData } from '@fmt/core';
import {
  buildE5Index,
  crosswalkAusFaechern,
  crosswalkAusSkos,
  leseVektordatei,
  schreibeVektordatei,
  type E5Crosswalk,
  type E5Index,
  type SuchkernQuellen
} from './e5-index.js';
import { e5Vollstaendig, ladeE5Herunter } from './e5-download.js';
import { loadE5Encoder, type E5Variante } from './e5.js';

export interface E5Einstellung {
  dir: string | null;
  variante: E5Variante;
  /** Download a missing model at start (FMT_E5_DOWNLOAD=1, set in the Docker image). */
  herunterladen: boolean;
}

/**
 * FMT_E5_MODEL_DIR (default models/multilingual-e5-small next to dist-data; "none" turns E5 off), FMT_E5_DTYPE
 * fp32|q8 (default fp32), FMT_E5_DOWNLOAD 1|true loads a missing model from Hugging Face.
 */
export function e5Einstellung(distDataDir: string, env: NodeJS.ProcessEnv = process.env): E5Einstellung {
  const variante: E5Variante = env.FMT_E5_DTYPE === 'q8' ? 'q8' : 'fp32';
  const herunterladen = env.FMT_E5_DOWNLOAD === '1' || env.FMT_E5_DOWNLOAD === 'true';
  if (env.FMT_E5_MODEL_DIR === 'none') return { dir: null, variante, herunterladen: false };
  return { dir: env.FMT_E5_MODEL_DIR || path.resolve(distDataDir, '..', 'models', 'multilingual-e5-small'), variante, herunterladen };
}

/** Vector file of a variant in dist-data (written by npm run build:e5). */
export const e5Vektordatei = (distDataDir: string, variante: E5Variante) => path.join(distDataDir, `e5-vektoren.${variante}.json`);

/** Crosswalks encoded by default. The 414 OEH subjects (oeh-faecher) stay off: the subject reader finds them by word lists. */
export const E5_CROSSWALKS_STANDARD = ['oeh-didacticPlanningTools'];

/**
 * Crosswalks to encode, chosen by FMT_E5_CROSSWALKS (comma list of crosswalk ids, "none" for none; default
 * E5_CROSSWALKS_STANDARD). oeh-faecher comes from the catalog data, every other id from dist-data/crosswalk/<id>.json
 * (copied there by build:data); a missing file is skipped.
 */
export function e5Crosswalks(distDataDir: string, data: Pick<FmtData, 'faecher'>, env: NodeJS.ProcessEnv = process.env): E5Crosswalk[] {
  const wahl = env.FMT_E5_CROSSWALKS?.trim();
  const ids = wahl === 'none' ? [] : wahl ? wahl.split(',').map((x) => x.trim()).filter(Boolean) : E5_CROSSWALKS_STANDARD;
  const out: E5Crosswalk[] = [];
  for (const id of ids) {
    if (id === 'oeh-faecher') {
      if (data.faecher) out.push(crosswalkAusFaechern(id, data.faecher));
      continue;
    }
    const datei = path.join(distDataDir, 'crosswalk', `${id}.json`);
    if (fs.existsSync(datei)) out.push(crosswalkAusSkos(id, JSON.parse(fs.readFileSync(datei, 'utf8'))));
  }
  return out;
}

/** Cache next to the model (a writable volume in Docker), for vectors the server had to compute itself. */
const cacheDatei = (dir: string, variante: E5Variante) => path.join(dir, `fmt-vektoren.${variante}.json`);

/**
 * Loads E5 when the model is there (downloading it first when allowed). Precomputed vectors from dist-data and the
 * cache next to the model are merged per key (the entry of the same model file and text wins); when vectors had to
 * be computed now, all vectors are cached for the next start. Any failure leaves the server without E5 (null), as before.
 */
export async function ladeE5(
  distDataDir: string,
  data: FmtData,
  env: NodeJS.ProcessEnv = process.env,
  log: (zeile: string) => void = (z) => console.info(`[FMT] ${z}`),
  f3?: SuchkernQuellen | null
): Promise<E5Index | null> {
  const { dir, variante, herunterladen } = e5Einstellung(distDataDir, env);
  if (!dir) return null;
  try {
    if (herunterladen && !e5Vollstaendig(dir, variante)) {
      log(`E5 (${variante}) fehlt unter ${dir}, wird geladen …`);
      await ladeE5Herunter(dir, variante, { modelId: env.FMT_E5_MODEL_ID, revision: env.FMT_E5_REVISION, log });
    }
    const encoder = await loadE5Encoder(dir, variante);
    if (!encoder) return null;
    // Both sources per key: an entry of the right model and text wins, wherever it comes from.
    const quellen = [leseVektordatei(e5Vektordatei(distDataDir, variante)), leseVektordatei(cacheDatei(dir, variante))];
    const index = await buildE5Index(encoder, data, quellen, f3, e5Crosswalks(distDataDir, data, env));
    if (index.neuBerechnet) {
      try {
        schreibeVektordatei(cacheDatei(dir, variante), index.vektoren());
      } catch {
        // A read-only model folder only costs the computation at the next start.
      }
    }
    log(`E5 bereit: ${index.modelId}, ${index.neuBerechnet} Vektoren neu berechnet.`);
    return index;
  } catch (err) {
    log(`E5 nicht geladen (${dir}, ${variante}): ${(err as Error).message}`);
    return null;
  }
}


