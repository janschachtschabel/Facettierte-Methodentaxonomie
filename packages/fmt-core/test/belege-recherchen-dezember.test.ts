import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data', 'fmt4', 'methoden');

interface Methode {
  evidenz: Array<{ grad: string; evidenzBezug?: string; befund: string; quelle: string; geltung: string; umstritten?: string; fmt3?: { review?: string } }>;
  quellen: Array<{ titel: string; url?: string; quelltyp: string }>;
}
const lade = (k: string) => JSON.parse(fs.readFileSync(path.join(DIR, `${k}.json`), 'utf8')) as Methode;

/**
 * Checked on 2026-12-27 against the abstracts of the cited works (docs/datenpflege/2026-12-27-recherchen-dezember.md).
 * These studies examine a principle behind the method, not the method itself: [code, grade, first cited work].
 */
const NUR_PRINZIP: Array<[string, string, string]> = [
  ['kooperatives-skript', 'B', '10.1007/s10648-016-9361-7'],
  ['lernen-am-modell', 'B', '10.1007/s10648-010-9127-6'],
  ['rosenshine-daily-review', 'A', '10.1037/bul0000309'],
  ['vortrag-prompts', 'A', '10.1007/s10648-018-9434-x'],
  ['partnerarbeit', 'B', '10.1016/j.edurev.2013.02.002'],
  ['votum-ei', 'B', '10.1007/s11092-024-09450-9'],
  ['freihandexperiment', 'C', '10.1119/1.1707018'],
  ['ampelspiel', 'B', '10.1177/10983007070090020201'],
  ['entry-ticket', 'B', '10.1111/j.1745-3992.2011.00220.x'],
  ['vorfuehrung-rueckmeldung', 'B', '10.1007/s10648-019-09510-3'],
  ['zwei-sterne-ein-wunsch', 'B', '10.1007/s10648-019-09510-3'],
  ['demonstration-nachmachen', 'B', '10.3200/JMBR.38.3.185-205'],
  ['teil-ganz-ueben', 'B', '10.1177/0018720812451994'],
  ['kompetenzraster-diagnose', 'B', '10.1016/j.edurev.2022.100484'],
  ['selbstevaluation-bogen', 'B', '10.1016/j.edurev.2022.100484'],
  ['text-exzerpieren', 'A', '10.1007/s10648-021-09654-1'],
  ['induktives-entdecken', 'B', '10.1080/00461520.2013.775712'],
  ['eselsbruecken-mnemonik', 'B', '10.1177/1529100612453266']
];

describe('Recherchen vom 10. Dezember, geprüft eingebaut', () => {
  it.each(NUR_PRINZIP)('%s: Befund gilt dem Prinzip (Grad %s), die Studie ist verlinkt', (k, grad, doi) => {
    const m = lade(k);
    expect(m.evidenz.map((e) => `${e.grad}/${e.evidenzBezug}`)).toEqual([`${grad}/prinzip`]);
    expect(m.evidenz[0].umstritten).toBeTruthy();
    expect(m.evidenz[0].fmt3?.review).toBe('unreviewed');
    expect(m.quellen.map((q) => q.url)).toContain(`https://doi.org/${doi}`);
  });

  it('kooperatives-skript nennt den Effekt der Metaanalyse, nicht den früheren falschen Wert', () => {
    const { befund } = lade('kooperatives-skript').evidenz[0];
    expect(befund).toContain('0,20');
    expect(befund).not.toContain('0,55');
  });

  it('tps: Peer Instruction ist kein Beleg für Think-Pair-Share', () => {
    const [e] = lade('tps').evidenz;
    expect(e.quelle).not.toMatch(/Mazur/);
    expect(`${e.grad}/${e.evidenzBezug}`).toBe('C/methode');
  });

  it('Platzhalter „Meyer 1987; Mühlhausen 2023“ steht nicht neben einer eingebauten Studie', () => {
    for (const [k] of NUR_PRINZIP) expect(lade(k).evidenz.map((e) => e.quelle).join(), k).not.toMatch(/Mühlhausen/);
  });
});
