import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { fmt3 } from '@fmt/core';
import {
  ProfilVergleichGrafik,
  profilStatus,
  profilVergleich,
  zusammenfassung,
  spanneAus
} from '../src/components/fmt3/grafik/ProfilVergleichGrafik.js';
import { Fmt3Provider } from '../src/data/Fmt3Context.js';
import { ComparePage } from '../src/pages/ComparePage.js';
import { CATALOG, FMT3 } from './katalogMock.js';

vi.mock('../src/data/CatalogContext.js', async () => {
  const { CATALOG: C } = await import('./katalogMock.js');
  return { useCatalog: () => C };
});

afterEach(() => cleanup());

const m3 = (k: string) => FMT3.methoden.find((m) => m.kennung === k)!;
const A = m3('gruppenpuzzle');
const B = m3('partnerpuzzle');

const zeige = () =>
  render(<ProfilVergleichGrafik a={A} b={B} nameA="Gruppenpuzzle" nameB="Partnerpuzzle" data={FMT3} />);

const zeileVon = (id: string) => screen.getByTestId(`profil-${id}`);

describe('Profilvergleich: Status je Merkmal (reine Funktion)', () => {
  it('gleich, verschieden, nur A, nur B', () => {
    expect(profilStatus(['x'], ['x'])).toBe('gleich');
    expect(profilStatus(['x', 'y'], ['y', 'x'])).toBe('gleich');
    expect(profilStatus(['x'], ['y'])).toBe('verschieden');
    expect(profilStatus(['x', 'y'], ['x'])).toBe('verschieden');
    expect(profilStatus(['x'], [])).toBe('nurA');
    expect(profilStatus([], ['y'])).toBe('nurB');
  });

  it('ordnet die Merkmale zweier echter Methoden nach den sechs Sichten', () => {
    const sichten = profilVergleich(A, B, FMT3);
    expect(sichten.map((s) => s.sicht)).toEqual([...fmt3.SICHT_REIHENFOLGE]);
    const alle = sichten.flatMap((s) => s.zeilen);
    const status = (id: string) => alle.find((z) => z.id === id)?.status;
    expect(status('F14')).toBe('verschieden');
    expect(status('F19')).toBe('gleich');
    expect(status('F48')).toBe('gleich');
    expect(status('F03')).toBe('verschieden');
    expect(status('F30')).toBe('nurA');
    expect(status('F15')).toBe('nurB');
    // F47 (Altwerte) steht nur in der Tabelle darunter.
    expect(alle.some((z) => z.id === 'F47')).toBe(false);
    // Jede Zeile trägt mindestens eine Aussage.
    expect(alle.every((z) => z.a.length + z.b.length > 0)).toBe(true);
  });

  it('liest Spannen für Personen (F14) und Dauer (F37); offene Obergrenze bleibt offen', () => {
    expect(spanneAus(A, 'F14')).toEqual({ min: 9, max: 36, einheit: 'Personen' });
    expect(spanneAus(A, 'F37')).toEqual({ min: 45, max: 90, einheit: 'Minuten' });
    expect(spanneAus(A, 'F19')).toBeNull();
    expect(spanneAus({ merkmale: [{ merkmal: 'F14', wert: { min: 1, max: null } }] } as never, 'F14')).toEqual({
      min: 1,
      max: null,
      einheit: 'Personen'
    });
  });

  it('zählt je Sicht und gesamt', () => {
    const sichten = profilVergleich(A, B, FMT3);
    const z = zusammenfassung(sichten);
    const alle = sichten.flatMap((s) => s.zeilen);
    expect(z.gesamt.gleich + z.gesamt.verschieden + z.gesamt.nurA + z.gesamt.nurB).toBe(alle.length);
    expect(z.gemeinsam).toBe(z.gesamt.gleich + z.gesamt.verschieden);
    expect(z.jeSicht).toHaveLength(6);
  });
});

describe('Profilvergleich: Darstellung', () => {
  it('zeigt Werte beider Methoden im Klartext, Status als Text und Form', () => {
    zeige();
    const figur = screen.getByRole('figure', { name: 'Grafik: Profilvergleich' });
    expect(figur).toBeTruthy();
    const f14 = zeileVon('F14');
    expect(f14.textContent).toContain('9 bis 36 Personen');
    expect(f14.textContent).toContain('Anzahl');
    expect(f14.textContent).toContain('verschieden');
    expect(f14.querySelector('svg[data-status="verschieden"]')).toBeTruthy();
    // Spanne als zwei Balken auf gemeinsamer Skala.
    expect(f14.querySelectorAll('[data-balken]')).toHaveLength(2);
    expect(zeileVon('F19').textContent).toContain('gleich');
    expect(zeileVon('F30').textContent).toContain('nur A');
    expect(zeileVon('F15').textContent).toContain('nur B');
    // Werte tragen den Namen der Methode für Screenreader.
    expect(within(f14).getAllByText(/Gruppenpuzzle/).length).toBeGreaterThan(0);
  });

  it('Sichtüberschriften mit W-Frage in fester Reihenfolge', () => {
    zeige();
    const ueberschriften = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent ?? '');
    const labels = fmt3.SICHT_REIHENFOLGE.map((s) => FMT3.sichten.views[s].label);
    labels.forEach((l, i) => expect(ueberschriften[i]).toContain(l));
    const w = FMT3.sichten.views[fmt3.SICHT_REIHENFOLGE[0]].w[0];
    expect(ueberschriften[0]).toContain(`${w}?`);
  });

  it('Zusammenfassung je Sicht und Gesamtzeile', () => {
    zeige();
    const z = zusammenfassung(profilVergleich(A, B, FMT3));
    const leiste = screen.getByRole('list', { name: 'Zusammenfassung je Sicht' });
    const kacheln = within(leiste).getAllByRole('listitem');
    expect(kacheln).toHaveLength(6);
    const erste = z.jeSicht[0];
    expect(kacheln[0].textContent).toContain(`${erste.gleich} gleich`);
    expect(kacheln[0].textContent).toContain(`${erste.verschieden} verschieden`);
    expect(kacheln[0].textContent).toContain(`${erste.nurA} nur A`);
    expect(kacheln[0].textContent).toContain(`${erste.nurB} nur B`);
    expect(screen.getByText(`${z.gemeinsam} Merkmale gemeinsam, davon ${z.gesamt.gleich} gleich`, { exact: false })).toBeTruthy();
  });

  it('Filter: Alle, Nur Unterschiede, Nur Gemeinsames', () => {
    zeige();
    const knopf = (n: RegExp) => screen.getByRole('button', { name: n });
    expect(knopf(/^Alle/).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(knopf(/^Nur Unterschiede/));
    expect(knopf(/^Nur Unterschiede/).getAttribute('aria-pressed')).toBe('true');
    expect(knopf(/^Alle/).getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByTestId('profil-F19')).toBeNull();
    expect(screen.getByTestId('profil-F14')).toBeTruthy();
    expect(screen.getByTestId('profil-F30')).toBeTruthy();
    fireEvent.click(knopf(/^Nur Gemeinsames/));
    expect(screen.getByTestId('profil-F19')).toBeTruthy();
    expect(screen.getByTestId('profil-F14')).toBeTruthy();
    expect(screen.queryByTestId('profil-F30')).toBeNull();
    expect(screen.queryByTestId('profil-F15')).toBeNull();
    fireEvent.click(knopf(/^Alle/));
    expect(screen.getByTestId('profil-F30')).toBeTruthy();
  });

  it('keine wertenden Wörter; Hinweis auf ungeprüfte Daten hinter dem Info-Knopf', () => {
    zeige();
    const figur = screen.getByRole('figure', { name: 'Grafik: Profilvergleich' });
    const knopf = within(figur).getByRole('button', { name: /^Info:/ });
    fireEvent.click(knopf);
    // Eigene Wörter der Grafik prüfen; Werte aus den Daten (z. B. „geeignete Arbeitsfläche“) bleiben, wie sie sind.
    const kopie = figur.cloneNode(true) as HTMLElement;
    kopie.querySelectorAll('.pv-wert').forEach((w) => w.remove());
    const text = kopie.textContent ?? '';
    expect(text).toMatch(/ungeprüft/);
    for (const wort of ['passend', 'geeignet', 'empfohlen', 'besser']) expect(text.toLowerCase()).not.toContain(wort);
  });
});

describe('Profilvergleich auf der Vergleichsseite', () => {
  it('steht oben, vor der Tabelle der Merkmale', () => {
    CATALOG.comparePair = ['gruppenpuzzle', 'partnerpuzzle'];
    render(
      <Fmt3Provider initial={FMT3}>
        <MemoryRouter>
          <ComparePage />
        </MemoryRouter>
      </Fmt3Provider>
    );
    const figur = screen.getByRole('figure', { name: 'Grafik: Profilvergleich' });
    const tab = screen.getByRole('table', { name: 'Merkmale im Vergleich' });
    expect(figur.compareDocumentPosition(tab) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Das alte Radar bleibt eingeklappt darunter.
    const details = screen.getByText(/Profil-Overlay der 13 Facetten/).closest('details')!;
    expect(details.open).toBe(false);
    expect(tab.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }, 60_000);
});
