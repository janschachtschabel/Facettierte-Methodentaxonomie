import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { MCP_HINWEISE, oehDisciplinesForFachbereich } from '@fmt/core';
import type { CatalogStore } from '../catalog-store.js';
import { loadConfig, type ServerConfig } from '../config.js';
import { setWloAreaLookup, setWloSubjectLookup } from '../routes/oer.js';
import type { McpLog, WerkzeugKontext } from './schema.js';
import { registriereRessourcen } from './ressourcen.js';
import { registrierePrompts } from './prompts.js';
import * as describeVocabulary from './werkzeuge/describe_vocabulary.js';
import * as resolveTerms from './werkzeuge/resolve_terms.js';
import * as searchMethods from './werkzeuge/search_methods.js';
import * as getMethods from './werkzeuge/get_methods.js';
import * as planScenario from './werkzeuge/plan_scenario.js';
import * as checkPlan from './werkzeuge/check_plan.js';
import * as differentiatePlan from './werkzeuge/differentiate_plan.js';
import * as elaboratePlan from './werkzeuge/elaborate_plan.js';
import * as searchOer from './werkzeuge/search_oer.js';

/** Server-Hinweise für die aufrufende KI; der Text liegt im Kern, damit die Seite „API & MCP“ dasselbe zeigt. */
export { MCP_HINWEISE };
export type { McpLog };

/** Die neun Werkzeuge in der Reihenfolge der Liste (Vokabular zuerst; die anderen Werkzeuge verweisen darauf). */
const WERKZEUGE = [describeVocabulary, resolveTerms, searchMethods, getMethods, planScenario, checkPlan, differentiatePlan, elaboratePlan, searchOer];

export function createFmtMcpServer(store: CatalogStore, config?: ServerConfig, optionen: { log?: McpLog } = {}): McpServer {
  // Die WLO-Suche liest Fächer und Fachbereiche aus dem Katalog; hier gesetzt, damit auch der stdio-Server sie hat.
  setWloSubjectLookup((name) => store.subjects.schulfachUri(name));
  setWloAreaLookup((fachbereich) => oehDisciplinesForFachbereich(store.bundle.faecher, fachbereich).map((f) => f.uri));
  const server = new McpServer({ name: 'fmt-methodendatenbank', version: store.bundle.version }, { instructions: MCP_HINWEISE });
  const ctx: WerkzeugKontext = { server, store, config: config ?? loadConfig(), log: optionen.log, argumente: new Map() };
  // describe_vocabulary liest die weiteren Argumente der anderen Werkzeuge erst beim Aufruf.
  for (const w of WERKZEUGE) w.registriere(ctx);
  registriereRessourcen(ctx);
  registrierePrompts(ctx);
  return server;
}
