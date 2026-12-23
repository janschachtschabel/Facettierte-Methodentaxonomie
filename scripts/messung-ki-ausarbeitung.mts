/**
 * Misst die Wartezeit im Baukasten-Schritt „Ausgestalten“ mit einem echten Sprachmodell.
 *
 *   LLM_API_KEY=… [LLM_MODEL=gpt-6-luna] [LLM_REASONING_EFFORT=low] npx tsx scripts/messung-ki-ausarbeitung.mts
 *
 * Vergleicht je Szenario
 *  - alt: den früheren Gesamttext-Aufruf (narrativePrompt, schrieb den ganzen Entwurf neu; er bestimmte die Wartezeit),
 *  - neu: den heutigen Ablauf (Rahmentext + Phasen-Teilprompts gleichzeitig, Verlaufsplan aus den Phasen).
 * Braucht dist-data (npm run build:data). Kostet einige Cent je Lauf.
 */
import path from 'node:path';
import { buildApp } from '../apps/server/src/app.js';
import { loadConfig } from '../apps/server/src/config.js';
import { callChatCompletionMitEnde, resolveLlmTarget } from '../apps/server/src/llm/client.js';
import { buildElaborateBriefing } from '../apps/server/src/llm/briefings.js';
import { elaborateScenarioCore, type ElaboratePayload } from '../apps/server/src/routes/assistant.js';

const config = loadConfig(process.env);
const target = resolveLlmTarget(config, {});
if (!target) {
  console.error('Bitte LLM_API_KEY setzen.');
  process.exit(1);
}
const app = await buildApp({ distDataDir: path.resolve('dist-data'), config, textmodell: null } as never);
const store = (app as unknown as { fmtStore: Parameters<typeof buildElaborateBriefing>[0] }).fmtStore;

const szenarien = [
  { text: 'Chemie Klasse 8: Schülerexperiment zu Säuren und Laugen, 45 Minuten, 25 Lernende', fach: 'Chemie', thema: 'Säuren und Laugen' },
  { text: 'Mathe Klasse 7: Bruchrechnung üben, 90 Minuten', fach: 'Mathematik', thema: 'Bruchrechnung' },
  { text: 'Geschichte Klasse 10: Weimarer Republik, Doppelstunde 90 Minuten mit Gruppenarbeit', fach: 'Geschichte', thema: 'Weimarer Republik' }
];
const gruppen = [
  { id: 'basis', gruppe: 'Basis', profil: 'braucht Hilfen', anzahl: 6, matrixMassnahmen: ['Satzstarter (+3)', 'Lösungsbeispiel (+2)'] },
  { id: 'regel', gruppe: 'Regel', anzahl: 14 },
  { id: 'experte', gruppe: 'Experten', anzahl: 5, matrixMassnahmen: ['Transferaufgabe (+3)'] }
];

console.log(`Modell ${target.model}, reasoning_effort ${config.llmReasoningEffort}`);
for (const s of szenarien) {
  const plan = (await app.inject({ method: 'POST', url: '/api/plan', payload: { text: s.text, umfang: 'voll' } })).json();
  const body: ElaboratePayload = { arrangement: plan.maschinenlesbar.arrangement, fach: s.fach, thema: `${s.thema} (${Date.now()})`, differenzierung: gruppen };
  const b = buildElaborateBriefing(store, body);

  const t0 = Date.now();
  const alt = await callChatCompletionMitEnde(
    target,
    [
      { role: 'system', content: b.narrativePrompt.systemPrompt },
      { role: 'user', content: b.narrativePrompt.userPrompt }
    ],
    { jsonMode: false, maxTokens: b.narrativePrompt.maxTokens, timeoutMs: 180000, reasoningEffort: config.llmReasoningEffort }
  ).catch((e) => ({ content: String(e), abgeschnitten: false }));
  const altMs = Date.now() - t0;

  const neu = await elaborateScenarioCore(store as never, config, {}, body);
  const langsamste = [...(neu.meta?.teile || [])].sort((x, y) => y.ms - x.ms)[0];
  console.log(
    `\n${s.text}\n  Phasen ${b.fallbackTable.length}, Teilprompts neu ${neu.meta?.teilprompts}` +
      `\n  alt (Gesamttext): ${(altMs / 1000).toFixed(1)} s, ${alt.content.length} Zeichen${alt.abgeschnitten ? ', ABGESCHNITTEN' : ''}` +
      `\n  neu (gesamt):     ${((neu.meta?.dauerMs || 0) / 1000).toFixed(1)} s, langsamster Teil ${langsamste?.art} ${((langsamste?.ms || 0) / 1000).toFixed(1)} s, ` +
      `fehlgeschlagen ${neu.meta?.fehlgeschlagen}, abgeschnitten ${neu.meta?.abgeschnitten}` +
      `\n  Teile: ${(neu.meta?.teile || []).map((t) => `${t.art} ${(t.ms / 1000).toFixed(1)} s${t.ok ? '' : ' ✗'}`).join(' · ')}`
  );
}
await app.close();
