import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  ApiMcpPage,
  FRUEHERE_PFADE,
  BEENDETE_PFADE,
  SUCHE_BEISPIEL_ANFRAGE,
  SUCHE_BEISPIEL_ANTWORT,
  SUCHE_BEISPIEL_FEHLER,
  RUECKFRAGE_HANDLUNG
} from '../src/pages/ApiMcpPage.js';
import { verboteneWendungen } from '../src/components/suchkern/systematik/daten.js';
import { SUCHKERN, ROOT } from './suchkern-hilfe.js';

// Die Seite braucht vom alten Katalog nur Zahlen und Meta; ohne Bündel zeigt sie ihre Ersatztexte.
vi.mock('../src/data/CatalogContext.js', () => ({ useCatalog: () => ({ bundle: null, meta: null, setLlmSettingsOpen: () => {} }) }));

afterEach(cleanup);

const beispiel = (datei: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'fmt4', 'suche', 'beispiele', datei), 'utf8'));

const zeige = () =>
  render(
    <MemoryRouter>
      <ApiMcpPage />
    </MemoryRouter>
  );

const teilSuche = () => screen.getByRole('heading', { name: 'Vokabular, Suche nach Lernhandlung und Prüfungen', level: 3 }).closest('section') as HTMLElement;

describe('API-Seite: Vokabular, Suche und Prüfungen oben, Ablaufplanung darunter', () => {
  it('die Beispielanfrage ist wörtlich die Datei 01_suche_zielpassung.eingabe.json und steht im curl-Aufruf', () => {
    expect(SUCHE_BEISPIEL_ANFRAGE).toEqual(beispiel('01_suche_zielpassung.eingabe.json'));
    zeige();
    const pre = screen.getByLabelText('Beispielanfrage der Suche').textContent || '';
    expect(pre).toContain('POST');
    expect(pre).toContain('/api/search');
    const json = pre.slice(pre.indexOf("-d '") + 4, pre.lastIndexOf("'"));
    expect(JSON.parse(json)).toEqual(beispiel('01_suche_zielpassung.eingabe.json'));
  });

  it('die gekürzte Antwort nimmt jeden gezeigten Wert aus 01_suche_zielpassung.antwort.json', () => {
    const a = beispiel('01_suche_zielpassung.antwort.json');
    const k = SUCHE_BEISPIEL_ANTWORT;
    expect(k.version).toBe(a.version);
    expect(k.ergebnis).toBe(a.ergebnis);
    for (const f of ['merkmal', 'frage', 'haelt_offen'] as const) expect(k.naechste_frage[f]).toEqual(a.naechste_frage[f]);
    expect(k.zusagegrenzen.profil).toBe(a.zusagegrenzen.profil);
    expect(k.zusagegrenzen.lernwirksamkeit).toBe(a.zusagegrenzen.lernwirksamkeit);
    const erste = k.liste[0] as Record<string, unknown>;
    for (const f of ['variant_id', 'klasse', 'achsen', 'datengrundlage', 'offen']) expect(erste[f], f).toEqual(a.liste[0][f]);
    expect(k.liste[1]).toBe(`… ${a.liste.length - 1} weitere`);
    zeige();
    const pre = screen.getByLabelText('Auszug der Antwort der Suche').textContent || '';
    expect(JSON.parse(pre)).toEqual(k);
  });

  it('nennt die Endpunkte für Vokabular, Suche und Prüfungen, 422 für Eingabefehler', () => {
    expect(SUCHE_BEISPIEL_FEHLER).toEqual(beispiel('06_eingabefehler.antwort.json'));
    zeige();
    const tabelle = within(teilSuche()).getByRole('table', { name: 'Endpunkte für Vokabular, Suche und Prüfungen' });
    const pfade = within(tabelle)
      .getAllByRole('row')
      .slice(1)
      .map((z) => z.querySelector('td > code')?.textContent);
    expect(pfade).toEqual([
      'GET /api/stundenmerkmale',
      'GET /api/elementmerkmale/:element',
      'GET /api/vocabularies',
      'GET /api/vocabularies/:id',
      'POST /api/terms',
      'GET /api/facets',
      'GET /api/ablaufmuster',
      'GET /api/ansaetze',
      'GET /api/profiles',
      'GET /api/profiles/:kennung',
      'POST /api/search',
      'GET /api/search/examples',
      'GET /api/typisierung',
      'POST /api/checks/differentiation',
      'POST /api/checks/plan',
      'POST /api/checks/order',
      'GET /api/bundle',
      'GET /api/bundle/version'
    ]);
    const baukasten = within(tabelle).getByText('POST /api/checks/plan').closest('tr')!.textContent || '';
    expect(baukasten).not.toContain('501');
    expect(baukasten).toMatch(/K1–K16/);
    const fehler = screen.getByLabelText('Fehler der Suche').textContent || '';
    expect(fehler).toContain('422');
    expect(fehler).toContain(SUCHE_BEISPIEL_FEHLER.meldung);
    // Der Eingabevertrag ist kurz erklärt: Absichten aus der Datei, geschlossen, Rückfrage bei fehlender Lernhandlung.
    const vertrag = screen.getByRole('list', { name: 'Suchvertrag' }).textContent || '';
    for (const w of SUCHKERN.eingabevertrag.absicht.werte) expect(vertrag, w).toContain(w);
    expect(vertrag).toMatch(/Eingabefehler/);
    expect(vertrag).toContain(RUECKFRAGE_HANDLUNG);
  });

  it('die früheren Pfade auf der Seite decken sich mit den Weiterleitungen des Servers; Parameter, 413 und 422 sind genannt', async () => {
    // Die früheren Pfade (Alias oder veraltet, aliasse.ts) stehen nur in der Tabelle „Frühere Namen“.
    const { WEITERLEITUNGEN, BEENDET } = await import('../../server/src/routes/aliasse.js');
    expect(FRUEHERE_PFADE.map(([a, n]) => `${a} → ${n}`).sort()).toEqual(
      WEITERLEITUNGEN.map((w) => `${w.methode} ${w.alt} → ${w.methode} ${w.neu}`).sort()
    );
    expect(BEENDETE_PFADE.map(([a, n]) => `${a} → ${n}`).sort()).toEqual(
      BEENDET.map((b) => `${b.methode} ${b.alt} → ${b.methode} ${b.ersatz}`).sort()
    );
    zeige();
    const tabelle = within(teilSuche()).getByRole('table', { name: 'Endpunkte für Vokabular, Suche und Prüfungen' });
    const suche = within(tabelle).getByText('POST /api/search').closest('tr')!.textContent || '';
    for (const w of ['modus', 'streng', 'kuratiert', 'limit', '1000', 'liste_gesamt']) expect(suche, w).toContain(w);
    const fehler = screen.getByLabelText('Fehler der Suche').textContent || '';
    expect(fehler).toContain('413');
    expect(fehler).toContain('100 kB');
  });

  it('nennt die Zahl der MCP-Werkzeuge aus der Liste, ohne Zählung früherer Fassungen', () => {
    zeige();
    const liste = screen.getByRole('list', { name: 'MCP-Werkzeuge' });
    const n = within(liste).getAllByRole('listitem').length;
    expect(n).toBe(9);
    expect(document.body.textContent).toContain(`erhält ${n} Werkzeuge`);
    expect(document.body.textContent).not.toMatch(/\(15 Tools|20 Werkzeuge/);
  });

  it('die Hinweise für KI-Clients: nur „gestützt“, keine Lernwirksamkeit, Lernhandlung erfragen, keine Einzelnen', () => {
    expect(RUECKFRAGE_HANDLUNG).toBe(SUCHKERN.uiTexte.rueckfragen.actions);
    zeige();
    const h = screen.getByRole('list', { name: 'Hinweise für KI-Clients' }).textContent || '';
    expect(h).toMatch(/Nur die Klasse „gestützt“ beschreibt eine Passung/);
    expect(h).toContain(SUCHKERN.uiTexte.zusagegrenzen.lernwirksamkeit);
    expect(h).toContain(RUECKFRAGE_HANDLUNG);
    expect(h).toMatch(/einzelne Lernende/);
  });

  it('der Teil zur Suche enthält keine verbotene Wendung; Zitate und wörtliche Beispieldaten ausgenommen', () => {
    zeige();
    const klon = teilSuche().cloneNode(true) as HTMLElement;
    expect(klon.querySelectorAll('[data-daten]').length).toBe(2);
    klon.querySelectorAll('[data-zitat], [data-daten]').forEach((e) => e.remove());
    const t = klon.textContent || '';
    const u = SUCHKERN.uiTexte;
    expect(verboteneWendungen(t, u.verbotene_wendungen, u.erlaubte_ausnahmen)).toEqual([]);
    expect(verboteneWendungen(t, u.nicht_gestuetzt_verboten, u.erlaubte_ausnahmen)).toEqual([]);
  });

  it('MCP-Server mit Adresse steht zuerst, darunter die REST-API: Suche, dann „Ablaufplanung (ungeprüfte Ablaufvorlagen)“', () => {
    zeige();
    const ueberschriften = screen.getAllByRole('heading').map((h) => h.textContent?.trim());
    const i3 = ueberschriften.indexOf('Vokabular, Suche nach Lernhandlung und Prüfungen');
    const iAlt = ueberschriften.indexOf('Ablaufplanung (ungeprüfte Ablaufvorlagen)');
    const iMcp = ueberschriften.indexOf('MCP-Server (Model Context Protocol)');
    const iFelder = ueberschriften.indexOf('Felder der Ablaufplanung');
    // What a user needs to connect comes first: the MCP server and its address, then REST.
    expect(iMcp).toBeGreaterThan(0);
    expect(ueberschriften.indexOf('Adresse und Einrichtung')).toBe(iMcp + 1);
    expect(i3).toBeGreaterThan(iMcp);
    expect(iAlt).toBeGreaterThan(i3);
    expect(iFelder).toBeGreaterThan(iAlt);
    expect(document.body.textContent).toMatch(/ungeprüfte Ablaufvorlage \(Regel K9\)/);
  });
});
