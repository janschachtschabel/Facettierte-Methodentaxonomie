import type { ByokSettings } from '../data/CatalogContext.js';
import type { ServerMeta } from '../data/catalogCache.js';
import { isUserLlmConfigured } from './directLlm.js';

export type KiArt = 'eigene' | 'server' | 'aus';

/** Welche KI gerade arbeitet: die eigene aus den Einstellungen, die des Servers oder keine. `kurz` ist der Satz für Knöpfe. */
export function kiStatus(
  byok: ByokSettings,
  meta: Pick<ServerMeta, 'llmConfigured' | 'llmModel'> | null
): { art: KiArt; kurz: string; modell?: string } {
  if (isUserLlmConfigured(byok)) return { art: 'eigene', kurz: 'eigene KI aktiv', ...(byok.model ? { modell: byok.model } : {}) };
  if (meta?.llmConfigured) return { art: 'server', kurz: 'Server-KI aktiv', ...(meta.llmModel ? { modell: meta.llmModel } : {}) };
  return { art: 'aus', kurz: 'keine KI aktiv' };
}
