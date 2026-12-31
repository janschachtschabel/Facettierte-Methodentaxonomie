import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { ElementMerkmale } from '../src/components/ElementMerkmale.js';

const angabe = (id: string, name: string, gruppe: string, rest: object) => ({ id, name, frage: `${name}?`, gruppe, kern: [], moeglich: [], nicht: [], ...rest });
const ANTWORT = {
  element: 'methode:x',
  hinweis: '…',
  merkmale: [
    angabe('a', 'Beteiligung', 'Zusammenarbeit', { kern: [{ code: 'r', label: 'reihum' }], moeglich: [{ code: 'f', label: 'freiwillig, mit Karte' }, { code: 'g', label: 'gelost' }], nicht: [{ code: 'n', label: 'niemand' }] }),
    angabe('b', 'Nur vielleicht', 'Zusammenarbeit', { moeglich: [{ code: 'f', label: 'eventuell' }] }),
    angabe('d', 'Kommt nicht vor', 'Rahmen', { kern: [{ code: 'keine', label: 'keine Technik' }], moeglich: [{ code: 'f', label: 'Beamer' }] }),
    angabe('c', 'Steht schon oben', 'Rahmen', { facette: 'method.x', kern: [{ code: 'k', label: 'doppelt' }] })
  ]
};
const antworte = (ok: boolean) => {
  const f = vi.fn(async (_url: string) => ({ ok, status: ok ? 200 : 404, json: async () => (ok ? ANTWORT : { fehler: 'x' }) }));
  vi.stubGlobal('fetch', f);
  return f;
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('ElementMerkmale', () => {
  it('zeigt Kern, möglich und nicht und sagt, dass kein Mensch sie geprüft hat', async () => {
    const f = antworte(true);
    render(<ElementMerkmale element="methode:x" ohneFacetten={new Set(['method.x'])} />);
    await act(async () => {});
    expect(f).toHaveBeenCalledWith('/api/elementmerkmale/methode%3Ax');
    expect(screen.getByText('reihum')).toBeTruthy();
    expect(screen.getByText('auch möglich: freiwillig, mit Karte; gelost')).toBeTruthy();
    expect(screen.getByText('eher nicht: niemand')).toBeTruthy();
    expect(screen.getByText(/nicht von Menschen geprüft/)).toBeTruthy();
    // Ohne Kernwert sagt ein Merkmal nichts über das Element; was die Seite oben schon nennt, erscheint nicht noch einmal.
    expect(screen.queryByText('Nur vielleicht')).toBeNull();
    expect(screen.queryByText('Kommt nicht vor')).toBeNull();
    expect(screen.queryByText('Steht schon oben')).toBeNull();
    expect(screen.queryByText('Rahmen')).toBeNull();
  });

  it('zeigt nichts, wenn es zu dem Element keine Angaben gibt', async () => {
    antworte(false);
    const { container } = render(<ElementMerkmale element="methode:x" />);
    await act(async () => {});
    expect(container.innerHTML).toBe('');
  });

  it('beim Wechsel des Elements bleiben die alten Angaben nicht stehen', async () => {
    antworte(true);
    const { container, rerender } = render(<ElementMerkmale element="methode:x" />);
    await act(async () => {});
    antworte(false);
    rerender(<ElementMerkmale element="methode:y" />);
    await act(async () => {});
    expect(container.innerHTML).toBe('');
  });
});

describe('Wirkung der Elementmerkmale', () => {
  it('sagt je Art, ob die Angaben in die Planung eingehen', async () => {
    const { wirkungDerMerkmale } = await import('../src/components/ElementMerkmale.js');
    expect(wirkungDerMerkmale('methode:tps')).toMatch(/gewichtet/);
    expect(wirkungDerMerkmale('kette:x')).toMatch(/gewichtet/);
    expect(wirkungDerMerkmale('hilfe:x')).toMatch(/ordnen sie Hilfen/);
    expect(wirkungDerMerkmale('teilgruppe:x')).toBe('Auf Suche und Planung wirken sie nicht.');
  });
});
