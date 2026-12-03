import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ApiMcpPage } from '../src/pages/ApiMcpPage.js';

/** Öffnet den Info-Knopf „Info: <thema>“ und gibt den Text seiner Karte zurück. */
function infoText(thema: string, wurzel: HTMLElement = document.body): string {
  const knopf = within(wurzel).getAllByRole('button', { name: `Info: ${thema}` })[0];
  fireEvent.click(knopf);
  return document.getElementById(knopf.getAttribute('aria-controls')!)!.textContent ?? '';
}


// The page needs only the catalogue counts and the meta answer; without a bundle it shows its fallback texts.
vi.mock('../src/data/CatalogContext.js', () => ({ useCatalog: () => ({ bundle: null, meta: null, setLlmSettingsOpen: () => {} }) }));

afterEach(cleanup);

describe('API-Seite: neue Wege nach außen (Task A4, Lücken R08, R19)', () => {
  const zeile = (pfad: string) => {
    render(
      <MemoryRouter>
        <ApiMcpPage />
      </MemoryRouter>
    );
    const code = [...document.querySelectorAll('td > code')].find((c) => c.textContent?.startsWith(pfad));
    return code!.closest('tr')!.textContent || '';
  };

  it('die Zeile zu /methods nennt zieltyp und kettenschritt', () => {
    const z = zeile('GET /api/v1/methods?');
    expect(z).toContain('zieltyp');
    expect(z).toContain('kettenschritt');
  });

  it('die Zeile zu /validate nennt situation und regelmeldungen', () => {
    const z = zeile('POST /api/v1/validate');
    expect(z).toContain('situation');
    expect(z).toContain('regelmeldungen');
    // R02: the messages of the situation come along (safety note, accompanying goal without dates).
    expect(z).toContain('Sicherheitshinweis');
    expect(z).toContain('Begleitziel');
  });

  it('die MCP-Liste nennt zieltyp bei search_methods und situation bei validate_arrangement', () => {
    render(
      <MemoryRouter>
        <ApiMcpPage />
      </MemoryRouter>
    );
    const li = (name: string) => [...document.querySelectorAll('li')].find((l) => l.querySelector('code')?.textContent === name)!.textContent || '';
    expect(li('search_methods')).toContain('zieltyp');
    expect(li('validate_arrangement')).toContain('situation');
  });
});

describe('Info-Knopf auf der API-Seite (Runde 3, Aufgabe 2)', () => {
  it('die Anbieterliste der eigenen KI-Anbindung steht hinter „Info: Eigene KI-Anbindung“', async () => {
    const { KI_ANBINDUNG_INFO } = await import('../src/pages/ApiMcpPage.js');
    render(
      <MemoryRouter>
        <ApiMcpPage />
      </MemoryRouter>
    );
    expect(screen.queryByText(/GWDG Academic Cloud/)).toBeNull();
    expect(infoText('Eigene KI-Anbindung')).toBe(KI_ANBINDUNG_INFO);
    expect(KI_ANBINDUNG_INFO).toContain('GWDG Academic Cloud');
  });
});
