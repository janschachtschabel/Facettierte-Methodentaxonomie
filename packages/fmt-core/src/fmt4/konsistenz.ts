/**
 * Konsistenzprüfung des Datenkerns (Literaturprüfung 11.12.2026, Vorschlag P1). Reine Funktion ohne Dateizugriff:
 * prüft Endbedingungen, die das Vokabular allein nicht sichert. „fehler“ hält der Test bei null, „hinweis“ zeigt
 * Pflegebedarf, ohne den Build zu stoppen. Schreibt keine Daten.
 *
 * K2  Hauptfunktion: erste Lernfunktion passt nicht zum ersten Zweck (Hinweis)
 * K3  Gerüst ohne Plätze (Hinweis)
 * K4  aktives Ablaufmuster ohne Zielart oder ohne bestehendes Nachweisereignis (Fehler)
 * K5  spezialisierte Methode ohne Anlass und ohne Fach (Hinweis)
 * K6  Handlungsebene fehlt oder passt nicht zur Reichweite (Hinweis)
 * K8  Differenzierung makro/mikro ohne Gegenstand (Hinweis); uniform mit Gegenstand ist erlaubt und heißt „selbst gewählt“
 */
import type { Aussage, Facette, Profil } from './typen.js';
import type { MusterRegister } from './muster.js';

export interface KonsistenzBefund {
  regel: string;
  schwere: 'fehler' | 'hinweis';
  /** Methodenkennung oder Muster-ID. */
  kennung: string;
  text: string;
}

export interface KonsistenzDaten {
  profile: Profil[];
  facetten: Facette[];
  muster: MusterRegister['muster'];
}

const aktiv = (p: Profil, facette: string): Aussage[] => (p.aussagen ?? []).filter((a) => a.facette === facette && (a.stand ?? 'aktiv') === 'aktiv');
const werte = (p: Profil, facette: string): unknown[] => aktiv(p, facette).map((a) => a.wert);

/** Zweck → Lernfunktion, die ihn am deutlichsten trägt (Nachtrag 11.12.2026: fünf starke Paare und drei nahe). */
export const ZWECK_FUNKTION: Record<string, string> = {
  'zweck.einstieg': 'orientierung',
  'zweck.uebung': 'konsolidierung',
  'zweck.lernstand': 'diagnose',
  'zweck.reflexion': 'metakognition',
  'zweck.darbietung': 'erwerb',
  'zweck.erarbeitung': 'verstehen',
  'zweck.gestaltung': 'problemloesen',
  'zweck.anwendung': 'anwendung'
};

/**
 * Hauptlernfunktion einer Methode (P3), abgeleitet statt gepflegt: die Lernfunktion, die zum ersten Zweck passt, wenn die
 * Methode sie nennt; sonst die zuerst genannte. null ohne Lernfunktion.
 */
export function hauptfunktion(p: Profil): string | null {
  const fn = werte(p, 'method.function').map(String);
  if (!fn.length) return null;
  const zweck = werte(p, 'method.purpose').map(String)[0];
  const passend = zweck ? ZWECK_FUNKTION[zweck] : undefined;
  return passend && fn.includes(passend) ? passend : fn[0];
}

/** Erlaubte Reichweiten je Handlungsebene. Phase darf r3 tragen, wenn die Methode über eine Reihe wiederkehrt. */
export const EBENE_REICHWEITE: Record<string, string[]> = {
  'ebene.aufgabe': ['r1'],
  'ebene.phase': ['r1', 'r2'],
  'ebene.stunde': ['r2', 'r3'],
  'ebene.block': ['r2', 'r3'],
  'ebene.einheit': ['r3', 'r4'],
  'ebene.modul': ['r4', 'r5']
};

function pruefeMethode(p: Profil, out: KonsistenzBefund[]): void {
  const b = (regel: string, schwere: KonsistenzBefund['schwere'], text: string) => out.push({ regel, schwere, kennung: p.kennung, text });

  const fn = werte(p, 'method.function').map(String);
  const zweck = werte(p, 'method.purpose').map(String)[0];
  const passend = zweck ? ZWECK_FUNKTION[zweck] : undefined;
  if (fn.length > 1 && passend && fn.includes(passend) && fn[0] !== passend) {
    b('K2', 'hinweis', `Erste Lernfunktion „${fn[0]}“, Zweck „${zweck}“ spricht für „${passend}“ als Hauptfunktion.`);
  }

  const komposition = (p.komposition ?? {}) as { plaetze?: unknown[] };
  if (werte(p, 'method.class').includes('klasse.geruest') && !(komposition.plaetze ?? []).length) {
    b('K3', 'hinweis', 'Gerüst ohne Plätze für Methoden.');
  }

  if (werte(p, 'method.specialized').includes(true) && !aktiv(p, 'selection.occasion').length && !aktiv(p, 'subject.discipline').length) {
    b('K5', 'hinweis', 'Spezialisiert, aber weder Anlass noch Fach genannt.');
  }

  const ebene = werte(p, 'method.action_level').map(String)[0];
  const reichweite = werte(p, 'method.granularity').map(String)[0];
  if (!ebene) b('K6', 'hinweis', 'Handlungsebene fehlt.');
  else if (reichweite && EBENE_REICHWEITE[ebene] && !EBENE_REICHWEITE[ebene].includes(reichweite)) {
    const wiederkehr = Number((p.ausfuehrung as { termine_min?: number } | undefined)?.termine_min ?? 0) > 1;
    if (!(ebene === 'ebene.phase' && reichweite === 'r3' && wiederkehr)) b('K6', 'hinweis', `Handlungsebene ${ebene} passt nicht zur Reichweite ${reichweite}.`);
  }

  const modus = werte(p, 'differentiation.mode').map(String);
  if (modus.some((m) => m === 'makro' || m === 'mikro') && !aktiv(p, 'differentiation.object').length) {
    b('K8', 'hinweis', 'Differenzierung makro/mikro ohne Gegenstand.');
  }
}

function pruefeMuster(m: MusterRegister['muster'][number], out: KonsistenzBefund[]): void {
  if (m.status !== 'aktiv') return;
  if (!(m.zielart ?? []).length) out.push({ regel: 'K4', schwere: 'fehler', kennung: m.id, text: 'Aktives Ablaufmuster ohne Zielart.' });
  const n = m.nachweis?.ereignis;
  if (!n || !m.ereignisse.some((e) => e.id === n)) {
    out.push({ regel: 'K4', schwere: 'fehler', kennung: m.id, text: 'Aktives Ablaufmuster ohne bestehendes Nachweisereignis.' });
  }
}

export function pruefeKonsistenz(d: KonsistenzDaten): KonsistenzBefund[] {
  const out: KonsistenzBefund[] = [];
  for (const p of d.profile) pruefeMethode(p, out);
  for (const m of d.muster) pruefeMuster(m, out);
  return out;
}
