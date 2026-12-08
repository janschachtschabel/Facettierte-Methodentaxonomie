import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { fmt4 } from '@fmt/core';
import { ProfilVergleichGrafik, profilStatus, profilVergleich, zusammenfassung, type ProfilZeile } from '../src/components/profil/ProfilVergleich.js';
import { SuchdatenProvider } from '../src/data/SuchdatenContext.js';
import { ProfileProvider } from '../src/data/ProfileContext.js';
import { ComparePage } from '../src/pages/ComparePage.js';
import { CATALOG, SUCHKERN } from './katalogMock.js';
import { PROFILE } from './suchkern-hilfe.js';

vi.mock('../src/data/CatalogContext.js', async () => {
  const { CATALOG: C } = await import('./katalogMock.js');
  return { useCatalog: () => C };
});

afterEach(() => cleanup());

const anzeige = (k: string) => fmt4.profilAusBuendel(PROFILE, k)!;
const SPANNEN = {
  a: { personen: { min: 9, max: 36, einheit: 'Personen' as const }, dauer: { min: 45, max: 90, einheit: 'Minuten' as const } },
  b: { personen: { min: 2, max: 2, einheit: 'Personen' as const }, dauer: { min: 30, max: 30, einheit: 'Minuten' as const } }
};
const GRUPPEN = profilVergleich(anzeige('gruppenpuzzle'), anzeige('partnerpuzzle'), PROFILE.wFelder, SPANNEN);
const ALLE = GRUPPEN.flatMap((g) => g.zeilen);
// Eine Facette kann in mehreren W-Feldern stehen; für Abfragen per Testkennung nur einmalige Zeilen wählen.
const einmalig = (z: ProfilZeile) => ALLE.filter((y) => y.id === z.id).length === 1;
const mit = (s: ProfilZeile['status']) => ALLE.find((z) => z.status === s && einmalig(z))!;

const zeige = () => render(<ProfilVergleichGrafik gruppen={GRUPPEN} nameA="Gruppenpuzzle" nameB="Partnerpuzzle" />);
const zeileVon = (id: string) => screen.getByTestId(`profil-${id}`);

describe('Profilvergleich: Status je Facette (reine Funktion)', () => {
  it('gleich, verschieden, nur A, nur B', () => {
    expect(profilStatus(['x'], ['x'])).toBe('gleich');
    expect(profilStatus(['x', 'y'], ['y', 'x'])).toBe('gleich');
    expect(profilStatus(['x'], ['y'])).toBe('verschieden');
    expect(profilStatus(['x', 'y'], ['x'])).toBe('verschieden');
    expect(profilStatus(['x'], [])).toBe('nurA');
    expect(profilStatus([], ['y'])).toBe('nurB');
  });

  it('ordnet die Facetten zweier echter Methoden nach W-Feldern', () => {
    const ids = GRUPPEN.map((g) => g.id);
    expect(ids).toEqual(PROFILE.wFelder.map((w) => w.id).filter((id) => ids.includes(id)));
    expect(ALLE.every((z) => z.a.length + z.b.length > 0)).toBe(true);
    for (const s of ['gleich', 'verschieden'] as const) expect(mit(s), s).toBeDefined();
    const gr = ALLE.find((z) => z.id === 'gruppengroesse')!;
    expect(gr).toMatchObject({ a: ['9 bis 36 Personen'], b: ['2 Personen'], status: 'verschieden' });
    expect(GRUPPEN.find((g) => g.id === 'lernende')!.zeilen[0].id).toBe('gruppengroesse');
  });

  it('Spanne ohne Obergrenze und Einzahl', () => {
    const g = profilVergleich(undefined, undefined, PROFILE.wFelder, { a: { personen: { min: 1, max: null, einheit: 'Personen' } } });
    expect(g.flatMap((x) => x.zeilen)[0].a).toEqual(['ab 1 Person, ohne Obergrenze']);
  });

  it('zählt je W-Feld und gesamt', () => {
    const z = zusammenfassung(GRUPPEN);
    expect(z.gesamt.gleich + z.gesamt.verschieden + z.gesamt.nurA + z.gesamt.nurB).toBe(ALLE.length);
    expect(z.gemeinsam).toBe(z.gesamt.gleich + z.gesamt.verschieden);
    expect(z.jeGruppe).toHaveLength(GRUPPEN.length);
  });
});

describe('Profilvergleich: Darstellung', () => {
  it('zeigt Werte beider Methoden im Klartext, Status als Text und Form, Spannen als Balken', () => {
    zeige();
    expect(screen.getByRole('figure', { name: 'Grafik: Profilvergleich' })).toBeTruthy();
    const gr = zeileVon('gruppengroesse');
    expect(gr.textContent).toContain('9 bis 36 Personen');
    expect(gr.textContent).toContain('Gruppengröße');
    expect(gr.querySelector('svg[data-status="verschieden"]')).toBeTruthy();
    expect(gr.querySelectorAll('[data-balken]')).toHaveLength(2);
    expect(zeileVon(mit('gleich').id).textContent).toContain('gleich');
    expect(within(gr).getAllByText(/Gruppenpuzzle/).length).toBeGreaterThan(0);
  });

  it('Überschriften je W-Feld mit seiner Frage in fester Reihenfolge; keine Sichten, Versionen oder F-Codes', () => {
    zeige();
    const ueberschriften = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent ?? '');
    GRUPPEN.forEach((g, i) => {
      expect(ueberschriften[i]).toContain(g.label);
      if (g.frage) expect(ueberschriften[i]).toContain(g.frage);
    });
    expect(document.body.textContent).not.toMatch(/FMT|\bF[0-5][0-9]\b|Sicht|Merkmal/);
  });

  it('Zusammenfassung je W-Feld und Gesamtzeile', () => {
    zeige();
    const z = zusammenfassung(GRUPPEN);
    const kacheln = within(screen.getByRole('list', { name: 'Zusammenfassung je W-Feld' })).getAllByRole('listitem');
    expect(kacheln).toHaveLength(GRUPPEN.length);
    const erste = z.jeGruppe[0];
    expect(kacheln[0].textContent).toContain(`${erste.gleich} gleich`);
    expect(kacheln[0].textContent).toContain(`${erste.nurB} nur B`);
    expect(screen.getByText(`${z.gemeinsam} Facetten gemeinsam, davon ${z.gesamt.gleich} gleich`, { exact: false })).toBeTruthy();
  });

  it('Filter: Alle, Nur Unterschiede, Nur Gemeinsames', () => {
    zeige();
    const knopf = (n: RegExp) => screen.getByRole('button', { name: n });
    const gleich = mit('gleich').id;
    expect(knopf(/^Alle/).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(knopf(/^Nur Unterschiede/));
    expect(screen.queryByTestId(`profil-${gleich}`)).toBeNull();
    expect(screen.getByTestId('profil-gruppengroesse')).toBeTruthy();
    fireEvent.click(knopf(/^Nur Gemeinsames/));
    expect(screen.getByTestId(`profil-${gleich}`)).toBeTruthy();
    const einseitig = ALLE.find((z) => (z.status === 'nurA' || z.status === 'nurB') && einmalig(z));
    if (einseitig) expect(screen.queryByTestId(`profil-${einseitig.id}`)).toBeNull();
    fireEvent.click(knopf(/^Alle/));
    if (einseitig) expect(screen.getByTestId(`profil-${einseitig.id}`)).toBeTruthy();
  });

  it('keine wertenden Wörter; Hinweis auf ungeprüfte Daten hinter dem Info-Knopf', () => {
    zeige();
    const figur = screen.getByRole('figure', { name: 'Grafik: Profilvergleich' });
    fireEvent.click(within(figur).getByRole('button', { name: /^Info:/ }));
    const kopie = figur.cloneNode(true) as HTMLElement;
    kopie.querySelectorAll('.pv-wert').forEach((w) => w.remove());
    const text = kopie.textContent ?? '';
    expect(text).toMatch(/ungeprüft/);
    for (const wort of ['passend', 'geeignet', 'empfohlen', 'besser']) expect(text.toLowerCase()).not.toContain(wort);
  });
});

describe('Profilvergleich auf der Vergleichsseite', () => {
  it('steht oben, vor der Tabelle der Eigenschaften', () => {
    CATALOG.comparePair = ['gruppenpuzzle', 'partnerpuzzle'];
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <ProfileProvider initial={PROFILE}>
          <MemoryRouter>
            <ComparePage />
          </MemoryRouter>
        </ProfileProvider>
      </SuchdatenProvider>
    );
    const figur = screen.getByRole('figure', { name: 'Grafik: Profilvergleich' });
    const tab = screen.getByRole('table', { name: 'Eigenschaften im Vergleich' });
    expect(figur.compareDocumentPosition(tab) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const details = screen.getByText(/Kurzprofil im Netz und Steuerungsprofile/).closest('details')!;
    expect(details.open).toBe(false);
    expect(tab.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }, 60_000);
});
