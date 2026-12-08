/**
 * Methodensuche FMT 3.0 für den Baukasten (D8, Schritt 2): Abruf über REST und Klartext je Listeneintrag.
 *
 * Warum REST und nicht im Browser: Das Bündel der Web-App (/api/bundle) enthält die Methoden ohne operative
 * Projektion; die Suche liest genau diese Projektion. Über POST /api/search?modus=streng zeigt der Baukasten die
 * Antwort, die auch die API liefert (gleiche Eingabe, gleiche Antwort), ohne das Bündel zu vergrößern.
 *
 * Die Klartexte kommen aus ui_texte_3.1.json (Klassen, Ursachen, Rückfragen, Zusagegrenzen); nichts wird umgedeutet:
 * „offen“ bleibt offen, ungeprüfte Katalogangaben heißen ungeprüft.
 */
import { useEffect, useState } from 'react';
import { suchkern } from '@fmt/core';
import type { SuchkernAbbildung } from '../../planner/suchkernEingabe.js';

// vorlaeufig=1: die Antwort nennt je Methode, welche Bedingungen vorläufig verletzt wären (Musterszenarien 2026-12-03, M3).
export const SUCHE_URL = '/api/search?modus=streng&vorlaeufig=1';

export type SucheZustand =
  | { art: 'aus' }
  | { art: 'leer' }
  | { art: 'laedt' }
  | { art: 'fehler'; meldung: string }
  | { art: 'eingabefehler'; meldung: string; kategorie?: string }
  | { art: 'rueckfrage'; frage: string; antwort: suchkern.SuchkernRueckfrage }
  | { art: 'liste'; antwort: suchkern.SuchkernListe };

export type SucheAbruf = (url: string, init: { method: 'POST'; headers: Record<string, string>; body: string; signal?: AbortSignal }) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

/** Eine Anfrage an die Suche und ihre Antwort als Zustand (ohne Wartezeit; den Takt gibt der Hook vor). */
export async function frageSuche(eingabe: SuchkernAbbildung['eingabe'], abruf: SucheAbruf, signal?: AbortSignal): Promise<SucheZustand> {
  if (!Object.keys(eingabe.angaben).length) return { art: 'leer' };
  try {
    const res = await abruf(SUCHE_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(eingabe), signal });
    const daten = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (res.status === 422 && daten && typeof daten.meldung === 'string') {
      return { art: 'eingabefehler', meldung: daten.meldung, ...(typeof daten.kategorie === 'string' ? { kategorie: daten.kategorie } : {}) };
    }
    if (!res.ok || !daten) return { art: 'fehler', meldung: `HTTP ${res.status}` };
    const antwort = daten as unknown as suchkern.SuchkernAntwort;
    if (antwort.ergebnis === 'rueckfrage') return { art: 'rueckfrage', frage: antwort.frage, antwort };
    return { art: 'liste', antwort };
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    return { art: 'fehler', meldung: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * Sucht für die Eingabe, solange `aktiv` gilt; Änderungen werden kurz gesammelt (Tippen im Freitext), eine überholte
 * Anfrage wird abgebrochen.
 */
export function useSuchkernSuche(eingabe: SuchkernAbbildung['eingabe'], aktiv: boolean, abruf?: SucheAbruf, wartenMs = 300): SucheZustand {
  const [zustand, setZustand] = useState<SucheZustand>({ art: 'aus' });
  const schluessel = JSON.stringify(eingabe);
  useEffect(() => {
    if (!aktiv) {
      setZustand({ art: 'aus' });
      return;
    }
    const e = JSON.parse(schluessel) as SuchkernAbbildung['eingabe'];
    if (!Object.keys(e.angaben).length) {
      setZustand({ art: 'leer' });
      return;
    }
    const ctrl = new AbortController();
    setZustand({ art: 'laedt' });
    const t = setTimeout(() => {
      const hole: SucheAbruf = abruf ?? ((url, init) => fetch(url, init));
      frageSuche(e, hole, ctrl.signal)
        .then((z) => {
          if (!ctrl.signal.aborted) setZustand(z);
        })
        .catch(() => {});
    }, wartenMs);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [schluessel, aktiv, abruf, wartenMs]);
  return zustand;
}

/* ---------------------------------------------------------------- Klartext je Eintrag */

type Ui = Pick<suchkern.UiTexte, 'ursachen' | 'rueckfragen'>;
type Eintrag = suchkern.SuchkernListeneintrag;

const vorlage = (text: string, werte: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, k: string) => werte[k] ?? `{${k}}`);

export interface OffenerPunkt {
  text: string;
  /** Merkmal der Rückfrage, wenn der Punkt eine Angabe der Lehrkraft braucht (Sprung zum Feld). */
  merkmal?: string;
}

export interface EintragTexte {
  offen: OffenerPunkt[];
  nichtErfuellt: string[];
  /** Verbindliche Bedingungen, die nach ungeprüften Katalogangaben nicht erfüllt wären (rang.vorlaeufig_verletzte_pflichten). */
  vorlaeufigVerletzt: number;
  /** Welche Bedingungen vorläufig verletzt wären, im Klartext (nur wenn die Antwort vorlaeufig_verletzt nennt). */
  vorlaeufigNamen: string[];
  vorbehalte: { ursache: string; text: string }[];
}

/** Die Angabe der Lehrkraft (Kategorie und Klartext), aus der eine Anforderung oder ein Befund stammt. */
function angabeZu(e: Eintrag, id: string, angabeText: (kategorie: string) => string | undefined): string | undefined {
  const schritt = e.entscheidungsnachweis.find((s) => s.ziele.includes(id) || s.befunde.some((b) => b.befund === id));
  return schritt ? (angabeText(schritt.kategorie) ?? String(schritt.wert)) : undefined;
}

/**
 * Offene Punkte, nicht erfüllte Bedingungen und Vorbehalte eines Eintrags im Klartext. Hat die Lehrkraft die Angabe
 * gemacht, ist der Punkt offen, weil die Katalogangabe der Methode ungeprüft ist oder fehlt; fehlt die Angabe, steht
 * die Rückfrage aus ui_texte (mit Sprung zum Feld).
 */
export function eintragTexte(
  e: Eintrag,
  ui: Ui,
  angabeText: (kategorie: string) => string | undefined,
  verletzt: readonly string[] = []
): EintragTexte {
  const name = (merkmal: string) => suchkern.merkmalKlartext(merkmal);
  const offen: OffenerPunkt[] = [];
  const gesehen = new Set<string>();
  for (const id of e.offen) {
    const n = e.nachweise.find((x) => x.anforderung === id);
    const merkmal = n?.merkmal ?? id;
    const angabe = angabeZu(e, id, angabeText);
    let punkt: OffenerPunkt;
    if (angabe !== undefined) {
      punkt = { text: vorlage(ui.ursachen.offen.vorlage, { bedingung: `${name(merkmal)} (Ihre Angabe: ${angabe}; die Katalogangabe der Methode ist ungeprüft oder fehlt)` }) };
    } else if (ui.rueckfragen[merkmal]) {
      punkt = { text: ui.rueckfragen[merkmal], merkmal };
    } else {
      punkt = { text: vorlage(ui.ursachen.offen.vorlage, { bedingung: name(merkmal) }) };
    }
    if (gesehen.has(punkt.text)) continue;
    gesehen.add(punkt.text);
    offen.push(punkt);
  }
  const nichtErfuellt = [
    ...new Set(
      e.nachweise
        .filter((n) => n.ergebnis === 'fail')
        .map((n) => {
          const angabe = angabeZu(e, n.anforderung, angabeText);
          return `${name(n.merkmal)}${angabe !== undefined ? ` (Ihre Angabe: ${angabe})` : ''}`;
        })
    )
  ];
  const wunsch = (id: string) => {
    const schritt = e.entscheidungsnachweis.find((s) => s.ziele.includes(id));
    if (schritt) return angabeText(schritt.kategorie) ?? `${schritt.kategorie}: ${String(schritt.wert)}`;
    const n = e.nachweise.find((x) => x.anforderung === id);
    return n ? name(n.merkmal) : id;
  };
  const hinweis = (id: string) => {
    const n = e.nachweise.find((x) => x.anforderung === id);
    return n ? name(n.merkmal) : id;
  };
  const u = ui.ursachen;
  const vorbehalte = [
    ...e.praeferenzkonflikte.map((id) => ({ ursache: u.praeferenzkonflikte.label, text: vorlage(u.praeferenzkonflikte.vorlage, { wunsch: wunsch(id) }) })),
    ...e.katalogvorbehalte.map((id) => ({ ursache: u.katalogvorbehalte.label, text: vorlage(u.katalogvorbehalte.vorlage, { hinweis: hinweis(id) }) })),
    ...e.wuensche_unbelegt.map((id) => ({ ursache: u.wuensche_unbelegt.label, text: vorlage(u.wuensche_unbelegt.vorlage, { wunsch: wunsch(id) }) }))
  ];
  const v = Number(e.rang?.vorlaeufig_verletzte_pflichten);
  const vorlaeufigNamen = [
    ...new Set(
      verletzt.map((merkmal) => {
        const n = e.nachweise.find((x) => x.merkmal === merkmal);
        const angabe = n ? angabeZu(e, n.anforderung, angabeText) : undefined;
        return `${name(merkmal)}${angabe !== undefined ? ` (Ihre Angabe: ${angabe})` : ''}`;
      })
    )
  ];
  return { offen, nichtErfuellt, vorlaeufigVerletzt: Number.isFinite(v) && v > 0 ? v : 0, vorlaeufigNamen, vorbehalte };
}

/** CSS-Klasse einer Zusageklasse (ohne Leer- und Sonderzeichen). */
export const klassenSchluessel = (k: string) =>
  k
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ü/g, 'ue')
    .replace(/ö/g, 'oe')
    .replace(/[^a-z]+/g, '-')
    .replace(/^-|-$/g, '');

/** Basis-Kennung einer Variante (Methode). */
export const methodeVon = (variantId: string) => variantId.split(':')[0];
