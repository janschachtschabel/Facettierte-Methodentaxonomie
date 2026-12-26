import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { scoreDifferentiationMatrix, type CatalogBundle } from '@fmt/core';
import { DifferentiationPage, MATRIXWERT_HERKUNFT, MATRIXWERT_INFO } from '../src/pages/DifferentiationPage.js';
import { Layout } from '../src/components/Layout.js';
import { MASSNAHMEN, MERKMAL_GRUPPEN, VORLAGEN, bewerte, matrixCsv, zellwert } from '../src/components/matrix/matrixRechnung.js';
import { ACTIVE_PLANNER_DRAFT_KEY, DIFF_HANDOFF_KEY } from '../src/planner/scenarioStorage.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;

vi.mock('../src/data/CatalogContext.js', () => ({
  useCatalog: () => ({ bundle: BUNDLE, meta: null, byok: { enabled: false }, setLlmSettingsOpen: () => {}, setByok: () => {} })
}));

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

function Ort() {
  return <div data-testid="ort">{useLocation().pathname + useLocation().search}</div>;
}
const zeige = (url = '/differenzierung') =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/differenzierung" element={<DifferentiationPage />} />
        <Route path="/matrix" element={<DifferentiationPage />} />
        <Route path="/" element={<Ort />} />
      </Routes>
    </MemoryRouter>
  );

const gereiht = () => within(screen.getByRole('list', { name: 'Gereihte Maßnahmen' })).getAllByRole('listitem');

describe('Rechnung der Binnendifferenzierungsmatrix', () => {
  it('Zellwerte −2 bis +2 decken sich mit der Wertung des Kerns', () => {
    const a = 'vorwissen-gering';
    const kern = scoreDifferentiationMatrix({ selectedValues: { vorwissen: a }, includeSystemMeasures: true, onlyBestPerCategory: false, minScore: -2, limit: 50 });
    const proMassnahme = new Map(kern.byOberKategorie.flatMap((o) => o.measures).map((m) => [m.id, m.score]));
    expect(proMassnahme.size).toBeGreaterThan(50);
    for (const m of MASSNAHMEN) {
      const w = zellwert(a, m);
      expect(w).toBeGreaterThanOrEqual(-2);
      expect(w).toBeLessThanOrEqual(2);
      if (proMassnahme.has(m.id)) expect(w, m.id).toBe(proMassnahme.get(m.id));
    }
    expect(MASSNAHMEN.length).toBe(172);
    // Gesperrte Kategorie (Lerntypen) ist nicht wählbar.
    expect(MERKMAL_GRUPPEN.flatMap((g) => g.merkmale).some((m) => m.id === 'sensorische')).toBe(false);
  });

  it('reiht absteigend, je Maßnahmen-Kategorie nur die beste, ab dem Mindestwert; CSV mit Semikolon', () => {
    const v = VORLAGEN.find((x) => x.id === 'foerderLernen')!;
    const e = bewerte(v.werte, 15);
    expect(e.massnahmen.length).toBeGreaterThan(5);
    for (let i = 1; i < e.massnahmen.length; i++) expect(e.massnahmen[i - 1].summe).toBeGreaterThanOrEqual(e.massnahmen[i].summe);
    for (const b of e.massnahmen) expect(b.prozent).toBeGreaterThanOrEqual(15);
    const kategorien = new Map<string, number>();
    for (const b of e.massnahmen) kategorien.set(b.massnahme.kategorieId, b.summe);
    for (const b of e.massnahmen) expect(b.summe).toBe(kategorien.get(b.massnahme.kategorieId));
    for (const b of e.vermeiden) expect(b.prozent).toBeLessThanOrEqual(-15);
    const strenger = bewerte(v.werte, 80);
    expect(strenger.massnahmen.length).toBeLessThan(e.massnahmen.length);
    const csv = matrixCsv(e, e.massnahmen.slice(0, 2)).trim().split('\n');
    expect(csv.length).toBe(3);
    expect(csv[0].split(';').length).toBe(3 + e.merkmale.length + 2);
    expect(csv[1].startsWith(e.massnahmen[0].massnahme.name)).toBe(true);
  });

  it('Zugangsausschluss (3.2.4) wie im Kern: ausgeschlossene Maßnahmen nie unter den Maßnahmen, zuerst unter „vermeiden“', () => {
    let geprueft = 0;
    for (const v of VORLAGEN)
      for (const z of ['foerderbedarf-sehen-deutlich', 'foerderbedarf-hoeren-taub', 'foerderbedarf-koerperlich-deutlich']) {
        const merkmal = z.replace(/-[a-z]+$/, '');
        const werte = { ...v.werte, [merkmal]: z };
        const e = bewerte(werte, 15);
        const kern = scoreDifferentiationMatrix({ selectedValues: werte });
        const aus = e.vermeiden.filter((b) => b.ausgeschlossenDurch).map((b) => b.massnahme.id).sort();
        expect(aus, `${v.id}+${z}`).toEqual(kern.ausgeschlossen.map((m) => m.id).sort());
        for (const id of aus) expect(e.massnahmen.map((b) => b.massnahme.id)).not.toContain(id);
        geprueft += aus.length;
      }
    expect(geprueft).toBeGreaterThan(0);
  });
});

describe('Seite „Binnendifferenzierungsmatrix“', () => {
  it('leerer Zustand: Anleitung und drei Vorlagen zum Anklicken, Herkunft der Werte', () => {
    zeige();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Binnendifferenzierung');
    fireEvent.click(screen.getByRole('button', { name: 'Info: Über „Binnendifferenzierung“' }));
    expect(screen.getByText(/Wähle Lernvoraussetzungen oder eine Teilgruppen-Vorlage/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Baukasten (Schritt Teilgruppen)' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('heading', { name: 'So gehst du vor' })).toBeTruthy();
    const ergebnis = screen.getByRole('region', { name: 'Ergebnis' });
    expect(within(ergebnis).getAllByRole('button').length).toBe(3);
    expect(screen.getAllByText(MATRIXWERT_HERKUNFT).length).toBe(1);
    expect(screen.queryByRole('tab')).toBeNull();
  });

  it('Auswahl → gereihte Maßnahmen mit Bereich, Matrixwert und Umsetzung; Top 5 / Top 10 / alle', () => {
    zeige();
    fireEvent.click(screen.getByRole('button', { name: 'Förderbedarf Lernen & Strukturbedarf' }));
    expect(screen.getByRole('button', { name: 'Förderbedarf Lernen & Strukturbedarf', pressed: true })).toBeTruthy();
    const e = bewerte(VORLAGEN.find((x) => x.id === 'foerderLernen')!.werte, 15);
    expect(gereiht().length).toBe(10);
    const erste = gereiht()[0];
    expect(erste.textContent).toContain(e.massnahmen[0].massnahme.name);
    expect(erste.textContent).toContain(e.massnahmen[0].massnahme.bereich);
    expect(erste.textContent).toMatch(/Matrixwert \+\d+ %/);
    expect(erste.textContent).toContain(e.massnahmen[0].massnahme.umsetzung);
    fireEvent.click(screen.getByRole('button', { name: 'Top 5' }));
    expect(gereiht().length).toBe(5);
    fireEvent.click(screen.getByRole('button', { name: 'alle' }));
    expect(gereiht().length).toBe(e.massnahmen.length);
    // „Eher vermeiden“ als eigener Abschnitt, die Matrix führt negative Werte.
    expect(e.vermeiden.length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'Eher vermeiden' })).toBeTruthy();
    // Matrixwert erklärt der Info-Knopf; die Herkunft steht einmal.
    const knopf = screen.getByRole('button', { name: 'Info: Matrixwert' });
    fireEvent.click(knopf);
    expect(document.getElementById(knopf.getAttribute('aria-controls')!)!.textContent).toBe(MATRIXWERT_INFO);
    expect(screen.getAllByText(MATRIXWERT_HERKUNFT, { exact: false }).length).toBe(1);
  });

  it('einzelnes Merkmal wählen, Mindestwert und „Auswahl zurücksetzen“', () => {
    zeige();
    fireEvent.change(screen.getByLabelText('Vorwissen'), { target: { value: 'vorwissen-gering' } });
    expect(screen.getByText('1 gewählt')).toBeTruthy();
    const vorher = gereiht().length;
    expect(vorher).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'alle' }));
    const alle = gereiht().length;
    fireEvent.change(screen.getByLabelText('Mindestwert'), { target: { value: '100' } });
    expect(gereiht().length).toBeLessThanOrEqual(alle);
    fireEvent.click(screen.getByRole('button', { name: 'Auswahl zurücksetzen' }));
    expect(screen.getByRole('heading', { name: 'So gehst du vor' })).toBeTruthy();
  });

  it('Matrix-Reiter: Maßnahmen × gewählte Merkmale, Zellen mit Zahl, Legende, fixierte erste Spalte', () => {
    zeige();
    fireEvent.click(screen.getByRole('button', { name: 'Hochleistungsschüler' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Matrix' }));
    expect(screen.getByRole('tab', { name: 'Matrix' }).getAttribute('aria-selected')).toBe('true');
    const tabelle = screen.getByRole('table');
    const kopf = within(tabelle.querySelector('thead')!).getAllByRole('columnheader');
    const merkmale = Object.keys(VORLAGEN.find((v) => v.id === 'highPerforming')!.werte).length;
    expect(kopf.length).toBe(1 + merkmale + 2);
    expect(kopf[0].classList.contains('mx-tab-erste')).toBe(true);
    const zellen = tabelle.querySelectorAll('.mx-tab-zelle .mx-zelle');
    expect(zellen.length).toBeGreaterThan(0);
    for (const z of zellen) expect(z.textContent).toMatch(/^(\+[12]|0|−[12]) /);
    expect(screen.getByRole('list', { name: 'Legende der Matrixwerte' }).textContent).toContain('stark dafür');
    expect(screen.getByRole('region', { name: 'Matrix, waagrecht rollbar' })).toBeTruthy();
  });

  it('CSV-Export lädt die Matrix als Datei herunter', async () => {
    let inhalt: Blob | null = null;
    const url = vi.fn((b: Blob) => {
      inhalt = b;
      return 'blob:x';
    });
    Object.assign(URL, { createObjectURL: url, revokeObjectURL: () => {} });
    const klick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    zeige();
    fireEvent.click(screen.getByRole('button', { name: 'Durchschnittsgruppe' }));
    fireEvent.click(screen.getByRole('button', { name: 'Matrix als CSV' }));
    expect(klick).toHaveBeenCalled();
    const text = await new Promise<string>((ok) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result));
      r.readAsText(inhalt as unknown as Blob);
    });
    expect(text.split('\n')[0]).toMatch(/^﻿?Maßnahme;Bereich;Kategorie;/);
    expect(screen.getByText('Matrix als CSV gespeichert.').getAttribute('role')).toBe('status');
  });

  it('Übergabe an den Baukasten: Auswahl als Teilgruppe, vorhandene Übergabe (DIFF_HANDOFF_KEY)', () => {
    zeige();
    fireEvent.click(screen.getByRole('button', { name: 'Förderbedarf Lernen & Strukturbedarf' }));
    fireEvent.click(screen.getByRole('button', { name: 'In den Baukasten übernehmen' }));
    expect(screen.getByTestId('ort').textContent).toBe('/?from=diff');
    const h = JSON.parse(window.sessionStorage.getItem(DIFF_HANDOFF_KEY)!);
    expect(h.returnToStep3).toBe(false);
    const g = h.groups.find((x: { personaId?: string }) => x.personaId === 'foerderLernen');
    expect(g.matrixValues).toEqual(VORLAGEN.find((v) => v.id === 'foerderLernen')!.werte);
    expect(h.groups[0].id).toBe('regel');
  });

  it('bisherige Funktion hinter „Szenario prüfen (bisherige Funktion)“; mit ?source=planner offen', () => {
    zeige();
    expect(screen.queryByLabelText('Unterrichtsszenario')).toBeNull();
    fireEvent.click(screen.getByText('Szenario prüfen (bisherige Funktion)'));
    expect(screen.getByLabelText('Unterrichtsszenario')).toBeTruthy();
    cleanup();
    window.sessionStorage.setItem(ACTIVE_PLANNER_DRAFT_KEY, 'kein Entwurf');
    zeige('/matrix?source=planner');
    expect(screen.getByLabelText('Unterrichtsszenario')).toBeTruthy();
  });

  it('Szenario prüfen: jeder Teilgruppen-Knopf lässt sich einzeln an- und wieder abwählen', () => {
    zeige();
    fireEvent.click(screen.getByText('Szenario prüfen (bisherige Funktion)'));
    const feld = document.getElementById('diff-groups-input') as HTMLInputElement;
    const knoepfe = within(screen.getByRole('group', { name: 'Häufige Lernvoraussetzungen auswählen' })).getAllByRole('button');
    const gedrueckt = () => knoepfe.filter((k) => k.getAttribute('aria-pressed') === 'true').map((k) => k.textContent);
    expect(knoepfe.some((k) => /Braucht Anschauung/.test(k.textContent || ''))).toBe(true);
    for (const k of knoepfe) {
      fireEvent.change(feld, { target: { value: '' } });
      fireEvent.click(k);
      expect(gedrueckt(), feld.value).toEqual([k.textContent]);
      fireEvent.click(k);
      expect(feld.value).toBe('');
    }
  });
});

describe('Menü', () => {
  it('Reihenfolge der Leiste: Planen · Katalog (mit Teilgruppen) · Verstehen', () => {
    render(
      <MemoryRouter initialEntries={['/katalog/differenzierung']}>
        <Layout>
          <div />
        </Layout>
      </MemoryRouter>
    );
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' });
    const namen = within(nav)
      .getAllByRole('link')
      .map((a) => a.querySelector('.lt-name')?.textContent ?? a.textContent);
    expect(namen).toEqual(['Szenario planen', 'Methodenkatalog', 'Methoden', 'Quellen & Belege', 'Großformen', 'Hilfen', 'Ablaufmuster', 'Ansätze', 'Binnendifferenzierung', 'Facetten', 'Regeln', 'Systematik', 'API & MCP']);
    const matrix = within(nav).getByRole('link', { name: /^Binnendifferenzierung/ });
    expect(matrix.getAttribute('href')).toBe('/katalog/differenzierung');
    expect(matrix.getAttribute('aria-current')).toBe('page');
  });
});
