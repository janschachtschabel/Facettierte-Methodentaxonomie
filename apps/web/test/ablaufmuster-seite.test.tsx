import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { fmt4 } from '@fmt/core';
import { ladeMusterRegister } from '@fmt/core/fmt4-laden';
import { AblaufmusterPage } from '../src/pages/AblaufmusterPage.js';
import { vergissMuster } from '../src/data/musterDaten.js';
import { ROOT } from './suchkern-hilfe.js';

const DATA = path.join(ROOT, 'data');
const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8'));
const ANSICHT = fmt4.musterAnsicht(ladeMusterRegister(DATA), {
  label: (schema, code) => {
    const s = BUNDLE.schemes.find((x: { id: string }) => x.id === schema);
    return (s?.werte || []).find((w: { id: string }) => w.id === code)?.label;
  },
  methodeName: (k) => BUNDLE.bausteine.find((b: { kennung: string }) => b.kennung === k)?.name
});

function mitDaten() {
  const fetchMock = vi.fn(async (url: string) => {
    const body = url.startsWith('/api/ansaetze')
      ? { arten: ANSICHT.arten, ansaetze: ANSICHT.ansaetze }
      : { regeln: ANSICHT.regeln, muster: ANSICHT.muster };
    return { ok: true, status: 200, json: async () => body } as Response;
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const zeige = (url = '/ablaufmuster') => {
  mitDaten();
  return render(
    <MemoryRouter initialEntries={[url]}>
      <AblaufmusterPage />
    </MemoryRouter>
  );
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vergissMuster();
  window.history.replaceState(null, '', '/');
});

describe('Seite Ablaufmuster und Ansätze', () => {
  it('Kacheln der Muster in zwei Gruppen: 16 im Baukasten, 8 Entwurf', async () => {
    zeige();
    const imBk = await screen.findByRole('list', { name: 'Ablaufmuster im Baukasten' });
    expect(within(imBk).getAllByRole('button').length).toBe(16);
    const entwurf = screen.getByRole('list', { name: 'Ablaufmuster im Entwurf' });
    expect(within(entwurf).getAllByRole('button').length).toBe(8);
    expect(entwurf.closest('section')!.textContent).toContain('noch nicht im Baukasten');
  });

  it('Klick auf eine Musterkachel zeigt die Schritte mit Rolle, Zeitanteil, Lernfunktion und Nachweis', async () => {
    zeige();
    const kachel = await screen.findByRole('button', { name: /Forschend-entdeckend \(5E\)/ });
    fireEvent.click(kachel);
    expect(kachel.getAttribute('aria-expanded')).toBe('true');
    const details = screen.getByRole('region', { name: 'Forschend-entdeckend (5E)' });
    const m = ANSICHT.muster.find((x) => x.id === 'sequence.inquiry_5e')!;
    const schritte = within(details).getByRole('list', { name: 'Schritte' });
    expect(within(schritte).getAllByRole('listitem').length).toBe(m.schritte.length);
    expect(schritte.textContent).toContain(m.schritte[0].label);
    expect(schritte.textContent).toContain(`${m.schritte[0].zeitanteil} %`);
    expect(schritte.textContent).toContain(m.schritte[0].funktionen[0].label);
    expect(schritte.textContent).toContain('Hier zeigt sich der Lernerfolg');
    expect(window.location.hash).toBe('#sequence.inquiry_5e');
  });

  it('Muster ohne Nachweisschritt nennt die Lücke; Beispielmethoden verlinken die Methode', async () => {
    zeige();
    fireEvent.click(await screen.findByRole('button', { name: /Konzept aufbauen und vernetzen/ }));
    expect(screen.getByRole('region', { name: 'Konzept aufbauen und vernetzen' }).textContent).toContain('Noch kein Schritt, in dem sich der Lernerfolg zeigt');
    fireEvent.click(screen.getByRole('button', { name: /Naturwissenschaftlich untersuchen/ }));
    const r = screen.getByRole('region', { name: 'Naturwissenschaftlich untersuchen' });
    expect(within(r).getAllByRole('link').some((a) => a.getAttribute('href') === '/methoden/freihandexperiment')).toBe(true);
  });

  it('Ansätze als Kacheln nach Art; Klick zeigt Muster und Methoden', async () => {
    zeige();
    for (const art of ANSICHT.arten) {
      const liste = await screen.findByRole('list', { name: `Ansätze: ${art.label}` });
      expect(within(liste).getAllByRole('button').length, art.id).toBe(ANSICHT.ansaetze.filter((a) => a.art === art.id).length);
    }
    fireEvent.click(screen.getByRole('button', { name: /^Spielbasiert,/ }));
    const r = screen.getByRole('region', { name: 'Spielbasiert' });
    expect(r.textContent).toContain('Spielbasiert lernen');
    expect(within(r).getAllByRole('link').map((a) => a.getAttribute('href'))).toContain('/methoden/rollenspiel');
  });

  it('Sprungmarke und ?kette= öffnen das Muster beim Laden', async () => {
    window.history.replaceState(null, '', '/ablaufmuster#approach.genetisch');
    zeige();
    expect(await screen.findByRole('region', { name: 'Genetisch' })).toBeTruthy();
    cleanup();
    window.history.replaceState(null, '', '/ablaufmuster?kette=fuenf-e');
    zeige('/ablaufmuster?kette=fuenf-e');
    expect(await screen.findByRole('region', { name: 'Forschend-entdeckend (5E)' })).toBeTruthy();
  });

  it('keine Versionsnummern, keine internen Merkmalscodes, keine Eignungswörter im sichtbaren Text', async () => {
    zeige();
    await screen.findByRole('list', { name: 'Ablaufmuster im Baukasten' });
    for (const k of screen.getAllByRole('button', { name: /\(/ }).slice(0, 3)) fireEvent.click(k);
    const t = document.body.textContent ?? '';
    expect(t).not.toMatch(/FMT|\b[234]\.\d\b|\bF\d\d\b|kette_2_1|soll_4_0|sequence\.|approach\./);
    expect(t).not.toMatch(/\b(geeignet|empfohlen|passend)\b/i);
  });

  it('Ladefehler wird genannt', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) }) as Response));
    render(
      <MemoryRouter>
        <AblaufmusterPage />
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('konnten nicht geladen werden'));
  });
});
