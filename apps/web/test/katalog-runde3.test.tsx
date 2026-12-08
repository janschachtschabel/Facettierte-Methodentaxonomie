import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { SuchdatenProvider } from '../src/data/SuchdatenContext.js';
import { CatalogPage, ERGEBNIS_INFO, ERGEBNIS_LABEL } from '../src/pages/CatalogPage.js';
import { AnsatzLeiste } from '../src/components/AnsatzLeiste.js';
import { CATALOG, SUCHKERN } from './katalogMock.js';

/** Öffnet den Info-Knopf „Info: <thema>“ und gibt den Text seiner Karte zurück. */
function infoText(thema: string, wurzel: HTMLElement = document.body): string {
  const knopf = within(wurzel).getAllByRole('button', { name: `Info: ${thema}` })[0];
  fireEvent.click(knopf);
  return document.getElementById(knopf.getAttribute('aria-controls')!)!.textContent ?? '';
}


vi.mock('../src/data/CatalogContext.js', async () => {
  const { CATALOG: C } = await import('./katalogMock.js');
  return { useCatalog: () => C };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Ort() {
  const l = useLocation();
  return <div data-testid="ort">{l.search}</div>;
}
const zeigeKatalog = (url = '/') =>
  render(
    <SuchdatenProvider initial={SUCHKERN}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route
            path="/"
            element={
              <>
                <CatalogPage />
                <Ort />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </SuchdatenProvider>
  );

describe('Katalog, Runde 3', () => {
  it('„Liefert Lernzustand“ heißt „Ergebnis (Lernstand danach)“, mit Info-Knopf und in der Filtermarke', () => {
    zeigeKatalog();
    expect(screen.queryByText('Liefert Lernzustand')).toBeNull();
    const sel = screen.getByLabelText(ERGEBNIS_LABEL) as HTMLSelectElement;
    const info = screen.getByRole('button', { name: `Info: ${ERGEBNIS_LABEL}` });
    fireEvent.click(info);
    expect(screen.getByRole('note').textContent).toBe(ERGEBNIS_INFO);
    expect(ERGEBNIS_INFO).toMatch(/Voraussetzung/);
    const wert = sel.options[1];
    fireEvent.change(sel, { target: { value: wert.value } });
    expect(screen.getByTestId('ort').textContent).toContain(`liefert=${wert.value}`);
    expect(screen.getByRole('button', { name: `${ERGEBNIS_LABEL}: ${CATALOG.labelOf('lernzustand', wert.value)} entfernen` })).toBeTruthy();
  }, 60_000);

  it('Zeitbudget und alle anderen Eingabefelder der Suchmaske tragen denselben Feldstil wie die Auswahlfelder', () => {
    zeigeKatalog();
    const panel = screen.getByRole('region', { name: 'Such- und Facettenfilter' });
    const felder = [...panel.querySelectorAll('input:not([type=checkbox]), select')];
    expect(felder.length).toBeGreaterThan(10);
    for (const f of felder) expect(f.classList.contains('bk-feld'), f.id).toBe(true);
    expect((screen.getByLabelText('Zeitbudget (min)') as HTMLInputElement).type).toBe('number');
    // global.css setzt input[type=number] spezifischer als .bk-feld; katalog.css hebt das für die Suchmaske auf.
    const css = readFileSync(path.resolve(__dirname, '../src/styles/katalog.css'), 'utf-8');
    const regel = css.match(/\.kat-suche input\.bk-feld,\s*\.kat-suche select\.bk-feld \{([^}]*)\}/);
    expect(regel).not.toBeNull();
    // Kompakter seit Jan, 2026-12-03 (feste Breite, Maße wie GitHub).
    for (const p of ['min-height: 36px', 'border: 1px solid var(--kat-rand)', 'background: var(--surface)', 'border-radius: var(--kat-r)'])
      expect(regel![1]).toContain(p);
    expect(css).toMatch(/\.kat-suche input\.bk-feld:focus,\s*\.kat-suche select\.bk-feld:focus \{[^}]*box-shadow: 0 0 0 3px var\(--dA-soft\)/);
  }, 60_000);

  it('Ansatz-Marken: kein Scrollbalken, alle Ansätze erreichbar', () => {
    zeigeKatalog();
    const leiste = screen.getByRole('group', { name: 'Filter nach didaktischem Ansatz' });
    expect(leiste.getAttribute('style') ?? '').not.toMatch(/overflow/);
    const css = readFileSync(path.resolve(__dirname, '../src/styles/katalog.css'), 'utf-8');
    const regel = css.match(/\.kat-chipleiste \{([^}]*)\}/)![1];
    expect(regel).not.toMatch(/overflow-x/);
    expect(regel).toContain('flex-wrap: wrap');
    // Ohne Layout (jsdom) passen alle Marken: kein Aufklapper.
    expect(within(leiste).getAllByRole('button', { pressed: false }).length).toBe(CATALOG.valuesOf('ansatz').length);
    expect(within(leiste).queryByRole('button', { name: /weitere Ansätze/ })).toBeNull();
  }, 60_000);
});

describe('AnsatzLeiste', () => {
  const werte = Array.from({ length: 8 }, (_, i) => ({ id: `a${i}`, label: `Ansatz ${i}` }));
  // 2 Zeilen à 400 px, jede Marke 120 px, Abstand 8: Zeile 1 drei Marken, Zeile 2 mit Platz für den Knopf (120) zwei.
  const mitLayout = () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('kat-ansaetze') ? 400 : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('kat-chip') ? 120 : 0;
    });
  };

  it('zeigt, was in zwei Zeilen passt, dahinter „weitere Ansätze (n)“; aufgeklappt alle', () => {
    mitLayout();
    const wahl = vi.fn();
    render(<AnsatzLeiste werte={werte} aktiv="" onWahl={wahl} />);
    const leiste = screen.getByRole('group', { name: 'Filter nach didaktischem Ansatz' });
    // „Alle Ansätze“ und vier Ansätze sichtbar (fünf Marken), vier dahinter.
    const mehr = within(leiste).getByRole('button', { name: 'weitere Ansätze (4)' });
    expect(mehr.getAttribute('aria-expanded')).toBe('false');
    expect(within(leiste).queryByRole('button', { name: 'Ansatz 7' })).toBeNull();
    fireEvent.click(mehr);
    for (const w of werte) expect(within(leiste).getByRole('button', { name: w.label })).toBeTruthy();
    expect(within(leiste).getByRole('button', { name: 'weniger Ansätze' }).getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(within(leiste).getByRole('button', { name: 'Ansatz 7' }));
    expect(wahl).toHaveBeenCalledWith('a7');
  });

  it('ein gewählter Ansatz hinter dem Aufklapper bleibt sichtbar', () => {
    mitLayout();
    render(<AnsatzLeiste werte={werte} aktiv="a6" onWahl={() => undefined} />);
    const leiste = screen.getByRole('group', { name: 'Filter nach didaktischem Ansatz' });
    expect(within(leiste).getByRole('button', { name: 'Ansatz 6', pressed: true })).toBeTruthy();
    expect(within(leiste).getByRole('button', { name: 'weitere Ansätze (4)' })).toBeTruthy();
  });
});

describe('Info-Knöpfe im Katalog (Runde 3, Aufgabe 2)', () => {
  it('Erklärungen der Filter stehen hinter „Info: …“ statt im title; die Herkunftsmarken tragen keinen title mehr', async () => {
    const { FACHBEREICH_INFO } = await import('../src/pages/CatalogPage.js');
    zeigeKatalog();
    const panel = screen.getByRole('region', { name: 'Such- und Facettenfilter' });
    expect(panel.querySelectorAll('[title]').length).toBe(0);
    expect(infoText('Fachbereich', panel)).toBe(FACHBEREICH_INFO);
    expect(infoText('Raum', panel)).toMatch(/Raumbedarf/);
    expect(infoText('Hilfen', panel)).toMatch(/Baukasten/);
    // Herkunftsmarke: Klartext für Hilfsmittel am Feld (aria-describedby), ohne title.
    const lh = screen.getByLabelText('Lernhandlung');
    expect(document.getElementById(lh.getAttribute('aria-describedby')!)!.textContent).toContain('Angabe ungeprüft');
    // Höchstens ein Info-Knopf je Feld.
    for (const kopf of panel.querySelectorAll('.kat-feld-kopf')) expect(kopf.querySelectorAll('.info-knopf').length).toBeLessThanOrEqual(1);
  }, 60_000);
});
