import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { baueSuchkernBundle, loadSuchkernData } from '../src/suchkern/laden.js';
import { SICHT_REIHENFOLGE } from '../src/suchkern/typen.js';
import { suchkern } from '../src/index.js';
import { KATALOG } from './neuaufnahmen.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HERE, '..', '..', '..', 'data');
const F3 = loadSuchkernData(DATA);
const D = loadFmtData(DATA);
const alleAussagen = F3.methoden.flatMap((m) => m.merkmale.map((a) => ({ kennung: m.kennung, ...a })));

describe('Engine-Daten aus data/fmt4 (Profile, Bausteine, Vokabulare)', () => {
  // Since 9f74729 (FMT 4.1) the app's catalog and package version is 4.1.0; the FMT 3 display keeps 3.2.9 until step 4
  // (data/fmt4/uebergang/stand.json). The checksum of the reference package is no longer checked (PR 3).
  it('lädt den Stand 3.2.9 der Anzeige; Paket- und Datenversion der App sind 4.1.0', () => {
    expect(F3.version).toBe('3.2.9');
    expect(D.VERSION).toBe('4.1.0');
    expect((JSON.parse(fs.readFileSync(path.join(DATA, '..', 'package.json'), 'utf8')) as { version: string }).version).toBe('4.1.0');
  });

  // Zusammenführungen Z1–Z3 (Jan, 2026-12-02) und die Katalog-Dublette simulationsspiel-digital (Jan, 2026-12-04): Die
  // aufgegangenen Methoden haben kein Profil; ihre Kennungen führen über data/weiterleitungen.json zur behaltenen.
  const AUFGEGANGEN = {
    partnerinterview: 'drei-schritt-interview',
    'quellenkritik-check': 'quellenkritik-faktencheck',
    kopfstandmethode: 'reverse-brainstorming',
    'simulationsspiel-digital': 'planspiel-simulation-computer'
  };

  it('eine Methode je Profil (data/fmt4/methoden), nach Kennung, je mit Baustein gleicher Kennung; keine aufgegangene', () => {
    const profile = fs.readdirSync(path.join(DATA, 'fmt4', 'methoden')).filter((f) => f.endsWith('.json'));
    expect(F3.methoden.length).toBe(profile.length);
    expect(F3.methoden.length).toBe(KATALOG);
    const kennungen = F3.methoden.map((m) => m.kennung);
    expect(kennungen).toEqual([...kennungen].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
    expect([...kennungen].sort()).toEqual(D.bausteine.map((b) => b.kennung).sort());
    expect(kennungen.filter((k) => k in AUFGEGANGEN)).toEqual([]);
    for (const [alt, neu] of Object.entries(AUFGEGANGEN)) expect(D.weiterleitungen?.[alt], alt).toBe(neu);
  });

  it('Ziele einer Zusammenführung tragen Name und Alternativnamen der aufgegangenen Methoden als Suchnamen (kuration.fmt3.suchnamen)', () => {
    const mit = Object.fromEntries(F3.methoden.filter((m) => m.suchnamen).map((m) => [m.kennung, m.suchnamen!]));
    expect(Object.keys(mit).sort()).toEqual([...new Set(Object.values(AUFGEGANGEN))].sort());
    expect(mit['drei-schritt-interview']).toContain('Partnerinterview');
    expect(mit['reverse-brainstorming']).toContain('Kopfstandmethode (Umkehrtechnik)');
  });

  it('liest kein <dataDir>/fmt3: lädt aus einer Kopie ohne den Ordner', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fmt4-engine-'));
    try {
      for (const d of ['fmt4', 'bausteine', 'crosswalk']) fs.cpSync(path.join(DATA, d), path.join(tmp, d), { recursive: true });
      for (const f of ['vocab.json', 'weiterleitungen.json']) fs.copyFileSync(path.join(DATA, f), path.join(tmp, f));
      expect(fs.existsSync(path.join(tmp, 'fmt3'))).toBe(false);
      const kopie = loadSuchkernData(tmp);
      expect(kopie.methoden.map((m) => m.kennung)).toEqual(F3.methoden.map((m) => m.kennung));
      expect(kopie.typisierung?.methoden).toEqual(F3.typisierung?.methoden);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }, 60_000);

  it('jede Aussage nennt ein Merkmal der Taxonomie; alle ungeprüft; jede Methode mit KI-Kuration', () => {
    const ids = new Set(F3.merkmale.map((m) => m.id));
    expect(alleAussagen.filter((a) => !ids.has(a.merkmal))).toEqual([]);
    expect(alleAussagen.length).toBeGreaterThan(10000);
    expect(alleAussagen.every((a) => a.review === 'unreviewed')).toBe(true);
    for (const m of F3.methoden) expect(m.ki_kuration?.status, m.kennung).toBe('ki_geprueft');
  });

  it('55 Merkmale F01–F55, sechs Sichten, jedes Merkmal mit genau einer Standardsicht', () => {
    expect(F3.merkmale.map((m) => m.id)).toEqual(Array.from({ length: 55 }, (_, i) => `F${String(i + 1).padStart(2, '0')}`));
    expect(Object.keys(F3.sichten.views).sort()).toEqual([...SICHT_REIHENFOLGE].sort());
    for (const m of F3.merkmale) {
      const z = F3.sichten.assignments.filter((a) => a.attribute_id === m.id);
      expect(z.length, m.id).toBe(1);
      expect(SICHT_REIHENFOLGE as readonly string[]).toContain(z[0].default_view);
    }
    expect(F3.sichten.assignments.length).toBe(55);
  });

  it('54 Vokabulare wie im Register', () => {
    const register = JSON.parse(fs.readFileSync(path.join(DATA, 'fmt4', 'vokabulare', 'register.json'), 'utf8')) as {
      vocabularies: { id: string }[];
    };
    expect(F3.vokabulare.length).toBe(54);
    expect(F3.vokabulare.map((v) => v.id).sort()).toEqual(register.vocabularies.map((v) => v.id).sort());
  });

  it('jeder Begriffswert mit Vokabularpräfix existiert im Vokabular (lokale Begriffe „lokal:…“ ausgenommen)', () => {
    const begriffe = new Set(F3.vokabulare.flatMap((v) => v.terms.map((t) => t.id)));
    const BEGRIFF = /^[a-z_]+\.[a-z_]+$/;
    const werte: string[] = [];
    for (const a of alleAussagen) {
      if (typeof a.wert === 'string') werte.push(a.wert);
      else if (a.wert && typeof a.wert === 'object') for (const v of Object.values(a.wert)) if (typeof v === 'string') werte.push(v);
    }
    const lokal = werte.filter((w) => w.startsWith('lokal:'));
    expect(lokal.length).toBeGreaterThan(0);
    const unbekannt = [...new Set(werte.filter((w) => BEGRIFF.test(w) && !begriffe.has(w)))];
    expect(unbekannt).toEqual([]);
    expect(werte.filter((w) => BEGRIFF.test(w)).length).toBeGreaterThan(1000);
  });

  it('kein Vorschlag hat die Rolle Bedingung; alle Aussagen ungeprüft', () => {
    expect(alleAussagen.filter((a) => a.status === 'vorschlag' && a.rolle === 'bedingung')).toEqual([]);
    expect(new Set(alleAussagen.map((a) => a.review))).toEqual(new Set(['unreviewed']));
  });

  it('Eingabevertrag, Oberflächentexte und Regeln sind geladen', () => {
    expect(F3.eingabevertrag.id).toBe('fmt-eingabevertrag');
    expect(F3.eingabevertrag.kategorien.handlung.werte).toBe('vokabular:actions');
    expect(F3.uiTexte.id).toBe('fmt-ui-texte');
    expect(F3.regeln.suche.version).toBe('3.0.0');
    expect(Object.keys(F3.schemas)).toContain('antwort_3.0.schema.json');
    expect(F3.altwerte.lernfunktion.werte.orientierung).toBe('Orientierung & Motivierung');
  });

  it('sieben Beispielanfragen mit Referenzantwort; keine Kuration', () => {
    expect(F3.beispiele.map((b) => b.id)).toEqual(['B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07']);
    expect(F3.beispiele[0].name).toBe('01_suche_zielpassung');
    expect(F3.beispiele.every((b) => b.eingabe.id === b.id && typeof b.antwort === 'object')).toBe(true);
    expect(F3.kuratiert).toBeUndefined();
  });

  it('Bündel für die Web-App: alles außer operativ', () => {
    const b = baueSuchkernBundle(F3);
    // Aufgegangene Methoden führt die App nicht mehr.
    expect(b.methoden.length).toBe(KATALOG);
    expect(b.methoden.some((m) => m.kennung in AUFGEGANGEN)).toBe(false);
    expect(b.methoden.every((m) => !('operativ' in m))).toBe(true);
    expect(b.methoden[0].merkmale).toEqual(F3.methoden.find((m) => m.kennung === b.methoden[0].kennung)!.merkmale);
    expect(b.merkmale).toBe(F3.merkmale);
    // Das Original bleibt unverändert.
    expect(F3.methoden.every((m) => Array.isArray(m.operativ) && m.operativ.length > 0)).toBe(true);
  });

  it('loadFmtData bleibt ohne fmt3-Feld; suchkern ist als Namensraum exportiert, der Lader (node:fs) nicht', () => {
    expect('fmt3' in D).toBe(false);
    expect(typeof suchkern.wertKlartext).toBe('function');
    expect(suchkern.SICHT_REIHENFOLGE).toEqual(SICHT_REIHENFOLGE);
    // Wie load-data: der Lader liest Dateien und gehört nicht in den Browser-Einstieg von @fmt/core.
    expect('loadSuchkernData' in suchkern).toBe(false);
  });
});
