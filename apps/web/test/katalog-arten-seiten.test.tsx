import path from 'node:path';
import { readFileSync } from 'node:fs';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { fmt4 } from '@fmt/core';
import { ladeMusterRegister } from '@fmt/core/fmt4-laden';
import { SuchdatenProvider } from '../src/data/SuchdatenContext.js';
import { ProfileProvider } from '../src/data/ProfileContext.js';
import { vergissMuster } from '../src/data/musterDaten.js';
import { KLASSE_GERUEST, katalogArten, type ArtId } from '../src/data/katalogArten.js';
import { BUNDLE, SUCHKERN, labelOf } from './katalogMock.js';
import { PROFILE, ROOT } from './suchkern-hilfe.js';

vi.mock('../src/data/CatalogContext.js', async () => {
  const { CATALOG: C } = await import('./katalogMock.js');
  return { useCatalog: () => C };
});

// Nur die Katalog-Arten; der Baukasten bleibt außen vor.
vi.mock('../src/pages/PlannerPage.js', () => ({ PlannerPage: () => <h1>Baukasten</h1> }));

import { AppRoutes } from '../src/App.js';

const ANSICHT = fmt4.musterAnsicht(ladeMusterRegister(path.join(ROOT, 'data')), {
  label: labelOf,
  methodeName: (k) => BUNDLE.bausteine.find((b) => b.kennung === k)?.name
});

const ARTEN = katalogArten({
  bundle: BUNDLE,
  muster: ANSICHT,
  profile: PROFILE,
  istGeruest: (k) => SUCHKERN.typisierung?.methoden[k]?.klasse === KLASSE_GERUEST
});
const art = (id: ArtId) => ARTEN.find((a) => a.id === id)!;

function Ort() {
  const o = useLocation();
  return <output data-testid="ort">{o.pathname + o.search + o.hash}</output>;
}

function zeige(url: string) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (u: string) => {
      const body = u.startsWith('/api/ansaetze') ? { arten: ANSICHT.arten, ansaetze: ANSICHT.ansaetze } : { regeln: ANSICHT.regeln, muster: ANSICHT.muster };
      return { ok: true, status: 200, json: async () => body } as Response;
    })
  );
  return render(
    <SuchdatenProvider initial={SUCHKERN}>
      <ProfileProvider initial={PROFILE}>
        <MemoryRouter initialEntries={[url]}>
          <AppRoutes />
          <Ort />
        </MemoryRouter>
      </ProfileProvider>
    </SuchdatenProvider>
  );
}
const ort = () => screen.getByTestId('ort').textContent;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vergissMuster();
});

describe('Katalog-Arten als eigene Seiten', () => {
  it('Großformen: genau so viele Einträge wie die Art zählt, ohne Klasse-Filter und ohne Eintrag in der Adresse', () => {
    const { container } = zeige('/katalog/grossformen');
    const n = art('grossformen').anzahl!;
    expect(n).toBeGreaterThan(0);
    expect(container.querySelectorAll('.method-card').length).toBe(n);
    expect(screen.getByTestId('trefferzahl').textContent).toMatch(new RegExp(`^${n} von ${n} `));
    expect(document.getElementById('kat-klasse')).toBeNull();
    // Die Voreinstellung steht weder als entfernbarer Filter noch in der Adresse.
    expect(screen.queryByRole('button', { name: /^Art .*entfernen$/ })).toBeNull();
    expect(ort()).toBe('/katalog/grossformen');
    // Ein weiterer Filter wirkt zusätzlich zur Voreinstellung; nur er steht in der Adresse.
    fireEvent.change(screen.getByLabelText('Suche nach Name, Synonym oder Phase'), { target: { value: 'projekt' } });
    expect(ort()).toBe('/katalog/grossformen?text=projekt');
    expect(container.querySelectorAll('.method-card').length).toBeLessThanOrEqual(n);
  });

  it('Hilfen: zeigt die 5 Hilfen, ohne Umschaltung Methoden / Hilfen', () => {
    const { container } = zeige('/katalog/hilfen');
    expect(art('hilfen').anzahl).toBe(5);
    expect(container.querySelectorAll('.method-card').length).toBe(5);
    expect(screen.queryByRole('group', { name: 'Methoden / Hilfen' })).toBeNull();
    expect(ort()).toBe('/katalog/hilfen');
  });

  it('Methoden: die Umschaltung „Methoden und Hilfen / Methoden / Hilfen“ bleibt', () => {
    zeige('/katalog/methoden');
    expect(screen.getByRole('group', { name: 'Methoden / Hilfen' })).toBeTruthy();
    expect(document.getElementById('kat-klasse')).toBeTruthy();
  });

  it('Hilfen: Schlüssel der Voreinstellung in der Adresse werden beim Öffnen entfernt, andere Filter bleiben', () => {
    zeige('/katalog/hilfen?eintragsart=methode&text=projekt');
    expect(ort()).toBe('/katalog/hilfen?text=projekt');
  });

  it('Methodenkarte: Die Kachel-Absatzregel trifft ihre Beschreibung nicht', () => {
    const { container } = zeige('/katalog/hilfen');
    const karte = container.querySelector('.method-card')!;
    expect(karte.classList.contains('kachel')).toBe(true);
    const beschreibung = karte.querySelector('.method-card-desc');
    expect(beschreibung).toBeTruthy();
    // Dieselbe Auswahl wie in kacheln.css: Die Kachel-Regeln gelten nur für den Link der Übersicht.
    expect(beschreibung!.matches('a.kachel p')).toBe(false);
    expect(karte.matches('a.kachel')).toBe(false);
    expect(readFileSync(path.join(__dirname, '../src/styles/kacheln.css'), 'utf8')).toContain('a.kachel p {');
  });

  it('Methodenkarten tragen den Rahmen der Kachel', () => {
    const { container } = zeige('/katalog/hilfen');
    for (const k of container.querySelectorAll('.method-card')) expect(k.classList.contains('kachel')).toBe(true);
  });

  it('Ablaufmuster: /katalog/ablaufmuster/<id> öffnet die Details; nur Muster, keine Ansätze', async () => {
    const m = ANSICHT.muster[0];
    zeige(`/katalog/ablaufmuster/${m.id}`);
    expect(await screen.findByRole('region', { name: m.label })).toBeTruthy();
    expect(screen.queryByRole('list', { name: /^Ansätze:/ })).toBeNull();
  });

  it('Ablaufmuster: Klick auf eine Kachel setzt den Pfad, ein zweiter Klick schließt', async () => {
    const m = ANSICHT.muster.find((x) => x.id === 'sequence.inquiry_5e')!;
    zeige('/katalog/ablaufmuster');
    const kachel = await screen.findByRole('button', { name: new RegExp(m.label.replace(/[()]/g, '\\$&')) });
    fireEvent.click(kachel);
    expect(ort()).toBe(`/katalog/ablaufmuster/${m.id}`);
    expect(screen.getByRole('region', { name: m.label })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(m.label.replace(/[()]/g, '\\$&')) }));
    expect(ort()).toBe('/katalog/ablaufmuster');
  });

  it('Ansätze: /katalog/ansaetze/<id> öffnet die Details; nur Ansätze, keine Muster', async () => {
    const a = ANSICHT.ansaetze.find((x) => x.id === 'approach.genetisch')!;
    zeige(`/katalog/ansaetze/${a.id}`);
    expect(await screen.findByRole('region', { name: a.name })).toBeTruthy();
    expect(screen.queryByRole('list', { name: 'Ablaufmuster im Baukasten' })).toBeNull();
  });

  it.each([
    ['/katalog/ablaufmuster#sequence.inquiry_5e', '/katalog/ablaufmuster/sequence.inquiry_5e', 'Forschend-entdeckend (5E)'],
    ['/katalog/ablaufmuster?kette=fuenf-e', '/katalog/ablaufmuster/sequence.inquiry_5e', 'Forschend-entdeckend (5E)'],
    ['/ablaufmuster?kette=fuenf-e', '/katalog/ablaufmuster/sequence.inquiry_5e', 'Forschend-entdeckend (5E)'],
    ['/katalog/ablaufmuster#approach.genetisch', '/katalog/ansaetze/approach.genetisch', 'Genetisch'],
    ['/katalog/ansaetze#approach.genetisch', '/katalog/ansaetze/approach.genetisch', 'Genetisch']
  ])('alte Sprungmarke %s führt auf %s', async (von, nach, name) => {
    zeige(von);
    await screen.findByRole('region', { name });
    expect(ort()).toBe(nach);
  });

  it.each([
    ['/katalog/ablaufmuster#ansaetze', '/katalog/ansaetze'],
    ['/katalog/ablaufmuster#muster', '/katalog/ablaufmuster'],
    ['/katalog/ansaetze#ansaetze', '/katalog/ansaetze'],
    ['/katalog/ansaetze#muster', '/katalog/ablaufmuster']
  ])('alte Sprungmarke der Abschnitte %s führt auf %s', async (von, nach) => {
    zeige(von);
    await vi.waitFor(() => expect(ort()).toBe(nach));
  });

  it('Facetten: eine Zeile je Methodenfacette, dazu die W-Felder', () => {
    zeige('/katalog/facetten');
    const tabelle = screen.getByRole('table', { name: 'Alle Facetten' });
    expect(within(tabelle).getAllByTestId(/^facette-/).length).toBe(PROFILE.facetten.length);
    expect(screen.getAllByText(PROFILE.wFelder[0].name).length).toBeGreaterThan(0);
  });

  it.each(['methoden', 'grossformen', 'hilfen', 'ablaufmuster', 'ansaetze', 'teilgruppen', 'facetten'] as ArtId[])(
    'Kopf der Art %s: Titel, Satz, Zahl aus katalogArten und Brotkrume',
    async (id) => {
      const a = art(id);
      zeige(a.pfad);
      const kopf = await screen.findByTestId('art-kopf');
      expect(within(kopf).getByRole('heading', { level: 1 }).textContent).toBe(a.titel);
      expect(kopf.textContent).toContain(a.satz);
      await vi.waitFor(() => expect(within(kopf).getByTestId('art-kennzahlen').textContent).toMatch(new RegExp(`^${a.anzahl}\\b`)));
      const krume = within(kopf).getByRole('navigation', { name: 'Brotkrume' });
      expect(within(krume).getByRole('link', { name: 'Katalog' }).getAttribute('href')).toBe('/katalog');
      expect(krume.textContent).toContain(`Katalog › ${a.titel}`);
      expect(screen.getAllByRole('heading', { level: 1 }).length).toBe(1);
    }
  );

  it('Kennzahlenzeile der Methoden nennt die kuratierten', () => {
    zeige('/katalog/methoden');
    const m = art('methoden');
    expect(screen.getByTestId('art-kennzahlen').textContent).toBe(`${m.anzahl} · ${m.geprueft!.anzahl} kuratiert`);
  });

  it('Systematik verlinkt die Katalog-Arten', () => {
    zeige('/systematik');
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    for (const p of ['/katalog/facetten', '/katalog/teilgruppen', '/katalog/ablaufmuster', '/katalog/ansaetze', '/katalog/methoden']) expect(hrefs).toContain(p);
  });
});
