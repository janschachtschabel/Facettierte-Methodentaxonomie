import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Grundregel (Jan, 29.12.2026): Die Methodenwahl nutzt immer alle Merkmale. Eine neu gelernte Tabelle darf keinen Kopf verlieren,
 * den die ausgelieferte schon kannte. Kopfmengen vom Stand 769f2355 (Tabellen aus PR 181); nur erweitern, nie kürzen.
 */
const GEWICHTE = [
  'abhaengigkeit', 'aktivierung', 'aktivitaet', 'anforderungsbereich', 'anlass', 'anleitung', 'ansatz', 'anwendungsfeld',
  'arbeitsgegenstand', 'arbeitsteilung', 'aufhaenger', 'ausdruck', 'ausgangspunkt', 'begleitziel', 'beteiligung', 'beurteilung',
  'bewegungsmuster', 'bildungsstufe', 'darstellungsform', 'differenzierungsart', 'diskurs', 'entdeckbarkeit', 'entscheidungsrecht', 'erfahrungslernen',
  'ergebnistraeger', 'erkenntnisweg', 'fach', 'facharbeitsweise', 'fachbereich', 'fehlvorstellungen', 'granularitaet', 'gruppenbildung',
  'gruppensituation', 'handlung', 'hauptarbeitsform', 'heterogenitaet', 'informationsfluss', 'informationsverteilung', 'input', 'kette',
  'kompetenzbereich', 'komplexitaet', 'konzentration', 'kreativitaet', 'lernendenrolle', 'lernort', 'lernprozess', 'lernstandskenntnis',
  'lernwegorganisation', 'lernzielniveau', 'loesungsweg', 'material', 'nachbereitung', 'oeffentlichkeit', 'perspektiven', 'phasenfolge',
  'planungsprofil', 'praxis', 'problemfunktion', 'problemstruktur', 'produktart', 'reflexion', 'regelung', 'reihenfolge',
  'repraesentation', 'rolle', 'rueckmeldeform', 'rueckmeldung', 'selbststaendigkeit', 'sicherheit', 'sicherung', 'sozialform',
  'sozialformwechsel', 'spielform', 'sprachanforderung', 'stoffumfang', 'strittigkeit', 'stundenfunktion', 'stundenprodukt', 'transfer',
  'uebung', 'unterschied', 'unterstuetzung', 'untersuchung', 'verfahren', 'vorlauf', 'vorliebe', 'vorwissen',
  'weltbezug', 'wer-mit-wem', 'wissensart', 'wissensquelle', 'zerlegbarkeit', 'zielart', 'zielstruktur', 'zusammenarbeit',
  'zusammenfuehrung', 'zuweisung',
];
const ELEMENTTEIL = [
  'abhaengigkeit', 'aktivierung', 'aktivitaet', 'anforderungsbereich', 'anlass', 'anleitung', 'ansatz', 'anwendungsfeld',
  'arbeitsgegenstand', 'arbeitsteilung', 'aufhaenger', 'aufwand', 'ausdruck', 'ausgangspunkt', 'begleitziel', 'beteiligung',
  'beurteilung', 'bewegungsmuster', 'bildungsstufe', 'darstellungsform', 'differenzierungsart', 'diskurs', 'entdeckbarkeit', 'entscheidungsrecht',
  'erfahrungslernen', 'ergebnistraeger', 'erkenntnisweg', 'facharbeitsweise', 'fachbereich', 'fehlvorstellungen', 'granularitaet', 'gruppenbildung',
  'gruppensituation', 'handlung', 'hauptarbeitsform', 'heterogenitaet', 'informationsfluss', 'informationsverteilung', 'input', 'kompetenzbereich',
  'komplexitaet', 'konzentration', 'kreativitaet', 'lernendenrolle', 'lernort', 'lernprozess', 'lernstandskenntnis', 'lernwegorganisation',
  'lernzielniveau', 'loesungsweg', 'material', 'motivation', 'nachbereitung', 'oeffentlichkeit', 'personal', 'perspektiven',
  'phasenfolge', 'praxis', 'problemfunktion', 'problemstruktur', 'produktart', 'reflexion', 'regelung', 'reihenfolge',
  'repraesentation', 'rolle', 'rueckmeldeform', 'rueckmeldung', 'selbststaendigkeit', 'sicherheit', 'sicherung', 'sozialform',
  'sozialformwechsel', 'spielform', 'sprachanforderung', 'stoffumfang', 'strittigkeit', 'stundenfunktion', 'stundenprodukt', 'transfer',
  'uebung', 'unterschied', 'unterstuetzung', 'untersuchung', 'verfahren', 'vorgaben', 'vorlauf', 'vorliebe',
  'vorwissen', 'weltbezug', 'wer-mit-wem', 'wissensart', 'wissensquelle', 'zerlegbarkeit', 'zielart', 'zielstruktur',
  'zusammenarbeit', 'zusammenfuehrung', 'zuweisung',
];

const wurzel = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const lies = (datei: string) => JSON.parse(fs.readFileSync(path.resolve(wurzel, process.env.FMT_KOEPFE_DATEN ?? 'data', datei), 'utf8'));

describe('Methodentabellen nutzen alle Merkmale', () => {
  it('methodenwerte.json kennt jeden bisherigen Stundenkopf', () => {
    const koepfe = new Set(Object.keys(lies('methodenwerte.json').gewichte).map((k) => k.split('=')[0]));
    expect(GEWICHTE.filter((k) => !koepfe.has(k))).toEqual([]);
  });

  it('elementgewichte.json gewichtet an den Methoden jedes bisherige Merkmal', () => {
    const koepfe = new Set(Object.keys(lies('elementgewichte.json').arten.methode));
    expect(ELEMENTTEIL.filter((k) => !koepfe.has(k))).toEqual([]);
  });
});
