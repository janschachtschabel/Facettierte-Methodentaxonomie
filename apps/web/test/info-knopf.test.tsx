import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { InfoKnopf } from '../src/components/InfoKnopf.js';

describe('InfoKnopf', () => {
  it('klappt den Hilfetext auf Klick auf und mit Escape wieder zu', () => {
    render(
      <label>
        Lernhandlung
        <InfoKnopf thema="Lernhandlung">Was die Lernenden selbst tun.</InfoKnopf>
      </label>
    );
    const knopf = screen.getByRole('button', { name: 'Info: Lernhandlung' });
    expect(knopf.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('note')).toBeNull();
    fireEvent.click(knopf);
    expect(knopf.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('note').textContent).toBe('Was die Lernenden selbst tun.');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('note')).toBeNull();
  });

  it('schließt bei einem Klick außerhalb', () => {
    render(
      <div>
        <InfoKnopf thema="Raum">Hilfetext</InfoKnopf>
        <p>außen</p>
      </div>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Info: Raum' }));
    expect(screen.getByRole('note')).toBeTruthy();
    fireEvent.mouseDown(screen.getByText('außen'));
    expect(screen.queryByRole('note')).toBeNull();
  });
});
