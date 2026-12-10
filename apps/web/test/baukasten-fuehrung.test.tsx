import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { createMatcher, createSearch, createValidator, type CatalogBundle, type FmtData } from '@fmt/core';
import { PlannerPage } from '../src/pages/PlannerPage.js';
import { Seitenleiste } from '../src/components/Seitenleiste.js';
import { BaukastenStandProvider, useBaukastenStand } from '../src/planner/BaukastenStand.js';
import { createChainPreset } from './kettenVorlage.js';
import { SAVED_SCENARIOS_KEY } from '../src/planner/scenarioStorage.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;
const DATA = { ...BUNDLE, VERSION: BUNDLE.version } as unknown as FmtData;
const validator = createValidator(DATA);
const labels = new Map<string, string>();
for (const s of BUNDLE.schemes) for (const w of s.werte || (s.gruppen || []).flatMap((g) => g.werte)) labels.set(`${s.id}:${w.id}`, w.label);

const CATALOG = {
  bundle: BUNDLE,
  meta: null,
  blocksById: new Map(BUNDLE.bausteine.map((b) => [b.kennung, b])),
  validator,
  search: createSearch(DATA, validator),
  matcher: createMatcher(DATA, validator),
  exampleRegistry: new Map(BUNDLE.beispiele.filter((e) => e['@id']).map((e) => [e['@id']!, e])),
  labelOf: (scheme: string, code: string) => labels.get(`${scheme}:${code}`) || code,
  valuesOf: (scheme: string) => {
    const s = BUNDLE.schemes.find((x) => x.id === scheme);
    return s ? s.werte || (s.gruppen || []).flatMap((g) => g.werte) : [];
  },
  pendingPlannerBlock: null,
  consumePendingPlannerBlock: () => null,
  byok: { enabled: false, apiKey: '', provider: '', model: '', baseUrl: '', directBrowser: false },
  setLlmSettingsOpen: () => {}
};

vi.mock('../src/data/CatalogContext.js', () => ({ useCatalog: () => CATALOG }));

// jsdom kennt kein scrollIntoView: ein Stub, den vi.spyOn beobachten kann, und der nach jedem Test wieder verschwindet.
let rollStub = false;
function rollen() {
  if (!('scrollIntoView' in Element.prototype)) {
    Object.defineProperty(Element.prototype, 'scrollIntoView', { value: () => {}, configurable: true, writable: true });
    rollStub = true;
  }
  return vi.spyOn(Element.prototype, 'scrollIntoView');
}

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  window.localStorage.clear();
  vi.restoreAllMocks();
  if (rollStub) {
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
    rollStub = false;
  }
});

/** Die Leiste, wie Layout sie zeigt: sie liest den Stand, den der Baukasten meldet. */
function Leiste() {
  const { stand } = useBaukastenStand();
  return <Seitenleiste arten={[]} baukasten={stand} schiene={false} onSchiene={() => {}} />;
}

function zeigeBaukasten(ohneSeite = false) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <BaukastenStandProvider>
        <Leiste />
        {ohneSeite ? null : <PlannerPage />}
      </BaukastenStandProvider>
    </MemoryRouter>
  );
}

const hauptnav = () => screen.getByRole('navigation', { name: 'Hauptnavigation' });
const leistenSchritte = () => within(within(hauptnav()).getByRole('navigation', { name: 'Planungsschritte' })).getAllByRole('button') as HTMLButtonElement[];
const schrittleiste = () => screen.getAllByRole('navigation', { name: 'Planungsschritte' }).find((n) => !hauptnav().contains(n))!;
const station = (n: number) => within(schrittleiste()).getAllByRole('button')[n - 1] as HTMLButtonElement;
const weiterLeisten = () => document.querySelectorAll('.bk-weiter');
const propose = (text: string) => {
  fireEvent.change(screen.getByLabelText('Unterrichtsvorhaben beschreiben'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: /Ablauf vorschlagen/ }));
};
const GESPERRT = 'Erst im Schritt Vorhaben einen Ablauf vorschlagen lassen';

describe('Baukasten-Führung: Standort, offene Punkte, nächster Schritt', () => {
  it('meldet ohne Endlosschleife und beim Verlassen nichts mehr', () => {
    const fehler = vi.spyOn(console, 'error');
    const { rerender } = zeigeBaukasten();
    expect(leistenSchritte()).toHaveLength(5);
    expect(fehler.mock.calls.map((c) => String(c[0])).filter((t) => /Maximum update depth/.test(t))).toEqual([]);
    rerender(
      <MemoryRouter initialEntries={['/']}>
        <BaukastenStandProvider>
          <Leiste />
        </BaukastenStandProvider>
      </MemoryRouter>
    );
    // Der Provider bleibt; ohne den Baukasten zeigt die Leiste keine Schritte mehr.
    expect(within(hauptnav()).queryByRole('navigation', { name: 'Planungsschritte' })).toBeNull();
  });

  it('Leiste: fünf Schritte, Schritt 1 ist der aktuelle', () => {
    zeigeBaukasten();
    const s = leistenSchritte();
    expect(s.map((b) => b.textContent)).toEqual([
      expect.stringContaining('Vorhaben'),
      expect.stringContaining('Methoden'),
      expect.stringContaining('Teilgruppen'),
      expect.stringContaining('Material'),
      expect.stringContaining('Szenario')
    ]);
    expect(s[0].getAttribute('aria-current')).toBe('step');
    expect(station(1).getAttribute('aria-current')).toBe('step');
  });

  it('ohne Ablauf: Schritte 3 bis 5 gesperrt mit Grund, „Weiter“ gesperrt, kein „Als Nächstes“', () => {
    zeigeBaukasten();
    for (const n of [3, 4, 5]) {
      expect(leistenSchritte()[n - 1].disabled).toBe(true);
      expect(leistenSchritte()[n - 1].title).toBe(GESPERRT);
      expect(station(n).disabled).toBe(true);
      expect(station(n).title).toBe(GESPERRT);
    }
    expect(screen.queryByText(/Als Nächstes/)).toBeNull();
    fireEvent.click(station(2));
    expect((screen.getByRole('button', { name: 'Weiter zu Teilgruppen' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('mit Ablauf: Schritt 1 ist erledigt, als Nächstes kommen die Methoden', () => {
    zeigeBaukasten();
    fireEvent.click(screen.getByRole('button', { name: 'Mathe · Bruchrechnen (90 min)' }));
    const eins = leistenSchritte()[0];
    expect(eins.className).toContain('lt-schritt--erledigt');
    expect(eins.textContent).toContain('✓');
    expect(station(1).textContent).toContain('✓');
    expect(screen.getByText(/^Als Nächstes: Methoden – /)).toBeTruthy();
  });

  it('nur besuchte Schritte gelten als erledigt', () => {
    zeigeBaukasten();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    // Material und Szenario sind frei, aber noch nicht besucht.
    expect(leistenSchritte()[3].className).toContain('lt-schritt--offen');
    expect(leistenSchritte()[4].className).toContain('lt-schritt--offen');
  });

  it('offene Punkte: die Weiter-Leiste nennt sie und springt zum ersten Fehler', () => {
    const arrangement = createChainPreset('konzeptaufbau', BUNDLE) as unknown as { ablauf: { haupt: { teile: unknown[] } } };
    // Nur die erste Phase: die Kette ist nicht gedeckt, ein Fehler der Live-Prüfung.
    arrangement.ablauf.haupt.teile = arrangement.ablauf.haupt.teile.slice(0, 1);
    window.localStorage.setItem(
      SAVED_SCENARIOS_KEY,
      JSON.stringify([{ id: 'sc_f', savedAt: '2026-01-01T00:00:00Z', title: 'Fehler', fach: 'Physik', thema: 'Dichte', hinweise: '', arrangement, groups: [], aiDiffByStep: {}, oerByStep: {}, elaboration: null }])
    );
    const roll = rollen();
    zeigeBaukasten();
    fireEvent.click(screen.getByRole('button', { name: /Gespeichert \(1\)/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Laden' }));
    expect(station(2).getAttribute('aria-current')).toBe('step');
    const leiste = weiterLeisten()[0] as HTMLElement;
    const pille = within(leiste).getByRole('button', { name: /^\d+ (offener Punkt|offene Punkte)$/ });
    const n = Number(/^\d+/.exec(pille.textContent || '')![0]);
    expect(pille.textContent).toBe(n === 1 ? '1 offener Punkt' : `${n} offene Punkte`);
    // Die Leiste zählt dieselben offenen Punkte.
    expect(leistenSchritte()[1].textContent).toContain(String(n));
    // Auch bei zugeklappter Prüfung findet der Sprung den Fehler.
    fireEvent.click(screen.getByRole('button', { name: /✕ \d+ zu prüfen/ }));
    roll.mockClear();
    fireEvent.click(pille);
    const ziel = document.getElementById('bk-erster-fehler');
    expect(ziel).toBeTruthy();
    expect(roll.mock.contexts).toContain(ziel);
  });

  it('Schritt 2 mit sauberem Ablauf: keine Pille, die Leiste zählt nichts', () => {
    zeigeBaukasten();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    expect(station(2).getAttribute('aria-current')).toBe('step');
    expect(within(weiterLeisten()[0] as HTMLElement).queryByRole('button', { name: /offen/ })).toBeNull();
    expect(leistenSchritte()[1].querySelector('.lt-offen')).toBeNull();
  });

  it('Schritt 3: die Pille springt zum ersten offenen Vorschlag', () => {
    const roll = rollen();
    zeigeBaukasten();
    propose('Mathematik Klasse 6, Brüche, Klassenarbeit, 90 Minuten, 26 Lernende');
    fireEvent.click(screen.getByRole('button', { name: 'Weiter zu Teilgruppen' }));
    fireEvent.click(screen.getByRole('button', { name: /DaZ \/ Sprachförderung/ }));
    fireEvent.click(screen.getByRole('button', { name: /Leistungsstark \/ Vertiefung/ }));
    fireEvent.click(screen.getByRole('button', { name: /^(Vorschläge holen|Erneut prüfen)$/ }));
    const pille = within(weiterLeisten()[0] as HTMLElement).getByRole('button', { name: /^\d+ (offener Punkt|offene Punkte)$/ });
    roll.mockClear();
    fireEvent.click(pille);
    const ziel = document.querySelector('.bk-bahn-zelle[data-zustand="offen"]') ?? document.getElementById('bk-offene-vorschlaege');
    expect(ziel).toBeTruthy();
    expect(roll.mock.contexts).toEqual([ziel]);
  });

  it('Du bist hier: über dem Titel stehen Nummer, Name und Ziel des Schritts', () => {
    zeigeBaukasten();
    expect(screen.getByText('Schritt 1 von 5 · Vorhaben: Was du unterrichten willst')).toBeTruthy();
    fireEvent.click(station(2));
    expect(screen.getByText('Schritt 2 von 5 · Methoden: Ablauf für die ganze Klasse')).toBeTruthy();
    expect(screen.queryByText(/^Schritt 1 von 5/)).toBeNull();
  });

  it('Schublade: ein Schritt aus der Leiste schließt sie', () => {
    zeigeBaukasten();
    const menue = screen.getByRole('button', { name: 'Menü' });
    fireEvent.click(menue);
    expect(menue.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(leistenSchritte()[1]);
    expect(menue.getAttribute('aria-expanded')).toBe('false');
    expect(station(2).getAttribute('aria-current')).toBe('step');
  });

  it('ohne offene Punkte steht in der Mitte nichts', () => {
    zeigeBaukasten();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    fireEvent.click(screen.getByRole('button', { name: 'Weiter zu Teilgruppen' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ohne Teilgruppen weiter' }));
    expect(within(weiterLeisten()[0] as HTMLElement).queryByText(/offen/)).toBeNull();
  });

  it('Fokus: nach „Weiter zu Teilgruppen“ liegt er auf der Überschrift von Schritt 3', () => {
    zeigeBaukasten();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    fireEvent.click(screen.getByRole('button', { name: 'Weiter zu Teilgruppen' }));
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Teilgruppen' }));
  });

  it('kein Doppel: je Schritt genau eine Weiter-Leiste', () => {
    zeigeBaukasten();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    for (const n of [1, 2, 3, 4, 5]) {
      fireEvent.click(station(n));
      expect(weiterLeisten(), `Schritt ${n}`).toHaveLength(1);
      expect(document.querySelectorAll('.bk-fuss'), `Schritt ${n}`).toHaveLength(0);
    }
  });
});

describe('Klebende Leisten: deckend, auf dem Handy nur Knöpfe', () => {
  const css = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'styles', 'baukasten.css'), 'utf8');
  const regel = (sel: string) => new RegExp(`(^|\\n)${sel.replace(/\./g, '\\.')} \\{([^}]*)\\}`).exec(css)?.[2] ?? '';

  it('Schrittleiste und Weiter-Leiste haben einen deckenden Hintergrund', () => {
    expect(regel('.bk-schritte')).toMatch(/background: var\(--paper\);/);
    expect(regel('.bk-weiter')).toMatch(/background: var\(--paper\);/);
  });

  it('unter 600 px bleibt der Erklärsatz der Weiter-Leiste nur für Vorleseprogramme', () => {
    const block = /@media \(max-width: 599\.98px\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    expect(block).toMatch(/\.bk-weiter \.bk-fuss-satz \{[^}]*clip-path: inset\(50%\);[^}]*\}/);
    expect(block).not.toMatch(/display: none/);
    // Der Satz steht weiter im Dokument; Pille und Knöpfe bleiben unberührt.
    zeigeBaukasten();
    fireEvent.click(screen.getByRole('button', { name: 'Mathe · Bruchrechnen (90 min)' }));
    fireEvent.click(station(2));
    expect(within(weiterLeisten()[0] as HTMLElement).getByText(/Braucht ein Teil der Klasse etwas anderes/)).toBeTruthy();
  });
});
