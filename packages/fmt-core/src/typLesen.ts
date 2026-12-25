/**
 * Einsatzzweck und Handlungsebene (Typisierung 3.2.9) aus dem Freitext lesen (Jan, 2026-12-04).
 *
 * Das Gelesene steht neben den Kriterien, nie in ihnen: die Typisierung ist ein ungeprüfter KI-Vorschlag und darf nur
 * filtern oder hinweisen, nie die Rangfolge der Suche ändern (UEBERGABE_APP.md, Schritt 8).
 *
 * Zweck: Punkte je Oberzweck aus Wörtern des Texts (je Zweck einmal 3), aus der gelesenen Lernfunktion und den gelesenen
 * Lernhandlungen (Tabellen wie in typen32.py des Pakets, Handlungen höchstens 2 je Zweck). Ein Zweck braucht ein Wort im
 * Text und mindestens 2 Punkte; eine nur semantisch geratene Lernfunktion zählt nicht. Höchstens drei, der erste ist der
 * Hauptzweck. Themen („Corona-Test“, „Stationen der Reformation“) und das Tun der Lehrkraft („die Stunde gestalten“)
 * sind kein Zweck.
 *
 * Ebene: eine genannte Dauer bis 100 Minuten zuerst (sie schlägt Themen- und Kalenderwörter wie „Modul Klima“, „im
 * 2. Halbjahr“), dann eine genannte Planungsgröße (Semester, Unterrichtsreihe, Projekttag), mehrere Termine, eine
 * längere Dauer (Grenzen der Typisierung: bis 10 Minuten Aufgabe, bis 40 Phase, bis 100 Stunde, bis 360 Block), zuletzt
 * ein Wort für einen Abschnitt der Stunde. „4 Stunden“ ohne Zusatz ist mehrdeutig und ergibt keine Ebene.
 */

export interface GeleseneTypisierung {
  /** 0 bis 3 Oberzwecke, der erste ist der Hauptzweck; beleg nennt Wörter und Werte, aus denen er gelesen wurde. */
  zwecke: Array<{ id: string; beleg: string }>;
  ebene?: { id: string; beleg: string };
}

const OBERZWECKE = [
  'einstieg',
  'orientierung',
  'darbietung',
  'erarbeitung',
  'uebung',
  'anwendung',
  'diskurs',
  'kooperation',
  'erfahrung',
  'gestaltung',
  'reflexion',
  'lernstand',
  'organisation'
];

/** Wörter auf gefaltetem Text (klein, a/o/u statt ä/ö/ü, Verneintes entfernt). Nur was die Lernenden tun oder die Form der Arbeit nennt, nicht Themen oder das Tun der Lehrkraft. */
const WORTE: Array<[string, RegExp]> = [
  ['einstieg', /\beinstieg\w*|\baufwarm\w*|\bwarm-?up\b|\bkennenlern\w*|\beisbrecher\w*|\bicebreaker\b|\benergizer\b|\bankommen\b|\bvorwissen\s+aktivier\w*/],
  ['orientierung', /\buberblick\w*|\bvorstrukturier\w*|\badvance\s+organizer\b|\bthema\s+einordnen\b/],
  ['darbietung', /\blehrervortrag\w*|\bvorlesung\w*|\bvormachen\b|\bvorfuhren\b/],
  ['erarbeitung', /\berarbeit\w*|\bneue[nsr]?\s+(?:thema|themas|inhalt\w*|stoff\w*)\b|\beinfuhrung\s+in\b|\bfuhren\s+\w+\s+ein\b/],
  ['uebung', /\buben\b|\bubung\w*|\bwiederhol\w*|\bfestig\w*|\btrainier\w*|\bautomatisier\w*|\b(?:prufungs|klausur)vorbereitung\w*/],
  ['anwendung', /\banwend\w*|\banwendung\w*|\btransfer\w*|\bprobleme?\s+losen\b|\bproblemlos\w*|\bfallarbeit\w*|\bfallstudie\w*|\bfallbeispiel\w*/],
  ['diskurs', /\bdiskuss\w*|\bdiskutier\w*|\bdebatt\w*|\bstreitgesprach\w*|\bargumentier\w*|\bkontrovers\w*/],
  ['kooperation', /\bgruppenarbeit\w*|\bteamarbeit\w*|\bkooperativ\w*|\bzusammenarbeit\w*|\bin\s+(?:klein)?gruppen\b|\bgemeinsam\s+(?:erarbeit|losen|entwickel)\w*/],
  ['erfahrung', /\bexperiment\w*|\brollenspiel\w*|\bplanspiel\w*|\bsimulation\w*|\bexkursion\w*|\berkundung\w*|\bszenisch\w*|\bunterrichtsgang\w*/],
  ['gestaltung', /\bkreativ\w*|\bbrainstorm\w*|\bideen\s+(?:sammeln|finden|entwickeln)\b|\bplakat\w*/],
  [
    'reflexion',
    /\breflexion\w*|\breflektier\w*|\bruckblick\w*|\bselbsteinschatz\w*|\blerntagebuch\w*|\bportfolio\w*|\b(?:feedback|ruckmeldung\w*)\s+(?:\w+\s+)?(?:geben|einholen)\b|\b(?:geben|gibt)\s+(?:sich\s+)?(?:gegenseitig\s+)?(?:\w+\s+)?(?:feedback|ruckmeldung)\b|\bgegenseitig\w*\s+(?:feedback|ruckmeldung)|\bpeer-?feedback\b/
  ],
  [
    'lernstand',
    /\blernstand\w*|\blerndiagnos\w*|\bdiagnostisch\w*|\blern(?:ziel)?kontrolle\w*|\bleistungs(?:nachweis|kontrolle|uberprufung)\w*|\bquiz\b|\b(?:test|klassenarbeit)\s+(?:schreiben|durchfuhren)\b|\b(?:wissen|verstandnis|kenntnisse|lernerfolg)\s+(?:\w+\s+)?(?:abfragen|uberprufen|prufen|feststellen)\b/
  ],
  [
    'organisation',
    /\bwochenplan\w*|\blernplan\w*|\bfreiarbeit\w*|\bstationenlernen\w*|\blernstationen\b|\ban\s+stationen\b|\bstationsarbeit\w*|\blernburo\w*|\blernvertrag\w*|\bwahlaufgabe\w*|\bselbst\w*\s+organisier\w*/
  ]
];

/** „… gestalten“ ist Gestaltung, wenn die Lernenden ein Produkt gestalten, nicht wenn die Lehrkraft die Stunde gestaltet. */
const GESTALTEN = /\b(\w+)\s+gestalten\b/g;
const NICHT_PRODUKT = new Set(['ich', 'wir', 'stunde', 'unterrichtsstunde', 'doppelstunde', 'unterricht', 'ablauf', 'einheit', 'unterrichtseinheit', 'reihe', 'sitzung', 'seminar', 'kurs', 'workshop', 'lernumgebung', 'zu', 'soll', 'will', 'mochte', 'muss']);

/** Lernfunktion → Zwecke (typen32.py, FUNKTION). */
const FUNKTION: Record<string, Record<string, number>> = {
  orientierung: { einstieg: 2, orientierung: 1 },
  erwerb: { erarbeitung: 1, orientierung: 1, darbietung: 1 },
  verstehen: { erarbeitung: 2 },
  konsolidierung: { uebung: 2 },
  anwendung: { anwendung: 2 },
  problemloesen: { anwendung: 2 },
  metakognition: { reflexion: 2 },
  diagnose: { lernstand: 2 }
};

/** Lernhandlung → Zwecke (typen32.py, HANDLUNG). */
const HANDLUNG: Record<string, Record<string, number>> = {
  'act.explore': { erarbeitung: 1 },
  'act.observe': { erfahrung: 1 },
  'act.recall': { uebung: 1 },
  'act.describe': { erarbeitung: 1 },
  'act.predict': { einstieg: 1 },
  'act.explain': { erarbeitung: 1 },
  'act.compare': { erarbeitung: 1 },
  'act.analyse': { erarbeitung: 1 },
  'act.justify': { diskurs: 1 },
  'act.judge': { diskurs: 1 },
  'act.execute_procedure': { uebung: 1 },
  'act.communicate': { uebung: 1, kooperation: 1 },
  'act.perform_movement': { erfahrung: 1, uebung: 1 },
  'act.investigate': { erfahrung: 1, erarbeitung: 1 },
  'act.create': { gestaltung: 2 },
  'act.plan': { organisation: 1, anwendung: 1 },
  'act.monitor_adjust': { reflexion: 1 },
  'act.negotiate': { diskurs: 1, kooperation: 1 },
  'act.present': { gestaltung: 1 },
  'act.read': { orientierung: 1 },
  'act.listen_watch': { darbietung: 2 },
  'act.perform_artistic': { gestaltung: 2 },
  'act.give_feedback': { reflexion: 1, lernstand: 1 },
  'act.ask': { diskurs: 1 }
};
const HANDLUNG_DECKEL = 2;

const MODUL =
  /\b(?:uber|fur|wahrend)\s+(?:das\s+|ein\s+|einen\s+)?(?:ganze\w*\s+)?(?:semester|halbjahr|schuljahr)\b|\bganze\w*\s+(?:semester|halbjahr|schuljahr|modul|kurs)\b|\bonline-?kurs\w*|\bsemesterkurs\w*/;
const EINHEIT =
  /\bunterrichtsreihe\w*|\bunterrichtseinheit\w*|\bunterrichtsvorhaben\b|\bprojektwoche\w*|\bmehrere\w*\s+(?:wochen|stunden|termine|sitzungen)\b|\b(?:uber|fur|wahrend)\s+(?:\d{1,2}|zwei|drei|vier|funf|sechs|sieben|acht)\s+wochen\b/;
const BLOCK = /\bprojekttag\w*|\bstudientag\w*|\bworkshop\w*|\bblockveranstaltung\w*/;
const ABSCHNITT =
  /\beinstieg\w*|\b(?:einstiegs|arbeits|erarbeitungs|ubungs|sicherungs|reflexions|anwendungs|gruppen)phase\b|\bsicherung\w*|\bwarm-?up\b|\bzum\s+(?:beginn|ende|schluss)\b|\bzu\s+beginn\b|\bam\s+(?:anfang|ende|schluss)\b/;
/** Dauer je Termin: die Planungsgröße zählt, nicht die Minuten der einzelnen Stunde. */
const JE_TERMIN = /\b(?:je|pro)\s+(?:stunde|termin|sitzung|einheit|woche)\b/;
/** „4 Stunden“ ohne Zusatz kann Zeit- oder Unterrichtsstunden meinen (Jan noch offen): daraus keine Ebene. */
const MEHRDEUTIGE_STUNDEN = /^\d{1,2}\s*stunden$/;

const ebeneAusDauer = (min: number) =>
  min <= 10 ? 'ebene.aufgabe' : min <= 40 ? 'ebene.phase' : min <= 100 ? 'ebene.stunde' : min <= 360 ? 'ebene.block' : 'ebene.einheit';

/**
 * @param t gefalteter Text ohne Verneintes
 * @param kriterien die gelesenen Kriterien (lernfunktion, handlung, handlung2, zeitMin, termine)
 * @param erkannt die Belege der Kriterien; eine nur semantisch geratene Lernfunktion zählt nicht
 */
export function liesTypisierung(
  t: string,
  kriterien: Record<string, unknown>,
  erkannt: Array<{ feld: string; beleg: string }>
): GeleseneTypisierung {
  const punkte = new Map<string, number>();
  const belege = new Map<string, string[]>();
  const add = (z: string, n: number, beleg: string) => {
    punkte.set(z, (punkte.get(z) ?? 0) + n);
    belege.set(z, [...(belege.get(z) ?? []), beleg]);
  };
  const wortBeleg = new Set<string>();
  for (const [z, re] of WORTE) {
    const m = re.exec(t);
    if (m) {
      add(z, 3, m[0].trim());
      wortBeleg.add(z);
    }
  }
  for (const m of t.matchAll(GESTALTEN)) {
    if (NICHT_PRODUKT.has(m[1])) continue;
    add('gestaltung', 3, m[0].trim());
    wortBeleg.add('gestaltung');
    break;
  }
  // Eine erklärende Lehrkraft (Lernhandlung „Darbietung aufnehmen“) ist ein Beleg wie ein Wort.
  if (kriterien.handlung === 'act.listen_watch' || kriterien.handlung2 === 'act.listen_watch') wortBeleg.add('darbietung');
  const lf = erkannt.find((e) => e.feld === 'lernfunktion');
  if (lf && !lf.beleg.startsWith('semantisch')) {
    for (const f of Array.isArray(kriterien.lernfunktion) ? (kriterien.lernfunktion as string[]) : [])
      for (const [z, n] of Object.entries(FUNKTION[f] ?? {})) add(z, n, `Lernfunktion ${f}`);
  }
  const ausHandlung = new Map<string, number>();
  for (const h of [kriterien.handlung, kriterien.handlung2]) {
    if (typeof h !== 'string') continue;
    for (const [z, n] of Object.entries(HANDLUNG[h] ?? {})) {
      const bisher = ausHandlung.get(z) ?? 0;
      const neu = Math.min(n, HANDLUNG_DECKEL - bisher);
      if (neu > 0) {
        ausHandlung.set(z, bisher + neu);
        add(z, neu, `Lernhandlung ${h}`);
      }
    }
  }
  const zwecke = [...punkte]
    // Ein Zweck braucht ein Wort im Text; Lernfunktion und Lernhandlung stützen nur (sonst liest „Diagnose ADHS“ Lernstand).
    .filter(([z, n]) => n >= 2 && wortBeleg.has(z))
    .sort((a, b) => b[1] - a[1] || OBERZWECKE.indexOf(a[0]) - OBERZWECKE.indexOf(b[0]))
    .slice(0, 3)
    .map(([z]) => ({ id: `zweck.${z}`, beleg: belege.get(z)!.join(', ') }));

  let ebene: GeleseneTypisierung['ebene'];
  const wort = (re: RegExp) => re.exec(t)?.[0].trim();
  const termine = typeof kriterien.termine === 'number' ? kriterien.termine : undefined;
  const zeitBeleg = erkannt.find((e) => e.feld === 'zeitMin')?.beleg ?? '';
  let zeit = typeof kriterien.zeitMin === 'number' && !MEHRDEUTIGE_STUNDEN.test(zeitBeleg) ? kriterien.zeitMin : undefined;
  // Der Leser nimmt die erste Minutenangabe („20 min Einstieg, … 90 Minuten“): für die Ebene zählt die größte.
  if (zeit !== undefined) for (const m of t.matchAll(/\b(\d{1,3})\s*(?:min\b|minuten)/g)) zeit = Math.max(zeit, Number(m[1]));
  const jeTermin = JE_TERMIN.test(t);
  // Eine genannte Dauer bis 100 Minuten (eine Stunde oder weniger) schlägt Themen- und Kalenderwörter.
  if (zeit !== undefined && zeit <= 100 && !jeTermin && !(termine !== undefined && termine >= 2))
    ebene = { id: ebeneAusDauer(zeit), beleg: `${zeit} Minuten` };
  else if (wort(MODUL)) ebene = { id: 'ebene.modul', beleg: wort(MODUL)! };
  else if (wort(EINHEIT)) ebene = { id: 'ebene.einheit', beleg: wort(EINHEIT)! };
  else if (wort(BLOCK)) ebene = { id: 'ebene.block', beleg: wort(BLOCK)! };
  else if (termine !== undefined && termine >= 2) ebene = { id: 'ebene.einheit', beleg: `${termine} Termine` };
  else if (zeit !== undefined && !jeTermin) ebene = { id: ebeneAusDauer(zeit), beleg: `${zeit} Minuten` };
  else if (wort(ABSCHNITT)) ebene = { id: 'ebene.phase', beleg: wort(ABSCHNITT)! };
  return ebene ? { zwecke, ebene } : { zwecke };
}

/** Hinweis zum Gelesenen in der Antwort der Zuordnung. */
export const TYP_LESEN_HINWEIS =
  'Einsatzzweck und Handlungsebene aus dem Text, für Filter und Hinweise. Die Typisierung der Methoden ist ein Vorschlag einer KI, ungeprüft; sie ändert die Rangfolge der Vorschläge nicht.';
