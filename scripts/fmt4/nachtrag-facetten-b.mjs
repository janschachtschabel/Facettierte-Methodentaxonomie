/**
 * Teil B des Facetten-Nachtrags (Kodierrunde 2026-12-10, freigegeben von Jan): nur Methoden ohne aktiven Wert.
 *
 * - differentiation.mode und feedback.timing: einzeln aus Kurzbeschreibung und Durchführung kodiert (Tabellen unten).
 * - feedback.level und feedback.information: nur, wo der Text die Ebene bzw. den Gehalt nennt (Wortmuster unten);
 *   sonst bleibt die Facette leer.
 * - assessment.norm: kriterial ist der Normalfall; individuell bei Lernfortschritt gegenüber früher, sozial bei
 *   Wettbewerb und Rangfolge.
 */
const BEGR = 'Nachtrag Teil B (Kodierrunde 2026-12-10, Datenvorschlag docs/datenpflege/2026-12-10-facetten-datenvorschlag.md)';

/** differentiation.mode: Standard uniform (gleiches Angebot, keine vorab zugeteilten Varianten genannt). */
const DIFF = {
  'cognitive-apprenticeship': [['mikro'], 'Coaching, Scaffolding und Fading passen die Unterstützung laufend an'],
  'gradual-release': [['mikro'], 'Verantwortung wird schrittweise übergeben, Unterstützung nach Bedarf zurückgenommen'],
  'mastery-learning-bloom': [['makro'], 'nach dem Diagnosetest Korrektiv- oder Vertiefungsschleifen je Lernstand'],
  'station-rotation-blended': [['makro', 'mikro'], 'leistungshomogene Teams mit bedarfsgerechter Instruktion; adaptives digitales Üben']
};
const DIFF_UNIFORM =
  'aesthetische-forschung autogrammjagd black-box-experiment buddy-book case-based-learning e-portfolio-kurs eduscrum fragenzirkel freie-internetrecherche freies-stoebern-leseecke freinet-druckerei freispiel-primar gestaltungsaufgabe-gruppen godly-play heimexperiment juniorfirma-schuelerfirma kooperatives-skript kreatives-schreiben laborfuehrerschein lernpodcast-hoeren lernprodukt-galerie makerspace-tueftelwerkstatt mathekonferenz messreihe-auswertung microlearning-spaced modellbildung numbered-heads-together pair-programming rosenshine-daily-review schreibkonferenz schuelerlabor-frei siebensprung-pbl simulation-globale switch-rollentausch team-based-learning unangeleitete-gruppenarbeit versuchsplanung versuchsprotokoll votum-ei woerterwiese zickzack-dialog'.split(' ');

/** feedback.timing: unmittelbar = in derselben Arbeitssituation; verzögert = nach Abgabe, Meilenstein oder Tagen. */
const TIMING_U =
  'analogiebildung argumentationsmap buddy-book case-based-learning digitale-messwerterfassung dilemmadiskussion experiment fallstudie flipped fragenzirkel freiarbeit fuenf-e-zyklus fuenf-finger-feedback gruppenpuzzle kanban-lernboard karikatur-bildanalyse klassen-glossar kompetenzraster-checkliste kooperatives-skript kriteriengeleitete-beobachtung kugellager lernbuero lernprodukt-galerie mastery-learning-bloom messreihe-auswertung mind-mapping modellbildung partnerpuzzle pecha-kucha quellenkritik-faktencheck reflexionsprompt schreibkonferenz schuelercoaching schuelerlabor-frei sechs-denkhuete simulation-globale sketchnotes sos-modell sq3r-lesemethode station-rotation-blended stationenlernen stop-motion-erklaerfilm strukturierte-kontroverse swot-analyse szenario-technik text-exzerpieren unangeleitete-gruppenarbeit versuchsplanung walt-disney-methode werkstattunterricht wirbelgruppe'.split(' ');
const TIMING_V = 'freiday-genius-hour juniorfirma-schuelerfirma kwl-methode lerntagebuch podcast-produktion siebensprung-pbl'.split(' ');
const TIMING_BEIDE = 'eduscrum projektmethode'.split(' ');
/** Bewusst leer: keine Rückmeldung als Teil der Methode (rezeptiv, Pause, Kontrastbaustein). */
const TIMING_LEER = 'bewegungspause stilleuebung freie-internetrecherche vorlesen-lesung tafelabschrift-abschreiben exkursionsfuehrung-rezeptiv'.split(' ');

const LEVEL = [
  ['selbstregulationsebene', /Lernplanung|Lernprozess|Selbsteinsch|Ich-kann|Wochenziel|Lernstand|eigenes Lernen|Lernziele? (setzen|festlegen)/i],
  ['prozessebene', /Lösungsweg|[Ss]trategie|Denkprozess|laut denk|\bProzess auswerten/],
  ['aufgabenebene', /korrigier|Lösung(en)? (vergleich|prüf|kontroll)|selbst kontrollieren|Selbstkontrolle|Selbsttest|Diagnose-?Test|richtige[n]? Lösung|Ergebnisse (prüfen|kontrollieren)/i]
];
/** Informationsgehalt nur, wenn der Text die Rückmeldung selbst beschreibt (nicht, was Lernende tun). */
const INFO = [
  ['fb-kcr', /Lösung(en|sblatt|sbogen|skarte)? (vergleich|abgleich)|Musterlösung|Lösungsblatt|Lösungskarte|Lösungsschlüssel|[Mm]it Lösung/],
  ['fb-elaboriert', /(Feedback|Rückmeldung)[^/]{0,60}(Hinweis|Tipp|Verbesser|Stärken|Kriterien|kriterien|nächste)|Feedback-?Karte|kriteriengeleitete[snr]? (Peer-)?(Feedback|Rückmeld)|berät|Beratung|Coaching|Verbesserungsvorschl|Zwei Sterne/],
  ['fb-kr', /richtig oder falsch|richtig\/falsch|Ja\/Nein/i]
];

const text = (p) => [p.beschreibung?.kurz, ...(p.beschreibung?.durchfuehrung ?? []), p.beschreibung?.hinweis].filter(Boolean).join(' / ');
const hat = (p, f) => p.aussagen.some((a) => a.facette === f && a.stand === 'aktiv');

export function teilB(profil) {
  const out = [];
  const add = (kennung, facette, werte, grund) => out.push({ kennung, facette, hinzufuegen: werte, begruendung: `${BEGR}: ${grund}` });
  const fs = globalThis.process.getBuiltinModule('node:fs');
  const path = globalThis.process.getBuiltinModule('node:path');
  const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', 'data', 'fmt4', 'methoden');
  const alle = fs.readdirSync(dir).map((f) => f.replace(/\.json$/, '')).sort();

  for (const kennung of alle) {
    const p = profil(kennung);
    if (p.eintragsart === 'hilfe') continue;
    const t = text(p);
    if (!hat(p, 'differentiation.mode')) {
      if (DIFF[kennung]) add(kennung, 'differentiation.mode', DIFF[kennung][0], DIFF[kennung][1]);
      else if (DIFF_UNIFORM.includes(kennung)) add(kennung, 'differentiation.mode', ['uniform'], 'gleiches Angebot für alle; keine vorab zugeteilten Varianten genannt');
      else throw new Error(`differentiation.mode für ${kennung} nicht kodiert`);
    }
    if (!hat(p, 'feedback.timing')) {
      if (TIMING_U.includes(kennung)) add(kennung, 'feedback.timing', ['unmittelbar'], 'Rückmeldung in derselben Arbeitssituation');
      else if (TIMING_V.includes(kennung)) add(kennung, 'feedback.timing', ['verzoegert'], 'Rückmeldung nach Abgabe, Meilenstein oder am Ende der Einheit');
      else if (TIMING_BEIDE.includes(kennung)) add(kennung, 'feedback.timing', ['unmittelbar', 'verzoegert'], 'laufende Abstimmung im Ablauf und Auswertung am Ende');
      else if (!TIMING_LEER.includes(kennung)) throw new Error(`feedback.timing für ${kennung} nicht kodiert`);
    }
    if (hat(p, 'feedback.source')) {
      if (!hat(p, 'feedback.level')) {
        const w = LEVEL.filter(([, re]) => re.test(t));
        if (w.length) add(kennung, 'feedback.level', w.map(([c]) => c), `Text nennt ${w.map(([, re]) => `„${t.match(re)[0]}“`).join(', ')}`);
      }
      if (!hat(p, 'feedback.information')) {
        const w = INFO.filter(([, re]) => re.test(t)).slice(0, 1);
        if (w.length) add(kennung, 'feedback.information', w.map(([c]) => c), `Text nennt „${t.match(w[0][1])[0]}“`);
      }
    }
    if (hat(p, 'assessment.function') && !hat(p, 'assessment.norm')) {
      if (/Lernfortschritt|Lernzuwachs|frühere|Entwicklung über|Vorher-Nachher|eigene[nr]? Fortschritt/i.test(t)) add(kennung, 'assessment.norm', ['bn-individuell'], 'Vergleich mit dem eigenen früheren Stand');
      else if (/Wettbewerb|Rangliste|(Team|Gruppe|wer) gewinnt|gewinnt, wer|Sieger|Punkte(stand)? gegen/i.test(t)) add(kennung, 'assessment.norm', ['bn-sozial'], 'Vergleich in Wettbewerb oder Rangfolge');
      else add(kennung, 'assessment.norm', ['bn-kriterial'], 'Normalfall: Vergleich mit einem sachlichen Kriterium');
    }
  }
  return out;
}
