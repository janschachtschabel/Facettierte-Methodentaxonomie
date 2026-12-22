#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { loadCatalogStore } from '../catalog-store.js';
import { createFmtMcpServer } from './server.js';
import { ladeTextmodell } from '../embeddings/textmodell-laden.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');

async function main() {
  const distDataDir = process.env.FMT_DATA_DIR || path.join(ROOT, 'dist-data');
  const store = loadCatalogStore(distDataDir);
  // In the background, as in the HTTP server; log lines go to stderr (stdout belongs to the protocol).
  void ladeTextmodell(distDataDir, store.data, process.env, (z) => console.error(`[FMT] ${z}`), store.suchkern.data).then((index) => {
    store.textmodell = index;
  });
  // stdout belongs to the protocol; errors of the tools go to stderr.
  const server = createFmtMcpServer(store, undefined, { log: { error: (obj, msg) => console.error(msg ?? '', obj) } });
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
