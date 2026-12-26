import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { nenntAblauf } from '../src/index.js';
import { loadFmtData } from '../src/load-data.js';

const { ketten } = loadFmtData(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../data'));
const nennt = (text: string, id: string) => nenntAblauf(text, ketten.find((k) => k.id === id)!);

describe('Nennt der Text den Ablauf ausdrücklich?', () => {
  it('erkennt benannte Modelle', () => {
    expect(nennt('Optik Klasse 8 nach dem 5E-Modell', 'fuenf-e')).toBe(true);
    expect(nennt('Fallarbeit in der Pflege als Siebensprung (PBL)', 'pbl-siebensprung')).toBe(true);
    expect(nennt('Auftrag annehmen, nach dem Modell der vollständigen Handlung', 'vollstaendige-handlung')).toBe(true);
    expect(nennt('Bruchrechnung mit direkter Instruktion', 'direkte-instruktion')).toBe(true);
  });

  it('andere Abläufe nur, wenn der Text sie als Ablauf oder Kette nennt', () => {
    expect(nennt('Bitte den Ablauf „Urteilsbildung“ für eine Debatte', 'urteilsbildung')).toBe(true);
    expect(nennt('Klasse 9 plant ein Schülerexperiment, bitte die Kette Experimentieren', 'experiment')).toBe(true);
    expect(nennt('Die Klasse übt Urteilsbildung an einem Fall', 'urteilsbildung')).toBe(false);
    expect(nennt('Der Ablauf einer Zellteilung, danach Konzeptaufbau', 'urteilsbildung')).toBe(false);
  });

  it('ein Thema ist kein Wunsch', () => {
    expect(nennt('Chemie Klasse 8: Was braucht eine Kerze zum Brennen?', 'konzeptaufbau')).toBe(false);
    expect(nennt('Raum 25E, Klasse 7', 'fuenf-e')).toBe(false);
  });

  it('jeder benannte Ablauf steht im Katalog', () => {
    for (const k of ketten) expect(nennt(`Bitte den Ablauf ${k.label}`, k.id), k.id).toBe(true);
  });
});
