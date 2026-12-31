// @vitest-environment jsdom
/** Schritt Teilgruppen: Gelesenes mit Textstelle zeigen, bei „heterogen“ nachfragen (Binnendifferenzierung 2026-12-26). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TeilgruppenAusText } from '../src/components/TeilgruppenAusText.js';
import { gruppenAusText, type LearnerGroup } from '../src/planner/scenarioModel.js';

afterEach(cleanup);

describe('gruppenAusText', () => {
  it('übernimmt auch Gruppen, für die die Matrix kein Stichwort hat, mit Regelgruppe und Textstelle', () => {
    const g = gruppenAusText('Deutsch Klasse 4, 24 Kinder, drei schüchterne Kinder')!;
    expect(g.map((x) => [x.id, x.count])).toEqual([['regel', undefined], ['schuechtern', 3]]);
    expect(g[1].beleg).toBe('drei schüchterne Kinder');
  });
  it('schnell fertige Lernende bekommen den Schwerpunkt Vertiefung', () => {
    expect(gruppenAusText('Manche sind nach fünf Minuten fertig.')![1].focus).toBe('vertiefung');
  });
  it('ohne Teilgruppe im Text bleibt die Auswahl der Lehrkraft unberührt', () => {
    expect(gruppenAusText('Mathe Klasse 6, Klasse mit geringem Vorwissen')).toBeNull();
  });
});

describe('TeilgruppenAusText', () => {
  const regel: LearnerGroup = { id: 'regel', label: 'Regelgruppe', profile: '', focus: 'regel', active: true };

  it('nennt zu jeder gelesenen Gruppe die Textstelle', () => {
    const text = 'Vier Kinder brauchen mehr Zeit.';
    render(<TeilgruppenAusText text={text} groups={gruppenAusText(text)!} onHinzufuegen={() => {}} />);
    expect(screen.getByText(/„Vier Kinder brauchen mehr Zeit“/)).toBeTruthy();
  });

  it('nutzt die Lesung des Stundenlesers: fragt nach, auch wenn die Regeln den Unterschied nicht finden', () => {
    const text = 'Die Kinder lernen nicht alle gleich schnell.';
    render(<TeilgruppenAusText text={text} groups={[regel]} onHinzufuegen={() => {}} />);
    expect(screen.queryByText(/Worin unterscheiden sich/)).toBeNull();
    cleanup();
    render(<TeilgruppenAusText text={text} groups={[regel]} onHinzufuegen={() => {}} gelesen={{ unterschied: { 'tempo-langsam': 0.9 } }} />);
    expect(screen.getByText(/Worin unterscheiden sich/)).toBeTruthy();
  });

  it('nutzt die Lesung des Stundenlesers für genannte Hilfen', () => {
    render(<TeilgruppenAusText text="Bitte mit Unterstützung." groups={[regel]} onHinzufuegen={() => {}} gelesen={{ differenzierungsart: { hilfen: 0.9 } }} />);
    expect(screen.getByText(/Du wünschst dir/)).toBeTruthy();
  });

  it('fragt bei „heterogen“ nach und fügt nur auf Klick hinzu', () => {
    const add = vi.fn();
    render(<TeilgruppenAusText text="Die Klasse ist sehr heterogen." groups={[regel]} onHinzufuegen={add} />);
    expect(screen.getByText(/Worin unterscheiden sich/)).toBeTruthy();
    expect(add).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /Arbeitet langsamer/ }));
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ id: 'tempo-langsam', active: true }));
  });

  it('sagt nichts, wenn der Text nichts über Unterschiede sagt', () => {
    const { container } = render(<TeilgruppenAusText text="Mathe Klasse 6, Brüche" groups={[regel]} onHinzufuegen={() => {}} />);
    expect(container.textContent).toBe('');
  });

  it('weist bei zieldifferent darauf hin, dass der Baukasten kein eigenes Ziel plant', () => {
    render(<TeilgruppenAusText text="Zwei Kinder werden zieldifferent unterrichtet." groups={[regel]} onHinzufuegen={() => {}} />);
    expect(screen.getByText(/amtlich/)).toBeTruthy();
  });

  it('Wunsch ohne Teilgruppe: fragt, für wen, und verspricht nichts ohne Gruppe', () => {
    const add = vi.fn();
    render(<TeilgruppenAusText text="Tippkarten liegen bereit." groups={[regel]} onHinzufuegen={add} />);
    expect(screen.getByText(/Für wen ist das gedacht/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Geringes Vorwissen/ }));
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ id: 'vorwissen-gering' }));
  });

  it('sagt, dass genannte und ausgeschlossene Hilfen eingerechnet werden', () => {
    const text = 'Vier Kinder brauchen mehr Zeit. Es gibt Zusatzaufgaben, aber keine Tippkarten.';
    render(<TeilgruppenAusText text={text} groups={gruppenAusText(text)!} onHinzufuegen={() => {}} />);
    expect(screen.getByText(/Du wünschst dir: Zusatzaufgaben\./)).toBeTruthy();
    expect(screen.getByText(/Das möchtest du nicht: Tipp- oder Hilfekarten\./)).toBeTruthy();
    expect(screen.queryByText(/rechnet es noch nicht ein/)).toBeNull();
  });
});
