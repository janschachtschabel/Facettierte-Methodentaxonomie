/**
 * Seite „API & MCP“: neue Pfade unter /api, die neun MCP-Werkzeuge und eine Tabelle der früheren Namen. Außerhalb
 * dieser Tabelle nennt die Seite weder Versionen der Vorgänger noch frühere Pfade oder Werkzeugnamen.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ApiMcpPage, FRUEHERE_WERKZEUGE, MCP_WERKZEUGE } from '../src/pages/ApiMcpPage.js';

vi.mock('../src/data/CatalogContext.js', () => ({ useCatalog: () => ({ bundle: null, meta: null, setLlmSettingsOpen: () => {} }) }));

afterEach(cleanup);

const zeige = () =>
  render(
    <MemoryRouter>
      <ApiMcpPage />
    </MemoryRouter>
  );

const NEUN = ['describe_vocabulary', 'resolve_terms', 'search_methods', 'get_methods', 'plan_scenario', 'check_plan', 'differentiate_plan', 'elaborate_plan', 'search_oer'];

const fruehere = () => screen.getByRole('heading', { name: 'Frühere Namen', level: 2 }).closest('section') as HTMLElement;

describe('Seite API & MCP mit neutralen Namen', () => {
  it('nennt die neun MCP-Werkzeuge mit je einem Satz', () => {
    expect(MCP_WERKZEUGE.map(([n]) => n)).toEqual(NEUN);
    zeige();
    const liste = screen.getByRole('list', { name: 'MCP-Werkzeuge' });
    const eintraege = within(liste).getAllByRole('listitem');
    expect(eintraege.map((l) => l.querySelector('code')?.textContent)).toEqual(NEUN);
    for (const l of eintraege) {
      const satz = (l.textContent || '').split(' – ')[1] ?? '';
      expect(satz.length, l.textContent ?? '').toBeGreaterThan(30);
    }
  });

  it('nennt /api/terms, /api/vocabularies, /api/facets und die Ressourcen', () => {
    zeige();
    const codes = [...document.querySelectorAll('td > code')].map((c) => c.textContent || '');
    for (const p of ['POST /api/terms', 'GET /api/vocabularies', 'GET /api/vocabularies/:id', 'GET /api/facets', 'GET /api/profiles/:kennung'])
      expect(codes.some((c) => c.startsWith(p)), p).toBe(true);
    const text = document.body.textContent || '';
    for (const r of ['fmt://catalog/summary', 'fmt://method/{kennung}', 'fmt://vocab/{id}', 'fmt://facets', 'fmt://differentiation/options']) expect(text, r).toContain(r);
  });

  it('jeder neue Pfad des Servers steht in einer REST-Tabelle', async () => {
    const { WEITERLEITUNGEN, BEENDET } = await import('../../server/src/routes/aliasse.js');
    const neu = [...new Set([...WEITERLEITUNGEN.map((w) => `${w.methode} ${w.neu}`), ...BEENDET.map((b) => `${b.methode} ${b.ersatz}`)])];
    zeige();
    const ohneFruehere = [...document.querySelectorAll('td > code')].filter((c) => !fruehere().contains(c)).map((c) => c.textContent || '');
    for (const p of neu) expect(ohneFruehere.some((c) => c === p || c.startsWith(p + '?') || c.startsWith(p + ' ')), p).toBe(true);
  });

  it('außerhalb der Tabelle „Frühere Namen“ keine Versionen, keine fmt3_-Werkzeuge, keine Pfade mit Version', () => {
    zeige();
    const klon = document.body.cloneNode(true) as HTMLElement;
    klon.querySelector('#fruehere-h')!.closest('section')!.remove();
    const t = klon.textContent || '';
    expect(t).not.toMatch(/FMT [23]/);
    expect(t).not.toMatch(/fmt3_/);
    expect(t).not.toMatch(/\/api\/v[0-9]/);
    expect(t).not.toMatch(/15 von 20|Stufe 2 ist in/);
    for (const [alt] of FRUEHERE_WERKZEUGE) expect(t, alt).not.toMatch(new RegExp(`\\b${alt}\\b`));
  });

  it('„Frühere Namen“: jedes frühere Werkzeug mit seinem neuen Aufruf, jeder frühere Pfad mit dem neuen', async () => {
    const { WEITERLEITUNGEN, BEENDET } = await import('../../server/src/routes/aliasse.js');
    zeige();
    const werkzeuge = within(fruehere()).getByRole('table', { name: 'Frühere MCP-Werkzeuge' });
    const zeilen = within(werkzeuge).getAllByRole('row').slice(1).map((z) => [...z.querySelectorAll('td')].map((d) => d.textContent || ''));
    const alt = zeilen.map((z) => z[0]);
    for (const a of ['list_vocabularies', 'fmt3_contract', 'fmt3_features', 'classify_scenario_text', 'fmt3_search', 'get_method', 'compare_methods', 'fmt3_method', 'build_scenario_plan', 'match_scenario', 'validate_arrangement', 'suggest_replacements', 'fmt3_check_plan', 'fmt3_check_order', 'adapt_scenario', 'score_differentiation_matrix', 'fmt3_check_differentiation', 'list_differentiation_options', 'elaborate_scenario', 'generate_phase_material', 'search_wlo_oer'])
      expect(alt, a).toContain(a);
    for (const [, neu] of zeilen) expect(NEUN.some((n) => neu.startsWith(n)) || neu.startsWith('fmt://'), neu).toBe(true);
    const pfade = within(fruehere()).getByRole('table', { name: 'Frühere Pfade' });
    const rest = within(pfade).getAllByRole('row').slice(1).map((z) => [...z.querySelectorAll('td')].map((d) => d.textContent || '').join(' → '));
    expect(rest.sort()).toEqual(WEITERLEITUNGEN.map((w) => `${w.methode} ${w.alt} → ${w.methode} ${w.neu}`).sort());
    const beendet = within(fruehere()).getByRole('table', { name: 'Beendete Pfade' });
    const zeilen410 = within(beendet).getAllByRole('row').slice(1).map((z) => [...z.querySelectorAll('td')].map((d) => d.textContent || '').join(' → '));
    expect(zeilen410.sort()).toEqual(BEENDET.map((b) => `${b.methode} ${b.alt} → ${b.methode} ${b.ersatz}`).sort());
  });
});
