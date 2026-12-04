/**
 * Prüfung des Ablaufs im Baukasten (Rückmeldung Jan, 2026-12-04): Befunde erscheinen als Liste, wichtige offen.
 */
import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import type { AblaufBefund } from '@fmt/core';
import { AblaufPruefung } from '../src/components/baukasten/AblaufPruefung.js';

afterEach(cleanup);

describe('AblaufPruefung', () => {
  it('zeigt nichts ohne Befunde', () => {
    const { container } = render(<AblaufPruefung befunde={[]} />);
    expect(container.innerHTML).toBe('');
  });

  it('nennt Art und Text, Warnungen öffnen die Liste', () => {
    const befunde: AblaufBefund[] = [
      { art: 'voraussetzung', schwere: 'warnung', baustein: 'textlupe', text: 'Textlupe braucht einen Textentwurf.' },
      { art: 'zeit', schwere: 'hinweis', baustein: 'ampelspiel', text: 'Ampelspiel ist länger als nötig.' }
    ];
    const { container } = render(<AblaufPruefung befunde={befunde} />);
    expect(screen.getByText(/2 Punkte zum Anpassen \(davon 1 wichtig\)/)).toBeTruthy();
    expect(screen.getByText('Vorprodukt')).toBeTruthy();
    expect(screen.getByText('Dauer')).toBeTruthy();
    expect(container.querySelector('details')!.open).toBe(true);
  });

  it('nur Hinweise: Liste bleibt zu', () => {
    const { container } = render(
      <AblaufPruefung befunde={[{ art: 'wiederholung', schwere: 'hinweis', text: 'Abrufquiz kommt zweimal vor.' }]} />
    );
    expect(screen.getByText(/1 Punkt zum Anpassen$/)).toBeTruthy();
    expect(container.querySelector('details')!.open).toBe(false);
  });
});
