import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SuchdatenProvider } from '../src/data/SuchdatenContext.js';
import { ProfileProvider } from '../src/data/ProfileContext.js';
import { regelText } from '../src/data/regelText.js';
import { GRUNDLAGE_TEXT, WIRKUNG_TEXT } from '../src/components/suchkern/systematik/Ablaufplanung.js';
import { BUNDLE, SUCHKERN } from './katalogMock.js';
import { PROFILE } from './suchkern-hilfe.js';

const zustand = vi.hoisted(() => ({ bundle: null as unknown }));
vi.mock('../src/data/CatalogContext.js', async () => {
  const { CATALOG: C } = await import('./katalogMock.js');
  return { useCatalog: () => ({ ...C, bundle: zustand.bundle }) };
});
vi.mock('../src/pages/PlannerPage.js', () => ({ PlannerPage: () => <h1>Baukasten</h1> }));

import { AppRoutes } from '../src/App.js';

function zeige(url = '/katalog/regeln', bundle: unknown = BUNDLE) {
  zustand.bundle = bundle;
  return render(
    <SuchdatenProvider initial={SUCHKERN}>
      <ProfileProvider initial={PROFILE}>
        <MemoryRouter initialEntries={[url]}>
          <AppRoutes />
        </MemoryRouter>
      </ProfileProvider>
    </SuchdatenProvider>
  );
}
const kacheln = (c: HTMLElement) => Array.from(c.querySelectorAll('.kachel'));
const n = BUNDLE.regeln.length;
const m = BUNDLE.rules.length;

afterEach(cleanup);

describe('regelText', () => {
  it('ersetzt Platzhalter und setzt Satzanfänge groß', () => {
    expect(regelText('{methode} braucht etwas.')).toBe('Die Methode braucht etwas.');
    expect(regelText('Die Belege für {methode} stammen.')).toBe('Die Belege für die Methode stammen.');
    expect(regelText('Wirkungen auf {Begleitziel} sind belegt.')).toBe('Wirkungen auf das Begleitziel sind belegt.');
    expect(regelText('A. {methode} bleibt.')).toBe('A. Die Methode bleibt.');
    expect(regelText('{anderes} x')).toBe('anderes x');
  });
  it('lässt in keiner Regel des Bündels Klammern stehen', () => {
    for (const r of BUNDLE.regeln) expect(regelText(r.text)).not.toMatch(/[{}]/);
  });
});

describe('Seite Regeln', () => {
  it('zeigt zwei Bereiche mit Zahlen in den Überschriften', () => {
    zeige();
    const a = screen.getByRole('region', { name: /Planungsregeln/ });
    const b = screen.getByRole('region', { name: /Ablaufprüfungen/ });
    expect(kacheln(a).length).toBe(n);
    expect(kacheln(b).length).toBe(m);
    expect(a.querySelector('h2')!.textContent).toContain(String(n));
    expect(b.querySelector('h2')!.textContent).toContain(String(m));
  });

  it('Planungsregel nennt Wirkung, Grundlage und W-Felder', () => {
    zeige();
    const r = BUNDLE.regeln[0]!;
    const k = kacheln(screen.getByRole('region', { name: /Planungsregeln/ }))[0]!;
    expect(k.textContent).toContain(r.name);
    expect(k.textContent).toContain(WIRKUNG_TEXT[r.wirkung]);
    expect(k.textContent).toContain(GRUNDLAGE_TEXT[r.grundlage]);
    for (const id of r.wfelder) expect(k.textContent).toContain(BUNDLE.wfelder.find((w) => w.id === id)!.name);
  });

  it('Planungsregel hat höchstens eine Fußzeile; die Quelle steht als Satz', () => {
    zeige();
    for (const k of kacheln(screen.getByRole('region', { name: /Planungsregeln/ }))) {
      expect(k.querySelectorAll('.kachel-fuss').length).toBeLessThanOrEqual(1);
    }
    const mitQuelle = BUNDLE.regeln.findIndex((r) => r.quelle);
    if (mitQuelle >= 0) {
      const k = kacheln(screen.getByRole('region', { name: /Planungsregeln/ }))[mitQuelle]!;
      expect(k.querySelector('.kachel-fuss')!.textContent).not.toContain('Quelle:');
    }
  });

  it('Ablaufprüfung nennt prueft, Schwere, Grundlage und Kennung', () => {
    zeige();
    const r = BUNDLE.rules[0]!;
    const k = kacheln(screen.getByRole('region', { name: /Ablaufprüfungen/ }))[0]!;
    for (const t of [r.prueft, r.schwere, GRUNDLAGE_TEXT[r.grundlage], r.id]) expect(k.textContent).toContain(t);
  });

  it('Suche zählt, filtert und meldet keine Treffer', () => {
    const { container } = zeige();
    expect(screen.getByTestId('art-treffer').textContent).toBe(`${n + m} von ${n + m}`);
    fireEvent.change(screen.getByLabelText('Suchen'), { target: { value: BUNDLE.regeln[1]!.name } });
    expect(kacheln(screen.getByRole('region', { name: /Planungsregeln/ })).some((k) => k.textContent!.includes(BUNDLE.regeln[1]!.name))).toBe(true);
    fireEvent.change(screen.getByLabelText('Suchen'), { target: { value: 'Ablaufprüfung von nichts xyzzy' } });
    expect(screen.queryByRole('region', { name: /Planungsregeln/ })).toBeNull();
    expect(screen.queryByRole('region', { name: /Ablaufprüfungen/ })).toBeNull();
    expect(container.textContent).toContain('Keine Treffer.');
  });

  it('ein Bereich ohne Treffer verschwindet', () => {
    zeige();
    fireEvent.change(screen.getByLabelText('Suchen'), { target: { value: BUNDLE.rules[0]!.id } });
    expect(screen.queryByRole('region', { name: /Planungsregeln/ })).toBeNull();
    expect(screen.getByRole('region', { name: /Ablaufprüfungen/ })).toBeTruthy();
  });

  it('der Text enthält keine Klammern; Einleitung verweist auf die Systematik', () => {
    const { container } = zeige();
    expect(container.textContent).not.toMatch(/[{}]/);
    fireEvent.click(screen.getByRole('button', { name: 'Info: Über „Regeln“' }));
    expect(screen.getByRole('link', { name: 'Wie der Baukasten plant' }).getAttribute('href')).toBe('/systematik#ablaufplanung');
  });

  it('ohne rules fehlt nur der Bereich Ablaufprüfungen', () => {
    zeige('/katalog/regeln', { ...BUNDLE, rules: undefined });
    expect(within(screen.getByRole('region', { name: /Planungsregeln/ })).getAllByRole('listitem').length).toBe(n);
    expect(screen.queryByRole('region', { name: /Ablaufprüfungen/ })).toBeNull();
  });
  it('Umschalter „Art der Regel“ zeigt nur Planungsregeln oder nur Ablaufprüfungen', () => {
    zeige();
    const gruppe = screen.getByRole('group', { name: 'Art der Regel' });
    fireEvent.click(within(gruppe).getByRole('button', { name: /^Ablaufprüfungen/ }));
    expect(screen.queryByRole('region', { name: /Planungsregeln/ })).toBeNull();
    expect(kacheln(screen.getByRole('region', { name: /Ablaufprüfungen/ })).length).toBe(m);
    fireEvent.click(within(gruppe).getByRole('button', { name: /^Planungsregeln/ }));
    expect(screen.queryByRole('region', { name: /Ablaufprüfungen/ })).toBeNull();
    expect(kacheln(screen.getByRole('region', { name: /Planungsregeln/ })).length).toBe(n);
  });

  it('Grundlage im Filterfeld filtert und erscheint als entfernbarer Chip', () => {
    zeige();
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }));
    const g = BUNDLE.regeln[0].grundlage;
    fireEvent.change(screen.getByLabelText('Grundlage'), { target: { value: g } });
    const erwartet = BUNDLE.regeln.filter((r: { grundlage: string }) => r.grundlage === g).length;
    expect(kacheln(screen.getByRole('region', { name: /Planungsregeln/ })).length).toBe(erwartet);
    const chip = within(screen.getByRole('list', { name: 'Aktive Filter' })).getByRole('button', { name: /^Grundlage: .* entfernen$/ });
    fireEvent.click(chip);
    expect(kacheln(screen.getByRole('region', { name: /Planungsregeln/ })).length).toBe(n);
  });
});
