import fs from 'node:fs';
import path from 'node:path';

// multilingual-e5-small (MIT) in the ONNX layout of Transformers.js. FMT_E5_DTYPE=fp32|q8 loads one variant,
// without it both. FMT_E5_REVISION pins a commit of the model repository.
const MODEL_ID = process.env.FMT_E5_MODEL_ID || 'Xenova/multilingual-e5-small';
const REVISION = process.env.FMT_E5_REVISION || 'main';
const TARGET_DIR = path.resolve(process.env.FMT_E5_MODEL_DIR || path.join('models', 'multilingual-e5-small'));
const VARIANTEN = { fp32: 'onnx/model.onnx', q8: 'onnx/model_quantized.onnx' };
const gewaehlt = process.env.FMT_E5_DTYPE in VARIANTEN ? [process.env.FMT_E5_DTYPE] : Object.keys(VARIANTEN);
const FILES = ['config.json', 'tokenizer.json', 'tokenizer_config.json', ...gewaehlt.map((v) => VARIANTEN[v])];

console.log(`Lade ${MODEL_ID} (${REVISION}, ${gewaehlt.join(' + ')}) nach:\n  ${TARGET_DIR}`);

for (const name of FILES) {
  const dest = path.join(TARGET_DIR, name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (fs.existsSync(dest) && fs.statSync(dest).size > 50) {
    console.log(`✓ bereits vorhanden: ${name}`);
    continue;
  }
  const url = `https://huggingface.co/${MODEL_ID}/resolve/${REVISION}/${name}`;
  console.log(`⬇ Lade ${name} …`);
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status} beim Laden von ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  console.log(`✓ gespeichert: ${name} (${(buf.length / 1024 / 1024).toFixed(1)} MB)`);
}

console.log('\nFertig! Danach „npm run build:e5“ für die vorberechneten Vektoren; der Server lädt E5 beim nächsten Start (FMT_E5_MODEL_DIR, FMT_E5_DTYPE).');
