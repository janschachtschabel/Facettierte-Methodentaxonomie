/**
 * Oberflächenregeln FMT 3.0 (D9, ui_texte_3.0.json): Die sichtbaren Texte von Methodendetail, Katalog und Vergleich,
 * gerendert mit dem echten Bündel, enthalten keine verbotene Wendung. Ausgenommen sind wörtliche Katalogdaten
 * (im DOM mit data-katalogtext markiert: Namen, Beschreibungen, Durchführung, Befundtexte, Quellen …) und die
 * erlaubten Ausnahmen. In den neuen 3.0-Bereichen (data-fmt3-bereich) gilt zusätzlich: keine Passungsworte
 * (nicht_gestuetzt_verboten), weil dort nie etwas „gestützt“ ist.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, render, fireEvent, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Fmt3Provider } from '../src/data/Fmt3Context.js';
import { MethodDetailPage } from '../src/pages/MethodDetailPage.js';
import { CatalogPage } from '../src/pages/CatalogPage.js';
import { ComparePage } from '../src/pages/ComparePage.js';
import { BUNDLE, CATALOG, FMT3, UI_TEXTE } from './katalogMock.js';

vi.mock('../src/data/CatalogContext.js', async () => {
  const { CATALOG: C } = await import('./katalogMock.js');
  return { useCatalog: () => C };
});

afterEach(() => cleanup());

/** Wörter, die eine verbotene Wendung nur als Buchstabenfolge enthalten („besteht“ enthält „beste“). */
const HARMLOS = [/\bbesteh\w*/g, /\bbestell\w*/g];

/** Der sichtbare App-Text eines Bereichs: ohne Katalogdaten, mit title- und aria-label-Texten. */
function appText(root: Element): string {
  const kopie = root.cloneNode(true) as Element;
  for (const el of [...kopie.querySelectorAll('[data-katalogtext]')]) el.remove();
  const attribute = [...kopie.querySelectorAll('[title],[aria-label]')].flatMap((el) => [el.getAttribute('title') || '', el.getAttribute('aria-label') || '']);
  let t = [kopie.textContent || '', ...attribute].join(' \n ');
  for (const a of UI_TEXTE.erlaubte_ausnahmen) t = t.split(a).join(' ');
  t = t.toLowerCase();
  for (const h of HARMLOS) t = t.replace(h, ' ');
  return t;
}

function treffer(text: string, wendungen: string[]): string[] {
  const out: string[] = [];
  for (const w of wendungen) {
    let i = text.indexOf(w.toLowerCase());
    while (i >= 0) {
      out.push(`„${w}“ in „…${text.slice(Math.max(0, i - 40), i + w.length + 40).replace(/\s+/g, ' ')}…“`);
      i = text.indexOf(w.toLowerCase(), i + 1);
    }
  }
  return out;
}

/**
 * Begriffslabels der 3.0-Vokabulare sind wörtliche Modelldaten (etwa „Geeignete Arbeitsfläche bereitstellen“ für
 * cap.work_surface) und keine Aussage der App über eine Methode; für die Passungsworte bleiben sie außen vor.
 * Die verbotenen Wendungen gelten auch für sie.
 */
const BEGRIFFSLABELS = FMT3.vokabulare
  .flatMap((v) => v.terms.map((t) => t.pref_label_de.toLowerCase()))
  .sort((a, b) => b.length - a.length);
const ohneBegriffe = (t: string) => BEGRIFFSLABELS.reduce((s, l) => s.split(l).join(' '), t);

function pruefe(seite: string) {
  const fehler = treffer(appText(document.body), UI_TEXTE.verbotene_wendungen).map((f) => `${seite}: ${f}`);
  for (const bereich of document.querySelectorAll('[data-fmt3-bereich]'))
    fehler.push(...treffer(ohneBegriffe(appText(bereich)), UI_TEXTE.nicht_gestuetzt_verboten).map((f) => `${seite} (3.0-Bereich): ${f}`));
  return fehler;
}

const METHODEN = ['gruppenpuzzle', 'ki-tutor', 'abc-liste', 'egg-race', 'scaffolding-hilfen'];

describe('Oberflächenregeln FMT 3.0 auf Methodendetail, Katalog und Vergleich', () => {
  it('die Testauswahl deckt Pilot, Vorschlag, ohne Lernhandlung und eine Hilfe ab', () => {
    const stand = METHODEN.map((k) => FMT3.methoden.find((m) => m.kennung === k)!.suchfaehig);
    expect(new Set(stand)).toEqual(new Set(['pilot', 'vorschlag', 'nein']));
    expect(BUNDLE.bausteine.find((b) => b.kennung === 'scaffolding-hilfen')!.eintragsart).toBe('hilfe');
    expect(UI_TEXTE.verbotene_wendungen.length).toBeGreaterThan(10);
  });

  it.each(METHODEN)('Methodendetail %s: keine verbotene Wendung im App-Text', (kennung) => {
    render(
      <Fmt3Provider initial={FMT3}>
        <MemoryRouter initialEntries={[`/methoden/${kennung}`]}>
          <Routes>
            <Route path="/methoden/:kennung" element={<MethodDetailPage />} />
          </Routes>
        </MemoryRouter>
      </Fmt3Provider>
    );
    // The page really carries the 3.0 sections and catalogue texts (the test would be empty otherwise).
    expect(screen.getByRole('heading', { name: 'Merkmale nach FMT 3.0' })).toBeTruthy();
    expect(document.querySelectorAll('[data-katalogtext]').length).toBeGreaterThan(3);
    expect(pruefe(`/methoden/${kennung}`)).toEqual([]);
  });

  it.each(['/?lernhandlung=act.create', '/?stand3=pilot', '/?lernhandlung=act.analyse&stand3=pilot'])('Katalog %s: keine verbotene Wendung', (url) => {
    render(
      <Fmt3Provider initial={FMT3}>
        <MemoryRouter initialEntries={[url]}>
          <Routes>
            <Route path="/" element={<CatalogPage />} />
          </Routes>
        </MemoryRouter>
      </Fmt3Provider>
    );
    fireEvent.click(screen.getByRole('button', { name: /Alle Facetten/ }));
    expect(screen.getAllByRole('article').length).toBeGreaterThan(0);
    expect(pruefe(`Katalog ${url} (Karten)`)).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Tabelle' }));
    expect(pruefe(`Katalog ${url} (Tabelle)`)).toEqual([]);
  }, 60_000);

  it.each([
    ['gruppenpuzzle', 'ki-tutor'],
    ['abc-liste', 'egg-race'],
    ['scaffolding-hilfen', 'gruppenpuzzle']
  ] as const)('Vergleich %s / %s: keine verbotene Wendung', (x, y) => {
    CATALOG.comparePair = [x, y];
    render(
      <Fmt3Provider initial={FMT3}>
        <MemoryRouter>
          <ComparePage />
        </MemoryRouter>
      </Fmt3Provider>
    );
    expect(screen.getByRole('table', { name: 'Merkmale im Vergleich' })).toBeTruthy();
    expect(pruefe(`Vergleich ${x}/${y}`)).toEqual([]);
  });

  it('der Prüfer findet eine verbotene Wendung in App-Text, aber nicht in markierten Katalogdaten', () => {
    document.body.innerHTML = '<p>Diese Methode ist <b>wirksam</b>.</p><p data-katalogtext>Kooperatives Lernen wirkt; nachweislich.</p><p>Es besteht keine Angabe. Keine Aussage über Lernwirksamkeit.</p>';
    expect(pruefe('Probe')).toEqual([expect.stringContaining('„wirksam“')]);
    document.body.innerHTML = '<section data-fmt3-bereich><p>Die Methode ist geeignet.</p></section>';
    expect(pruefe('Probe')).toEqual([expect.stringContaining('„geeignet“')]);
    document.body.innerHTML = '';
  });
});
