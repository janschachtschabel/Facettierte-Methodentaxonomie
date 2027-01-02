/**
 * Mindestdauer je Bildungsstufe im Baukasten: Ein Plan für die Kita zeigt und prüft die kürzeren Zeiten der Stufe,
 * nicht die Zeiten des Katalogs (packages/fmt-core/src/stufendauer.ts).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { createMatcher, createValidator, type CatalogBundle, type FmtData } from '@fmt/core';
import { PlannerPage } from '../src/pages/PlannerPage.js';
import { BUNDLE, CATALOG } from './katalogMock.js';

const KITA = { ...BUNDLE, stufendauern: { stufen: { elementar: { methoden: {}, verhaeltnis: 0.4, mindestens: 2 } } } } as CatalogBundle;
const DATA = { ...KITA, VERSION: KITA.version } as unknown as FmtData;
const validator = createValidator(DATA);
vi.mock('../src/data/CatalogContext.js', () => ({ useCatalog: () => ({ ...CATALOG, bundle: KITA, validator, matcher: createMatcher(DATA, validator) }) }));

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  window.localStorage.clear();
});

describe('Mindestdauer je Bildungsstufe im Baukasten', () => {
  it('zeigt für die Kita die Zeiten der Stufe als Richtwert', () => {
    const { container } = render(<MemoryRouter initialEntries={['/planer']}><PlannerPage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Unterrichtsvorhaben beschreiben'), { target: { value: 'Reime und Silben, Angebot in der Kita, 15 Minuten' } });
    fireEvent.click(screen.getByRole('button', { name: /Ablauf vorschlagen/ }));
    const spiel = BUNDLE.bausteine.find((b) => b.kennung === 'lernspiel')!;
    const kurz = Math.round(spiel.dauerMin * 0.4);
    expect(kurz).toBeLessThan(spiel.dauerMin);
    expect(container.textContent).toContain(`Richtwert ${kurz}–${spiel.dauerMax} min`);
    expect(container.textContent).not.toContain(`Richtwert ${spiel.dauerMin}–${spiel.dauerMax} min`);
  });
});
