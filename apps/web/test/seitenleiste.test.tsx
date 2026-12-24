import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { fmt4, type CatalogBundle } from '@fmt/core';
import { ladeMusterRegister } from '@fmt/core/fmt4-laden';
import { kennzahlen } from '../src/components/ArtKopf.js';
import { katalogArten } from '../src/data/katalogArten.js';
import { Seitenleiste, istBaukastenPfad } from '../src/components/Seitenleiste.js';
import { Layout } from '../src/components/Layout.js';
import { AblaufmusterPage } from '../src/pages/AblaufmusterPage.js';
import { vergissMuster } from '../src/data/musterDaten.js';
import type { BaukastenStand } from '../src/planner/BaukastenStand.js';
import { PROFILE, ROOT, SUCHKERN } from './suchkern-hilfe.js';

const lies = <T,>(datei: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', datei), 'utf8')) as T;
const BUNDLE = lies<CatalogBundle>('catalog.bundle.json');
const MUSTER = lies<fmt4.MusterAnsicht>('muster.data.json');
const istGeruest = (k: string) => SUCHKERN.typisierung?.methoden[k]?.klasse === 'klasse.geruest';
const ARTEN = katalogArten({ bundle: BUNDLE, muster: MUSTER, profile: PROFILE, istGeruest });

vi.mock('../src/data/CatalogContext.js', async () => {
  const R = await import('react');
  return {
    useCatalog: () => {
      const [llmSettingsOpen, setLlmSettingsOpen] = R.useState(false);
      return { bundle: BUNDLE, meta: null, byok: { enabled: false }, llmSettingsOpen, setLlmSettingsOpen, setByok: () => {} };
    }
  };
});

const breite0 = window.innerWidth;
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: breite0 });
});

const setzeBreite = (px: number) => Object.defineProperty(window, 'innerWidth', { configurable: true, value: px });

/** Schmales Fenster: matchMedia(min-width: 1100px) meldet „nein“; die Hörer lassen sich später auslösen. */
function schmalesFenster() {
  setzeBreite(800);
  const hoerer = new Set<() => void>();
  const mq = {
    matches: false,
    media: '(min-width: 1100px)',
    addEventListener: (_: string, f: () => void) => hoerer.add(f),
    removeEventListener: (_: string, f: () => void) => hoerer.delete(f)
  };
  vi.stubGlobal('matchMedia', () => mq);
  return {
    wirdBreit() {
      mq.matches = true;
      setzeBreite(1280);
      act(() => hoerer.forEach((f) => f()));
    }
  };
}

function zeige(url = '/katalog/methoden', p: Partial<Parameters<typeof Seitenleiste>[0]> = {}) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Seitenleiste arten={ARTEN} baukasten={null} schiene={false} onSchiene={() => {}} {...p} />
    </MemoryRouter>
  );
}

const leiste = () => document.querySelector('.leiste')!;
const hauptnav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const methodenLink = () => within(hauptnav()).getByRole('link', { name: /^Methoden(?!katalog)/ });

describe('Seitenleiste', () => {
  it('Navigation mit den Gruppen Planen, Katalog und Verstehen', () => {
    zeige();
    for (const g of ['Planen', 'Methodenkatalog', 'Verstehen']) expect(within(hauptnav()).getByRole('heading', { name: g })).toBeTruthy();
    const namen = within(hauptnav())
      .getAllByRole('link')
      .map((a) => a.querySelector('.lt-name')?.textContent ?? a.textContent);
    expect(namen).toEqual(['Szenario planen', 'Methodenkatalog', 'Methoden', 'Quellen & Belege', 'Großformen', 'Hilfen', 'Ablaufmuster', 'Ansätze', 'Binnendifferenzierung', 'Facetten', 'Regeln', 'Systematik', 'API & MCP']);
  });

  it('Methoden zeigt die Zahl aus dem Bündel und den Prüfstand im Titel', () => {
    zeige();
    const m = ARTEN.find((a) => a.id === 'methoden')!;
    expect(methodenLink().textContent).toContain(String(m.anzahl));
    expect(methodenLink().getAttribute('title')).toBe(m.geprueft!.text);
    expect(methodenLink().getAttribute('title')).toMatch(/^\d+ von \d+ kuratiert$/);
    expect(methodenLink().getAttribute('href')).toBe('/katalog/methoden');
    // Feiner Balken nur dort, wo es einen Prüfstand gibt.
    expect(methodenLink().querySelector('.lt-balken')).not.toBeNull();
    expect(within(hauptnav()).getByRole('link', { name: /^Hilfen/ }).querySelector('.lt-balken')).toBeNull();
  });

  it('Teilgruppen trägt die Kennzahlen im Titel, Quellen & Belege steht nach Methoden', () => {
    zeige();
    const t = ARTEN.find((a) => a.id === 'teilgruppen')!;
    expect(within(hauptnav()).getByRole('link', { name: /^Binnendifferenzierung/ }).getAttribute('title')).toBe(kennzahlen(t));
    const namen = within(hauptnav()).getAllByRole('link').map((a) => a.querySelector('.lt-name')?.textContent);
    expect(namen[namen.indexOf('Methoden') + 1]).toBe('Quellen & Belege');
  });

  it('die aktive Seite trägt aria-current="page"', () => {
    zeige('/katalog/methoden');
    expect(methodenLink().getAttribute('aria-current')).toBe('page');
    expect(within(hauptnav()).getByRole('link', { name: /^Hilfen/ }).getAttribute('aria-current')).toBeNull();
  });

  it('solange das Bündel lädt, steht „…“ statt der Zahlen', () => {
    const leer = katalogArten({ bundle: null, muster: null, profile: null, istGeruest: null });
    zeige('/katalog/methoden', { arten: leer });
    expect(methodenLink().querySelector('.lt-zahl')!.textContent).toBe('…');
    expect(methodenLink().getAttribute('title')).toBeNull();
    for (const a of leer) expect(within(hauptnav()).getByRole('link', { name: new RegExp(`^${a.titel}(?!katalog)`) }).textContent).toContain('…');
  });

  it('die Schublade öffnet mit „Menü“ und schließt mit Esc', () => {
    schmalesFenster();
    zeige();
    const menue = screen.getByRole('button', { name: 'Menü' });
    expect(menue.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(menue);
    expect(menue.getAttribute('aria-expanded')).toBe('true');
    const leiste = document.getElementById(menue.getAttribute('aria-controls')!)!;
    expect(leiste.getAttribute('data-offen')).toBe('true');
    // Der Fokus liegt in der Schublade und bleibt dort.
    expect(leiste.contains(document.activeElement)).toBe(true);
    const fokussierbar = leiste.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
    fokussierbar[fokussierbar.length - 1].focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(fokussierbar[0]);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(menue.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(menue);
  });

  it('in der offenen Schublade auf / zählen die versteckten Schienen-Knöpfe nicht zur Fokusfalle', () => {
    schmalesFenster();
    zeige('/', { schiene: true, schienenFuss: <button type="button">Schienenknopf</button> });
    fireEvent.click(screen.getByRole('button', { name: 'Menü' }));
    const l = leiste() as HTMLElement;
    expect(l.querySelector('.lt-schiene-nav')).toBeNull();
    expect(l.querySelector('.lt-schiene-fuss')).toBeNull();
    const f = l.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
    f[f.length - 1].focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(f[0]);
  });

  it('wird das Fenster breit (≥ 1100 px), schließt sich die Schublade', () => {
    const fenster = schmalesFenster();
    zeige();
    const menue = screen.getByRole('button', { name: 'Menü' });
    fireEvent.click(menue);
    expect(menue.getAttribute('aria-expanded')).toBe('true');
    fenster.wirdBreit();
    expect(menue.getAttribute('aria-expanded')).toBe('false');
    expect(leiste().getAttribute('data-offen')).toBe('false');
  });

  it('zeigt die Baukasten-Schritte und „Als Nächstes“ aus dem gemeldeten Stand', () => {
    const zuStation = vi.fn();
    const stand: BaukastenStand = {
      stationen: [
        { id: 1, label: 'Vorhaben', sub: 'Was du unterrichten willst', zustand: 'erledigt', offen: 0 },
        { id: 2, label: 'Methoden', sub: 'Ablauf für die ganze Klasse', zustand: 'aktuell', offen: 2 },
        { id: 3, label: 'Teilgruppen', sub: 'Freiwillig', zustand: 'offen', offen: 0 },
        { id: 4, label: 'Material', sub: 'Je Phase zuordnen', zustand: 'gesperrt', offen: 0, grund: 'Erst einen Ablauf vorschlagen lassen' },
        { id: 5, label: 'Szenario', sub: 'Plan, Anlagen, Druck', zustand: 'offen', offen: 0 }
      ],
      aktuell: 2,
      naechster: { label: 'Teilgruppen', sub: 'Freiwillig' },
      zuStation,
      zuOffenemPunkt: () => {}
    };
    zeige('/', { baukasten: stand });
    const schritte = screen.getByRole('navigation', { name: 'Planungsschritte' });
    const knoepfe = within(schritte).getAllByRole('button');
    expect(knoepfe).toHaveLength(5);
    expect(knoepfe[1].getAttribute('aria-current')).toBe('step');
    expect(knoepfe[0].textContent).toContain('✓');
    expect(knoepfe[1].textContent).toContain('2');
    expect((knoepfe[3] as HTMLButtonElement).disabled).toBe(true);
    expect(knoepfe[3].getAttribute('title')).toBe('Erst einen Ablauf vorschlagen lassen');
    fireEvent.click(knoepfe[2]);
    expect(zuStation).toHaveBeenCalledWith(3);
    expect(screen.getByText('Als Nächstes: Teilgruppen – Freiwillig')).toBeTruthy();
    expect(within(hauptnav()).getByRole('link', { name: 'Szenario planen' }).getAttribute('aria-current')).toBe('page');
  });

  it('ohne Stand keine Schritte und kein Hinweis', () => {
    zeige('/');
    expect(screen.queryByRole('navigation', { name: 'Planungsschritte' })).toBeNull();
    expect(screen.queryByText(/Als Nächstes/)).toBeNull();
  });
});

function zeigeLayout(url = '/') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Layout>
        <p>Inhalt der Seite</p>
      </Layout>
    </MemoryRouter>
  );
}

describe('Layout mit Seitenleiste', () => {
  it('Sprunglink „Zum Inhalt“ zeigt auf #inhalt; main behält .wrap', () => {
    zeigeLayout('/katalog/methoden');
    expect(screen.getByRole('link', { name: 'Zum Inhalt' }).getAttribute('href')).toBe('#inhalt');
    const main = screen.getByRole('main');
    expect(main.id).toBe('inhalt');
    expect(main.classList.contains('wrap')).toBe(true);
    expect(within(main).getByText('Inhalt der Seite')).toBeTruthy();
    expect(document.querySelector('.topbar')).toBeNull();
    // Status, KI-Einstellungen und Farbschema stehen im Fuß der Leiste.
    const fuss = leiste().querySelector('.lt-fuss')!;
    expect(within(fuss as HTMLElement).getByRole('button', { name: /KI/ })).toBeTruthy();
    expect(within(fuss as HTMLElement).getByRole('button', { name: /Auto|Dunkel|Hell/ })).toBeTruthy();
  });

  it('schmal: der KI-Knopf in der Schublade öffnet den Dialog; Tab gehört dann dem Dialog, Esc schließt ihn und der Fokus geht an „Menü“', () => {
    schmalesFenster();
    zeigeLayout('/katalog/methoden');
    const menue = screen.getByRole('button', { name: 'Menü' });
    fireEvent.click(menue);
    expect(leiste().getAttribute('data-offen')).toBe('true');
    fireEvent.click(within(leiste().querySelector('.lt-fuss') as HTMLElement).getByRole('button', { name: /KI/ }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.closest('[aria-modal="true"]')).not.toBeNull();
    // Die Schublade hat dem Dialog Platz gemacht.
    expect(menue.getAttribute('aria-expanded')).toBe('false');
    const feld = dialog.querySelector<HTMLElement>('input, select, button')!;
    feld.focus();
    // Tab wird nicht abgefangen und holt den Fokus nicht in die Schublade zurück.
    expect(fireEvent.keyDown(feld, { key: 'Tab' })).toBe(true);
    expect(leiste().contains(document.activeElement)).toBe(false);
    expect(dialog.contains(document.activeElement)).toBe(true);
    // Esc gehört dem Dialog: Er schließt, und der Fokus geht an „Menü“ (die Schublade ist zu).
    fireEvent.keyDown(feld, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(menue);
  });

  it('breit: war der Öffner nicht fokussiert (Safari), geht der Fokus nach Esc an den KI-Knopf', () => {
    setzeBreite(1280);
    zeigeLayout('/katalog/methoden');
    const ki = leiste().querySelector<HTMLElement>('.lt-fuss [data-ki-knopf]')!;
    (document.activeElement as HTMLElement | null)?.blur();
    expect(document.activeElement).toBe(document.body);
    fireEvent.click(ki);
    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(ki);
  });

  it('wirft localStorage, rendert die Leiste trotzdem', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('kein Speicher');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('kein Speicher');
    });
    setzeBreite(1280);
    zeigeLayout('/');
    expect(hauptnav()).toBeTruthy();
    expect(leiste().getAttribute('data-schiene')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Leiste aufklappen' }));
    expect(leiste().getAttribute('data-schiene')).toBe('false');
  });

  it('im Baukasten bei 1280 px eine Schiene, bei 1440 px offen', () => {
    setzeBreite(1280);
    zeigeLayout('/');
    expect(leiste().getAttribute('data-schiene')).toBe('true');
    cleanup();
    setzeBreite(1440);
    zeigeLayout('/');
    expect(leiste().getAttribute('data-schiene')).toBe('false');
    cleanup();
    // Außerhalb des Baukastens ist die Leiste offen.
    setzeBreite(1280);
    zeigeLayout('/katalog/methoden');
    expect(leiste().getAttribute('data-schiene')).toBe('false');
    expect(screen.queryByRole('button', { name: /Leiste (auf|ein)klappen/ })).toBeNull();
  });

  it('Baukasten ist nur „/“; die alte Adresse /planer leitet weiter und zählt nicht', () => {
    expect(istBaukastenPfad('/')).toBe(true);
    expect(istBaukastenPfad('/planer')).toBe(false);
    expect(istBaukastenPfad('/katalog')).toBe(false);
  });

  it('die Schiene bietet je Gruppe einen Link sowie KI-Einstellungen und Farbschema', () => {
    setzeBreite(1280);
    zeigeLayout('/');
    expect(leiste().getAttribute('data-schiene')).toBe('true');
    const bereiche = within(leiste() as HTMLElement).getByRole('navigation', { name: 'Bereiche' });
    const links = within(bereiche).getAllByRole('link');
    expect(links.map((a) => [a.getAttribute('aria-label'), a.getAttribute('href')])).toEqual([
      ['Planen: Szenario planen', '/'],
      ['Methodenkatalog: Übersicht aller Arten', '/katalog'],
      ['Verstehen: Systematik', '/systematik']
    ]);
    for (const a of links) expect(a.getAttribute('title')).toBeTruthy();
    expect(links[0].getAttribute('aria-current')).toBe('page');
    const fuss = leiste().querySelector('.lt-schiene-fuss') as HTMLElement;
    const thema = within(fuss).getByRole('button', { name: /^Farbschema: Auto/ });
    fireEvent.click(thema);
    expect(thema.getAttribute('aria-label')).toMatch(/^Farbschema: Dunkel/);
    fireEvent.click(within(fuss).getByRole('button', { name: 'KI-Einstellungen: keine KI aktiv' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    cleanup();
    // Aufgeklappt gibt es die Schienen-Links nicht: dort steht die volle Navigation.
    setzeBreite(1440);
    zeigeLayout('/');
    expect(within(leiste() as HTMLElement).queryByRole('navigation', { name: 'Bereiche' })).toBeNull();
    expect(leiste().querySelector('.lt-schiene-fuss')).toBeNull();
  });

  it('nach dem Aufklappen gilt der gespeicherte Wert', () => {
    setzeBreite(1280);
    zeigeLayout('/');
    fireEvent.click(screen.getByRole('button', { name: 'Leiste aufklappen' }));
    expect(leiste().getAttribute('data-schiene')).toBe('false');
    expect(window.localStorage.getItem('fmt_leiste')).toBe('offen');
    cleanup();
    zeigeLayout('/');
    expect(leiste().getAttribute('data-schiene')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Leiste einklappen' }));
    expect(window.localStorage.getItem('fmt_leiste')).toBe('schiene');
    cleanup();
    setzeBreite(1440);
    zeigeLayout('/');
    expect(leiste().getAttribute('data-schiene')).toBe('true');
  });

  it('Zahlen bleiben „…“, solange ihre Quelle fehlt (Muster, Facetten, Großformen)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })));
    zeigeLayout('/katalog/methoden');
    await act(async () => {});
    const link = (n: RegExp) => within(hauptnav()).getByRole('link', { name: n }).querySelector('.lt-zahl')!.textContent;
    expect(link(/^Methoden(?!katalog)/)).toBe(String(ARTEN[0].anzahl));
    // Ohne Suchdaten, Profile und Muster (kein Provider, kein Server im Test):
    expect(link(/^Großformen/)).toBe('…');
    expect(link(/^Ablaufmuster/)).toBe('…');
    expect(link(/^Facetten/)).toBe('…');
  });
  it('Kachel-Klick bei Ablaufmustern und Ansätzen rollt nicht nach oben; die Details stehen im Seitenpanel', async () => {
    const ANSICHT = fmt4.musterAnsicht(ladeMusterRegister(path.join(ROOT, 'data')), {
      label: () => undefined,
      methodeName: (k) => BUNDLE.bausteine.find((b) => b.kennung === k)?.name
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => ({
        ok: true,
        status: 200,
        json: async () =>
          url.startsWith('/api/ansaetze') ? { arten: ANSICHT.arten, ansaetze: ANSICHT.ansaetze } : { regeln: ANSICHT.regeln, muster: ANSICHT.muster }
      }))
    );
    const nachOben = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const insBild = vi.fn();
    Element.prototype.scrollIntoView = insBild;
    try {
      render(
        <MemoryRouter initialEntries={['/katalog/ablaufmuster']}>
          <Layout>
            <Routes>
              <Route path="/katalog/ablaufmuster/:id?" element={<AblaufmusterPage teil="muster" />} />
              <Route path="/katalog/ansaetze/:id?" element={<AblaufmusterPage teil="ansaetze" />} />
            </Routes>
          </Layout>
        </MemoryRouter>
      );
      const main = screen.getByRole('main');
      const kachel = await within(main).findByRole('button', { name: new RegExp(ANSICHT.muster[ANSICHT.muster.length - 1].label.replace(/[()]/g, '.')) });
      fireEvent.click(kachel);
      expect(kachel.getAttribute('aria-expanded')).toBe('true');
      expect(document.getElementById('am-muster-details')?.className).toContain('seitenpanel');
      // Schließen rollt ebenfalls nicht nach oben.
      fireEvent.click(kachel);
      expect(kachel.getAttribute('aria-expanded')).toBe('false');
      expect(nachOben).not.toHaveBeenCalled();

      // Ein Link auf eine andere Seite beginnt dagegen oben.
      fireEvent.click(screen.getAllByRole('link').find((a) => a.getAttribute('href') === '/katalog/ansaetze')!);
      await waitFor(() => expect(nachOben).toHaveBeenCalledTimes(1));
      await within(main).findAllByRole('list', { name: /^Ansätze: / });
      const ansatz = main.querySelector<HTMLButtonElement>('button.kachel')!;
      insBild.mockClear();
      fireEvent.click(ansatz);
      expect(ansatz.getAttribute('aria-expanded')).toBe('true');
      expect(document.getElementById('am-ansatz-details')?.className).toContain('seitenpanel');
      expect(nachOben).toHaveBeenCalledTimes(1);
    } finally {
      delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
      vergissMuster();
    }
  });
});
