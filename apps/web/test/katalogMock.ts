/**
 * Gemeinsame Testdaten für die Seiten mit FMT 3.0: der Katalog 2.1 wie im CatalogContext und das echte 3.0-Bündel
 * (data/fmt3, gebaut wie auf dem Server mit baueFmt3Bundle).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSearch, createValidator, type CatalogBundle, type FmtData } from '@fmt/core';
import { baueFmt3Bundle, loadFmt3Data } from '@fmt/core/fmt3-laden';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;
const DATA = { ...BUNDLE, VERSION: BUNDLE.version } as unknown as FmtData;
const labels = new Map<string, string>();
for (const s of BUNDLE.schemes) for (const w of s.werte || (s.gruppen || []).flatMap((g) => g.werte)) labels.set(`${s.id}:${w.id}`, w.label);
export const labelOf = (scheme: string, code: string) => labels.get(`${scheme}:${code}`) || code;

export const FMT3 = baueFmt3Bundle(loadFmt3Data(path.join(ROOT, 'data')));
export const UI_TEXTE = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'fmt3', 'regeln', 'ui_texte_3.0.json'), 'utf8')) as {
  verbotene_wendungen: string[];
  erlaubte_ausnahmen: string[];
  nicht_gestuetzt_verboten: string[];
};

export const CATALOG = {
  bundle: BUNDLE,
  loading: false,
  error: null,
  blocksById: new Map(BUNDLE.bausteine.map((b) => [b.kennung, b])),
  search: createSearch(DATA, createValidator(DATA)),
  comparePair: ['gruppenpuzzle', 'ki-tutor'] as [string, string],
  setComparePair: (p: [string, string]) => {
    CATALOG.comparePair = p;
  },
  queueBlockForPlanner: () => {},
  setLlmSettingsOpen: () => {},
  byok: { enabled: false },
  labelOf,
  valuesOf: (scheme: string) => {
    const s = BUNDLE.schemes.find((x) => x.id === scheme);
    return s ? s.werte || (s.gruppen || []).flatMap((g) => g.werte) : [];
  }
};
