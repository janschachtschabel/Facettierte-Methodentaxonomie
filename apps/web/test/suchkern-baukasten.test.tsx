/**
 * Baukasten nach FMT 3.0 (D8): Komponenten der drei Schritte im Lade-, Fehler-, Rückfrage- und Ergebnisfall, der
 * Abruf der Suche (gleiche Antwort wie die API) und die Einbindung in die Baukasten-Seite (Sprung zum Feld).
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { suchkern } from '@fmt/core';
import { SuchdatenProvider } from '../src/data/SuchdatenContext.js';
import {
  ABLAUF_TITEL,
  DIFF_GRENZE,
  SuchkernAblaufHinweis,
  SuchkernBaukastenPruefung,
  SuchkernDatenschutz,
  SuchkernKlassenEtikett,
  SuchkernSchritt1,
  SuchkernTeilgruppen,
  type SuchkernSchritt1Werte
} from '../src/components/suchkern/Baukasten3.js';
import { SUCHE_URL, frageSuche, useSuchkernSuche, type SucheZustand } from '../src/components/suchkern/baukastenSuche.js';
import { abbildungSuchkern, FELD, SPRUNGZIEL, type SuchkernAbbildung } from '../src/planner/suchkernEingabe.js';
import { SUCHKERN } from './katalogMock.js';
import { AUFRUFE, PLANNER_CATALOG, abrufWieApi, antwortFuer, teilgruppenBeispiel } from './suchkernBaukasten.fixtures.js';

/** Öffnet auf der Seite „Binnendifferenzierungsmatrix“ den Aufklapper der bisherigen Funktion (Szenario prüfen). */
const oeffneSzenarioPruefung = () => fireEvent.click(screen.getByText('Szenario prüfen (bisherige Funktion)'));


vi.mock('../src/data/CatalogContext.js', async () => {
  const { PLANNER_CATALOG: C } = await import('./suchkernBaukasten.fixtures.js');
  return { useCatalog: () => C };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
  window.localStorage.clear();
});

const UI = SUCHKERN.uiTexte;
const AKTIONEN = new Map(SUCHKERN.vokabulare.find((v) => v.id === 'actions')!.terms.map((t) => [t.id, t.pref_label_de]));
const abbildung = (angaben: Parameters<typeof abbildungSuchkern>[0]) => abbildungSuchkern(angaben, { aktionen: AKTIONEN });

const mitDaten = (ui: React.ReactNode, initial: suchkern.SuchkernBundle | undefined = SUCHKERN) =>
  render(
    <SuchdatenProvider initial={initial}>
      <MemoryRouter>{ui}</MemoryRouter>
    </SuchdatenProvider>
  );

/* ---------------------------------------------------------------- Abruf */

describe('Abruf der Methodensuche', () => {
  it('fragt POST /api/search?modus=streng mit der Eingabe und gibt die Antwort der API unverändert weiter', async () => {
    AUFRUFE.length = 0;
    const a = abbildung({ handlung: 'act.explain', klassengroesse: 26, zeitMin: 15 });
    const z = await frageSuche(a.eingabe, abrufWieApi);
    expect(SUCHE_URL).toBe('/api/search?modus=streng&vorlaeufig=1');
    expect(AUFRUFE).toEqual([{ url: SUCHE_URL, body: a.eingabe }]);
    expect(z.art).toBe('liste');
    expect(z.art === 'liste' && z.antwort).toEqual(JSON.parse(JSON.stringify(antwortFuer({ handlung: 'act.explain', anzahl: 26, zeit: 15 }))));
  });

  it('ohne Angabe wird nicht gefragt; ohne Lernhandlung kommt die Rückfrage der Suche', async () => {
    AUFRUFE.length = 0;
    expect(await frageSuche(abbildung({}).eingabe, abrufWieApi)).toEqual({ art: 'leer' });
    expect(AUFRUFE).toEqual([]);
    const z = await frageSuche(abbildung({ klassengroesse: 26 }).eingabe, abrufWieApi);
    expect(z.art).toBe('rueckfrage');
    expect(z.art === 'rueckfrage' && z.frage).toBe(UI.rueckfragen.actions);
  });

  it('Eingabefehler (422) mit Meldung und Kategorie; andere Fehler als Fehler', async () => {
    const z = await frageSuche({ id: 'baukasten', angaben: { handlung: 'act.explain', zeit: 0 } }, abrufWieApi);
    expect(z).toEqual({ art: 'eingabefehler', meldung: expect.stringContaining('zeit'), kategorie: 'zeit' });
    const kaputt = await frageSuche({ id: 'x', angaben: { anzahl: 3 } }, async () => ({ ok: false, status: 500, json: async () => ({ fehler: 'Interner Fehler.' }) }));
    expect(kaputt).toEqual({ art: 'fehler', meldung: 'HTTP 500' });
    const netz = await frageSuche({ id: 'x', angaben: { anzahl: 3 } }, async () => {
      throw new TypeError('Failed to fetch');
    });
    expect(netz).toEqual({ art: 'fehler', meldung: 'Failed to fetch' });
  });

  it('der Hook sucht nur, solange er aktiv ist, und zeigt erst „lädt“, dann das Ergebnis', async () => {
    const e = abbildung({ handlung: 'act.explain', klassengroesse: 26 }).eingabe;
    const { result, rerender } = renderHook(({ aktiv }) => useSuchkernSuche(e, aktiv, abrufWieApi, 0), { initialProps: { aktiv: false } });
    expect(result.current.art).toBe('aus');
    rerender({ aktiv: true });
    expect(result.current.art).toBe('laedt');
    await waitFor(() => expect(result.current.art).toBe('liste'));
  });
});

/* ---------------------------------------------------------------- Schritt 1 */

function Schritt1Probe({ start }: { start?: Partial<SuchkernSchritt1Werte> }) {
  const [w, setW] = useState<SuchkernSchritt1Werte>({ handlung: '', handlung2: '', pruef: {}, ...start });
  const a = abbildung({ handlung: w.handlung, handlung2: w.handlung2, pruef: w.pruef, sonstige: [{ feld: 'Thema', wert: 'Brüche' }] });
  return <SuchkernSchritt1 werte={w} onChange={setW} abbildung={a} />;
}

describe('Schritt 1: Lernhandlung', () => {
  it('ohne 3.0-Daten (noch nicht geladen) erscheint das Feld nicht', () => {
    render(
      <SuchdatenProvider fetcher={() => new Promise(() => {})}>
        <Schritt1Probe />
      </SuchdatenProvider>
    );
    expect(screen.queryByLabelText('Lernhandlung')).toBeNull();
  });

  it('nichts vorausgewählt; alle Lernhandlungen des Vokabulars mit Klartext; die zweite erst nach der ersten', () => {
    mitDaten(<Schritt1Probe />);
    const h = screen.getByLabelText('Lernhandlung') as HTMLSelectElement;
    expect(h.value).toBe('');
    expect(h.id).toBe(FELD.handlung);
    const optionen = within(h).getAllByRole('option').map((o) => o.textContent);
    expect(optionen).toEqual(['nicht angegeben', ...AKTIONEN.values()]);
    expect((screen.getByLabelText('Zweite Lernhandlung (freiwillig)') as HTMLSelectElement).disabled).toBe(true);
    expect(screen.getByText(/noch keine Angabe/)).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Was sollen die Lernenden selbst tun?' })).toBeTruthy();
  });

  it('die gewählte Lernhandlung geht mit Definition in die Prüfung ein; nicht Übertragbares ist sichtbar', () => {
    mitDaten(<Schritt1Probe />);
    fireEvent.change(screen.getByLabelText('Lernhandlung'), { target: { value: 'act.explain' } });
    expect(screen.getByText(/Lernhandlung: Erklären/)).toBeTruthy();
    expect(screen.getByText(SUCHKERN.vokabulare.find((v) => v.id === 'actions')!.terms.find((t) => t.id === 'act.explain')!.definition_de)).toBeTruthy();
    const zweite = screen.getByLabelText('Zweite Lernhandlung (freiwillig)') as HTMLSelectElement;
    expect(zweite.disabled).toBe(false);
    expect(within(zweite).queryByRole('option', { name: 'Erklären' })).toBeNull();
    const nicht = screen.getByRole('list', { name: 'Nicht Teil der Prüfung' });
    expect(nicht.textContent).toContain('Thema');
    expect(nicht.textContent).toContain('nicht Teil der Prüfung');
  });

  it('weitere Prüfangaben: Klassenstufe und Geräte je Person', () => {
    mitDaten(<Schritt1Probe />);
    fireEvent.change(screen.getByLabelText('Klassenstufe oder Bildungsbereich'), { target: { value: 'sek1-7' } });
    fireEvent.click(screen.getByLabelText('ein Gerät je Person'));
    const eingang = screen.getByText(/Klassenstufe: Sekundarstufe I, Klasse 7/);
    expect(eingang.textContent).toContain('Geräte für die Lernenden: ein Gerät je Person');
    expect((screen.getByLabelText('Geräte für die Lernenden (Anzahl)') as HTMLInputElement).disabled).toBe(true);
  });

  it('Datenschutzhinweis am Freitextfeld wörtlich aus den Oberflächentexten', () => {
    mitDaten(<SuchkernDatenschutz />);
    expect(screen.getByText(UI.datenschutz.hinweis_freitext as string)).toBeTruthy();
  });
});

/* ---------------------------------------------------------------- Schritt 2 */

const GEPLANT = [
  { methodId: 'tps', methodName: 'Think-Pair-Share', orderLabel: '1' },
  { methodId: 'gibt-es-nicht', methodName: 'Erfundene Methode', orderLabel: '2' }
];

function pruefung(zustand: SucheZustand, a: SuchkernAbbildung = abbildung({ handlung: 'act.explain', klassengroesse: 26, zeitMin: 15 })) {
  const onSprung = vi.fn();
  mitDaten(<SuchkernBaukastenPruefung zustand={zustand} abbildung={a} geplant={GEPLANT} onSprung={onSprung} />);
  return onSprung;
}

describe('Schritt 2: Prüfung', () => {
  it('Ladefall: Hinweis, keine Liste; Zusagegrenzen stehen trotzdem da', () => {
    pruefung({ art: 'laedt' });
    expect(screen.getByRole('status').textContent).toMatch(/prüft/);
    expect(screen.queryAllByRole('article')).toEqual([]);
    for (const t of Object.values(UI.zusagegrenzen)) expect(screen.getByText(t)).toBeTruthy();
  });

  it('Fehlerfall: Meldung, der Ablauf bleibt ungeprüft', () => {
    pruefung({ art: 'fehler', meldung: 'HTTP 500' });
    expect(screen.getByRole('alert').textContent).toMatch(/nicht erreichbar \(HTTP 500\).*ungeprüfte Ablaufvorlage/);
  });

  it('Eingabefehler: Meldung des Vertrags und Sprung zum Feld', () => {
    const onSprung = pruefung({ art: 'eingabefehler', meldung: 'baukasten: zeit 0 kleiner als Minimum 1', kategorie: 'zeit' });
    expect(screen.getByRole('alert').textContent).toContain('zeit 0 kleiner als Minimum 1');
    fireEvent.click(screen.getByRole('button', { name: 'Zum Feld in Schritt 1' }));
    expect(onSprung).toHaveBeenCalledWith(FELD.zeit);
  });

  it('Rückfragefall: die Rückfrage der Suche, keine erfundene Liste, Sprung zur Lernhandlung', () => {
    const antwort = antwortFuer({ anzahl: 26 });
    expect(antwort.ergebnis).toBe('rueckfrage');
    const onSprung = pruefung({ art: 'rueckfrage', frage: (antwort as suchkern.SuchkernRueckfrage).frage, antwort: antwort as suchkern.SuchkernRueckfrage }, abbildung({ klassengroesse: 26 }));
    expect(screen.getByText(UI.rueckfragen.actions)).toBeTruthy();
    expect(screen.queryAllByRole('article')).toEqual([]);
    expect(screen.queryByText(/Methoden geprüft/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Lernhandlung in Schritt 1 angeben' }));
    expect(onSprung).toHaveBeenCalledWith(FELD.handlung);
  });

  it('ohne jede Angabe steht dieselbe Rückfrage (die Suche wird nicht gefragt)', () => {
    pruefung({ art: 'leer' }, abbildung({}));
    expect(screen.getByText(UI.rueckfragen.actions)).toBeTruthy();
  });

  it('Ergebnisfall: Klassen mit Labels, offene Punkte, nächste Rückfrage mit Sprung, Methoden der Ablaufvorlage', () => {
    const antwort = antwortFuer({ handlung: 'act.explain', anzahl: 26, zeit: 15 }) as suchkern.SuchkernListe;
    const onSprung = pruefung({ art: 'liste', antwort });
    expect(screen.getByText(new RegExp(`${antwort.liste.length} Methoden geprüft`))).toBeTruthy();
    // Nächste Rückfrage wörtlich, mit Sprung zum Feld in Schritt 1.
    const nf = antwort.naechste_frage!;
    expect(screen.getByLabelText('Nächste Rückfrage').textContent).toContain(nf.frage);
    fireEvent.click(within(screen.getByLabelText('Nächste Rückfrage')).getByRole('button', { name: 'In Schritt 1 angeben' }));
    expect(onSprung).toHaveBeenCalledWith(SPRUNGZIEL[nf.merkmal]);
    // Geplante Methode: Klasse und Erklärung aus ui_texte, offene Punkte mit der Angabe der Lehrkraft.
    const tps = screen.getByRole('article', { name: 'Think-Pair-Share' });
    const e = antwort.liste.find((x) => x.variant_id === 'tps')!;
    expect(within(tps).getByText(UI.klassen[e.klasse].label)).toBeTruthy();
    expect(tps.textContent).toContain(UI.klassen[e.klasse].erklaerung);
    expect(tps.textContent).toContain('Noch offen: Lernhandlung (Ihre Angabe: Erklären; die Katalogangabe der Methode ist ungeprüft oder fehlt)');
    expect(tps.textContent).toContain(UI.datengrundlage.ungeprüft);
    // Eine geplante Methode ohne Variante: ausdrücklich nicht in der Suche.
    expect(screen.getByText(/nicht in der Methodensuche/)).toBeTruthy();
    // Die übrigen Methoden in der Rangfolge der Suche, schrittweise.
    const vorher = document.querySelectorAll('details.suchkern-bk-eintrag').length;
    expect(vorher).toBe(10);
    fireEvent.click(screen.getByRole('button', { name: /^Weitere 10 von/ }));
    expect(document.querySelectorAll('details.suchkern-bk-eintrag').length).toBe(20);
    // Zusagegrenzen wörtlich.
    for (const t of Object.values(antwort.zusagegrenzen)) expect(screen.getByText(t)).toBeTruthy();
  });

  it('Suche 3.2.8: Platz und Gleichstand, „noch nicht sicher“ als Rückfrage, Verwendung der Angaben eingeklappt', () => {
    const angaben = { handlung: 'act.recall', anzahl: 20, netz: true, zweck: 'wiederholen' };
    const antwort = antwortFuer(angaben, undefined, { netz: 'rueckfrage' }) as unknown as suchkern.SuchkernAntwort32 & suchkern.SuchkernListe;
    const onSprung = pruefung({ art: 'liste', antwort }, abbildung({ handlung: 'act.recall', klassengroesse: 20, pruef: { netz: 'ja', zweck: 'wiederholen', unsicher: ['netz'] } }));
    // Jeder Eintrag nennt seinen Platz; gleichauf liegende teilen ihn.
    const plaetze = [...document.querySelectorAll('[data-platz]')].map((x) => Number(x.getAttribute('data-platz')));
    expect(plaetze.length).toBeGreaterThan(0);
    expect(plaetze.every((p) => p >= 1)).toBe(true);
    const g = document.querySelector('[data-suchkern-gleichstand]');
    if (antwort.hinweis_gleichstand) expect(g?.textContent).toContain(antwort.hinweis_gleichstand);
    else expect(g).toBeNull();
    // Rückfrage der Schicht 3.2: das Feld der Lehrkraft im Klartext, mit Sprung.
    const unsicher = screen.getByLabelText('Noch nicht sicher');
    expect(unsicher.textContent).toContain('Internetzugang');
    fireEvent.click(within(unsicher).getByRole('button', { name: 'In Schritt 1 klären' }));
    expect(onSprung).toHaveBeenCalledWith(SPRUNGZIEL.netz);
    // Quittung eingeklappt, je Angabe die Wirkung.
    const q = screen.getByText(/^So hat die Suche deine Angaben verwendet/).closest('details')!;
    expect(q.open).toBe(false);
    expect(q.textContent).toContain('Rückfrage: noch offen, nicht geprüft');
    expect(q.textContent).toContain('Rangfolge nach Zweck der Einheit');
  });

  it('eine fehlende Angabe erscheint als Rückfrage mit Sprung; verletzte Bedingungen vorläufig mit Zahl', () => {
    const antwort = antwortFuer({ handlung: 'act.explain', anzahl: 200, zeit: 3 }) as suchkern.SuchkernListe;
    const onSprung = pruefung({ art: 'liste', antwort }, abbildung({ handlung: 'act.explain', klassengroesse: 200, zeitMin: 3 }));
    const tps = screen.getByRole('article', { name: 'Think-Pair-Share' });
    const e = antwort.liste.find((x) => x.variant_id === 'tps')!;
    expect(Number(e.rang.vorlaeufig_verletzte_pflichten)).toBeGreaterThan(0);
    // Vorschlag 2 (Musterszenarien 2026-12-03): die verletzten Bedingungen stehen mit Namen da, nicht nur als Zahl.
    const namen = antwort.vorlaeufig_verletzt?.[e.variant_id] ?? [];
    expect(namen.length).toBeGreaterThan(0);
    expect(tps.textContent).toMatch(/Vorläufig nicht erfüllt \(Katalogangaben ungeprüft\): \S/);
    expect(tps.textContent).not.toMatch(/Welche, nennt die Suche erst/);
    const raum = within(tps).queryByText(UI.rueckfragen.resource_capabilities);
    if (raum) {
      fireEvent.click(within(raum.closest('li')!).getByRole('button', { name: 'Angeben' }));
      expect(onSprung).toHaveBeenCalledWith(FELD.raum);
    }
  });

  it('Etikett der geplanten Methode und Hinweis „Ablaufvorlage, ungeprüft“', () => {
    const antwort = antwortFuer({ handlung: 'act.explain', anzahl: 26 }) as suchkern.SuchkernListe;
    mitDaten(
      <>
        <SuchkernAblaufHinweis />
        <SuchkernKlassenEtikett zustand={{ art: 'liste', antwort }} kennung="tps" />
        <SuchkernKlassenEtikett zustand={{ art: 'rueckfrage', frage: 'x', antwort: antwortFuer({ anzahl: 3 }) as suchkern.SuchkernRueckfrage }} kennung="tps" />
      </>
    );
    expect(screen.getByRole('note').textContent).toBe(`${ABLAUF_TITEL}. ${UI.zusagegrenzen.plan}`);
    expect(ABLAUF_TITEL).toBe('Ablaufvorlage, ungeprüft');
    const klasse = antwort.liste.find((x) => x.variant_id === 'tps')!.klasse;
    expect(screen.getByText(`Prüfung: ${UI.klassen[klasse].label}`).getAttribute('title')).toBe(UI.klassen[klasse].erklaerung);
    expect(screen.getByText('Prüfung: Lernhandlung fehlt')).toBeTruthy();
  });

  it('3.0-Daten fehlen (Fehler beim Laden): Meldung statt Prüfung', async () => {
    render(
      <SuchdatenProvider fetcher={async () => ({ ok: false, status: 503, json: async () => ({}) })}>
        <MemoryRouter>
          <SuchkernBaukastenPruefung zustand={{ art: 'laedt' }} abbildung={abbildung({})} geplant={[]} onSprung={() => {}} />
        </MemoryRouter>
      </SuchdatenProvider>
    );
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Prüfdaten konnten nicht geladen werden \(HTTP 503\)/));
  });
});

/* ---------------------------------------------------------------- Schritt 3 */

describe('Schritt 3: Anpassungen nach FMT 3.0', () => {
  it('drei Befunde je Teilgruppe, Anpassungen in der Reihenfolge E50; die Regelgruppe wird nicht geprüft', () => {
    const p = teilgruppenBeispiel(['act.explain']);
    expect(p.teilgruppen.map((t) => t.groupId).sort()).toEqual(['bewegung', 'vorwissen']);
    mitDaten(<SuchkernTeilgruppen pruefung={p} phaseLabel={() => '1 · Gruppenpuzzle'} />);
    const karte = screen.getByRole('article', { name: 'Kann sich nicht frei bewegen, 1 · Gruppenpuzzle' });
    expect(within(karte).getByLabelText('Bedarf gedeckt?')).toBeTruthy();
    expect(within(karte).getByLabelText('Zielwirkung')).toBeTruthy();
    expect(within(karte).getByLabelText('Ressourcenkonflikte')).toBeTruthy();
    const t = p.teilgruppen.find((x) => x.groupId === 'bewegung')!;
    expect(t.status).toBe('geprueft');
    // Texte des Adapters: Stand, Bedarfe, Hinweise.
    expect(karte.textContent).toContain(t.anzeige!.stand);
    for (const b of t.anzeige!.bedarfe) expect(karte.textContent).toContain(b.texte[0]);
    // E50: Zugang und Unterstützung vor dem Methodenwechsel. Sachfremde Hilfen sind keine Anpassungen, sondern Hinweise.
    const arten = [...within(karte).getByLabelText('Zielwirkung').querySelectorAll('.suchkern-bk-art')].map((x) => x.textContent);
    expect(arten.length).toBeGreaterThan(0);
    const rang = (a: string | null) => ['Zugang', 'Unterstützung', 'Rolle', 'Methodenwechsel'].indexOf(a!);
    expect(arten.map(rang)).toEqual([...arten.map(rang)].sort((a, b) => a - b));
    expect(within(karte).getByLabelText('Zielwirkung').textContent).toMatch(/Zielwirkung (erhalten|verändert|unbekannt)/);
    expect(screen.getByText(/Zugang → Unterstützung → Rolle → Methodenwechsel/)).toBeTruthy();
    // Teilgruppe ohne prüfbaren Bedarf: Text des Adapters.
    const vw = screen.getByRole('article', { name: 'Geringes Vorwissen, 1 · Gruppenpuzzle' });
    expect(vw.textContent).toContain(suchkern.ADAPTER_TEXTE.ausserhalb);
    // Nie „Anpassung geprüft“, solange kein Beleg geprüft ist.
    expect(document.body.textContent).not.toContain('Anpassung geprüft.');
  });

  it('ohne Lernhandlung aus Schritt 1 bleibt die Zielwirkung unbekannt, mit der Rückfrage', () => {
    const p = teilgruppenBeispiel([]);
    mitDaten(<SuchkernTeilgruppen pruefung={p} phaseLabel={() => 'Phase 1'} />);
    const karte = screen.getByRole('article', { name: 'Kann sich nicht frei bewegen, Phase 1' });
    expect(karte.textContent).toContain(suchkern.ADAPTER_TEXTE.keineHandlung);
    expect(within(karte).getByLabelText('Zielwirkung').textContent).toContain('Zielwirkung unbekannt');
  });

  it('ohne Prüfung: Hinweis statt Befunde; Zusagegrenzen wörtlich', () => {
    mitDaten(<SuchkernTeilgruppen pruefung={null} phaseLabel={(k) => k} hinweis="Keine ausdrücklich genannte Teilgruppe." />);
    expect(screen.getByRole('status').textContent).toBe('Keine ausdrücklich genannte Teilgruppe.');
    expect(screen.getByText(UI.zusagegrenzen.teilgruppen)).toBeTruthy();
    expect(screen.getByText(UI.zusagegrenzen.lernwirksamkeit)).toBeTruthy();
  });

  it('die Zusagegrenze der Differenzierungsprüfung steht vollständig da (aufgeteilt an der erlaubten Wendung)', () => {
    expect(suchkern.ZUSAGEGRENZE).toBe(`Keine Aussage über Lernwirksamkeit und keine Eignung für einzelne Lernende. ${DIFF_GRENZE.replace('Keine Eignung für einzelne Lernende. ', '')}`);
  });
});

/* ---------------------------------------------------------------- Baukasten-Seite */

describe('Baukasten-Seite mit FMT 3.0', () => {
  const renderPlanner = async () => {
    const { PlannerPage } = await import('../src/pages/PlannerPage.js');
    vi.stubGlobal('fetch', (url: string, init: Parameters<typeof abrufWieApi>[1]) => abrufWieApi(url, init));
    return render(
      <SuchdatenProvider initial={SUCHKERN}>
        <MemoryRouter initialEntries={['/planer']}>
          <PlannerPage />
        </MemoryRouter>
      </SuchdatenProvider>
    );
  };
  const stepButton = (n: number) => within(screen.getByRole('navigation', { name: 'Planungsschritte' })).getAllByRole('button')[n - 1] as HTMLButtonElement;

  it('Schritt 1 ohne Vorauswahl, mit Datenschutzhinweis; Schritt 2 fragt nach der Lernhandlung und springt zurück', async () => {
    await renderPlanner();
    expect((screen.getByLabelText('Lernhandlung') as HTMLSelectElement).value).toBe('');
    expect(screen.getByText(UI.datenschutz.hinweis_freitext as string)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Unterrichtsvorhaben beschreiben'), { target: { value: 'Klasse 7 Englisch, 26 Lernende, 15 Minuten' } });
    fireEvent.click(stepButton(2));
    const bereich = await screen.findByRole('region', { name: 'Prüfung' });
    // Nur der Text ist angegeben: keine Angabe für den Vertrag, also die Rückfrage, ohne Liste.
    await waitFor(() => expect(within(bereich).getByText(UI.rueckfragen.actions)).toBeTruthy());
    expect(within(bereich).queryAllByRole('article')).toEqual([]);
    fireEvent.click(within(bereich).getByRole('button', { name: 'Lernhandlung in Schritt 1 angeben' }));
    await waitFor(() => expect(document.activeElement?.id).toBe(FELD.handlung));
  });

  it('mit Lernhandlung und Klassengröße: Liste der Suche; Rückfrage springt zum Feld in „Mehr Angaben“', async () => {
    await renderPlanner();
    fireEvent.change(screen.getByLabelText('Lernhandlung'), { target: { value: 'act.explain' } });
    const groesse = document.getElementById(FELD.klassengroesse) as HTMLInputElement;
    fireEvent.change(groesse, { target: { value: '26' } });
    fireEvent.click(stepButton(2));
    const bereich = await screen.findByRole('region', { name: 'Prüfung' });
    await waitFor(() => expect(within(bereich).getByText(/Methoden geprüft/)).toBeTruthy(), { timeout: 5000 });
    expect(bereich.textContent).toContain('Lernhandlung: Erklären');
    expect(bereich.textContent).toContain('Klassengröße: 26 Lernende');
    const nf = within(bereich).getByLabelText('Nächste Rückfrage');
    const ziel = within(nf).getByRole('button', { name: 'In Schritt 1 angeben' });
    fireEvent.click(ziel);
    await waitFor(() => expect(document.activeElement?.tagName).toMatch(/SELECT|INPUT/));
    const fokus = document.activeElement as HTMLElement;
    expect(fokus.closest('details')?.open ?? true).toBe(true);
  });

  it('Arbeitsfläche: höchstens eine Rückfrage; die Zahl aus dem Text geht gekennzeichnet in die Prüfung (Paket 7, M8)', async () => {
    await renderPlanner();
    fireEvent.change(screen.getByLabelText('Lernhandlung'), { target: { value: 'act.explain' } });
    fireEvent.change(screen.getByLabelText('Unterrichtsvorhaben beschreiben'), { target: { value: 'Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Ablauf vorschlagen/ })[0]);
    // M8 (Musterszenarien 2026-12-03): Teilnehmerzahl und Zeit aus dem Text gehen ohne Klick in die Prüfung, mit „aus deinem Text“.
    await waitFor(() => expect(document.body.textContent).toContain('26 Lernende (aus deinem Text)'), { timeout: 5000 });
    expect(screen.queryAllByRole('region', { name: 'Offene Rückfrage' }).length).toBeLessThanOrEqual(1);
    expect(screen.queryByRole('region', { name: 'Offene Rückfrage' })?.textContent ?? '').not.toContain(UI.rueckfragen.participants as string);
    // Das Feld selbst bleibt leer: übernommen wird nur für die Prüfung, gekennzeichnet.
    expect((screen.getByLabelText('Lernende gesamt') as HTMLInputElement).value).toBe('');
  });
});

/* ---------------------------------------------------------------- Differenzierungsseite */

describe('Differenzierungsseite mit FMT 3.0', () => {
  const renderDiff = async (eintrag: string) => {
    const { DifferentiationPage } = await import('../src/pages/DifferentiationPage.js');
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <MemoryRouter initialEntries={[eintrag]}>
          <DifferentiationPage />
        </MemoryRouter>
      </SuchdatenProvider>
    );
    if (!eintrag.includes('source=planner')) oeffneSzenarioPruefung();
    fireEvent.click(screen.getByRole('tab', { name: /Gesamtansicht/i }));
  };

  it('Teilgruppen aus dem Baukasten: Befunde je Phase, Lernhandlung aus Schritt 1', async () => {
    const { ACTIVE_PLANNER_DRAFT_KEY } = await import('../src/planner/scenarioStorage.js');
    window.sessionStorage.setItem(
      ACTIVE_PLANNER_DRAFT_KEY,
      JSON.stringify({
        updatedAt: new Date().toISOString(),
        title: 'Physik · Dichte',
        fach: 'Physik',
        thema: 'Dichte',
        scenarioText: 'Physik Klasse 7 Dichte',
        maxTechnik: '',
        ohneInternet: false,
        ohneKI: false,
        arrangement: {
          typ: 'Arrangement',
          name: 'Dichte',
          kontext: { bildungsstufe: 'sek1', zeitbudgetMin: 45 },
          ablauf: { typ: 'Sequenz', teile: [{ typ: 'Einsatz', baustein: 'gruppenpuzzle', dauerMin: 20 }] }
        },
        groups: [
          { id: 'regel', label: 'Regelgruppe', profile: '', focus: 'regel', active: true },
          { id: 'x', label: 'Gruppe X', profile: '', focus: 'custom', active: true, count: 2, ohneBewegung: true }
        ],
        suchkern: { handlungen: ['act.explain'], anzahl: 24 }
      })
    );
    await renderDiff('/differenzierung?source=planner');
    const bereich = screen.getByRole('region', { name: 'Prüfung der Anpassungen' });
    const karten = within(bereich).getAllByRole('article');
    expect(karten.length).toBeGreaterThan(0);
    expect(karten.every((k) => k.getAttribute('aria-label')?.startsWith('Gruppe X'))).toBe(true);
    expect(within(karten[0]).getByLabelText('Bedarf gedeckt?')).toBeTruthy();
    expect(within(karten[0]).getByLabelText('Zielwirkung')).toBeTruthy();
    expect(within(karten[0]).getByLabelText('Ressourcenkonflikte')).toBeTruthy();
    // Die Lernhandlung kam aus Schritt 1: keine Rückfrage danach.
    expect(bereich.textContent).not.toContain(suchkern.ADAPTER_TEXTE.keineHandlung);
  });

  it('Prüfung ist vorn: erster Reiter, offen beim Start, Stand je Teilgruppe im Kopf des Plans mit Sprung', async () => {
    const { DifferentiationPage, standJeTeilgruppe } = await import('../src/pages/DifferentiationPage.js');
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
          { id: 'x', label: 'Gruppe X', profile: '', focus: 'custom', active: true, count: 2, ohneBewegung: true, ohneSchrift: ['lesen'] },
          { id: 'y', label: 'Gruppe Y', profile: '', focus: 'custom', active: true, count: 3, ohneSchrift: ['schreiben'] }
        ],
        suchkern: { handlungen: ['act.explain'], anzahl: 24 }
      })
    );
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <MemoryRouter initialEntries={['/differenzierung?source=planner']}>
          <DifferentiationPage />
        </MemoryRouter>
      </SuchdatenProvider>
    );
    const reiter = screen.getAllByRole('tab');
    expect(reiter[0].textContent).toMatch(/^Prüfung/);
    expect(reiter[0].getAttribute('aria-selected')).toBe('true');
    const bereich = screen.getByRole('region', { name: 'Prüfung der Anpassungen' });
    const karten = within(bereich).getAllByRole('article');
    expect(karten.length).toBeGreaterThan(0);
    // Die übrigen Reiter bleiben
    for (const n of [/1\. Basis für alle/, /2\. Zielkonflikte/, /3\. Nach Teilgruppe/, /4\. Nach Phase/, /Gesamtansicht/]) expect(screen.getByRole('tab', { name: n })).toBeTruthy();

    const kurz = screen.getByRole('region', { name: 'Stand je Teilgruppe' });
    const zeilen = within(kurz).getAllByRole('listitem');
    // Je Teilgruppe eine Zeile, der Stand in den Worten der Karten
    const labels = [...new Set(karten.map((k) => k.getAttribute('aria-label')!.split(', ')[0]))];
    expect(zeilen.length).toBe(labels.length);
    for (const k of karten) {
      const wort = within(k).getAllByText(/./, { selector: '.suchkern-bk-eintrag-kopf .suchkern-bk-klasse' })[0].textContent!;
      const zeile = zeilen.find((z) => z.textContent!.startsWith(k.getAttribute('aria-label')!.split(', ')[0]))!;
      expect(zeile.textContent).toContain(wort);
    }
    // Zahl der Phasen je Stand summiert sich zur Zahl der Karten
    const n = zeilen.reduce((s, z) => s + [...z.textContent!.matchAll(/· (\d+) Phasen?/g)].reduce((t, m) => t + Number(m[1]), 0), 0);
    expect(n).toBe(karten.length);
    expect(typeof standJeTeilgruppe).toBe('function');

    // Sprung aus der Gesamtansicht und aus einem anderen Reiter
    fireEvent.click(screen.getByRole('tab', { name: /2\. Zielkonflikte/ }));
    expect(screen.queryByRole('region', { name: 'Prüfung der Anpassungen' })).toBeNull();
    fireEvent.click(within(zeilen[0]).getByRole('button', { name: /Befunde ansehen/ }));
    expect(screen.getAllByRole('tab')[0].getAttribute('aria-selected')).toBe('true');
    const ziel = document.activeElement as HTMLElement;
    expect(ziel.tagName).toBe('ARTICLE');
    expect(ziel.getAttribute('aria-label')!.startsWith(labels[0])).toBe(true);
    window.sessionStorage.clear();
  });

  it('Beispiel ohne geplante Methoden: der Kopf nennt die Teilgruppen als noch nicht geprüft und warum', async () => {
    const { DifferentiationPage, OHNE_PLAN_3 } = await import('../src/pages/DifferentiationPage.js');
    render(
      <SuchdatenProvider initial={SUCHKERN}>
        <MemoryRouter initialEntries={['/differenzierung']}>
          <DifferentiationPage />
        </MemoryRouter>
      </SuchdatenProvider>
    );
    oeffneSzenarioPruefung();
    expect(screen.getAllByRole('tab')[0].getAttribute('aria-selected')).toBe('true');
    const kurz = screen.getByRole('region', { name: 'Stand je Teilgruppe' });
    expect(kurz.textContent).toContain('Noch keine Prüfung');
    expect(kurz.textContent).toContain(OHNE_PLAN_3);
    expect(kurz.textContent).toMatch(/DaZ/);
    expect(within(kurz).getByRole('button', { name: 'Ablauf im Baukasten planen' })).toBeTruthy();
  });

  it('nur die Standardgruppen der App: Hinweis statt Prüfung', async () => {
    const { STANDARDGRUPPEN_3 } = await import('../src/pages/DifferentiationPage.js');
    await renderDiff('/differenzierung');
    fireEvent.change(document.getElementById('diff-scenario-input')!, { target: { value: 'Mathematik Klasse 7, Gruppenpuzzle zu Brüchen' } });
    fireEvent.change(document.getElementById('diff-groups-input')!, { target: { value: '' } });
    const bereich = await screen.findByRole('region', { name: 'Prüfung der Anpassungen' });
    expect(within(bereich).getByRole('status').textContent).toBe(STANDARDGRUPPEN_3);
    expect(within(bereich).queryAllByRole('article')).toEqual([]);
  });
});
