import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { createMatcher, createSearch, createValidator, type CatalogBundle, type FmtData } from '@fmt/core';
import { PlannerPage } from '../src/pages/PlannerPage.js';
import {
  ACTIVE_PLANNER_DRAFT_KEY,
  DIFF_HANDOFF_KEY,
  SAVED_SCENARIOS_KEY,
  entwurfOhneKi,
  istKiMaterial,
  loadActivePlannerDraft,
  saveActivePlannerDraft,
  type ActivePlannerDraft
} from '../src/planner/scenarioStorage.js';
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

/** Material und KI-Ergebnisse eines Entwurfs in Schritt 5. */
const OER = { id: 'oer-1', title: 'Arbeitsblatt Dichte', description: '', url: 'https://example.org/dichte', wwwurl: 'https://example.org/dichte', source: 'wlo' };
const HILFE = { id: 'hilfe-1', stepKey: 'step-0', title: 'Wortliste', materialType: 'hilfe', content: 'Masse, Volumen', createdAt: '2026-12-10T10:00:00.000Z', groupId: 'g1' };
const KI_MATERIAL = { id: 'ki-1', stepKey: 'step-0', title: 'Lesetext', materialType: 'lesetext', content: 'Ein langer Text …', createdAt: '2026-12-10T10:00:00.000Z' };
const ZEILE = {
  key: 'step-0',
  orderLabel: '1',
  phaseLabel: 'Einstieg',
  durationMin: 10,
  methodId: 'loesungsbeispiele',
  methodName: 'Lösungsbeispiele',
  methodProcedure: 'Vorgehen',
  teacherAction: 'zeigt',
  learnerAction: 'lesen',
  groupAdaptations: {},
  materialsAndOer: ''
};
const MATERIAL_UND_KI = {
  oerByStep: { 'step-0': [OER] },
  generatedMaterials: [HILFE, KI_MATERIAL],
  thematicRows: [ZEILE],
  elaboration: '# Ausgestaltung\nText der KI',
  aiDiffByStep: { 'step-0': [{ groupId: 'g1', text: 'Mehr Zeit' }] }
};

describe('Entwurf mit Material und KI-Ergebnissen', () => {
  it('Rückkehr: Material und KI-Ausgestaltung kommen mit und werden wieder gespeichert', () => {
    entwurf({ schritt: 5, ...MATERIAL_UND_KI });
    const erst = zeige();
    expect(station(5).getAttribute('aria-current')).toBe('step');
    expect(screen.queryByText(/zu groß zum Zwischenspeichern/)).toBeNull();
    erst.unmount();
    // Der Baukasten schreibt den Entwurf aus seinem Zustand neu: Was er hergestellt hat, steht wieder darin.
    const gespeichert = JSON.parse(window.sessionStorage.getItem(ACTIVE_PLANNER_DRAFT_KEY)!);
    expect(gespeichert.schritt).toBe(5);
    expect(gespeichert.oerByStep).toEqual(MATERIAL_UND_KI.oerByStep);
    expect(gespeichert.generatedMaterials).toEqual(MATERIAL_UND_KI.generatedMaterials);
    expect(gespeichert.thematicRows).toEqual(MATERIAL_UND_KI.thematicRows);
    expect(gespeichert.elaboration).toBe(MATERIAL_UND_KI.elaboration);
    expect(gespeichert.aiDiffByStep).toEqual(MATERIAL_UND_KI.aiDiffByStep);
  });

  it('Speichern und Laden: Material und KI-Ergebnisse überstehen den Weg durch sessionStorage', () => {
    const draft = { updatedAt: '', title: 't', fach: '', thema: '', scenarioText: 'x', maxTechnik: '', ohneInternet: false, ohneKI: false, arrangement: createChainPreset('konzeptaufbau', BUNDLE), groups: [], schritt: 5, ...MATERIAL_UND_KI } as unknown as ActivePlannerDraft;
    expect(saveActivePlannerDraft(draft)).toBe('voll');
    const geladen = loadActivePlannerDraft()!;
    expect(geladen.oerByStep).toEqual(MATERIAL_UND_KI.oerByStep);
    expect(geladen.generatedMaterials).toEqual(MATERIAL_UND_KI.generatedMaterials);
    expect(geladen.thematicRows).toEqual(MATERIAL_UND_KI.thematicRows);
    expect(geladen.elaboration).toBe(MATERIAL_UND_KI.elaboration);
    expect(geladen.kiAusgelassen).toBeUndefined();
  });

  it('Zu groß: ohne den KI-Teil gespeichert; nach der Rückkehr steht ein Hinweis da', () => {
    const echt = Storage.prototype.setItem;
    // Der Speicher nimmt nur Entwürfe ohne die Ausgestaltung der KI.
    const spion = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      if (k === ACTIVE_PLANNER_DRAFT_KEY && v.includes('Text der KI')) throw new DOMException('voll', 'QuotaExceededError');
      echt.call(this, k, v);
    });
    try {
      const draft = { updatedAt: '', title: 't', fach: '', thema: '', scenarioText: 'x', maxTechnik: '', ohneInternet: false, ohneKI: false, arrangement: createChainPreset('konzeptaufbau', BUNDLE), groups: [], schritt: 5, ...MATERIAL_UND_KI } as unknown as ActivePlannerDraft;
      expect(saveActivePlannerDraft(draft)).toBe('ohneKi');
      const geladen = loadActivePlannerDraft()!;
      expect(geladen.kiAusgelassen).toBe(true);
      // Das Material bleibt: zugeordnete OER und übernommene Hilfen; KI-Ergebnisse fallen weg.
      expect(geladen.oerByStep).toEqual(MATERIAL_UND_KI.oerByStep);
      expect(geladen.generatedMaterials).toEqual([HILFE]);
      expect(geladen.thematicRows ?? null).toBeNull();
      expect(geladen.elaboration ?? null).toBeNull();
      expect(geladen.aiDiffByStep ?? {}).toEqual({});
    } finally {
      spion.mockRestore();
    }
    zeige();
    expect(station(5).getAttribute('aria-current')).toBe('step');
    expect(screen.getByText('Die Ergebnisse der KI (Ausgestaltung, Materialien, Vorschläge) waren zu groß zum Zwischenspeichern und müssen neu erzeugt werden.')).toBeTruthy();
    // Der neu geschriebene Entwurf trägt den Hinweis nicht weiter.
    expect(JSON.parse(window.sessionStorage.getItem(ACTIVE_PLANNER_DRAFT_KEY)!).kiAusgelassen).toBeUndefined();
  });

  it('Speicher gesperrt: kein Fehler', () => {
    const spion = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('gesperrt');
    });
    try {
      const draft = { updatedAt: '', title: 't', fach: '', thema: '', scenarioText: 'x', maxTechnik: '', ohneInternet: false, ohneKI: false, arrangement: createChainPreset('konzeptaufbau', BUNDLE), groups: [], ...MATERIAL_UND_KI } as unknown as ActivePlannerDraft;
      expect(saveActivePlannerDraft(draft)).toBe('nicht');
    } finally {
      spion.mockRestore();
    }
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

describe('Entscheidungen aus Schritt 3', () => {
  const gespeichert = () => JSON.parse(window.sessionStorage.getItem(ACTIVE_PLANNER_DRAFT_KEY)!);

  it('Rückkehr: die Zuordnung der Teilgruppen wird hergestellt und wieder gespeichert', () => {
    entwurf({ schritt: 3, subgroupMethods: { 'step-0': { g1: 'gruppenpuzzle' } } });
    const erst = zeige();
    erst.unmount();
    expect(loadActivePlannerDraft()!.subgroupMethods).toEqual({ 'step-0': { g1: 'gruppenpuzzle' } });
  });

  it('Alte Kennung: die heutige Kennung steht im Entwurf', () => {
    const [alt, neu] = Object.entries(BUNDLE.weiterleitungen!)[0];
    entwurf({ schritt: 2, subgroupMethods: { 'step-0': { g1: alt } } });
    zeige();
    expect(gespeichert().subgroupMethods).toEqual({ 'step-0': { g1: neu } });
  });

  it('Unbekannte Methode und kaputte Form fallen still weg; Schritt 2 öffnet', () => {
    entwurf({ schritt: 2, subgroupMethods: { s1: { g1: 'gibt-es-nicht' } } });
    zeige();
    expect(station(2).getAttribute('aria-current')).toBe('step');
    expect(JSON.stringify(gespeichert().subgroupMethods ?? {})).not.toContain('gibt-es-nicht');
    cleanup();
    for (const kaputt of [[], { s1: { g1: 5 } }]) {
      window.sessionStorage.clear();
      entwurf({ schritt: 2, subgroupMethods: kaputt });
      zeige();
      expect(station(2).getAttribute('aria-current')).toBe('step');
      const m = loadActivePlannerDraft()!.subgroupMethods;
      expect(Object.values(m ?? {}).flatMap((x) => Object.values(x))).toEqual([]);
      cleanup();
    }
  });

  it('Schlüssel wie __proto__, constructor und prototype im Entwurf fallen weg; der Baukasten öffnet', () => {
    entwurf({ schritt: 2 });
    const mit = JSON.parse(window.sessionStorage.getItem(ACTIVE_PLANNER_DRAFT_KEY)!);
    // JSON.parse legt „__proto__“ als eigenen Schlüssel an; so liegt der Entwurf im Speicher.
    const gift = '{"__proto__":{"g1":"gruppenpuzzle"},"constructor":{"g1":"gruppenpuzzle"},"prototype":{"g1":"gruppenpuzzle"},"step-0":{"__proto__":"gruppenpuzzle","constructor":"gruppenpuzzle","g1":"gruppenpuzzle"}}';
    window.sessionStorage.setItem(ACTIVE_PLANNER_DRAFT_KEY, JSON.stringify(mit).replace(/\}$/, `,"subgroupMethods":${gift}}`));
    const geladen = loadActivePlannerDraft()!.subgroupMethods!;
    expect(Object.keys(geladen)).toEqual(['step-0']);
    expect(Object.keys(geladen['step-0'])).toEqual(['g1']);
    zeige();
    expect(station(2).getAttribute('aria-current')).toBe('step');
    const nach = gespeichert().subgroupMethods;
    expect(Object.keys(nach)).toEqual(['step-0']);
    expect(Object.keys(nach['step-0'])).toEqual(['g1']);
    expect(({} as Record<string, unknown>).g1).toBeUndefined();
  });

  it('Neu beginnen leert auch die Zuordnung', () => {
    entwurf({ schritt: 3, subgroupMethods: { 'step-0': { g1: 'gruppenpuzzle' } } });
    zeige();
    fireEvent.click(screen.getByText('Mehr', { selector: 'summary' }));
    fireEvent.click(screen.getByRole('button', { name: 'Neu beginnen' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ja, alles leeren' }));
    const neu = gespeichert();
    expect(Object.keys(neu.subgroupMethods ?? {})).toEqual([]);
  });
});

describe('Kennzeichen für KI-Material', () => {
  const m = (extra: Record<string, unknown>) => ({ id: 'a', stepKey: 'step-0', title: 't', content: 'c', createdAt: '', ...extra }) as never;
  it('istKiMaterial', () => {
    expect(istKiMaterial(m({ materialType: 'arbeitsblatt' }))).toBe(true);
    expect(istKiMaterial(m({ materialType: 'hilfe' }))).toBe(false);
    expect(istKiMaterial(m({ materialType: 'arbeitsblatt', herkunft: 'zuordnung' }))).toBe(false);
    expect(istKiMaterial(m({ materialType: 'hilfe', herkunft: 'ki' }))).toBe(true);
  });

  it('entwurfOhneKi behält Zuordnungen, entfernt KI-Material', () => {
    const basis = { updatedAt: '', title: 't', fach: '', thema: '', scenarioText: '', maxTechnik: '', ohneInternet: false, ohneKI: false, arrangement: createChainPreset('konzeptaufbau', BUNDLE), groups: [] };
    const z = m({ id: 'z', materialType: 'arbeitsblatt', herkunft: 'zuordnung' });
    const k = m({ id: 'k', materialType: 'hilfe', herkunft: 'ki' });
    const r = entwurfOhneKi({ ...basis, generatedMaterials: [z, k], subgroupMethods: { 'step-0': { g1: 'gruppenpuzzle' } } } as unknown as ActivePlannerDraft);
    expect(r.generatedMaterials).toEqual([z]);
    expect(r.kiAusgelassen).toBe(true);
    expect(r.subgroupMethods).toEqual({ 'step-0': { g1: 'gruppenpuzzle' } });
    expect(entwurfOhneKi({ ...basis, generatedMaterials: [z] } as unknown as ActivePlannerDraft).kiAusgelassen).toBeUndefined();
  });

  it('Laden entfernt eine unbekannte Herkunft, das Material bleibt', () => {
    entwurf({ generatedMaterials: [{ ...HILFE, herkunft: 'x' }, { ...KI_MATERIAL, herkunft: 'ki' }] });
    const g = loadActivePlannerDraft()!.generatedMaterials!;
    expect(g).toHaveLength(2);
    expect(g[0]).not.toHaveProperty('herkunft');
    expect(g[1].herkunft).toBe('ki');
  });
});
