import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { baueFmt3Bundle, loadFmt3Data } from '@fmt/core/fmt3-laden';
import { Fmt3Provider } from '../src/data/Fmt3Context.js';

/** Wurzel des Repos (für Daten und Beispiele). */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/** Das echte FMT-3.0-Bündel aus data/, einmal je Testdatei geladen. */
export const FMT3 = baueFmt3Bundle(loadFmt3Data(path.join(ROOT, 'data')));

/** Seite mit Router und dem echten FMT-3.0-Bündel. */
export function MitFmt3({ children }: { children: ReactNode }) {
  return (
    <MemoryRouter>
      <Fmt3Provider initial={FMT3}>{children}</Fmt3Provider>
    </MemoryRouter>
  );
}
