import { gruppenspanne, istHilfe, type Baustein, type EvidenceGrade } from '@fmt/core';
import { Bookmark, Users } from 'lucide-react';
import { EvidenceBadge } from './EvidenceBadge.js';
import { Kachel, type KachelMarke } from './Kachel.js';
import { MethodCardDiagram } from './MethodCardDiagram.js';
import { MethodPictogram } from './MethodPictogram.js';

export interface MethodenKachelProps {
  b: Baustein;
  labelOf: (schema: string, code: string) => string;
  reichweite: string;
  grad: EvidenceGrade | null;
  /** Suchtext: Trifft er nur einen Zweitnamen, nennt die Nebenzeile diesen („auch: …“). */
  suche?: string;
  gemerkt: boolean;
  onMerken: () => void;
  onBaukasten: () => void;
}

/** Nebenzeile: wofür die Methode da ist; bei einem Treffer im Zweitnamen der Zweitname, damit der Treffer verständlich ist. */
export function nebenzeile(b: Baustein, labelOf: MethodenKachelProps['labelOf'], suche = ''): string {
  const q = suche.trim().toLowerCase();
  if (q && !b.name.toLowerCase().includes(q)) {
    const zweit = (b.alternativname ?? []).find((a) => a.toLowerCase().includes(q));
    if (zweit) return `auch: ${zweit}`;
  }
  return b.lernfunktion.map((f) => labelOf('lernfunktion', f)).join(', ');
}

/** Methode, Großform oder Hilfe als Kachel des Katalogs. */
/** Dauer kurz genug für den Fuß: ab drei Stunden Mindestdauer in Stunden. */
export function dauer(b: Pick<Baustein, 'dauerMin' | 'dauerMax'>): string {
  if (b.dauerMin < 180) return `${b.dauerMin}–${b.dauerMax} min`;
  const h = (min: number) => (Math.round((min / 60) * 2) / 2).toLocaleString('de-DE');
  return `${h(b.dauerMin)}–${h(b.dauerMax)} h`;
}

export function MethodenKachel({ b, labelOf, reichweite, grad, suche, gemerkt, onMerken, onBaukasten }: MethodenKachelProps) {
  const hilfe = istHilfe(b);
  const marken: KachelMarke[] = [
    { text: reichweite, art: 'dunkel' },
    ...(hilfe ? ['Hilfe'] : []),
    ...(b.komposit ? [{ text: 'Rahmen', titel: 'Rahmenmethode mit Plätzen für andere Methoden' }] : []),
    ...(b.ki ? ['KI'] : []),
    ...(b.status === 'kuratiert' ? [{ text: 'Kuratiert', art: 'kuratiert' as const }] : [])
  ];
  const gruppe = b.gruppeMax == null ? `ab ${b.gruppeMin}` : gruppenspanne(b);
  return (
    <Kachel
      to={`/methoden/${b.kennung}`}
      titel={b.name}
      symbol={<MethodPictogram type={b.piktogramm} />}
      marken={marken}
      neben={nebenzeile(b, labelOf, suche)}
      satz={b.kurzbeschreibung}
      kasten={<MethodCardDiagram baustein={b} labelOf={labelOf} />}
      daten
      ecke={
        <button type="button" className="kachel-merken" aria-pressed={gemerkt} aria-label={gemerkt ? 'Gemerkt' : 'Merken'} title={gemerkt ? 'Aus der Merkliste nehmen' : 'Für den Vergleich merken'} onClick={onMerken}>
          <Bookmark size={16} strokeWidth={1.75} fill={gemerkt ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      }
      fuss={
        <span className="kachel-eckdaten">
          <span title="Dauer">
            {dauer(b)}
          </span>
          <span title="Personen in der Lerngruppe">
            <Users size={14} strokeWidth={1.5} aria-hidden="true" />
            {gruppe}
          </span>
          <EvidenceBadge grade={grad} />
        </span>
      }
      aktionen={
        hilfe ? undefined : (
          <button type="button" className="btn btn-sm" aria-label="+ Baukasten" title="In den Szenariobaukasten übernehmen" onClick={onBaukasten}>
            + Baukasten
          </button>
        )
      }
    />
  );
}
