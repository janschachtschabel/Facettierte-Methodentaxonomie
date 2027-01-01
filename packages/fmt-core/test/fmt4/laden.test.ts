/**
 * FMT 4.1 – Lader: Facettenregister, Anfragevertrag, Profile und Vokabulare aus data/fmt4 (und den Quellen, auf die das
 * Register verweist).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadFmt4Data } from '../../src/fmt4/laden.js';
import { MEASURE_EFFORT_ORDER, MEASURE_LEVEL_ORDER } from '../../src/differentiationMetadata.js';
import { GRUNDLAGE_KLARTEXT } from '../../src/regeln.js';
import { KATALOG } from '../neuaufnahmen.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const D = loadFmt4Data(path.join(ROOT, 'data'));

describe('FMT 4.1 Lader', () => {
  it('lädt Register, Anfragevertrag und Profile', () => {
    expect(D.version).toBe('4.1.0');
    expect(D.facetten).toHaveLength(65);
    expect(D.szenarioFacetten.length).toBeGreaterThan(0);
    expect(D.anfragevertrag).toHaveLength(58);
    expect(D.methoden).toHaveLength(KATALOG);
    expect(D.methoden.every((m) => typeof m.kennung === 'string' && Array.isArray(m.aussagen))).toBe(true);
  });

  it('Vokabular-IDs: Schema, Schema/Gruppe, crosswalk:<datei>, FMT-3-Datei-ID, typisierung:<vokabular>', () => {
    expect(D.vokabulare.ansatz).toMatchObject({ id: 'ansatz', quelle: 'vocab' });
    expect(D.vokabulare['agentenrolle/lehrkraftrolle'].werte.map((w) => w.code)).toEqual(['instrukteur', 'moderator', 'coach', 'ko-lernende']);
    expect(D.vokabulare.agentenrolle.werte.length).toBeGreaterThan(4);
    expect(D.vokabulare['crosswalk:oeh-faecher']).toMatchObject({ quelle: 'crosswalk' });
    expect(D.vokabulare['crosswalk:oeh-didacticPlanningTools'].werte).toHaveLength(240);
    expect(D.vokabulare.actions).toMatchObject({ quelle: 'vokabulardatei' });
    expect(D.vokabulare['typisierung:instrument_classes'].werte.map((w) => w.code)).toContain('klasse.methode');
  });

  it('Wertelisten außerhalb des Registers sind Vokabulare und vollständig', () => {
    const codes = (id: string) => D.vokabulare[id].werte.map((w) => w.code).sort();
    expect(codes('grundlage')).toEqual(Object.keys(GRUNDLAGE_KLARTEXT).sort());
    expect(codes('umsetzungsebene')).toEqual(Object.keys(MEASURE_LEVEL_ORDER).sort());
    expect(codes('vorbereitungsaufwand')).toEqual(Object.keys(MEASURE_EFFORT_ORDER).sort());
    expect(D.vokabulare['w-feld'].werte).toHaveLength(9);
    const ketten = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ketten.json'), 'utf8')) as Array<{ schritte: Array<{ aufgabentyp?: string[] }> }>;
    expect([...new Set(ketten.flatMap((k) => k.schritte.flatMap((x) => x.aufgabentyp ?? [])))].sort()).toEqual(codes('aufgabentyp'));
  });

  it('Werte tragen Bezeichnung, Definition, altLabels und Verweise', () => {
    const sek1 = D.vokabulare.bildungsstufe.werte.find((w) => w.code === 'sek1')!;
    expect(sek1).toMatchObject({ label: 'Sekundarstufe I', altLabels: [] });
    expect(sek1.verweise).toEqual([{ art: 'closeMatch', uri: 'http://w3id.org/openeduhub/vocabs/educationalContext/sekundarstufe_1' }]);
    const orientierung = D.vokabulare.lernfunktion.werte.find((w) => w.code === 'orientierung')!;
    expect(orientierung.altLabels).toContain('Einstieg');
    const scaffold = D.vokabulare.support_types.werte.find((w) => w.code === 'support.scaffold')!;
    expect(scaffold.definition).toBeTruthy();
    const fach = D.vokabulare['crosswalk:oeh-faecher'].werte.find((w) => w.code === '020')!;
    expect(fach).toMatchObject({ label: 'Arbeitslehre', verweise: [{ art: 'uri', uri: 'http://w3id.org/openeduhub/vocabs/discipline/020' }] });
    expect(fach.altLabels).toContain('Polytechnik');
  });
});
