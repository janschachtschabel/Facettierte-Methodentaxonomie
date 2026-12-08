import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { baueFmt3Bundle, loadFmt3Data } from '@fmt/core/fmt3-laden';
import { Fmt3Provider } from '../src/data/Fmt3Context.js';
import { ProfileProvider } from '../src/data/ProfileContext.js';
import { loadFmt4Data } from '@fmt/core/fmt4-laden';
import { fmt4 } from '@fmt/core';
import fs from 'node:fs';

/** Wurzel des Repos (für Daten und Beispiele). */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/** Das echte FMT-3.0-Bündel aus data/, einmal je Testdatei geladen. */
export const FMT3 = baueFmt3Bundle(loadFmt3Data(path.join(ROOT, 'data')));

/** Das echte Profilbündel aus data/fmt4 (wie GET /api/profiles). */
export const PROFILE = fmt4.profilBuendel(
  loadFmt4Data(path.join(ROOT, 'data')),
  JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'vocab.json'), 'utf8')).wfelder
);

/** Seite mit Router, dem echten Such- und dem echten Profilbündel. */
export function MitFmt3({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter>
      <Fmt3Provider initial={FMT3}>
        <ProfileProvider initial={PROFILE}>{children}</ProfileProvider>
      </Fmt3Provider>
    </MemoryRouter>
  );
}
