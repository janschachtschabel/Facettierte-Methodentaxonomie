/**
 * PR 3, Aufgabe 4: Adapter suchkernDatenAusProfilen – Engine-Daten der FMT-3-Schicht aus den 4.1-Profilen.
 * 1. Einzelfälle mit handgebauten Profilen (auf einem echten Baustein),
 * 2. der echte Bestand gegen die Aufnahme des Ausgangs (test/fixtures/abloesung/alt.json.gz): Suchstand und Typisierung gleich.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../../src/load-data.js';
import { loadFmt4Data } from '../../src/fmt4/laden.js';
import { ladeSuchkernStatisch } from '../../src/suchkern/laden.js';
import { suchkernDatenAusProfilen, handlungenAusProfil, methodeAusProfil, typisierungAusProfil } from '../../src/suchkern/aus-profilen.js';
import { lernhandlungen, suchstand } from '../../src/suchkern/anzeige.js';
import { methodeBild, type Aufnahme } from '../../src/suchkern/vergleich.js';
import type { Aussage as Aussage4, Profil } from '../../src/fmt4/typen.js';
import type { Methode3 } from '../../src/suchkern/typen.js';
import { KATALOG, NEUAUFNAHMEN } from '../neuaufnahmen.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(HERE, '..', '..', '..', '..', 'data');
const D = loadFmtData(DATA);
const D4 = loadFmt4Data(DATA);
const BAUSTEIN = D.bausteine.find((b) => b.kennung === 'abc-liste')!;
const PRUEFUNG = 'ki_pruefung_3.2.7';

/** Profil auf dem Baustein abc-liste mit genau den angegebenen Aussagen und KI-Kuration. */
function profil(aussagen: Aussage4[], ki: Record<string, unknown> = {}): Profil {
  return {
    kennung: 'abc-liste',
    name: 'ABC-Liste',
    status: 'kuratiert',
    beschreibung: { kurz: 'k' },
    aussagen,
    komposition: { kernkomponenten: [], schritte: [] },
    kuration: {
      fmt3: {
        suchfaehig_3x: 'nein',
        offen: [],
        komposition: {},
        ki: { status: 'ki_geprueft', review: 'unreviewed', pruefung: PRUEFUNG, pruefer: 'KI', baustein_3_2_2: { handlungen: ['act.recall'] }, suche_3_2_6: { zweck_bewertung: false, feine_lernhandlungen: [] }, ...ki }
      }
    }
  };
}
const handlung = (wert: string, status: string, stand: string, quelle: string, x: Partial<Aussage4> = {}): Aussage4 => ({
  facette: 'performance.action',
  wert,
  rolle: 'angebot',
  stand,
  review: 'unreviewed',
  quelle,
  fmt3: { merkmal: 'F03', status },
  ...x
});
const m = (p: Profil): Methode3 => methodeAusProfil(p, BAUSTEIN);
const fakt = (x: Methode3, key: string) => x.operativ[0].facts.find((f) => f.key === key)?.value;

describe('methodeAusProfil: Lernhandlungen und Suchstand', () => {
  it('aktive Lernhandlung aus der KI-Kuration: vorläufig', () => {
    const x = m(profil([handlung('act.recall', 'ki_geprueft', 'aktiv', 'fmt3:ki_kuration_3.2.2')]));
    expect(lernhandlungen(x)).toEqual([{ handlung: 'act.recall', status: 'vorlaeufig' }]);
    expect(suchstand(x)).toBe('vorlaeufig');
  });

  it('Vorschlag aus 2.3 (Handlungsart): vorläufig wegen ki_bestaetigt, im Katalog als Handlung', () => {
    const x = m(profil([handlung('act.explain', 'vorschlag', 'vorschlag', 'fmt3:vorschlag:2.3-handlungsart')]));
    expect(x.merkmale.find((a) => a.merkmal === 'F03')).toMatchObject({ status: 'vorschlag', ki_bestaetigt: PRUEFUNG, quelle: 'vorschlag:2.3-handlungsart' });
    expect(lernhandlungen(x)).toEqual([{ handlung: 'act.explain', status: 'vorlaeufig' }]);
    expect((fakt(x, 'actions') as { action: string }[]).map((a) => a.action)).toEqual(['act.explain']);
  });

  it('Pilotsetzung: Setzung, Suchstand pilot', () => {
    const x = m(profil([handlung('act.recall', 'setzung (Pilot)', 'aktiv', 'fmt3:setzung:fmt07-pilot')]));
    expect(lernhandlungen(x)).toEqual([{ handlung: 'act.recall', status: 'setzung' }]);
    expect(suchstand(x)).toBe('pilot');
  });

  it('freigegebener Vorschlag (stand aktiv, review freigegeben, FMT-3-Status unverändert): Suchstand bleibt gleich, nie „nein“', () => {
    const vorher = m(profil([handlung('act.explain', 'vorschlag', 'vorschlag', 'fmt3:vorschlag:2.3-handlungsart')]));
    const nachher = m(profil([handlung('act.explain', 'vorschlag', 'aktiv', 'fmt3:vorschlag:2.3-handlungsart', { review: 'freigegeben' })]));
    expect(suchstand(nachher)).toBe(suchstand(vorher));
    expect(suchstand(nachher)).not.toBe('nein');
    expect(nachher.operativ).toEqual(vorher.operativ);
  });

  it('ausdrücklich leere Lernhandlung ohne F03: Suchstand keine, Katalogvariante mit bekannt leerer Handlung (wie die Datenbank 3.2.7)', () => {
    const x = m(profil([], { baustein_3_2_2: { handlungen: [] } }));
    expect(suchstand(x)).toBe('keine');
    expect(fakt(x, 'actions')).toEqual([]);
    expect(x.operativ[0].facts.find((f) => f.key === 'actions')!.state).toBe('known');
    expect(x.operativ).toHaveLength(1);
  });

  it('feine Lernhandlungen der Suche 3.2.6 kommen zu den Handlungen der Variante dazu', () => {
    const p = profil([handlung('act.recall', 'ki_geprueft', 'aktiv', 'fmt3:ki_kuration_3.2.2')], {
      suche_3_2_6: { zweck_bewertung: true, feine_lernhandlungen: ['act.ask'] }
    });
    expect(handlungenAusProfil(p)).toEqual(['act.recall', 'act.ask']);
    expect(fakt(m(p), 'methods')).toContain('zweck:bewertung');
  });
});

describe('methodeAusProfil: Merkmale', () => {
  it('Aussage aus einer zusammengeführten Methode (suchkern.aus) ist kein Merkmal der Zielmethode und keine Handlung', () => {
    const x = m(profil([handlung('act.recall', 'ki_geprueft', 'aktiv', 'fmt3:ki_kuration_3.2.2'), handlung('act.ask', 'ki_geprueft', 'aktiv', 'fmt3:ki_kuration_3.2.2', { fmt3: { merkmal: 'F03', status: 'ki_geprueft', aus: 'partnerinterview' } })]));
    expect(x.merkmale.filter((a) => a.merkmal === 'F03').map((a) => a.wert)).toEqual(['act.recall']);
    expect((fakt(x, 'actions') as { action: string }[]).map((a) => a.action)).toEqual(['act.recall']);
  });

  it('F17: ein KI-Vorschlag für einen Bereich ersetzt den abgeleiteten Wert dieses Bereichs; die übrigen tragen ki_bestaetigt', () => {
    const ki: Aussage4 = {
      facette: 'decision.authority',
      wert: { bereich: 'decision.social', modus: 'authority.sole', halter: ['lehrkraft'] },
      rolle: 'angebot',
      stand: 'vorschlag',
      review: 'unreviewed',
      quelle: 'fmt3:ki_kuration_merkmale_3.2.3',
      fmt3: { merkmal: 'F17', status: 'ki_geprueft' }
    };
    const mit = m(profil([ki])).merkmale.filter((a) => a.merkmal === 'F17');
    const sozial = mit.filter((a) => (a.wert as { bereich: string }).bereich === 'decision.social');
    expect(sozial).toEqual([expect.objectContaining({ status: 'ki_geprueft', quelle: 'ki_kuration_merkmale_3.2.3', pruefung: PRUEFUNG })]);
    expect(mit).toHaveLength(5);
    const ohne = m(profil([])).merkmale.filter((a) => a.merkmal === 'F17');
    expect(ohne).toHaveLength(5);
    for (const a of ohne) expect(a).toMatchObject({ status: 'migriert', ki_bestaetigt: PRUEFUNG });
  });

  it('KI-Merkmale (Quelle ohne Präfix suchkern:) ergänzen die Katalogvariante wie die Suche 3.2.8 (F30, F49)', () => {
    const aussage = (facette: string, merkmal: string, wert: unknown): Aussage4 => ({
      facette,
      wert,
      rolle: 'angebot',
      stand: 'aktiv',
      review: 'unreviewed',
      quelle: 'fmt3:ki_kuration_merkmale_3.2.3',
      fmt3: { merkmal, status: 'ki_geprueft' }
    });
    const x = m(profil([aussage('evidence.method', 'F30', 'evidence.product'), aussage('task.reference_practice', 'F49', { kind: 'context.simulated' })]));
    const f30 = x.merkmale.find((a) => a.merkmal === 'F30')!;
    expect(f30.quelle).toBe('ki_kuration_merkmale_3.2.3');
    expect(fakt(x, 'evidence_channels')).toContain('product');
    expect(fakt(x, 'methods')).toContain('rahmen:fall');
  });
});

describe('typisierungAusProfil', () => {
  it('Klasse, Zwecke nach Rang, Ebene und Quelle der Zwecke', () => {
    const t = typisierungAusProfil(
      profil([
        { facette: 'method.purpose', wert: 'zweck.b', rolle: 'hinweis', stand: 'vorschlag', quelle: 'fmt3:typisierung_3.2.9', rang: 2, beleg: 'zweck_quelle: korrigiert' },
        { facette: 'method.class', wert: 'klasse.geruest', rolle: 'hinweis', stand: 'vorschlag', quelle: 'fmt3:typisierung_3.2.9', beleg: 'Grund' },
        { facette: 'method.purpose', wert: 'zweck.a', rolle: 'hinweis', stand: 'vorschlag', quelle: 'fmt3:typisierung_3.2.9', rang: 1, beleg: 'zweck_quelle: korrigiert' },
        { facette: 'method.action_level', wert: 'ebene.stunde', rolle: 'hinweis', stand: 'vorschlag', quelle: 'fmt3:typisierung_3.2.9' }
      ])
    );
    expect(t).toMatchObject({ klasse: 'klasse.geruest', klasse_grund: 'Grund', zwecke: ['zweck.a', 'zweck.b'], zweck_quelle: 'korrigiert', ebene: 'ebene.stunde', pattern: true });
    expect(typisierungAusProfil(profil([]))).toBeUndefined();
    expect(t).toMatchObject({ review: 'unreviewed', status: 'ki_vorschlag' });
  });

  it('freigegebene Klasse: Prüfstand freigegeben mit Datum', () => {
    const t = typisierungAusProfil(
      profil([
        { facette: 'method.class', wert: 'klasse.methode', rolle: 'hinweis', stand: 'aktiv', review: 'freigegeben', freigegeben: '2026-12-11', quelle: 'fmt3:typisierung_3.2.9' } as Aussage4,
        { facette: 'method.action_level', wert: 'ebene.phase', rolle: 'hinweis', stand: 'aktiv', review: 'freigegeben', quelle: 'fmt3:typisierung_3.2.9' }
      ])
    );
    expect(t).toMatchObject({ klasse: 'klasse.methode', review: 'freigegeben', status: 'freigegeben', freigegeben: '2026-12-11' });
  });
});

describe('suchkernDatenAusProfilen: echter Bestand gegen den Ausgang', () => {
  const W = JSON.parse(fs.readFileSync(path.join(DATA, 'weiterleitungen.json'), 'utf8')) as Record<string, string>;
  const F3 = suchkernDatenAusProfilen({ statisch: ladeSuchkernStatisch(DATA), profile: D4.methoden, bausteine: D.bausteine, facetten: D4.facetten, weiterleitungen: W });
  const ALT = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(HERE, '..', 'fixtures', 'abloesung', 'alt.json.gz'))).toString('utf8')) as Aufnahme;

  it('345 Methoden nach Kennung, je eine Variante mit variant_id = Kennung, nur Merkmale F01–F55', () => {
    expect(F3.methoden).toHaveLength(KATALOG);
    expect(F3.methoden.map((x) => x.kennung)).toEqual([...F3.methoden.map((x) => x.kennung)].sort());
    for (const x of F3.methoden) {
      expect(x.operativ.map((v) => v.variant_id), x.kennung).toEqual([x.kennung]);
      for (const a of x.merkmale) expect(a.merkmal, x.kennung).toMatch(/^F(0[1-9]|[1-4]\d|5[0-5])$/);
      expect(x.aufgegangenIn).toBeUndefined();
    }
  });

  it('Suchstand je Kennung gleich dem Ausgang', () => {
    const ist = Object.fromEntries(F3.methoden.filter((x) => !NEUAUFNAHMEN.has(x.kennung)).map((x) => [x.kennung, suchstand(x)]));
    const soll = Object.fromEntries(Object.entries(ALT.methoden).map(([k, b]) => [k, b.suchstand]));
    expect(ist).toEqual(soll);
  });

  it('Typisierung (Klasse, Zwecke, Ebene) je Kennung gleich dem Ausgang, bis auf die freigegebenen Ebenen-Korrekturen', () => {
    // Typisierungsprüfung 2026-12-11 (K41-TY001–004): prozessbegleitende Methoden auf Handlungsebene Einheit
    const KORREKTUR: Record<string, string> = { 'kanban-lernboard': 'ebene.einheit', 'klassen-glossar': 'ebene.einheit', lerntagebuch: 'ebene.einheit', wandzeitung: 'ebene.einheit' };
    // Strittige Fälle, von Claude entschieden (2026-12-11, docs/datenpflege/2026-12-11-strittige-faelle-entschieden.md)
    const CLAUDE: Record<string, Record<string, string>> = {
      'juniorfirma-schuelerfirma': { klasse: 'klasse.geruest' },
      'simulation-globale': { klasse: 'klasse.geruest' },
      'produktives-lernen': { klasse: 'klasse.geruest' },
      'dual-praxismodul': { klasse: 'klasse.geruest', ebene: 'ebene.modul' },
      'computerunterstuetztes-lernen': { ebene: 'ebene.phase' },
      'unangeleitete-gruppenarbeit': { ebene: 'ebene.phase' },
      'scaffolding-hilfen': { ebene: 'ebene.phase' },
      'zielsetzung-planungsbogen': { ebene: 'ebene.phase' },
      'satzmuster-redemittel': { ebene: 'ebene.phase' }
    };
    for (const x of F3.methoden.filter((m) => !NEUAUFNAHMEN.has(m.kennung))) {
      const soll = ALT.methoden[x.kennung].typisierung;
      const erwartet = soll && (KORREKTUR[x.kennung] || CLAUDE[x.kennung]) ? { ...soll, ...(KORREKTUR[x.kennung] ? { ebene: KORREKTUR[x.kennung] } : {}), ...CLAUDE[x.kennung] } : soll;
      expect(methodeBild(x, F3.typisierung?.methoden[x.kennung]).typisierung, x.kennung).toEqual(erwartet);
    }
  });

  it('Lernhandlungen (F03): alle Aussagen der Profile außer denen aus zusammengeführten Methoden', () => {
    const f03 = D4.methoden.flatMap((p) => p.aussagen.filter((a) => (a.fmt3 as { merkmal?: string } | undefined)?.merkmal === 'F03'));
    const ausZusammenfuehrung = f03.filter((a) => (a.fmt3 as { aus?: string }).aus).length;
    // 11.12.2026: eine doppelte Aussage (quellenkritik-faktencheck, act.analyse) entfernt. Neuaufnahmen kommen dazu.
    const neu = D4.methoden.filter((p) => NEUAUFNAHMEN.has(p.kennung)).flatMap((p) => p.aussagen.filter((a) => (a.fmt3 as { merkmal?: string } | undefined)?.merkmal === 'F03')).length;
    // 17.12.2026: neue Lernhandlung act.communicate an 14 Sprechmethoden (Entscheidung Jan, Kettenfix).
    const communicate = 14;
    // 25.12.2026: neue Lernhandlung act.predict an 9 älteren Methoden (Entscheidung Jan); die Neuaufnahmen zählen oben.
    const predict = 9;
    expect(f03).toHaveLength(839 + neu + communicate + predict);
    expect(F3.methoden.flatMap((x) => x.merkmale.filter((a) => a.merkmal === 'F03'))).toHaveLength(839 + neu + communicate + predict - ausZusammenfuehrung);
  });

  it('kein Profil, das in weiterleitungen.json steht; fehlender Baustein ist ein Fehler', () => {
    const p = D4.methoden[0];
    expect(() => suchkernDatenAusProfilen({ statisch: ladeSuchkernStatisch(DATA), profile: [p], bausteine: [], facetten: D4.facetten, weiterleitungen: {} })).toThrow(/Baustein/);
  });
});

describe('Nachtrag aus dem Archiv (PR 3, Aufgabe 6: kuration.fmt3.pilot_operativ, typisierung, suchnamen)', () => {
  const bild = (k: string) => {
    const p = D4.methoden.find((x) => x.kennung === k)!;
    return methodeAusProfil(p, D.bausteine.find((b) => b.kennung === k)!, D4.facetten);
  };
  const v = (k: string) => bild(k).operativ[0];

  it('Pilotvarianten tragen ihre kuratierten Bedingungen und Fakten wieder', () => {
    expect(v('experiment').requirements.some((r) => r.key === 'safety_cleared' && r.expected === true)).toBe(true);
    const pf = v('productive-failure').requirements.map((r) => `${r.key} ${r.operator} ${String(r.expected)}`);
    expect(pf).toEqual(expect.arrayContaining(['education_context ne primar', 'prior_knowledge ne none']));
    expect(v('direkte-instruktion').facts.find((f) => f.key === 'methods')!.value).toContain('lehrkraft:vormachen');
    expect(v('gruppenpuzzle').facts.find((f) => f.key === 'methods')!.value).toContain('struktur:expertengruppen');
  });

  it('eine Bedingung des heutigen Bausteins gewinnt gegen die gleiche Bedingung der Pilotvariante; Phasen-Geltung bleibt', () => {
    const vs = v('vier-stufen-methode').requirements.filter((r) => r.key === 'participants' && r.operator === 'le');
    expect(vs.map((r) => r.expected)).toEqual([20]);
    expect(v('loesungsbeispiele').requirements.filter((r) => r.key === 'participants' && r.operator === 'le').map((r) => r.expected)).toEqual([300]);
    const fl = v('flipped');
    expect(fl.requirements.find((r) => r.key === 'network')!.scope).toEqual({ time_window_ref: 'phase:zuhause' });
    expect(fl.requirements.filter((r) => r.key === 'available_time_seconds').map((r) => [r.expected, r.scope])).toEqual(
      expect.arrayContaining([[1200, { time_window_ref: 'phase:zuhause' }], [2700, { time_window_ref: 'phase:praesenz' }]])
    );
    expect(fl.facts.some((f) => f.key === 'actions' && (f.scope as { time_window_ref?: string }).time_window_ref === 'phase:zuhause')).toBe(true);
  });

  it('bekannt ohne Lernhandlung: die Gruppenbildung führt die Tätigkeit als bekannt leer', () => {
    const a = v('gruppenbildung-zufall').facts.find((f) => f.key === 'actions')!;
    expect(a).toMatchObject({ value: [], state: 'known' });
    expect(suchstand(bild('gruppenbildung-zufall'))).toBe('keine');
  });

  it('Typisierung mit Ablaufansatz und Nachprüfung; Ziele einer Zusammenführung mit den Namen der aufgegangenen Methoden', () => {
    const t = typisierungAusProfil(D4.methoden.find((x) => x.kennung === 'flipped')!)!;
    expect(t.ansatz).toBe('ansatz.flexibel');
    const w = typisierungAusProfil(D4.methoden.find((x) => x.kennung === 'wochenplanarbeit')!)!;
    expect(w.nachpruefung?.vorher.klasse).toBe('klasse.methode');
    expect(bild('drei-schritt-interview').suchnamen).toEqual(['Partnerinterview', 'Wechselseitiges Interview']);
  });

  it('Vergleich alt/neu: jede Abweichung gegen die Aufnahme des Ausgangs hat einen Grund in gruende.json', async () => {
    const { aufnehmen } = await import('../../../../scripts/fmt4/vergleich-engines.mjs');
    const { vergleiche } = await import('../../src/suchkern/vergleich.js');
    const alt = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(HERE, '..', 'fixtures', 'abloesung', 'alt.json.gz'))).toString('utf8')) as Aufnahme;
    const gruende = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'fixtures', 'abloesung', 'gruende.json'), 'utf8')) as { id: string; gruppe?: string }[];
    // Neuaufnahmen haben keinen Ausgang.
    const ohne = vergleiche(alt, aufnehmen()).filter((a) => !NEUAUFNAHMEN.has(String(a.id).split(/[ :|]/)[0])).filter((a) => !gruende.some((g) => g.id === a.id && (!g.gruppe || g.gruppe === a.gruppe)));
    expect(ohne.map((a) => `${a.id} ${a.pfad}`)).toEqual([]);
  }, 300_000);
});
