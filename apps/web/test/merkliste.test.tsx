import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { SuchdatenProvider } from '../src/data/SuchdatenContext.js';
import { ProfileProvider } from '../src/data/ProfileContext.js';
import { BUNDLE, CATALOG, SUCHKERN } from './katalogMock.js';
import { PROFILE } from './suchkern-hilfe.js';

vi.mock('../src/data/CatalogContext.js', async () => {
  const { CATALOG: C } = await import('./katalogMock.js');
  return { useCatalog: () => C };
});
vi.mock('../src/pages/PlannerPage.js', () => ({ PlannerPage: () => <h1>Baukasten</h1> }));

import { AppRoutes } from '../src/App.js';
import { MerklistenLeiste } from '../src/components/MerklistenLeiste.js';
import { SCHLUESSEL, setzeMerklisteZurueck } from '../src/data/merkliste.js';
import { Layout } from '../src/components/Layout.js';

function Ort() {
  const o = useLocation();
  return <output data-testid="ort">{o.pathname + o.search}</output>;
}
const ort = () => screen.getByTestId('ort').textContent;

function zeige(url: string) {
  return render(
    <SuchdatenProvider initial={SUCHKERN}>
      <ProfileProvider initial={PROFILE}>
        <MemoryRouter initialEntries={[url]}>
          <AppRoutes />
          <MerklistenLeiste />
          <Ort />
        </MemoryRouter>
      </ProfileProvider>
    </SuchdatenProvider>
  );
}

const methoden = BUNDLE.bausteine.filter((b) => b.eintragsart !== 'hilfe');
const [M1, M2, M3] = methoden;
const hilfen = BUNDLE.bausteine.filter((b) => b.eintragsart === 'hilfe');

beforeEach(() => {
  setzeMerklisteZurueck();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Merkliste', () => {
  it('Zweimal „Merken“: Leiste zeigt „2 gemerkt“, „Vergleichen“ führt zu /vergleich?a=&b=', () => {
    const { container } = zeige('/katalog/hilfen');
    expect(screen.queryByRole('region', { name: 'Merkliste' })).toBeNull();
    // Die Hilfen-Seite hat nur fünf Karten; Rollenabfragen über den ganzen Methodenkatalog wären zu langsam.
    const knoepfe = () => [...container.querySelectorAll<HTMLButtonElement>('article button[aria-pressed="false"]')];
    const k = knoepfe();
    const erste = k[0].closest('article')!.querySelector('a.kachel-link')!.getAttribute('href')!.split('/').pop()!;
    fireEvent.click(k[0]);
    const zweite = knoepfe()[0].closest('article')!.querySelector('a.kachel-link')!.getAttribute('href')!.split('/').pop()!;
    fireEvent.click(knoepfe()[0]);
    const leiste = screen.getByRole('region', { name: 'Merkliste' });
    expect(leiste.textContent).toContain('2 gemerkt');
    fireEvent.click(within(leiste).getByRole('button', { name: 'Vergleichen' }));
    expect(ort()).toBe(`/vergleich?a=${erste}&b=${zweite}`);
  });

  it('Tabellenansicht: jede Zeile hat „Merken“; gemerkt erscheint die Methode in der Leiste', () => {
    const { container } = zeige('/katalog/hilfen');
    fireEvent.click(screen.getByRole('button', { name: 'Tabelle' }));
    const zeilen = [...container.querySelectorAll('tbody tr')];
    expect(zeilen.length).toBe(hilfen.length);
    const knopf = within(zeilen[0] as HTMLElement).getByRole('button', { name: 'Merken' });
    expect(knopf.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(knopf);
    expect(knopf.getAttribute('aria-pressed')).toBe('true');
    expect(knopf.textContent).toBe('Gemerkt');
    expect(screen.getByRole('region', { name: 'Merkliste' }).textContent).toContain('1 gemerkt');
  });

  it('Methodenseite: „Merken“ statt „Mit anderer Methode vergleichen“; kein Link auf /vergleich ohne Paar', () => {
    const { container } = zeige(`/methoden/${M1.kennung}`);
    expect(screen.queryByRole('button', { name: /anderer Methode vergleichen/ })).toBeNull();
    const knopf = screen.getByRole('button', { name: 'Merken' });
    fireEvent.click(knopf);
    expect(knopf.getAttribute('aria-pressed')).toBe('true');
    expect(knopf.textContent).toBe('Gemerkt');
    expect(JSON.parse(localStorage.getItem(SCHLUESSEL)!)).toEqual([M1.kennung]);
    fireEvent.click(knopf);
    expect(JSON.parse(localStorage.getItem(SCHLUESSEL)!)).toEqual([]);
    for (const a of container.querySelectorAll('a[href^="/vergleich"]')) expect(a.getAttribute('href')).toMatch(/\?a=.+&b=/);
    expect(ort()).toBe(`/methoden/${M1.kennung}`);
  });

  it('Bei mehr als zwei: Auswahl von zwei; „Leeren“ räumt auf', () => {
    localStorage.setItem(SCHLUESSEL, JSON.stringify([M1.kennung, M2.kennung, M3.kennung]));
    zeige('/katalog/hilfen');
    const leiste = screen.getByRole('region', { name: 'Merkliste' });
    expect(leiste.textContent).toContain('3 gemerkt');
    fireEvent.change(within(leiste).getByLabelText('Erste Methode'), { target: { value: M3.kennung } });
    fireEvent.change(within(leiste).getByLabelText('Zweite Methode'), { target: { value: M1.kennung } });
    fireEvent.click(within(leiste).getByRole('button', { name: 'Vergleichen' }));
    expect(ort()).toBe(`/vergleich?a=${M3.kennung}&b=${M1.kennung}`);
  });

  it('Leeren entfernt die Leiste und den Speicher', () => {
    localStorage.setItem(SCHLUESSEL, JSON.stringify([M1.kennung]));
    zeige('/katalog/hilfen');
    fireEvent.click(screen.getByRole('button', { name: 'Leeren' }));
    expect(screen.queryByRole('region', { name: 'Merkliste' })).toBeNull();
    expect(JSON.parse(localStorage.getItem(SCHLUESSEL)!)).toEqual([]);
  });

  it('Im Baukasten verwenden: übergibt die Methode und wechselt nach /', () => {
    const spy = vi.spyOn(CATALOG, 'queueBlockForPlanner');
    localStorage.setItem(SCHLUESSEL, JSON.stringify([M1.kennung]));
    zeige('/katalog/hilfen');
    fireEvent.click(screen.getByRole('button', { name: 'Im Baukasten verwenden' }));
    expect(spy).toHaveBeenCalledWith(M1.kennung);
    expect(ort()).toBe('/');
  });

  it('Mehrere Methoden: Auswahl bestimmt, welche in den Baukasten geht; der Knopf nennt sie', () => {
    const spy = vi.spyOn(CATALOG, 'queueBlockForPlanner');
    localStorage.setItem(SCHLUESSEL, JSON.stringify([M1.kennung, M2.kennung, M3.kennung]));
    zeige('/katalog/hilfen');
    const leiste = screen.getByRole('region', { name: 'Merkliste' });
    fireEvent.change(within(leiste).getByLabelText('Für den Baukasten'), { target: { value: M2.kennung } });
    fireEvent.click(within(leiste).getByRole('button', { name: `${M2.name} im Baukasten verwenden` }));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(M2.kennung);
    expect(ort()).toBe('/');
  });

  it('Nur Hilfen gemerkt: Knopf gesperrt, Hinweis sichtbar', () => {
    localStorage.setItem(SCHLUESSEL, JSON.stringify([hilfen[0].kennung]));
    zeige('/katalog/hilfen');
    const leiste = screen.getByRole('region', { name: 'Merkliste' });
    expect((within(leiste).getByRole('button', { name: 'Im Baukasten verwenden' }) as HTMLButtonElement).disabled).toBe(true);
    expect(leiste.textContent).toContain('Hilfen lassen sich nicht einzeln in den Baukasten übernehmen.');
  });

  it('Die Vergleichsauswahl bietet die Wahl der anderen Auswahl nicht an', () => {
    localStorage.setItem(SCHLUESSEL, JSON.stringify([M1.kennung, M2.kennung, M3.kennung]));
    zeige('/katalog/hilfen');
    const leiste = screen.getByRole('region', { name: 'Merkliste' });
    const werte = (l: string) => [...(within(leiste).getByLabelText(l) as HTMLSelectElement).options].map((o) => o.value);
    expect(werte('Erste Methode')).not.toContain(M2.kennung);
    expect(werte('Zweite Methode')).not.toContain(M1.kennung);
  });

  it('Schreiben scheitert, Lesen geht: Umschaltungen bleiben im Arbeitsspeicher erhalten', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('gesperrt');
    });
    const { container } = zeige('/katalog/hilfen');
    fireEvent.click(container.querySelector<HTMLButtonElement>('article button[aria-pressed="false"]')!);
    expect(screen.getByRole('region', { name: 'Merkliste' }).textContent).toContain('1 gemerkt');
    expect(container.querySelector('article button[aria-pressed="true"]')!.getAttribute('aria-label')).toMatch(/^Gemerkt/);
  });

  it('Layout: Die Leiste hängt in der Methodenansicht am Rahmen', () => {
    localStorage.setItem(SCHLUESSEL, JSON.stringify([M1.kennung]));
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <ProfileProvider initial={PROFILE}>
          <MemoryRouter initialEntries={[`/methoden/${M1.kennung}`]}>
            <Layout>
              <AppRoutes />
            </Layout>
          </MemoryRouter>
        </ProfileProvider>
      </SuchdatenProvider>
    );
    expect(screen.getByRole('region', { name: 'Merkliste' }).textContent).toContain('1 gemerkt');
  });

  it('Die Leiste erscheint nicht außerhalb des Katalogs', () => {
    localStorage.setItem(SCHLUESSEL, JSON.stringify([M1.kennung]));
    zeige('/');
    expect(screen.queryByRole('region', { name: 'Merkliste' })).toBeNull();
  });

  it('Weiterleitung: eine alte Kennung im Speicher erscheint als neue', () => {
    const [alt, neu] = Object.entries(BUNDLE.weiterleitungen!)[0];
    localStorage.setItem(SCHLUESSEL, JSON.stringify([alt]));
    zeige('/katalog/hilfen');
    expect(screen.getByRole('region', { name: 'Merkliste' }).textContent).toContain(BUNDLE.bausteine.find((b) => b.kennung === neu)!.name);
  });

  it('Unbekannte Kennungen fallen weg', () => {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(['gibt-es-nicht', M1.kennung]));
    zeige('/katalog/hilfen');
    expect(screen.getByRole('region', { name: 'Merkliste' }).textContent).toContain('1 gemerkt');
  });

  it('Speicherfehler: kein Fehler, Liste leer', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('gesperrt');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('gesperrt');
    });
    expect(() => zeige('/katalog/hilfen')).not.toThrow();
    expect(screen.queryByRole('region', { name: 'Merkliste' })).toBeNull();
  });
});

describe('Teilbarer Vergleich', () => {
  it('?a=unbekannt&b=<k>: Vergleich mit Vorbelegung für a, b aus der Adresse', () => {
    zeige(`/vergleich?a=unbekannt&b=${M2.kennung}`);
    const b = screen.getByLabelText('Methode B') as HTMLSelectElement;
    const a = screen.getByLabelText('Methode A') as HTMLSelectElement;
    expect(b.value).toBe(M2.kennung);
    expect(a.value).toBe(CATALOG.comparePair[0]);
  });

  it('Die Auswahl wird in die Adresse zurückgeschrieben', () => {
    zeige(`/vergleich?a=${M1.kennung}&b=${M2.kennung}`);
    fireEvent.change(screen.getByLabelText('Methode A'), { target: { value: M3.kennung } });
    expect(ort()).toBe(`/vergleich?a=${M3.kennung}&b=${M2.kennung}`);
  });
});
