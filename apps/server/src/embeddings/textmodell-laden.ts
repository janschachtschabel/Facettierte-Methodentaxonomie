import fs from 'node:fs';
import path from 'node:path';
import type { FmtData } from '@fmt/core';
import {
  buildTextmodellIndex,
  crosswalkAusFaechern,
  crosswalkAusSkos,
  leseVektordatei,
  schreibeVektordatei,
  type TextmodellCrosswalk,
  type TextmodellIndex,
  type SuchkernQuellen
} from './textmodell-index.js';
import { textmodellVollstaendig, ladeTextmodellHerunter } from './textmodell-download.js';
import { loadTextEncoder } from './textmodell.js';
import { textmodellProfil, type TextmodellId, type TextmodellProfil, type TextmodellVariante } from './textmodell-profile.js';

export interface TextmodellEinstellung {
  profil: TextmodellProfil & { id: TextmodellId };
  /** Model folder; null when the text model is turned off. */
  dir: string | null;
  variante: TextmodellVariante;
  /** Download a missing model at start (FMT_EMBEDDING_DOWNLOAD=1, set in the Docker image). */
  herunterladen: boolean;
  /** CPU threads for one text (FMT_EMBEDDING_THREADS; default: all cores). */
  threads?: number;
}

/**
 * FMT_EMBEDDING_MODEL moz-de-en (default) | arctic-embed-m-v2 | e5-small | none, FMT_EMBEDDING_MODEL_DIR (default
 * models/<folder of the profile> next to dist-data; "none" turns the text model off too), FMT_EMBEDDING_DTYPE
 * fp32|q8 (default: the variant of the profile), FMT_EMBEDDING_DOWNLOAD 1|true loads a missing model from Hugging Face. The switches of the
 * former E5 settings that turn something off (FMT_E5_MODEL_DIR=none, FMT_E5_DOWNLOAD=0) still count.
 */
export function textmodellEinstellung(distDataDir: string, env: NodeJS.ProcessEnv = process.env): TextmodellEinstellung {
  const varianteVon = (p: TextmodellProfil): TextmodellVariante => (env.FMT_EMBEDDING_DTYPE === 'q8' || env.FMT_EMBEDDING_DTYPE === 'fp32' ? env.FMT_EMBEDDING_DTYPE : p.variante);
  const herunterladen = (env.FMT_EMBEDDING_DOWNLOAD === '1' || env.FMT_EMBEDDING_DOWNLOAD === 'true') && env.FMT_E5_DOWNLOAD !== '0';
  const threads = Number(env.FMT_EMBEDDING_THREADS) || undefined;
  if ([env.FMT_EMBEDDING_MODEL, env.FMT_EMBEDDING_MODEL_DIR, env.FMT_E5_MODEL_DIR].includes('none'))
    return { profil: textmodellProfil(), dir: null, variante: varianteVon(textmodellProfil()), herunterladen: false, threads };
  const profil = textmodellProfil(env.FMT_EMBEDDING_MODEL);
  return { profil, dir: env.FMT_EMBEDDING_MODEL_DIR || path.resolve(distDataDir, '..', 'models', profil.ordner), variante: varianteVon(profil), herunterladen, threads };
}

/** Vector file of a model and variant in dist-data (written by npm run build:embedding). */
export const textmodellVektordatei = (distDataDir: string, profil: TextmodellProfil, variante: TextmodellVariante) =>
  path.join(distDataDir, `textmodell-vektoren.${profil.id}.${variante}.json`);

/** Crosswalks encoded by default. The 414 OEH subjects (oeh-faecher) stay off: the subject reader finds them by word lists. */
export const CROSSWALKS_STANDARD = ['oeh-didacticPlanningTools'];

/**
 * Crosswalks to encode, chosen by FMT_EMBEDDING_CROSSWALKS (comma list of crosswalk ids, "none" for none; default
 * CROSSWALKS_STANDARD). oeh-faecher comes from the catalog data, every other id from dist-data/crosswalk/<id>.json
 * (copied there by build:data); a missing file is skipped.
 */
export function textmodellCrosswalks(distDataDir: string, data: Pick<FmtData, 'faecher'>, env: NodeJS.ProcessEnv = process.env): TextmodellCrosswalk[] {
  const wahl = env.FMT_EMBEDDING_CROSSWALKS?.trim();
  const ids = wahl === 'none' ? [] : wahl ? wahl.split(',').map((x) => x.trim()).filter(Boolean) : CROSSWALKS_STANDARD;
  const out: TextmodellCrosswalk[] = [];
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
const cacheDatei = (dir: string, variante: TextmodellVariante) => path.join(dir, `fmt-vektoren.${variante}.json`);

/**
 * Loads the text model when the model is there (downloading it first when allowed). Precomputed vectors from dist-data and the
 * cache next to the model are merged per key (the entry of the same model file and text wins); when vectors had to
 * be computed now, all vectors are cached for the next start. Any failure leaves the server without the text model (null), as before.
 */
export async function ladeTextmodell(
  distDataDir: string,
  data: FmtData,
  env: NodeJS.ProcessEnv = process.env,
  log: (zeile: string) => void = (z) => console.info(`[FMT] ${z}`),
  f3?: SuchkernQuellen | null
): Promise<TextmodellIndex | null> {
  let einstellung: TextmodellEinstellung;
  try {
    einstellung = textmodellEinstellung(distDataDir, env);
  } catch (err) {
    log(`Textmodell nicht geladen: ${(err as Error).message}`);
    return null;
  }
  const { profil, dir, variante, herunterladen, threads } = einstellung;
  if (!dir) return null;
  try {
    if (herunterladen && !textmodellVollstaendig(dir, profil, variante)) {
      log(`Textmodell ${profil.id} (${variante}) fehlt unter ${dir}, wird geladen …`);
      await ladeTextmodellHerunter(dir, profil, variante, { modelId: env.FMT_EMBEDDING_REPO, revision: env.FMT_EMBEDDING_REVISION, log });
    }
    const encoder = await loadTextEncoder(dir, variante, profil, threads);
    if (!encoder) return null;
    // Both sources per key: an entry of the right model and text wins, wherever it comes from.
    const quellen = [leseVektordatei(textmodellVektordatei(distDataDir, profil, variante)), leseVektordatei(cacheDatei(dir, variante))];
    const index = await buildTextmodellIndex(encoder, data, quellen, f3, textmodellCrosswalks(distDataDir, data, env));
    if (index.neuBerechnet) {
      try {
        schreibeVektordatei(cacheDatei(dir, variante), index.vektoren());
      } catch {
        // A read-only model folder only costs the computation at the next start.
      }
    }
    log(`Textmodell bereit: ${index.modelId}, ${index.neuBerechnet} Vektoren neu berechnet.`);
    return index;
  } catch (err) {
    log(`Textmodell nicht geladen (${dir}, ${variante}): ${(err as Error).message}`);
    return null;
  }
}


