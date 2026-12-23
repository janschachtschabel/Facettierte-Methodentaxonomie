import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

// Text embedding model with its ONNX files from Hugging Face, for running without the background download of the server.
// FMT_EMBEDDING_MODEL chooses the model (default arctic-embed-m-v2), FMT_EMBEDDING_DTYPE=fp32|q8 one variant (default
// fp32, as the server), FMT_EMBEDDING_REVISION another commit than the measured one. Same table as apps/server/src/embeddings/textmodell-profile.ts
// (checked by textmodell-download.test.ts); the file stands alone because the Docker image has no TypeScript.
export const MODELLE = {
  'arctic-embed-m-v2': {
    ordner: 'snowflake-arctic-embed-m-v2.0',
    repo: 'Snowflake/snowflake-arctic-embed-m-v2.0',
    revision: '95c2741480856aa9666782eb4afe11959938017f',
    dateien: { fp32: 'onnx/model.onnx', q8: 'onnx/model_int8.onnx' }
  },
  'moz-de-en': {
    ordner: 'moz-embeddings-de-en',
    repo: 'Mozilla/moz-embeddings-de-en',
    revision: '6fcc011271123ba4db6f3897821702145998799c',
    dateien: { fp32: 'onnx/model.onnx', q8: 'onnx/model_quantized.onnx' }
  },
  'e5-small': {
    ordner: 'multilingual-e5-small',
    repo: 'Xenova/multilingual-e5-small',
    revision: 'main',
    dateien: { fp32: 'onnx/model.onnx', q8: 'onnx/model_quantized.onnx' }
  }
};

async function herunterladen() {
  const id = process.env.FMT_EMBEDDING_MODEL || 'arctic-embed-m-v2';
  const modell = MODELLE[id];
  if (!modell) throw new Error(`Unbekanntes Textmodell „${id}“ (möglich: ${Object.keys(MODELLE).join(', ')})`);
  const repo = process.env.FMT_EMBEDDING_REPO || modell.repo;
  const revision = process.env.FMT_EMBEDDING_REVISION || modell.revision;
  const ziel = path.resolve(process.env.FMT_EMBEDDING_MODEL_DIR || path.join('models', modell.ordner));
  const variante = process.env.FMT_EMBEDDING_DTYPE === 'q8' ? 'q8' : 'fp32';
  console.log(`Lade ${repo} (${revision}, ${variante}) nach:\n  ${ziel}`);
  for (const name of ['config.json', 'tokenizer.json', 'tokenizer_config.json', modell.dateien[variante]]) {
    const datei = path.join(ziel, name);
    if (fs.existsSync(datei) && fs.statSync(datei).size > 50) {
      console.log(`✓ bereits vorhanden: ${name}`);
      continue;
    }
    fs.mkdirSync(path.dirname(datei), { recursive: true });
    const url = `https://huggingface.co/${repo}/resolve/${revision}/${name}`;
    console.log(`⬇ Lade ${name} …`);
    const res = await fetch(url, { redirect: 'follow' });
    if (!res.ok) throw new Error(`HTTP ${res.status} beim Laden von ${url}`);
    // Renamed only when complete, so an interrupted download never looks like a model.
    await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(`${datei}.teil`));
    fs.renameSync(`${datei}.teil`, datei);
    console.log(`✓ gespeichert: ${name} (${(fs.statSync(datei).size / 1024 / 1024).toFixed(1)} MB)`);
  }
  console.log('\nFertig! Der Server lädt das Modell beim nächsten Start; „npm run build:embedding“ berechnet die Vektoren vorab.');
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) await herunterladen();
