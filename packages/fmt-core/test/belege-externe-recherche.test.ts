import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATEN = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data');
const lies = <T>(...teile: string[]) => JSON.parse(fs.readFileSync(path.join(DATEN, ...teile), 'utf8')) as T;

interface Methode {
  evidenz: Array<{ grad: string; evidenzBezug?: string; befund: string; quelle: string; geltung: string; umstritten?: string; fmt3?: { review?: string } }>;
  quellen: Array<{ titel: string; url?: string; quelltyp: string }>;
}
const methode = (k: string) => lies<Methode>('fmt4', 'methoden', `${k}.json`);

/**
 * Checked on 2026-12-27 against the abstracts of the cited works (docs/datenpflege/2026-12-27-externe-recherche.md):
 * [code, grade/reference, link of the study that carries the finding].
 */
const STUDIEN: Array<[string, string, string]> = [
  ['schneeball-verfahren', 'C/methode', '10.1177/23821205261483954'],
  ['deduktives-erlaeutern', 'C/methode', '10.1016/j.system.2014.06.003'],
  ['methode-66', 'C/methode', '10.1186/s12909-026-09498-9'],
  ['clustering-schreiben', 'C/methode', '10.15738/kjell.12.3.201210.567'],
  ['abc-liste', 'C/prinzip', '10.1037/bul0000309'],
  ['impulsreferat', 'C/prinzip', '10.1177/009862830703400202'],
  ['strukturlegetechnik', 'B/prinzip', '10.3102/00346543076003413'],
  ['mind-mapping', 'C/methode', '10.1186/1472-6920-10-61'],
  ['chorsprechen', 'C/methode', '10.1080/1045988x.2012.682184'],
  ['world-cafe', 'C/methode', '10.1186/s12912-026-05708-3'],
  ['erfindungsaufgabe', 'B/prinzip', '10.3102/00346543211019105'],
  ['demonstrationsexperiment', 'C/methode', '10.1119/1.1707018'],
  ['vier-stufen-methode', 'B/prinzip', '10.7717/peerj.10129'],
  ['deliberation', 'C/methode', '10.1017/xps.2019.29'],
  ['schnitzeljagd', 'C/methode', '10.1109/tlt.2023.3328913'],
  ['lernvertrag', 'C/methode', '10.14196/mjiri.31.72'],
  ['ki-textfeedback', 'B/prinzip', '10.3389/frai.2023.1162454'],
  ['scamper', 'C/programm', '10.1016/j.tsc.2025.101758'],
  ['pinnwandmoderation', 'C/prinzip', '10.1207/s15324834basp1201_1']
];

/** Only the use of the method is documented; the entry has to say so. */
const NUR_PRAXIS = ['stummer-impuls', 'transferaufgabe', 'lernplakat', 'lerntempo-duett', 'dynamische-urteilsbildung', 'aktives-zuhoeren',
  'soziometrie-aufstellung', 'lernwerkstatt', 'kraftfeldanalyse', 'markt-der-moeglichkeiten', 'karikatur-bildanalyse', 'swot-analyse', 'wandzeitung',
  'musik-bewegung-hoeren'];

describe('Antworten der externen Recherche, geprüft eingebaut', () => {
  it.each(STUDIEN)('%s: %s, die Studie ist verlinkt', (k, stufe, doi) => {
    const m = methode(k);
    expect(m.evidenz.map((e) => `${e.grad}/${e.evidenzBezug}`)).toEqual([stufe]);
    expect(m.evidenz[0].fmt3?.review).toBe('unreviewed');
    expect(m.evidenz[0].quelle).not.toMatch(/Mühlhausen/);
    expect(m.quellen.map((q) => q.url)).toContain(`https://doi.org/${doi}`);
  });

  it.each(NUR_PRAXIS)('%s: nennt offen, dass eine Wirkungsstudie fehlt, und hat eine Fachquelle', (k) => {
    const m = methode(k);
    expect(`${m.evidenz[0].grad}/${m.evidenz[0].evidenzBezug}`).toBe('C/methode');
    expect(m.evidenz[0].befund).toMatch(/^Nur als Praxis belegt: .*Eine Wirkungsstudie wurde nicht gefunden\.$/);
    expect(m.evidenz[0].quelle).not.toMatch(/Mühlhausen/);
    expect(m.quellen.some((q) => q.quelltyp !== 'wikipedia' && q.url)).toBe(true);
  });

  it('Gegenbefunde stehen im Eintrag', () => {
    expect(methode('deliberation').evidenz[0].befund).toContain('kaum Zuwachs');
    expect(methode('mind-mapping').evidenz[0].befund).toContain('kein Vorteil');
    expect(methode('impulsreferat').evidenz[0].befund).toContain('kaum belegt');
    expect(methode('ki-textfeedback').evidenz[0].umstritten).toContain('Bastani');
  });

  it('Pro-Contra-Debatte: Befund zum Programm Jugend debattiert bleibt, der zur Methode kommt dazu', () => {
    expect(methode('pro-contra-debatte').evidenz.map((e) => `${e.grad}/${e.evidenzBezug}`)).toEqual(['C/programm', 'C/methode']);
  });

  it('jeder Ansatz hat eine Quelle', () => {
    const { ansaetze } = lies<{ ansaetze: Array<{ id: string; quelle?: string }> }>('fmt4', 'ansatzregister.json');
    expect(ansaetze.filter((a) => !a.quelle).map((a) => a.id).sort()).toEqual([]);
  });

  it('Unterstützungsbedarfe: neue Quellen ändern die Einstufung der Regel nicht', () => {
    const { merkmale } = lies<{ merkmale: Array<{ id: string; grundlage: string; quelle?: string }> }>('teilgruppen.json');
    const zeile = (id: string) => merkmale.find((m) => m.id === id)!;
    for (const [id, grundlage] of [['arbeitet-schnell', 'S'], ['anschauung', 'S'], ['emotional-sozial', 'U'], ['selbstregulation-gering', 'U']] as const) {
      expect(zeile(id).grundlage, id).toBe(grundlage);
      expect(zeile(id).quelle, id).toBeTruthy();
    }
  });
});

/** Second round (N1 to N4), checked on 2026-12-27: [code, grade/reference, link of the study]. */
const STUDIEN_RUNDE_2: Array<[string, string, string]> = [
  ['fishbowl', 'C/methode', '10.1080/2331186x.2026.2649980'],
  ['one-minute-paper', 'C/methode', '10.2466/11.04.pr0.115c12z3'],
  ['storytelling', 'B/prinzip', '10.31219/osf.io/ev6gd'],
  ['ankerfall', 'C/methode', '10.1177/016264349801300403'],
  ['kriteriales-rubric', 'B/methode', '10.1007/s10648-023-09823-4'],
  ['lehrgespraech', 'C/prinzip', '10.3102/00346543057001069'],
  ['erotematik', 'C/prinzip', '10.3102/00346543051002237'],
  ['vorlesen-lesung', 'B/prinzip', '10.1177/0022219410378444'],
  ['numbered-heads-together', 'C/methode', '10.1007/s10864-010-9108-3']
];

/** Patterns whose source names a published model or the reviewed parts: [id, address of the model or study]. */
const MUSTER_RUNDE_2: Array<[string, string]> = [
  ['procedure_skill', 'aft.org'],
  ['general_problem_solving', '10.3102/00346543211019105'],
  ['retrieval_facts', '10.1037/bul0000309'],
  ['psychomotor_skill', '10.3205/zma001062'],
  ['conditioning_training', '10.1136/bjsports-2014-094228'],
  ['language_communication', '10.1002/9781118784235.eelt0092'],
  ['text_media_analysis', 'lehrerfortbildung-bw.de'],
  ['play_based', '10.1111/cdev.13730'],
  ['design_cycle', 'jpl.nasa.gov'],
  ['experience_reflection', 'reflection.ed.ac.uk'],
  ['simulation_game', 'bpb.de'],
  ['work_reception', 'goethe.de'],
  ['exam_preparation', '10.3102/00346543251360775'],
  ['field_inquiry', 'edb.gov.hk'],
  ['inquiry_research', 'Big6']
];

describe('Zweite Runde der externen Recherche', () => {
  it.each(STUDIEN_RUNDE_2)('%s: %s, die Studie ist verlinkt', (k, stufe, doi) => {
    const m = methode(k);
    expect(m.evidenz.map((e) => `${e.grad}/${e.evidenzBezug}`)).toEqual([stufe]);
    expect(m.evidenz[0].fmt3?.review).toBe('unreviewed');
    expect(m.evidenz[0].quelle).not.toMatch(/Mühlhausen|Mol & Bus/);
    expect(m.quellen.map((q) => q.url)).toContain(`https://doi.org/${doi}`);
  });

  it('Einzelarbeit: nennt offen, dass eine Wirkungsstudie fehlt', () => {
    const m = methode('einzelarbeit-uebung');
    expect(`${m.evidenz[0].grad}/${m.evidenz[0].evidenzBezug}`).toBe('C/methode');
    expect(m.evidenz[0].befund).toMatch(/^Nur als Praxis belegt: .*Eine Wirkungsstudie wurde nicht gefunden\.$/);
  });

  it.each(MUSTER_RUNDE_2)('sequence.%s: Quelle genannt, Grenze der Aussage auch', (id, stelle) => {
    const { muster } = lies<{ muster: Array<{ id: string; quelle?: string }> }>('fmt4', 'ablaufmuster.json');
    const quelle = muster.find((m) => m.id === `sequence.${id}`)?.quelle ?? '';
    expect(quelle).toContain(stelle);
    expect(quelle).toContain('Wirkung der ganzen Phasenfolge nicht belegt');
  });
});

/** Third round (O1 to O3), checked on 2026-12-27: [id, address of the model, address of a study or null]. */
const MUSTER_RUNDE_3: Array<[string, string, string | null]> = [
  ['explicit_instruction', 'teachingtools.uzh.ch', '10.3102/0034654317751919'],
  ['concept_building', 'josefleisen.de', '10.3102/00346543211019105'],
  ['scientific_inquiry', 'media.bscs.org', '10.3102/0034654315627366'],
  ['cooperative_construction', 'methodenkartei.uni-oldenburg.de', '10.1037/edu0000730'],
  ['problem_based_learning', 'lehreladen.ruhr-uni-bochum.de', '10.1016/s0959-4752(02)00025-7'],
  ['project_based', 'beltz.de', '10.1016/j.edurev.2018.11.001'],
  ['argumentation_judgment', 'bpb.de', '10.3102/0013189x08330540'],
  ['creative_production', 'ku.de', '10.1016/j.destud.2015.04.004'],
  ['source_work', 'klett.de', '10.1080/07370008.2011.634081'],
  ['peer_review', 'starkerstart.uni-frankfurt.de', '10.1080/02602938.2018.1545896'],
  ['flipped_qa', 'die-bonn.de', '10.3389/feduc.2022.956416'],
  ['task_based_language', 'Willis', '10.1177/13621688231167573'],
  ['diagnostic_support', 'sinus-an-grundschulen.de', '10.1111/ldrp.12172'],
  ['group_decision', 'pedocs.de', '10.1080/09500693.2011.617789'],
  ['kickoff', 'aseminar.schule.de', '10.3102/00028312017002211'],
  ['sel_regulation', 'pedocs.de', '10.1007/s10567-019-00308-x'],
  ['self_regulated_learning', '10.3389/fpsyg.2017.00422', '10.1007/s11409-008-9029-x'],
  ['experiential_cycle', 'Kolb', '10.1177/1053825914547153'],
  ['mastery_loop', 'bildungsserver.berlin-brandenburg.de', '10.3102/00346543060002265'],
  ['observe_interpret_respond', 'dji.de', null]
];

describe('Dritte Runde der externen Recherche', () => {
  const { muster } = lies<{ muster: Array<{ id: string; quelle?: string }> }>('fmt4', 'ablaufmuster.json');
  const quelle = (id: string) => muster.find((m) => m.id === `sequence.${id}`)?.quelle ?? '';

  it('jede Phasenfolge hat eine Quelle', () => {
    expect(muster.filter((m) => !m.quelle).map((m) => m.id)).toEqual([]);
  });

  it.each(MUSTER_RUNDE_3)('sequence.%s: Modell, Studie und Grenze genannt', (id, modell, studie) => {
    expect(quelle(id)).toContain(modell);
    if (studie) expect(quelle(id)).toContain(studie);
    expect(quelle(id)).toContain('Wirkung der ganzen Phasenfolge nicht belegt');
  });

  it('5E: als einzige Folge selbst geprüft, aber nur für längere Einheiten', () => {
    expect(quelle('inquiry_5e')).toContain('10.1177/23328584241269866');
    expect(quelle('inquiry_5e')).toContain('nicht für einzelne Stunden');
  });

  it('Klassenrat, Gruppenpuzzle und Flipped Classroom nennen die Grenzen', () => {
    expect(methode('klassenrat').evidenz[0].befund).toMatch(/^Nur als Praxis belegt: .*Eine Wirkungsstudie wurde nicht gefunden\.$/);
    expect(methode('gruppenpuzzle').evidenz.map((e) => `${e.grad}/${e.evidenzBezug}`)).toEqual(['A/prinzip', 'B/methode']);
    expect(methode('gruppenpuzzle').evidenz[1].quelle).toContain('Stanczak et al. 2022');
    expect(methode('flipped').evidenz[0].umstritten).toContain('Kapur et al. 2022');
  });
});
