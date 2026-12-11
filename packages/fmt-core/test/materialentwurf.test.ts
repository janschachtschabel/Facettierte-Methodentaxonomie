/**
 * Materialanbindung, Entwurfsstand (Vorabkonzept 11.12.2026): Vokabulare und Auszeichnung der Methoden unter data/entwurf.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { loadFmt4Data } from '../src/fmt4/laden.js';
import { methodenFuerMaterialpruefung, bedarfWiderspruch, pruefeMaterialEntwurf, type MaterialAuszeichnung } from '../src/materialentwurf.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const DATA = path.join(ROOT, 'data');
const D = loadFmtData(DATA);
const METHODEN = methodenFuerMaterialpruefung(loadFmt4Data(DATA).methoden);
const kopie = (): MaterialAuszeichnung => JSON.parse(JSON.stringify(D.materialEntwurf!.auszeichnung));
const pruefe = (a: MaterialAuszeichnung) => pruefeMaterialEntwurf(D.materialEntwurf!.vokabulare, a, METHODEN, D.weiterleitungen);

describe('Materialentwurf (data/entwurf)', () => {
  it('wird geladen und ist als Entwurf gekennzeichnet', () => {
    expect(D.materialEntwurf).toBeTruthy();
    expect(D.materialEntwurf!.auszeichnung.status).toBe('entwurf');
    expect(D.materialEntwurf!.vokabulare.status).toMatch(/^Entwurf/);
    expect(D.materialEntwurf!.vokabulare.vokabulare.map((v) => [v.id, v.werte.length])).toEqual([
      ['materialbedarf', 4],
      ['materialfunktion', 11],
      ['materialherkunft', 6],
      ['materialanforderung', 8]
    ]);
  });

  it('ist gültig und deckt genau die 345 Methoden ab', () => {
    expect(pruefe(D.materialEntwurf!.auszeichnung)).toEqual([]);
    expect(Object.keys(D.materialEntwurf!.auszeichnung.methoden).sort()).toEqual(D.bausteine.map((b) => b.kennung).sort());
  });

  it('hat keine offenen Prüfpunkte mehr', () => {
    const offen = Object.entries(D.materialEntwurf!.auszeichnung.methoden).filter(([, e]) => e.pruefen).map(([k]) => k);
    expect(offen).toEqual([]);
  });

  it('meldet unbekannte Werte, falsche Schritte, Lernprodukt-Regeln, zu viele Anforderungen und alte Kennungen', () => {
    const a = kopie();
    a.methoden['gruppenpuzzle'].plaetze = [
      { schritt: 2, funktion: 'zauber', herkunft: 'thema' },
      { schritt: 99, funktion: 'information', herkunft: 'thema' },
      { schritt: 2, funktion: 'information', herkunft: 'thema', aus_schritt: 1 },
      { schritt: 3, funktion: 'struktur', herkunft: 'lernprodukt' },
      { schritt: 3, funktion: 'struktur', herkunft: 'lernprodukt', aus_schritt: 3 },
      { schritt: 4, funktion: 'pruefung', herkunft: 'thema', anforderung: ['kurz', 'mit-loesung', 'gestuft'] },
      { schritt: 4, funktion: 'pruefung', herkunft: 'thema', je: 'klasse' as never }
    ];
    a.methoden['gruppenpuzzle'].bedarf = 'viel';
    a.methoden['gruppenpuzzle'].herkunft = ['thema'];
    const alt = Object.keys(D.weiterleitungen ?? {})[0];
    a.methoden[alt] = { bedarf: 'keins', herkunft: [] };
    const f = pruefe(a).join('\n');
    expect(f).toContain('gruppenpuzzle: unbekannter Bedarf viel');
    expect(f).toContain('gruppenpuzzle: Herkunft hat 1 Angaben, Material 2');
    expect(f).toContain('gruppenpuzzle Platz 1: unbekannte Funktion zauber');
    expect(f).toContain('gruppenpuzzle Platz 2: Schritt 99 fehlt');
    expect(f).toContain('gruppenpuzzle Platz 3: aus_schritt nur bei Herkunft lernprodukt');
    expect(f).not.toContain('gruppenpuzzle Platz 4'); // ohne aus_schritt: Lernprodukt aus einer früheren Phase des Plans
    expect(f).toContain('gruppenpuzzle Platz 5: aus_schritt 3 muss vor Schritt 3 liegen');
    expect(f).toContain('gruppenpuzzle Platz 6: höchstens 2 Anforderungen');
    expect(f).toContain('gruppenpuzzle Platz 7: unbekannte Menge klasse');
    expect(f).toContain(`${alt}: alte Kennung, gilt jetzt ${D.weiterleitungen![alt]}`);
  });

  it('meldet Widersprüche zwischen Bedarf, Herkunft und Plätzen', () => {
    expect(bedarfWiderspruch('x', 'keins', ['vorlage'])).toEqual(['x: Bedarf keins, aber Herkunft vorlage']);
    expect(bedarfWiderspruch('x', 'keins', ['allgemein', 'lernprodukt'])).toEqual([]);
    expect(bedarfWiderspruch('x', 'standardausstattung', ['allgemein', 'thema'])).toHaveLength(1);
    expect(bedarfWiderspruch('x', 'standardausstattung', ['allgemein', 'ausstattung'])).toEqual([]);
    expect(bedarfWiderspruch('x', 'speziell', ['thema'])).toEqual(['x: Bedarf speziell ohne Werkzeug oder Ausstattung']);
    expect(bedarfWiderspruch('x', 'speziell', ['thema', 'werkzeug'])).toEqual([]);
    const a = kopie();
    const k = Object.entries(a.methoden).find(([, e]) => (e.plaetze ?? []).length > 0 && !e.herkunft.includes('werkzeug'))![0];
    a.methoden[k].plaetze = [{ schritt: a.methoden[k].plaetze![0].schritt, funktion: 'werkzeug', herkunft: 'werkzeug' }];
    expect(pruefe(a).join('\n')).toContain(`${k} Platz 1: Herkunft werkzeug steht bei keiner Materialangabe`);
    (a.methoden[k] as { herkunft?: string[] }).herkunft = undefined;
    expect(pruefe(a).join('\n')).toContain(`${k}: Herkunft fehlt`);
  });

  it('gibt Methoden ohne Material (keins, standardausstattung) keine Materialplätze', () => {
    const a = kopie();
    const k = Object.entries(a.methoden).find(([, e]) => e.bedarf === 'standardausstattung')![0];
    a.methoden[k].plaetze = [{ schritt: 1, funktion: 'struktur', herkunft: 'allgemein' }];
    expect(pruefe(a).join('\n')).toContain(`${k}: Plätze nur bei Bedarf vorzubereiten oder speziell`);
  });

  it('zeichnet die 50 meistgenutzten Methoden mit Materialplätzen aus, wo sie Material brauchen', () => {
    const lauf = JSON.parse(fs.readFileSync(path.join(ROOT, 'evaluation', 'fmt4', 'app-etappe2.json'), 'utf8')) as { plaene: Record<string, string[]> };
    const zahl = new Map<string, number>();
    for (const plan of Object.values(lauf.plaene)) for (const e of plan) zahl.set(e.split(':')[0], (zahl.get(e.split(':')[0]) ?? 0) + 1);
    // Häufigkeit absteigend, bei Gleichstand nach Kennung (stabil).
    const top = [...zahl].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 50).map(([k]) => k);
    expect(top).toHaveLength(50);
    const ohne = top.filter((k) => {
      const e = D.materialEntwurf!.auszeichnung.methoden[k];
      return ['vorzubereiten', 'speziell'].includes(e.bedarf) && !(e.plaetze && e.plaetze.length);
    });
    expect(ohne).toEqual([]);
  });
});
