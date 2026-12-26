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

  it('nennt auch bei klarer Wahl den Ablauf, den das Sprachmodell direkt für passend hält', () => {
    const waehle = vi.fn();
    render(<KnappeWahl gewaehlt="Konzeptaufbau" weitere={[{ id: 'recherche', label: ZWEITE.label, genannt: true }]} onWaehle={waehle} />);
    expect(screen.getByText(/Das Sprachmodell hält auch/)).toBeTruthy();
    expect(screen.queryByText(/Die Wahl war knapp/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Ablauf „Recherchieren“ vorschlagen' }));
    expect(waehle).toHaveBeenCalledWith('recherche');
  });

  it('fehlt, wenn die Wahl klar war', () => {
    expect(render(<KnappeWahl gewaehlt="Konzeptaufbau" weitere={[ZWEITE]} onWaehle={() => {}} />).container.innerHTML).toBe('');
  });
});
