/**
 * FMT 4.1 – Zielarchitektur, Migrationsregister FMT 3 und gehobene Typisierung.
 *
 * - data/fmt4/zielarchitektur.json: jedes Element hat eine bekannte Ebene und einen bekannten Status, jede Beziehung
 *   verbindet zwei Elemente, jede Fundstelle zeigt auf eine vorhandene Datei.
 * - data/fmt4/migration/fmt3-merkmale.json: jedes FMT-3-Merkmal (F01–F55) und Kompositionsmerkmal (KM01–KM28) hat genau
 *   einen Status; Nachfolger stehen im Register (data/fmt4/facetten.json) oder tragen ein bekanntes Präfix.
 * - Typisierung 3.2.9 in den Profilen: genau eine Klasse und eine Handlungsebene je Profil, Zwecke mit Rang 1..n, alle als
 *   Vorschlag, alle Codes aus dem FMT-3-Vokabular, die Freigabeliste deckt sich mit den Profilen.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const lies = <T = any>(rel: string): T => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

const ziel = lies('data/fmt4/zielarchitektur.json');
const migration = lies('data/fmt4/migration/fmt3-merkmale.json');
const register = lies('data/fmt4/facetten.json');
const methodenDir = path.join(ROOT, 'data', 'fmt4', 'methoden');
const profile = fs
  .readdirSync(methodenDir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(methodenDir, f), 'utf8')));

/** Successor kinds that are no facet: plan nodes, engine output, execution and composition fields of a method. */
const PRAEFIXE = ['plan:', 'engine:', 'ausfuehrung:', 'komposition:', 'ablaufmuster:', 'aussage:', 'material:'];
const registerIds = new Set<string>([
  ...register.methoden_facetten.map((f: { id: string }) => f.id),
  ...register.szenario_facetten.map((f: { id: string }) => f.id),
  ...register.szenario_vorgesehen.map((f: { id: string }) => f.id),
  ...register.anfragevertrag.filter((f: { facette?: string }) => f.facette).map((f: { facette: string }) => f.facette)
]);
const nummern = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${String(i + 1).padStart(2, '0')}`);

describe('FMT 4.1 Zielarchitektur', () => {
  it('Elemente haben bekannte Ebene und Status, Kennungen sind eindeutig', () => {
    const ebenen = new Set(ziel.ebenen.map((e: { id: string }) => e.id));
    const ids = ziel.elemente.map((e: { id: string }) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of ziel.elemente) {
      expect(ebenen.has(e.ebene), `${e.id}: Ebene ${e.ebene}`).toBe(true);
      expect(ziel.status_werte, `${e.id}: Status ${e.status}`).toContain(e.status);
    }
  });

  it('jede Beziehung verbindet zwei Elemente und hat einen bekannten Status', () => {
    const ids = new Set(ziel.elemente.map((e: { id: string }) => e.id));
    for (const b of ziel.beziehungen) {
      expect(ids.has(b.von), `${b.id}: von ${b.von}`).toBe(true);
      expect(ids.has(b.nach), `${b.id}: nach ${b.nach}`).toBe(true);
      expect(ziel.status_werte, `${b.id}: Status ${b.status}`).toContain(b.status);
    }
  });

  it('jede Fundstelle zeigt auf eine vorhandene Datei', () => {
    const fundstellen = [...ziel.elemente, ...ziel.beziehungen]
      .map((x: { id: string; fundstelle?: string }) => [x.id, x.fundstelle] as const)
      .filter(([, f]) => f);
    expect(fundstellen.length).toBeGreaterThan(0);
    for (const [id, f] of fundstellen) {
      for (const datei of f!.match(/(?:data|packages|apps|scripts|docs)\/[\w./-]+\.\w+/g) || []) {
        expect(fs.existsSync(path.join(ROOT, datei)), `${id}: ${datei}`).toBe(true);
      }
    }
  });
});

describe('FMT 4.1 Migrationsregister FMT 3', () => {
  it('jedes Merkmal F01–F55 und jedes Kompositionsmerkmal KM01–KM28 steht genau einmal im Register', () => {
    expect(migration.merkmale.map((m: { id: string }) => m.id)).toEqual(nummern('F', 55));
    expect(migration.kompositionsmerkmale.map((m: { id: string }) => m.id)).toEqual(nummern('KM', 28));
  });

  it('jeder Eintrag hat einen bekannten Status; was nicht 1:1 übernommen ist, hat eine Begründung', () => {
    for (const e of [...migration.merkmale, ...migration.kompositionsmerkmale, ...migration.typisierung]) {
      expect(migration.status_werte, `${e.id}: ${e.status}`).toContain(e.status);
      if (e.status !== 'uebernommen') expect(e.begruendung, e.id).toBeTruthy();
      if (!['zurueckgestellt', 'entfernt'].includes(e.status)) expect(e.nachfolger.length, e.id).toBeGreaterThan(0);
    }
  });

  it('Nachfolger stehen im Register oder tragen ein bekanntes Präfix', () => {
    for (const e of [...migration.merkmale, ...migration.kompositionsmerkmale, ...migration.typisierung]) {
      for (const n of e.nachfolger as string[]) {
        expect(registerIds.has(n) || PRAEFIXE.some((p) => n.startsWith(p)), `${e.id} → ${n}`).toBe(true);
      }
    }
  });
});

describe('FMT 4.1 Typisierung 3.2.9 in den Profilen', () => {
  const QUELLE = 'fmt3:typisierung_3.2.9';
  const vokabular = new Map<string, Set<string>>(
    lies('data/fmt4/vokabulare/planungsinstrumente.json').vocabularies.map((v: { id: string; terms: { id: string }[] }) => [
      v.id,
      new Set(v.terms.map((t) => t.id))
    ])
  );
  const VOKABULAR_DER_FACETTE: Record<string, string> = {
    'method.class': 'instrument_classes',
    'method.purpose': 'instrument_purposes',
    'method.action_level': 'action_levels'
  };
  // Typisierung aus 3.2.9 und ihre freigegebenen Korrekturen (freigabe:K41-TY…)
  const typ = (p: { aussagen: { quelle?: string }[] }) =>
    p.aussagen.filter((a) => a.quelle === QUELLE || String(a.quelle).startsWith('freigabe:K41-TY') || String(a.quelle).startsWith('freigabe:neuaufnahme')) as Array<Record<string, any>>;

  it('jedes Profil hat genau eine Klasse und eine Handlungsebene, Zwecke mit Rang 1..n; je Profil alles Vorschlag oder alles freigegeben', () => {
    for (const p of profile) {
      const t = typ(p);
      expect(t.filter((a) => a.facette === 'method.class').length, p.kennung).toBe(1);
      expect(t.filter((a) => a.facette === 'method.action_level').length, p.kennung).toBe(1);
      const raenge = t.filter((a) => a.facette === 'method.purpose').map((a) => a.rang);
      expect(raenge, p.kennung).toEqual(raenge.map((_, i) => i + 1));
      // Typisierungsprüfung 2026-12-11: 326 Profile freigegeben, 19 strittige bleiben Vorschlag
      expect(new Set(t.map((a) => a.stand)).size, p.kennung).toBe(1);
      for (const a of t) {
        if (a.stand === 'aktiv') expect(a.review, p.kennung).toBe('freigegeben');
        else expect(a.stand, p.kennung).toBe('vorschlag');
        expect(vokabular.get(VOKABULAR_DER_FACETTE[a.facette])!.has(a.wert), `${p.kennung}: ${a.facette}=${a.wert}`).toBe(true);
      }
    }
  });

  it('die Freigabeliste nennt genau die Typisierung der Profile; Freigabe und Stand stimmen überein', () => {
    const liste = lies('data/fmt4/freigabe/typisierung-vorschlaege.json');
    // Korrigierte Werte (freigabe:K41-TY…) stehen nur im Profil, die verworfenen alten nur in der Liste.
    const ausProfilen = profile.flatMap((p) => typ(p).filter((a) => !String(a.quelle).startsWith('freigabe:')).map((a) => `${p.kennung}|${a.facette}|${a.wert}|${a.rang ?? ''}|${a.stand}`)).sort();
    const offen = liste.eintraege.filter((e: Record<string, any>) => !String(e.freigegeben ?? '').startsWith('verworfen'));
    const ausListe = offen.map((e: Record<string, any>) => `${e.kennung}|${e.facette}|${e.wert}|${e.rang ?? ''}|${e.freigegeben ? 'aktiv' : 'vorschlag'}`).sort();
    expect(ausListe).toEqual(ausProfilen);
    expect(liste.anzahl).toBe(liste.eintraege.length);
  });

  it('Schritte und Lernprodukte aus dem Archiv stehen in der Komposition, das Archiv verweist nur noch', () => {
    for (const p of profile) {
      const ki = p.kuration?.fmt3?.ki;
      if (!ki) continue;
      expect(Array.isArray(ki.schritte_3_2_5), p.kennung).toBe(false);
      expect(Array.isArray(ki.baustein_3_2_2?.produziert), p.kennung).toBe(false);
      for (const s of p.komposition?.schritte || []) expect(s.stand, p.kennung).toBe('vorschlag');
    }
    expect(profile.filter((p) => p.komposition?.schritte?.length).length).toBe(profile.length);
  });
});
