// Precomputes the vectors of learning-goal kinds, methods, all vocabulary values and crosswalks into dist-data, one file per
// variant (fp32, q8) whose model file is there. The server then encodes only the user's text per request.
// Run after build:data: npm run build:embedding (FMT_EMBEDDING_MODEL, FMT_EMBEDDING_MODEL_DIR, FMT_EMBEDDING_DTYPE as for the server).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogStore } from '../src/catalog-store.js';
import { buildTextmodellIndex, schreibeVektordatei } from '../src/embeddings/textmodell-index.js';
import { textmodellCrosswalks, textmodellEinstellung, textmodellVektordatei } from '../src/embeddings/textmodell-laden.js';
import { loadTextEncoder } from '../src/embeddings/textmodell.js';
import type { TextmodellVariante } from '../src/embeddings/textmodell-profile.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const distDataDir = process.env.FMT_DATA_DIR || path.join(ROOT, 'dist-data');
const { dir, profil, threads } = textmodellEinstellung(distDataDir);
const varianten: TextmodellVariante[] = process.env.FMT_EMBEDDING_DTYPE === 'q8' || process.env.FMT_EMBEDDING_DTYPE === 'fp32' ? [process.env.FMT_EMBEDDING_DTYPE] : ['fp32', 'q8'];

if (!dir) {
  console.log('Das Textmodell ist abgeschaltet (FMT_EMBEDDING_MODEL=none), nichts zu tun.');
} else {
  process.env.FMT_M2V_MODEL_DIR = 'none';
  const store = loadCatalogStore(distDataDir);
  for (const variante of varianten) {
    const t0 = Date.now();
    const encoder = await loadTextEncoder(dir, variante, profil, threads);
    if (!encoder) {
      console.log(`– ${variante}: kein Modell unter ${dir}, übersprungen.`);
      continue;
    }
    const index = await buildTextmodellIndex(encoder, store.data, null, store.suchkern.data, textmodellCrosswalks(distDataDir, store.data));
    const datei = textmodellVektordatei(distDataDir, profil, variante);
    schreibeVektordatei(datei, index.vektoren());
    console.log(`✓ ${variante}: ${Object.keys(index.vektoren().eintraege).length} Vektoren (${encoder.dim} Dim.) → ${path.relative(ROOT, datei)} in ${Date.now() - t0} ms`);
  }
}
