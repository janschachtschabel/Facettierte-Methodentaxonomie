import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  ApiMcpPage,
  FMT3_BEISPIEL_ANFRAGE,
  FMT3_BEISPIEL_ANTWORT,
  FMT3_BEISPIEL_FEHLER,
  FMT3_RUECKFRAGE_HANDLUNG
} from '../src/pages/ApiMcpPage.js';
import { verboteneWendungen } from '../src/components/fmt3/systematik/daten.js';
import { FMT3, ROOT } from './fmt3-hilfe.js';

// Die Seite braucht vom alten Katalog nur Zahlen und Meta; ohne Bündel zeigt sie ihre Ersatztexte.
vi.mock('../src/data/CatalogContext.js', () => ({ useCatalog: () => ({ bundle: null, meta: null, setLlmSettingsOpen: () => {} }) }));

afterEach(cleanup);

const beispiel = (datei: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'fmt3', 'beispiele', datei), 'utf8'));

const zeige = () =>
  render(
    <MemoryRouter>
      <ApiMcpPage />
    </MemoryRouter>
  );

const teilFmt3 = () => screen.getByRole('heading', { name: 'FMT 3.0', level: 2 }).closest('section') as HTMLElement;

describe('API-Seite: FMT 3.0 oben, Ablaufplanung darunter', () => {
  it('die Beispielanfrage ist wörtlich die Datei 01_suche_zielpassung.eingabe.json und steht im curl-Aufruf', () => {
    expect(FMT3_BEISPIEL_ANFRAGE).toEqual(beispiel('01_suche_zielpassung.eingabe.json'));
    zeige();
    const pre = screen.getByLabelText('Beispielanfrage FMT 3.0').textContent || '';
    expect(pre).toContain('POST');
    expect(pre).toContain('/api/v3/suche');
    const json = pre.slice(pre.indexOf("-d '") + 4, pre.lastIndexOf("'"));
    expect(JSON.parse(json)).toEqual(beispiel('01_suche_zielpassung.eingabe.json'));
  });

  it('die gekürzte Antwort nimmt jeden gezeigten Wert aus 01_suche_zielpassung.antwort.json', () => {
    const a = beispiel('01_suche_zielpassung.antwort.json');
    const k = FMT3_BEISPIEL_ANTWORT;
    expect(k.version).toBe(a.version);
    expect(k.ergebnis).toBe(a.ergebnis);
    for (const f of ['merkmal', 'frage', 'haelt_offen'] as const) expect(k.naechste_frage[f]).toEqual(a.naechste_frage[f]);
    expect(k.zusagegrenzen.profil).toBe(a.zusagegrenzen.profil);
    expect(k.zusagegrenzen.lernwirksamkeit).toBe(a.zusagegrenzen.lernwirksamkeit);
    const erste = k.liste[0] as Record<string, unknown>;
    for (const f of ['variant_id', 'klasse', 'achsen', 'datengrundlage', 'offen']) expect(erste[f], f).toEqual(a.liste[0][f]);
    expect(k.liste[1]).toBe(`… ${a.liste.length - 1} weitere`);
    zeige();
    const pre = screen.getByLabelText('Auszug der Antwort FMT 3.0').textContent || '';
    expect(JSON.parse(pre)).toEqual(k);
  });

  it('nennt alle Endpunkte unter /api/v3, 501 für den Baukasten und 422 für Eingabefehler', () => {
    expect(FMT3_BEISPIEL_FEHLER).toEqual(beispiel('06_eingabefehler.antwort.json'));
    zeige();
    const tabelle = within(teilFmt3()).getByRole('table', { name: 'Endpunkte FMT 3.0' });
    const pfade = within(tabelle)
      .getAllByRole('row')
      .slice(1)
      .map((z) => z.querySelector('td > code')?.textContent);
    const soll = [
      'POST /api/v3/suche',
      'GET /api/v3/vertrag',
      'GET /api/v3/vertrag/ergaenzung',
      'GET /api/v3/merkmale',
      'GET /api/v3/sichten',
      'GET /api/v3/vokabulare',
      'GET /api/v3/vokabulare/:id',
      'GET /api/v3/texte',
      'GET /api/v3/methoden',
      'GET /api/v3/methoden/:kennung',
      'GET /api/v3/katalog',
      'GET /api/v3/version',
      'GET /api/v3/beispiele',
      'GET /api/v3/typisierung',
      'GET /api/v3/openapi',
      'POST /api/v3/differenzierung/pruefen',
      'POST /api/v3/baukasten/pruefen',
      'POST /api/v3/auftrag/pruefen'
    ];
    expect(pfade).toEqual(soll);
    const baukasten = within(tabelle).getByText('POST /api/v3/baukasten/pruefen').closest('tr')!.textContent || '';
    expect(baukasten).not.toContain('501');
    expect(baukasten).toMatch(/Komposition 3\.1/);
    const fehler = screen.getByLabelText('Fehler FMT 3.0').textContent || '';
    expect(fehler).toContain('422');
    expect(fehler).toContain(FMT3_BEISPIEL_FEHLER.meldung);
    // Der Eingabevertrag ist kurz erklärt: Absichten aus der Datei, geschlossen, Rückfrage bei fehlender Lernhandlung.
    const vertrag = screen.getByRole('list', { name: 'Eingabevertrag' }).textContent || '';
    for (const w of FMT3.eingabevertrag.absicht.werte) expect(vertrag, w).toContain(w);
    expect(vertrag).toMatch(/Eingabefehler/);
    expect(vertrag).toContain(FMT3_RUECKFRAGE_HANDLUNG);
  });

  it('die Endpunkt-Tabelle deckt sich mit den Pfaden des Servers unter /api/v3; Parameter, 413 und 422 sind genannt', async () => {
    // Die Pfade unter /api/v3 sind frühere Pfade (Alias oder veraltet, aliasse.ts); die OpenAPI-Beschreibung nennt nur die neuen.
    const { WEITERLEITUNGEN, VERALTET } = await import('../../server/src/routes/aliasse.js');
    const beschrieben = [...WEITERLEITUNGEN, ...VERALTET]
      .filter((w) => w.alt.startsWith('/api/v3/'))
      .map((w) => `${w.methode} ${w.alt}`)
      .sort();
    zeige();
    const tabelle = within(teilFmt3()).getByRole('table', { name: 'Endpunkte FMT 3.0' });
    const pfade = within(tabelle)
      .getAllByRole('row')
      .slice(1)
      .map((z) => z.querySelector('td > code')?.textContent ?? '');
    expect([...pfade].sort()).toEqual(beschrieben);
    const suche = within(tabelle).getByText('POST /api/v3/suche').closest('tr')!.textContent || '';
    for (const w of ['modus', 'streng', 'kuratiert', 'limit', '400', 'liste_gesamt']) expect(suche, w).toContain(w);
    const fehler = screen.getByLabelText('Fehler FMT 3.0').textContent || '';
    expect(fehler).toContain('413');
    expect(fehler).toContain('100 kB');
  });

  it('nennt den Stand von FMT 3.0 mit den Zahlen der Daten und 20 MCP-Werkzeugen (15 + 5)', () => {
    zeige();
    const stand = screen.getByLabelText('Stand FMT 3.0').textContent || '';
    const sichten = new Set(FMT3.sichten.assignments.map((z: { default_view: string }) => z.default_view)).size;
    expect(stand).toContain(`${FMT3.merkmale.length} Merkmale in sechs Sichten`);
    expect(sichten).toBe(6);
    expect(stand).toContain(`${FMT3.vokabulare.length} Vokabulare`);
    expect(stand).toContain('345 Einträge (341 Methoden, 4 Hilfen)');
    expect(stand).toMatch(/20 Werkzeuge: 15 für die Ablaufplanung und 5 für FMT 3\.0/);
    expect(document.body.textContent).not.toMatch(/\(15 Tools/);
  });

  it('nennt die fünf MCP-Werkzeuge von FMT 3.0 mit je einem Satz', () => {
    zeige();
    const liste = screen.getByRole('list', { name: 'MCP-Werkzeuge FMT 3.0' });
    const eintraege = within(liste).getAllByRole('listitem');
    expect(eintraege.map((l) => l.querySelector('code')?.textContent)).toEqual([
      'fmt3_search',
      'fmt3_contract',
      'fmt3_features',
      'fmt3_method',
      'fmt3_check_differentiation',
      'fmt3_check_plan',
      'fmt3_check_order'
    ]);
    for (const l of eintraege) {
      const satz = (l.textContent || '').split(' – ')[1] ?? '';
      expect(satz.length, l.textContent ?? '').toBeGreaterThan(30);
      expect(satz.trim().endsWith('.'), satz).toBe(true);
    }
    expect(eintraege[0].textContent).toMatch(/umfang: "voll"/);
  });

  it('die Hinweise für KI-Clients: nur „gestützt“, keine Lernwirksamkeit, Lernhandlung erfragen, keine Einzelnen', () => {
    expect(FMT3_RUECKFRAGE_HANDLUNG).toBe(FMT3.uiTexte.rueckfragen.actions);
    zeige();
    const h = screen.getByRole('list', { name: 'Hinweise für KI-Clients' }).textContent || '';
    expect(h).toMatch(/Nur die Klasse „gestützt“ beschreibt eine Passung/);
    expect(h).toContain(FMT3.uiTexte.zusagegrenzen.lernwirksamkeit);
    expect(h).toContain(FMT3_RUECKFRAGE_HANDLUNG);
    expect(h).toMatch(/einzelne Lernende/);
  });

  it('der 3.0-Teil enthält keine verbotene Wendung; Zitate und wörtliche Beispieldaten ausgenommen', () => {
    zeige();
    const klon = teilFmt3().cloneNode(true) as HTMLElement;
    expect(klon.querySelectorAll('[data-daten]').length).toBe(2);
    klon.querySelectorAll('[data-zitat], [data-daten]').forEach((e) => e.remove());
    const t = klon.textContent || '';
    const u = FMT3.uiTexte;
    expect(verboteneWendungen(t, u.verbotene_wendungen, u.erlaubte_ausnahmen)).toEqual([]);
    expect(verboteneWendungen(t, u.nicht_gestuetzt_verboten, u.erlaubte_ausnahmen)).toEqual([]);
  });

  it('MCP-Server mit Adresse steht zuerst, darunter die REST-API: FMT 3.0, dann „Ablaufplanung (ungeprüfte Ablaufvorlagen)“', () => {
    zeige();
    const ueberschriften = screen.getAllByRole('heading').map((h) => h.textContent?.trim());
    const i3 = ueberschriften.indexOf('FMT 3.0');
    const iAlt = ueberschriften.indexOf('Ablaufplanung (ungeprüfte Ablaufvorlagen)');
    const iMcp = ueberschriften.indexOf('MCP-Server (Model Context Protocol)');
    const iFelder = ueberschriften.indexOf('Neue Felder der FMT 2.0');
    // What a user needs to connect comes first: the MCP server and its address, then REST.
    expect(iMcp).toBeGreaterThan(0);
    expect(ueberschriften.indexOf('Adresse und Einrichtung')).toBe(iMcp + 1);
    expect(i3).toBeGreaterThan(iMcp);
    expect(iAlt).toBeGreaterThan(i3);
    expect(iFelder).toBeGreaterThan(iAlt);
    expect(document.body.textContent).toMatch(/ungeprüfte Ablaufvorlage \(Regel K9\)/);
  });
});
