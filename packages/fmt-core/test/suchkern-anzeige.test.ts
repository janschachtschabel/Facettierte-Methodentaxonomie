import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSuchkernData, baueSuchkernBundle } from '../src/suchkern/laden.js';
import {
  aussagenNachSicht,
  kraftKlartext,
  lernhandlungen,
  lernhandlungLeerBekannt,
  reviewKlartext,
  rolleKlartext,
  statusKlartext,
  suchfaehigKlartext,
  wertKlartext,
  suchstand,
  suchstandKlartext
} from '../src/suchkern/anzeige.js';
import { SICHT_REIHENFOLGE, type Aussage } from '../src/suchkern/typen.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const F3 = loadSuchkernData(path.resolve(HERE, '..', '..', '..', 'data'));
const m = (k: string) => F3.methoden.find((x) => x.kennung === k)!;
const a = (merkmal: string, wert: Aussage['wert']): Aussage => ({ merkmal, wert, rolle: 'angebot', review: 'unreviewed', status: 'migriert', quelle: 'test' });

describe('suchkern Anzeige: wertKlartext', () => {
  it('für ALLE Aussagen aller Methoden (314 geliefert, 35 Ergänzungen): nicht leer, ohne undefined, [object, rohe act./cap.-Kennung', () => {
    const schlecht: string[] = [];
    const begriffe = F3.vokabulare.flatMap((v) => v.terms.map((t) => t.id));
    for (const me of F3.methoden)
      for (const x of me.merkmale) {
        const t = wertKlartext(x, F3);
        const roh = begriffe.find((b) => t.includes(b));
        if (!t.trim() || /undefined|\[object|null|NaN/.test(t) || /\b(act|cap)\.[a-z_]+/.test(t) || roh || t.includes('lokal:'))
          schlecht.push(`${me.kennung} ${x.merkmal}: ${t}`);
      }
    expect(schlecht).toEqual([]);
  });

  it('zusammengesetzte Werte 3.2 (F17, F18, F20, F31, F33, F49, F51, F52) im Klartext ohne rohe Schlüssel', () => {
    const roh = /\b(bereich|modus|halter|groesse|condition|mechanism|source_ref|recipient_ref|target_ref|activity_ref|purpose|no_follow_up|reason|kind|reference_practice|relevant_deviations|sectors|local_label):/;
    const schlecht: string[] = [];
    for (const me of F3.methoden) for (const x of me.merkmale) if (roh.test(wertKlartext(x, F3))) schlecht.push(`${me.kennung} ${x.merkmal}: ${wertKlartext(x, F3)}`);
    expect(schlecht.slice(0, 5)).toEqual([]);
    expect(wertKlartext(a('F17', { bereich: 'decision.organization', modus: 'authority.sole', halter: ['lehrkraft', 'lernende'] }), F3)).toBe('Organisation: Alleinige Entscheidung (Lehrkraft und Lernende)');
    expect(wertKlartext(a('F18', { groesse: { min: 2, max: 3 } }), F3)).toBe('Gruppen von 2 bis 3 Personen');
    expect(wertKlartext(a('F20', { condition: 'positive_interdependence', mechanism: 'Rederecht wechselt' }), F3)).toBe('Positive Abhängigkeit: Rederecht wechselt');
    expect(wertKlartext(a('F31', { source_ref: 'peer', recipient_ref: 'lernende', target_ref: 'textentwurf' }), F3)).toBe('von Mitlernenden an Lernende, zu: Textentwurf');
    expect(wertKlartext(a('F33', { activity_ref: 'ueberarbeitung', purpose: 'Text verbessern' }), F3)).toBe('Überarbeitung: Text verbessern');
    expect(wertKlartext(a('F33', { no_follow_up: true, reason: 'summative Bewertung' }), F3)).toBe('keine Weiterarbeit vorgesehen: summative Bewertung');
    expect(wertKlartext(a('F49', { kind: 'context.simulated', reference_practice: 'Debatte', relevant_deviations: 'feste Redezeit' }), F3)).toBe(
      'Ausdrücklich simulierte Situation; Bezugspraxis: Debatte; Abweichungen: feste Redezeit'
    );
    expect(wertKlartext(a('F51', { sectors: ['sector.higher'] }), F3)).toBe('Hochschule');
    expect(wertKlartext(a('F52', { local_label: 'Kunst' }), F3)).toBe('Kunst');
  });

  it('suchstand nach den Aussagen 3.2.7: Setzung vor vorläufig vor Vorschlag; bekannt leer ist „keine“', () => {
    const zahl: Record<string, number> = {};
    for (const me of F3.methoden) zahl[suchstand(me)] = (zahl[suchstand(me)] ?? 0) + 1;
    expect(zahl.pilot).toBe(22);
    expect(zahl.keine).toBe(1);
    expect(zahl.nein ?? 0).toBe(0);
    // Alle Methoden der Profile (die vier aufgegangenen haben keins), ohne die 22 Piloten und die eine ohne Lernhandlung.
    expect((zahl.vorlaeufig ?? 0) + (zahl.vorschlag ?? 0)).toBe(F3.methoden.length - 23);
    expect(suchstand(m('gruppenbildung-zufall'))).toBe('keine');
    expect(suchstandKlartext('vorlaeufig')).toMatch(/vorläufig/);
  });

  it('Begriffe aus dem Vokabular mit pref_label_de', () => {
    expect(wertKlartext(a('F03', 'act.investigate'), F3)).toBe(F3.vokabulare.find((v) => v.id === 'actions')!.terms.find((t) => t.id === 'act.investigate')!.pref_label_de);
    expect(wertKlartext(a('F24', 'repr.symbolic'), F3)).toBe('Symbolisch');
    expect(wertKlartext(a('F26', 'space.co_located'), F3)).toBe('Am selben relevanten Ort');
    expect(wertKlartext(a('F15', 'cap.read_content'), F3)).toBe('Schriftlichen Inhalt erschließen');
  });

  it('lokale Begriffe lesbar', () => {
    expect(wertKlartext(a('F40', 'lokal:wandflaeche'), F3)).toBe('Wand- oder Tafelfläche (lokaler Begriff)');
    expect(wertKlartext(a('F40', 'lokal:aussenort'), F3)).toBe('Ort außerhalb des Gebäudes (lokaler Begriff)');
    expect(wertKlartext(a('F40', 'lokal:fachausstattung'), F3)).toBe('Fachausstattung (lokaler Begriff)');
  });

  it('F14 Gruppengröße, auch ohne Obergrenze', () => {
    expect(wertKlartext(a('F14', { min: 1, max: 300 }), F3)).toBe('1 bis 300 Personen');
    expect(wertKlartext(a('F14', { min: 1, max: null }), F3)).toBe('ab 1 Person, ohne Obergrenze');
    expect(wertKlartext(m('ki-tutor').merkmale.find((x) => x.merkmal === 'F14')!, F3)).toBe('ab 1 Person, ohne Obergrenze');
  });

  it('F37 Dauer in Minuten, die Mindestdauer bindet', () => {
    expect(wertKlartext(a('F37', { art: 'duration.active', min_s: 3600, max_s: 16200 }), F3)).toBe(
      'Aktive Bearbeitung: 60 bis 270 Minuten (die Mindestdauer von 60 Minuten bindet)'
    );
    expect(wertKlartext(a('F37', { art: 'duration.active', min_s: 36000, max_s: 144000 }), F3)).toBe(
      'Aktive Bearbeitung: 600 bis 2.400 Minuten (die Mindestdauer von 600 Minuten bindet)'
    );
  });

  it('F39, F41, F44, F46', () => {
    expect(wertKlartext(a('F39', { termine_min: 2 }), F3)).toBe('mindestens 2 Termine');
    expect(wertKlartext(a('F39', { termine_min: 1 }), F3)).toBe('mindestens 1 Termin');
    expect(wertKlartext(a('F41', { ressource: 'geraet', je: 'person' }), F3)).toBe('ein Gerät je Person');
    expect(wertKlartext(a('F41', { ressource: 'geraet', je: 'gruppe' }), F3)).toBe('ein Gerät je Gruppe');
    expect(wertKlartext(a('F44', { bedingung: 'ki_nutzung', wert: true }), F3)).toBe('KI-Nutzung: ja');
    expect(wertKlartext(a('F44', { bedingung: 'ki_nutzung', wert: false }), F3)).toBe('KI-Nutzung: nein');
    expect(wertKlartext(a('F46', { granularitaet: 'activity', reichweite_2_1: 'r2' }), F3)).toBe('Aktivität (Reichweite des Bausteins: Szenario)');
    expect(wertKlartext(a('F46', { granularitaet: 'sequence', reichweite_2_1: 'r3' }), F3)).toBe('Sequenz (Reichweite des Bausteins: Ensemble / Reihe)');
    expect(wertKlartext(a('F46', { granularitaet: 'programme', reichweite_2_1: 'r4' }), F3)).toBe('Programm (Reichweite des Bausteins: Modul / Kurs)');
  });

  it('F47 Altwert aus FMT 2.1 mit Vokabularname und Klartext', () => {
    expect(wertKlartext(a('F47', { vokabular: 'legacy_learning_functions', wert_2_1: 'verstehen' }), F3)).toBe(
      'Lernfunktion (Klassifikation des Bausteins): Verstehen & Konzeptaufbau'
    );
    expect(wertKlartext(a('F47', { vokabular: 'icap', wert_2_1: 'konstruktiv' }), F3)).toBe('Engagementmodus (Klassifikation des Bausteins): konstruktiv');
    expect(wertKlartext(a('F47', { vokabular: 'world_reference', wert_2_1: 'gesellschaft' }), F3)).toBe('Weltbezug (Klassifikation des Bausteins): Gesellschaft');
    expect(wertKlartext(a('F47', { vokabular: 'guidance_profile', wert_2_1: 'geleitet' }), F3)).toBe(
      'Anleitungsgrad (Klassifikation des Bausteins): geleitet-entdeckend'
    );
  });

  it('für Endnutzer ohne Herkunftsangaben aus FMT 2.1', () => {
    const E = { endnutzer: true };
    expect(wertKlartext(a('F46', { granularitaet: 'activity', reichweite_2_1: 'r2' }), F3, E)).toBe('Aktivität');
    expect(wertKlartext(a('F47', { vokabular: 'icap', wert_2_1: 'konstruktiv' }), F3, E)).toBe('Engagementmodus: konstruktiv');
    expect(wertKlartext(a('F14', { min: 2, max: 4 }), F3, E)).toBe(wertKlartext(a('F14', { min: 2, max: 4 }), F3));
  });

  it('F18 und F19 im Klartext', () => {
    expect(wertKlartext(a('F18', 'einzeln'), F3)).toBe('Einzelarbeit');
    expect(wertKlartext(a('F18', 'paar'), F3)).toBe('Partnerarbeit');
    expect(wertKlartext(a('F18', 'kleingruppe (kooperativ)'), F3)).toBe('Kleingruppe, kooperativ strukturiert');
    expect(wertKlartext(a('F18', 'kleingruppe (ohne Struktur)'), F3)).toBe('Kleingruppe ohne feste Struktur');
    expect(wertKlartext(a('F18', 'plenum (lehrergeleitet)'), F3)).toBe('Plenum, lehrergeleitet');
    expect(wertKlartext(a('F18', 'plenum (lernendengeleitet)'), F3)).toBe('Plenum, von Lernenden geleitet');
    expect(wertKlartext(a('F19', 'austausch'), F3)).toBe('Austausch unter den Lernenden');
  });

  it('unbekannte Formen fallen auf eine lesbare Kurzform zurück', () => {
    expect(wertKlartext(a('F99', { foo: 'bar', n: 2 }), F3)).toBe('foo: bar, n: 2');
    expect(wertKlartext(a('F40', 'xyz.unbekannt'), F3)).toBe('xyz.unbekannt');
    expect(wertKlartext(a('F40', 'act.observe'), F3)).toBe('Beobachten');
  });
});

describe('suchkern Anzeige: Sichten und Klartexte', () => {
  it('aussagenNachSicht: Reihenfolge der sechs Sichten, innerhalb nach Merkmalsnummer, mit Label und W-Fragen', () => {
    const g = aussagenNachSicht(m('productive-failure'), F3);
    const ord = g.map((x) => SICHT_REIHENFOLGE.indexOf(x.sicht));
    expect(ord).toEqual([...ord].sort((x, y) => x - y));
    expect(g.every((x) => x.merkmale.length > 0)).toBe(true);
    for (const x of g) {
      expect(x.label).toBe(F3.sichten.views[x.sicht].label);
      expect(x.w).toEqual(F3.sichten.views[x.sicht].w);
      const nr = x.merkmale.map((y) => Number(y.id.slice(1)));
      expect(nr).toEqual([...nr].sort((p, q) => p - q));
      for (const y of x.merkmale) {
        expect(F3.sichten.assignments.find((z) => z.attribute_id === y.id)!.default_view).toBe(x.sicht);
        expect(y.label).toBe(F3.merkmale.find((z) => z.id === y.id)!.label_de);
      }
    }
    // Keine Aussage geht verloren.
    expect(g.flatMap((x) => x.merkmale.flatMap((y) => y.aussagen)).length).toBe(m('productive-failure').merkmale.length);
    expect(g[0].sicht).toBe('goals_contents');
    expect(g[0].merkmale[0].id).toBe('F03');
  });

  it('funktioniert auch mit dem Bündel der Web-App', () => {
    const b = baueSuchkernBundle(F3);
    expect(aussagenNachSicht(b.methoden[0], b).length).toBeGreaterThan(0);
  });

  it('Rolle, Kraft, Status, Prüfstand, Suchfähigkeit im Klartext', () => {
    expect(rolleKlartext('bedingung')).toBe('Bedingung');
    expect(rolleKlartext('angebot')).toBe('Angebot');
    expect(rolleKlartext('interpretation')).toBe('Interpretation');
    expect(rolleKlartext('hinweis')).toBe('Hinweis');
    expect(kraftKlartext('hart')).toBe('hart');
    expect(statusKlartext('migriert')).toBe('aus dem Baustein übernommen');
    expect(statusKlartext('korrigiert')).toBe('korrigiert (Datenkorrektur)');
    expect(statusKlartext('abgeleitet')).toBe('abgeleitet');
    expect(statusKlartext('setzung (Pilot)')).toBe('Setzung (Pilot)');
    expect(statusKlartext('vorschlag')).toBe('Vorschlag, ungeprüft');
    expect(reviewKlartext('unreviewed')).toBe('ungeprüft');
    expect(reviewKlartext('reviewed')).toBe('geprüft');
    expect(suchfaehigKlartext('pilot')).toBe('suchfähig (Pilot, Lernhandlung gesetzt)');
    expect(suchfaehigKlartext('vorschlag')).toBe('Lernhandlung nur als Vorschlag');
    expect(suchfaehigKlartext('nein')).toBe('keine Lernhandlung, noch nicht suchfähig');
  });

  it('lernhandlungen: F03 mit Setzung, Vorschlag oder vorläufig (ki_geprueft, Datenbank 3.2.7)', () => {
    expect(lernhandlungen(m('productive-failure'))).toEqual([
      { handlung: 'act.investigate', status: 'setzung' },
      { handlung: 'act.compare', status: 'vorlaeufig' },
      { handlung: 'act.create', status: 'vorlaeufig' }
    ]);
    // Ein Vorschlag (2.3), den die KI-Prüfung bestätigt hat, ist vorläufig.
    expect(lernhandlungen(m('egg-race'))).toEqual([
      { handlung: 'act.create', status: 'vorlaeufig' },
      { handlung: 'act.investigate', status: 'vorlaeufig' },
      { handlung: 'act.plan', status: 'vorlaeufig' }
    ]);
    // Methoden ohne Lernhandlung in 3.0 haben seit 3.2.7 vorläufige.
    const nein = lernhandlungen(F3.methoden.find((x) => x.suchfaehig === 'nein' && x.kennung !== 'gruppenbildung-zufall')!);
    expect(nein.length).toBeGreaterThan(0);
    expect(nein.every((x) => x.status === 'vorlaeufig')).toBe(true);
    // Bekannte leere Lernhandlung ist eine Angabe, keine Lücke.
    expect(lernhandlungen(m('gruppenbildung-zufall'))).toEqual([]);
    expect(lernhandlungLeerBekannt(m('gruppenbildung-zufall'))).toBe(true);
    expect(lernhandlungLeerBekannt(m('productive-failure'))).toBe(false);
    // Jede Pilotmethode hat eine gesetzte Lernhandlung.
    expect(F3.methoden.filter((x) => x.suchfaehig === 'pilot').every((x) => lernhandlungen(x).some((y) => y.status === 'setzung'))).toBe(true);
  });
});
