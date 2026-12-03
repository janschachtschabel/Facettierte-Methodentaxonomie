import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { GesamtbildGrafik, type GesamtbildDaten } from '../src/components/fmt3/grafik/GesamtbildGrafik.js';
import { sichtKacheln } from '../src/components/fmt3/grafik/SichtenGrafik.js';
import { bestand } from '../src/components/fmt3/systematik/daten.js';
import { FMT3 } from './fmt3-hilfe.js';

afterEach(() => cleanup());

function daten(): GesamtbildDaten {
  const best = bestand(FMT3);
  return {
    merkmale: FMT3.merkmale.length,
    sichten: sichtKacheln(FMT3.sichten).map((k) => ({ id: k.id, label: k.label })),
    vokabulare: FMT3.vokabulare.length,
    eintraege: best.eintraege,
    aussagen: best.aussagen,
    geprueft: best.geprueft,
    klassen: Object.keys(FMT3.uiTexte.klassen).length,
    stufen: ['Zugang', 'Unterstützung', 'Rolle', 'Methodenwechsel']
  };
}

describe('Gesamtbild der Systematik', () => {
  it('rendert mit Titel, Beschreibung und Zahlen aus den Daten', () => {
    render(<GesamtbildGrafik daten={daten()} />);
    const figur = screen.getByRole('figure', { name: 'Grafik: FMT auf einen Blick' });
    const svg = figur.querySelector('svg')!;
    expect(svg.getAttribute('aria-labelledby')).toBe('gesamtbild-titel');
    expect(svg.querySelector('title#gesamtbild-titel')?.textContent).toBe('FMT auf einen Blick');
    const desc = svg.querySelector('desc#gesamtbild-desc')?.textContent ?? '';
    expect(desc).toContain(`${FMT3.merkmale.length} Merkmale in 6 Sichten`);
    expect(desc).toContain(bestand(FMT3).aussagen.toLocaleString('de-DE'));
    expect(figur.querySelector('figcaption')?.textContent).toMatch(/zusammenhängen/);
  });

  it('der Kasten „Ablaufvorlagen“ nennt Ketten und Lernzustände ohne Versionsangabe und bleibt ungeprüft', () => {
    render(<GesamtbildGrafik daten={{ ...daten(), ketten: 14, lernzustaende: 12 }} />);
    const figur = screen.getByRole('figure', { name: 'Grafik: FMT auf einen Blick' });
    const vorlagen = within(figur).getAllByRole('link').find((a) => a.getAttribute('href') === '#ablaufplanung')!;
    expect(vorlagen.getAttribute('aria-label')).toBe('Ablaufvorlagen: 14 Funktionsketten, 12 Lernzustände ungeprüft; Komposition K1–K9 nicht umgesetzt');
    expect(figur.textContent).not.toMatch(/FMT 2/);
    expect(figur.querySelector('desc')?.textContent).toContain('ungeprüfte Ablaufvorlagen; eine Planzusage gibt es nicht');
  });

  it('jeder Kasten führt zu einem Abschnitt der Seite und hat einen Namen', () => {
    render(<GesamtbildGrafik daten={daten()} />);
    const figur = screen.getByRole('figure', { name: 'Grafik: FMT auf einen Blick' });
    const links = within(figur).getAllByRole('link');
    expect(links).toHaveLength(8);
    for (const a of links) expect(a.getAttribute('aria-label')).toBeTruthy();
    expect(new Set(links.map((a) => a.getAttribute('href')))).toEqual(
      new Set(['#sichten', '#vertraege', '#aussage', '#ablaufplanung', '#zusageklasse', '#differenzierung'])
    );
  });
});
