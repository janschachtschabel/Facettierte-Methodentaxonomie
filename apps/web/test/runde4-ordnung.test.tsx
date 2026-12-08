import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { render, screen, within } from '@testing-library/react';
import { TaxonomieUebersicht } from '../src/components/fmt3/grafik/TaxonomieUebersicht.js';

const lies = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

describe('Runde 4: Ordnung der Seiten', () => {
  it('Methodenansicht: Durchführung steht vor Merkmalen und Evidenz; die Kuration (Stand im Modell) ganz unten', () => {
    const q = lies('../src/pages/MethodDetailPage.tsx');
    const ort = (t: string) => {
      const i = q.indexOf(t);
      expect(i, t).toBeGreaterThan(-1);
      return i;
    };
    const folge = ['Durchführung &amp; Praxis', 'Schnittstelle &amp; Anschlussfähigkeit', '<h2>Eigenschaften der Methode</h2>', '<h2>Evidenz (ungeprüft)</h2>', 'Quellen &amp; Lizenz', '<span>Angaben zur Kuration</span>', '<Fmt3Stand', '<h3>Offene Kurationspunkte</h3>'].map(ort);
    expect([...folge].sort((a, b) => a - b)).toEqual(folge);
  });

  it('Material-Schritt: höchstens sechs WLO-Kacheln, drei je Reihe', () => {
    const q = lies('../src/components/WloOerCards.tsx');
    expect(q).toContain('results.slice(0, 6)');
    expect(q).not.toContain('results.slice(0, 8)');
    expect(lies('../src/styles/baukasten.css')).toMatch(/\.bk-mat-panel \.oer-grid-4 \{\s*grid-template-columns: repeat\(3,/);
  });

  it('Kopf der Systematik: Übersicht nur der Taxonomie, sechs Sichten mit Zahl der Merkmale', () => {
    const kacheln = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => ({ id: id as never, label: `Sicht ${id}`, w: ['Wozu'], merkmale: Array.from({ length: i + 1 }, (_, n) => `F${n}`), weitere: [] }));
    render(<TaxonomieUebersicht kacheln={kacheln} merkmale={55} vokabulare={36} begriffe={168} />);
    const bild = screen.getByRole('figure');
    expect(bild.textContent).toContain('55 Merkmale');
    expect(within(bild).getAllByRole('listitem')).toHaveLength(6);
    expect(bild.textContent).toContain('36 Vokabulare');
    for (const w of ['Anfrage', 'Katalog', 'Plan', 'Zusageklasse', 'Teilgruppen']) expect(bild.textContent).not.toContain(w);
  });
});
