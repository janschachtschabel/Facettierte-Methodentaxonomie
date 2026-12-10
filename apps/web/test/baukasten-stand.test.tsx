import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { createMatcher, createSearch, createValidator, type CatalogBundle, type FmtData } from '@fmt/core';
import { PlannerPage } from '../src/pages/PlannerPage.js';
import { ACTIVE_PLANNER_DRAFT_KEY, DIFF_HANDOFF_KEY, SAVED_SCENARIOS_KEY } from '../src/planner/scenarioStorage.js';
import { createChainPreset } from './kettenVorlage.js';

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

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  window.localStorage.clear();
});

const zeige = () =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <PlannerPage />
    </MemoryRouter>
  );
const station = (n: 1 | 2 | 3 | 4 | 5) =>
  within(screen.getByRole('navigation', { name: 'Planungsschritte', hidden: true })).getAllByRole('button', { hidden: true })[n - 1] as HTMLButtonElement;
const textfeld = () => screen.getByLabelText('Unterrichtsvorhaben beschreiben') as HTMLTextAreaElement;
const entwurf = (extra: Record<string, unknown> = {}, arrangement: unknown = createChainPreset('konzeptaufbau', BUNDLE)) =>
  window.sessionStorage.setItem(
    ACTIVE_PLANNER_DRAFT_KEY,
    JSON.stringify({ updatedAt: '', title: 't', fach: 'Physik', thema: 'Dichte', scenarioText: 'Physik Dichte', maxTechnik: '', ohneInternet: false, ohneKI: false, arrangement, groups: [], ...extra })
  );

describe('Baukasten-Stand bleibt erhalten', () => {
  it('Rückkehr: Schritt, Ablauf und Text sind nach dem Wechsel wieder da', () => {
    const erst = zeige();
    fireEvent.click(screen.getByRole('button', { name: 'Mathe · Bruchrechnen (90 min)' }));
    const text = textfeld().value;
    expect(text).not.toBe('');
    fireEvent.click(station(2));
    expect(station(2).getAttribute('aria-current')).toBe('step');
    const phasen = station(2).textContent;
    erst.unmount();

    expect(window.sessionStorage.getItem(DIFF_HANDOFF_KEY)).toBeNull();
    zeige();
    expect(station(2).getAttribute('aria-current')).toBe('step');
    expect(station(2).textContent).toMatch(/\d+ Phasen/);
    expect(station(2).textContent).toBe(phasen);
    fireEvent.click(station(1));
    expect(textfeld().value).toBe(text);
  });

  it('Alte Kennung: ein Entwurf mit einer früheren Kennung wird übernommen', () => {
    const [alt, neu] = Object.entries(BUNDLE.weiterleitungen!)[0];
    const arrangement = JSON.parse(JSON.stringify(createChainPreset('konzeptaufbau', BUNDLE)).replace('"baustein":"loesungsbeispiele"', `"baustein":"${alt}"`));
    expect(JSON.stringify(arrangement)).toContain(`"baustein":"${alt}"`);
    entwurf({ schritt: 2 }, arrangement);
    zeige();
    expect(station(2).getAttribute('aria-current')).toBe('step');
    const gespeichert = window.sessionStorage.getItem(ACTIVE_PLANNER_DRAFT_KEY)!;
    expect(gespeichert).not.toContain(`"baustein":"${alt}"`);
    expect(gespeichert).toContain(`"baustein":"${neu}"`);
  });

  it('Alter Entwurf ohne Schritt: mit Ablauf öffnet Schritt 2', () => {
    entwurf();
    zeige();
    expect(station(2).getAttribute('aria-current')).toBe('step');
    fireEvent.click(station(1));
    expect(textfeld().value).toBe('Physik Dichte');
  });

  it('Alter Entwurf ohne Schritt und ohne Ablauf: Schritt 1 mit dem Text', () => {
    const leer = createChainPreset('konzeptaufbau', BUNDLE) as unknown as { ablauf: { haupt: { teile: unknown[] }; begleitend?: unknown[] } };
    leer.ablauf.haupt.teile = [];
    leer.ablauf.begleitend = [];
    entwurf({}, leer);
    zeige();
    expect(station(1).getAttribute('aria-current')).toBe('step');
    expect(textfeld().value).toBe('Physik Dichte');
  });

  it('Der Schritt wird beim Wechsel gespeichert', () => {
    entwurf({ schritt: 2 });
    zeige();
    fireEvent.click(station(3));
    expect(JSON.parse(window.sessionStorage.getItem(ACTIVE_PLANNER_DRAFT_KEY)!).schritt).toBe(3);
  });

  it('Übergabe aus der Matrix bleibt vorrangig: ihre Teilgruppen gelten, nicht die des Entwurfs', () => {
    const gruppe = (id: string, label: string) => ({ id, label, profile: label, focus: 'basis', active: true, matrixValues: {} });
    entwurf({ schritt: 2, groups: [gruppe('entwurf_a', 'Gruppe aus dem Entwurf')] });
    window.sessionStorage.setItem(
      DIFF_HANDOFF_KEY,
      JSON.stringify({ returnToStep3: true, groups: [{ id: 'matrix_b', label: 'Gruppe aus der Matrix', matrixValues: {} }] })
    );
    zeige();
    expect(station(3).getAttribute('aria-current')).toBe('step');
    const gruppen = (JSON.parse(window.sessionStorage.getItem(ACTIVE_PLANNER_DRAFT_KEY)!).groups as Array<{ label: string }>).map((g) => g.label);
    expect(gruppen).toEqual(['Gruppe aus der Matrix']);
    // Der übrige Stand kommt aus dem Entwurf.
    fireEvent.click(station(1));
    expect(textfeld().value).toBe('Physik Dichte');
  });

  it('Ein Beispiel ersetzt den Entwurf und bleibt auch nach erneutem Zeichnen', () => {
    entwurf({ schritt: 2 });
    const ansicht = zeige();
    const phasenEntwurf = station(2).textContent;
    fireEvent.click(station(1));
    fireEvent.click(screen.getByRole('button', { name: 'Mathe · Bruchrechnen (90 min)' }));
    const text = textfeld().value;
    expect(text).not.toBe('Physik Dichte');
    const phasenBeispiel = station(2).textContent;
    expect(phasenBeispiel).not.toBe(phasenEntwurf);
    ansicht.rerender(
      <MemoryRouter initialEntries={['/']}>
        <PlannerPage />
      </MemoryRouter>
    );
    expect(textfeld().value).toBe(text);
    expect(station(2).textContent).toBe(phasenBeispiel);
    expect(JSON.parse(window.sessionStorage.getItem(ACTIVE_PLANNER_DRAFT_KEY)!).scenarioText).toBe(text);
  });

  it('Ein geladenes Szenario übernimmt nicht die Anfrage des alten Entwurfs', () => {
    entwurf({ schritt: 2, anfrage: { text: 'alt', raum: 'turnhalle' } });
    zeige();
    expect(JSON.parse(window.sessionStorage.getItem(ACTIVE_PLANNER_DRAFT_KEY)!).anfrage).toBeDefined();
    cleanup();
    const szenario = {
      id: 'sc_1',
      savedAt: '2026-12-01T10:00:00.000Z',
      title: 'Gespeichertes Szenario',
      fach: 'Biologie',
      thema: 'Zelle',
      hinweise: '',
      scenarioText: 'Biologie Zelle',
      arrangement: createChainPreset('konzeptaufbau', BUNDLE),
      groups: [],
      aiDiffByStep: {},
      oerByStep: {},
      elaboration: null
    };
    window.localStorage.setItem(SAVED_SCENARIOS_KEY, JSON.stringify([szenario]));
    zeige();
    fireEvent.click(screen.getByRole('button', { name: 'Gespeichert (1)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Laden' }));
    const gespeichert = JSON.parse(window.sessionStorage.getItem(ACTIVE_PLANNER_DRAFT_KEY)!);
    expect(gespeichert.scenarioText).toBe('Biologie Zelle');
    expect(gespeichert.anfrage).toBeUndefined();
  });
});

describe('Neu beginnen', () => {
  const oeffneMehr = () => fireEvent.click(screen.getByText('Mehr', { selector: 'summary' }));

  it('leert den Baukasten und den Entwurf; gespeicherte Szenarien bleiben', () => {
    window.localStorage.setItem(SAVED_SCENARIOS_KEY, '[]');
    const vorher = window.localStorage.getItem(SAVED_SCENARIOS_KEY);
    entwurf({ schritt: 3, anfrage: { text: 'alt', raum: 'turnhalle' } });
    const erst = zeige();
    expect(station(3).getAttribute('aria-current')).toBe('step');
    oeffneMehr();
    fireEvent.click(screen.getByRole('button', { name: 'Neu beginnen' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ja, alles leeren' }));

    expect(station(1).getAttribute('aria-current')).toBe('step');
    expect(textfeld().value).toBe('');
    expect(station(2).textContent).not.toMatch(/\d+ Phasen/);
    expect(screen.getByRole('status').textContent).toContain('Neu begonnen');
    // Der alte Entwurf ist weg; der neue ist leer.
    const neu = JSON.parse(window.sessionStorage.getItem(ACTIVE_PLANNER_DRAFT_KEY) || '{}');
    expect(neu.scenarioText || '').toBe('');
    expect(neu.anfrage).toBeUndefined();
    expect(neu.schritt ?? 1).toBe(1);
    expect(window.localStorage.getItem(SAVED_SCENARIOS_KEY)).toBe(vorher);

    erst.unmount();
    zeige();
    expect(station(1).getAttribute('aria-current')).toBe('step');
    expect(textfeld().value).toBe('');
  });

  it('Abbrechen lässt alles, wie es ist', () => {
    entwurf({ schritt: 2 });
    zeige();
    oeffneMehr();
    fireEvent.click(screen.getByRole('button', { name: 'Neu beginnen' }));
    fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }));
    expect(screen.getByRole('button', { name: 'Neu beginnen' })).toBeTruthy();
    expect(station(2).getAttribute('aria-current')).toBe('step');
    expect(JSON.parse(window.sessionStorage.getItem(ACTIVE_PLANNER_DRAFT_KEY)!).scenarioText).toBe('Physik Dichte');
  });
});
