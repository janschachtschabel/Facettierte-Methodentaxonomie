import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom';
import React from 'react';
import type { CatalogBundle } from '@fmt/core';
import { Layout } from '../src/components/Layout.js';
import { MatrixAuswahlPanel } from '../src/components/matrix/MatrixAuswahlPanel.js';
import { MERKMAL_GRUPPEN } from '../src/components/matrix/matrixRechnung.js';
import { kiStatus } from '../src/lib/kiStatus.js';
import { DEFAULT_BYOK_SETTINGS, type ByokSettings } from '../src/data/CatalogContext.js';
import { ROOT } from './suchkern-hilfe.js';

const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;

const kat = vi.hoisted(() => ({ byok: null as unknown, meta: null as unknown }));
vi.mock('../src/data/CatalogContext.js', async (orig) => {
  const R = await import('react');
  const echt = await orig<typeof import('../src/data/CatalogContext.js')>();
  return {
    ...echt,
    useCatalog: () => {
      const [llmSettingsOpen, setLlmSettingsOpen] = R.useState(false);
      return { bundle: (globalThis as { __B?: unknown }).__B, meta: kat.meta, byok: kat.byok, llmSettingsOpen, setLlmSettingsOpen, setByok: () => {} };
    }
  };
});
(globalThis as { __B?: unknown }).__B = BUNDLE;

const EIGENE: ByokSettings = { ...DEFAULT_BYOK_SETTINGS, enabled: true, directBrowser: true, baseUrl: 'http://x/v1', model: 'mein-modell' };
const breite0 = window.innerWidth;
const setzeBreite = (px: number) => Object.defineProperty(window, 'innerWidth', { configurable: true, value: px });
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  setzeBreite(breite0);
  kat.byok = DEFAULT_BYOK_SETTINGS;
  kat.meta = null;
});
kat.byok = DEFAULT_BYOK_SETTINGS;

describe('kiStatus', () => {
  it('unterscheidet eigene, Server- und keine KI', () => {
    expect(kiStatus(EIGENE, null)).toEqual({ art: 'eigene', kurz: 'eigene KI aktiv', modell: 'mein-modell' });
    expect(kiStatus(DEFAULT_BYOK_SETTINGS, { llmConfigured: true, llmModel: 's' })).toEqual({ art: 'server', kurz: 'Server-KI aktiv', modell: 's' });
    expect(kiStatus(DEFAULT_BYOK_SETTINGS, { llmConfigured: false })).toEqual({ art: 'aus', kurz: 'keine KI aktiv' });
    expect(kiStatus(DEFAULT_BYOK_SETTINGS, null)).toEqual({ art: 'aus', kurz: 'keine KI aktiv' });
  });
});

function zeige(pfad = '/') {
  return render(
    <MemoryRouter initialEntries={[pfad]}>
      <Layout>
        <div>Inhalt</div>
      </Layout>
    </MemoryRouter>
  );
}

describe('KI-Knopf der Schiene', () => {
  it('trägt den Status im Namen und in data-ki', () => {
    setzeBreite(1280);
    zeige('/');
    const aus = screen.getByRole('button', { name: 'KI-Einstellungen: keine KI aktiv' });
    expect(aus.getAttribute('data-ki')).toBe('aus');
    expect(aus.getAttribute('title')).toBe('KI-Einstellungen: keine KI aktiv');
    cleanup();
    kat.byok = EIGENE;
    zeige('/');
    const eigene = screen.getByRole('button', { name: 'KI-Einstellungen: eigene KI aktiv (mein-modell)' });
    expect(eigene.getAttribute('data-ki')).toBe('eigene');
  });
});

describe('Dialog KI-Einstellungen', () => {
  it('breit: Fokus in den Dialog, Tab bleibt drin, Esc schließt und gibt den Fokus zurück', () => {
    setzeBreite(1280);
    zeige('/');
    const knopf = screen.getByRole('button', { name: 'KI-Einstellungen: keine KI aktiv' });
    knopf.focus();
    fireEvent.click(knopf);
    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);
    const f = Array.from(dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled])'));
    f[f.length - 1].focus();
    expect(fireEvent.keyDown(document.activeElement!, { key: 'Tab' })).toBe(false);
    expect(document.activeElement).toBe(f[0]);
    expect(fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: true })).toBe(false);
    expect(document.activeElement).toBe(f[f.length - 1]);
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(knopf);
  });
});

describe('Matrix-Gruppen', () => {
  const basis = { auswahl: {}, vorlageAktiv: null, mindest: 15, onVorlage() {}, onMerkmal() {}, onMindest() {}, onZuruecksetzen() {} };
  const gruppe = (i: number) => document.querySelectorAll('details.mx-gruppe')[i] as HTMLDetailsElement;
  it('von Hand geöffnete Gruppen bleiben nach der Suche offen, die anderen zu', () => {
    expect(MERKMAL_GRUPPEN.length).toBeGreaterThan(1);
    const { rerender } = render(<MatrixAuswahlPanel {...basis} suche="" />);
    expect(gruppe(1).open).toBe(false);
    gruppe(1).open = true;
    fireEvent(gruppe(1), new Event('toggle'));
    rerender(<MatrixAuswahlPanel {...basis} suche="sprach" />);
    const sichtbar = Array.from(document.querySelectorAll<HTMLDetailsElement>('details.mx-gruppe'));
    expect(sichtbar.length).toBeGreaterThan(0);
    expect(sichtbar.every((d) => d.open)).toBe(true);
    rerender(<MatrixAuswahlPanel {...basis} suche="" />);
    expect(gruppe(1).open).toBe(true);
    expect(gruppe(0).open).toBe(false);
  });
});

describe('Rollposition bei ersetzender Navigation', () => {
  function Steuerung() {
    const nav = useNavigate();
    const [, setParams] = useSearchParams();
    return (
      <>
        <button onClick={() => nav('/katalog', { replace: true })}>ersetzen</button>
        <button onClick={() => setParams({ q: 'x' }, { replace: true })}>filtern</button>
        <button onClick={() => nav('/katalog/belege', { replace: true, state: { oeffnen: true } })}>kachel</button>
      </>
    );
  }
  const los = () =>
    render(
      <MemoryRouter initialEntries={['/katalog/methoden']}>
        <Layout>
          <Routes>
            <Route path="*" element={<Steuerung />} />
          </Routes>
        </Layout>
      </MemoryRouter>
    );
  it('ersetzt auf eine andere Seite: oben; gleiche Seite oder Kachel-Zustand: Position bleibt', () => {
    const nachOben = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    los();
    nachOben.mockClear();
    fireEvent.click(screen.getByText('filtern'));
    expect(nachOben).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('kachel'));
    expect(nachOben).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('ersetzen'));
    expect(nachOben).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
  });
});
