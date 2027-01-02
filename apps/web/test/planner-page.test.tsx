import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { baueSituation, createMatcher, createSearch, createValidator, erstelleRegeln, istMethode, ungedeckterBedarf, type CatalogBundle, type FmtData } from '@fmt/core';
import { PlannerPage } from '../src/pages/PlannerPage.js';
import { createChainPreset } from './kettenVorlage.js';
import { regelZeile } from '../src/planner/regelmeldung.js';
import { vergissPhasentextModell } from '../src/lib/phasentextModell.js';
import { ACTIVE_PLANNER_DRAFT_KEY, DIFF_HANDOFF_KEY, SAVED_SCENARIOS_KEY } from '../src/planner/scenarioStorage.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;
const DATA = { ...BUNDLE, VERSION: BUNDLE.version } as unknown as FmtData;
const validator = createValidator(DATA);
const labels = new Map<string, string>();
for (const s of BUNDLE.schemes) for (const w of s.werte || (s.gruppen || []).flatMap((g) => g.werte)) labels.set(`${s.id}:${w.id}`, w.label);

/** Text as a literal regular expression (method names may contain brackets). */
const wortlich = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

const renderPlanner = () =>
  render(
    <MemoryRouter initialEntries={['/planer']}>
      <PlannerPage />
    </MemoryRouter>
  );
/** Station der Schrittleiste (1 Vorhaben, 2 Methoden, 3 Teilgruppen, 4 Material, 5 Szenario); auch erreichbar, während ein Blatt offen ist. */
const station = (n: 1 | 2 | 3 | 4 | 5) =>
  within(screen.getByRole('navigation', { name: 'Planungsschritte', hidden: true })).getAllByRole('button', { hidden: true })[n - 1] as HTMLButtonElement;
const blattSchliessen = () => {
  const blatt = screen.queryByRole('dialog');
  if (blatt) fireEvent.click(within(blatt).getByRole('button', { name: 'Schließen' }));
};
/** Die fünf Schritte: 1 Vorhaben, 2 Methoden, 3 Teilgruppen, 4 Material, 5 Szenario. */
const zuSchritt = (n: 1 | 2 | 3 | 4 | 5) => {
  blattSchliessen();
  fireEvent.click(station(n));
};
const propose = (text: string) => {
  fireEvent.change(screen.getByLabelText('Unterrichtsvorhaben beschreiben'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: /Ablauf vorschlagen/ }));
};

describe('Szenario-Baukasten: geführte Schritte', () => {
  it('startet leer: kein Text, kein vorausgewählter Ansatz, Schritte 3 bis 5 gesperrt', () => {
    renderPlanner();
    expect((screen.getByLabelText('Unterrichtsvorhaben beschreiben') as HTMLTextAreaElement).value).toBe('');
    const chips = within(screen.getByRole('group', { name: 'Didaktische Ansätze auswählen' })).getAllByRole('button');
    expect(chips.length).toBeGreaterThanOrEqual(12);
    expect(chips.every((c) => c.getAttribute('aria-pressed') === 'false')).toBe(true);
    expect(screen.getByText(/Nichts ausgewählt/)).toBeTruthy();
    expect((screen.getByRole('button', { name: /Ablauf vorschlagen/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(station(3).disabled).toBe(true);
    expect(station(2).disabled).toBe(false);
  });

  it('Raum hat keine Vorauswahl; Eigenschaften erscheinen erst nach der Wahl', () => {
    renderPlanner();
    const raum = screen.getByLabelText('Raum') as HTMLSelectElement;
    expect(raum.value).toBe('');
    const optionen = within(raum).getAllByRole('option').map((o) => o.textContent);
    expect(optionen).toContain('Klassen- oder Seminarraum');
    expect(optionen).toContain('Sporthalle, Sportplatz');
    expect(screen.queryByLabelText('Schreibplätze')).toBeNull();
    fireEvent.change(raum, { target: { value: 'hoersaal' } });
    expect((screen.getByLabelText('Schreibplätze') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('Wand oder Tafel') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('freie Fläche zum Stehen und Gehen') as HTMLInputElement).checked).toBe(false);
    for (const e of ['große Fläche zum Laufen und Spielen', 'draußen', 'Fachausstattung']) expect(screen.getByLabelText(e)).toBeTruthy();
  });

  it('übergibt Raum, abgewählte Eigenschaften, Lesen, Schreiben und Termine an die Zuordnung', () => {
    const spy = vi.spyOn(CATALOG.matcher, 'zuordnen');
    renderPlanner();
    fireEvent.change(screen.getByLabelText('Raum'), { target: { value: 'hoersaal' } });
    propose('Statistik Hypothesentests, 90 Minuten');
    let req = spy.mock.calls.at(-1)![0]!;
    expect(req.raum).toBe('hoersaal');
    expect(req.raumBietet).toBeUndefined();
    expect(req.ohneSchrift).toBeUndefined();

    zuSchritt(1);
    fireEvent.click(screen.getByLabelText('Wand oder Tafel'));
    fireEvent.click(screen.getByLabelText('Die Lernenden können noch nicht lesen'));
    fireEvent.change(screen.getByLabelText('Termine'), { target: { value: '3' } });
    propose('Statistik Hypothesentests, 90 Minuten');
    req = spy.mock.calls.at(-1)![0]!;
    expect(req.raum).toBe('hoersaal');
    expect(req.raumBietet).toEqual(['schreibplatz']);
    expect(req.ohneSchrift).toEqual(['lesen']);
    expect(req.termine).toBe(3);

    zuSchritt(1);
    fireEvent.click(screen.getByLabelText('Die Lernenden können noch nicht schreiben'));
    propose('Statistik Hypothesentests, 90 Minuten');
    expect(spy.mock.calls.at(-1)![0]!.ohneSchrift).toEqual(['lesen', 'schreiben']);
    spy.mockRestore();
  });

  it('zeigt in Schritt 2, was angenommen wurde, mit einem Weg zurück zu Schritt 1', () => {
    renderPlanner();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    expect(station(2).getAttribute('aria-current')).toBe('step');
    const box = screen.getByRole('region', { name: 'Angenommen' });
    expect(within(box).getByText('Raum nicht angegeben: Klassenraum angenommen.')).toBeTruthy();
    // Only what was assumed for a missing detail stands under "Angenommen"; other notes on the plan stand apart.
    expect(within(box).queryByText(/Keine Angabe zur Ausstattung/)).toBeNull();
    const hinweise = screen.getByRole('region', { name: 'Hinweise zum Ablauf' });
    expect(within(hinweise).getByText(/Keine Angabe zur Ausstattung/)).toBeTruthy();
    fireEvent.click(within(box).getByRole('button', { name: /Angaben im Schritt Vorhaben ändern/ }));
    expect(station(1).getAttribute('aria-current')).toBe('step');
  });

  it('Hinweis zum Raum nennt die Sporthalle im Fach Sport', () => {
    renderPlanner();
    fireEvent.click(screen.getByRole('button', { name: 'Info: Raum' }));
    expect(screen.getByText(/nimmt der Baukasten einen Raum an \(meist den Klassenraum, im Fach Sport die Sporthalle\)/)).toBeTruthy();
  });

  it('nennt in Schritt 2 den Grund für einen offenen Schritt', () => {
    renderPlanner();
    fireEvent.change(screen.getByLabelText('Raum'), { target: { value: 'klassenraum' } });
    propose('Sport Klasse 5, Ausdauer verbessern, 90 Minuten');
    const box = screen.getByRole('region', { name: 'Offene Schritte' });
    // Since Tor D2 the makerspace needs a workshop, so the transfer step stays open in the classroom as well.
    expect(within(box).getAllByText(/Keine Methode im Katalog liefert/)).toHaveLength(2);
    expect(within(box).getAllByText(/braucht: Bewegungsfläche/)).toHaveLength(2);
  });

  it('lädt ein gespeichertes Szenario mit dem alten Feld „lernort“', () => {
    const arrangement = createChainPreset('konzeptaufbau', BUNDLE);
    window.localStorage.setItem(
      SAVED_SCENARIOS_KEY,
      JSON.stringify([
        { id: 'sc_alt', savedAt: '2026-01-01T00:00:00Z', title: 'Alt', fach: 'Sport', thema: 'Ballspiele', hinweise: '', lernort: 'bewegungsraum', ohneLesen: true, arrangement, groups: [], aiDiffByStep: {}, oerByStep: {}, elaboration: null }
      ])
    );
    renderPlanner();
    fireEvent.click(screen.getByRole('button', { name: /Gespeichert \(1\)/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Laden' }));
    zuSchritt(1);
    expect((screen.getByLabelText('Raum') as HTMLSelectElement).value).toBe('bewegungsraum');
    expect((screen.getByLabelText('Die Lernenden können noch nicht lesen') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('Die Lernenden können noch nicht schreiben') as HTMLInputElement).checked).toBe(true);
  });

  it('lädt ein vor den Zusammenführungen Z1–Z3 gespeichertes Szenario mit den behaltenen Methoden', () => {
    const vorlage = createChainPreset('konzeptaufbau', BUNDLE);
    // Eine Methode des Ablaufs wird durch eine in Z1–Z3 aufgegangene Kennung ersetzt, wie sie ein alter Speicherstand enthält.
    expect(JSON.stringify(vorlage)).not.toContain('drei-schritt-interview');
    const erste = JSON.stringify(vorlage).match(/"baustein":"([^"]+)"/)![1];
    const arrangement = JSON.parse(JSON.stringify(vorlage).split(`"baustein":"${erste}"`).join('"baustein":"partnerinterview"'));
    window.localStorage.setItem(
      SAVED_SCENARIOS_KEY,
      JSON.stringify([
        { id: 'sc_z1', savedAt: '2026-11-30T00:00:00Z', title: 'Vor Z1', fach: 'Deutsch', thema: 'Kennenlernen', hinweise: '', arrangement, groups: [], aiDiffByStep: {}, oerByStep: {}, elaboration: null }
      ])
    );
    renderPlanner();
    fireEvent.click(screen.getByRole('button', { name: /Gespeichert \(1\)/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Laden' }));
    expect(BUNDLE.bausteine.some((b) => b.kennung === 'partnerinterview')).toBe(false);
    expect(screen.getAllByText(/Drei-Schritt-Interview/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/partnerinterview/)).toBeNull();
  });

  it('zeigt in Schritt 2 nur die Regelgruppe, auch wenn der Text Teilgruppen nennt', () => {
    renderPlanner();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende, davon 5 DaZ-Kinder');
    expect(station(2).getAttribute('aria-current')).toBe('step');
    const table = screen.getByRole('table');
    expect(within(table).getByText(/Regelgruppe \(ganze Klasse\)/)).toBeTruthy();
    expect(within(table).queryByText(/DaZ & Sprachsensibel/)).toBeNull();
    // Im Schritt Methoden gibt es keine Teilgruppen-Bedienung, nur den Hinweis auf den nächsten Schritt.
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Teilgruppen (einrichten|bearbeiten)$/ })).toBeNull();
    expect(screen.getByText('Braucht ein Teil der Klasse etwas anderes? Das legst du im nächsten Schritt fest.')).toBeTruthy();
    expect(station(3).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Weiter zu Teilgruppen' }));
    expect(station(3).getAttribute('aria-current')).toBe('step');
  });

  it('passt in Schritt 3 das Vorgehen an, zeigt den aktualisierten Ablauf und nimmt Anpassungen zurück', () => {
    renderPlanner();
    // Since Paket C a method is swapped only where the subgroup decision asks for it (teilgruppen.json), no longer
    // for a weak matrix fit: DaZ and ADHS in the guided Brüche plan keep their methods and get helps. The class test
    // (klassenarbeit-summativ, only explicit and uniform) sets off the swap for high performers.
    propose('Mathematik Klasse 6, Brüche, Klassenarbeit, 90 Minuten, 26 Lernende');
    zuSchritt(3);
    // Without subgroups there is nothing to adjust yet.
    expect(screen.queryByRole('button', { name: /^(Vorschläge holen|Erneut prüfen)$/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /DaZ \/ Sprachförderung/ }));
    fireEvent.click(screen.getByRole('button', { name: /Leistungsstark \/ Vertiefung/ }));
    fireEvent.click(screen.getByRole('button', { name: /^(Vorschläge holen|Erneut prüfen)$/ }));

    // Since C6 nothing is entered by itself: the teacher takes each swap over on its card.
    expect(screen.queryByText(/Eigene Methode für diese Gruppe/)).toBeNull();
    const take = screen.getAllByRole('button', { name: /^Andere Methode für .* übernehmen$/ });
    expect(take.length).toBeGreaterThan(0);
    take.forEach((b) => fireEvent.click(b));
    const undo = screen.getAllByRole('button', { name: /^Andere Methode für .* zurücknehmen$/ });
    expect(undo.length).toBe(take.length);
    // The updated plan shows every subgroup and the method entered for it.
    expect(screen.getByText('Ablauf mit allen Teilgruppen')).toBeTruthy();
    expect(screen.getAllByText(/Eigene Methode für diese Gruppe/).length).toBe(undo.length);
    expect(station(3).textContent).toMatch(/2 Teilgruppen · \d+ Methoden? angepasst/);

    fireEvent.click(screen.getByRole('button', { name: 'Alle Anpassungen zurücknehmen' }));
    expect(screen.queryByText(/Eigene Methode für diese Gruppe/)).toBeNull();
    expect(screen.getByText(/Alle Anpassungen sind zurückgenommen/)).toBeTruthy();

    // Step 2 still shows the plan for the whole class only.
    zuSchritt(2);
    expect(within(screen.getByRole('table')).queryByText(/Leistungsstark/)).toBeNull();
  });

  it('tauscht in Schritt 3 nicht mehr allein wegen schwacher Matrix-Passung', () => {
    renderPlanner();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    zuSchritt(3);
    fireEvent.click(screen.getByRole('button', { name: /DaZ \/ Sprachförderung/ }));
    fireEvent.click(screen.getByRole('button', { name: /ADHS \/ Fokusstruktur/ }));
    fireEvent.click(screen.getByRole('button', { name: /^(Vorschläge holen|Erneut prüfen)$/ }));
    expect(screen.getByText(/muss keine Methode getauscht werden/)).toBeTruthy();
    expect(screen.queryByText(/Eigene Methode für diese Gruppe/)).toBeNull();
  });

  it('schlägt in Schritt 3 zusätzliche Phasen für alle vor, fügt sie ein und nimmt sie wieder heraus', () => {
    renderPlanner();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    zuSchritt(2);
    const rowsBefore = within(screen.getByRole('table')).getAllByRole('row').length;
    zuSchritt(3);
    fireEvent.click(screen.getByRole('button', { name: /DaZ \/ Sprachförderung/ }));
    fireEvent.click(screen.getByRole('button', { name: /^(Vorschläge holen|Erneut prüfen)$/ }));

    expect(screen.getByText(/Vorschlag: \d zusätzliche Phasen? für alle/)).toBeTruthy();
    const add = screen.getAllByRole('button', { name: /hinzufügen$/ });
    // A swap the teacher took back stays taken back when a phase is added.
    const undo = screen.queryByRole('button', { name: 'Alle Anpassungen zurücknehmen' });
    if (undo) fireEvent.click(undo);
    const parallelBefore = screen.queryAllByText(/Eigene Methode für diese Gruppe/).length;
    expect(parallelBefore).toBe(0);
    fireEvent.click(add[0]);

    // The phase is part of the flow now, the check ran again and nothing is reported as out of date.
    expect(screen.getByText(/1 Phase hinzugefügt:/)).toBeTruthy();
    expect(screen.queryByText(/Klicke auf „Erneut prüfen“/)).toBeNull();
    expect(screen.queryAllByRole('button', { name: /hinzufügen$/ }).length).toBe(add.length - 1);
    expect(screen.queryAllByText(/Eigene Methode für diese Gruppe/).length).toBe(0);
    zuSchritt(2);
    expect(within(screen.getByRole('table')).getAllByRole('row').length).toBe(rowsBefore + 1);

    zuSchritt(3);
    fireEvent.click(screen.getByRole('button', { name: /wieder entfernen$/ }));
    expect(screen.queryByText(/Phase hinzugefügt:/)).toBeNull();
    expect(screen.getAllByRole('button', { name: /hinzufügen$/ }).length).toBe(add.length);
    zuSchritt(2);
    expect(within(screen.getByRole('table')).getAllByRole('row').length).toBe(rowsBefore);
  });

  it('ein Musterablauf ersetzt den vorherigen Vorschlag samt Hinweis und „Anderer Vorschlag“', () => {
    renderPlanner();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten');
    expect(screen.getByText(/Vorschlag für deinen Ablauf/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Anderen Vorschlag zeigen/ })).toBeTruthy();
    zuSchritt(1);
    fireEvent.click(screen.getAllByRole('button', { name: /^Musterablauf:/ })[0]);
    expect(station(2).getAttribute('aria-current')).toBe('step');
    expect(screen.queryByText(/Vorschlag für deinen Ablauf/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Anderen Vorschlag zeigen/ })).toBeNull();
  });

  it('kehrt aus „Differenzierung“ mit dem eigenen Ablauf in Schritt 3 zurück', () => {
    const arrangement = createChainPreset('konzeptaufbau', BUNDLE);
    window.sessionStorage.setItem(
      ACTIVE_PLANNER_DRAFT_KEY,
      JSON.stringify({ updatedAt: '', title: 't', fach: 'Physik', thema: 'Dichte', scenarioText: 'Physik Dichte', maxTechnik: '', ohneInternet: false, ohneKI: false, arrangement, groups: [] })
    );
    window.sessionStorage.setItem(DIFF_HANDOFF_KEY, JSON.stringify({ returnToStep3: true }));
    renderPlanner();
    // Schritt 3: die Teilgruppen als eigene Station.
    expect(screen.getByRole('heading', { name: 'Teilgruppen' })).toBeTruthy();
    expect(station(3).getAttribute('aria-current')).toBe('step');
    expect(station(3).disabled).toBe(false);
    expect(station(2).textContent).toMatch(/\d+ Phasen für die ganze Klasse/);
    zuSchritt(2);
    expect(screen.getByText('Physik: Dichte')).toBeTruthy();
  });

  it('fällt ohne gespeicherten Ablauf bei der Rückkehr auf Schritt 1 zurück', () => {
    window.sessionStorage.setItem(DIFF_HANDOFF_KEY, JSON.stringify({ returnToStep3: true }));
    renderPlanner();
    expect(station(1).getAttribute('aria-current')).toBe('step');
  });

  it('Schritt 1: nach dem Vorschlag „Verstanden“ und „Fehlt noch“, jede Lücke direkt ergänzbar, nichts vorbelegt (Task B4)', () => {
    const spy = vi.spyOn(CATALOG.matcher, 'zuordnen');
    renderPlanner();
    expect(screen.queryByRole('region', { name: 'Verstanden und fehlt noch' })).toBeNull();
    propose('Einstieg für Ethik Klasse 10, Gerechtigkeit, 30 Lernende im Hörsaal');
    // A single phase stays in step 1.
    expect(station(1).getAttribute('aria-current')).toBe('step');
    const zeile = screen.getByRole('region', { name: 'Verstanden und fehlt noch' });
    expect(zeile.textContent).toContain('Verstanden: Ethik · Klasse 10 · 30 Lernende · Hörsaal · Ziel: Orientierung');
    expect(within(zeile).getByText(/Fehlt noch:/).parentElement!.textContent).toBe('Fehlt noch: Zeit');
    const zeit = within(zeile).getByLabelText('Zeit in Minuten ergänzen') as HTMLInputElement;
    expect(zeit.value).toBe('');
    fireEvent.change(zeit, { target: { value: '45' } });
    propose('Einstieg für Ethik Klasse 10, Gerechtigkeit, 30 Lernende im Hörsaal');
    expect(spy.mock.calls.at(-1)![0]!.zeitMin).toBe(45);
    spy.mockRestore();
    zuSchritt(1);
    const neu = screen.getByRole('region', { name: 'Verstanden und fehlt noch' });
    expect(neu.textContent).toContain('45 Minuten');
    expect(within(neu).queryByLabelText('Zeit in Minuten ergänzen')).toBeNull();
  });

  it('Schritt 1: ein nur vermutetes Ziel lässt sich korrigieren, die Auswahl sendet zielart (Fix-Welle B, Punkt 6)', () => {
    const spy = vi.spyOn(CATALOG.matcher, 'zuordnen');
    renderPlanner();
    propose('Ethik Klasse 10, Gerechtigkeit, 30 Lernende im Hörsaal');
    // Without time the text still becomes a plan (W13); back to step 1 to correct the guess.
    zuSchritt(1);
    const zeile = screen.getByRole('region', { name: 'Verstanden und fehlt noch' });
    // The plan assumes the goal kind (Ethik → Urteilen); the line names it as assumed, not the guessed function.
    expect(zeile.textContent).toContain('Ziel (angenommen): Urteilen');
    expect(zeile.textContent).not.toContain('Diagnose');
    const ziel = within(zeile).getByLabelText('Ziel ergänzen') as HTMLSelectElement;
    expect(ziel.value).toBe('');
    fireEvent.change(ziel, { target: { value: 'konzepte' } });
    propose('Ethik Klasse 10, Gerechtigkeit, 30 Lernende im Hörsaal');
    expect(spy.mock.calls.at(-1)![0]!.zielart).toBe('konzepte');
    spy.mockRestore();
  });

  it('Schritt 1: in einer einzelnen Phase steht die vermutete Lernfunktion als Ziel, mit derselben Auswahl (Runde 2)', () => {
    renderPlanner();
    propose('eine Methode für Mathe Klasse 7 Brüche');
    const phase = screen.getByRole('region', { name: 'Verstanden und fehlt noch' });
    expect(phase.textContent).toContain('Ziel (vermutet): Diagnose');
    expect(within(phase).getByLabelText('Ziel ergänzen')).toBeTruthy();
  });

  it('Schritt 1: jede der sechs Angaben ist ergänzbar, ohne Vorauswahl; der Ablauf entsteht trotz Lücken (Task B4)', () => {
    const spy = vi.spyOn(CATALOG.matcher, 'zuordnen');
    renderPlanner();
    propose('etwas über Pflanzen');
    zuSchritt(1);
    const zeile = screen.getByRole('region', { name: 'Verstanden und fehlt noch' });
    const felder = ['Ziel ergänzen', 'Fach ergänzen', 'Bildungsstufe ergänzen', 'Anzahl der Lernenden ergänzen', 'Raum ergänzen', 'Zeit in Minuten ergänzen'];
    // All six details are missing for this text (the topic "Pflanzen" is read, the subject is not): every control is there and empty.
    expect(within(zeile).getByText(/Fehlt noch:/).parentElement!.textContent).toBe(
      'Fehlt noch: Fach, Bildungsstufe, Anzahl der Lernenden, Raum, Zeit, Ziel'
    );
    for (const f of felder) expect((within(zeile).getByLabelText(f) as HTMLInputElement | HTMLSelectElement).value, f).toBe('');
    expect(within(zeile).getByLabelText('Bildungsstufe ergänzen')).toBeTruthy();
    expect(within(zeile).getByLabelText('Anzahl der Lernenden ergänzen')).toBeTruthy();
    expect(within(zeile).getByLabelText('Raum ergänzen')).toBeTruthy();
    fireEvent.change(within(zeile).getByLabelText('Bildungsstufe ergänzen'), { target: { value: 'primar' } });
    fireEvent.change(within(zeile).getByLabelText('Anzahl der Lernenden ergänzen'), { target: { value: '22' } });
    fireEvent.change(within(zeile).getByLabelText('Raum ergänzen'), { target: { value: 'draussen' } });
    fireEvent.change(within(zeile).getByLabelText('Ziel ergänzen'), { target: { value: 'konzepte' } });
    propose('etwas über Pflanzen');
    const req = spy.mock.calls.at(-1)![0]!;
    expect(req.bildungsstufe).toBe('primar');
    expect(req.gruppe).toBe(22);
    expect(req.raum).toBe('draussen');
    expect(req.zielart).toBe('konzepte');
    spy.mockRestore();
  });

  it('Schritt 2 nennt, was noch fehlt, mit einem Weg zurück zu Schritt 1 (Task B4)', () => {
    renderPlanner();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    expect(station(2).getAttribute('aria-current')).toBe('step');
    const fehlt = screen.getByText(/^Fehlt noch: Raum/);
    fireEvent.click(within(fehlt.closest('p')!).getByRole('button', { name: /Im Schritt Vorhaben ergänzen/ }));
    expect(station(1).getAttribute('aria-current')).toBe('step');
    expect((screen.getByLabelText('Raum ergänzen') as HTMLSelectElement).value).toBe('');
  });

  it('Schritt 2: je Warnung der Satz und darunter Regel und Grundlage; „Ablauf stimmig“ ohne Wertung (Task B4)', () => {
    renderPlanner();
    propose('VHS Integrationskurs Deutsch A2: beim Arzt, 90 Minuten, 15 Teilnehmende');
    expect(station(2).getAttribute('aria-current')).toBe('step');
    const tabelle = screen.getByRole('table');
    const warnung = within(tabelle).getAllByText(/verlangt Lesen oder Schreiben, das Sprachniveau ist aber niedrig/)[0];
    const zeile = warnung.closest('li')!;
    expect(within(zeile).getByText('Regel: Schrift bei niedrigem Sprachniveau · Grundlage: belegt (Höfler et al. 2024)')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Ablauf stimmig|zu prüfen/ })).toBeTruthy();
    // No rating in the planner's own words (method descriptions in the table may say "sehr gut / sicher").
    const schritt2 = tabelle.closest('section')!.cloneNode(true) as HTMLElement;
    schritt2.querySelectorAll('table').forEach((t) => t.remove());
    expect(schritt2.textContent).not.toMatch(/\bgut\b|empfohlen/i);
    expect(within(tabelle).queryAllByText(/^Regel: /).every((e) => !/\bgut\b|empfohlen/i.test(e.textContent || ''))).toBe(true);
  });

  it('Regelzeile: belegt mit Quelle, Setzung, Eignungsregeln mit eigenem Namen', () => {
    const regeln = BUNDLE.regeln!;
    expect(regelZeile({ regel: 'entdecken-nur-mit-stuetze', wirkung: 'warnt', grundlage: 'E', quelle: 'Alfieri et al. 2011', text: 'x' }, regeln)).toBe(
      'Regel: Entdecken nur mit Stütze · Grundlage: belegt (Alfieri et al. 2011)'
    );
    expect(regelZeile({ regel: 'genannter-wunsch-bleibt', wirkung: 'weist-hin', grundlage: 'A', text: 'x' }, regeln)).toBe('Regel: Genannter Wunsch bleibt · Grundlage: Setzung');
    expect(regelZeile({ regel: 'eignung-stufe', wirkung: 'warnt', grundlage: 'A', text: 'x' }, regeln)).toBe('Regel: Eignung für die Bildungsstufe · Grundlage: Setzung');
    expect(regelZeile({ regel: 'eignung-fach', wirkung: 'warnt', grundlage: 'S', quelle: 'Redaktion 2026', text: 'x' }, regeln)).toBe(
      'Regel: Eignung für den Fachbereich · Grundlage: gefolgert (Redaktion 2026)'
    );
  });

  it('Ergänztes gilt nicht gegen den Text: neue Zeit im Text gewinnt, Laden leert die Ergänzungen (B4-Fix 1)', () => {
    const spy = vi.spyOn(CATALOG.matcher, 'zuordnen');
    renderPlanner();
    propose('Ethik Klasse 10, Gerechtigkeit, 30 Lernende im Hörsaal');
    zuSchritt(1);
    const zeit = screen.getByLabelText('Zeit in Minuten ergänzen') as HTMLInputElement;
    fireEvent.change(zeit, { target: { value: '45' } });
    // Typing in the text keeps the completion; the gap-only check lets the time in the text win.
    fireEvent.change(screen.getByLabelText('Unterrichtsvorhaben beschreiben'), {
      target: { value: 'Ethik Klasse 10, Gerechtigkeit, 30 Lernende im Hörsaal, Doppelstunde, 90 Minuten' }
    });
    expect(zeit.value).toBe('45');
    fireEvent.click(screen.getByRole('button', { name: /Ablauf vorschlagen/ }));
    expect(spy.mock.calls.at(-1)![0]!.zeitMin).toBeUndefined();
    expect((spy.mock.results.at(-1)!.value as { kriterien: { zeitMin?: number } }).kriterien.zeitMin).toBe(90);

    // A completion from before a loaded example is gone.
    zuSchritt(1);
    propose('etwas über Pflanzen');
    zuSchritt(1);
    fireEvent.change(screen.getByLabelText('Bildungsstufe ergänzen'), { target: { value: 'primar' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Bruchrechnen/ })[0]);
    zuSchritt(1);
    propose('etwas über Tiere');
    expect(spy.mock.calls.at(-1)![0]!.bildungsstufe).toBeUndefined();
    spy.mockRestore();
  });

  it('ein aus dem alten Text gelesenes Fach gilt nicht für einen neuen Text ohne Fach (Rückmeldung Jan, „Kunst:“ über Erdkunde)', () => {
    renderPlanner();
    const titel = () => document.getElementById('bk-ablauf-titel')!.textContent;
    propose('Kunst Klasse 7: Farben mischen, 45 Minuten');
    expect(titel()).toMatch(/^Kunst: /);
    zuSchritt(1);
    propose('Klasse 7: Wetterkarten lesen, 45 Minuten');
    expect(titel()).not.toMatch(/Kunst/);
  });

  it('Ergänzungen bleiben beim Tippen im Text erhalten (Fix-Welle B, Punkt 7)', () => {
    const spy = vi.spyOn(CATALOG.matcher, 'zuordnen');
    renderPlanner();
    propose('etwas über Pflanzen');
    zuSchritt(1);
    fireEvent.change(screen.getByLabelText('Bildungsstufe ergänzen'), { target: { value: 'primar' } });
    propose('etwas über Pflanzen und Tiere');
    expect(spy.mock.calls.at(-1)![0]!.bildungsstufe).toBe('primar');
    spy.mockRestore();
  });

  it('Schritt 2 zeigt nur Meldungen zu Methoden im Ablauf; Positionieren ohne Bewegung (Ampelspiel) ist keine Gefahrenquelle (Fix-Welle B, Punkt 3; M7)', () => {
    renderPlanner();
    propose('Einstieg Chemie Klasse 8 Säuren');
    const vorschlag = (name: RegExp) => screen.getAllByRole('button').find((b) => /^\+ /.test(b.textContent || '') && name.test(b.textContent || ''))!;
    fireEvent.click(vorschlag(/Daily Review|Rosenshine/));
    expect(station(2).getAttribute('aria-current')).toBe('step');
    expect(document.body.textContent).not.toMatch(/praktisch gearbeitet/);
    // M7: positioning without movement needs no safety check. Ampelspiel (Positionierung mit Rot–Gelb–Grün) is offered
    // as a replacement for the opening; once it is in the plan, step 2 still shows no safety note.
    fireEvent.click(screen.getByRole('button', { name: 'Methode tauschen' }));
    fireEvent.click(screen.getByRole('button', { name: /^Ampelspiel .* einsetzen$/ }));
    expect(document.body.textContent).toMatch(/Ampelspiel \(Positionierung mit Rot–Gelb–Grün\) statt Daily Review/);
    expect(document.body.textContent).not.toMatch(/praktisch gearbeitet/);
    // M7 (Musterszenarien 2026-12-03): before, Soziometrische Aufstellung got the safety note; lining up needs no safety check.
    // Since Test 300 the Aufstellung is a specialised format and no longer proposed here, and the Klassenspaziergang needs
    // a movement area since 2714a22 (a source of danger under M7, gefahrQuelle in regeln.ts). The Ampelspiel above is the
    // positioning without movement that is still offered here.
  });

  it('Der Sicherheitshinweis nennt die praktische Methode mit ihrer Gefahrenquelle (Runde 2, Punkt 1; M7)', () => {
    renderPlanner();
    propose('Chemie Klasse 8: Schülerexperiment zu Säuren und Laugen, 90 Minuten');
    const zeile = screen.getByRole('list', { name: /Hinweise zu Geleitetes Experiment/ });
    expect(zeile.textContent).toContain('Im Ablauf wird praktisch gearbeitet (z. B. Geleitetes Experiment in Kleingruppen mit Fachausstattung). Kläre vorher Sicherheit und Aufsicht.');
  });

  it('Ohne die praktische Methode mit Gefahrenquelle verschwindet der Sicherheitshinweis (Runde 2, Punkt 1; M7)', () => {
    renderPlanner();
    propose('Chemie Klasse 8: Schülerexperiment zu Säuren und Laugen, 90 Minuten');
    expect(screen.getByRole('list', { name: /Hinweise zu Geleitetes Experiment/ }).textContent).toMatch(/praktisch gearbeitet/);
    fireEvent.click(screen.getByRole('button', { name: /Methoden tauschen und umstellen/ }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Schritt entfernen' })[1]);
    fireEvent.click(screen.getByRole('button', { name: /Übersicht/ }));
    expect(screen.queryByRole('list', { name: /Hinweise zu Geleitetes Experiment/ })).toBeNull();
    // The virtual lab that stays has no source of danger (M7).
    expect(document.body.textContent).not.toMatch(/praktisch gearbeitet/);
  });

  it('Schritt 2 zeigt „Verstanden“ auch, wenn nichts fehlt (B4-Fix 2)', () => {
    renderPlanner();
    fireEvent.change(screen.getByLabelText('Raum'), { target: { value: 'klassenraum' } });
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    expect(station(2).getAttribute('aria-current')).toBe('step');
    const hinweis = screen.getByRole('region', { name: 'Verstanden' });
    expect(hinweis.textContent).toMatch(/^Verstanden: Mathematik · Klasse 6 · 26 Lernende · Klassen- oder Seminarraum · 90 Minuten · Ziel: /);
    expect(hinweis.textContent).not.toMatch(/Fehlt noch|vermutet/);
  });

  it('„Mehr Angaben“ ist ohne Vorauswahl; Leeres wird nicht gesendet (B4-Fix 4)', () => {
    renderPlanner();
    const mehr = screen.getByText(/^Mehr Angaben \(freiwillig\)/).closest('details')!;
    for (const name of ['Bildungsstufe', 'Vorwissen']) expect((within(mehr).getByLabelText(name) as HTMLSelectElement).value, name).toBe('');
    expect((within(mehr).getByLabelText('Zeitbudget (Min.)') as HTMLInputElement).value).toBe('');
    // Every select there starts empty except the structural plan size (Granularität), which every plan has.
    const selects = within(mehr).queryAllByRole('combobox') as HTMLSelectElement[];
    for (const sel of selects.filter((x) => !/Granularität/.test(x.closest('label')?.textContent || ''))) expect(sel.value, sel.closest('label')?.textContent?.slice(0, 30)).toBe('');
  });

  it('Thema leeren leert das Thema (B4-Fix 8)', () => {
    renderPlanner();
    propose('Biologie Klasse 7');
    zuSchritt(1);
    const feld = screen.getByLabelText('Thema ergänzen');
    const thema = screen.getByLabelText('Thema') as HTMLInputElement;
    fireEvent.change(feld, { target: { value: 'Fotosynthese' } });
    expect(thema.value).toBe('Fotosynthese');
    fireEvent.change(feld, { target: { value: '' } });
    expect(thema.value).toBe('');
  });
});

describe('Schritt 3: Entscheidung je Teilgruppe (Task C6)', () => {
  const N07 = 'Mathematik Klasse 8, lineare Funktionen, 90 Minuten, Erfindungsaufgabe mit kontrastierenden Fällen, Teilgruppe: 6 Lernende mit geringem Vorwissen';
  // The chain is named: a subgroup alone no longer picks the cooperative chain (WLO-Realtest 2026-12-11).
  const N08 = 'Biologie Klasse 7, Fotosynthese, 45 Minuten, kooperatives Lernen Stunde, Teilgruppe: 4 Lernende DaZ Niveau A2';
  const pruefen = () => fireEvent.click(screen.getByRole('button', { name: /^(Vorschläge holen|Erneut prüfen)$/ }));
  const gruppen = () => screen.getAllByRole('region', { name: /^Entscheidung für / });

  it('je Teilgruppe drei Kästchen ohne Vorauswahl; eine Änderung verlangt erneutes Prüfen', () => {
    renderPlanner();
    propose(N08);
    zuSchritt(3);
    const [g] = gruppen();
    const lesen = within(g).getByLabelText('kann noch nicht lesen') as HTMLInputElement;
    const schreiben = within(g).getByLabelText('kann noch nicht schreiben') as HTMLInputElement;
    const bewegen = within(g).getByLabelText('kann sich nicht frei bewegen') as HTMLInputElement;
    expect([lesen.checked, schreiben.checked, bewegen.checked]).toEqual([false, false, false]);
    pruefen();
    fireEvent.click(lesen);
    expect((within(gruppen()[0]).getByLabelText('kann noch nicht lesen') as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText(/Klicke auf „Erneut prüfen“/)).toBeTruthy();
  });

  it('n08: je Phase eine Karte; DaZ bekommt „Hilfe in dieser Methode“ mit „Wann die Hilfe entfällt“ und Beleg, keinen Tausch', () => {
    renderPlanner();
    propose(N08);
    zuSchritt(3);
    pruefen();
    const [g] = gruppen();
    const karten = within(g).getAllByRole('listitem').filter((li) => li.classList.contains('tg-karte'));
    expect(karten.length).toBeGreaterThanOrEqual(within(screen.getByRole('table', { name: 'Teilgruppen je Phase' })).getAllByRole('columnheader').length - 1);
    for (const k of karten) {
      const titel = within(k).getByText(/^(Passt so|Hilfe in dieser Methode|Andere Methode für diese Gruppe)$/);
      expect(titel).toBeTruthy();
    }
    expect(within(g).queryByText('Andere Methode für diese Gruppe')).toBeNull();
    const hilfe = karten.find((k) => within(k).queryByText('Hilfe in dieser Methode'))!;
    expect(hilfe).toBeTruthy();
    const hilfen = within(hilfe).getAllByText(/^Wann die Hilfe entfällt:/);
    expect(hilfen.length).toBeGreaterThan(0);
    expect(hilfen.length).toBeLessThanOrEqual(3);
    expect(within(hilfe).getByText(/^Grundlage: belegt \(Höfler et al\. 2024\)$/)).toBeTruthy();
    expect(within(hilfe).getByText(/^Beleg: /)).toBeTruthy();
  });

  it('n08: eine übernommene Hilfe geht als Material in Schritt 4 und lässt sich zurücknehmen', () => {
    renderPlanner();
    propose(N08);
    zuSchritt(3);
    pruefen();
    const [knopf] = within(gruppen()[0]).getAllByRole('button', { name: /^Hilfe für .* übernehmen$/ });
    fireEvent.click(knopf);
    expect(within(gruppen()[0]).getAllByRole('button', { name: /^Hilfe für .* zurücknehmen$/ }).length).toBe(1);
    zuSchritt(4);
    fireEvent.click(within(screen.getByRole('group', { name: 'Wie du Material zuordnest' })).getByRole('button', { name: /Selbst erstellen/ }));
    expect(screen.getByText(/angehängte Materialien \(1\)/)).toBeTruthy();
    expect(screen.getAllByText(/^Hilfe für /).length).toBeGreaterThan(0);
    zuSchritt(3);
    fireEvent.click(within(gruppen()[0]).getByRole('button', { name: /^Hilfe für .* zurücknehmen$/ }));
    expect(within(gruppen()[0]).queryByRole('button', { name: /^Hilfe für .* zurücknehmen$/ })).toBeNull();
  });

  it('n07: „Andere Methode für diese Gruppe“ mit Beleg; nichts ist eingetragen, bis du „Übernehmen“ klickst, und es ist umkehrbar', () => {
    renderPlanner();
    propose(N07);
    zuSchritt(3);
    pruefen();
    const g = gruppen()[0];
    const tausch = within(g).getAllByText('Andere Methode für diese Gruppe');
    expect(tausch.length).toBeGreaterThan(0);
    const karte = tausch[0].closest('li')!;
    expect(within(karte).getByText(/^Beleg: /)).toBeTruthy();
    expect(within(karte).getByText(/^Grundlage: /)).toBeTruthy();
    expect(screen.queryByText(/Eigene Methode für diese Gruppe/)).toBeNull();
    fireEvent.click(within(karte).getByRole('button', { name: /übernehmen$/ }));
    expect(screen.getAllByText(/Eigene Methode für diese Gruppe/).length).toBe(1);
    expect(station(3).textContent).toMatch(/1 Methode angepasst/);
    fireEvent.click(within(gruppen()[0]).getByRole('button', { name: /^Andere Methode für .* zurücknehmen$/ }));
    expect(screen.queryByText(/Eigene Methode für diese Gruppe/)).toBeNull();
  });

  it('Fix C5/C6: erneutes Prüfen nimmt eine übernommene Hilfe zurück, die nicht mehr gilt, und sagt es in einer Zeile', () => {
    renderPlanner();
    propose(N08);
    zuSchritt(3);
    pruefen();
    for (const knopf of within(gruppen()[0]).getAllByRole('button', { name: /^Hilfe für .* übernehmen$/ })) fireEvent.click(knopf);
    const vorher = within(gruppen()[0]).getAllByRole('button', { name: /^Hilfe für .* zurücknehmen$/ }).length;
    expect(vorher).toBeGreaterThan(0);
    fireEvent.click(within(gruppen()[0]).getByLabelText('kann noch nicht lesen'));
    fireEvent.click(within(gruppen()[0]).getByLabelText('kann noch nicht schreiben'));
    fireEvent.click(screen.getByRole('button', { name: 'Erneut prüfen' }));
    const nachher = within(gruppen()[0]).queryAllByRole('button', { name: /^Hilfe für .* zurücknehmen$/ }).length;
    expect(nachher).toBeLessThan(vorher);
    expect(screen.getByText(/übernommene Hilfen? (passt|passen) nicht mehr und (ist|sind) zurückgenommen\./)).toBeTruthy();
  });

  it('Fix C7: eine eingefügte Phase verschiebt eine übernommene Hilfe und prüft sie wie „Erneut prüfen“', () => {
    renderPlanner();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    zuSchritt(3);
    fireEvent.click(screen.getByRole('button', { name: /DaZ \/ Sprachförderung/ }));
    pruefen();
    const [knopf] = within(gruppen()[0]).getAllByRole('button', { name: /^Hilfe für .* übernehmen$/ });
    const phase = knopf.getAttribute('aria-label')!.replace(/^Hilfe für .* in Phase /, '').replace(/ übernehmen$/, '');
    fireEvent.click(knopf);
    const add = screen.getAllByRole('button', { name: /hinzufügen$/ });
    fireEvent.click(add[0]);
    // The help moved with its phase and still holds: it stays taken over, nothing is reported as taken back.
    expect(screen.queryByText(/passt nicht mehr/)).toBeNull();
    const zurueck = within(gruppen()[0]).getAllByRole('button', { name: /^Hilfe für .* zurücknehmen$/ });
    expect(zurueck).toHaveLength(1);
    expect(zurueck[0].getAttribute('aria-label')).toContain(phase.replace(/^\d+/, ''));
  });

  it('Hinweise zur Gruppierung stehen unter den Karten der Gruppe, mit Regel und Grundlage', () => {
    renderPlanner();
    // A cooperative small-group method with a group of low prior knowledge: leistungsschwache-nicht-unter-sich.
    propose('Mathematik Klasse 8, lineare Funktionen, 90 Minuten, Placemat, Teilgruppe: 6 Lernende mit geringem Vorwissen');
    zuSchritt(3);
    pruefen();
    const g = gruppen()[0];
    const hinweise = within(g).getByRole('list', { name: /^Hinweise zu / });
    const regeln = within(hinweise).getAllByText(/^Regel: .* · Grundlage: /);
    expect(regeln.length).toBeGreaterThan(0);
    // The hints come after the cards.
    const karten = within(g).getAllByRole('listitem').filter((li) => li.classList.contains('tg-karte'));
    expect(karten[karten.length - 1].compareDocumentPosition(hinweise) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('ein gespeichertes Szenario mit Lerntyp lädt; der Wert entfällt und Schritt 3 zeigt den Hinweis einmal', () => {
    const arrangement = createChainPreset('konzeptaufbau', BUNDLE);
    const groups = [
      { id: 'regel', label: 'Regelgruppe', profile: '', focus: 'regel', active: true },
      { id: 'visuell', label: 'Visuelle', profile: '', focus: 'custom', active: true, matrixValues: { sensorische: 'sensorische-visuell', vorwissen: 'vorwissen-gering' } }
    ];
    window.localStorage.setItem(
      SAVED_SCENARIOS_KEY,
      JSON.stringify([{ id: 'sc_lt', savedAt: '2026-01-01T00:00:00Z', title: 'Lerntyp', fach: 'Physik', thema: 'Dichte', hinweise: '', arrangement, groups, aiDiffByStep: {}, oerByStep: {}, elaboration: null }])
    );
    renderPlanner();
    fireEvent.click(screen.getByRole('button', { name: /Gespeichert \(1\)/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Laden' }));
    zuSchritt(3);
    expect(screen.getAllByText(BUNDLE.teilgruppen.gesperrtText!)).toHaveLength(1);
    zuSchritt(2);
    zuSchritt(3);
    expect(screen.queryByText(BUNDLE.teilgruppen.gesperrtText!)).toBeNull();
  });
});

describe('Schritt 5: Entwurf mit sieben Kernfeldern nach Planungsprofil (Paket D, D2)', () => {
  it('Schritt 1: aufklappbares Feld „Was soll nebenbei gefördert werden?“ ohne Vorauswahl; die Auswahl geht als begleitziel an die Zuordnung (D3)', () => {
    const spy = vi.spyOn(CATALOG.matcher, 'zuordnen');
    renderPlanner();
    expect(screen.getByText('Was soll nebenbei gefördert werden?')).toBeTruthy();
    const feld = screen.getByRole('group', { name: 'Was soll nebenbei gefördert werden?' });
    const boxen = within(feld).getAllByRole('checkbox') as HTMLInputElement[];
    expect(boxen.map((b) => b.closest('label')!.textContent)).toEqual(['Fach- und Bildungssprache', 'Soziales Lernen', 'Selbstregulation']);
    expect(boxen.every((b) => !b.checked)).toBe(true);
    propose('Physik Klasse 8, Stromkreis, 45 Minuten');
    expect(spy.mock.calls.at(-1)![0]!.begleitziel).toBeUndefined();
    zuSchritt(1);
    fireEvent.click(within(screen.getByRole('group', { name: 'Was soll nebenbei gefördert werden?' })).getByLabelText('Soziales Lernen'));
    propose('Physik Klasse 8, Stromkreis, 45 Minuten, Lernstrategien');
    // The field and the text together: what the text names is not lost.
    expect(spy.mock.calls.at(-1)![0]!.begleitziel).toEqual(['sozial', 'selbstregulation']);
    spy.mockRestore();
  });

  it('Schritt 2: Begleitstrang als Vorschlagskarte, übernehmen und wieder entfernen; Schritt 4 als Material; Schritt 5 nennt ihn (D3)', () => {
    renderPlanner();
    propose('Englisch Klasse 5, Wortschatz Tiere, 45 Minuten, soziales Lernen stärken');
    const strang = (CATALOG.matcher.zuordnen({ text: 'Englisch Klasse 5, Wortschatz Tiere, 45 Minuten, soziales Lernen stärken' }) as { begleitstrang?: Array<{ name: string; dauerMin: number }> }).begleitstrang![0];
    const box = screen.getByRole('region', { name: 'Begleitziele' });
    expect(within(box).getByText(new RegExp(`Vorschlag: ${wortlich(strang.name)}, ${strang.dauerMin} min am Ende`))).toBeTruthy();
    expect(within(box).getByText(/Ein Vorschlag zum Übernehmen/)).toBeTruthy();
    // Nothing is taken over until you click.
    const rows = () => within(screen.getByRole('table')).getAllByRole('row').length;
    const vorher = rows();
    fireEvent.click(within(box).getByRole('button', { name: `${strang.name} am Ende übernehmen` }));
    expect(rows()).toBe(vorher + 1);
    fireEvent.click(within(screen.getByRole('region', { name: 'Begleitziele' })).getByRole('button', { name: `${strang.name} wieder entfernen` }));
    expect(rows()).toBe(vorher);

    zuSchritt(4);
    const mat = screen.getByRole('region', { name: 'Begleitstrang für Begleitziele' });
    expect(within(mat).getAllByText(new RegExp(wortlich(strang.name))).length).toBeGreaterThan(0);
    fireEvent.click(within(mat).getByRole('button', { name: `${strang.name} als Material anhängen` }));
    expect(within(screen.getByRole('region', { name: 'Begleitstrang für Begleitziele' })).getByRole('button', { name: `Material zu ${strang.name} zurücknehmen` })).toBeTruthy();

    zuSchritt(5);
    const text = document.body.textContent || '';
    expect(text).toContain('Soziales Lernen');
    expect(text).toContain(`Begleitstrang (Vorschlag): ${strang.name}, ${strang.dauerMin} min am Ende (Soziales Lernen)`);
  });

  it('zwei Begleitziele: zwei verschiedene Methoden; eine übernehmen markiert nur diese; im Ablauf kein Material mehr (Fix-Welle D, Punkt 1)', () => {
    renderPlanner();
    fireEvent.click(within(screen.getByRole('group', { name: 'Was soll nebenbei gefördert werden?' })).getByLabelText('Soziales Lernen'));
    propose('Physik Klasse 8, Stromkreis, 45 Minuten, Lernstrategien');
    const r = CATALOG.matcher.zuordnen({ text: 'Physik Klasse 8, Stromkreis, 45 Minuten, Lernstrategien', begleitziel: ['sozial', 'selbstregulation'] }) as { begleitstrang?: Array<{ name: string; baustein: string }> };
    const [a, b] = r.begleitstrang!;
    expect(a.baustein).not.toBe(b.baustein);
    const box = () => screen.getByRole('region', { name: 'Begleitziele' });
    // Attach a as material first, then take it into the flow: the material goes, it is a phase now.
    zuSchritt(4);
    fireEvent.click(within(screen.getByRole('region', { name: 'Begleitstrang für Begleitziele' })).getByRole('button', { name: `${a.name} als Material anhängen` }));
    zuSchritt(2);
    fireEvent.click(within(box()).getByRole('button', { name: `${a.name} am Ende übernehmen` }));
    expect(within(box()).getByRole('button', { name: `${a.name} wieder entfernen` })).toBeTruthy();
    expect(within(box()).getByRole('button', { name: `${b.name} am Ende übernehmen` })).toBeTruthy();
    zuSchritt(4);
    const mat = screen.getByRole('region', { name: 'Begleitstrang für Begleitziele' });
    expect(within(mat).queryByRole('button', { name: `${a.name} als Material anhängen` })).toBeNull();
    expect(within(mat).queryByRole('button', { name: `Material zu ${a.name} zurücknehmen` })).toBeNull();
    expect(within(mat).getByText((t) => t.startsWith(`${a.name} steht als letzte Phase im Ablauf`))).toBeTruthy();
    expect(within(mat).getByRole('button', { name: `${b.name} als Material anhängen` })).toBeTruthy();
    zuSchritt(5);
    const text = document.body.textContent || '';
    expect(text).not.toContain(`Begleitstrang (${'Soziales Lernen'}): ${a.name}`);
  });

  it('Speichern und Laden behält Planungsprofil, Einheit, Nachweis, Regelhinweise und Begleitstrang im Entwurf (Fix-Welle D, Punkt 7)', () => {
    const text = 'Berufsschule, Unterweisung im Betrieb: Bohrmaschine sicher bedienen, Einheit Lernfeld 3, 45 Minuten, Lernstand prüfen, soziales Lernen stärken';
    renderPlanner();
    propose(text);
    zuSchritt(5);
    const vorher = document.body.textContent || '';
    const erwartet = ['Konzept zur Ausbildungssituation', 'Lernfeld 3', 'Begleitstrang (Vorschlag)', 'Tätigkeit der Ausbilderin oder des Ausbilders'];
    for (const t of erwartet) expect(vorher, t).toContain(t);
    fireEvent.click(screen.getAllByRole('button', { name: /Speichern/ })[0]);
    const gespeichert = JSON.parse(window.localStorage.getItem(SAVED_SCENARIOS_KEY)!)[0];
    expect(gespeichert.entwurfAngaben).toMatchObject({ planungsprofil: 'betrieb', einheit: 'Lernfeld 3' });
    cleanup();

    renderPlanner();
    fireEvent.click(screen.getByRole('button', { name: /Gespeichert \(1\)/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Laden' }));
    zuSchritt(5);
    const nachher = document.body.textContent || '';
    for (const t of erwartet) expect(nachher, t).toContain(t);
    expect(nachher).not.toContain('Unterrichtsentwurf mit Lernsituation');
    const nachweis = CATALOG.labelOf('nachweisform', 'praktisch');
    expect(vorher).toContain(`**Nachweis:** ${nachweis}`.replace(/\*\*/g, ''));
    expect(nachher).toContain(`Nachweis: ${nachweis}`);
    // The safety note (read from the text since Test 300: drill) stays after loading.
    expect(vorher).toContain('Kläre vorher Sicherheit');
    expect(nachher).toContain('Kläre vorher Sicherheit');
  });

  it('Schritt 2: Begleitziel Sprache ohne Begleitstrang, mit dem Hinweis auf Hilfen in Schritt 3 (D3)', () => {
    renderPlanner();
    propose('Chemie Klasse 9, Säuren und Basen, 45 Minuten, sprachsensibel');
    const box = screen.getByRole('region', { name: 'Begleitziele' });
    expect(within(box).getByText(/Schritt 3/)).toBeTruthy();
    expect(within(box).queryByRole('button', { name: /am Ende übernehmen$/ })).toBeNull();
  });

  it('n15: Sitzung, Studierende, Modul; Spalten in den Begriffen der Hochschule', () => {
    renderPlanner();
    propose('Hochschule, Seminar Statistik, 90 Minuten, 25 Studierende, Prüfungsform Klausur');
    expect(screen.getAllByText(/Tätigkeit der Lehrenden/).length).toBeGreaterThan(0);
    zuSchritt(5);
    const text = document.body.textContent || '';
    for (const t of ['Ablaufplan der Sitzung', 'Lernvoraussetzungen der Studierenden', 'Einordnung in das Modul', 'Verlaufsplan der Sitzung', 'Sicherung und Kontrolle des Lernerfolgs', 'Reflexion und Evaluation', 'Prüfungsform']) {
      expect(text, t).toContain(t);
    }
    expect(text).not.toContain('Sekundarstufe I');
  });
});

describe('Schritt 1 und 5: jede Angabe erreicht den Kern (App-Nachzug N3)', () => {
  const mehrAngaben = () => screen.getByText(/^Mehr Angaben \(freiwillig\)/).closest('details')!;
  const waehle = (label: string, value: string) => fireEvent.change(within(mehrAngaben()).getByLabelText(label), { target: { value } });

  it('„Mehr Angaben“ nennt alle freiwilligen Angaben, auch Begleitziel, und enthält sie; der Raum steht sichtbar in Schritt 1 (Spez. §8)', () => {
    renderPlanner();
    const zeile = screen.getByText(/^Mehr Angaben \(freiwillig\)/).textContent!;
    for (const t of ['Fach', 'Stufe', 'Vorwissen', 'Sprachniveau', 'Komplexität', 'Lehrende', 'Fachausstattung', 'Technik', 'Lesen und Schreiben', 'Termine', 'Nachweis', 'Bewertung', 'Einheit', 'Planungsprofil', 'Begleitziel']) {
      expect(zeile, t).toContain(t);
    }
    const mehr = mehrAngaben();
    expect(within(mehr).queryByLabelText('Raum')).toBeNull();
    expect(screen.getByLabelText('Raum')).toBeTruthy();
    expect(within(mehr).getByRole('group', { name: 'Was soll nebenbei gefördert werden?' })).toBeTruthy();
  });

  it('neue Felder ohne Vorauswahl; alle gehen in die Anfrage an den Kern, Vorwissen und Bildungsstufe eingeschlossen', () => {
    const spy = vi.spyOn(CATALOG.matcher, 'zuordnen');
    renderPlanner();
    const mehr = mehrAngaben();
    for (const name of ['Sprachniveau', 'Komplexität des Inhalts', 'Nachweis', 'Wird die Stunde bewertet?', 'Planungsprofil', 'Art der Fachausstattung']) {
      expect((within(mehr).getByLabelText(name) as HTMLSelectElement).value, name).toBe('');
    }
    for (const name of ['Übergeordnete Einheit', 'Anzahl Lehrende']) expect((within(mehr).getByLabelText(name) as HTMLInputElement).value, name).toBe('');
    // The options are the core's values of the field.
    const opts = (label: string) => within(within(mehr).getByLabelText(label)).getAllByRole('option').map((o) => (o as HTMLOptionElement).value).filter(Boolean);
    const kern = (feld: string) => CATALOG.matcher.felder().find((f) => f.feld === feld)!.werte!.map((w) => w.code);
    expect(opts('Sprachniveau')).toEqual(kern('sprachniveau'));
    expect(opts('Planungsprofil')).toEqual(kern('planungsprofil'));
    expect(opts('Art der Fachausstattung')).toEqual(kern('fachausstattungArt'));
    propose('Biologie, Fotosynthese, 45 Minuten');
    const leer = spy.mock.calls.at(-1)![0]!;
    for (const f of ['vorwissen', 'sprachniveau', 'komplexitaet', 'nachweis', 'einheit', 'bewertet', 'planungsprofil', 'lehrende', 'fachausstattungArt']) expect(leer[f], f).toBeUndefined();

    zuSchritt(1);
    waehle('Bildungsstufe', 'sek2');
    waehle('Vorwissen', 'hoch');
    waehle('Sprachniveau', 'b1');
    waehle('Komplexität des Inhalts', 'hoch');
    waehle('Nachweis', 'muendlich');
    waehle('Übergeordnete Einheit', 'Reihe Ökologie');
    waehle('Wird die Stunde bewertet?', 'nein');
    waehle('Planungsprofil', 'erwachsenenbildung');
    waehle('Anzahl Lehrende', '2');
    fireEvent.change(screen.getByLabelText('Raum'), { target: { value: 'fachraum' } });
    waehle('Art der Fachausstattung', 'labor');
    propose('Biologie, Fotosynthese, 45 Minuten');
    expect(spy.mock.calls.at(-1)![0]).toMatchObject({
      bildungsstufe: 'sek2',
      vorwissen: 'hoch',
      sprachniveau: 'b1',
      komplexitaet: 'hoch',
      nachweis: 'muendlich',
      einheit: 'Reihe Ökologie',
      bewertet: false,
      planungsprofil: 'erwachsenenbildung',
      lehrende: 2,
      raum: 'fachraum',
      fachausstattungArt: 'labor'
    });
    spy.mockRestore();
  });

  it('schneller Klick: der Vorschlag wartet auf die Textsignale des Servers und nutzt sie', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        await new Promise((r) => setTimeout(r, 60));
        return { ok: true, status: 200, json: async () => (url === '/api/text-signals' ? { zielart: 'urteilen', bevorzugt: ['fishbowl'] } : {}) };
      })
    );
    const spy = vi.spyOn(CATALOG.matcher, 'zuordnen');
    renderPlanner();
    fireEvent.change(screen.getByLabelText('Unterrichtsvorhaben beschreiben'), { target: { value: 'Klasse 9, Windkraft im Wald, 90 Minuten' } });
    fireEvent.click(screen.getByRole('button', { name: /^Ablauf vorschlagen/ }));
    expect(screen.getByRole('button', { name: 'Text wird gelesen…' })).toBeTruthy();
    await waitFor(() => expect(station(2).getAttribute('aria-current')).toBe('step'));
    expect(spy.mock.calls.some(([a]) => a?.zielart === 'urteilen' && a.zielartAusText === true && a.bevorzugt?.[0] === 'fishbowl')).toBe(true);
    spy.mockRestore();
  });

  it('Kontrollanzeige: nach dem Vorschlag steht zugeklappt, was die App gelesen hat', async () => {
    const merkmale = {
      ausgangspunkt: { wert: 'sachfrage', p: 0.9 },
      arbeitsgegenstand: { wert: 'versuch', p: 0.97 },
      hauptarbeitsform: { wert: 'experimentieren', p: 0.88 },
      kette: { wert: 'experiment', p: 0.8 }
    };
    const felder = { ausgangspunkt: 'sachfrage', arbeitsgegenstand: 'versuch', hauptarbeitsform: 'experimentieren' };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => ({
        ok: true,
        status: 200,
        json: async () => (url === '/api/text-signals' ? { felder, lesung: { modell: 'test', schwelle: 0.5, merkmale } } : {})
      }))
    );
    renderPlanner();
    expect(screen.queryByText('Warum dieser Vorschlag?')).toBeNull();
    fireEvent.change(screen.getByLabelText('Unterrichtsvorhaben beschreiben'), { target: { value: 'Chemie, Klasse 8, 45 Minuten: Warum rostet Eisen?' } });
    fireEvent.click(screen.getByRole('button', { name: /^Ablauf vorschlagen/ }));
    await waitFor(() => expect(station(2).getAttribute('aria-current')).toBe('step'));
    const bereich = screen.getByText('Warum dieser Vorschlag?').closest('details')!;
    expect(bereich.open).toBe(false);
    fireEvent.click(screen.getByText('Warum dieser Vorschlag?'));
    expect(bereich.textContent).toContain('lokales Modell, 97 %');
    expect(bereich.textContent).toContain('tragend');
    expect(bereich.textContent).toContain('führt zum Ziel des Schritts');
    zuSchritt(1);
    expect(screen.getByText('Warum dieser Vorschlag?')).toBeTruthy();
  });

  it('„Anderen Vorschlag zeigen“ nennt die angenommene offene Angabe; Übernehmen setzt den zweiten Plan ein', async () => {
    const felder = { ausgangspunkt: 'sachfrage', arbeitsgegenstand: 'sachinformation', hauptarbeitsform: 'zuhoeren-erarbeiten', stundenfunktion: 'erarbeitung' };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => ({ ok: true, status: 200, json: async () => (url === '/api/text-signals' ? { felder } : {}) }))
    );
    renderPlanner();
    fireEvent.change(screen.getByLabelText('Unterrichtsvorhaben beschreiben'), { target: { value: 'Photosynthese Biologie Klasse 8, 45 Minuten' } });
    fireEvent.click(screen.getByRole('button', { name: /^Ablauf vorschlagen/ }));
    await waitFor(() => expect(station(2).getAttribute('aria-current')).toBe('step'));
    fireEvent.click(screen.getByRole('button', { name: /Anderen Vorschlag zeigen/ }));
    expect(screen.getByText(/welche offene Angabe/)).toBeTruthy();
    expect(await screen.findByText(/Angenommen: .+ „.+“/, {}, { timeout: 15000 })).toBeTruthy();
    expect(within(screen.getByRole('list', { name: 'Unterschiede zum aktuellen Ablauf' })).getAllByRole('listitem').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Diesen Ablauf übernehmen' }));
    expect(screen.getByText(/Anderer Vorschlag übernommen\. Angenommen:/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Diesen Ablauf übernehmen' })).toBeNull();
  }, 25000);

  it('KI-Weg: die strukturierten Angaben samt Ergänzungen aus „Fehlt noch“ gehen neben dem Text an /assistant/translate', async () => {
    const bodies: Record<string, unknown>[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: { body?: string }) => {
        const body = JSON.parse(init?.body || '{}') as Record<string, unknown>;
        if (url === '/api/assistant/translate') bodies.push(body);
        const { text, ...felder } = body;
        const ergebnis = CATALOG.matcher.zuordnen({ ...felder, text: String(text || '') });
        return { ok: true, status: 200, json: async () => ({ quelle: 'regeln-fallback', ergebnis }) };
      })
    );
    const meta = CATALOG.meta;
    (CATALOG as { meta: unknown }).meta = { llmConfigured: true, llmModel: 'test' };
    try {
      renderPlanner();
      fireEvent.change(screen.getByLabelText('Unterrichtsvorhaben beschreiben'), { target: { value: 'etwas über Pflanzen' } });
      // Without KI is the main way, also with a KI connected (Jan, 2026-12-28); the KI is an extra button.
      const haupt = screen.getByRole('button', { name: /^Ablauf vorschlagen/ });
      expect(haupt.className).toContain('bk-btn--haupt');
      expect(screen.getByRole('button', { name: 'Mit KI vorschlagen' }).className).not.toContain('bk-btn--haupt');
      fireEvent.click(haupt);
      // The proposal waits for the server's reading of the text.
      await waitFor(() => expect(station(2).getAttribute('aria-current')).toBe('step'));
      expect(bodies).toHaveLength(0);
      zuSchritt(1);
      const zeile = screen.getByRole('region', { name: 'Verstanden und fehlt noch' });
      fireEvent.change(within(zeile).getByLabelText('Bildungsstufe ergänzen'), { target: { value: 'primar' } });
      fireEvent.change(within(zeile).getByLabelText('Zeit in Minuten ergänzen'), { target: { value: '45' } });
      waehle('Sprachniveau', 'a2');
      fireEvent.click(screen.getByRole('button', { name: 'Mit KI vorschlagen' }));
      await waitFor(() => expect(bodies.length).toBe(1));
      expect(bodies[0]).toMatchObject({ bildungsstufe: 'primar', zeitMin: 45, sprachniveau: 'a2' });
      expect(String(bodies[0].text)).toContain('etwas über Pflanzen');
    } finally {
      (CATALOG as { meta: unknown }).meta = meta;
      vi.unstubAllGlobals();
    }
  });

  it('Schritt 5: mit Phasentext-Modell schreibt der Hauptknopf die Phasentexte ohne KI, mit Wartebalken und ohne Sprachmodell', async () => {
    vergissPhasentextModell();
    const urls: string[] = [];
    let ende: () => void = () => {};
    const gebremst = new Promise<void>((r) => (ende = r));
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: { body?: string }) => {
        urls.push(url);
        if (url === '/api/meta') return { ok: true, status: 200, json: async () => ({ phasentextModell: { bereit: true, modell: 'probe', msJePhase: 1700 } }) };
        if (url === '/api/assistant/phasentexte') {
          const phasen = JSON.parse(init?.body || '{}').phasen as Array<{ key: string }>;
          const enc = new TextEncoder();
          const body = new ReadableStream<Uint8Array>({
            async start(c) {
              c.enqueue(enc.encode(`{"typ":"start","phasen":${phasen.length},"schaetzungMs":${phasen.length * 1700}}\n`));
              c.enqueue(enc.encode(`{"typ":"phase","key":"${phasen[0].key}","nr":1,"von":${phasen.length},"text":"x","restMs":3400}\n`));
              await gebremst;
              const tabelle = phasen.map((p) => ({ key: p.key, methodProcedure: `Modelltext für ${p.key}` }));
              c.enqueue(enc.encode(JSON.stringify({ typ: 'ende', quelle: 'modell', ausarbeitung: '# Entwurf vom Modell', thematischeTabelle: tabelle, meta: { dauerMs: 5000 } }) + '\n'));
              c.close();
            }
          });
          return new Response(body, { status: 200 });
        }
        return { ok: true, status: 200, json: async () => ({}) };
      })
    );
    try {
      renderPlanner();
      propose('Biologie Klasse 7, Fotosynthese, 45 Minuten');
      await waitFor(() => expect(station(2).getAttribute('aria-current')).toBe('step'));
      zuSchritt(5);
      fireEvent.click(screen.getByText('Ausarbeitung, Entwurf und Export'));
      const knopf = await screen.findByRole('button', { name: /^Phasentexte ohne KI schreiben \(ca\. \d+ s\)$/ });
      expect(knopf.className).toContain('btn-primary');
      fireEvent.click(knopf);
      expect((await screen.findAllByText(/^Kleines Modell schreibt Phase 2 von \d+ · noch etwa 4 s$/)).length).toBeGreaterThan(0);
      ende();
      await waitFor(() => expect(document.body.textContent).toContain('Phasentexte vom kleinen Modell geschrieben'));
      expect(document.body.textContent).toMatch(/Modelltext für step-0/);
      expect(urls.some((u) => u.includes('/api/assistant/elaborate') || u.includes('/translate'))).toBe(false);
    } finally {
      vi.unstubAllGlobals();
      vergissPhasentextModell();
    }
  });

  it('Schritt 5: erst die Texte ohne KI (großer erster Knopf mit Zeit, kein Autostart), dann der Druck; wahlweise nur methodisch', async () => {
    vergissPhasentextModell();
    const urls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: { body?: string }) => {
        urls.push(url);
        if (url === '/api/meta') return { ok: true, status: 200, json: async () => ({ phasentextModell: { bereit: true, modell: 'probe', msJePhase: 2000 } }) };
        if (url === '/api/assistant/phasentexte') {
          const phasen = JSON.parse(init?.body || '{}').phasen as Array<{ key: string }>;
          const tabelle = phasen.map((p) => ({ key: p.key, methodProcedure: `Modelltext für ${p.key}`, teacherAction: `Lehrkraft zum Thema ${p.key}`, learnerAction: `Lernende zum Thema ${p.key}` }));
          const zeilen = [`{"typ":"start","phasen":${phasen.length},"schaetzungMs":1000}`, JSON.stringify({ typ: 'ende', quelle: 'modell', ausarbeitung: '# Entwurf', thematischeTabelle: tabelle, meta: { dauerMs: 3000 } })];
          return new Response(zeilen.join('\n') + '\n', { status: 200 });
        }
        return { ok: true, status: 200, json: async () => ({}) };
      })
    );
    try {
      renderPlanner();
      propose('Biologie Klasse 7, Fotosynthese, 45 Minuten');
      await waitFor(() => expect(station(2).getAttribute('aria-current')).toBe('step'));
      zuSchritt(5);
      const knopf = await screen.findByRole('button', { name: /^Texte zum Thema schreiben \(ohne KI, ca\. \d+ s\)$/ });
      expect(knopf.className).toContain('bk-btn--haupt');
      // The first button of the step: before every print button.
      const kurz = screen.getByRole('button', { name: 'Kurzfassung drucken' });
      expect(knopf.compareDocumentPosition(kurz) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(kurz.className).not.toContain('bk-btn--haupt');
      // No start on entering the step (Jan, 31.12.).
      await new Promise((r) => setTimeout(r, 20));
      expect(urls).not.toContain('/api/assistant/phasentexte');
      expect(screen.queryByLabelText('Nur methodische Info zeigen')).toBeNull();
      fireEvent.click(knopf);
      const plan = screen.getByRole('region', { name: 'Wer macht was in welcher Phase' });
      await waitFor(() => expect(plan.textContent).toContain('Modelltext für step-0'));
      expect(plan.textContent).toContain('Lehrkraft zum Thema step-0');
      expect(screen.getByRole('button', { name: 'Kurzfassung drucken' }).className).toContain('bk-btn--haupt');
      expect(screen.getByRole('button', { name: /^Texte zum Thema neu schreiben/ }).className).not.toContain('bk-btn--haupt');
      fireEvent.click(screen.getByLabelText('Nur methodische Info zeigen'));
      const methodisch = screen.getByRole('region', { name: 'Wer macht was in welcher Phase' });
      expect(methodisch.textContent).not.toContain('Modelltext für step-0');
      expect(methodisch.textContent).not.toContain('Lehrkraft zum Thema step-0');
      expect(urls.some((u) => u.includes('/api/assistant/elaborate'))).toBe(false);
    } finally {
      vi.unstubAllGlobals();
      vergissPhasentextModell();
    }
  });

  it('Schritt 5: Planungsprofil wählbar (derselbe Zustand wie in Schritt 1); leer folgt es wieder aus der Stufe', () => {
    renderPlanner();
    propose('Biologie Klasse 7, Fotosynthese, 45 Minuten');
    zuSchritt(5);
    expect(document.body.textContent).toContain('Unterrichtsentwurf');
    const profil = screen.getByLabelText('Planungsprofil') as HTMLSelectElement;
    expect(profil.value).toBe('');
    fireEvent.change(profil, { target: { value: 'hochschule' } });
    expect(document.body.textContent).toContain('Ablaufplan der Sitzung');
    zuSchritt(1);
    expect((within(mehrAngaben()).getByLabelText('Planungsprofil') as HTMLSelectElement).value).toBe('hochschule');
    // Proposed again with the profile chosen, then cleared in step 5: derived from the Stufe again.
    propose('Biologie Klasse 7, Fotosynthese, 45 Minuten');
    zuSchritt(5);
    expect(document.body.textContent).toContain('Ablaufplan der Sitzung');
    fireEvent.change(screen.getByLabelText('Planungsprofil'), { target: { value: '' } });
    expect(document.body.textContent).not.toContain('Ablaufplan der Sitzung');
    expect(document.body.textContent).toContain('Unterrichtsentwurf');
  });

  it('Einheit und Bewertung aus Schritt 1 stehen im Entwurf und bleiben nach Speichern und Laden', () => {
    renderPlanner();
    waehle('Übergeordnete Einheit', 'Reihe Ökologie');
    waehle('Wird die Stunde bewertet?', 'ja');
    waehle('Vorwissen', 'gering');
    propose('Biologie Klasse 7, Fotosynthese, 45 Minuten');
    zuSchritt(5);
    const vorher = document.body.textContent || '';
    expect(vorher).toContain('Reihe Ökologie');
    expect(vorher).toContain('wird bewertet');
    fireEvent.click(screen.getAllByRole('button', { name: /Speichern/ })[0]);
    const gespeichert = JSON.parse(window.localStorage.getItem(SAVED_SCENARIOS_KEY)!)[0];
    expect(gespeichert.mehrAngaben).toMatchObject({ einheit: 'Reihe Ökologie', bewertet: true, vorwissen: 'gering' });
    expect(gespeichert.entwurfAngaben).toMatchObject({ einheit: 'Reihe Ökologie', bewertet: true });
    cleanup();

    renderPlanner();
    fireEvent.click(screen.getByRole('button', { name: /Gespeichert \(1\)/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Laden' }));
    zuSchritt(5);
    const nachher = document.body.textContent || '';
    expect(nachher).toContain('Reihe Ökologie');
    expect(nachher).toContain('wird bewertet');
    zuSchritt(1);
    expect((within(mehrAngaben()).getByLabelText('Wird die Stunde bewertet?') as HTMLSelectElement).value).toBe('ja');
    expect((within(mehrAngaben()).getByLabelText('Vorwissen') as HTMLSelectElement).value).toBe('gering');
  });
});

describe('N3-Fix I1: Geleertes gilt sofort im Entwurf; das Planungsprofil findet die Stufe aus Text oder Ergänzung', () => {
  const mehrAngaben = () => screen.getByText(/^Mehr Angaben \(freiwillig\)/).closest('details')!;
  const waehle = (label: string, value: string) => fireEvent.change(within(mehrAngaben()).getByLabelText(label), { target: { value } });

  it('Bewertung, Einheit und Nachweis leeren: der Entwurf nennt sie nicht mehr, was der Text sagt, bleibt', () => {
    renderPlanner();
    waehle('Übergeordnete Einheit', 'Reihe Ökologie');
    waehle('Wird die Stunde bewertet?', 'ja');
    waehle('Nachweis', 'produkt');
    const text = 'Biologie Klasse 7, Fotosynthese, 45 Minuten, Einheit Lernfeld 3';
    propose(text);
    zuSchritt(5);
    const vorher = document.body.textContent || '';
    expect(vorher).toContain('Reihe Ökologie');
    expect(vorher).toContain('wird bewertet');
    expect(vorher).toContain(`Nachweis: ${CATALOG.labelOf('nachweisform', 'produkt')}`);
    zuSchritt(1);
    waehle('Übergeordnete Einheit', '');
    waehle('Wird die Stunde bewertet?', '');
    waehle('Nachweis', '');
    zuSchritt(5);
    const nachher = document.body.textContent || '';
    expect(nachher).not.toContain('Reihe Ökologie');
    expect(nachher).toContain('Lernfeld 3');
    expect(nachher).not.toMatch(/wird bewertet|Das Ergebnis wird bewertet/);
    expect(nachher).not.toContain(`Nachweis: ${CATALOG.labelOf('nachweisform', 'produkt')}`);
    // Same as the core's answer for the request without the cleared fields.
    const kern = CATALOG.matcher.zuordnen({ text }) as { nachweis?: { formen: string[] } };
    for (const f of kern.nachweis?.formen || []) expect(nachher).toContain(CATALOG.labelOf('nachweisform', f));
  });

  it('Sprachniveau leeren: die Warnung verschwindet ohne neuen Vorschlag (R02)', () => {
    renderPlanner();
    waehle('Sprachniveau', 'a1');
    const text = 'Biologie Klasse 7, Fotosynthese, 45 Minuten, 24 Lernende';
    propose(text);
    zuSchritt(2);
    const satz = /verlangt Lesen oder Schreiben, das Sprachniveau ist aber niedrig/;
    expect(screen.queryAllByText(satz).length).toBeGreaterThan(0);
    zuSchritt(1);
    waehle('Sprachniveau', '');
    zuSchritt(2);
    expect(screen.queryAllByText(satz)).toEqual([]);
    // The core's answer for the request without the field says nothing about the language level either.
    const kern = CATALOG.matcher.zuordnen({ text });
    expect((kern.regelmeldungen || []).some((m) => m.regel === 'schrift-niedriges-sprachniveau')).toBe(false);
  });

  it('Bildungsstufe leeren: der Lage-Hinweis der alten Stufe verschwindet, die Stufe aus dem Text gilt (R02)', () => {
    renderPlanner();
    waehle('Bildungsstufe', 'primar');
    const text = 'Biologie Klasse 9, Fotosynthese, 45 Minuten, 24 Lernende';
    propose(text);
    zuSchritt(2);
    const lageSatz = /^Problemlösen vor Instruktion in der Grundschule: Methoden, für die das gilt/;
    // M4 (Musterszenarien 2026-12-03): the situation rule speaks only for a method of the flow; the Grundschul flow
    // chosen here has none (before, the sentence stood for the whole catalogue).
    expect(screen.queryAllByText(lageSatz)).toEqual([]);
    zuSchritt(1);
    waehle('Bildungsstufe', '');
    zuSchritt(2);
    expect(screen.queryAllByText(lageSatz)).toEqual([]);
    expect(screen.queryAllByText(/passt weniger zur Bildungsstufe „Primar/)).toEqual([]);
  });

  describe('Termine, Begleitziel und Raum geändert: begleitziel-braucht-termine gilt für die aktuelle Anfrage (Final-Review I2)', () => {
    const satz = /^Wirkungen auf .+ sind für Programme über mehrere Wochen belegt/;
    const begleitBox = (label: string) => within(screen.getByRole('group', { name: 'Was soll nebenbei gefördert werden?' })).getByLabelText(label);
    const text = 'Biologie Klasse 7, Fotosynthese, 45 Minuten, 24 Lernende';

    it('Termine von 1 auf 4: der Hinweis verschwindet ohne neuen Vorschlag', () => {
      renderPlanner();
      fireEvent.click(begleitBox('Soziales Lernen'));
      fireEvent.change(screen.getByLabelText('Termine'), { target: { value: '1' } });
      propose(text);
      zuSchritt(2);
      expect(screen.queryAllByText(satz).length).toBeGreaterThan(0);
      zuSchritt(1);
      fireEvent.change(screen.getByLabelText('Termine'), { target: { value: '4' } });
      zuSchritt(2);
      expect(screen.queryAllByText(satz)).toEqual([]);
    });

    it('Termine geleert: der Hinweis erscheint, wie der Kern ohne Termine antwortet', () => {
      renderPlanner();
      fireEvent.click(begleitBox('Soziales Lernen'));
      fireEvent.change(screen.getByLabelText('Termine'), { target: { value: '4' } });
      propose(text);
      zuSchritt(2);
      expect(screen.queryAllByText(satz)).toEqual([]);
      zuSchritt(1);
      fireEvent.change(screen.getByLabelText('Termine'), { target: { value: '' } });
      zuSchritt(2);
      expect(screen.queryAllByText(satz).length).toBeGreaterThan(0);
      const kern = CATALOG.matcher.zuordnen({ text, begleitziel: ['sozial'] });
      expect((kern.regelmeldungen || []).some((m) => m.regel === 'begleitziel-braucht-termine')).toBe(true);
    });

    it('Begleitziel abgewählt: der Hinweis verschwindet ohne neuen Vorschlag', () => {
      renderPlanner();
      fireEvent.click(begleitBox('Soziales Lernen'));
      propose(text);
      zuSchritt(2);
      expect(screen.queryAllByText(satz).length).toBeGreaterThan(0);
      zuSchritt(1);
      fireEvent.click(begleitBox('Soziales Lernen'));
      zuSchritt(2);
      expect(screen.queryAllByText(satz)).toEqual([]);
    });
  });

  it('Planungsprofil leeren: die Stufe aus dem Text bestimmt es wieder (Berufsschule)', () => {
    renderPlanner();
    waehle('Planungsprofil', 'hochschule');
    propose('Berufsschule, Elektrotechnik, Stromkreise, 45 Minuten');
    zuSchritt(5);
    expect(document.body.textContent).toContain('Ablaufplan der Sitzung');
    fireEvent.change(screen.getByLabelText('Planungsprofil'), { target: { value: '' } });
    expect(document.body.textContent).toContain('Unterrichtsentwurf mit Lernsituation');
    expect(document.body.textContent).not.toContain('Ablaufplan der Sitzung');
  });

  it('Planungsprofil leeren: eine Stufe aus „Fehlt noch“ bestimmt es wieder (Erwachsenenbildung)', () => {
    renderPlanner();
    propose('etwas über Pflanzen');
    zuSchritt(1);
    const zeile = screen.getByRole('region', { name: 'Verstanden und fehlt noch' });
    fireEvent.change(within(zeile).getByLabelText('Bildungsstufe ergänzen'), { target: { value: 'erwachsenenbildung' } });
    waehle('Planungsprofil', 'hochschule');
    propose('etwas über Pflanzen');
    zuSchritt(5);
    expect(document.body.textContent).toContain('Ablaufplan der Sitzung');
    fireEvent.change(screen.getByLabelText('Planungsprofil'), { target: { value: '' } });
    expect(document.body.textContent).toContain('Kursverlaufsplan');
    expect(document.body.textContent).not.toContain('Ablaufplan der Sitzung');
  });
});

describe('Beispiele, Kettenwahl und Schritt 2 über den Kern (App-Nachzug N4)', () => {
  const mehrAngaben = () => screen.getByText(/^Mehr Angaben \(freiwillig\)/).closest('details')!;
  const feld = (label: string) => within(mehrAngaben()).getByLabelText(label) as HTMLSelectElement | HTMLInputElement;

  it('ein Beispiel füllt Schritt 1 samt „Mehr Angaben“ und fragt den Kern; der Ablauf ist sein Vorschlag', () => {
    const spy = vi.spyOn(CATALOG.matcher, 'zuordnen');
    renderPlanner();
    fireEvent.click(screen.getByRole('button', { name: 'Mathe · Bruchrechnen (90 min)' }));
    expect((screen.getByLabelText('Unterrichtsvorhaben beschreiben') as HTMLTextAreaElement).value).toMatch(/^Mathematik Bruchrechnen/);
    expect(feld('Bildungsstufe').value).toBe('sek1');
    expect(feld('Vorwissen').value).toBe('gering');
    expect(feld('Zeitbudget (Min.)').value).toBe('90');
    const req = spy.mock.calls.at(-1)![0]!;
    expect(req).toMatchObject({ bildungsstufe: 'sek1', vorwissen: 'gering', zeitMin: 90 });
    expect(req.zieltyp).toBeUndefined();
    const res = spy.mock.results.at(-1)!.value as ReturnType<typeof CATALOG.matcher.zuordnen>;
    expect(res.modus).toBe('ablauf');
    expect(screen.getByText(/Beispiel „Mathe · Bruchrechnen \(90 min\)“ geladen/)).toBeTruthy();
    // The proposal of the core, with its line "Verstanden" (not a fixed flow without an answer).
    zuSchritt(2);
    expect(screen.getByRole('region', { name: 'Verstanden' })).toBeTruthy();
    const schritte = res.modus === 'ablauf' ? res.schritte || [] : [];
    expect(schritte.length).toBeGreaterThan(0);
    for (const st of schritte) expect(screen.getAllByText(st.name).length, st.name).toBeGreaterThan(0);
    spy.mockRestore();
  });

  it('das Berufsschul-Beispiel führt über die Zielart zur vollständigen Handlung', () => {
    const spy = vi.spyOn(CATALOG.matcher, 'zuordnen');
    renderPlanner();
    fireEvent.click(screen.getByRole('button', { name: /^Berufsschule · Kundenauftrag/ }));
    const res = spy.mock.results.at(-1)!.value as ReturnType<typeof CATALOG.matcher.zuordnen>;
    expect(res.modus === 'ablauf' && res.kette?.id).toBe('vollstaendige-handlung');
    expect(feld('Bildungsstufe').value).toBe('berufsbildung');
    spy.mockRestore();
  });

  it('eigene Eingabe nach einem Beispiel leert auch dessen „Mehr Angaben“', () => {
    renderPlanner();
    fireEvent.click(screen.getByRole('button', { name: 'Mathe · Bruchrechnen (90 min)' }));
    fireEvent.change(screen.getByLabelText('Unterrichtsvorhaben beschreiben'), { target: { value: 'Sport Klasse 5, Ausdauer' } });
    expect(feld('Bildungsstufe').value).toBe('');
    expect(feld('Vorwissen').value).toBe('');
  });

  it('Funktionskette: die Wahl geht als zieltyp in die Anfrage, der eigene Kontext bleibt, der Kern schlägt neu vor', () => {
    const spy = vi.spyOn(CATALOG.matcher, 'zuordnen');
    renderPlanner();
    fireEvent.change(screen.getByLabelText('Raum'), { target: { value: 'fachraum' } });
    propose('Elektrotechnik Klasse 11, Schaltungen aufbauen, 90 Minuten');
    zuSchritt(1);
    const vorher = spy.mock.calls.length;
    fireEvent.change(feld('Funktionskette / Zieltyp'), { target: { value: 'vollstaendige-handlung' } });
    expect(spy.mock.calls.length).toBeGreaterThan(vorher);
    const req = spy.mock.calls.at(-1)![0]!;
    expect(req).toMatchObject({ zieltyp: 'vollstaendige-handlung', raum: 'fachraum' });
    expect(req.text).toBe('Elektrotechnik Klasse 11, Schaltungen aufbauen, 90 Minuten');
    const res = spy.mock.results.at(-1)!.value as ReturnType<typeof CATALOG.matcher.zuordnen>;
    expect(res.modus === 'ablauf' && res.arrangement?.zieltyp).toBe('vollstaendige-handlung');
    expect(feld('Funktionskette / Zieltyp').value).toBe('vollstaendige-handlung');
    expect(screen.getByText(/Neuer Vorschlag mit der Kette Berufliche Handlung/)).toBeTruthy();
    // A new proposal keeps the chosen chain; "aus der Zielart" takes it out of the request again.
    propose('Elektrotechnik Klasse 11, Schaltungen aufbauen, 90 Minuten');
    expect(spy.mock.calls.at(-1)![0]!.zieltyp).toBe('vollstaendige-handlung');
    zuSchritt(1);
    fireEvent.change(feld('Funktionskette / Zieltyp'), { target: { value: '' } });
    expect(spy.mock.calls.at(-1)![0]!.zieltyp).toBeUndefined();
    spy.mockRestore();
  });

  it('Schritt 2 nennt Ausgeschlossenes mit Merkmal und W-Feld und die genannten Hilfen', () => {
    renderPlanner();
    fireEvent.change(screen.getByLabelText('Raum'), { target: { value: 'hoersaal' } });
    propose('Statistik Hypothesentests, 90 Minuten, mit Autogrammjagd und Satzmuster und Redemittel');
    const box = screen.getByRole('region', { name: 'Nicht eingeplant' });
    expect(box.textContent).toContain('Autogrammjagd (Find Someone Who) braucht: Stellfläche.');
    expect(box.textContent).toContain('Merkmal: Raumbedarf · W-Feld: Lernumgebung (Wo wird gelernt?)');
    const hilfen = screen.getByRole('region', { name: 'Genannte Hilfen' });
    expect(hilfen.textContent).toContain('Satzmuster und Redemittel');
    expect(hilfen.textContent).toMatch(/keine eigene Phase.*Teilgruppen/);
  });

  it('Schritt 2 zeigt neben dem Grad, worauf sich der Befund bezieht', () => {
    renderPlanner();
    propose('Mathematik Bruchrechnen Klasse 6, 90 Minuten, mit Lehrervortrag');
    const bezug = screen.getByLabelText('Evidenzbezug Lehrervortrag (klassisch)');
    expect(bezug.textContent).toBe('Befund zur Methode');
  });

  it('nach einem Tausch von Hand prüft der Kern die Passungsregeln neu', () => {
    renderPlanner();
    fireEvent.change(feld('Vorwissen'), { target: { value: 'hoch' } });
    propose('Mathematik Bruchrechnen Klasse 6, 90 Minuten, mit Lehrervortrag');
    const vorTausch = screen.getByLabelText('Hinweise zu Lehrervortrag (klassisch)');
    expect(vorTausch.textContent).toContain(regelZeile(erstelleRegeln(BUNDLE.regeln).warnungen(CATALOG.blocksById.get('lehrervortrag')!, { vorwissen: 'hoch' })[0], BUNDLE.regeln));
    fireEvent.click(screen.getByRole('button', { name: /Methoden tauschen und umstellen/ }));
    const selects = screen.getAllByLabelText(/^Baustein für Schritt \d+$/) as HTMLSelectElement[];
    const select = selects.find((s) => s.value === 'lehrervortrag')!;
    expect(select).toBeTruthy();
    const regeln = erstelleRegeln(BUNDLE.regeln);
    const ersatz = within(select)
      .getAllByRole('option')
      .map((o) => (o as HTMLOptionElement).value)
      .map((k) => BUNDLE.bausteine.find((b) => b.kennung === k)!)
      .find((b) => b.kennung !== 'lehrervortrag' && regeln.warnungen(b, { vorwissen: 'hoch' }).length > 0)!;
    expect(ersatz).toBeTruthy();
    fireEvent.change(select, { target: { value: ersatz.kennung } });
    fireEvent.click(screen.getByRole('button', { name: /Übersicht/ }));
    expect(screen.queryByLabelText('Hinweise zu Lehrervortrag (klassisch)')).toBeNull();
    const neu = screen.getByLabelText(`Hinweise zu ${ersatz.name}`);
    const erwartet = regeln.warnungen(ersatz, { vorwissen: 'hoch' })[0];
    expect(neu.textContent).toContain(regelZeile(erwartet, BUNDLE.regeln));
  });

  it('Schritt 3: andere Methoden für eine Teilgruppe kommen durch den Kernfilter (nur Methoden, Bedarf im Raum gedeckt)', () => {
    const spy = vi.spyOn(CATALOG.matcher, 'zuordnen');
    renderPlanner();
    fireEvent.change(screen.getByLabelText('Raum'), { target: { value: 'hoersaal' } });
    propose('Biologie Klasse 7, Fotosynthese, 45 Minuten, Teilgruppe: 4 Lernende DaZ Niveau A2');
    const kriterien = (spy.mock.results.at(-1)!.value as ReturnType<typeof CATALOG.matcher.zuordnen>).kriterien;
    zuSchritt(3);
    fireEvent.click(screen.getByRole('button', { name: 'Hinweise und Methoden bearbeiten' }));
    const selects = screen.getAllByLabelText(/^Alternative Methode für /) as HTMLSelectElement[];
    expect(selects.length).toBeGreaterThan(0);
    const { text: _t, ...anfrage } = kriterien as Record<string, unknown>;
    const lage = baueSituation(anfrage, BUNDLE);
    let angeboten = 0;
    for (const sel of selects) {
      for (const group of Array.from(sel.querySelectorAll('optgroup'))) {
        expect(group.label).toMatch(/Gleichwertig für diese Gruppe \(geprüft\)|Bedarf gedeckt \(ohne Gleichwertigkeitsprüfung\)/);
      }
      for (const o of Array.from(sel.options).filter((x) => x.value)) {
        const b = CATALOG.blocksById.get(o.value)!;
        expect(istMethode(b), b.kennung).toBe(true);
        expect(ungedeckterBedarf(b, anfrage, lage, BUNDLE), b.kennung).toBeNull();
        angeboten++;
      }
    }
    expect(angeboten).toBeGreaterThan(0);
    spy.mockRestore();
  });

  it('„Ersatz prüfen“ gibt die Situation des Plans an den Kern (search.ersatz)', () => {
    const spy = vi.spyOn(CATALOG.search, 'ersatz');
    renderPlanner();
    fireEvent.change(screen.getByLabelText('Raum'), { target: { value: 'hoersaal' } });
    fireEvent.click(screen.getByLabelText('Die Lernenden können noch nicht lesen'));
    propose('Statistik Hypothesentests, 90 Minuten');
    fireEvent.click(screen.getByRole('button', { name: /Methoden tauschen und umstellen/ }));
    fireEvent.click(screen.getAllByRole('button', { name: /Ersatz prüfen/ })[0]);
    const situation = spy.mock.calls.at(-1)![3]!;
    expect(situation).toMatchObject({ raum: 'hoersaal', ohneSchrift: ['lesen'] });
    expect(situation.text).toBeUndefined();
    spy.mockRestore();
  });
});

describe('Arbeitsfläche: Prüfung der Teilgruppen nach Laden und Tausch (W3)', () => {
  const N08 = 'Biologie Klasse 7, Fotosynthese, 45 Minuten, Teilgruppe: 4 Lernende DaZ Niveau A2';

  it('ein geladenes Szenario zeigt übernommene Hilfen in der Vorschau, auch ohne neue Prüfung', () => {
    const arrangement = createChainPreset('konzeptaufbau', BUNDLE);
    const groups = [
      { id: 'regel', label: 'Regelgruppe', profile: '', focus: 'regel', active: true },
      { id: 'daz', label: 'DaZ', profile: '', focus: 'custom', active: true, personaId: 'daz' }
    ];
    const hilfe = {
      id: 'hilfe-step-0-daz',
      stepKey: 'step-0',
      groupId: 'daz',
      title: 'Hilfe für DaZ: Wortliste mit Bildern',
      materialType: 'hilfe',
      content: '# Hilfe für DaZ\n\nPhase: 1 · X\n\n- **Wortliste mit Bildern**\n  Wann die Hilfe entfällt: später',
      createdAt: '2026-01-01T00:00:00Z'
    };
    window.localStorage.setItem(
      SAVED_SCENARIOS_KEY,
      JSON.stringify([
        { id: 'sc_h', savedAt: '2026-01-01T00:00:00Z', title: 'Mit Hilfe', fach: 'Physik', thema: 'Dichte', hinweise: '', arrangement, groups, aiDiffByStep: {}, oerByStep: {}, generatedMaterials: [hilfe], elaboration: null }
      ])
    );
    renderPlanner();
    fireEvent.click(screen.getByRole('button', { name: /Gespeichert \(1\)/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Laden' }));
    // Noch nicht neu geprüft …
    fireEvent.click(station(5));
    expect(screen.getByText(/gibt es noch keine aktuelle Prüfung/)).toBeTruthy();
    // … und doch steht die übernommene Hilfe im Plan (Spalte der Teilgruppe) und als Anlage.
    const plan = screen.getByRole('table', { name: 'Wer macht was in welcher Phase' });
    expect(within(plan).getByText('Hilfe: Wortliste mit Bildern')).toBeTruthy();
    const anlagen = screen.getByRole('list', { name: 'Anlagen' });
    expect(within(anlagen).getByText('Hilfe für DaZ: Wortliste mit Bildern')).toBeTruthy();
    expect(anlagen.textContent).toContain('für DaZ');
  });

  it('nach „Methode tauschen“ prüft der Baukasten die Teilgruppen gleich neu', async () => {
    renderPlanner();
    propose(N08);
    // Im Schritt Teilgruppen kommen die Vorschläge von selbst.
    zuSchritt(3);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Erneut prüfen' })).toBeTruthy());
    zuSchritt(2);
    fireEvent.click(screen.getByRole('button', { name: 'Methode tauschen' }));
    const einsetzen = screen.getAllByRole('button', { name: / einsetzen$/ });
    fireEvent.click(einsetzen[0]);
    expect(screen.getByText(/ eingesetzt, \d+ Minuten\./)).toBeTruthy();
    // Ohne den Schritt Teilgruppen zu öffnen: der Plan im Szenario beruht auf einer aktuellen Prüfung.
    zuSchritt(5);
    await waitFor(() => expect(screen.queryByText(/gibt es noch keine aktuelle Prüfung/)).toBeNull());
  });
});

describe('Hinweiszeile: Live-Prüfung auf- und zuklappen (Kleinigkeit 7)', () => {
  it('bei Fehlern zunächst offen; der Knopf klappt wirklich zu und wieder auf', () => {
    const arrangement = createChainPreset('konzeptaufbau', BUNDLE) as unknown as { ablauf: { haupt: { teile: unknown[] } } };
    // Nur die erste Phase: die Kette ist nicht gedeckt, ein Fehler der Live-Prüfung (R-04).
    arrangement.ablauf.haupt.teile = arrangement.ablauf.haupt.teile.slice(0, 1);
    window.localStorage.setItem(
      SAVED_SCENARIOS_KEY,
      JSON.stringify([{ id: 'sc_f', savedAt: '2026-01-01T00:00:00Z', title: 'Fehler', fach: 'Physik', thema: 'Dichte', hinweise: '', arrangement, groups: [], aiDiffByStep: {}, oerByStep: {}, elaboration: null }])
    );
    renderPlanner();
    fireEvent.click(screen.getByRole('button', { name: /Gespeichert \(1\)/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Laden' }));
    const knopf = screen.getByRole('button', { name: /✕ \d+ zu prüfen/ });
    expect(knopf.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/^Live-Prüfung/)).toBeTruthy();
    fireEvent.click(knopf);
    expect(knopf.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText(/^Live-Prüfung/)).toBeNull();
    fireEvent.click(knopf);
    expect(knopf.getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById(knopf.getAttribute('aria-controls')!)).toBeTruthy();
  });
});

describe('Methode tauschen: Rückweg (Kleinigkeit 9)', () => {
  it('nach „Einsetzen“ nimmt „Tausch zurücknehmen“ den letzten Tausch zurück, bis zur nächsten Änderung', () => {
    renderPlanner();
    propose('Biologie Klasse 7, Fotosynthese, 45 Minuten');
    const erster = () => within(screen.getByRole('group', { name: 'Phasen für alle' })).getAllByRole('button')[0].getAttribute('aria-label');
    const vorher = erster();
    expect(screen.queryByRole('button', { name: 'Tausch zurücknehmen' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Methode tauschen' }));
    fireEvent.click(screen.getAllByRole('button', { name: / einsetzen$/ })[0]);
    expect(erster()).not.toBe(vorher);
    fireEvent.click(screen.getByRole('button', { name: 'Tausch zurücknehmen' }));
    expect(erster()).toBe(vorher);
    expect(screen.getByText(/^Tausch zurückgenommen:/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Tausch zurücknehmen' })).toBeNull();
  });
});

describe('Fünf Schritte: Vorhaben, Methoden, Teilgruppen, Material, Szenario (Runde 3)', () => {
  it('die Schrittleiste hat fünf Stationen; Teilgruppen, Material und Szenario sind gesperrt, bis ein Ablauf steht', () => {
    renderPlanner();
    const namen = within(screen.getByRole('navigation', { name: 'Planungsschritte' }))
      .getAllByRole('button')
      .map((b) => b.textContent || '');
    expect(namen).toHaveLength(5);
    ['Vorhaben', 'Methoden', 'Teilgruppen', 'Material', 'Szenario'].forEach((n, i) => expect(namen[i]).toContain(n));
    for (const n of [3, 4, 5] as const) expect(station(n).disabled).toBe(true);
    expect(screen.queryByRole('button', { name: 'Weiter zu Methoden' })).toBeNull();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    for (const n of [1, 2, 3, 4, 5] as const) expect(station(n).disabled).toBe(false);
    zuSchritt(1);
    fireEvent.click(screen.getByRole('button', { name: 'Weiter zu Methoden' }));
    expect(station(2).getAttribute('aria-current')).toBe('step');
  });

  it('führt mit „Weiter zu …“ und „Zurück“ durch alle Schritte', () => {
    renderPlanner();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    fireEvent.click(screen.getByRole('button', { name: 'Weiter zu Teilgruppen' }));
    expect(station(3).getAttribute('aria-current')).toBe('step');
    fireEvent.click(screen.getByRole('button', { name: 'Ohne Teilgruppen weiter' }));
    expect(station(4).getAttribute('aria-current')).toBe('step');
    fireEvent.click(screen.getByRole('button', { name: 'Weiter zum Szenario' }));
    expect(station(5).getAttribute('aria-current')).toBe('step');
    fireEvent.click(screen.getByRole('button', { name: 'Zurück' }));
    expect(station(4).getAttribute('aria-current')).toBe('step');
    fireEvent.click(screen.getByRole('button', { name: 'Zurück' }));
    expect(station(3).getAttribute('aria-current')).toBe('step');
  });

  it('Material: je Phase eine Zeile; die Suche erscheint daneben für die gewählte Phase, eigene Quellen stehen bei ihrer Phase und als Anlage im Szenario', () => {
    renderPlanner();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    zuSchritt(4);
    const liste = screen.getByRole('list', { name: 'Material je Phase' });
    const zeilen = within(liste).getAllByRole('listitem').filter((li) => li.classList.contains('bk-mat-zeile'));
    expect(zeilen.length).toBeGreaterThan(1);
    expect(within(zeilen[0]).getByText('Noch kein Material.')).toBeTruthy();
    const methode = within(zeilen[0]).getByRole('heading', { level: 3 }).textContent!;
    // Beim Betreten ist die erste Phase gewählt; die Tafel ist sofort bedienbar.
    expect(within(zeilen[0]).getByRole('button', { name: new RegExp(`^Phase .* wählen: `) }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('heading', { name: new RegExp(`^Freies Material für ${methode.replace(/[()]/g, '.')} · Phase`) })).toBeTruthy();
    const wege = within(screen.getByRole('group', { name: 'Wie du Material zuordnest' }));
    fireEvent.click(within(zeilen[1]).getByRole('button', { name: /^Phase .* wählen: / }));
    fireEvent.click(wege.getByRole('button', { name: /Selbst erstellen/ }));
    expect(wege.getByRole('button', { name: /Selbst erstellen/ }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('heading', { name: /^Eigenes Material für / })).toBeTruthy();
    fireEvent.click(within(zeilen[0]).getByRole('button', { name: /^Phase .* wählen: / }));
    fireEvent.click(wege.getByRole('button', { name: /Bei WirLernenOnline suchen/ }));
    expect(screen.getByRole('heading', { name: new RegExp(`^Freies Material für ${methode.replace(/[()]/g, '.')} · Phase`) })).toBeTruthy();
    fireEvent.click(screen.getByText(/^Filter und eigener Link/));
    fireEvent.click(screen.getByRole('button', { name: '+ Eigenen OER-Link ergänzen' }));
    fireEvent.change(screen.getByLabelText('Titel', { exact: true }), { target: { value: 'Brüche addieren (Erklärvideo)' } });
    fireEvent.change(screen.getByLabelText('Direkt-URL (wwwurl)'), { target: { value: 'https://example.org/brueche' } });
    fireEvent.click(screen.getByRole('button', { name: '+ An gewählte Phase anhängen' }));
    const zeile = within(screen.getByRole('list', { name: 'Material je Phase' })).getAllByRole('listitem').find((li) => li.classList.contains('bk-mat-zeile'))!;
    expect(within(zeile).getByRole('link', { name: 'Brüche addieren (Erklärvideo)' }).getAttribute('href')).toBe('https://example.org/brueche');
    expect(within(zeile).getByText(/Eigene Quelle/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Weiter zum Szenario' }));
    const anlagen = screen.getByRole('list', { name: 'Anlagen' });
    expect(within(anlagen).getByText('Brüche addieren (Erklärvideo)')).toBeTruthy();
    const plan = screen.getByRole('table', { name: 'Wer macht was in welcher Phase' });
    expect(within(plan).getByRole('link', { name: 'Anlage 1' }).getAttribute('href')).toBe('#bk-anlage-1');
    // Entfernen im Schritt Material nimmt die Anlage wieder heraus.
    zuSchritt(4);
    fireEvent.click(screen.getByRole('button', { name: 'Brüche addieren (Erklärvideo) entfernen' }));
    zuSchritt(5);
    expect(screen.queryByRole('list', { name: 'Anlagen' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Material ordnest du im Schritt Material zu' })).toBeTruthy();
  });

  it('Szenario ohne Teilgruppen: Plan mit Zeit, Phase und Methode, Lehrkraft, Lerngruppe und Womit', () => {
    renderPlanner();
    propose('Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende');
    zuSchritt(5);
    const plan = screen.getByRole('table', { name: 'Wer macht was in welcher Phase' });
    const koepfe = within(plan).getAllByRole('columnheader').map((th) => th.textContent);
    expect(koepfe[0]).toBe('Zeit');
    expect(koepfe[1]).toBe('Phase und Methode');
    expect(koepfe.filter((k) => / \(alle\)$/.test(k || ''))).toHaveLength(1);
    expect(koepfe.at(-1)).toBe('Womit');
    expect(within(plan).getAllByRole('rowheader').length).toBeGreaterThan(1);
    expect(screen.getByText(/Alle arbeiten gleich/)).toBeTruthy();
  });
});
