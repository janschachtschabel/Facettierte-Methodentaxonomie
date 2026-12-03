import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ApiMcpPage } from '../src/pages/ApiMcpPage.js';

// Die Seite „API & MCP“ nennt das Kachel-Format der WLO-Treffer und den Parameter wlo von /plan und build_scenario_plan.
vi.mock('../src/data/CatalogContext.js', () => ({ useCatalog: () => ({ bundle: null, meta: null, setLlmSettingsOpen: () => {} }) }));

afterEach(cleanup);

const KACHEL = ['id', 'titel', 'beschreibung', 'vorschaubild', 'schlagworte', 'inhaltstyp', 'fach', 'bildungsstufe', 'lizenz', 'wwwurl', 'quelle'];

const seite = () =>
  render(
    <MemoryRouter>
      <ApiMcpPage />
    </MemoryRouter>
  );
const zeile = (pfad: string) => [...document.querySelectorAll('td > code')].find((c) => c.textContent?.startsWith(pfad))!.closest('tr')!.textContent || '';
const li = (name: string) => [...document.querySelectorAll('li')].find((l) => l.querySelector('code')?.textContent === name)!.textContent || '';

describe('API-Seite: WLO-Inhalte im Kachel-Format', () => {
  it('die MCP-Liste nennt wlo bei build_scenario_plan und das Kachel-Format bei search_wlo_oer', () => {
    seite();
    expect(li('build_scenario_plan')).toContain('wlo');
    expect(li('search_wlo_oer')).toContain('Kachel');
  });

  it('die REST-Zeilen nennen wlo bei /plan und das Kachel-Format bei der WLO-Suche, dazu /api/v1/openapi', () => {
    seite();
    expect(zeile('POST /api/v1/plan')).toContain('wlo');
    expect(zeile('POST /api/v1/oer/wlo-search')).toContain('Kachel');
    expect(zeile('GET /api/v1/openapi')).toContain('WloKachel');
  });

  it('ein Beispiel zeigt Aufruf und Treffer mit allen Kachel-Feldern, die Einordnung und den Fehlerfall', () => {
    seite();
    const beispiel = document.querySelector('[aria-label="Beispiel WLO-Inhalte je Phase"]')!.textContent || '';
    expect(beispiel).toContain('"wlo"');
    for (const f of KACHEL) expect(beispiel).toContain(`"${f}"`);
    const abschnitt = document.querySelector('[aria-label="WLO-Inhalte im Kachel-Format"]')!.textContent || '';
    expect(abschnitt).toContain('nicht fachlich auf die Methode geprüft');
    expect(abschnitt).toContain('wlo.fehler');
    expect(abschnitt).not.toMatch(/passend|geeignet/i);
  });

  it('die Binnendifferenzierung steht weiter als eigenständige Werkzeuge und Routen auf der Seite', () => {
    seite();
    for (const name of ['score_differentiation_matrix', 'adapt_scenario', 'list_differentiation_options']) expect(li(name)).toBeTruthy();
    for (const pfad of ['POST /api/v1/adapt', 'POST /api/v1/differentiation/score', 'GET /api/v1/differentiation/meta']) expect(zeile(pfad)).toBeTruthy();
  });
});
