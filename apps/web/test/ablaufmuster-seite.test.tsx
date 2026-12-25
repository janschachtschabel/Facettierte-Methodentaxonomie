import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { fmt4 } from '@fmt/core';
import { ladeMusterRegister } from '@fmt/core/fmt4-laden';
import { AblaufmusterPage } from '../src/pages/AblaufmusterPage.js';
import { vergissMuster } from '../src/data/musterDaten.js';
import { ROOT } from './suchkern-hilfe.js';

// Der Kopf der Art liest die Zahlen aus dem Katalog.
vi.mock('../src/data/CatalogContext.js', () => ({ useCatalog: () => ({ bundle: null }) }));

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

function Ort() {
  const o = useLocation();
  return <output data-testid="ort">{o.pathname + o.search + o.hash}</output>;
}
const seiten = (
  <Routes>
    <Route path="/katalog/ablaufmuster/:id?" element={<AblaufmusterPage teil="muster" />} />
    <Route path="/katalog/ansaetze/:id?" element={<AblaufmusterPage teil="ansaetze" />} />
  </Routes>
);
const zeige = (url = '/katalog/ablaufmuster') => {
  mitDaten();
  return render(
    <MemoryRouter initialEntries={[url]}>
      {seiten}
      <Ort />
    </MemoryRouter>
  );
};
const ort = () => screen.getByTestId('ort').textContent;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vergissMuster();
});

describe('Katalog-Arten Ablaufmuster und Ansätze', () => {
  it('Kacheln der Muster in zwei Gruppen: 38 im Baukasten, 4 Entwurf', async () => {
    zeige();
    const imBk = await screen.findByRole('list', { name: 'Ablaufmuster im Baukasten' });
    expect(within(imBk).getAllByRole('button').length).toBe(38);
    const entwurf = screen.getByRole('list', { name: 'Ablaufmuster im Entwurf' });
    expect(within(entwurf).getAllByRole('button').length).toBe(4);
    expect(entwurf.closest('section')!.textContent).toContain('noch nicht im Baukasten');
  });

  it('Jede Muster- und Ansatzkachel ist ein button.kachel; .am-kachel kommt nicht mehr vor', async () => {
    const { container } = zeige();
    await screen.findByRole('list', { name: 'Ablaufmuster im Baukasten' });
    expect(container.querySelectorAll('.kachel').length).toBe(ANSICHT.muster.length);
    expect([...container.querySelectorAll('.kachel')].every((k) => k.tagName === 'BUTTON')).toBe(true);
    expect(container.querySelector('.am-kachel')).toBeNull();
    cleanup();
    vergissMuster();
    const a = zeige('/katalog/ansaetze');
    await screen.findAllByRole('list', { name: /^Ansätze: / });
    expect(a.container.querySelectorAll('button.kachel').length).toBe(ANSICHT.ansaetze.length);
    expect(a.container.querySelector('.am-kachel')).toBeNull();
  });

  it('Filter Stand „Entwurf“ lässt genau die Entwurfsmuster übrig', async () => {
    zeige();
    await screen.findByRole('list', { name: 'Ablaufmuster im Baukasten' });
    fireEvent.change(screen.getByLabelText('Stand'), { target: { value: 'entwurf' } });
    const n = ANSICHT.muster.filter((m) => m.status === 'entwurf').length;
    expect(n).toBeGreaterThan(0);
    expect(screen.getByTestId('art-treffer').textContent).toBe(`${n} von ${ANSICHT.muster.length}`);
    expect(screen.queryByRole('list', { name: 'Ablaufmuster im Baukasten' })).toBeNull();
    expect(within(screen.getByRole('list', { name: 'Ablaufmuster im Entwurf' })).getAllByRole('button').length).toBe(n);
  });

  it('Filter Art lässt genau die Ansätze dieser Art übrig', async () => {
    zeige('/katalog/ansaetze');
    await screen.findAllByRole('list', { name: /^Ansätze: / });
    const art = ANSICHT.arten[1];
    fireEvent.change(screen.getByLabelText('Art'), { target: { value: art.id } });
    const n = ANSICHT.ansaetze.filter((a) => a.art === art.id).length;
    expect(screen.getByTestId('art-treffer').textContent).toBe(`${n} von ${ANSICHT.ansaetze.length}`);
    const listen = screen.getAllByRole('list', { name: /^Ansätze: / });
    expect(listen.length).toBe(1);
    expect(within(listen[0]).getAllByRole('button').length).toBe(n);
  });

  it('Filter und Suche zusammen ohne Treffer: „Keine Treffer.“', async () => {
    zeige();
    await screen.findByRole('list', { name: 'Ablaufmuster im Baukasten' });
    fireEvent.change(screen.getByLabelText('Stand'), { target: { value: 'entwurf' } });
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'qqqqqq' } });
    expect(screen.getByText('Keine Treffer.')).toBeTruthy();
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
    expect(ort()).toBe('/katalog/ablaufmuster/sequence.inquiry_5e');
  });

  it('Kacheln wie die Methodenkarte: Marke für den Stand, Schrittleiste im Kasten, ohne Lücke keine Hinweismarke', async () => {
    zeige();
    const imBk = await screen.findByRole('list', { name: 'Ablaufmuster im Baukasten' });
    const k = within(imBk).getByRole('button', { name: /Konzept aufbauen und vernetzen/ });
    const m = ANSICHT.muster.find((x) => x.label === 'Konzept aufbauen und vernetzen')!;
    const marken = [...k.querySelector('.kachel-marken')!.children].map((x) => x.textContent);
    expect(marken).toEqual(['Im Baukasten']);
    expect(k.querySelector('.kachel-kasten')!.textContent).toContain(`${m.schritte.length} Schritte`);
    expect(k.querySelector('.kachel-kasten .am-leiste')).toBeTruthy();
    expect(k.querySelector('.am-marke')).toBeNull();
    const entwurf = screen.getByRole('list', { name: 'Ablaufmuster im Entwurf' });
    expect(within(entwurf).getAllByRole('button').every((b) => b.querySelector('.kachel-marken')!.textContent!.startsWith('Entwurf'))).toBe(true);
  });

  it('Ansatzkacheln: gleiche Spaltenbreite wie die übrigen Kacheln, Art in der Kopfzeile, Bereich in der Nebenzeile', async () => {
    zeige('/katalog/ansaetze');
    const art = ANSICHT.arten[0];
    const liste = await screen.findByRole('list', { name: `Ansätze: ${art.label}` });
    expect(liste.className).not.toContain('kacheln--klein');
    const a = ANSICHT.ansaetze.find((x) => x.art === art.id)!;
    const k = within(liste).getAllByRole('button')[0];
    expect([...k.querySelector('.kachel-marken')!.children].map((x) => x.textContent)).toEqual([a.artLabel]);
    expect(k.querySelector('.kachel-neben')!.textContent).toBe(a.bereich);
  });

  it('Nachgetragener Nachweisschritt nennt Begründung und Prüfstand; Beispielmethoden verlinken die Methode', async () => {
    zeige();
    fireEvent.click(await screen.findByRole('button', { name: /Konzept aufbauen und vernetzen/ }));
    const k = screen.getByRole('region', { name: 'Konzept aufbauen und vernetzen' }).textContent;
    expect(k).toContain('Im Transfer zeigt sich, ob das Konzept verstanden ist');
    expect(k).toContain('nachgetragen, fachlich noch nicht geprüft');
    expect(k).not.toContain('Noch kein Schritt, in dem sich der Lernerfolg zeigt');
    fireEvent.click(screen.getByRole('button', { name: /Naturwissenschaftlich untersuchen/ }));
    const r = screen.getByRole('region', { name: 'Naturwissenschaftlich untersuchen' });
    expect(within(r).getAllByRole('link').some((a) => a.getAttribute('href') === '/methoden/freihandexperiment')).toBe(true);
  });

  it('Ansätze als Kacheln nach Art; Klick zeigt Muster und Methoden', async () => {
    zeige('/katalog/ansaetze');
    for (const art of ANSICHT.arten) {
      const liste = await screen.findByRole('list', { name: `Ansätze: ${art.label}` });
      expect(within(liste).getAllByRole('button').length, art.id).toBe(ANSICHT.ansaetze.filter((a) => a.art === art.id).length);
    }
    fireEvent.click(screen.getByRole('button', { name: /^Spielbasiert,/ }));
    const r = screen.getByRole('region', { name: 'Spielbasiert' });
    expect(r.textContent).toContain('Spielbasiert lernen');
    expect(within(r).getAllByRole('link').map((a) => a.getAttribute('href'))).toContain('/methoden/rollenspiel');
    expect(ort()).toBe('/katalog/ansaetze/approach.spielbasiert');
  });

  it('Links zwischen Muster und Ansatz führen auf den Pfad des Ziels', async () => {
    zeige('/katalog/ansaetze/approach.genetisch');
    const r = await screen.findByRole('region', { name: 'Genetisch' });
    const zumMuster = within(r).getAllByRole('link').find((a) => a.getAttribute('href')?.startsWith('/katalog/ablaufmuster/'))!;
    fireEvent.click(zumMuster);
    expect(ort()).toBe(zumMuster.getAttribute('href'));
    const m = ANSICHT.muster.find((x) => `/katalog/ablaufmuster/${x.id}` === ort())!;
    const details = screen.getByRole('region', { name: m.label });
    expect(within(details).getAllByRole('link').map((a) => a.getAttribute('href'))).toContain('/katalog/ansaetze/approach.genetisch');
  });

  it('alte Sprungmarke und ?kette= öffnen das Muster beim Laden über seinen Pfad', async () => {
    zeige('/katalog/ablaufmuster#approach.genetisch');
    expect(await screen.findByRole('region', { name: 'Genetisch' })).toBeTruthy();
    expect(ort()).toBe('/katalog/ansaetze/approach.genetisch');
    cleanup();
    vergissMuster();
    zeige('/katalog/ablaufmuster?kette=fuenf-e');
    expect(await screen.findByRole('region', { name: 'Forschend-entdeckend (5E)' })).toBeTruthy();
    expect(ort()).toBe('/katalog/ablaufmuster/sequence.inquiry_5e');
  });

  it('unbekannte Kennung im Pfad: Hinweis statt Details', async () => {
    zeige('/katalog/ablaufmuster/gibt-es-nicht');
    const hinweis = await screen.findByText(/Diesen Eintrag gibt es nicht/);
    expect(hinweis.getAttribute('role')).toBe('status');
    expect(within(hinweis).getByRole('link', { name: 'Alle anzeigen' }).getAttribute('href')).toBe('/katalog/ablaufmuster');
    expect(screen.queryByRole('button', { expanded: true })).toBeNull();
  });

  it.each(['/katalog/ablaufmuster', '/katalog/ansaetze'])('%s: keine Versionsnummern, keine internen Merkmalscodes, keine Eignungswörter im sichtbaren Text', async (url) => {
    zeige(url);
    await screen.findAllByRole('list');
    for (const k of screen.getAllByRole('button', { name: /\(|,/ }).slice(0, 3)) fireEvent.click(k);
    // Ohne die Adresszeile des Tests: Die Kennung steht nur im Pfad, nicht im sichtbaren Text.
    const t = (document.body.textContent ?? '').replace(ort() ?? '', '');
    expect(t).not.toMatch(/FMT|\b[234]\.\d\b|\bF\d\d\b|kette_2_1|soll_4_0|sequence\.|approach\./);
    expect(t).not.toMatch(/\b(geeignet|empfohlen|passend)\b/i);
  });

  it('Wechsel von Muster zu Ansätzen setzt den Filter zurück', async () => {
    zeige();
    await screen.findByRole('list', { name: 'Ablaufmuster im Baukasten' });
    fireEvent.change(screen.getByLabelText('Stand'), { target: { value: 'entwurf' } });
    fireEvent.click(screen.getByRole('button', { name: 'Info: Über „Ablaufmuster“' }));
    fireEvent.click(screen.getByRole('link', { name: 'Ansätze' }));
    await screen.findAllByRole('list', { name: /^Ansätze: / });
    expect((screen.getByLabelText('Art') as HTMLSelectElement).value).toBe('');
    expect(document.querySelectorAll('button.kachel').length).toBe(ANSICHT.ansaetze.length);
    expect(screen.queryByRole('list', { name: 'Aktive Filter' })).toBeNull();
  });

  it('Ladefehler wird genannt', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) }) as Response));
    render(<MemoryRouter initialEntries={['/katalog/ablaufmuster']}>{seiten}</MemoryRouter>);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('konnten nicht geladen werden'));
  });
  it('Ansatz im Seitenpanel: Kurzbeschreibung als Entwurf, drei Kennzeichen, Escape schließt', async () => {
    const a = ANSICHT.ansaetze.find((x) => x.id === 'approach.genetisch')!;
    zeige('/katalog/ansaetze/approach.genetisch');
    const panel = await screen.findByRole('region', { name: a.name });
    expect(panel.classList.contains('seitenpanel')).toBe(true);
    expect(panel.textContent).toContain(a.beschreibung!);
    expect(panel.textContent).toContain('Entwurf, fachlich ungeprüft');
    for (const k of a.kennzeichen) expect(panel.textContent).toContain(k);
    // Das Panel hört erst nach seinem Effekt auf Escape; auf ausgelasteten Rechnern kann das nach dem Erscheinen liegen.
    await waitFor(() => {
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(ort()).toBe('/katalog/ansaetze');
    });
  });

  it('Ansatzkachel zeigt die Kurzbeschreibung', async () => {
    const a = ANSICHT.ansaetze[0];
    zeige('/katalog/ansaetze');
    await screen.findAllByRole('list', { name: /^Ansätze: / });
    expect(document.body.textContent).toContain(a.beschreibung!);
  });

  it('Filterknopf klappt das Filterfeld auf und zählt gesetzte Filter', async () => {
    zeige();
    await screen.findByRole('list', { name: 'Ablaufmuster im Baukasten' });
    const knopf = screen.getByRole('button', { name: 'Filter' });
    expect(knopf.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(knopf);
    expect(knopf.getAttribute('aria-expanded')).toBe('true');
    fireEvent.change(screen.getByLabelText('Stand'), { target: { value: 'entwurf' } });
    expect(screen.getByRole('button', { name: 'Filter, 1 gesetzt' })).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Aktive Filter' })).toBeTruthy();
  });
});
