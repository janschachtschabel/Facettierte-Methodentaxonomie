/** Testgut der FMT-3-Referenz (Gold, Abnahmefälle, Szenarien, Schemas der Tests, Beispiele der Suche 3.2.8). */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const FIX = (rel: string): string => path.join(HERE, rel);
