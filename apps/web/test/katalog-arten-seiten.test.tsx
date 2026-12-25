import { dauer } from '../src/components/MethodenKachel.js';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { fmt4 } from '@fmt/core';
import { ladeMusterRegister } from '@fmt/core/fmt4-laden';
import { SuchdatenProvider } from '../src/data/SuchdatenContext.js';
import { ProfileProvider } from '../src/data/ProfileContext.js';
import { KACHELN_JE_SCHUB, vergissKachelLaengen } from '../src/components/Kachel.js';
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
  vergissKachelLaengen();
});

describe('Katalog-Arten als eigene Seiten', () => {
  it('Großformen: genau so viele Einträge wie die Art zählt, ohne Klasse-Filter und ohne Eintrag in der Adresse', () => {
    const { container } = zeige('/katalog/grossformen');
    const n = art('grossformen').anzahl!;
    expect(n).toBeGreaterThan(0);
    // Die Seite zeigt zuerst einen Schub Kacheln, die Trefferzahl nennt alle.
    expect(container.querySelectorAll('article.kachel').length).toBe(Math.min(n, KACHELN_JE_SCHUB));
    expect(screen.queryByRole('group', { name: 'Methoden / Hilfen' })).toBeNull();
    expect(screen.getByTestId('trefferzahl').textContent).toMatch(new RegExp(`^${n} von ${n} `));
    expect(document.getElementById('kat-klasse')).toBeNull();
    // Die Voreinstellung steht weder als entfernbarer Filter noch in der Adresse.
    expect(screen.queryByRole('button', { name: /^Art .*entfernen$/ })).toBeNull();
    expect(ort()).toBe('/katalog/grossformen');
    // Ein weiterer Filter wirkt zusätzlich zur Voreinstellung; nur er steht in der Adresse.
    fireEvent.change(screen.getByLabelText('Suche nach Name, Synonym oder Phase'), { target: { value: 'projekt' } });
    expect(ort()).toBe('/katalog/grossformen?text=projekt');
    expect(container.querySelectorAll('article.kachel').length).toBeLessThanOrEqual(n);
  });

  it('Hilfen: zeigt die 5 Hilfen, ohne Umschaltung Methoden / Hilfen', () => {
    const { container } = zeige('/katalog/hilfen');
    expect(art('hilfen').anzahl).toBe(5);
    expect(container.querySelectorAll('article.kachel').length).toBe(5);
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

  it.each(['/katalog/hilfen', '/katalog/ansaetze', '/katalog/ablaufmuster', '/katalog/belege', '/katalog/regeln', '/katalog/facetten', '/katalog/differenzierung?ansicht=regeln'])(
    '%s: jede Kachel hat dieselben Plätze in derselben Reihenfolge',
    async (url) => {
      const { container } = zeige(url);
      await vi.waitFor(() => expect(container.querySelector('.kachel')).toBeTruthy());
      const PLAETZE = ['kachel-kopf', 'kachel-titel', 'kachel-neben', 'kachel-satz', 'kachel-kasten', 'kachel-fuss'];
      for (const k of container.querySelectorAll('.kachel')) {
        const da = [...k.children].map((x) => x.classList[0]);
        expect(da).toEqual(PLAETZE.filter((p) => da.includes(p)));
        for (const p of PLAETZE.filter((x) => x !== 'kachel-neben')) expect(da, k.textContent!).toContain(p);
        expect(k.querySelector('.kachel-kopf svg')).toBeTruthy();
      }
    }
  );

  it('Übersicht: neun gleich große Kacheln mit Symbol und Zahl', () => {
    const { container } = zeige('/katalog');
    const kacheln = [...container.querySelectorAll('.kacheln--uebersicht > a.kachel')];
    expect(kacheln.length).toBe(9);
    for (const k of kacheln) expect(k.querySelector('.kachel-kopf svg')).toBeTruthy();
    // Keine Kachel bekommt eine Sondergröße.
    expect(readFileSync(path.join(__dirname, '../src/styles/kacheln.css'), 'utf8')).not.toMatch(/first-child[^{]*\{[^}]*span/);
  });

  it('Lange Listen: zuerst 48 Kacheln, „Weitere anzeigen“ und „Alle“ zeigen mehr; eine neue Suche beginnt vorn', async () => {
    const { container } = zeige('/katalog/belege');
    const n = () => container.querySelectorAll('.kachel').length;
    expect(n()).toBe(48);
    fireEvent.click(screen.getByRole('button', { name: 'Weitere 48 anzeigen' }));
    expect(n()).toBe(96);
    await vi.waitFor(() => expect(container.querySelectorAll('.kachel')[48]).toBe(document.activeElement));
    // Ein offenes Panel ändert die Länge nicht.
    fireEvent.click(container.querySelectorAll('.kachel')[60]!);
    expect(n()).toBe(96);
    fireEvent.change(screen.getByLabelText('Suchen'), { target: { value: 'lernen' } });
    expect(n()).toBeLessThanOrEqual(48);
  });

  it('Teilgruppen-Regeln: der Umschalter zeigt die Regeln als Kacheln, das Panel nennt die Lernvoraussetzungen', async () => {
    const { container } = zeige('/katalog/differenzierung?source=planner');
    fireEvent.click(await screen.findByRole('button', { name: /^Teilgruppen-Regeln/ }));
    expect(ort()).toBe('/katalog/differenzierung?source=planner&ansicht=regeln');
    expect(container.querySelectorAll('.kachel').length).toBe(art('teilgruppen').anzahl);
    fireEvent.click(screen.getByRole('button', { name: /Sprachstand und Ausdruck/ }));
    expect(screen.getByRole('region', { name: 'Sprachstand und Ausdruck' }).textContent).toContain('dieselbe');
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

  it('Facetten: eine Kachel je Methodenfacette, die Tabelle zeigt eine Zeile je Facette', () => {
    const { container } = zeige('/katalog/facetten');
    fireEvent.click(screen.getByRole('button', { name: `Alle ${PROFILE.facetten.length} anzeigen` }));
    expect(container.querySelectorAll('.kachel').length).toBe(PROFILE.facetten.length);
    fireEvent.click(screen.getByRole('button', { name: 'Tabelle' }));
    const tabelle = screen.getByRole('table', { name: 'Alle Facetten' });
    expect(within(tabelle).getAllByTestId(/^facette-/).length).toBe(PROFILE.facetten.length);
    expect(container.textContent).not.toContain('`');
  });

  it('Facetten: ?wfeld= wählt das W-Feld; ein unbekannter Wert zeigt alle', () => {
    const { container } = zeige('/katalog/facetten?wfeld=zeit');
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'W-Feld', hidden: true }).value).toBe('zeit');
    expect(screen.getByRole('button', { name: 'Filter, 1 gesetzt' })).toBeTruthy();
    expect(container.querySelectorAll('.kachel').length).toBe(PROFILE.facetten.filter((f) => f.w_felder.includes('zeit')).length);
    cleanup();
    zeige('/katalog/facetten?wfeld=gibtesnicht');
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'W-Feld', hidden: true }).value).toBe('');
    fireEvent.change(screen.getByRole('combobox', { name: 'W-Feld', hidden: true }), { target: { value: 'zeit' } });
    fireEvent.click(screen.getByRole('button', { name: /^W-Feld: Zeit entfernen/ }));
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'W-Feld', hidden: true }).value).toBe('');
  });

  it.each(['/katalog/methoden', '/katalog/grossformen', '/katalog/hilfen', '/katalog/ablaufmuster', '/katalog/ansaetze', '/katalog/differenzierung?ansicht=regeln', '/katalog/facetten', '/katalog/belege', '/katalog/belege?ansicht=quellen', '/katalog/regeln'])(
    'Einheitliche Kacheln: %s füllt auf jeder Kachel dieselben Plätze',
    async (pfad) => {
      const { container } = zeige(pfad);
      await vi.waitFor(() => expect(container.querySelector('.kachel')).toBeTruthy());
      for (const k of container.querySelectorAll('.kachel')) {
        for (const platz of ['.kachel-symbol, .kachel-kopf svg', '.kachel-marken', '.kachel-titel', '.kachel-neben', '.kachel-satz', '.kachel-kasten', '.kachel-fuss'])
          expect(k.querySelector(platz), `${platz} fehlt: ${k.textContent!.slice(0, 60)}`).toBeTruthy();
        expect(k.querySelector('.kachel-neben')!.textContent!.trim(), k.textContent!.slice(0, 60)).not.toBe('');
      }
    }
  );

  it('Dauer im Fuß: kurz in Minuten, lange in Stunden', () => {
    expect(dauer({ dauerMin: 5, dauerMax: 180 })).toBe('5–180 min');
    expect(dauer({ dauerMin: 90, dauerMax: 180 })).toBe('1,5–3 h');
    expect(dauer({ dauerMin: 45, dauerMax: 270 })).toBe('0,75–4,5 h');
    expect(dauer({ dauerMin: 90, dauerMax: 270 })).toBe('1,5–4,5 h');
    expect(dauer({ dauerMin: 135, dauerMax: 450 })).toBe('2,25–7,5 h');
    expect(dauer({ dauerMin: 50, dauerMax: 200 })).toBe('50–200 min');
    expect(dauer({ dauerMin: 10, dauerMax: 240 })).toBe('10 min–4 h');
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
      expect(within(krume).getByRole('link', { name: 'Methodenkatalog' }).getAttribute('href')).toBe('/katalog');
      expect(krume.textContent).toContain(`Methodenkatalog › ${a.titel}`);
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
    ['Facetten', '/katalog/facetten', PROFILE.facetten.map((f) => ({ name: f.label, text: JSON.stringify(f), da: () => kachelDa(f.label) }))]
  ];
  // Kacheln über den Titel im Knopf finden: getByRole je Eintrag wäre bei vielen Kacheln quadratisch langsam (CI-Zeitgrenze).
  const kachelDa = (name: string) => {
    const alle = screen.queryByText(/^Alle \d+ anzeigen$/);
    if (alle) fireEvent.click(alle);
    return Array.from(document.querySelectorAll('button .kachel-titel')).some((t) => t.textContent === name);
  };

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
