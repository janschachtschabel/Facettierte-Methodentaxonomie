/** Eingaben des Phasentext-Modells aus der Anfrage der Ausarbeitung: dasselbe Format wie im Training (scripts/phasentexte/plane.mts). */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadCatalogStore } from '../src/catalog-store.js';
import { phasentextEingaben, zieleFuerPhasentext } from '../src/llm/phasentext-eingaben.js';
import { buildDeterministicThematicTable } from '../src/routes/assistant.js';

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'dist-data');
const store = loadCatalogStore(DIST);
store.textmodell = null;

const arrangement = { name: 'Test', zieltyp: undefined, kontext: { bildungsstufe: 'sek1' }, ablauf: [] } as never;
const phasen = [
  { key: 'step-0', orderLabel: '1', phaseLabel: 'Einstieg', durationMin: 10, methodId: 'blitzlicht', methodName: 'Blitzlicht' },
  { key: 'step-1', orderLabel: '2', phaseLabel: 'Erarbeitung', durationMin: 25, methodId: 'partnerpuzzle', methodName: 'Partnerpuzzle' },
  { key: 'step-2', orderLabel: '3', phaseLabel: 'Wiederholung', durationMin: 0, methodId: 'blitzlicht', methodName: 'Blitzlicht', wiederkehr: true, dauerAusserhalbMin: 10 },
  { key: 'step-3', orderLabel: '4', phaseLabel: 'Sicherung', durationMin: 10, methodId: 'blitzlicht', methodName: 'Blitzlicht' }
];

describe('Eingaben des Phasentext-Modells', () => {
  const body = {
    arrangement,
    thema: 'Weimarer Republik',
    fach: 'Geschichte',
    lernziele: '- Ursachen des Scheiterns nennen\n- Quellen vergleichen;\n3. Urteil begründen\n- viertes Ziel',
    phasen,
    oerRessourcen: [
      { stepKey: 'step-1', titel: 'Die Verfassung #weimar https://x.de', inhaltstyp: 'Arbeitsblatt', beschreibung: 'Text zur Verfassung' },
      { stepKey: 'step-1', titel: 'Zweites', inhaltstyp: 'Video' },
      { stepKey: 'step-1', titel: 'Drittes' }
    ]
  };
  const tabelle = buildDeterministicThematicTable(store, body as never);
  const eingaben = phasentextEingaben(store, body as never, tabelle);

  it('lässt Wiederholungen ohne Minuten aus und zählt die übrigen Phasen', () => {
    expect(eingaben.map((e) => e.key)).toEqual(['step-0', 'step-1', 'step-3']);
    expect(eingaben[0].eingabe).toContain('Phase 1 von 3: Einstieg, 10 Minuten');
    expect(eingaben[2].eingabe).toContain('Phase 3 von 3: Sicherung');
  });

  it('nennt Thema, Fach, Stufe als Bereich, höchstens drei Ziele und die Nachbarn', () => {
    const e = eingaben[1].eingabe;
    expect(e).toMatch(/^Thema: Weimarer Republik\nFach: Geschichte\nStufe: Sekundarstufe I\nZiele: Ursachen des Scheiterns nennen; Quellen vergleichen; Urteil begründen\n/);
    expect(e).toContain('\nMethode: Partnerpuzzle.');
    expect(e).toMatch(/\nDavor: Einstieg mit Blitzlicht-Runde\. Schnelle/);
    expect(e).toMatch(/\nDanach: Sicherung mit Blitzlicht-Runde\./);
    expect(e).toMatch(/\nPhase 2 von 3: Erarbeitung, 25 Minuten, Einzel, Partner\n/);
    expect(e).toMatch(/\nSchritte: 1\. .+ 2\. /);
    expect(e).toMatch(/\nLehrkraft: .*„Weimarer Republik“.*\nLernende: .+/);
  });

  it('nimmt höchstens zwei Materialien der Phase, ohne Links und Schlagwortmarken', () => {
    expect(eingaben[1].eingabe).toContain('\nMaterial: Die Verfassung (Arbeitsblatt): Text zur Verfassung | Zweites (Video)\n');
    expect(eingaben[0].eingabe).toContain('\nMaterial: keines\n');
  });

  it('liest Ziele aus Zeilen oder Strichpunkten', () => {
    expect(zieleFuerPhasentext('a; b')).toEqual(['a', 'b']);
    expect(zieleFuerPhasentext(undefined)).toEqual([]);
    expect(zieleFuerPhasentext('**Ziel:** Brüche kürzen.')).toEqual(['Ziel: Brüche kürzen']);
  });
});
