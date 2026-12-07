// Precomputes the E5 vectors of learning-goal kinds, methods, all vocabulary values and crosswalks into dist-data, one file per
// variant (fp32, q8) whose model file is there. The server then encodes only the user's text per request.
// Run after build:data: npm run build:e5 (FMT_E5_MODEL_DIR, FMT_E5_DTYPE as for the server).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogStore } from '../src/catalog-store.js';
import { buildE5Index, schreibeVektordatei } from '../src/embeddings/e5-index.js';
import { e5Crosswalks, e5Einstellung, e5Vektordatei } from '../src/embeddings/e5-laden.js';
import { loadE5Encoder, type E5Variante } from '../src/embeddings/e5.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const distDataDir = process.env.FMT_DATA_DIR || path.join(ROOT, 'dist-data');
const { dir } = e5Einstellung(distDataDir);
const varianten: E5Variante[] = process.env.FMT_E5_DTYPE === 'q8' || process.env.FMT_E5_DTYPE === 'fp32' ? [process.env.FMT_E5_DTYPE] : ['fp32', 'q8'];

if (!dir) {
  console.log('E5 ist abgeschaltet (FMT_E5_MODEL_DIR=none), nichts zu tun.');
} else {
  process.env.FMT_M2V_MODEL_DIR = 'none';
  const store = loadCatalogStore(distDataDir);
  for (const variante of varianten) {
    const t0 = Date.now();
    const encoder = await loadE5Encoder(dir, variante);
    if (!encoder) {
      console.log(`– ${variante}: kein Modell unter ${dir}, übersprungen.`);
      continue;
    }
    const index = await buildE5Index(encoder, store.data, null, store.fmt3.data, e5Crosswalks(distDataDir, store.data));
    const datei = e5Vektordatei(distDataDir, variante);
    schreibeVektordatei(datei, index.vektoren());
    console.log(`✓ ${variante}: ${Object.keys(index.vektoren().eintraege).length} Vektoren (${encoder.dim} Dim.) → ${path.relative(ROOT, datei)} in ${Date.now() - t0} ms`);
  }
}
