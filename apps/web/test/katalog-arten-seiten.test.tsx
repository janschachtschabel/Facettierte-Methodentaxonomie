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
import { MERKMAL_GRUPPEN } from '../src/components/matrix/matrixRechnung.js';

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
    // Dieselbe Auswahl wie in kacheln.css: Die Kachel-Regeln gelten nur für die Kacheln der Übersicht.
    expect(beschreibung!.matches('.kacheln > .kachel p')).toBe(false);
    expect(karte.matches('.kacheln > .kachel')).toBe(false);
    expect(readFileSync(path.join(__dirname, '../src/styles/kacheln.css'), 'utf8')).toContain('.kacheln > .kachel p {');
  });

  it('Übersicht: Die Kachel „Quellen & Belege“ bekommt dieselben Maße wie die Kacheln der Arten', () => {
    const { container } = zeige('/katalog');
    const kacheln = [...container.querySelectorAll('.kacheln > .kachel')];
    const platzhalter = kacheln.find((k) => k.querySelector('h2')?.textContent === 'Quellen & Belege')!;
    expect(platzhalter.tagName).toBe('A');
    expect(kacheln.filter((k) => k.tagName === 'A').length).toBe(9);
    const css = readFileSync(path.join(__dirname, '../src/styles/kacheln.css'), 'utf8');
    // Polster und Abstände hängen an .kacheln > .kachel, nicht nur am Link.
    expect(css).toMatch(/\.kacheln > \.kachel \{\s*padding: 16px 16px 14px;/);
    expect(css).not.toMatch(/(^|\n)a\.kachel( h2| p)? \{/);
    expect(platzhalter.matches('.kacheln > .kachel')).toBe(true);
    expect(platzhalter.querySelector('h2')!.matches('.kacheln > .kachel h2')).toBe(true);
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

  it('Facetten: ?wfeld= wählt das W-Feld; ein unbekannter Wert wählt „Lernende“', () => {
    zeige('/katalog/facetten?wfeld=zeit');
    const gruppe = screen.getByRole('group', { name: 'W-Felder' });
    expect(within(gruppe).getByRole('button', { name: /^Zeit/ }).getAttribute('aria-pressed')).toBe('true');
    cleanup();
    zeige('/katalog/facetten?wfeld=gibtesnicht');
    expect(within(screen.getByRole('group', { name: 'W-Felder' })).getByRole('button', { name: /^Lernende/ }).getAttribute('aria-pressed')).toBe('true');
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

  // Je Art: Einträge mit Name und dem, was sonst durchsucht wird; wie sich ein Eintrag auf der Seite finden lässt.
  const MERKMALE = MERKMAL_GRUPPEN.flatMap((g) => g.merkmale);
  const SUCHFAELLE: Array<[string, string, Array<{ name: string; text: string; da: () => boolean }>]> = [
    ['Ablaufmuster', '/katalog/ablaufmuster', ANSICHT.muster.map((m) => ({ name: m.label, text: JSON.stringify(m), da: () => kachelDa(m.label) }))],
    ['Ansätze', '/katalog/ansaetze', ANSICHT.ansaetze.map((a) => ({ name: a.name, text: JSON.stringify(a), da: () => kachelDa(a.name) }))],
    [
      'Teilgruppen',
      '/katalog/differenzierung',
      MERKMALE.map((m) => ({ name: m.name, text: JSON.stringify(m), da: () => within(screen.getByRole('complementary', { name: 'Auswahl' })).queryByLabelText(m.name) !== null }))
    ],
    ['Facetten', '/katalog/facetten', PROFILE.facetten.map((f) => ({ name: f.label, text: JSON.stringify(f), da: () => screen.queryByTestId(`facette-${f.id}`) !== null }))]
  ];
  // Kacheln über den Titel im Knopf finden: getByRole je Eintrag wäre bei vielen Kacheln quadratisch langsam (CI-Zeitgrenze).
  const kachelDa = (name: string) =>
    Array.from(document.querySelectorAll('button .kachel-titel')).some((t) => t.textContent === name);

  it.each(SUCHFAELLE)('%s: „Suchen“ filtert nach dem Namen und zählt „n von m“', async (_titel, url, eintraege) => {
    zeige(url);
    const feld = (await screen.findByRole('searchbox', { name: 'Suchen' })) as HTMLInputElement;
    expect(feld.type).toBe('search');
    const zahl = screen.getByTestId('art-treffer');
    await vi.waitFor(() => expect(zahl.textContent).toBe(`${eintraege.length} von ${eintraege.length}`));
    expect(eintraege.every((e) => e.da())).toBe(true);
    const gesucht = eintraege[0];
    const q = gesucht.name.toLowerCase();
    const andere = eintraege.find((e) => !e.text.toLowerCase().includes(q))!;
    fireEvent.change(feld, { target: { value: gesucht.name } });
    const n = Number(zahl.textContent!.match(/^(\d+) von /)![1]);
    expect(zahl.textContent).toBe(`${n} von ${eintraege.length}`);
    expect(n).toBeGreaterThanOrEqual(1);
    expect(n).toBeLessThan(eintraege.length);
    expect(gesucht.da()).toBe(true);
    expect(andere.da()).toBe(false);
    // Kein Treffer: ein Satz statt einer leeren Liste.
    fireEvent.change(feld, { target: { value: 'xyzxyz' } });
    expect(zahl.textContent).toBe(`0 von ${eintraege.length}`);
    expect(screen.getByText('Keine Treffer.')).toBeTruthy();
    fireEvent.change(feld, { target: { value: '' } });
    expect(eintraege.every((e) => e.da())).toBe(true);
  });

  it('Kennzahlenzeile der Methoden nennt die kuratierten', () => {
    zeige('/katalog/methoden');
    const m = art('methoden');
    expect(screen.getByTestId('art-kennzahlen').textContent).toBe(`${m.anzahl} · ${m.geprueft!.anzahl} kuratiert`);
  });

  it('Systematik verlinkt die Katalog-Arten', () => {
    zeige('/systematik');
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    for (const p of ['/katalog/facetten', '/katalog/differenzierung', '/katalog/ablaufmuster', '/katalog/ansaetze', '/katalog/methoden']) expect(hrefs).toContain(p);
  });
});
