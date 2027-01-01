/**
 * T3 (L7): Ähnlichkeit der Anfrage zu den Methoden mit dem Textmodell der App (buildTextmodellIndex.analyse: die 40
 * ähnlichsten Methoden mit Kosinus, wie der Server sie dem Kern als e5Methods gibt). Der Text geht nicht an den Matcher.
 *
 *   npx tsx scripts/methodenwahl/schrittwahl/lehrdaten/l7_aehnlichkeit.mts <modellordner> <profil> <texte.jsonl,…> <aus.jsonl> [--faelle=<liste.json>]
 *
 * texte.jsonl: {fall, kopf} mit „Ziel (Anfrage): …“ (wie l3_eingaben.py). Ausgabe je Fall: {fall, m: {kennung: kosinus}} (privat).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../../../../packages/fmt-core/src/load-data.js';
import { loadTextEncoder } from '../../../../apps/server/src/embeddings/textmodell.js';
import { buildTextmodellIndex } from '../../../../apps/server/src/embeddings/textmodell-index.js';
import { textmodellProfil } from '../../../../apps/server/src/embeddings/textmodell-profile.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const argv = process.argv.slice(2);
const opt = Object.fromEntries(argv.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [dir, profilId, texte, aus] = argv.filter((a) => !a.startsWith('--'));
const nur = opt.faelle ? new Set<string>(JSON.parse(fs.readFileSync(String(opt.faelle), 'utf8'))) : null;
const D = loadFmtData(path.join(ROOT, 'data'));
const profil = textmodellProfil(profilId);
const enc = await loadTextEncoder(dir, profil.variante, profil, Number(opt.threads ?? 4));
if (!enc) throw new Error('Textmodell fehlt unter ' + dir);
const index = await buildTextmodellIndex(enc, D as any);
const schon = new Set<string>(fs.existsSync(aus) ? fs.readFileSync(aus, 'utf8').split('\n').filter(Boolean).map((z) => JSON.parse(z).fall) : []);
const out = fs.createWriteStream(aus, { flags: 'a' });
let n = 0;
for (const p of texte.split(',')) {
  for (const z of fs.readFileSync(p, 'utf8').split('\n')) {
    if (!z.trim()) continue;
    const d = JSON.parse(z);
    if ((nur && !nur.has(d.fall)) || schon.has(d.fall)) continue;
    const k: string = d.kopf;
    const i = k.indexOf('Ziel (Anfrage):');
    const text = i >= 0 ? k.slice(i + 'Ziel (Anfrage):'.length).trim() : '';
    const a = text ? await index.analyse(text) : { methods: {} };
    out.write(JSON.stringify({ fall: d.fall, m: a.methods }) + '\n');
    schon.add(d.fall);
    if (++n % 500 === 0) console.log(n);
  }
}
out.end();
console.log('fertig', n, enc.modelId);
