/**
 * Gemeinsame Testdaten für die Seiten mit FMT 3.0: der Katalog 2.1 wie im CatalogContext und das echte 3.0-Bündel
 * (aus data/fmt4 abgeleitet, gebaut wie auf dem Server mit baueSuchkernBundle).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMatcher, createSearch, createValidator, type CatalogBundle, type FmtData } from '@fmt/core';
import { baueSuchkernBundle, loadSuchkernData } from '@fmt/core/suchkern-laden';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;
const DATA = { ...BUNDLE, VERSION: BUNDLE.version } as unknown as FmtData;
const labels = new Map<string, string>();
for (const s of BUNDLE.schemes) for (const w of s.werte || (s.gruppen || []).flatMap((g) => g.werte)) labels.set(`${s.id}:${w.id}`, w.label);
export const labelOf = (scheme: string, code: string) => labels.get(`${scheme}:${code}`) || code;

export const SUCHKERN = baueSuchkernBundle(loadSuchkernData(path.join(ROOT, 'data')));
export const UI_TEXTE = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'fmt4', 'regeln', 'texte.json'), 'utf8')) as {
  verbotene_wendungen: string[];
  erlaubte_ausnahmen: string[];
  nicht_gestuetzt_verboten: string[];
};

const validator = createValidator(DATA);

export const CATALOG = {
  bundle: BUNDLE,
  meta: null,
  loading: false,
  error: null,
  blocksById: new Map(BUNDLE.bausteine.map((b) => [b.kennung, b])),
  validator,
  search: createSearch(DATA, validator),
  // Für die Baukasten-Seite (Schritte 1 bis 3).
  matcher: createMatcher(DATA, validator),
  exampleRegistry: new Map(BUNDLE.beispiele.filter((e) => e['@id']).map((e) => [e['@id']!, e])),
  pendingPlannerBlock: null,
  consumePendingPlannerBlock: () => null,
  comparePair: ['gruppenpuzzle', 'ki-tutor'] as [string, string],
  setComparePair: (p: [string, string]) => {
    CATALOG.comparePair = p;
  },
  queueBlockForPlanner: () => {},
  setLlmSettingsOpen: () => {},
  byok: { enabled: false, apiKey: '', provider: '', model: '', baseUrl: '', directBrowser: false },
  labelOf,
  valuesOf: (scheme: string) => {
    const s = BUNDLE.schemes.find((x) => x.id === scheme);
    return s ? s.werte || (s.gruppen || []).flatMap((g) => g.werte) : [];
  }
};
