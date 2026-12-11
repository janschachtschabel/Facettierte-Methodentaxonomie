import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

// Geprüft wird nur die Adresstabelle; die Seiten selbst sind Platzhalter.
const { seite } = vi.hoisted(() => ({ seite: (name: string) => () => <h1>{name}</h1> }));
vi.mock('../src/pages/PlannerPage.js', () => ({ PlannerPage: seite('Szenario-Baukasten') }));
vi.mock('../src/pages/CatalogPage.js', () => ({ CatalogPage: seite('Katalogseite') }));
vi.mock('../src/pages/DifferentiationPage.js', () => ({ DifferentiationPage: seite('Teilgruppenseite') }));
vi.mock('../src/pages/AblaufmusterPage.js', () => ({ AblaufmusterPage: seite('Ablaufmusterseite') }));
vi.mock('../src/pages/SystematikPage.js', () => ({ SystematikPage: seite('Systematikseite') }));
vi.mock('../src/pages/FacettenPage.js', () => ({ FacettenPage: seite('Facettenseite') }));
vi.mock('../src/pages/KatalogUebersicht.js', () => ({
  KatalogUebersicht: () => (
    <>
      <h1>Katalog</h1>
      <a href="/katalog/methoden">Methoden</a>
    </>
  )
}));
vi.mock('../src/pages/MethodDetailPage.js', () => ({ MethodDetailPage: seite('Methodenseite') }));
vi.mock('../src/pages/ComparePage.js', () => ({ ComparePage: seite('Vergleichsseite') }));
vi.mock('../src/pages/ApiMcpPage.js', () => ({ ApiMcpPage: seite('API') }));
vi.mock('../src/pages/ImpressumPage.js', () => ({ ImpressumPage: seite('Impressum') }));
vi.mock('../src/pages/DatenschutzPage.js', () => ({ DatenschutzPage: seite('Datenschutz') }));
vi.mock('../src/pages/NutzungsbedingungenPage.js', () => ({ NutzungsbedingungenPage: seite('Nutzungsbedingungen') }));

import { AppRoutes } from '../src/App.js';

afterEach(cleanup);

function Ort() {
  const o = useLocation();
  return <output data-testid="ort">{o.pathname + o.search + o.hash}</output>;
}

function geheZu(url: string) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <AppRoutes />
      <Ort />
    </MemoryRouter>
  );
  return screen.getByTestId('ort').textContent;
}

describe('Adressen und Weiterleitungen', () => {
  it.each([
    ['/planer#x', '/#x'],
    ['/planer?from=diff', '/?from=diff'],
    ['/differenzierung', '/katalog/differenzierung'],
    ['/differenzierung?source=planner', '/katalog/differenzierung?source=planner'],
    ['/matrix', '/katalog/differenzierung'],
    ['/katalog/teilgruppen', '/katalog/differenzierung'],
    ['/katalog/teilgruppen?source=planner', '/katalog/differenzierung?source=planner'],
    ['/ablaufmuster', '/katalog/ablaufmuster'],
    ['/katalog/merkmale', '/katalog/facetten'],
    ['/ablaufmuster?kette=a#m1', '/katalog/ablaufmuster?kette=a#m1'],
    ['/?text=puzzle&eintragsart=methode', '/katalog/methoden?text=puzzle&eintragsart=methode'],
    ['/?lernhandlung=x', '/katalog/methoden?lernhandlung=x']
  ])('%s landet auf %s', (von, nach) => {
    expect(geheZu(von)).toBe(nach);
  });

  it('/ zeigt den Baukasten', () => {
    expect(geheZu('/')).toBe('/');
    expect(screen.getByRole('heading', { name: 'Szenario-Baukasten' })).toBeTruthy();
  });

  it('/?unbekannt=1 bleibt im Baukasten', () => {
    expect(geheZu('/?unbekannt=1')).toBe('/?unbekannt=1');
    expect(screen.getByRole('heading', { name: 'Szenario-Baukasten' })).toBeTruthy();
  });

  it('/katalog zeigt die Übersicht mit Links zu allen Arten', () => {
    geheZu('/katalog');
    expect(screen.getByRole('heading', { name: 'Katalog' })).toBeTruthy();
    expect(screen.getAllByRole('link').map((a) => a.getAttribute('href'))).toContain('/katalog/methoden');
  });

  it.each([
    ['/katalog/methoden', 'Katalogseite'],
    ['/katalog/grossformen', 'Katalogseite'],
    ['/katalog/hilfen', 'Katalogseite'],
    ['/katalog/ablaufmuster', 'Ablaufmusterseite'],
    ['/katalog/ablaufmuster/sequence.inquiry_5e', 'Ablaufmusterseite'],
    ['/katalog/ansaetze', 'Ablaufmusterseite'],
    ['/katalog/ansaetze/approach.genetisch', 'Ablaufmusterseite'],
    ['/katalog/differenzierung', 'Teilgruppenseite'],
    ['/katalog/facetten', 'Facettenseite'],
    ['/methoden/x', 'Methodenseite'],
    ['/vergleich', 'Vergleichsseite'],
    ['/systematik', 'Systematikseite']
  ])('%s zeigt %s', (url, name) => {
    geheZu(url);
    expect(screen.getByRole('heading', { name })).toBeTruthy();
  });
});
