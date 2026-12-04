import type { AblaufBefund } from '@fmt/core';

const ART: Record<AblaufBefund['art'], string> = {
  voraussetzung: 'Vorprodukt',
  zeit: 'Dauer',
  fachfremd: 'Fach',
  wiederholung: 'Wiederholung',
  phasenpassung: 'Phase',
  metadaten: 'Titel'
};

/**
 * Prüfung des Ablaufs (Rückmeldung Jan, 2026-12-04): entsteht das Vorprodukt vorher, passt die Dauer zur Methode,
 * steckt eine Vorlage aus einem anderen Fach drin, wiederholt sich eine Methode, passt die Methode zur Phase, nennt der
 * Titel das richtige Fach. Hinweise zum Anpassen, keine Fehler des Validators.
 */
export function AblaufPruefung({ befunde }: { befunde: AblaufBefund[] }) {
  if (!befunde.length) return null;
  const warnungen = befunde.filter((b) => b.schwere === 'warnung').length;
  return (
    <details className="bk-ablaufpruefung no-print" open={warnungen > 0}>
      <summary>
        Prüfung des Ablaufs: {befunde.length} {befunde.length === 1 ? 'Punkt' : 'Punkte'} zum Anpassen
        {warnungen > 0 ? ` (davon ${warnungen} wichtig)` : ''}
      </summary>
      <ul className="msgs" style={{ margin: 'var(--s2) 0 0' }}>
        {befunde.map((b, i) => (
          <li key={i} className={b.schwere === 'warnung' ? 'err' : ''}>
            <span className="basis-tag">{ART[b.art]}</span> {b.text}
          </li>
        ))}
      </ul>
    </details>
  );
}
