/**
 * Herkunftsvermerk je Aussage (Literaturprüfung 11.12.2026, Nachtrag „Herkunft“). Wird nie von Hand gepflegt: Gruppe und
 * Art folgen aus `quelle` und `review`, die ID aus Methode, Facette, Wert und Stand. `beleg` heißt: die Aussage nennt eine
 * echte Fundstelle; die meisten Aussagen hat eine KI auf Grundlage von Quellen erfasst, ohne Fundstelle je Aussage.
 */
import { sha256Hex } from '../suchkern/sha256.js';
import type { Aussage } from './typen.js';

export type HerkunftGruppe =
  | 'ki-ersterfassung'
  | 'kuratiert'
  | 'ki-vorschlag'
  | 'typisierung'
  | 'durchsicht'
  | 'freigabeliste'
  | 'regel'
  | 'claude-entscheidung'
  | 'unbekannt';

/** Wer eine Aussage hervorgebracht hat: KI, Person, Regel oder modellgestützte Durchsicht mit Freigabe. */
export type HerkunftArt = 'ki' | 'person' | 'regel' | 'kuration' | 'unbekannt';

export const HERKUNFT_GRUPPEN: Record<HerkunftGruppe, { label: string; art: HerkunftArt; erlaeuterung: string }> = {
  'ki-ersterfassung': { label: 'KI-Ersterfassung', art: 'ki', erlaeuterung: 'Beim Aufbau des Katalogs von einer KI auf Grundlage von Quellen erfasst, nicht einzeln geprüft.' },
  kuratiert: { label: 'redaktionell kuratiert', art: 'person', erlaeuterung: 'Von einer Person durchgesehen und bestätigt.' },
  'ki-vorschlag': { label: 'KI-Ergänzung', art: 'ki', erlaeuterung: 'Später von einer KI ergänzt, nicht einzeln geprüft.' },
  typisierung: { label: 'Typisierung nach Durchsicht', art: 'kuration', erlaeuterung: 'Typisierung der Planungsinstrumente, modellgestützt durchgesehen und freigegeben.' },
  durchsicht: { label: 'Vorschlag nach Durchsicht', art: 'kuration', erlaeuterung: 'Vorschlag aus einer Durchsicht, freigegeben.' },
  freigabeliste: { label: 'Freigabeliste', art: 'kuration', erlaeuterung: 'Über eine Freigabeliste mit Begründung je Eintrag gesetzt (modellgestützte Kuration).' },
  'claude-entscheidung': {
    label: 'Entscheidung durch Claude',
    art: 'kuration',
    erlaeuterung: 'Strittiger Fall, im Auftrag des Projekts von Claude (Sprachmodell) mit Begründung entschieden; nicht von Fachpersonen geprüft.'
  },
  regel: { label: 'aus einer Regel', art: 'regel', erlaeuterung: 'Aus einer festen Regel abgeleitet (Programmcode oder Datenregel).' },
  unbekannt: { label: 'ohne Angabe', art: 'unbekannt', erlaeuterung: 'Die Herkunft ist nicht vermerkt.' }
};

export interface Vermerk {
  id: string;
  herkunft: HerkunftGruppe;
  art: HerkunftArt;
  /** Die Aussage nennt eine Fundstelle (`beleg`). */
  beleg: boolean;
}

export function herkunftGruppe(quelle: string | undefined, review: string | undefined, entschiedenVon?: unknown): HerkunftGruppe {
  if (entschiedenVon === 'claude' || quelle?.startsWith('entscheidung:claude')) return 'claude-entscheidung';
  if (!quelle) return 'unbekannt';
  if (quelle.startsWith('freigabe:')) return 'freigabeliste';
  if (quelle.startsWith('regel:')) return 'regel';
  if (quelle === 'fmt2.1') return review === 'kuratiert' ? 'kuratiert' : 'ki-ersterfassung';
  if (quelle.startsWith('fmt3:typisierung')) return review === 'freigegeben' ? 'typisierung' : 'ki-vorschlag';
  if (quelle.startsWith('fmt3:')) return review === 'freigegeben' ? 'durchsicht' : 'ki-vorschlag';
  return 'unbekannt';
}

/** Stabile Kurz-ID (10 Hex) aus Methode, Facette, Wert und Stand. */
export function vermerkId(kennung: string, facette: string, wert: unknown, stand = 'aktiv'): string {
  return sha256Hex(`${kennung}|${facette}|${JSON.stringify(wert)}|${stand}`).slice(0, 10);
}

export function vermerk(kennung: string, a: Aussage): Vermerk {
  const herkunft = herkunftGruppe(a.quelle, a.review, a.entschieden_von);
  return {
    id: vermerkId(kennung, a.facette, a.wert, a.stand ?? 'aktiv'),
    herkunft,
    art: HERKUNFT_GRUPPEN[herkunft].art,
    beleg: typeof a.beleg === 'string' ? a.beleg.trim().length > 0 : Boolean(a.beleg)
  };
}
