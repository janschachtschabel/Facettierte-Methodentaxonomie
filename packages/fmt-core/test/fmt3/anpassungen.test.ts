import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../../src/load-data.js';
import { loadFmt3Data } from '../../src/fmt3/laden.js';
import {
  DIFF_MATRIX_MEASURES,
  DIFF_MATRIX_VARIABLES,
  lehrkraftGebunden,
  teilgruppenAntworten,
  zeilenHilfe,
  type MethodAdjustmentGroup
} from '../../src/index.js';
import {
  ADAPTER_TEXTE,
  baueDifferenzierungspruefungFuerPlan,
  type PlanPhase,
  type PlanPruefung,
  type PlanTeilgruppe,
  type TeilgruppenPruefung
} from '../../src/fmt3/anpassungen.js';
import type { DiffBeleg } from '../../src/fmt3/differenzierung.js';
import { METHODEN_HILFE_IDS } from '../../src/methodenHilfen.js';

// Adapter zwischen der vorhandenen Binnendifferenzierung der App (teilgruppenAntworten) und der Prüfung der
// Binnendifferenzierung in FMT 3.0 (Entscheidung D7). Alle Szenarien laufen über die echten Daten: Antworten der App aus
// teilgruppenAntworten, Methodendaten 3.0 aus data/fmt3, Zuordnung aus data/fmt3/regeln/teilgruppen_bedarf.json.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const DATA = path.join(ROOT, 'data');
const D = loadFmtData(DATA);
const F3 = loadFmt3Data(DATA);
const R = { teilgruppen: D.teilgruppen, regeln: D.regeln, schemes: D.schemes };
const T = F3.regeln.teilgruppenBedarf;
const UI = F3.uiTexte.differenzierung as {
  status: Record<string, string>;
  passive_rolle: string;
  hilfe_unzulaessig: string;
  befunde: Record<string, string>;
  stand: Record<string, string>;
};
const M3 = new Map(F3.methoden.map((m) => [m.kennung, m]));
const B = new Map(D.bausteine.map((b) => [b.kennung, b]));
const block = (k: string) => {
  const b = B.get(k);
  if (!b) throw new Error(`Baustein ${k} fehlt`);
  return b;
};
const MAIN: MethodAdjustmentGroup = { id: 'alle', label: 'Alle', isMain: true };
const AUSSERHALB = 'Für dieses Merkmal kennt FMT 3.0 keinen prüfbaren Bedarf; der Vorschlag der App ist ein ungeprüfter didaktischer Hinweis.';
const UNBEKANNT = 'Ob die Methode diesen Bedarf berührt, ist im Katalog nicht angegeben.';

const G = {
  bewegung: { id: 'bewegung', label: 'Kann sich nicht frei bewegen', selectedValues: { 'foerderbedarf-koerperlich': 'foerderbedarf-koerperlich-deutlich' }, anzahl: 2 },
  ohneBewegung: { id: 'ohne-bewegung', label: 'Ohne Bewegung', ohneBewegung: true, anzahl: 2 },
  ohneBewegung2: { id: 'ohne-bewegung-2', label: 'Ohne Bewegung (zweite Gruppe)', ohneBewegung: true, anzahl: 2 },
  lesen: { id: 'lesen', label: 'Kann nicht lesen', ohneSchrift: ['lesen'], anzahl: 3 },
  sehen: { id: 'sehen', label: 'Sehbeeinträchtigung', selectedValues: { 'foerderbedarf-sehen': 'foerderbedarf-sehen-deutlich' }, anzahl: 1 },
  hoeren: { id: 'hoeren', label: 'Hörbeeinträchtigung', selectedValues: { 'foerderbedarf-hoeren': 'foerderbedarf-hoeren-beeintraechtigung' }, anzahl: 2 },
  vorwissen: { id: 'vorwissen', label: 'Geringes Vorwissen', selectedValues: { vorwissen: 'vorwissen-gering' }, anzahl: 5 }
} satisfies Record<string, PlanTeilgruppe>;

interface Lauf {
  gruppen: PlanTeilgruppe[];
  handlungen?: string[];
  anzahl?: number;
  lehrende?: number;
  zustimmungen?: Set<string>;
  beleg?: (a: { id: string }, standard: DiffBeleg) => DiffBeleg;
  tabelle?: typeof T;
  /** Replace the helps of every 'hilfe' answer by these entries of the table (to test one help on its own). */
  nurHilfen?: string[];
}

const alleErgebnisse: PlanPruefung[] = [];

function pruefe(kennung: string, lauf: Lauf): PlanPruefung {
  const phasen: PlanPhase[] = [{ key: 's1', label: 'Erarbeitung', block: block(kennung), durationMin: 20 }];
  const alle = teilgruppenAntworten(D.bausteine, phasen, [MAIN, ...lauf.gruppen], lauf.lehrende ? { lehrende: lauf.lehrende } : {}, R);
  const nur = lauf.nurHilfen;
  const antworten = nur
    ? alle.map((a) => (a.antwort === 'hilfe' ? { ...a, hilfen: nur.map((id) => ({ id, name: T.hilfen.eintraege[id].name, abbau: '' })) } : a))
    : alle;
  const p = baueDifferenzierungspruefungFuerPlan({
    tabelle: lauf.tabelle ?? T,
    uiTexte: F3.uiTexte,
    vokabulare: F3.vokabulare,
    regelsatz: D.teilgruppen,
    anzahl: 'anzahl' in lauf ? lauf.anzahl : 24,
    handlungen: lauf.handlungen,
    teilgruppen: lauf.gruppen,
    phasen,
    antworten,
    methode3: (k) => M3.get(k),
    baustein: (k) => B.get(k),
    lehrende: lauf.lehrende,
    zustimmungen: lauf.zustimmungen,
    beleg: lauf.beleg
  });
  alleErgebnisse.push(p);
  return p;
}
const von = (p: PlanPruefung, gruppe: string): TeilgruppenPruefung => {
  const t = p.teilgruppen.find((x) => x.groupId === gruppe);
  if (!t) throw new Error(`Teilgruppe ${gruppe} fehlt`);
  return t;
};

describe('Zuordnungstabelle teilgruppen_bedarf.json (Setzung der App-Umsetzung)', () => {
  const begriffe = (vid: string) => new Set(F3.vokabulare.find((v) => v.id === vid)!.terms.map((t) => t.id));
  const ACT = begriffe('actions');
  const CAP = begriffe('capabilities');
  const SUP = begriffe('support_types');
  const PERSON = new Set(['cap.read_content', 'cap.create_text', 'cap.spoken_instruction', 'cap.relocate', 'cap.hear_spoken', 'cap.see_visual']);

  it('ist als Setzung gekennzeichnet und trägt version, stand, bedeutung', () => {
    expect(T.status).toBe('Setzung der App-Umsetzung, ungeprüft');
    expect(T.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(T.stand).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(T.bedeutung).toContain('ungeprüft');
  });

  it('jede Zeile der Tabelle teilgruppen.json und die Merkmale eigener Angaben haben einen Bedarf oder ausserhalb mit Grund', () => {
    const soll = [...D.teilgruppen.merkmale.map((m) => m.id), 'sonst', 'kann-nicht-lesen', 'kann-nicht-schreiben', 'kann-sich-nicht-bewegen'];
    expect(Object.keys(T.bedarf.zeilen).sort()).toEqual([...soll].sort());
    for (const [id, e] of Object.entries(T.bedarf.zeilen)) {
      if ('ausserhalb' in e) expect(e.grund, id).toBeTruthy();
      else expect(e.bedarf.length, id).toBeGreaterThan(0);
    }
    expect(T.bedarf.zeilen['kann-sich-nicht-frei-bewegen']).toMatchObject({ bedarf: ['cap.relocate'] });
    expect(T.bedarf.angaben).toEqual({
      'ohneSchrift:lesen': ['cap.read_content'],
      'ohneSchrift:schreiben': ['cap.create_text'],
      ohneBewegung: ['cap.relocate']
    });
  });

  it('jeder Wert der Matrix ist neutral, gesperrt oder hat einen Eintrag; Hören und Sehen ergeben ihren Bedarf', () => {
    const neutral = new Set(D.teilgruppen.neutral ?? []);
    const soll = DIFF_MATRIX_VARIABLES.flatMap((o) =>
      o.kategorien.filter((k) => !D.teilgruppen.gesperrt.includes(k.id)).flatMap((k) => k.auspraegungen.map((a) => a.id))
    ).filter((w) => !neutral.has(w));
    expect(Object.keys(T.bedarf.werte).sort()).toEqual([...soll].sort());
    for (const w of ['foerderbedarf-hoeren-beeintraechtigung', 'foerderbedarf-hoeren-taub']) expect(T.bedarf.werte[w]).toEqual({ bedarf: ['cap.hear_spoken'] });
    for (const w of ['foerderbedarf-sehen-leicht', 'foerderbedarf-sehen-deutlich']) expect(T.bedarf.werte[w]).toEqual({ bedarf: ['cap.see_visual'] });
    expect(T.bedarf.werte['foerderbedarf-koerperlich-deutlich']).toEqual({ bedarf: ['cap.relocate'] });
    expect(T.bedarf.werte['vorwissen-gering']).toMatchObject({ ausserhalb: true });
  });

  it('Zeilen und Werte stimmen überein: eine Zeile ergibt genau die Bedarfe ihrer Werte', () => {
    for (const m of D.teilgruppen.merkmale) {
      const ausWerten = new Set(m.auspraegungen.flatMap((w) => { const e = T.bedarf.werte[w]; return e && 'bedarf' in e ? e.bedarf : []; }));
      const z = T.bedarf.zeilen[m.id];
      expect([...ausWerten].sort(), m.id).toEqual('bedarf' in z ? [...z.bedarf].sort() : []);
    }
    // Werte ohne Zeile (sonst) tragen keinen Bedarf.
    const inZeile = new Set(D.teilgruppen.merkmale.flatMap((m) => m.auspraegungen));
    for (const [w, e] of Object.entries(T.bedarf.werte)) if (!inZeile.has(w)) expect('ausserhalb' in e, w).toBe(true);
  });

  it('jede Hilfe, die die App liefern kann, hat genau einen Eintrag (Zeilenhilfen und alle Maßnahmen der Matrix)', () => {
    const zeilen = D.teilgruppen.merkmale.map((m) => zeilenHilfe({ merkmal: m.id }, D.teilgruppen)).filter((h) => h !== undefined);
    const massnahmen = DIFF_MATRIX_MEASURES.flatMap((o) => o.kategorien.flatMap((k) => k.auspraegungen));
    const soll = [...zeilen.map((h) => h!.id), ...massnahmen.map((m) => m.id), ...METHODEN_HILFE_IDS];
    expect(new Set(soll).size).toBe(soll.length);
    expect(Object.keys(T.hilfen.eintraege).sort()).toEqual([...soll].sort());
    for (const m of massnahmen) expect(T.hilfen.eintraege[m.id].name).toBe(m.name);
    for (const h of zeilen) expect(T.hilfen.eintraege[h!.id].name).toBe(h!.name);
    expect(T.hilfen.eintraege['zugaenglichkeit-audio']).toMatchObject({ art: 'zugang', uebernimmt: ['cap.read_content', 'act.read'] });
  });

  it('alle cap.*, act.* und support.* der Tabelle stehen in den Vokabularen; Bedarfe sind Personenfähigkeiten', () => {
    const bedarfe = [
      ...Object.values(T.bedarf.angaben).flat(),
      ...Object.values(T.bedarf.zeilen).flatMap((e) => ('bedarf' in e ? e.bedarf : [])),
      ...Object.values(T.bedarf.werte).flatMap((e) => ('bedarf' in e ? e.bedarf : [])),
      ...T.braucht.regeln.map((r) => r.bedarf),
      ...T.braucht.ohne_aussage
    ];
    for (const b of bedarfe) {
      expect(CAP.has(b), b).toBe(true);
      expect(PERSON.has(b), b).toBe(true);
    }
    for (const r of T.braucht.regeln) expect(CAP.has(r.wert), r.wert).toBe(true);
    for (const [id, h] of Object.entries(T.hilfen.eintraege)) {
      expect(['zugang', 'unterstuetzung'], id).toContain(h.art);
      expect(SUP.has(h.typ), `${id}: ${h.typ}`).toBe(true);
      for (const u of h.uebernimmt) expect(ACT.has(u) || CAP.has(u), `${id}: ${u}`).toBe(true);
    }
  });
});

describe('baueDifferenzierungspruefungFuerPlan mit Antworten aus teilgruppenAntworten', () => {
  it('Ersatzmethode, deren F03 nur ein Vorschlag ist: Zielwirkung bleibt offen', () => {
    const p = pruefe('ki-simulationsdialog', { gruppen: [{ id: 'schreiben', label: 'Kann nicht schreiben', ohneSchrift: ['schreiben'], anzahl: 2 }], handlungen: ['act.create'] });
    const t = von(p, 'schreiben');
    const wechsel = t.eingabe?.anpassungen.filter((a) => a.art === 'methodenwechsel') ?? [];
    expect(wechsel.length).toBeGreaterThan(0);
    for (const w of wechsel) {
      expect(w.handlung_nachher).toBeNull();
      expect(t.ergebnis!.anpassungen[w.id].zielwirkung).not.toBe('erhalten');
    }
  });

  it('fehlende Katalogaussage wird nicht als „verlangt die Methode nicht“ ausgegeben', () => {
    const p = pruefe('abc-liste', { gruppen: [G.lesen], handlungen: ['act.explain'] });
    for (const x of von(p, 'lesen').texte) expect(x).not.toMatch(/verlangt die Methode das nicht/);
  });

  it('kann nicht frei bewegen (2 von 24), Methode mit Stellfläche: Tausch wird Methodenwechsel, nie gestützt', () => {
    const p = pruefe('gruppenpuzzle', { gruppen: [G.bewegung], handlungen: ['act.explain'] });
    const t = von(p, 'bewegung');
    expect(t.antwort).toBe('tausch');
    expect(t.status).toBe('geprueft');
    expect(t.bedarf).toEqual(['cap.relocate']);
    const ein = t.eingabe!;
    expect(ein.variante.braucht).toContain('cap.relocate');
    expect(ein.anfrage.teilgruppen).toEqual([{ id: 's1:bewegung', anzahl: 2, bedarf: ['cap.relocate'] }]);
    const wechsel = ein.anpassungen.find((a) => a.art === 'methodenwechsel')!;
    expect(wechsel.id).toMatch(/^s1:bewegung:/);
    expect(wechsel.deckt).toBe('cap.relocate');
    expect(wechsel.beleg).toEqual({ review: 'unreviewed', quelle: 'App-Vorschlag' });
    expect(wechsel.zustimmung_lehrkraft).toBe(false);
    // Die Hilfen für den Fall, dass die Lehrkraft die Methode behält, werden mitgeprüft (E50: Zugang/Unterstützung vor Wechsel).
    // Nur Hilfen, denen die Tabelle diesen Bedarf zuordnet, werden als Anpassung mitgeprüft; sachfremde bleiben Hinweise.
    for (const a of ein.anpassungen) expect(a.deckt).toBe('cap.relocate');
    expect(ein.anpassungen.some((a) => /Screenreader|Audiovisuelle/.test(a.mittel ?? ''))).toBe(false);
    expect(t.texte.some((x) => x.endsWith('sie bleibt ein ungeprüfter didaktischer Hinweis.'))).toBe(true);
    expect(t.texte).toContain(ADAPTER_TEXTE.setzung);
    for (const a of ein.anpassungen) expect(a.beleg!.review).toBe('unreviewed');
    expect(t.ergebnis!.stand).not.toBe('gestützt');
    expect(t.ergebnis!.fachliche_eignung).toBe('unbelegt');
    expect(t.texte).toContain(UI.befunde.eignung_unbelegt);
    expect(t.texte).not.toContain(UI.stand['gestützt']);
  });

  it('nur eigene Angabe ohne Bewegung: der Methodenwechsel ist die Vorrang-Anpassung', () => {
    const p = pruefe('gruppenpuzzle', { gruppen: [G.ohneBewegung], handlungen: ['act.explain'] });
    const t = von(p, 'ohne-bewegung');
    expect(t.status).toBe('geprueft');
    const vorrang = t.ergebnis!.bedarfe['cap.relocate'].vorrang!;
    expect(t.eingabe!.anpassungen.find((a) => a.id === vorrang)!.art).toBe('methodenwechsel');
    expect(t.ergebnis!.stand).toBe('zu klären');
  });

  it('kann nicht lesen bei einer Lesemethode: Tausch wird Methodenwechsel zur Ersatzmethode', () => {
    const p = pruefe('reziprokes-lesen', { gruppen: [G.lesen], handlungen: ['act.read'] });
    const t = von(p, 'lesen');
    expect(t.antwort).toBe('tausch');
    expect(t.status).toBe('geprueft');
    expect(t.bedarf).toEqual(['cap.read_content']);
    expect(t.eingabe!.anpassungen.map((a) => a.art)).toEqual(['methodenwechsel']);
    expect(t.ergebnis!.stand).not.toBe('gestützt');
  });

  it('Vorlesefunktion (Screenreader) bei verlangter Handlung act.read ist unzulässig (F22)', () => {
    const p = pruefe('reziprokes-lesen', { gruppen: [G.sehen], handlungen: ['act.read'], nurHilfen: ['lernwerkzeuge-assistiv'] });
    const t = von(p, 'sehen');
    expect(t.status).toBe('geprueft');
    const id = 's1:sehen:lernwerkzeuge-assistiv';
    const a = t.eingabe!.anpassungen.find((x) => x.id === id)!;
    expect(a.uebernimmt).toEqual(['cap.read_content', 'act.read']);
    expect(a.handlung_nachher).toEqual([]);
    expect(t.ergebnis!.anpassungen[id].zulaessig).toBe(false);
    expect(t.texte).toContain(UI.hilfe_unzulaessig);
    expect(t.anzeige!.anpassungen.find((x) => x.id === id)!.texte).toContain(UI.hilfe_unzulaessig);
  });

  it('dieselbe Hilfe bei verlangter Handlung act.explain: zulässig, Zielwirkung erhalten, zu klären nur wegen unbelegter Eignung', () => {
    const p = pruefe('reziprokes-lesen', { gruppen: [G.sehen], handlungen: ['act.explain'], nurHilfen: ['lernwerkzeuge-assistiv'] });
    const t = von(p, 'sehen');
    const id = 's1:sehen:lernwerkzeuge-assistiv';
    expect(t.eingabe!.anpassungen.find((x) => x.id === id)!.handlung_nachher).toEqual(['act.explain']);
    expect(t.ergebnis!.anpassungen[id]).toMatchObject({ zulaessig: true, zielwirkung: 'erhalten', fachliche_eignung: 'unbelegt' });
    expect(t.ergebnis!.stand).toBe('zu klären');
    expect(t.ergebnis!.zielerhaltung).toBe(true);
    expect(t.ergebnis!.durchfuehrbarkeit).toBe('ok');
    expect(t.ergebnis!.gruende).toEqual(["Fachliche Eignung der Anpassung nicht belegt; die Angabe 'deckt' der App allein reicht nicht."]);
    expect(t.texte).toContain(UI.befunde.zielerhaltung);
    expect(t.texte).toContain(UI.befunde.eignung_unbelegt);
    expect(t.texte).not.toContain(UI.hilfe_unzulaessig);
  });

  it('eine Hilfe, die Sehen oder Hören decken soll und nichts übernimmt, trägt einen Prüfvermerk (Zielwirkung bleibt offen)', () => {
    // Großdruck, „barrierefrei“ und gute Beleuchtung ersetzen Sehen oder Hören nicht, z. B. bei einer blinden Person.
    const eintraege = T.hilfen.eintraege as Record<string, { deckt?: string[]; uebernimmt?: string[]; pruefen?: string }>;
    const sinn = Object.entries(eintraege).filter(
      ([, h]) => (h.deckt ?? []).some((b) => b === 'cap.see_visual' || b === 'cap.hear_spoken') && !(h.uebernimmt ?? []).length
    );
    expect(sinn.map(([id]) => id)).toEqual(expect.arrayContaining(['zugaenglichkeit-grossdruck', 'zugaenglichkeit-barrierefrei', 'lernumgebung-akustisch-visuell']));
    for (const [id, h] of sinn) expect(h.pruefen, id).toBeTruthy();
  });

  it('Hörbeeinträchtigung bei einer Methode ohne Aussage dazu: Hilfe mit Zugang, nie Zusage', () => {
    expect(M3.get('tps')!.merkmale.some((m) => m.wert === 'cap.hear_spoken')).toBe(false);
    const p = pruefe('tps', { gruppen: [G.hoeren], handlungen: ['act.explain'] });
    const t = von(p, 'hoeren');
    expect(t.antwort).toBe('hilfe');
    expect(t.status).toBe('geprueft');
    // berührt nur, weil die App wegen genau dieses Bedarfs eine Hilfe vorschlägt
    expect(t.eingabe!.variante.braucht).toEqual(['cap.hear_spoken']);
    const zeile = t.eingabe!.anpassungen.find((a) => a.id === 's1:hoeren:teilgruppe:sehen-hoeren')!;
    expect(zeile).toMatchObject({ art: 'zugang', deckt: 'cap.hear_spoken', beleg: { review: 'unreviewed', quelle: 'KMK 2011' } });
    expect(t.ergebnis!.stand).toBe('zu klären');
    expect(t.texte).not.toContain(UI.stand['gestützt']);
  });

  it('Bedarf, den die Methode laut Katalog nicht verlangt: keine_anpassung, ohne Zusage', () => {
    const p = pruefe('sq3r-lesemethode', { gruppen: [G.ohneBewegung], handlungen: ['act.analyse'] });
    const t = von(p, 'ohne-bewegung');
    expect(t.antwort).toBe('passt');
    expect(t.status).toBe('keine_anpassung');
    expect(t.eingabe).toBeUndefined();
    expect(t.texte.join(' ')).toMatch(/keine Anpassung vor/);
    expect(t.texte).not.toContain(UI.stand['gestützt']);
  });

  it('Bedarf ohne Aussage im Katalog, für den die App nichts vorschlägt: der Text sagt, dass es unbekannt ist', () => {
    const gruppe = { ...G.hoeren, id: 'hoeren-bewegung', ohneBewegung: true };
    const p = pruefe('gruppenpuzzle', { gruppen: [gruppe], handlungen: ['act.explain'] });
    const t = von(p, 'hoeren-bewegung');
    expect(t.status).toBe('geprueft');
    expect(t.bedarf.sort()).toEqual(['cap.hear_spoken', 'cap.relocate']);
    expect(t.geprueftFuer).toEqual(['cap.relocate']);
    expect(t.texte.some((x) => x.includes(UNBEKANNT))).toBe(true);
  });

  it('geringes Vorwissen: ausserhalb, mit Grund im Klartext', () => {
    const p = pruefe('erfindungsaufgabe', { gruppen: [G.vorwissen], handlungen: ['act.create'] });
    const t = von(p, 'vorwissen');
    expect(t.antwort).toBe('tausch');
    expect(t.status).toBe('ausserhalb');
    expect(t.grund).toBe(AUSSERHALB);
    expect(t.texte).toContain(AUSSERHALB);
    expect(t.eingabe).toBeUndefined();
  });

  it('fehlende Größe der Teilgruppe: nicht_pruefbar mit Rückfrage, nichts erfunden', () => {
    const { anzahl: _a, ...ohneAnzahl } = G.bewegung;
    const p = pruefe('gruppenpuzzle', { gruppen: [ohneAnzahl], handlungen: ['act.explain'] });
    const t = von(p, 'bewegung');
    expect(t.status).toBe('nicht_pruefbar');
    expect(t.rueckfrage).toBe('Wie viele Lernende gehören zur Teilgruppe?');
    expect(t.grund).toMatch(/ganze Zahl/);
    expect(t.eingabe).toBeUndefined();
  });

  it('fehlende Größe der Lerngruppe: nicht_pruefbar mit der Rückfrage des Vertrags', () => {
    const p = pruefe('gruppenpuzzle', { gruppen: [G.bewegung], handlungen: ['act.explain'], anzahl: undefined });
    const t = von(p, 'bewegung');
    expect(t.status).toBe('nicht_pruefbar');
    expect(t.rueckfrage).toBe(F3.uiTexte.rueckfragen.participants);
  });

  it('Fehler der 3.0-Prüfung werden zu nicht_pruefbar mit der Meldung (Teilgruppe größer als die Lerngruppe)', () => {
    const p = pruefe('gruppenpuzzle', { gruppen: [{ ...G.bewegung, anzahl: 30 }], handlungen: ['act.explain'] });
    const t = von(p, 'bewegung');
    expect(t.status).toBe('nicht_pruefbar');
    expect(t.grund).toContain('größer als die Lerngruppe');
  });

  it('ohne verlangte Lernhandlung: Zielwirkung unbekannt, zu klären, mit Grund und Rückfrage', () => {
    const p = pruefe('gruppenpuzzle', { gruppen: [G.bewegung] });
    const t = von(p, 'bewegung');
    expect(t.status).toBe('geprueft');
    expect(t.eingabe!.anfrage.handlungen).toBeUndefined();
    for (const a of t.eingabe!.anpassungen) expect(a.handlung_nachher).toBeNull();
    for (const a of Object.values(t.ergebnis!.anpassungen)) expect(a.zielwirkung).toBe('unbekannt');
    expect(t.ergebnis!.bedarfe['cap.relocate'].status).toBe('offen');
    expect(t.ergebnis!.stand).toBe('zu klären');
    expect(t.texte).toContain(`Eigenen Ort wechseln: ${UI.status.offen}`);
    expect(t.texte.some((x) => /keine Tätigkeit der Lernenden angegeben/.test(x))).toBe(true);
    expect(t.rueckfrage).toBe(F3.uiTexte.rueckfragen.actions);
  });

  it('zwei Teilgruppen mit parallelen Ersatzmethoden, die beide die Lehrkraft binden: Konflikt bei einer Lehrkraft, keiner bei zwei', () => {
    const gruppen = [G.ohneBewegung, G.ohneBewegung2];
    const p1 = pruefe('kugellager', { gruppen, handlungen: ['act.explain'], lehrende: 1 });
    for (const t of p1.teilgruppen) {
      expect(t.antwort).toBe('tausch');
      const wechsel = t.eingabe!.anpassungen.find((a) => a.art === 'methodenwechsel')!;
      expect(lehrkraftGebunden(block(wechsel.id.split(':')[2]))).toBe(true);
      expect(wechsel.ressourcen).toEqual([{ id: 'lehrkraft', phase: 's1', von: 0, bis: 20 }]);
      expect(t.eingabe!.verfuegbar).toEqual({ lehrkraft: 1 });
      expect(t.ergebnis!.durchfuehrbarkeit).toBe('konflikt');
      expect(t.ergebnis!.stand).toBe('zu klären');
      expect(t.texte).toContain(UI.befunde.durchfuehrbarkeit_konflikt);
    }
    expect(p1.teilgruppen[0].eingabe).toEqual(p1.teilgruppen[1].eingabe); // eine Prüfung je Phase
    const p2 = pruefe('kugellager', { gruppen, handlungen: ['act.explain'], lehrende: 2 });
    for (const t of p2.teilgruppen) {
      expect(t.eingabe!.verfuegbar).toEqual({ lehrkraft: 2 });
      expect(t.ergebnis!.durchfuehrbarkeit).toBe('ok');
      expect(t.texte).not.toContain(UI.befunde.durchfuehrbarkeit_konflikt);
    }
  });

  it('mit (nur im Test) geprüftem Beleg wird die Teilgruppe gestützt: der Weg zur Zusage nach Kuration ist offen', () => {
    const lauf = { gruppen: [G.hoeren], handlungen: ['act.explain'], beleg: (_a: unknown, standard: DiffBeleg) => ({ ...standard, review: 'reviewed' as const }) };
    // Solange die Einstufung der Hilfe zur Durchsicht vorgemerkt ist (pruefen), bleibt die Zielwirkung offen: keine Zusage.
    const offen = von(pruefe('tps', lauf), 'hoeren');
    expect(offen.ergebnis!.stand).not.toBe('gestützt');
    for (const a of offen.eingabe!.anpassungen) expect(a.handlung_nachher).toBeNull();
    // Kuratierte Tabelle (nur im Test): die Vormerkungen sind aufgelöst.
    const kuratiert = structuredClone(T);
    for (const h of Object.values(kuratiert.hilfen.eintraege)) delete h.pruefen;
    const p = pruefe('tps', { ...lauf, tabelle: kuratiert });
    const t = von(p, 'hoeren');
    expect(t.ergebnis!.stand).toBe('gestützt');
    expect(t.texte).toContain(UI.stand['gestützt']);
    expect(t.texte).toContain(UI.befunde.eignung_belegt);
    expect(p.zusammenfassung).toMatchObject({ teilgruppen: 1, geprueft: 1, gestuetzt: 1, zuKlaeren: 0, nichtGedeckt: 0, ausserhalb: 0 });
  });

  it('Zustimmung der Lehrkraft nur für die genannten Anpassungen', () => {
    const id = 's1:sehen:lernwerkzeuge-assistiv';
    const p = pruefe('reziprokes-lesen', { gruppen: [G.sehen], handlungen: ['act.explain'], zustimmungen: new Set([id]) });
    for (const a of von(p, 'sehen').eingabe!.anpassungen) expect(a.zustimmung_lehrkraft).toBe(a.id === id);
  });

  it('Zusammenfassung je Plan und Zusagegrenze der Prüfung', () => {
    const p = pruefe('gruppenpuzzle', { gruppen: [G.bewegung, G.vorwissen, G.hoeren], handlungen: ['act.explain'] });
    expect(p.zusammenfassung.teilgruppen).toBe(3);
    expect(p.zusammenfassung.geprueft + p.zusammenfassung.ausserhalb + p.zusammenfassung.keineAnpassung + p.zusammenfassung.nichtPruefbar).toBe(3);
    expect(p.zusammenfassung.gestuetzt + p.zusammenfassung.zuKlaeren + p.zusammenfassung.nichtGedeckt).toBe(p.zusammenfassung.geprueft);
    expect(p.zusagegrenze).toMatch(/^Keine Aussage über Lernwirksamkeit/);
    const eingaben = new Set(p.teilgruppen.map((t) => t.eingabe).filter((x) => x !== undefined));
    expect(eingaben.size).toBe(1); // eine Phase, eine Prüfung
    const ids = [...eingaben].flatMap((x) => x!.anpassungen.map((a) => a.id));
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^s1:(bewegung|hoeren):/);
  });

  it('kein vom Adapter erzeugter Text enthält verbotene Wendungen, „passt“ oder „geeignet“', () => {
    const verboten = [...F3.uiTexte.verbotene_wendungen, ...F3.uiTexte.nicht_gestuetzt_verboten].map((w) => w.toLowerCase());
    const texte = alleErgebnisse.flatMap((p) => p.teilgruppen.flatMap((t) => [...t.texte, ...(t.grund ? [t.grund] : []), ...(t.rueckfrage ? [t.rueckfrage] : [])]));
    expect(texte.length).toBeGreaterThan(30);
    for (const text of new Set(texte)) for (const w of verboten) expect(text.toLowerCase(), text).not.toContain(w);
  });
});
