import { BookOpenCheck, Compass, Layers, LifeBuoy, ListOrdered, Scale, SlidersHorizontal, Tags, Users, type LucideIcon } from 'lucide-react';
import type { ArtId } from '../data/katalogArten.js';

/** Symbol und Farbe je Katalog-Art; dieselben Farben wie die Kästen im Gesamtbild der Systematik. */
const SYMBOL: Record<ArtId, { Ikon: LucideIcon; farbe: string }> = {
  methoden: { Ikon: Users, farbe: 'var(--dC)' },
  grossformen: { Ikon: Layers, farbe: 'var(--dC)' },
  hilfen: { Ikon: LifeBuoy, farbe: 'var(--dD)' },
  ablaufmuster: { Ikon: ListOrdered, farbe: 'var(--dB)' },
  ansaetze: { Ikon: Compass, farbe: 'var(--dB)' },
  teilgruppen: { Ikon: SlidersHorizontal, farbe: 'var(--group)' },
  belege: { Ikon: BookOpenCheck, farbe: 'var(--dA)' },
  facetten: { Ikon: Tags, farbe: 'var(--dA)' },
  regeln: { Ikon: Scale, farbe: 'var(--dA)' }
};

/** Symbol einer Katalog-Art im selben Rahmen wie das Piktogramm einer Methode. */
export function ArtSymbol({ art }: { art: ArtId }) {
  const { Ikon, farbe } = SYMBOL[art];
  return (
    <span className="kachel-symbol" style={{ color: farbe }} aria-hidden="true">
      <Ikon size={18} strokeWidth={1.75} />
    </span>
  );
}
