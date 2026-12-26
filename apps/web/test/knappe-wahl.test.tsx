import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KnappeWahl } from '../src/components/baukasten/KnappeWahl.js';

const ZWEITE = { id: 'recherche', label: 'Recherchieren (Frage – Suchen – Darstellen)', p: 0.3, gruende: ['Hauptarbeitsform „Recherchieren“', 'Sozialform „Gruppen“'] };

describe('Knappe Wahl des Ablaufs', () => {
  afterEach(cleanup);

  it('nennt beide Abläufe und die Gründe und übernimmt den zweiten auf Klick', () => {
    const waehle = vi.fn();
    render(<KnappeWahl knapp gewaehlt="Konzeptaufbau" weitere={[ZWEITE]} onWaehle={waehle} />);
    expect(screen.getByText(/Konzeptaufbau/)).toBeTruthy();
    expect(screen.getByText(/Dafür sprechen: Hauptarbeitsform „Recherchieren“, Sozialform „Gruppen“/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ablauf „Recherchieren“ vorschlagen' }));
    expect(waehle).toHaveBeenCalledWith('recherche');
  });

  it('fehlt, wenn die Wahl klar war', () => {
    expect(render(<KnappeWahl gewaehlt="Konzeptaufbau" weitere={[ZWEITE]} onWaehle={() => {}} />).container.innerHTML).toBe('');
  });
});
