import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { createMatcher, createValidator } from '../src/index.js';
import { compileSituationssignale } from '../src/situationssignale.js';
import { schrittwahl } from '../src/zuordnung.js';
import type { Stundenwerte } from '../src/elementgewichte.js';
import type { AblaufMatchResult, MatchRequest, Situationssignal } from '../src/types.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));
const lese = compileSituationssignale(D.schemes);
const gilt = (signal: string, stunde?: Stundenwerte, text = 'stunde zu einem thema') =>
  lese({ text, felder: {}, bereich: '', kettePruefung: false, technikNichtGefragt: false, schrittWissensart: [], stunde }).gilt(signal);

describe('Ein Anlass gilt auch, wenn die Merkmale der Stunde ihn zeigen', () => {
  const FAELLE: [string, Stundenwerte][] = [
    ['kreativ', { kreativitaet: { eigenes: 1 } }],
    ['kontroverse', { strittigkeit: { strittig: 1 } }],
    ['kontroverse', { ausgangspunkt: { streitfrage: 1 } }],
    ['debatte', { arbeitsgegenstand: { positionen: 1 } }],
    ['theater', { spielform: { rolle: 1 } }],
    ['karikatur', { material: { 'bild-film': 1 }, arbeitsgegenstand: { 'werk-medium': 1 } }],
    ['medienproduktion', { produktart: { digital: 1 }, zielart: { gestalten: 1 } }]
  ];
  it.each(FAELLE)('%s %j', (signal, stunde) => {
    expect(gilt(signal, stunde)).toBe(true);
    expect(gilt(signal)).toBe(false);
  });
  it('alle genannten Merkmale müssen zutreffen: Bildmaterial allein ist keine Bildanalyse', () => {
    expect(gilt('karikatur', { material: { 'bild-film': 1 } })).toBe(false);
  });
  it('ein gelesener Wert zählt ab der Hälfte', () => {
    expect(gilt('kreativ', { kreativitaet: { eigenes: 0.5, wiedergabe: 0.5 } })).toBe(true);
    expect(gilt('kreativ', { kreativitaet: { eigenes: 0.4, wiedergabe: 0.6 } })).toBe(false);
  });
  it('Wörter im Text gelten weiter', () => expect(gilt('kreativ', undefined, 'ideen sammeln')).toBe(true));
  it('jedes genannte Merkmal und jeder Wert steht im Merkmalskatalog', () => {
    const werte = D.schemes.find((s) => s.id === 'situationssignal')!.werte as Situationssignal[];
    const bedingungen = werte.flatMap((w) => [w, ...(w.oder ?? [])]).flatMap((b) => Object.entries(b.merkmale ?? {}));
    expect(bedingungen.length).toBeGreaterThan(0);
    for (const [m, soll] of bedingungen) for (const w of soll) expect(D.elementwahl!.merkmale[m]?.werte, `${m}=${w}`).toHaveProperty(w);
  });
});

it('Schalter anlassMerkmale: Eine eigene Fortsetzung schreiben führt auch ohne das Wort „kreativ“ zum kreativen Schreiben', () => {
  const M = createMatcher(D, createValidator(D));
  const a = { modus: 'ablauf', text: 'Deutsch Klasse 7: Eine Fortsetzung zu einer Erzählung verfassen', merkmale: { kreativitaet: 'eigenes' }, zielart: 'gestalten' } as unknown as MatchRequest;
  const methoden = () => (M.zuordnen(a) as AblaufMatchResult).schritte!.map((s) => s.baustein);
  const vorher = schrittwahl.anlassMerkmale;
  try {
    schrittwahl.anlassMerkmale = false;
    expect(methoden()).not.toContain('kreatives-schreiben');
    schrittwahl.anlassMerkmale = true;
    expect(methoden()).toContain('kreatives-schreiben');
  } finally {
    schrittwahl.anlassMerkmale = vorher;
  }
});
