import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { AussageGrafik, type AussageGrafikDaten } from '../src/components/suchkern/grafik/AussageGrafik.js';

const daten: AussageGrafikDaten = {
  methode: 'Brainstorming', facetteId: 'requirements.space', facetteLabel: 'Raumbedarf', wFeld: 'Lernumgebung', wert: 'Wandfläche',
  teile: [{ feld: 'Rolle', wert: 'Bedingung', erklaerung: 'muss erfüllt sein' }]
};

afterEach(cleanup);

describe('AussageGrafik: eindeutige SVG-IDs', () => {
  it('zwei Grafiken auf einer Seite haben verschiedene Titel-IDs, und jede verweist auf ihren eigenen Titel', () => {
    const { container } = render(<><AussageGrafik daten={daten} /><AussageGrafik daten={daten} /></>);
    const svgs = Array.from(container.querySelectorAll('svg[aria-labelledby]'));
    expect(svgs).toHaveLength(2);
    const ids = svgs.map((s) => s.getAttribute('aria-labelledby')!);
    expect(new Set(ids).size).toBe(2);
    for (const [i, s] of svgs.entries()) expect(s.querySelector('title')!.id).toBe(ids[i]);
  });
});
