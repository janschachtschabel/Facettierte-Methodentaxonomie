import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { AnsatzVorschlaege } from '../src/components/baukasten/AnsatzVorschlaege.js';

const ZWEI = [
  { id: 'approach.forschend', label: 'Forschend', p: 0.6, gruende: ['Hauptarbeitsform: Experimentieren'] },
  { id: 'approach.entdeckend', label: 'Entdeckend', p: 0.2, gruende: [] }
];

describe('Passende didaktische Ansätze', () => {
  afterEach(cleanup);

  it('nennt die Namen schon zugeklappt, aufgeklappt Gründe und Katalogseite', () => {
    render(<AnsatzVorschlaege vorschlaege={ZWEI} />, { wrapper: MemoryRouter });
    const titel = screen.getByText('Passende didaktische Ansätze');
    expect(titel.closest('summary')!.textContent).toContain('Forschend, Entdeckend');
    fireEvent.click(titel);
    const link = screen.getByRole('link', { name: 'Forschend', hidden: true });
    expect(link.getAttribute('href')).toBe('/katalog/ansaetze/approach.forschend');
    expect(link.closest('li')!.textContent).toContain('Dafür sprechen: Hauptarbeitsform: Experimentieren.');
    expect(screen.getByRole('link', { name: 'Entdeckend', hidden: true }).closest('li')!.textContent).not.toContain('Dafür');
  });

  it('sagt, welchen Ansatz das Sprachmodell direkt aus dem Text nennt', () => {
    render(<AnsatzVorschlaege vorschlaege={[{ ...ZWEI[0], genannt: true }, ZWEI[1]]} />, { wrapper: MemoryRouter });
    const eintrag = (name: string) => screen.getByRole('link', { name, hidden: true }).closest('li')!.textContent;
    expect(eintrag('Forschend')).toContain('Das Sprachmodell nennt ihn direkt aus dem Text.');
    expect(eintrag('Entdeckend')).not.toContain('Sprachmodell');
  });

  it('zeigt ohne Vorschlag nichts', () => {
    const { container } = render(<AnsatzVorschlaege vorschlaege={[]} />, { wrapper: MemoryRouter });
    expect(container.childElementCount).toBe(0);
  });
});
