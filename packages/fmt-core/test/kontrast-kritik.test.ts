import { describe, it, expect } from 'vitest';
import {
  SOFT_WEIGHTS,
  createMatcher,
  createValidator,
  AFFEKTIVE_NIVEAUSYSTEME,
  PROFICIENCY_NIVEAUSYSTEME,
  QUALIFIKATIONS_UND_SPRACHSYSTEME,
  anspruchsbandAusNiveau,
  explainSoftScore,
  softScore
} from '../src/index.js';
import { datenschutzHinweis, ohnePersonenangaben } from '../src/datenschutz.js';
import { loadFmtData } from '../src/load-data.js';
import path from 'node:path';

const DATA_DIR = path.resolve(import.meta.dirname, '..', '..', '..', 'data');
const data = loadFmtData(DATA_DIR);
const matcher = createMatcher(data, createValidator(data));

describe('Kontrastive Qualitaets- und Konsistenztests (Drittpruefung + loop16)', () => {
  it('trennt kompositionell Produktion vs. Analyse (Fabel schreiben vs. Fabel analysieren)', () => {
    const schreiben = matcher.lesen('Deutsch 6. Klasse: Fabeln analysieren und eine eigene Fabel schreiben, 90 Min, 25 Kinder.');
    const analysieren = matcher.lesen('Deutsch 6. Klasse: Eine Fabel analysieren und die Moral verstehen, 45 Min, 25 Kinder.');
    expect(schreiben.kriterien.zielart).toBe('gestalten');
    expect(analysieren.kriterien.zielart).not.toBe('gestalten');
  });

  it('ordnet Zentralperspektive zeichnen als gestalten (nicht bewegung!) ein, Erklaeren dagegen nicht', () => {
    const zeichnen = matcher.lesen('Kunst 7. Klasse: Zentralperspektive zeichnen (Straße mit Häusern), 90 Minuten, 27 SuS im Kunstraum.');
    const erklaeren = matcher.lesen('Kunst 7. Klasse: Prinzipien der Zentralperspektive verstehen und erklären, 45 Minuten.');
    expect(zeichnen.kriterien.zielart).toBe('gestalten');
    expect(zeichnen.kriterien.zielart).not.toBe('bewegung');
    expect(erklaeren.kriterien.zielart).not.toBe('gestalten');
  });

  it('erkennt Online-Vorlesung als digital (nicht Hoersaal) und Seminar 100 Personen nicht automatisch als Hoersaal', () => {
    const online = matcher.lesen('Universität Online-Vorlesung Einführung in die Statistik, 90 Min, 120 Studierende.');
    const seminar = matcher.lesen('Universität Seminar Ethik der KI, 90 Min, 100 Studierende.');
    expect(online.kriterien.raum).not.toBe('hoersaal');
    expect(seminar.kriterien.raum).not.toBe('hoersaal');
  });

  it('leitet aus bildungsstufe/ISCED kein DQR ab und trennt Krathwohl, Dreyfus und DQR/GER sauber', () => {
    expect(AFFEKTIVE_NIVEAUSYSTEME.has('affektiv_krathwohl')).toBe(true);
    expect(PROFICIENCY_NIVEAUSYSTEME.has('dreyfus')).toBe(true);
    expect(QUALIFIKATIONS_UND_SPRACHSYSTEME.has('dqr')).toBe(true);
    expect(QUALIFIKATIONS_UND_SPRACHSYSTEME.has('ger')).toBe(true);
    for (const sys of ['affektiv_krathwohl', 'dreyfus', 'dqr', 'ger']) {
      expect(anspruchsbandAusNiveau({ system: sys, stufe: 'test' })).toEqual([]);
    }
    // Ohne explizites DQR darf Hochschule allein keine Methode allein wegen DQR umordnen
    const ohneDqr = matcher.zuordnen({ modus: 'phase', lernfunktion: ['verstehen'], bildungsstufe: 'hochschule' });
    const mitDqr7 = matcher.zuordnen({ modus: 'phase', lernfunktion: ['verstehen'], bildungsstufe: 'hochschule', dqr: ['dqr-7'] });
    expect(ohneDqr.modus).toBe('phase');
    expect(mitDqr7.modus).toBe('phase');
  });

  it('erlaubt aufwaermen und spielform-zielspiel in einer Sporthalle (kein aussenort-Konflikt)', () => {
    const orient = matcher.zuordnen({
      modus: 'phase',
      fachbereich: 'sport',
      raum: 'bewegungsraum',
      gruppe: 24,
      zeitMin: 90,
      lernfunktion: ['orientierung']
    });
    const anw = matcher.zuordnen({
      modus: 'phase',
      fachbereich: 'sport',
      raum: 'bewegungsraum',
      gruppe: 24,
      zeitMin: 90,
      lernfunktion: ['anwendung']
    });
    expect(orient.modus).toBe('phase');
    expect(anw.modus).toBe('phase');
    if (orient.modus === 'phase') {
      expect(orient.vorschlaege.some((v) => v.baustein === 'aufwaermen')).toBe(true);
    }
    if (anw.modus === 'phase') {
      expect(anw.vorschlaege.some((v) => v.baustein === 'spielform-zielspiel')).toBe(true);
    }
  });

  it('respektiert Negation ("keine Gruppenarbeit") und schliesst reine Kleingruppenmethoden aus Top-Plaetzen aus', () => {
    const res = matcher.zuordnen({
      modus: 'phase',
      lernfunktion: ['verstehen'],
      text: 'Biologie 9. Klasse, 45 min, bitte keine Gruppenarbeit.'
    });
    expect(res.modus).toBe('phase');
    if (res.modus === 'phase') {
      const top = data.bausteine.find((b) => b.kennung === res.vorschlaege[0]?.baustein);
      expect(top).toBeDefined();
      const nurGruppe = (top?.interaktion || []).every((i) => i.startsWith('kleingruppe'));
      expect(nurGruppe).toBe(false);
    }
  });

  it('ordnet Medizinstudium als beruf-praxis ein und vermeidet Freihandexperiment/Osborn im klinischen POL (#231)', () => {
    const text =
      'Medizinstudium (Klinischer Abschnitt): Problemorientiertes Lernen (POL) zu einem Fall mit akuter Dyspnoe, 90 min, 10 Studierende im Seminarraum.';
    const gelesen = matcher.lesen(text);
    expect(gelesen.kriterien.fachbereich).toBe('beruf-praxis');
    const plan = matcher.zuordnen({ modus: 'ablauf', text });
    expect(plan.modus).toBe('ablauf');
    if (plan.modus === 'ablauf') {
      const ids = plan.schritte.map((s) => s.baustein);
      expect(ids).not.toContain('freihandexperiment');
      expect(ids).not.toContain('osborn-checkliste');
      expect(ids).not.toContain('reverse-brainstorming');
    }
  });

  it('blockt Kreativitaetstechniken bei untersuchendem Physik-Experiment (#122), erlaubt sie aber bei expliziter Ideenfindung', () => {
    const dichte = matcher.zuordnen({
      modus: 'ablauf',
      text: 'Physik 8. Klasse: Dichte von Körpern bestimmen (Überlaufgefäß und Waage), 45 Min, 24 SuS, Einzelstunde für ein Experiment.'
    });
    expect(dichte.modus).toBe('ablauf');
    if (dichte.modus === 'ablauf') {
      const ids = dichte.schritte.map((s) => s.baustein);
      expect(ids).not.toContain('reverse-brainstorming');
      expect(ids).not.toContain('osborn-checkliste');
      expect(ids).not.toContain('synektik');
    }

    const ideen = matcher.zuordnen({
      modus: 'phase',
      lernfunktion: ['problemloesen'],
      text: 'Physik 8. Klasse: Kreative Ideen sammeln und Brainstorming für ein neues Experiment, 45 Min.'
    });
    expect(ideen.modus).toBe('phase');
    if (ideen.modus === 'phase') {
      expect(ideen.vorschlaege.length).toBeGreaterThan(0);
    }
  });

  it('dehnt Randphasen (Einstieg/Abschluss) bei der Zeitverteilung nicht ueberproportional auf (>25% bei 45/90 Min.)', () => {
    const plan = matcher.zuordnen({
      modus: 'ablauf',
      text: 'Religion 1. Klasse katholisch: Schöpfungsgeschichte erleben und gestalten, 45 min, 17 Kinder.'
    });
    expect(plan.modus).toBe('ablauf');
    if (plan.modus === 'ablauf' && plan.entwurf?.kind === 'sequence') {
      const schritte = plan.entwurf.schritte.filter((s) => s.kind === 'step');
      const letzte = schritte[schritte.length - 1];
      if (letzte && letzte.kind === 'step' && letzte.dauerMin != null) {
        const b = data.bausteine.find((x) => x.kennung === letzte.baustein);
        const cap = Math.max(b?.dauerMin ?? 5, Math.round(45 * 0.25));
        expect(letzte.dauerMin).toBeLessThanOrEqual(cap);
      }
    }
  });

  it('trennt DaZ als Lernbedingung (Sachunterricht bleibt nawi-technik) von DaZ-Sprachkurs (sprachen)', () => {
    const sach = matcher.lesen('Sachunterricht 3. Klasse: Wasserkreislauf, 45 min, 22 Kinder, davon 6 DaZ-Kinder.');
    const dazKurs = matcher.lesen('DaZ-Intensivklasse (Sek I): Wortschatz Einkaufen und Arztbesuch, 90 min.');
    expect(sach.kriterien.fachbereich).toBe('nawi-technik');
    expect(dazKurs.kriterien.fachbereich).toBe('sprachen');
  });

  it('schuetzt personenbezogene Gesundheitsdaten (Name + Diagnose) und liefert Art.-9-Hinweis', () => {
    const text = 'Mathe 4. Klasse, Bruchrechnung, 45 min, Jonas Müller hat ADHS und LRS.';
    const hinweis = datenschutzHinweis(text);
    expect(hinweis).toContain('Art. 9 DSGVO');
    const bereinigt = ohnePersonenangaben('Bruchrechnung, Jonas Müller hat ADHS');
    expect(bereinigt).not.toContain('Jonas');
    expect(bereinigt).not.toContain('Müller');
  });

  it('behandelt unbekannten Raum als neutral (schliesst keine Methode wegen fehlendem Raum aus)', () => {
    const ohneRaum = matcher.zuordnen({ modus: 'phase', lernfunktion: ['erwerb'], zeitMin: 45 });
    expect(ohneRaum.modus).toBe('phase');
    if (ohneRaum.modus === 'phase') {
      expect(ohneRaum.vorschlaege.length).toBeGreaterThan(10);
    }
  });

  it('vermeidet schriftlastige Kompetenzraster-Diagnoseboegen in einer 1.-Klasse-Stunde ohne Lese-/Schreibkompetenz', () => {
    const plan = matcher.zuordnen({
      modus: 'ablauf',
      text: '1. Klasse Grundschule, 45 min: Schöpfungsgeschichte erleben und gestalten, 18 Kinder.'
    });
    expect(plan.modus).toBe('ablauf');
    if (plan.modus === 'ablauf') {
      const ids = plan.schritte.map((s) => s.baustein);
      expect(ids).not.toContain('kompetenzraster-diagnose');
    }
  });

  it('kennzeichnet mehrsitzige Arrangements (POL 90 Min.) als Teilsitzung (partial_of_pattern), normale Einzelstunden nicht', () => {
    const pol = matcher.zuordnen({
      modus: 'ablauf',
      text: 'Medizinstudium (Klinischer Abschnitt): Problemorientiertes Lernen (POL) zu einem Fall mit akuter Dyspnoe, 90 min, 10 Studierende im Seminarraum.'
    });
    const normal = matcher.zuordnen({
      modus: 'ablauf',
      text: 'Biologie 7. Klasse: Fotosynthese verstehen, 45 min, 26 SuS.'
    });
    expect(pol.modus).toBe('ablauf');
    expect(normal.modus).toBe('ablauf');
    if (pol.modus === 'ablauf' && normal.modus === 'ablauf') {
      expect(pol.annahmen.some((x) => x.includes('Teilsitzung (partial_of_pattern)'))).toBe(true);
      expect(normal.annahmen.some((x) => x.includes('Teilsitzung (partial_of_pattern)'))).toBe(false);
    }
  });

  it('warnt bei extremer Altersueberforderung in der Primarstufe (#296), aber nicht in Sek II / Hochschule', () => {
    const primar = matcher.zuordnen({
      modus: 'ablauf',
      text: '1. Klasse Grundschule, 45 min: Kinder sollen selbstständig wissenschaftliche Quellen im Internet recherchieren und eine 2-seitige Erörterung schreiben.'
    });
    const sek2 = matcher.zuordnen({
      modus: 'ablauf',
      text: 'Deutsch Q1 (11. Klasse), 90 min: Wissenschaftliche Quellen prüfen und eine 2-seitige Erörterung schreiben.'
    });
    expect(primar.modus).toBe('ablauf');
    expect(sek2.modus).toBe('ablauf');
    if (primar.modus === 'ablauf' && sek2.modus === 'ablauf') {
      expect(primar.annahmen.some((x) => x.includes('Altersangemessenheit'))).toBe(true);
      expect(sek2.annahmen.some((x) => x.includes('Altersangemessenheit'))).toBe(false);
    }
  });

  it('liefert mit explainSoftScore einen vollstaendigen, summenkonsistenten Score-Trace', () => {
    const parts = {
      ansatzMiss: false,
      softFilterMisses: 1,
      variety: 0,
      overBudgetMin: 5,
      underBudgetMin: 0,
      techUnasked: false,
      textRelevance: 0.8,
      evidence: 'B' as const,
      draft: false,
      functionPosition: 1,
      vorbereitungMin: 20,
      fachbereich: 'passt' as const,
      mentioned: false,
      taxonomiePassung: -0.45
    };
    const trace = explainSoftScore(parts);
    const sum = Object.values(trace.beitraege).reduce((a, b) => a + b, 0);
    expect(trace.gesamt).toBeCloseTo(softScore(parts), 10);
    expect(trace.gesamt).toBeCloseTo(sum, 10);
    expect(trace.beitraege.fachbereich).toBe(SOFT_WEIGHTS.fachbereichPasst);
    expect(trace.beitraege.taxonomiePassung).toBe(-0.45);
  });
});
