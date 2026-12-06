import { describe, expect, it } from 'vitest';
import { createMatcher, createValidator } from '../src/index.js';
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

  it('bevorzugt Methoden mit passendem weltbezug, repraesentation, feedback, lernzielniveau und dqr', () => {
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

    const rDqr = matcher.zuordnen({ modus: 'phase', lernfunktion: ['verstehen'], dqr: ['dqr-6'] });
    expect(rDqr.modus).toBe('phase');
    if (rDqr.modus === 'phase') {
      const top = data.bausteine.find((b) => b.kennung === rDqr.vorschlaege[0]?.baustein);
      expect(top?.dqr).toContain('dqr-6');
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

  it('zeichnet alle 340 Methoden vollstaendig mit lernzielniveau (Bloom) und dqr (DQR/EQR) sowie erhoehten Quoten fuer schriftbedarf, raumbedarf, fachausstattungArt und sequenz aus', () => {
    const methoden = data.bausteine.filter((b) => b.eintragsart !== 'hilfe');
    const mitBloom = methoden.filter((b) => (b.lernzielniveau || []).length > 0).length;
    const mitDqr = methoden.filter((b) => (b.dqr || []).length > 0).length;
    const mitSchrift = methoden.filter((b) => (b.schriftbedarf || []).length > 0).length;
    const mitRaum = methoden.filter((b) => (b.raumbedarf || []).length > 0).length;
    const mitFachArt = methoden.filter((b) => Boolean(b.fachausstattungArt)).length;
    const mitSequenz = methoden.filter((b) => (b.sequenz || []).length > 0).length;

    expect(mitBloom).toBe(methoden.length);
    expect(mitDqr).toBe(methoden.length);
    expect(mitSchrift).toBeGreaterThanOrEqual(150);
    expect(mitRaum).toBeGreaterThanOrEqual(175);
    expect(mitFachArt).toBeGreaterThanOrEqual(9);
    expect(mitSequenz).toBeGreaterThanOrEqual(270);
  });
});
