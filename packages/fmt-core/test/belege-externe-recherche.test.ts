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

  it('jeder Ansatz hat eine Quelle, bis auf die ausdrücklich offenen', () => {
    const { ansaetze } = lies<{ ansaetze: Array<{ id: string; quelle?: string }> }>('fmt4', 'ansatzregister.json');
    expect(ansaetze.filter((a) => !a.quelle).map((a) => a.id).sort()).toEqual(['approach.berufsorientiert', 'approach.reflexiv']);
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
