/**
 * Oberflächenregeln FMT 3.0 (D9, ui_texte_3.1.json): Die sichtbaren Texte von Methodendetail, Katalog und Vergleich,
 * gerendert mit dem echten Bündel, enthalten keine verbotene Wendung. Ausgenommen sind wörtliche Katalogdaten
 * (im DOM mit data-katalogtext markiert: Namen, Beschreibungen, Durchführung, Befundtexte, Quellen …) und die
 * erlaubten Ausnahmen. In den neuen 3.0-Bereichen (data-suchkern-bereich) gilt zusätzlich: keine Passungsworte
 * (nicht_gestuetzt_verboten), weil dort nie etwas „gestützt“ ist.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, render, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SuchdatenProvider } from '../src/data/SuchdatenContext.js';
import { ProfileProvider } from '../src/data/ProfileContext.js';
import { PROFILE } from './suchkern-hilfe.js';
import { MethodDetailPage } from '../src/pages/MethodDetailPage.js';
import { CatalogPage } from '../src/pages/CatalogPage.js';
import { ComparePage } from '../src/pages/ComparePage.js';
import { vergissMethodenProfile } from '../src/data/methodenProfil.js';
import { BUNDLE, CATALOG, SUCHKERN, UI_TEXTE } from './katalogMock.js';
import { SuchkernAblaufHinweis, SuchkernBaukastenPruefung, SuchkernKlassenEtikett, SuchkernTeilgruppen } from '../src/components/suchkern/Baukasten3.js';
import type { SucheZustand } from '../src/components/suchkern/baukastenSuche.js';
import { abbildungSuchkern, type SuchkernRahmen } from '../src/planner/suchkernEingabe.js';
import { SUCHE, abrufWieApi, teilgruppenBeispiel } from './suchkernBaukasten.fixtures.js';

vi.mock('../src/data/CatalogContext.js', async () => {
  const { CATALOG: C } = await import('./katalogMock.js');
  return { useCatalog: () => C };
});

afterEach(() => {
  cleanup();
  vergissMethodenProfile();
});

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
const BEGRIFFSLABELS = SUCHKERN.vokabulare
  .flatMap((v) => v.terms.map((t) => t.pref_label_de.toLowerCase()))
  .sort((a, b) => b.length - a.length);
const ohneBegriffe = (t: string) => BEGRIFFSLABELS.reduce((s, l) => s.split(l).join(' '), t);

function pruefe(seite: string) {
  const fehler = treffer(appText(document.body), UI_TEXTE.verbotene_wendungen).map((f) => `${seite}: ${f}`);
  for (const bereich of document.querySelectorAll('[data-suchkern-bereich]'))
    fehler.push(...treffer(ohneBegriffe(appText(bereich)), UI_TEXTE.nicht_gestuetzt_verboten).map((f) => `${seite} (3.0-Bereich): ${f}`));
  return fehler;
}

const METHODEN = ['gruppenpuzzle', 'ki-tutor', 'abc-liste', 'egg-race', 'scaffolding-hilfen'];

describe('Oberflächenregeln FMT 3.0 auf Methodendetail, Katalog und Vergleich', () => {
  it('die Testauswahl deckt Pilot, Vorschlag, ohne Lernhandlung und eine Hilfe ab', () => {
    const stand = METHODEN.map((k) => SUCHKERN.methoden.find((m) => m.kennung === k)!.suchfaehig);
    expect(new Set(stand)).toEqual(new Set(['pilot', 'vorschlag', 'nein']));
    expect(BUNDLE.bausteine.find((b) => b.kennung === 'scaffolding-hilfen')!.eintragsart).toBe('hilfe');
    expect(UI_TEXTE.verbotene_wendungen.length).toBeGreaterThan(10);
  });

  it.each(METHODEN)('Methodendetail %s: keine verbotene Wendung im App-Text', (kennung) => {
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <ProfileProvider initial={PROFILE}>
          <MemoryRouter initialEntries={[`/methoden/${kennung}`]}>
            <Routes>
              <Route path="/methoden/:kennung" element={<MethodDetailPage />} />
            </Routes>
          </MemoryRouter>
        </ProfileProvider>
      </SuchdatenProvider>
    );
    // The page really carries the property sections and catalogue texts (the test would be empty otherwise).
    expect(screen.getByRole('heading', { name: 'Eigenschaften der Methode' })).toBeTruthy();
    expect(document.querySelectorAll('[data-katalogtext]').length).toBeGreaterThan(3);
    expect(pruefe(`/methoden/${kennung}`)).toEqual([]);
  });

  it.each(['/?lernhandlung=act.create', '/?stand3=pilot', '/?lernhandlung=act.analyse&stand3=pilot'])('Katalog %s: keine verbotene Wendung', (url) => {
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <MemoryRouter initialEntries={[url]}>
          <Routes>
            <Route path="/" element={<CatalogPage />} />
          </Routes>
        </MemoryRouter>
      </SuchdatenProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: /Weitere Filter/ }));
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
      <SuchdatenProvider initial={SUCHKERN}>
        <ProfileProvider initial={PROFILE}>
          <MemoryRouter>
            <ComparePage />
          </MemoryRouter>
        </ProfileProvider>
      </SuchdatenProvider>
    );
    expect(screen.getByRole('table', { name: 'Eigenschaften im Vergleich' })).toBeTruthy();
    expect(pruefe(`Vergleich ${x}/${y}`)).toEqual([]);
  });

  it('der Prüfer der Baukasten-Bereiche prüft nur die 3.0-Bereiche, dort aber beide Listen', () => {
    document.body.innerHTML = '<p>Der Ablauf ist ideal.</p><section data-suchkern-bereich><p>Die Methode passt.</p></section>';
    expect(pruefeBereiche('Probe')).toEqual([expect.stringContaining('„passt“')]);
    document.body.innerHTML = '<section data-suchkern-bereich><p>Optimal für alle.</p></section>';
    expect(pruefeBereiche('Probe')).toEqual([expect.stringContaining('„optimal“')]);
    document.body.innerHTML = '';
  });

  it('der Prüfer findet eine verbotene Wendung in App-Text, aber nicht in markierten Katalogdaten', () => {
    document.body.innerHTML = '<p>Diese Methode ist <b>wirksam</b>.</p><p data-katalogtext>Kooperatives Lernen wirkt; nachweislich.</p><p>Es besteht keine Angabe. Keine Aussage über Lernwirksamkeit.</p>';
    expect(pruefe('Probe')).toEqual([expect.stringContaining('„wirksam“')]);
    document.body.innerHTML = '<section data-suchkern-bereich><p>Die Methode ist geeignet.</p></section>';
    expect(pruefe('Probe')).toEqual([expect.stringContaining('„geeignet“')]);
    document.body.innerHTML = '';
  });
});

/* ---------------------------------------------------------------- Baukasten (D8) */

/**
 * Die Baukasten-Seite trägt daneben viele Texte aus FMT 2.x; geprüft werden dort die 3.0-Bereiche (data-suchkern-bereich),
 * und zwar gegen beide Listen: verbotene Wendungen und Passungsworte. Im Modus streng ist nichts „gestützt“.
 */
function pruefeBereiche(seite: string) {
  const fehler: string[] = [];
  for (const bereich of document.querySelectorAll('[data-suchkern-bereich]')) {
    const name = bereich.getAttribute('data-suchkern-bereich');
    fehler.push(...treffer(appText(bereich), UI_TEXTE.verbotene_wendungen).map((f) => `${seite} (${name}): ${f}`));
    fehler.push(...treffer(ohneBegriffe(appText(bereich)), UI_TEXTE.nicht_gestuetzt_verboten).map((f) => `${seite} (${name}): ${f}`));
  }
  return fehler;
}

const AKTIONEN = new Map(SUCHKERN.vokabulare.find((v) => v.id === 'actions')!.terms.map((t) => [t.id, t.pref_label_de]));

/**
 * Alle Einträge sichtbar machen (die Liste zeigt sie schrittweise).
 * Sucht den Knopf über den Text statt über queryByRole: die Rollenabfrage berechnet bei jedem Klick
 * die Namen des ganzen, wachsenden Baums neu und brauchte so bis zu 60 s je Fall (CI-Zeitüberschreitung).
 */
function alleEintraege() {
  for (let i = 0; i < 100; i++) {
    const mehr = [...document.querySelectorAll('button')].find((b) => /^Weitere \d+ von/.test(b.textContent?.trim() ?? ''));
    if (!mehr) return;
    fireEvent.click(mehr);
  }
}

describe('Oberflächenregeln FMT 3.0 im Baukasten', () => {
  const ANFRAGEN: [string, Record<string, unknown>, SuchkernRahmen][] = [
    ['ohne Lernhandlung', { anzahl: 26 }, { klassengroesse: 26 }],
    ['Erklären, 26 Lernende, 15 Minuten', { handlung: 'act.explain', anzahl: 26, zeit: 15 }, { handlung: 'act.explain', klassengroesse: 26, zeitMin: 15 }],
    [
      'Vergleichen und Begründen, Wünsche, Stufe, kein Internet',
      { handlung: 'act.compare', handlung2: 'act.justify', funktion: 'erarbeitung', darstellung: 'enaktiv', stufe: 'primar-2', netz: false, geraete: 0 },
      { handlung: 'act.compare', handlung2: 'act.justify', pruef: { stufe: 'primar-2', netz: 'nein', geraete: '0' } }
    ],
    [
      'Bewegung, 200 Lernende, 3 Minuten',
      { handlung: 'act.perform_movement', anzahl: 200, zeit: 3, raum: ['stellflaeche'] },
      { handlung: 'act.perform_movement', klassengroesse: 200, zeitMin: 3 }
    ]
  ];

  it.each(ANFRAGEN)('Schritt 2 „%s“: keine verbotene Wendung, kein Passungswort', (n, angaben, rahmen) => {
    const antwort = SUCHE.sucheJson({ id: 'baukasten', angaben } as never, 'streng');
    const zustand: SucheZustand = antwort.ergebnis === 'rueckfrage' ? { art: 'rueckfrage', frage: antwort.frage, antwort } : { art: 'liste', antwort };
    const abbildung = abbildungSuchkern(rahmen, { aktionen: AKTIONEN });
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <MemoryRouter>
          <SuchkernAblaufHinweis />
          <SuchkernKlassenEtikett zustand={zustand} kennung="tps" />
          <SuchkernBaukastenPruefung
            zustand={zustand}
            abbildung={abbildung}
            geplant={[
              { methodId: 'tps', methodName: 'Think-Pair-Share', orderLabel: '1' },
              { methodId: 'gruppenpuzzle', methodName: 'Gruppenpuzzle', orderLabel: '2' }
            ]}
            onSprung={() => {}}
          />
        </MemoryRouter>
      </SuchdatenProvider>
    );
    alleEintraege();
    expect(document.querySelectorAll('[data-suchkern-bereich]').length).toBeGreaterThanOrEqual(3);
    expect(pruefe(`Baukasten ${n}`)).toEqual([]);
    expect(pruefeBereiche(`Baukasten ${n}`)).toEqual([]);
  }, 60_000);

  it.each([
    ['Ladefall', { art: 'laedt' }],
    ['Fehlerfall', { art: 'fehler', meldung: 'HTTP 500' }],
    ['Eingabefehler', { art: 'eingabefehler', meldung: 'baukasten: zeit 0 kleiner als Minimum 1', kategorie: 'zeit' }],
    ['ohne Angabe', { art: 'leer' }]
  ] as [string, SucheZustand][])('Schritt 2 %s: keine verbotene Wendung, kein Passungswort', (n, zustand) => {
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <MemoryRouter>
          <SuchkernBaukastenPruefung zustand={zustand} abbildung={abbildungSuchkern({}, { aktionen: AKTIONEN })} geplant={[]} onSprung={() => {}} />
        </MemoryRouter>
      </SuchdatenProvider>
    );
    expect(pruefe(`Baukasten ${n}`)).toEqual([]);
    expect(pruefeBereiche(`Baukasten ${n}`)).toEqual([]);
  });

  it.each([
    ['mit Lernhandlung', ['act.explain']],
    ['ohne Lernhandlung', []]
  ] as [string, string[]][])('Schritt 3 %s: keine verbotene Wendung, kein Passungswort', (n, handlungen) => {
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <SuchkernTeilgruppen pruefung={teilgruppenBeispiel(handlungen)} phaseLabel={() => '1 · Gruppenpuzzle'} />
      </SuchdatenProvider>
    );
    expect(document.querySelectorAll('article').length).toBe(2);
    expect(pruefe(`Schritt 3 ${n}`)).toEqual([]);
    expect(pruefeBereiche(`Schritt 3 ${n}`)).toEqual([]);
  });

  it('Baukasten-Seite, Schritte 1 bis 3: die 3.0-Bereiche bestehen beide Listen', async () => {
    vi.stubGlobal('fetch', (url: string, init: Parameters<typeof abrufWieApi>[1]) => abrufWieApi(url, init));
    const { PlannerPage } = await import('../src/pages/PlannerPage.js');
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <MemoryRouter initialEntries={['/planer']}>
          <PlannerPage />
        </MemoryRouter>
      </SuchdatenProvider>
    );
    const schritt = (k: number) => within(screen.getByRole('navigation', { name: 'Planungsschritte' })).getAllByRole('button')[k - 1] as HTMLButtonElement;
    fireEvent.change(screen.getByLabelText('Lernhandlung'), { target: { value: 'act.explain' } });
    fireEvent.change(screen.getByLabelText('Unterrichtsvorhaben beschreiben'), { target: { value: 'Klasse 7 Englisch, 26 Lernende erklären sich Wörter, 45 Minuten' } });
    expect(pruefeBereiche('Schritt 1')).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: /Ablauf vorschlagen/ }));
    await waitFor(() => expect(schritt(3).disabled).toBe(false));
    fireEvent.click(schritt(2));
    const bereich = await screen.findByRole('region', { name: 'Prüfung' });
    await waitFor(() => expect(within(bereich).getByText(/Methoden geprüft/)).toBeTruthy(), { timeout: 5000 });
    alleEintraege();
    expect(screen.getAllByText(/Ablaufvorlage, ungeprüft\./).length).toBeGreaterThan(0);
    expect(document.querySelectorAll('[data-suchkern-bereich="etikett"]').length).toBeGreaterThan(0);
    expect(pruefeBereiche('Schritt 2')).toEqual([]);
    // Arbeitsfläche (Paket 7): Katalogzeile, Prüfung der gewählten Methode und „Methode tauschen“ sind 3.0-Bereiche.
    expect(document.querySelector('[data-suchkern-bereich="katalog"]')?.textContent).toMatch(/Katalogangaben ungeprüft/);
    expect(document.querySelector('[data-suchkern-bereich="methode"]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Methode tauschen' }));
    expect(document.querySelector('[data-suchkern-bereich="tausch"]')).toBeTruthy();
    expect(pruefeBereiche('Arbeitsfläche')).toEqual([]);
    expect(pruefe('Arbeitsfläche')).toEqual([]);
    // Schritt 3 Teilgruppen: eine eingeschaltete Spur, die Vorschläge kommen von selbst.
    fireEvent.click(schritt(3));
    fireEvent.click(screen.getByRole('button', { name: /DaZ \/ Sprachförderung/ }));
    await screen.findByRole('table', { name: 'Teilgruppen je Phase' });
    expect(pruefeBereiche('Schritt 3')).toEqual([]);
    fireEvent.click(schritt(2));
    expect(document.querySelector('[data-suchkern-bereich="rueckfrage"], [data-suchkern-bereich="katalog"]')).toBeTruthy();
    expect(pruefeBereiche('Arbeitsfläche mit Teilgruppe')).toEqual([]);
    // Szenario: Vorschau und Entwurf.
    fireEvent.click(schritt(4));
    expect(pruefeBereiche('Szenario')).toEqual([]);
    vi.unstubAllGlobals();
  }, 60_000);

  it('Differenzierungsseite: die Befunde der Prüfung bestehen beide Listen', async () => {
    const { ACTIVE_PLANNER_DRAFT_KEY } = await import('../src/planner/scenarioStorage.js');
    window.sessionStorage.setItem(
      ACTIVE_PLANNER_DRAFT_KEY,
      JSON.stringify({
        updatedAt: new Date().toISOString(),
        title: 'Physik · Dichte',
        scenarioText: 'Physik Klasse 7 Dichte',
        maxTechnik: '',
        ohneInternet: false,
        ohneKI: false,
        arrangement: {
          typ: 'Arrangement',
          name: 'Dichte',
          kontext: { bildungsstufe: 'sek1', zeitbudgetMin: 45 },
          ablauf: { typ: 'Sequenz', teile: [{ typ: 'Einsatz', baustein: 'gruppenpuzzle', dauerMin: 20 }, { typ: 'Einsatz', baustein: 'partnerarbeit', dauerMin: 15 }] }
        },
        groups: [
          { id: 'regel', label: 'Regelgruppe', profile: '', focus: 'regel', active: true },
          { id: 'x', label: 'Gruppe X', profile: '', focus: 'custom', active: true, count: 2, ohneBewegung: true, ohneSchrift: ['lesen'] }
        ],
        suchkern: { handlungen: ['act.explain'], anzahl: 24 }
      })
    );
    const { DifferentiationPage } = await import('../src/pages/DifferentiationPage.js');
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <MemoryRouter initialEntries={['/differenzierung?source=planner']}>
          <DifferentiationPage />
        </MemoryRouter>
      </SuchdatenProvider>
    );
    fireEvent.click(screen.getByRole('tab', { name: /Gesamtansicht/i }));
    const bereich = screen.getByRole('region', { name: 'Prüfung der Anpassungen' });
    expect(within(bereich).getAllByRole('article').length).toBeGreaterThan(0);
    expect(pruefeBereiche('Differenzierung')).toEqual([]);
    window.sessionStorage.clear();
  }, 60_000);
});
