import { describe, expect, it } from 'vitest';
import {
  anspruchsbandAusNiveau,
  bandPassungScore,
  createMatcher,
  createValidator,
  pruefeHandlungBandPlausibilitaet
} from '../src/index.js';
import { loadFmtData } from '../src/load-data.js';
import path from 'node:path';

const DATA_DIR = path.resolve(import.meta.dirname, '..', '..', '..', 'data');
const data = loadFmtData(DATA_DIR);
const validator = createValidator(data);
const matcher = createMatcher(data, validator);

describe('Taxonomie-Vollausnutzung: Felder, Bloom/DQR, Ranking und Auszeichnungsgrad', () => {
  it('registriert weltbezug, repraesentation, feedback, sequenz, rolle, lernzielniveau und dqr als gueltige Anfragefelder', () => {
    const felder = new Set(matcher.felder().map((f) => f.feld));
    for (const f of ['weltbezug', 'repraesentation', 'feedback', 'sequenz', 'rolle', 'lernzielniveau', 'dqr']) {
      expect(felder.has(f), `Feld ${f} fehlt in matcher.felder()`).toBe(true);
    }
  });

  it('bevorzugt Methoden mit passendem weltbezug, repraesentation, feedback und lernzielniveau; dqr verschiebt die Methodenwahl nicht', () => {
    const rEnaktiv = matcher.zuordnen({ modus: 'phase', lernfunktion: ['erwerb'], repraesentation: ['enaktiv'] });
    expect(rEnaktiv.modus).toBe('phase');
    if (rEnaktiv.modus === 'phase') {
      const top = data.bausteine.find((b) => b.kennung === rEnaktiv.vorschlaege[0]?.baustein);
      expect(top?.repraesentation).toContain('enaktiv');
    }

    const rPeer = matcher.zuordnen({ modus: 'phase', lernfunktion: ['diagnose'], feedback: ['peer'] });
    expect(rPeer.modus).toBe('phase');
    if (rPeer.modus === 'phase') {
      const top = data.bausteine.find((b) => b.kennung === rPeer.vorschlaege[0]?.baustein);
      expect(top?.feedback).toContain('peer');
    }

    const rSelbst = matcher.zuordnen({ modus: 'phase', lernfunktion: ['metakognition'], weltbezug: ['selbst'] });
    expect(rSelbst.modus).toBe('phase');
    if (rSelbst.modus === 'phase') {
      const top = data.bausteine.find((b) => b.kennung === rSelbst.vorschlaege[0]?.baustein);
      expect(top?.weltbezug).toContain('selbst');
    }

    const rBloom = matcher.zuordnen({ modus: 'phase', lernfunktion: ['anwendung'], lernzielniveau: ['erschaffen'] });
    expect(rBloom.modus).toBe('phase');
    if (rBloom.modus === 'phase') {
      const top = data.bausteine.find((b) => b.kennung === rBloom.vorschlaege[0]?.baustein);
      expect(top?.lernzielniveau).toContain('erschaffen');
    }

    // FMT 4.0: DQR/EQR ist keine Methodeneigenschaft mehr (Konstruktfehler, siehe data/fmt4/migration/bericht.json).
    // Ein explizit genanntes DQR-Niveau bleibt Kontext der Anfrage und verschiebt die Methodenwahl nicht.
    const ohneDqr = matcher.zuordnen({ modus: 'phase', lernfunktion: ['verstehen'] });
    const rDqr = matcher.zuordnen({ modus: 'phase', lernfunktion: ['verstehen'], dqr: ['dqr-6'] });
    expect(rDqr.modus).toBe('phase');
    if (rDqr.modus === 'phase' && ohneDqr.modus === 'phase') {
      expect(rDqr.vorschlaege.map((v) => v.baustein)).toEqual(ohneDqr.vorschlaege.map((v) => v.baustein));
    }
  });

  it('wertet rein visuelle Methoden (z. B. stummer-impuls) bei blinden/sehbehinderten Lernenden ab', () => {
    const res = matcher.zuordnen({
      modus: 'phase',
      lernfunktion: ['orientierung'],
      text: 'Geografie Klasse 7, tastbare Reliefkarten nutzen, 7 blinde und sehbehinderte Jugendliche'
    });
    expect(res.modus).toBe('phase');
    if (res.modus === 'phase') {
      expect(res.vorschlaege[0]?.baustein).not.toBe('stummer-impuls');
    }
  });

  it('zeichnet alle 340 Methoden mit lernzielniveau (Bloom), keine mit dqr (FMT 4.0), sowie erhoehten Quoten fuer schriftbedarf, raumbedarf, fachausstattungArt und sequenz aus', () => {
    const methoden = data.bausteine.filter((b) => b.eintragsart !== 'hilfe');
    const mitBloom = methoden.filter((b) => (b.lernzielniveau || []).length > 0).length;
    const mitDqr = methoden.filter((b) => (b.dqr || []).length > 0).length;
    const mitSchrift = methoden.filter((b) => (b.schriftbedarf || []).length > 0).length;
    const mitRaum = methoden.filter((b) => (b.raumbedarf || []).length > 0).length;
    const mitFachArt = methoden.filter((b) => Boolean(b.fachausstattungArt)).length;
    const mitSequenz = methoden.filter((b) => (b.sequenz || []).length > 0).length;
    const mitBetreuung = methoden.filter((b) => Boolean(b.betreuungshinweis)).length;
    const mitTeam = methoden.filter((b) => b.teamMin != null && b.teamMax != null).length;

    expect(mitBloom).toBe(methoden.length);
    expect(mitDqr).toBe(0);
    expect(mitSchrift).toBeGreaterThanOrEqual(150);
    // 2026-12-26: 15 Methoden verlangten einen Schreibplatz, den sie nicht brauchen (KORREKTUREN.md); leer heißt „kein besonderer Bedarf“.
    expect(mitRaum).toBeGreaterThanOrEqual(160);
    expect(mitFachArt).toBeGreaterThanOrEqual(9);
    expect(mitSequenz).toBeGreaterThanOrEqual(270);
    expect(mitBetreuung).toBeGreaterThanOrEqual(30);
    expect(mitTeam).toBeGreaterThanOrEqual(150);
  });

  it('bildet Niveausysteme ueberlappend auf das 3-Stufen-Anspruchsband ab und haelt DQR/GER/Krathwohl/Dreyfus als Kontext frei', () => {
    expect(anspruchsbandAusNiveau({ system: 'bloom_revidiert', stufe: 'verstehen' })).toEqual([1, 2]);
    expect(anspruchsbandAusNiveau({ system: 'bloom_revidiert', stufe: 'analysieren' })).toEqual([2, 3]);
    expect(anspruchsbandAusNiveau({ system: 'kmk_afb', stufe: 'III' })).toEqual([3]);
    expect(anspruchsbandAusNiveau({ system: 'psychomotorisch_dave', stufe: 'praezision' })).toEqual([2]);
    expect(anspruchsbandAusNiveau({ system: 'motorik_meinel_schnabel', stufe: 'feinkoordination' })).toEqual([2]);
    expect(anspruchsbandAusNiveau({ system: 'miller', stufe: 'zeigt_wie' })).toEqual([2]);
    expect(anspruchsbandAusNiveau({ system: 'solo', stufe: 'erweitert_abstrakt' })).toEqual([3]);

    // Kontextsysteme werden bewusst NICHT aufs Anspruchsband abgebildet
    expect(anspruchsbandAusNiveau({ system: 'dqr', stufe: 'dqr-6' })).toEqual([]);
    expect(anspruchsbandAusNiveau({ system: 'ger', stufe: 'b2' })).toEqual([]);
    expect(anspruchsbandAusNiveau({ system: 'affektiv_krathwohl', stufe: 'werten' })).toEqual([]);
    expect(anspruchsbandAusNiveau({ system: 'dreyfus', stufe: 'kompetent' })).toEqual([]);
  });

  it('wendet die asymmetrische Band-Regel (hoeher geht nach unten) und die Handlung-Band-Plausibilitaet an', () => {
    // Band 3 Methode auf Band 2 Anfrage -> kein Malus ("hoeher geht nach unten")
    expect(bandPassungScore([2], 3).delta).toBeLessThanOrEqual(0);
    // Band 1 Methode auf Band 3 Anfrage -> sanfter Malus + Hinweis "Anspruch ueber die Aufgabe heben"
    const lowOnHigh = bandPassungScore([3], 1);
    expect(lowOnHigh.delta).toBeGreaterThan(0);
    expect(lowOnHigh.hinweis).toContain('Anspruch über die Aufgabe heben');

    // Unplausible Kombination (Abrufen auf Band 3) -> Rueckfrage statt Ausschluss
    expect(pruefeHandlungBandPlausibilitaet('act.recall', [3])).toContain('Rückfrage zum Niveau');
    expect(pruefeHandlungBandPlausibilitaet('act.judge', [3])).toBeNull();

    // Matcher akzeptiert strukturiertes niveau-Tupel ohne Fehler (nur Rangfolge, kein Ausschluss)
    const res = matcher.zuordnen({
      modus: 'phase',
      lernfunktion: ['verstehen'],
      niveau: { system: 'kmk_afb', stufe: 'III', herkunft: 'lehrkraft' }
    });
    expect(res.modus).toBe('phase');
    if (res.modus === 'phase') {
      expect(res.vorschlaege.length).toBeGreaterThan(0);
    }
  });
});
