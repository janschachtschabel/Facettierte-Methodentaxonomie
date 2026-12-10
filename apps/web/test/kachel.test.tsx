import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Kachel, KachelListe } from '../src/components/Kachel.js';

afterEach(cleanup);

describe('Kachel', () => {
  it('Link: ganze Fläche ist ein Link mit Überschrift der Ebene 2', () => {
    render(
      <MemoryRouter>
        <Kachel titel="T" satz="S" to="/x" />
      </MemoryRouter>
    );
    const l = screen.getByRole('link', { name: /T/ });
    expect(l.getAttribute('href')).toBe('/x');
    expect(within(l).getByRole('heading', { level: 2 }).textContent).toBe('T');
  });

  it('Knopf: aria-expanded und aria-controls, keine Überschrift, Klick ruft onWaehle einmal', () => {
    const f = vi.fn();
    render(<Kachel titel="T" satz="S" onWaehle={f} offen steuert="d" />);
    const b = screen.getByRole('button');
    expect(b.getAttribute('aria-expanded')).toBe('true');
    expect(b.getAttribute('aria-controls')).toBe('d');
    expect(within(b).queryByRole('heading')).toBeNull();
    expect(b.querySelector('.kachel-titel')!.textContent).toBe('T');
    fireEvent.click(b);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('ohne Ziel: weder Link noch Knopf; Ebene 3 auf Wunsch', () => {
    render(<Kachel titel="T" satz="S" ebene={3} />);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('T');
  });

  it('zahl null zeigt …, ohne zahl gibt es keine Zahl', () => {
    const { container, rerender } = render(<Kachel titel="T" zahl={null} />);
    expect(container.querySelector('.kachel-zahl')!.textContent).toBe('…');
    rerender(<Kachel titel="T" />);
    expect(container.querySelector('.kachel-zahl')).toBeNull();
  });

  it('KachelListe: Liste mit Namen und so vielen Einträgen wie Kindern', () => {
    render(
      <KachelListe label="L">
        <Kachel key="a" titel="A" />
        <Kachel key="b" titel="B" />
        <Kachel key="c" titel="C" />
      </KachelListe>
    );
    const liste = screen.getByRole('list', { name: 'L' });
    expect(within(liste).getAllByRole('listitem').length).toBe(3);
  });
});
