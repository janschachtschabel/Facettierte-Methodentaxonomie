/**
 * Konsistenzprüfung des Datenkerns (Literaturprüfung 11.12.2026, Vorschlag P1). Reine Funktion ohne Dateizugriff:
 * prüft Endbedingungen, die das Vokabular allein nicht sichert. „fehler“ hält der Test bei null, „hinweis“ zeigt
 * Pflegebedarf, ohne den Build zu stoppen. Schreibt keine Daten.
 *
 * K2  Hauptfunktion: erste Lernfunktion passt nicht zum ersten Zweck (Hinweis)
 * K3  Gerüst ohne Plätze (Hinweis)
 * K4  aktives Ablaufmuster ohne Zielart oder ohne bestehendes Nachweisereignis (Fehler)
 * K5  spezialisierte Methode ohne Anlass, ohne Fach und ohne Begründung (Format oder Zurückhaltung; Hinweis)
 * K6  Handlungsebene fehlt oder passt nicht zur Reichweite (Hinweis)
 * K7  abgeleitete/zusammengelegte Facette widerspricht der führenden (Fehler; AFB/Bloom und Feedbackbeziehung: Hinweis)
 * K8  Differenzierung makro/mikro ohne Gegenstand (Hinweis); uniform mit Gegenstand ist erlaubt und heißt „selbst gewählt“
 * K9  ICAP der Methode höher als jeder Schritt (Hinweis)
 * K10 Bloom-Stufe der Methode höher als jede Handlung im Ablauf (Hinweis, Alignment)
 * K11 Nachweisform ohne Handlung, in der sie entsteht (Hinweis, Alignment)
 */
import type { Aussage, Facette, Profil } from './typen.js';
import type { MusterRegister } from './muster.js';
import { alignment, icapUeberSchritten } from './schritte.js';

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
  // Eine leere Liste heißt: bewusst ohne Plätze (Begründung in plaetze_herkunft).
  if (werte(p, 'method.class').includes('klasse.geruest') && !komposition.plaetze) {
    b('K3', 'hinweis', 'Gerüst ohne Plätze für Methoden.');
  }

  // Ein begründetes Format oder eine begründete Zurückhaltung (Feld begruendung an der Aussage) braucht keinen Anlass.
  const begruendet = aktiv(p, 'method.specialized').some((a) => /^(?:Format|Zurückhaltung):/.test(String(a.begruendung ?? '')));
  if (werte(p, 'method.specialized').includes(true) && !begruendet && !aktiv(p, 'selection.occasion').length && !aktiv(p, 'subject.discipline').length) {
    b('K5', 'hinweis', 'Spezialisiert, aber weder Anlass noch Fach genannt.');
  }

  const ebene = werte(p, 'method.action_level').map(String)[0];
  const reichweite = werte(p, 'method.granularity').map(String)[0];
  if (!ebene) {
    const vorschlag = p.aussagen.find(a => a.facette === 'method.action_level' && a.stand === 'vorschlag' && a.wert);
    b('K6', 'hinweis', vorschlag ? 'Handlungsebene nur vorgeschlagen, Freigabe offen.' : 'Handlungsebene fehlt.');
  }
  else if (reichweite && EBENE_REICHWEITE[ebene] && !EBENE_REICHWEITE[ebene].includes(reichweite)) {
    const wiederkehr = Number((p.ausfuehrung as { termine_min?: number } | undefined)?.termine_min ?? 0) > 1;
    if (!(ebene === 'ebene.phase' && reichweite === 'r3' && wiederkehr)) b('K6', 'hinweis', `Handlungsebene ${ebene} passt nicht zur Reichweite ${reichweite}.`);
  }

  pruefeAbleitungen(p, b);

  const icap = icapUeberSchritten(p);
  if (icap.length) b('K9', 'hinweis', `Engagement ${icap.join(', ')} zeigt kein Schritt des Ablaufs.`);
  const al = alignment(p);
  if (al.zielUeberAblauf.length) b('K10', 'hinweis', `Denkstufe ${al.zielUeberAblauf.join(', ')} über dem Ablauf (höchste Handlung: ${al.ablaufStufe}).`);
  if (al.nachweisOhneHandlung.length) b('K11', 'hinweis', `Nachweisform ${al.nachweisOhneHandlung.join(', ')} ohne passende Handlung im Ablauf.`);

  const modus = werte(p, 'differentiation.mode').map(String);
  if (modus.some((m) => m === 'makro' || m === 'mikro') && !aktiv(p, 'differentiation.object').length) {
    b('K8', 'hinweis', 'Differenzierung makro/mikro ohne Gegenstand.');
  }
}

/** Bloom-Stufe → Anforderungsbereich (KMK). */
export const BLOOM_AFB: Record<string, string> = {
  erinnern: 'afb1',
  verstehen: 'afb2',
  anwenden: 'afb2',
  analysieren: 'afb3',
  bewerten: 'afb3',
  erschaffen: 'afb3'
};
/** Art der Bezugspraxis → Aufgabenkontext. */
export const PRAXIS_KONTEXT: Record<string, string> = { 'context.actual': 'authentisch', 'context.simulated': 'simulation', 'context.abstract': 'abstrakt' };
const FEEDBACK_QUELLE: Record<string, string> = { lehrkraft: 'fb-lehrkraft', peer: 'peer', gruppe: 'peer', software: 'system', selbst: 'selbstkontrolle' };
const POSITION_ZWECK: Record<string, string[]> = { einstieg: ['zweck.einstieg'], abschluss: ['zweck.reflexion', 'zweck.lernstand'] };

function pruefeAbleitungen(p: Profil, b: (regel: string, schwere: KonsistenzBefund['schwere'], text: string) => void): void {
  if (werte(p, 'requirements.ai').includes(true) && !werte(p, 'ai.role').some((r) => r !== 'ki-keine')) {
    b('K7', 'fehler', 'KI nötig, aber keine KI-Rolle genannt.');
  }
  const kontext = werte(p, 'task.context').map(String);
  for (const praxis of werte(p, 'task.reference_practice') as Array<{ kind?: string }>) {
    const soll = praxis?.kind ? PRAXIS_KONTEXT[praxis.kind] : undefined;
    const gegen = kontext.filter((k) => k !== 'fall' && soll && k !== soll);
    if (soll && gegen.length && !kontext.includes(soll)) b('K7', 'fehler', `Aufgabenkontext ${gegen.join(', ')} widerspricht der Bezugspraxis ${praxis.kind}.`);
  }
  const zweck = werte(p, 'method.purpose').map(String);
  for (const pos of werte(p, 'sequencing.position').map(String)) {
    if (POSITION_ZWECK[pos] && !POSITION_ZWECK[pos].some((z) => zweck.includes(z))) b('K7', 'fehler', `Einsatzposition ${pos} ohne passenden Zweck.`);
  }
  if (aktiv(p, 'requirements.equipment').length && !werte(p, 'requirements.space').includes('fachausstattung')) {
    b('K7', 'fehler', 'Fachausstattung genannt, aber Raumbedarf ohne Fachausstattung.');
  }
  const bloom = werte(p, 'objective.supported_process').map(String);
  const afb = werte(p, 'task.demand_level').map(String);
  if (bloom.length && afb.length) {
    const erlaubt = new Set(bloom.map((x) => BLOOM_AFB[x]).filter(Boolean));
    const ab = afb.filter((x) => !erlaubt.has(x));
    if (ab.length) b('K7', 'hinweis', `Anforderungsbereich ${ab.join(', ')} folgt nicht aus den Bloom-Stufen (${bloom.join(', ')}); Ausnahme prüfen.`);
  }
  const quellen = new Set(werte(p, 'feedback.source').map(String));
  for (const fb of werte(p, 'feedback.participants') as Array<{ source_ref?: string }>) {
    const q = fb?.source_ref ? FEEDBACK_QUELLE[fb.source_ref] : undefined;
    if (q && !quellen.has(q)) b('K7', 'hinweis', `Feedbackbeziehung nennt Quelle ${fb.source_ref}, die Feedbackquellen nicht.`);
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
