/**
 * FMT 4.1 – Anzeige eines Methodenprofils nach W-Feldern (Methodenseite, Vergleich, Katalog der Web-App).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { loadFmt4Data } from '../../src/fmt4/laden.js';
import { fmt4 } from '../../src/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const F4 = loadFmt4Data(path.join(ROOT, 'data'));
const W = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'vocab.json'), 'utf8')).wfelder as fmt4.WFeld[];
const profil = (k: string) => F4.methoden.find((m) => m.kennung === k)!;
const anzeige = (k: string) => fmt4.profilAnzeige(profil(k), F4, W);

describe('profilAnzeige', () => {
  it('ordnet aktive Aussagen nach W-Feldern in der Reihenfolge des W-Rasters', () => {
    const a = anzeige('tps');
    expect(a).toMatchObject({ kennung: 'tps', name: profil('tps').name });
    const ids = a.felder.map((f) => f.wFeld);
    const reihenfolge = W.map((w) => w.id).filter((id) => ids.includes(id));
    expect(ids).toEqual(reihenfolge);
    const methode = a.felder.find((f) => f.wFeld === 'methode')!;
    expect(methode).toMatchObject({ label: 'Lehr- und Lernmethode', frage: 'Wie wird gelernt?' });
    const ansatz = methode.eintraege.find((e) => e.facette === 'method.approach')!;
    expect(ansatz).toMatchObject({ label: 'Didaktischer Ansatz', wert: 'kooperativ', rolle: 'angebot' });
    expect(ansatz.wertLabel).not.toBe('kooperativ');
    expect(ansatz.wertLabel.length).toBeGreaterThan(0);
  });

  it('kein leeres W-Feld, kein Eintrag ohne Klartext', () => {
    for (const p of F4.methoden) {
      const a = fmt4.profilAnzeige(p, F4, W);
      for (const f of a.felder) {
        expect(f.eintraege.length, `${p.kennung} ${f.wFeld}`).toBeGreaterThan(0);
        for (const e of f.eintraege) expect(e.wertLabel.trim(), `${p.kennung} ${e.facette}`).not.toBe('');
      }
    }
  });

  it('Vorschläge sind markiert, abgelöste und Historie fehlen', () => {
    const p = profil('quellenkritik-faktencheck');
    const vorschlaege = p.aussagen.filter((x) => x.stand === 'vorschlag').length;
    const alle = anzeige('quellenkritik-faktencheck').felder.flatMap((f) => f.eintraege);
    expect(alle.filter((e) => e.vorschlag).length).toBeGreaterThan(0);
    expect(alle.filter((e) => e.vorschlag).length).toBeLessThanOrEqual(vorschlaege * 3);
    expect(alle.every((e) => e.vorschlag === true || e.vorschlag === undefined)).toBe(true);
  });

  it('ungeeignete Werte tragen ungeeignet und Grund', () => {
    const p = F4.methoden.find((m) => m.aussagen.some((a) => a.eignung === 'not_recommended' && a.stand === 'aktiv'))!;
    const e = fmt4
      .profilAnzeige(p, F4, W)
      .felder.flatMap((f) => f.eintraege)
      .find((x) => x.ungeeignet);
    expect(e).toBeDefined();
    for (const q of F4.methoden) for (const x of fmt4.profilAnzeige(q, F4, W).felder.flatMap((f) => f.eintraege)) if (x.grund !== undefined) expect(typeof x.grund).toBe('string');
  });

  it('Wahrheitswerte, Zahlen und Records in Klartext', () => {
    expect(fmt4.wertKlartext(true, undefined)).toBe('ja');
    expect(fmt4.wertKlartext(false, undefined)).toBe('nein');
    expect(fmt4.wertKlartext(3, undefined)).toBe('3');
    expect(fmt4.wertKlartext({ termine_min: 3 }, undefined)).toBe('termine min: 3');
    const v: fmt4.Vokabular = { id: 'x', label: 'X', quelle: 'vocab', werte: [{ code: 'a', label: 'Ah', altLabels: [], verweise: [] }] };
    expect(fmt4.wertKlartext('a', v)).toBe('Ah');
    expect(fmt4.wertKlartext('b', v)).toBe('b');
    expect(fmt4.wertKlartext(['a', 'b'], v)).toBe('Ah, b');
  });

  it('Zusammengesetzte Werte stehen als deutscher Satzteil da, ohne Schlüssel und Kennungen', () => {
    const zeilen = F4.methoden.flatMap((p) => fmt4.profilAnzeige(p, F4, W).felder.flatMap((f) => f.eintraege)).filter((e) => e.wert && typeof e.wert === 'object' && !Array.isArray(e.wert));
    expect(zeilen.length).toBeGreaterThan(500);
    for (const e of zeilen) {
      // Kein Schlüssel wie „traeger:“, keine Kennung wie „sector.school“ oder „positive_interdependence“, keine umschriebenen Umlaute.
      expect(e.wertLabel, e.facette).not.toMatch(/\b(bereich|traeger|halter|modus|kind|condition|mechanism|purpose|sectors|local label|termine min|\w+ ref): /);
      expect(e.wertLabel, e.facette).not.toMatch(/\b(sector|context|authority|decision)\.[a-z]|[a-z]_[a-z]|(^|[ :])(Ue|ue|Loe|Klae|Erklae)[a-z]/);
    }
    const label = (facette: string, wert: unknown) => fmt4.verbundKlartext(facette, wert, (c) => ({ inhalt: 'Inhalt' })[c] ?? c);
    expect(label('decision.authority', { bereich: 'inhalt', traeger: 'geteilt' })).toBe('Inhalt: gemeinsam');
    expect(label('decision.authority', { bereich: 'decision.goals', modus: 'authority.joint', halter: ['lehrkraft', 'lernende'] })).toBe('Lernziele: Lehrkraft und Lernende gemeinsam');
    expect(label('cooperation.condition', { condition: 'positive_interdependence', mechanism: 'jede Person hat einen Teil' })).toBe('Positive Abhängigkeit: jede Person hat einen Teil');
    expect(label('workflow.repetition', { termine_min: 3 })).toBe('mindestens 3 Termine');
    expect(label('unbekannt', { a: 1 })).toBeUndefined();
  });

  it('Hilfen ohne Profil-Aussagen ergeben keine Felder statt eines Fehlers', () => {
    const leer: fmt4.Profil = { kennung: 'leer', name: 'Leer', aussagen: [] };
    expect(fmt4.profilAnzeige(leer, F4, W).felder).toEqual([]);
  });
});

describe('profilBuendel', () => {
  const B = fmt4.profilBuendel(F4, W);
  it('ist kompakt und ergibt für jede Methode dieselbe Anzeige wie das Profil', () => {
    expect(JSON.stringify(B).length).toBeLessThan(1_000_000);
    for (const p of F4.methoden) expect(fmt4.profilAusBuendel(B, p.kennung), p.kennung).toEqual(fmt4.profilAnzeige(p, F4, W));
  });
  it('unbekannte Kennung → undefined', () => {
    expect(fmt4.profilAusBuendel(B, 'gibt-es-nicht')).toBeUndefined();
  });
  it('trägt für die Systematik Werttyp je Facette und die Szenariofacetten', () => {
    expect(B.facetten.length).toBe(F4.facetten.length);
    for (const f of B.facetten) expect(f.werttyp, f.id).toBe(F4.facetten.find((x) => x.id === f.id)!.werttyp);
    expect(B.szenarioFacetten.map((f) => f.id)).toEqual(F4.szenarioFacetten.map((f) => f.id));
    expect(B.szenarioFacetten.every((f) => f.label.length > 0)).toBe(true);
  });
});

