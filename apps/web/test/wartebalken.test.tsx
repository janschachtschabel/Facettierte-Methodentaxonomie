import { describe, it, expect, afterEach, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { Wartebalken, sekundenText } from '../src/components/Wartebalken.js';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Wartebalken', () => {
  it('Modell: zeigt Phase, Restzeit und den Anteil als Fortschrittsbalken', () => {
    render(<Wartebalken art="modell" fertig={2} gesamt={6} restMs={7200} />);
    const balken = screen.getByRole('progressbar');
    expect(balken.getAttribute('aria-valuenow')).toBe('33');
    expect(screen.getByRole('status').textContent).toBe('Kleines Modell schreibt Phase 3 von 6 · noch etwa 8 s');
  });

  it('Modell vor der ersten Phase nennt die geschätzte Gesamtzeit', () => {
    render(<Wartebalken art="modell" fertig={0} gesamt={0} restMs={12000} />);
    expect(screen.getByRole('status').textContent).toBe('Kleines Modell startet · etwa 12 s');
  });

  it('KI: nennt die übliche Dauer und zählt die Sekunden mit, ohne über 95 % zu gehen', () => {
    vi.useFakeTimers();
    render(<Wartebalken art="ki" schaetzungMs={20000} />);
    expect(screen.getByRole('status').textContent).toBe('KI arbeitet · erfahrungsgemäß etwa 20 s');
    act(() => void vi.advanceTimersByTime(10000));
    expect(screen.getByRole('status').textContent).toBe('KI arbeitet · erfahrungsgemäß etwa 20 s · bisher 10 s');
    expect(Number(screen.getByRole('progressbar').getAttribute('aria-valuenow'))).toBe(50);
    act(() => void vi.advanceTimersByTime(30000));
    expect(screen.getByRole('status').textContent).toBe('KI arbeitet · dauert länger als üblich · bisher 40 s');
    expect(Number(screen.getByRole('progressbar').getAttribute('aria-valuenow'))).toBe(95);
  });

  it('Sekunden ab 90 als Minuten', () => {
    expect(sekundenText(400)).toBe('1 s');
    expect(sekundenText(89000)).toBe('89 s');
    expect(sekundenText(150000)).toBe('3 min');
  });
});
