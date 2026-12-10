import { resolveKennung } from './kennung.js';
import type { FmtData } from './types.js';

/**
 * WLO content types a method needs (data/crosswalk/wlo-materialrollen.json), most important first. Former ids follow
 * their forwarding; methods without a role, unknown ids and missing data give an empty list (search without priority).
 */
export function wloInhaltstypenFuerMethode(data: Pick<FmtData, 'weiterleitungen' | 'wloMaterialrollen'>, kennung: string): string[] {
  const methoden = data.wloMaterialrollen?.methoden;
  if (!methoden || !kennung) return [];
  const id = resolveKennung(kennung, data.weiterleitungen);
  return Object.hasOwn(methoden, id) ? [...methoden[id]] : [];
}
