import type { CatalogStore } from '../catalog-store.js';
import { ladeStundenleser, stundenleserEinstellung, type Stundenleser } from './stundenleser.js';
import { ladePhasentextModell, type PhasentextModell } from './phasentextmodell.js';
import { ladeTextmodell } from './textmodell-laden.js';
import type { TextmodellIndex } from './textmodell-index.js';

export interface ModelleOptionen {
  env?: NodeJS.ProcessEnv;
  log?: (zeile: string) => void;
  /** Given (also null): used instead of loading, for tests. */
  textmodell?: TextmodellIndex | null;
  stundenleser?: Stundenleser | null;
  phasentextModell?: PhasentextModell | null;
}

/**
 * The local models of a start, the same for the HTTP server and the local MCP (stdio). Callers do not wait: the server
 * answers at once with the rules and Model2Vec/BM25 and uses each model as soon as it is ready. A missing model may be
 * downloaded first.
 */
export async function ladeModelle(store: CatalogStore, distDataDir: string, o: ModelleOptionen = {}): Promise<void> {
  const env = o.env ?? process.env;
  store.stundenleserSchwelle = stundenleserEinstellung(distDataDir, env).schwelle;
  if (o.textmodell !== undefined) store.textmodell = o.textmodell;
  if (o.stundenleser !== undefined) store.stundenleser = o.stundenleser;
  if (o.phasentextModell !== undefined) store.phasentextModell = o.phasentextModell;
  await Promise.all([
    o.textmodell === undefined &&
      ladeTextmodell(distDataDir, store.data, env, o.log, store.suchkern.data).then((index) => {
        store.textmodell = index;
      }),
    o.stundenleser === undefined &&
      ladeStundenleser(distDataDir, env, o.log).then((leser) => {
        store.stundenleser = leser;
      }),
    o.phasentextModell === undefined &&
      ladePhasentextModell(distDataDir, env, o.log).then((modell) => {
        store.phasentextModell = modell;
      })
  ]);
}
