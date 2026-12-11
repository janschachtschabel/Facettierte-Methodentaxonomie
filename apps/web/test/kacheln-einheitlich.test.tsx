import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { Kachel } from '../src/components/Kachel.js';

afterEach(cleanup);

/** Einheitliche Kacheln: Marken oben wie bei der Methodenkarte, Kasten für Grafiken, Fuß unten. */
describe('Kachel: einheitliche Gestaltung', () => {
  it('marken stehen vor dem Titel in einer Zeile; die erste Marke kann dunkel sein (wie die Reichweite der Methodenkarte)', () => {
    const { container } = render(<Kachel titel="T" marken={[{ text: 'Im Baukasten', art: 'dunkel' }, 'Entwurf', { text: 'Kuratiert', art: 'kuratiert' }]} ebene={3} />);
    const zeile = container.querySelector('.kachel-marken')!;
    expect(zeile).toBeTruthy();
    const marken = [...zeile.children];
    expect(marken.map((m) => m.textContent)).toEqual(['Im Baukasten', 'Entwurf', 'Kuratiert']);
    expect(marken[0].className).toContain('range-badge');
    expect(marken[1].className).toContain('status-badge');
    expect(marken[2].className).toContain('status-kuratiert');
    // Marken stehen vor dem Titel
    const titel = screen.getByRole('heading', { level: 3 });
    expect(zeile.compareDocumentPosition(titel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('kasten setzt die Grafik in den gleichen Kasten wie die Ablaufzeile der Methodenkarte', () => {
    const { container } = render(<Kachel titel="T" kasten={<span>Leiste</span>} />);
    expect(within(container.querySelector('.kachel-kasten') as HTMLElement).getByText('Leiste')).toBeTruthy();
  });

  it('ohne marken gibt es keine leere Markenzeile', () => {
    const { container } = render(<Kachel titel="T" />);
    expect(container.querySelector('.kachel-marken')).toBeNull();
  });
});
