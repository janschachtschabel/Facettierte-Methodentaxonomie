import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import type { CatalogBundle } from '@fmt/core';
import { SuchdatenProvider } from '../src/data/SuchdatenContext.js';
import { ProfileProvider } from '../src/data/ProfileContext.js';
import { belegAussagen, belegQuellen, belegZahlen, gradZeile } from '../src/data/belege.js';
import { BUNDLE, SUCHKERN } from './katalogMock.js';
import { PROFILE } from './suchkern-hilfe.js';

const zustand = vi.hoisted(() => ({ bundle: null as unknown }));
vi.mock('../src/data/CatalogContext.js', async () => {
  const { CATALOG: C } = await import('./katalogMock.js');
  return { useCatalog: () => ({ ...C, bundle: zustand.bundle }) };
});
vi.mock('../src/pages/PlannerPage.js', () => ({ PlannerPage: () => <h1>Baukasten</h1> }));

import { AppRoutes } from '../src/App.js';

function Ort() {
  const o = useLocation();
  return <output data-testid="ort">{o.pathname + o.search + o.hash}</output>;
}
const ort = () => screen.getByTestId('ort').textContent;

function zeige(url: string, bundle: unknown = BUNDLE) {
  zustand.bundle = bundle;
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
const kacheln = (c: HTMLElement) => c.querySelectorAll('.kachel');

const z = belegZahlen(BUNDLE);
const aussagen = belegAussagen(BUNDLE);
const quellen = belegQuellen(BUNDLE);

afterEach(cleanup);

describe('Seite Quellen & Belege', () => {
  it('Kopf nennt Aussagen und Grade', () => {
    zeige('/katalog/belege');
    expect(screen.getByTestId('art-kennzahlen').textContent).toBe(`${z.aussagen} Evidenzaussagen · ${gradZeile(z)}`);
  });

  it('Ansicht: zwei Knöpfe, aria-pressed, Klick setzt die Adresse', () => {
    zeige('/katalog/belege');
    const gruppe = screen.getByRole('group', { name: 'Ansicht' });
    const a = within(gruppe).getByRole('button', { name: `Evidenzaussagen (${z.aussagen})` });
    const q = within(gruppe).getByRole('button', { name: `Quellen (${z.quellen})` });
    expect(a.getAttribute('aria-pressed')).toBe('true');
    expect(q.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(q);
    expect(ort()).toContain('ansicht=quellen');
    expect(within(screen.getByRole('group', { name: 'Ansicht' })).getByRole('button', { name: /^Quellen/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('Aussagen: eine Kachel je Aussage, Link zur Methode, Grad genannt', () => {
    const { container } = zeige('/katalog/belege');
    const k = container.querySelectorAll('a.kachel');
    expect(k.length).toBe(z.aussagen);
    for (const a of Array.from(k)) expect(a.getAttribute('href')).toMatch(/^\/methoden\/./);
    expect(k[0]!.textContent).toContain('Grad A');
  });

  it('Filter Grad setzt die Adresse und zählt', () => {
    const { container } = zeige('/katalog/belege');
    fireEvent.change(screen.getByLabelText('Grad'), { target: { value: 'B' } });
    expect(ort()).toContain('grad=B');
    expect(kacheln(container).length).toBe(z.jeGrad.B);
    expect(screen.getByTestId('art-treffer').textContent).toBe(`${z.jeGrad.B} von ${z.aussagen}`);
  });

  it('Filter Bezug und Grad zusammen', () => {
    const { container, unmount } = zeige('/katalog/belege?bezug=ohne');
    expect(kacheln(container).length).toBe(z.jeBezug.ohne);
    unmount();
    const r = zeige('/katalog/belege?grad=A&bezug=methode');
    expect(kacheln(r.container).length).toBe(z.gradBezug.A.methode);
  });

  it('Suche nach Methodenname und ohne Treffer', () => {
    const name = aussagen[0]!.methode;
    const mine = aussagen.filter((a) => a.methode === name).length;
    const { container, unmount } = zeige(`/katalog/belege?text=${encodeURIComponent(name)}`);
    expect(kacheln(container).length).toBeGreaterThanOrEqual(mine);
    expect(kacheln(container).length).toBeLessThanOrEqual(z.aussagen);
    unmount();
    const r = zeige('/katalog/belege?text=qqqxyzqqq');
    expect(screen.getByText('Keine Treffer.')).toBeTruthy();
    expect(kacheln(r.container).length).toBe(0);
  });

  it('Filter ?methode= zeigt genau die Aussagen und Quellen dieser Methode, als Chip zum Aufheben', () => {
    const k = aussagen[0]!.kennung;
    const eigene = aussagen.filter((a) => a.kennung === k).length;
    const { container, unmount } = zeige(`/katalog/belege?methode=${k}`);
    expect(kacheln(container).length).toBe(eigene);
    expect(screen.getByTestId('art-treffer').textContent).toBe(`${eigene} von ${z.aussagen}`);
    fireEvent.click(screen.getByRole('button', { name: /^Methode: .* entfernen$/ }));
    expect(ort()).not.toContain('methode=');
    unmount();
    const mitQuelle = quellen.filter((q) => q.methoden.some((m) => m.kennung === k)).length;
    const r = zeige(`/katalog/belege?ansicht=quellen&methode=${k}`);
    expect(kacheln(r.container).length).toBe(mitQuelle);
  });

  it('Link „Quelle öffnen“ nennt den Titel und das neue Fenster', () => {
    zeige('/katalog/belege?ansicht=quellen');
    const q = quellen.find((x) => x.url)!;
    expect(screen.getAllByRole('link', { name: `Quelle öffnen: ${q.titel} (öffnet in neuem Fenster)` }).length).toBeGreaterThanOrEqual(1);
  });

  it('Quellen: Kacheln je Typ mit Methoden-Links, Felder Grad und Bezug fehlen', () => {
    const erwartet = quellen.filter((q) => q.quelltyp === 'wikipedia').length;
    const { container } = zeige('/katalog/belege?ansicht=quellen&quelltyp=wikipedia');
    const k = kacheln(container);
    expect(k.length).toBe(erwartet);
    for (const e of Array.from(k)) expect(e.querySelectorAll('a[href^="/methoden/"]').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByLabelText('Grad')).toBeNull();
    expect(screen.queryByLabelText('Bezug')).toBeNull();
    expect(screen.getByLabelText('Quelltyp')).toBeTruthy();
  });

  it('Wikipedia-Anteil', () => {
    zeige('/katalog/belege');
    fireEvent.click(screen.getByRole('button', { name: 'Info: Über „Quellen & Belege“' }));
    expect(screen.getByTestId('belege-wikipedia').textContent).toContain(`${z.jeQuelltyp.wikipedia} von ${z.nennungen}`);
  });

  it('Wortlaut: ehrlicher Prüfstand, keine Eignungswörter', () => {
    const { container } = zeige('/katalog/belege');
    fireEvent.click(screen.getByRole('button', { name: 'Info: Über „Quellen & Belege“' }));
    const kopie = container.cloneNode(true) as HTMLElement;
    kopie.querySelectorAll('[data-daten]').forEach((n) => n.remove());
    const text = kopie.textContent ?? '';
    expect(text).toContain('heutige Einstufung');
    expect(text).toContain('fachlich ungeprüft');
    expect(text).toContain('vier Vertrauensstufen');
    expect(text).toContain('noch nicht in den Daten');
    expect(text).not.toMatch(/geeignet|empfohlen/i);
  });

  it('Überschriften springen nicht: h1, dann h2 für die Kacheln', () => {
    const { container } = zeige('/katalog/belege');
    expect(container.querySelector('h3')).toBeNull();
    expect(container.querySelectorAll('.kachel h2').length).toBe(z.aussagen);
  });

  it('Unbekannte Filterwerte zeigen alles in der Ansicht Aussagen', () => {
    const { container } = zeige('/katalog/belege?grad=Z&ansicht=x&quelltyp=blog');
    expect(kacheln(container).length).toBe(z.aussagen);
    expect(screen.getByRole('button', { name: /^Evidenzaussagen/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('Unsichere Quellenadresse: kein Link, Titel bleibt', () => {
    const b = JSON.parse(JSON.stringify(BUNDLE)) as CatalogBundle;
    const mit = b.bausteine.find((x) => (x.quellen?.length ?? 0) > 0)!;
    mit.quellen![0] = { ...mit.quellen![0]!, titel: 'Unsichere Quelle XY', url: 'javascript:alert(1)' };
    const { container } = zeige('/katalog/belege?ansicht=quellen&text=Unsichere', b);
    const k = kacheln(container);
    expect(k.length).toBe(1);
    expect(k[0]!.textContent).toContain('Unsichere Quelle XY');
    expect(container.querySelector('a[href^="javascript"]')).toBeNull();
    expect(within(k[0] as HTMLElement).queryByText('Quelle öffnen')).toBeNull();
  });

  it('Laden: „Lade Belege …“ und „…“ im Kopf', () => {
    zeige('/katalog/belege', null);
    expect(screen.getByText('Lade Belege …')).toBeTruthy();
    expect(screen.getByTestId('art-kennzahlen').textContent).toBe('…');
  });
});
