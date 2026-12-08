/**
 * Adapter zwischen der vorhandenen Binnendifferenzierung der App und der Prüfung der Binnendifferenzierung in FMT 3.0
 * (Entscheidung D7). Die App entscheidet wie bisher je Phase und Teilgruppe (teilgruppenAntworten: passt, Hilfe, Tausch);
 * dieser Adapter übersetzt ihre Antworten in die Eingabe von erstelleDifferenzierungspruefung().pruefe und die Befunde in
 * Anzeigetexte aus ui_texte_3.1.json (Abschnitt differenzierung).
 *
 * Übersetzung (Zuordnungstabelle data/fmt4/regeln/teilgruppen-bedarf.json, Setzung der App-Umsetzung, ungeprüft):
 *   Teilgruppe        Angaben und genannte Werte → Bedarf cap.* (oder ausdrücklich außerhalb der 3.0-Prüfung)
 *   geplante Methode  Variante: handlungen = F03, braucht = F15/F40 nach Tabelle; dazu jeder Bedarf, wegen dessen die
 *                     App in dieser Phase für eine Teilgruppe Hilfe oder Tausch antwortet
 *   Hilfe             nur für den Bedarf, den die Tabelle ihr zuordnet (deckt, sonst Zeile); sonst Hinweis. zugang | unterstuetzung mit uebernimmt aus der Tabelle; handlung_nachher = verlangte Handlungen
 *                     ohne die übernommenen; Beleg immer 'unreviewed' (belegt erst nach Kuration)
 *   Tausch            methodenwechsel zur Ersatzmethode (handlung_nachher = F03 der Ersatzmethode oder null), Ressource
 *                     Lehrkraft, wenn die Ersatzmethode sie bindet; die Hilfen für den Fall, dass die Lehrkraft die
 *                     Methode behält, gehen zusätzlich als Anpassungen mit (E50: Zugang und Unterstützung vor Wechsel)
 *
 * Fehlt die verlangte Lernhandlung, wird die F03 der geplanten Methode nicht als Ziel unterstellt: jede Anpassung
 * bekommt handlung_nachher null (Zielwirkung unbekannt). Fehlt eine Größe, wird nichts erfunden (nicht_pruefbar mit
 * Rückfrage). Eine Prüfung je Phase mit allen Teilgruppen dieser Phase, damit Ressourcenkonflikte gleichzeitiger
 * Anpassungen erkannt werden. Jeder SuchkernDifferenzierungFehler wird zu nicht_pruefbar mit seiner Meldung.
 *
 * Rein: kein Dateizugriff; Tabelle, Oberflächentexte, Vokabulare und Methodendaten werden hineingereicht.
 * Nichts hier beurteilt Lernwirksamkeit oder Eignung für einzelne Lernende.
 */
import type { Baustein, TeilgruppenRegelsatz } from '../types.js';
import { bereinigeProfil, genannteWerte, lehrkraftGebunden } from '../teilgruppen.js';
import { teilgruppenProfil, type Hilfe, type MethodAdjustmentGroup, type PhasenAntwort } from '../methodAdjustments.js';
import {
  SuchkernDifferenzierungFehler,
  ZUSAGEGRENZE,
  erstelleDifferenzierungspruefung,
  type DiffAnfrage,
  type DiffAnpassung,
  type DiffAnpassungsbefund,
  type DiffBeleg,
  type DiffBedarfsbefund,
  type DiffRessource,
  type DiffRessourcenkonflikt,
  type DiffStand,
  type DiffTeilgruppenbefund,
  type DiffVariante,
  type DiffVerfuegbar
} from './differenzierung.js';
import type { Methode3, TeilgruppenBedarfTabelle, UiTexte, Vokabular } from './typen.js';

// ---------------------------------------------------------------- Eingabe

/** Teilgruppe der App mit ihrer Größe (die 3.0-Prüfung verlangt eine ganze Zahl ≥ 1). */
export type PlanTeilgruppe = MethodAdjustmentGroup & { anzahl?: number };

/** Phase des Plans: Schlüssel, geplante Methode, Dauer oder Zeitfenster (Minuten). */
export interface PlanPhase {
  key: string;
  label?: string;
  block?: Baustein;
  durationMin?: number;
  /** Zeitfenster der Phase; ohne Angabe gilt die ganze Phase (0 bis Dauer). */
  zeitfenster?: { von: number; bis: number };
  /** Die Suche hat die geplante Methode für die Tätigkeit der Lerngruppe gestützt (für den Hinweistext). */
  methodeGestuetzt?: boolean;
}

export interface PlanPruefungEingabe {
  tabelle: TeilgruppenBedarfTabelle;
  uiTexte: Pick<UiTexte, 'differenzierung' | 'rueckfragen'>;
  /** Vokabulare 3.0 (actions, capabilities); die übrigen werden nicht gelesen. */
  vokabulare: Pick<Vokabular, 'id' | 'terms'>[];
  /** Tabelle „Tausch oder Hilfe“ der App (data/teilgruppen.json). */
  regelsatz: TeilgruppenRegelsatz;
  /** Größe der Lerngruppe. */
  anzahl?: number;
  /** Verlangte Lernhandlung(en) des Szenarios (act.*). */
  handlungen?: string[];
  pruefbezug?: string[];
  teilgruppen: PlanTeilgruppe[];
  phasen: PlanPhase[];
  /** Antworten der App (teilgruppenAntworten). */
  antworten: PhasenAntwort[];
  methode3: (kennung: string) => Pick<Methode3, 'merkmale'> | undefined;
  baustein: (kennung: string) => Baustein | undefined;
  lehrende?: number;
  /** Anpassungen, deren Zieländerung die Lehrkraft ausdrücklich bestätigt hat. */
  zustimmungen?: ReadonlySet<string>;
  /** Beleg je Anpassung; Standard: unreviewed mit der Quelle der Hilfe oder 'App-Vorschlag'. Nur für kuratierte Belege. */
  beleg?: (anpassung: { id: string; art: DiffAnpassung['art']; mittel: string }, standard: DiffBeleg) => DiffBeleg;
}

// ---------------------------------------------------------------- Ergebnis

export type TeilgruppenStatus = 'geprueft' | 'ausserhalb' | 'keine_anpassung' | 'nicht_pruefbar';

export interface TeilgruppenErgebnis extends DiffTeilgruppenbefund {
  /** Befunde der Anpassungen dieser Teilgruppe. */
  anpassungen: Record<string, DiffAnpassungsbefund>;
  /** Ressourcenkonflikte, an denen eine Anpassung dieser Teilgruppe beteiligt ist. */
  ressourcenkonflikte: DiffRessourcenkonflikt[];
}

export interface TeilgruppenAnzeige {
  stand: string;
  befunde: string[];
  bedarfe: { bedarf: string; label: string; status: DiffBedarfsbefund['status']; vorrang: string | null; texte: string[] }[];
  anpassungen: { id: string; art: DiffAnpassung['art']; mittel: string; deckt: string; texte: string[] }[];
}

export interface TeilgruppenPruefung {
  /** `<phase>:<gruppe>`; Kennung der Teilgruppe in der 3.0-Prüfung. */
  id: string;
  stepKey: string;
  groupId: string;
  groupLabel: string;
  antwort: PhasenAntwort['antwort'];
  status: TeilgruppenStatus;
  /** Bedarf der Teilgruppe nach Tabelle (cap.*). */
  bedarf: string[];
  /** Bedarfe, die die Methode berührt und die geprüft werden. */
  geprueftFuer: string[];
  /** Alle Anzeigetexte in Lesereihenfolge. */
  texte: string[];
  grund?: string;
  rueckfrage?: string;
  /** Bei geprueft: die an pruefe übergebene Eingabe der Phase (für Nachvollziehbarkeit). */
  eingabe?: { anfrage: DiffAnfrage; variante: DiffVariante; anpassungen: DiffAnpassung[]; verfuegbar: DiffVerfuegbar };
  ergebnis?: TeilgruppenErgebnis;
  anzeige?: TeilgruppenAnzeige;
}

export interface PlanPruefung {
  teilgruppen: TeilgruppenPruefung[];
  zusammenfassung: {
    teilgruppen: number;
    geprueft: number;
    gestuetzt: number;
    zuKlaeren: number;
    nichtGedeckt: number;
    ausserhalb: number;
    keineAnpassung: number;
    nichtPruefbar: number;
  };
  zusagegrenze: string;
}

// ---------------------------------------------------------------- Texte des Adapters (nie „passt“, nie „geeignet“)

export const ADAPTER_TEXTE = {
  ausserhalb: 'Für dieses Merkmal kennt FMT 3.0 keinen prüfbaren Bedarf; der Vorschlag der App ist ein ungeprüfter didaktischer Hinweis.',
  weitereAusserhalb: 'Für weitere Merkmale dieser Teilgruppe kennt FMT 3.0 keinen prüfbaren Bedarf; Vorschläge dazu sind ungeprüfte didaktische Hinweise.',
  antwortAusserhalb: 'Der Vorschlag der App in dieser Phase betrifft ein Merkmal ohne prüfbaren Bedarf und ist ein ungeprüfter didaktischer Hinweis.',
  keineAnpassung: 'Die App schlägt für diese Teilgruppe in dieser Phase keine Anpassung vor.',
  unbekannt: 'Ob die Methode diesen Bedarf berührt, ist im Katalog nicht angegeben.',
  nichtVerlangt: 'Im Katalog ist nicht angegeben, dass die Methode das verlangt; die Katalogangaben sind ungeprüft.',
  setzung: 'Welcher Bedarf zu einer Teilgruppe gehört und welche Hilfe ihn deckt, hat die App zugeordnet; diese Zuordnung ist fachlich nicht geprüft.',
  hilfeOhneBezug: (h: string, hatZuordnung = false) =>
    hatZuordnung
      ? `${h}: Diese Hilfe deckt laut Zuordnung nicht den hier geprüften Bedarf; sie bleibt ein ungeprüfter didaktischer Hinweis.`
      : `${h}: Für diese Hilfe ist nicht zugeordnet, welchen Bedarf sie deckt; sie bleibt ein ungeprüfter didaktischer Hinweis.`,
  keineHandlung: 'Für die Lerngruppe ist keine Tätigkeit der Lernenden angegeben; ob eine Anpassung das Ziel erhält, ist daher offen.',
  zielaenderung: 'Mit dieser Anpassung führt die Teilgruppe die verlangte Tätigkeit nicht selbst aus; das ist nur mit Ihrer ausdrücklichen Zustimmung möglich.',
  groesseTeilgruppe: 'Die Größe der Teilgruppe fehlt; die 3.0-Prüfung verlangt eine ganze Zahl ≥ 1.',
  groesseLerngruppe: 'Die Größe der Lerngruppe fehlt; die 3.0-Prüfung verlangt eine ganze Zahl ≥ 1.',
  rueckfrageTeilgruppe: 'Wie viele Lernende gehören zur Teilgruppe?',
  abgewiesen: 'Die 3.0-Prüfung weist die Eingabe ab: ',
  methodeFehlt: (k: string) => `Die Methode ${k} fehlt in der Methodendatenbank 3.0; was sie verlangt, ist nicht bekannt.`,
  gruppeFehlt: (g: string) => `Die Teilgruppe ${g} fehlt in der Eingabe.`,
  hilfeFehlt: (h: string) => `Die Hilfe ${h} fehlt in der Zuordnungstabelle teilgruppen_bedarf.json.`,
  ersatzFehlt: (k: string) => `Die Ersatzmethode ${k} fehlt im Katalog; ob sie die Lehrkraft bindet, ist nicht bekannt.`
} as const;

interface DiffTexte {
  status: Record<string, string>;
  zielhandlung_passt_anpassung_ungeprueft: string;
  passive_rolle: string;
  hilfe_unzulaessig: string;
  befunde: { zielerhaltung: string; durchfuehrbarkeit_konflikt: string; eignung_unbelegt: string; eignung_belegt: string };
  stand: Record<DiffStand, string>;
}

/** Fehler der Übersetzung (Daten passen nicht zur Tabelle); wird wie ein Prüfungsfehler zu nicht_pruefbar. */
class AdapterFehler extends Error {}

const ganzzahl = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 1;
const ohneDoppelte = (xs: string[]) => [...new Set(xs)];

// ---------------------------------------------------------------- Adapter

export function baueDifferenzierungspruefungFuerPlan(e: PlanPruefungEingabe): PlanPruefung {
  const vok = (id: string) => e.vokabulare.find((v) => v.id === id)?.terms ?? [];
  const aktionen = new Set(vok('actions').map((t) => t.id));
  const faehigkeiten = vok('capabilities');
  const label = new Map(faehigkeiten.map((t) => [t.id, t.pref_label_de]));
  const capLabel = (b: string) => label.get(b) ?? b;
  const pruefung = erstelleDifferenzierungspruefung({ aktionen, faehigkeiten: faehigkeiten.map((t) => t.id) });
  const ui = e.uiTexte.differenzierung as unknown as DiffTexte;
  const T = e.tabelle;
  const verlangt = e.handlungen?.length ? [...e.handlungen] : undefined;
  const zustimmungen = e.zustimmungen ?? new Set<string>();
  const ohneAussage = new Set(T.braucht.ohne_aussage);
  const neutral = new Set(e.regelsatz.neutral ?? []);

  const f03Aussagen = (m: Pick<Methode3, 'merkmale'>) => m.merkmale.filter((a) => a.merkmal === 'F03' && typeof a.wert === 'string' && aktionen.has(a.wert));
  const f03 = (m: Pick<Methode3, 'merkmale'>) => ohneDoppelte(f03Aussagen(m).map((a) => a.wert as string));
  /**
   * F03 einer Ersatzmethode als Ziel nach dem Wechsel: nur, wenn keine der Aussagen bloß ein Vorschlag oder vorläufig
   * (ki_geprueft, Datenbank 3.2.7: von einer KI geprüft, nicht fachlich) ist; sonst unbekannt.
   */
  const f03Gesichert = (m: Pick<Methode3, 'merkmale'>): string[] | null => {
    const aussagen = f03Aussagen(m);
    if (!aussagen.length || aussagen.some((a) => a.status === 'vorschlag' || a.status === 'ki_geprueft')) return null;
    return ohneDoppelte(aussagen.map((a) => a.wert as string));
  };
  /** Bedarf, den eine Hilfe laut Tabelle deckt: Feld deckt, sonst bei Zeilenhilfen der Bedarf der Zeile; Matrixhilfen ohne Feld: keiner. */
  const hilfeDeckt = (id: string, eintrag: TeilgruppenBedarfTabelle['hilfen']['eintraege'][string]): string[] => {
    if (eintrag.deckt) return eintrag.deckt;
    if (!id.startsWith('teilgruppe:')) return [];
    const zeile = T.bedarf.zeilen[id.slice('teilgruppe:'.length)];
    return zeile && !('ausserhalb' in zeile) ? zeile.bedarf : [];
  };
  const brauchtLautKatalog = (m: Pick<Methode3, 'merkmale'>) =>
    new Set(m.merkmale.flatMap((a) => T.braucht.regeln.filter((r) => r.merkmal === a.merkmal && r.wert === a.wert).map((r) => r.bedarf)));

  /** Bedarf der Teilgruppe: eigene Angaben und genannte, nicht neutrale Werte (gesperrte Kategorien sind schon entfernt). */
  function bedarfDerGruppe(g: PlanTeilgruppe): { bedarf: string[]; ausserhalb: string[] } {
    const { profil } = bereinigeProfil(teilgruppenProfil(g, e.regelsatz), e.regelsatz);
    const bedarf: string[] = [];
    const ausserhalb: string[] = [];
    for (const w of genannteWerte(profil)) {
      if (neutral.has(w)) continue;
      const eintrag = T.bedarf.werte[w];
      if (!eintrag) ausserhalb.push(`unbekannter Wert ${w}`);
      else if ('ausserhalb' in eintrag) ausserhalb.push(eintrag.grund);
      else bedarf.push(...eintrag.bedarf);
    }
    for (const s of profil.ohneSchrift ?? []) bedarf.push(...(T.bedarf.angaben[`ohneSchrift:${s}`] ?? []));
    if (profil.ohneBewegung) bedarf.push(...(T.bedarf.angaben.ohneBewegung ?? []));
    return { bedarf: ohneDoppelte(bedarf).sort(), ausserhalb: ohneDoppelte(ausserhalb) };
  }

  /** Bedarf, wegen dessen die App antwortet (Zeile der Antwort, geschnitten mit dem Bedarf der Gruppe). */
  function bedarfDerAntwort(a: PhasenAntwort, bedarf: string[]): { bedarf: string[]; ausserhalb: boolean } {
    if (a.antwort === 'passt' || !a.merkmal) return { bedarf: [], ausserhalb: false };
    const zeile = T.bedarf.zeilen[a.merkmal];
    if (!zeile || 'ausserhalb' in zeile) return { bedarf: [], ausserhalb: true };
    return { bedarf: zeile.bedarf.filter((b) => bedarf.includes(b)), ausserhalb: false };
  }

  function standardBeleg(id: string, art: DiffAnpassung['art'], mittel: string, quelle?: string): DiffBeleg {
    const standard: DiffBeleg = { review: 'unreviewed', quelle: quelle || 'App-Vorschlag' };
    return e.beleg ? e.beleg({ id, art, mittel }, standard) : standard;
  }

  /** Anpassungen einer Teilgruppe aus der Antwort der App. */
  function anpassungenAus(a: PhasenAntwort, phase: PlanPhase, tgId: string, deckt: string[], zeit: { von: number; bis: number }, ohneBezug: string[]): DiffAnpassung[] {
    const aus: DiffAnpassung[] = [];
    const kennung = (mittel: string, b: string) => (deckt.length > 1 ? `${tgId}:${mittel}|${b}` : `${tgId}:${mittel}`);
    const hilfen = (liste: Hilfe[]) => {
      for (const h of liste) {
        const eintrag = T.hilfen.eintraege[h.id];
        if (!eintrag) throw new AdapterFehler(ADAPTER_TEXTE.hilfeFehlt(h.id));
        const bezug = hilfeDeckt(h.id, eintrag);
        if (!deckt.some((b) => bezug.includes(b))) ohneBezug.push(ADAPTER_TEXTE.hilfeOhneBezug(h.name, bezug.length > 0));
        for (const b of deckt) {
          if (!bezug.includes(b)) continue;
          const id = kennung(h.id, b);
          if (aus.some((x) => x.id === id)) continue;
          aus.push({
            id,
            teilgruppe: tgId,
            art: eintrag.art,
            deckt: b,
            mittel: h.name,
            uebernimmt: [...eintrag.uebernimmt],
            handlung_nachher: verlangt === undefined || eintrag.aendert_ziel || (eintrag.pruefen && !eintrag.uebernimmt.length) ? null : verlangt.filter((x) => !eintrag.uebernimmt.includes(x)),
            zustimmung_lehrkraft: zustimmungen.has(id),
            beleg: standardBeleg(id, eintrag.art, h.name, h.quelle)
          });
        }
      }
    };
    if (a.antwort === 'hilfe') hilfen(a.hilfen);
    if (a.antwort === 'tausch') {
      const zu = a.alternativen[0];
      if (zu) {
        const ersatz = e.baustein(zu.kennung);
        if (!ersatz) throw new AdapterFehler(ADAPTER_TEXTE.ersatzFehlt(zu.kennung));
        const ersatz3 = e.methode3(zu.kennung);
        const nachher = ersatz3 ? f03Gesichert(ersatz3) : null;
        const ressourcen: DiffRessource[] = lehrkraftGebunden(ersatz) ? [{ id: 'lehrkraft', phase: phase.key, von: zeit.von, bis: zeit.bis }] : [];
        for (const b of deckt) {
          const id = kennung(zu.kennung, b);
          aus.push({
            id,
            teilgruppe: tgId,
            art: 'methodenwechsel',
            deckt: b,
            mittel: zu.name,
            uebernimmt: [],
            handlung_nachher: verlangt === undefined ? null : nachher,
            zustimmung_lehrkraft: zustimmungen.has(id),
            beleg: standardBeleg(id, 'methodenwechsel', zu.name, a.quelle),
            ressourcen
          });
        }
      }
      hilfen(a.sonstHilfen ?? []);
    }
    return aus;
  }

  /** Hinweise zu Bedarfen, die nicht geprüft werden (unbekannt oder laut Katalog nicht verlangt). */
  const ungeprueftHinweise = (bedarf: string[], geprueft: string[], unbekannt: Set<string>) =>
    bedarf.filter((b) => !geprueft.includes(b)).map((b) => `${capLabel(b)}: ${unbekannt.has(b) ? ADAPTER_TEXTE.unbekannt : ADAPTER_TEXTE.nichtVerlangt}`);

  const ergebnisse: TeilgruppenPruefung[] = [];

  for (const phase of e.phasen) {
    if (!phase.block) continue;
    const antworten = e.antworten.filter((a) => a.stepKey === phase.key);
    if (!antworten.length) continue;
    const m3 = e.methode3(phase.block.kennung);
    const zeit = phase.zeitfenster ?? { von: 0, bis: phase.durationMin && phase.durationMin > 0 ? phase.durationMin : 1 };

    interface Kandidat {
      basis: TeilgruppenPruefung;
      anzahl: number;
      anpassungen: DiffAnpassung[];
      hinweise: string[];
      beruehrt: string[];
    }
    const kandidaten: Kandidat[] = [];

    for (const a of antworten) {
      const tgId = `${phase.key}:${a.groupId}`;
      const basis: TeilgruppenPruefung = {
        id: tgId,
        stepKey: phase.key,
        groupId: a.groupId,
        groupLabel: a.groupLabel,
        antwort: a.antwort,
        status: 'nicht_pruefbar',
        bedarf: [],
        geprueftFuer: [],
        texte: []
      };
      const nichtPruefbar = (grund: string, rueckfrage?: string) => {
        ergebnisse.push({ ...basis, status: 'nicht_pruefbar', grund, ...(rueckfrage ? { rueckfrage } : {}), texte: [grund, ...(rueckfrage ? [rueckfrage] : [])] });
      };
      const g = e.teilgruppen.find((x) => x.id === a.groupId);
      if (!g) {
        nichtPruefbar(ADAPTER_TEXTE.gruppeFehlt(a.groupId));
        continue;
      }
      const gb = bedarfDerGruppe(g);
      basis.bedarf = gb.bedarf;
      const ab = bedarfDerAntwort(a, gb.bedarf);

      // Kein prüfbarer Bedarf: außerhalb dessen, was die 3.0-Prüfung kennt.
      if (!gb.bedarf.length) {
        ergebnisse.push({ ...basis, status: 'ausserhalb', grund: ADAPTER_TEXTE.ausserhalb, texte: [ADAPTER_TEXTE.ausserhalb] });
        continue;
      }
      if (!m3) {
        nichtPruefbar(ADAPTER_TEXTE.methodeFehlt(phase.block.kennung));
        continue;
      }
      const braucht = brauchtLautKatalog(m3);
      for (const b of ab.bedarf) braucht.add(b);
      const unbekannt = new Set([...ohneAussage].filter((b) => !braucht.has(b)));
      const relevant = gb.bedarf.filter((b) => braucht.has(b));
      basis.geprueftFuer = relevant;
      const hinweise = ungeprueftHinweise(gb.bedarf, relevant, unbekannt);
      if (gb.ausserhalb.length) hinweise.push(ADAPTER_TEXTE.weitereAusserhalb);

      if (!relevant.length) {
        if (ab.ausserhalb) {
          ergebnisse.push({ ...basis, status: 'ausserhalb', grund: ADAPTER_TEXTE.ausserhalb, texte: ohneDoppelte([ADAPTER_TEXTE.ausserhalb, ...hinweise]) });
        } else {
          ergebnisse.push({ ...basis, status: 'keine_anpassung', texte: ohneDoppelte([ADAPTER_TEXTE.keineAnpassung, ...hinweise]) });
        }
        continue;
      }
      if (ab.ausserhalb) hinweise.push(ADAPTER_TEXTE.antwortAusserhalb);
      if (!ganzzahl(e.anzahl)) {
        nichtPruefbar(ADAPTER_TEXTE.groesseLerngruppe, e.uiTexte.rueckfragen.participants);
        continue;
      }
      if (!ganzzahl(g.anzahl)) {
        nichtPruefbar(ADAPTER_TEXTE.groesseTeilgruppe, ADAPTER_TEXTE.rueckfrageTeilgruppe);
        continue;
      }
      let anpassungen: DiffAnpassung[];
      try {
        anpassungen = anpassungenAus(a, phase, tgId, ab.bedarf.filter((b) => relevant.includes(b)), zeit, hinweise);
      } catch (fehler) {
        if (!(fehler instanceof AdapterFehler)) throw fehler;
        nichtPruefbar(fehler.message);
        continue;
      }
      kandidaten.push({ basis, anzahl: g.anzahl, anpassungen, hinweise, beruehrt: ab.bedarf });
    }
    if (!kandidaten.length) continue;

    // Eine Prüfung je Phase mit allen Teilgruppen dieser Phase (Ressourcen gleichzeitiger Anpassungen, D5).
    const brauchtPhase = brauchtLautKatalog(m3!);
    for (const k of kandidaten) for (const b of k.beruehrt) brauchtPhase.add(b);
    const anfrage: DiffAnfrage = {
      anzahl: e.anzahl!,
      ...(verlangt ? { handlungen: verlangt } : {}),
      ...(e.pruefbezug?.length ? { pruefbezug: [...e.pruefbezug] } : {}),
      teilgruppen: kandidaten.map((k) => ({ id: k.basis.id, anzahl: k.anzahl, bedarf: k.basis.geprueftFuer }))
    };
    const variante: DiffVariante = { variant_id: phase.block.kennung, handlungen: f03(m3!), braucht: [...brauchtPhase].sort() };
    const alleAnpassungen = kandidaten.flatMap((k) => k.anpassungen);
    // Die Lehrkraft, die die geplante Methode selbst bindet, steht den Anpassungen nicht zur Verfügung (D5, mit dem Hauptplan).
    const verfuegbar: DiffVerfuegbar = { lehrkraft: Math.max(0, (e.lehrende ?? 1) - (lehrkraftGebunden(phase.block) ? 1 : 0)) };
    const eingabe = { anfrage, variante, anpassungen: alleAnpassungen, verfuegbar };

    let ergebnis;
    try {
      ergebnis = pruefung.pruefe(anfrage, variante, alleAnpassungen, verfuegbar);
    } catch (fehler) {
      if (!(fehler instanceof SuchkernDifferenzierungFehler)) throw fehler;
      const grund = ADAPTER_TEXTE.abgewiesen + fehler.message;
      for (const k of kandidaten) ergebnisse.push({ ...k.basis, status: 'nicht_pruefbar', grund, texte: [grund] });
      continue;
    }

    const ziel = new Set([...(verlangt ?? []), ...(e.pruefbezug ?? [])]);
    for (const k of kandidaten) {
      const bef = ergebnis.teilgruppen[k.basis.id];
      const ids = new Set(k.anpassungen.map((x) => x.id));
      const eigene: Record<string, DiffAnpassungsbefund> = {};
      for (const id of ids) eigene[id] = ergebnis.anpassungen[id];
      const konflikte = ergebnis.ressourcenkonflikte.filter((x) => x.anpassungen.some((id) => ids.has(id)));

      const befunde: string[] = [];
      if (!verlangt) befunde.push(ADAPTER_TEXTE.keineHandlung);
      if (bef.zielerhaltung && Object.keys(bef.bedarfe).length) befunde.push(ui.befunde.zielerhaltung);
      if (bef.durchfuehrbarkeit === 'konflikt') befunde.push(ui.befunde.durchfuehrbarkeit_konflikt);
      if (bef.fachliche_eignung === 'unbelegt') befunde.push(ui.befunde.eignung_unbelegt);
      if (bef.fachliche_eignung === 'belegt') befunde.push(ui.befunde.eignung_belegt);

      const bedarfe: TeilgruppenAnzeige['bedarfe'] = Object.entries(bef.bedarfe).map(([b, bb]) => {
        // „Anpassung geprüft“ nur, wenn die Teilgruppe gestützt ist (D7); sonst nur der Befund zur Zielerhaltung.
        const text = bb.status === 'gedeckt' && bef.stand !== 'gestützt' ? ui.befunde.zielerhaltung : ui.status[bb.status];
        return { bedarf: b, label: capLabel(b), status: bb.status, vorrang: bb.vorrang, texte: [`${capLabel(b)}: ${text}`, ...bb.hinweise] };
      });
      const anzeigeAnpassungen: TeilgruppenAnzeige['anpassungen'] = k.anpassungen.map((x) => {
        const ab = eigene[x.id];
        const texte: string[] = [];
        if (!ab.zulaessig) {
          if ((x.uebernimmt ?? []).some((u) => ziel.has(u))) texte.push(ui.hilfe_unzulaessig);
          else if (x.art === 'rolle') texte.push(ui.passive_rolle);
          else texte.push(ADAPTER_TEXTE.zielaenderung);
        } else if (x.art === 'rolle' && ab.zielwirkung === 'verändert') texte.push(ui.passive_rolle);
        if (!ab.durchfuehrbar) texte.push(ui.befunde.durchfuehrbarkeit_konflikt);
        return { id: x.id, art: x.art, mittel: x.mittel ?? '', deckt: x.deckt, texte };
      });
      const anzeige: TeilgruppenAnzeige = { stand: ui.stand[bef.stand], befunde, bedarfe, anpassungen: anzeigeAnpassungen };
      const schluss = [
        ...(bef.hinweis ? [bef.hinweis] : []),
        ...(phase.methodeGestuetzt && bef.stand !== 'gestützt'
          ? [ui.zielhandlung_passt_anpassung_ungeprueft.replace('{teilgruppe}', k.basis.groupLabel)]
          : [])
      ];
      const texte = ohneDoppelte([
        anzeige.stand,
        ...befunde,
        ...bedarfe.flatMap((b) => b.texte),
        ...anzeigeAnpassungen.flatMap((x) => x.texte),
        ...schluss,
        ...k.hinweise,
        ADAPTER_TEXTE.setzung
      ]);
      ergebnisse.push({
        ...k.basis,
        status: 'geprueft',
        texte,
        ...(verlangt ? {} : { rueckfrage: e.uiTexte.rueckfragen.actions }),
        eingabe,
        ergebnis: { ...bef, anpassungen: eigene, ressourcenkonflikte: konflikte },
        anzeige
      });
    }
  }

  // Reihenfolge: Phasen wie im Plan, darin die Antworten der App.
  const phasenRang = new Map(e.phasen.map((p, i) => [p.key, i]));
  const rang = new Map(e.antworten.map((a, i) => [`${a.stepKey}:${a.groupId}`, i]));
  ergebnisse.sort((x, y) => phasenRang.get(x.stepKey)! - phasenRang.get(y.stepKey)! || rang.get(x.id)! - rang.get(y.id)!);
  const zahl = (f: (t: TeilgruppenPruefung) => boolean) => ergebnisse.filter(f).length;
  return {
    teilgruppen: ergebnisse,
    zusammenfassung: {
      teilgruppen: ergebnisse.length,
      geprueft: zahl((t) => t.status === 'geprueft'),
      gestuetzt: zahl((t) => t.ergebnis?.stand === 'gestützt'),
      zuKlaeren: zahl((t) => t.ergebnis?.stand === 'zu klären'),
      nichtGedeckt: zahl((t) => t.ergebnis?.stand === 'nicht gedeckt'),
      ausserhalb: zahl((t) => t.status === 'ausserhalb'),
      keineAnpassung: zahl((t) => t.status === 'keine_anpassung'),
      nichtPruefbar: zahl((t) => t.status === 'nicht_pruefbar')
    },
    zusagegrenze: ZUSAGEGRENZE
  };
}
