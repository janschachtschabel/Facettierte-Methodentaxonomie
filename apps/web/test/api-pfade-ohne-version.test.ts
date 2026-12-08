/**
 * Die Web-App ruft nur Pfade unter /api ohne Version auf. Ausgenommen ist die Tabelle „Frühere Namen“ der Seite
 * „API & MCP“ (ApiMcpPage.tsx), die die früheren Pfade gerade nennen soll; fremde Adressen wie
 * https://openrouter.ai/api/v1 zählen nicht (davor steht kein Trenner).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AUSGENOMMEN = new Set([path.join(WEB, 'src', 'pages', 'ApiMcpPage.tsx')]);

function dateien(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return dateien(p);
    return /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

/** Ein eigener Pfad: /api/v… am Anfang eines Strings, nach Leerzeichen oder Klammer. */
const VERSIONIERT = /(^|['"`\s(<{])\/api\/v[0-9]/;

describe('Web-App ruft /api ohne Version auf', () => {
  it('kein /api/v<n> in apps/web/src und vite.config.ts', () => {
    const treffer: string[] = [];
    for (const f of [...dateien(path.join(WEB, 'src')), path.join(WEB, 'vite.config.ts')]) {
      if (AUSGENOMMEN.has(f)) continue;
      fs.readFileSync(f, 'utf8')
        .split('\n')
        .forEach((z, i) => {
          if (VERSIONIERT.test(z)) treffer.push(`${path.relative(WEB, f)}:${i + 1}: ${z.trim()}`);
        });
    }
    expect(treffer).toEqual([]);
  });

  it('ApiMcpPage nennt frühere Pfade nur in FRUEHERE_PFADE und BEENDETE_PFADE', () => {
    let ausserhalb = fs.readFileSync(path.join(WEB, 'src', 'pages', 'ApiMcpPage.tsx'), 'utf8');
    for (const name of ['FRUEHERE_PFADE', 'BEENDETE_PFADE']) {
      const start = ausserhalb.indexOf(`export const ${name}`);
      expect(start, name).toBeGreaterThan(-1);
      const ende = ausserhalb.indexOf('];', start);
      ausserhalb = ausserhalb.slice(0, start) + ausserhalb.slice(ende);
    }
    expect(ausserhalb).not.toMatch(VERSIONIERT);
  });
});
