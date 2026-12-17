import type { Qualitaetsfall } from './faelle.js';

/**
 * Fifth test series: the 56 scenarios of the scenario test of 2026-11-27 (docs/qualitaet/2026-11-27-szenariotest.md),
 * ids and texts verbatim from scripts/szenariotest/szenarien.mts. Structured scenarios carry their fields in `anfrage`
 * (the scenario's `fach` as `fachbereich`; subgroups are a server matter and are tested in
 * apps/server/test/szenariotest.test.ts).
 * Expectations come from the report and from the acceptance of the plan docs/superpowers/plans/2026-11-27-szenariotest-befunde.md.
 * A check that a later task fixes carries `bekannt` naming that task ("wartet auf Q3", "wartet auf QD2"); the task
 * removes it. Not part of the baseline file (ausgang.json).
 */
/** Data gap: no written check of 20 to 40 minutes (multiple-choice-test carries no schriftbedarf; klassenarbeit-summativ starts at 45 min). */
const QD2_PRUEFUNG = 'wartet auf QD2: keine schriftliche Prüfmethode von 20 bis 40 Minuten im Katalog';
const Q3 = 'wartet auf Q3';
const Q4 = 'wartet auf Q4';
const Q6 = 'wartet auf Q6';
const QD2 = 'wartet auf QD2';
const QM = 'wartet auf Methodenzuordnung: psychomotorische Methode (Vormachen, Teil-Ganz-Üben) in einer Kommunikations- oder IT-Übung';
/** A 20-minute frame asked as a whole sequence: the concept chain's minimum lengths need 30 minutes (Zielart aus den Zielen, 2026-12-11). */
const ZEIT20 = 'Ablauf in 20 min: Mindestdauern der Kette ergeben 30 min';

export const REIHE5: Qualitaetsfall[] = [
  // Grundschule
  {
    id: 'gs1-mathe-zerlegen-20',
    text: 'Klasse 1 Mathe, Zahlen bis 10 zerlegen mit Plättchen, 20 Minuten, 22 Kinder, Klassenraum',
    // Q3 asks for the plan (modus ablauf); that /match plans on its own is Q6 (server test).
    anfrage: { modus: 'ablauf' },
    erwartet: { ketteNicht: 'kooperatives-lernen', angenommen: ['zielart'], themaNicht: ['Klassenraum'] },
    bekannt: { zeit: ZEIT20 }
  },
  {
    id: 'gs1-deutsch-anlaute-ohneschrift',
    text: 'Anlaute hören und unterscheiden',
    anfrage: { fachbereich: 'sprachen', bildungsstufe: 'primar', zeitMin: 45, gruppe: 24, raum: 'klassenraum', ohneSchrift: ['lesen', 'schreiben'], zielart: 'prozeduren' },
    erwartet: { kette: 'prozedur', ohneSchriftbedarf: ['liest', 'schreibt'] }
  },
  {
    id: 'gs3-sachunterricht-draussen',
    text: 'Sachunterricht Klasse 3, Bäume auf dem Schulhof an Blättern bestimmen, draußen, 45 Minuten, 25 Kinder',
    erwartet: { kriterien: { raum: 'draussen', zielart: 'prozeduren' } }
  },
  {
    id: 'gs4-englisch-wortschatz-10',
    text: 'Englisch Klasse 4, Wortschatz Tiere wiederholen, 10 Minuten, 26 Kinder',
    erwartet: { modus: 'phase' }
  },
  {
    id: 'gs2-sport-werfen',
    text: 'Sport Klasse 2, Werfen und Fangen mit dem Ball, Turnhalle, 45 Minuten, 24 Kinder',
    erwartet: {
      kette: 'fertigkeit-bewegung',
      praxis: true,
      regeln: ['sicherheitshinweis'],
      regelnNicht: ['problemloesen-vor-instruktion-primar'],
      hinweisNicht: ['RiSU']
    },
    bekannt: { hinweis: Q4 }
  },
  {
    id: 'gs4-musik-bodypercussion',
    text: 'Musik Klasse 4: Rhythmus mit Bodypercussion einüben, 45 Minuten, Musikraum, 25 Kinder',
    erwartet: { kette: 'fertigkeit-bewegung', regelnNicht: ['sicherheitshinweis', 'problemloesen-vor-instruktion-primar'] },
    bekannt: { regelNicht: Q4 }
  },
  {
    id: 'gs3-kunst-drucken-90',
    text: 'Kartoffeldruck: Muster gestalten',
    anfrage: { fachbereich: 'aesthetik', bildungsstufe: 'primar', zeitMin: 90, gruppe: 23, raum: 'werkraum', zielart: 'gestalten', nachweis: 'produkt' },
    erwartet: { kette: 'produktion', nachweisform: 'produkt', regeln: ['sicherheitshinweis'], regelnNicht: ['problemloesen-vor-instruktion-primar'] }
  },
  {
    id: 'gs2-religion-samariter',
    text: 'Religion Klasse 2, die Geschichte vom barmherzigen Samariter im Erzählkreis, 45 Minuten, 21 Kinder',
    erwartet: { kriterien: { fachbereich: 'gesellschaft' }, thema: 'Geschichte vom barmherzigen Samariter' }
  },
  {
    id: 'gs4-mathe-teilgruppen',
    text: 'Schriftliche Multiplikation üben',
    anfrage: { fachbereich: 'mathe-informatik', bildungsstufe: 'primar', zeitMin: 45, gruppe: 26, raum: 'klassenraum', zielart: 'prozeduren' },
    erwartet: { kette: 'prozedur' }
  },
  // Sek I
  {
    id: 's1-mathe-linfkt-einstieg',
    text: 'Einstieg in lineare Funktionen, Klasse 8, 45 Minuten, 28 Schüler, Klassenraum, nur Tafel vorhanden',
    erwartet: {},
    bekannt: { modus: Q6 }
  },
  {
    id: 's1-deutsch-sachtext-gruppen',
    text: 'Sachtexte erschließen: Schlüsselwörter markieren und zusammenfassen',
    anfrage: { fachbereich: 'sprachen', bildungsstufe: 'sek1', zeitMin: 45, gruppe: 27, raum: 'klassenraum', zielart: 'prozeduren' },
    erwartet: { kette: 'prozedur' }
  },
  {
    id: 's1-englisch-rollenspiel',
    text: 'Englisch Klasse 7, Sprechen üben: At the restaurant, Rollenspiel, 45 Minuten, 30 Schüler',
    erwartet: { kette: 'produktion', enthaelt: 'rollenspiel' }
  },
  {
    id: 's1-bio-mikroskop-90',
    text: 'Biologie Klasse 6, Mikroskopieren von Zwiebelzellen, Biologie-Fachraum, 90 Minuten, 28 Schüler',
    erwartet: { kriterien: { raum: 'fachraum-nawi' }, pflichtNichtFehlt: ['raum'], regeln: ['sicherheitshinweis'] }
  },
  {
    id: 's1-chemie-verbrennung',
    text: 'Verbrennung von Metallen: Schülerversuch mit Eisenwolle',
    anfrage: { fachbereich: 'nawi-technik', bildungsstufe: 'sek1', zeitMin: 45, gruppe: 24, raum: 'fachraum-nawi', zielart: 'konzepte' },
    erwartet: { kriterien: { ansatz: ['forschend'] }, enthaelt: 'experiment' },
    bekannt: { enthaelt: QD2 }
  },
  {
    id: 's1-physik-stromkreis-problem',
    text: 'Physik Klasse 7 Stromkreise: Warum leuchtet die Lampe nicht? Fehlersuche als Problemlöseaufgabe, 45 Minuten, 26 Schüler, Physikraum',
    erwartet: { kette: 'problemloesen', regeln: ['sicherheitshinweis'] }
  },
  {
    id: 's1-geschichte-karikatur',
    text: 'Geschichte Klasse 9, Weimarer Republik, Quellenarbeit mit Karikaturen, 45 Minuten, 25 Schüler',
    erwartet: { kette: 'quellenarbeit', enthaelt: 'karikatur-bildanalyse' },
    bekannt: { enthaelt: QD2 }
  },
  {
    id: 's1-politik-wahlalter-urteil',
    text: 'Soll das Wahlalter auf 16 gesenkt werden?',
    anfrage: { fachbereich: 'gesellschaft', bildungsstufe: 'sek1', zeitMin: 90, gruppe: 28, raum: 'klassenraum', zielart: 'urteilen', nachweis: 'muendlich' },
    // Q3: the stated proof „mündlich“ is checked also without a check step (unless a method of the plan yields it).
    erwartet: { kette: 'urteilsbildung', regeln: ['nachweis-passt-zum-ziel'] },
    bekannt: { regel: Q3 }
  },
  {
    id: 's1-ethik-luegen-diskussion',
    text: 'Ethik Klasse 8, Diskussion: Darf man lügen? 45 Minuten, 22 Schüler, Klassenraum',
    erwartet: { kette: 'urteilsbildung', kriterien: { ansatz: ['diskurs'] }, regelnNicht: ['sicherheitshinweis'] }
  },
  {
    id: 's1-kunst-linolschnitt',
    text: 'Kunst Klasse 7 Linolschnitt: eigenes Motiv schneiden und drucken, Doppelstunde 90 Minuten, Kunstraum, 26 Schüler',
    erwartet: {
      kette: 'produktion',
      regeln: ['sicherheitshinweis'],
      hinweisNicht: ['Positionslinie', 'Klassenspaziergang'],
      nicht: ['differenzielles-lernen']
    },
    // Gelöst mit der Fachbindung (Test 300, 2026-12-05): Differenzielles Lernen ist im Bereich Ästhetik ans
    // Darstellende Spiel gebunden. FMT 4.1: kein Hinweis auf Positionslinie oder Klassenspaziergang mehr (vorher: wartet auf Q4).
  },
  {
    id: 's1-musik-songwriting-tablets',
    text: 'Musik Klasse 9, Songwriting mit Tablets (GarageBand), 90 Minuten, 24 Schüler',
    // „Songwriting“ is read as goal kind gestalten, which leads to produktion and away from the guessed chain (Q3).
    erwartet: { kette: 'produktion', ketteNicht: 'kooperatives-lernen' }
  },
  {
    id: 's1-sport-ausdauer-draussen',
    text: 'Ausdauerlauf: 20 Minuten durchlaufen lernen',
    anfrage: { fachbereich: 'sport', bildungsstufe: 'sek1', zeitMin: 45, gruppe: 28, raum: 'draussen', zielart: 'kondition' },
    erwartet: { kette: 'kondition-training', praxis: true, regeln: ['sicherheitshinweis'], hinweisNicht: ['RiSU'] },
    bekannt: { hinweis: Q4 }
  },
  {
    id: 's1-sport-bodenturnen-90',
    text: 'Sport Klasse 7 Bodenturnen: Rolle vorwärts und Handstand, Turnhalle, 90 Minuten, 26 Schüler',
    erwartet: { kette: 'fertigkeit-bewegung', praxis: true, regeln: ['sicherheitshinweis'], hinweisNicht: ['RiSU'] },
    bekannt: { hinweis: Q4 }
  },
  {
    id: 's1-informatik-scratch',
    text: 'Informatik Klasse 8, Schleifen in Scratch programmieren, Computerraum, 45 Minuten, 24 Schüler',
    // Gold-Satz (evaluation/kettenfix): Scratch-Einstiege eher Prozedur, Produktion bleibt akzeptabel.
    erwartet: { kette: ['produktion', 'prozedur'] }
  },
  {
    id: 's1-informatik-unplugged',
    text: 'Sortieralgorithmen verstehen (Bubblesort) ohne Computer',
    anfrage: { fachbereich: 'mathe-informatik', bildungsstufe: 'sek1', zeitMin: 45, gruppe: 25, raum: 'klassenraum', ohneInternet: true, maxTechnik: 't-keine', zielart: 'konzepte' },
    erwartet: { kette: 'konzeptaufbau' }
  },
  {
    id: 's1-wirtschaft-budget',
    text: 'Wirtschaft Klasse 9: Taschengeld und Budgetplanung, 45 Minuten',
    erwartet: { pflichtFehlt: ['anzahl', 'raum'] }
  },
  {
    id: 's1-mathe-bruch-test',
    text: 'Mathe Klasse 6 Bruchrechnen, schriftlicher Test mit Note, 45 Minuten, 27 Schüler',
    // The graded test is the lesson: the check step gets the main share of the time (Q2) and must use a written check.
    erwartet: { kriterien: { nachweis: 'schriftlich', bewertet: true }, leistungskontrolle: true, pruefschritt: { anteil: 0.5, nachweis: 'schriftlich' } }
    // FMT 4.0: Der Prüfschritt besteht inzwischen; die frühere Markierung „bekannt“ (QD2_PRUEFUNG) entfällt.
  },
  {
    id: 's1-mathe-pythagoras-gruppen',
    text: 'Satz des Pythagoras: Übungsstunde mit Anwendungsaufgaben',
    anfrage: { fachbereich: 'mathe-informatik', bildungsstufe: 'sek1', zeitMin: 45, gruppe: 29, raum: 'klassenraum', zielart: 'prozeduren' },
    erwartet: { kette: 'prozedur' }
  },
  {
    id: 's1-franz-vokabeln-10',
    text: '10 Minuten Wiederholung der Französisch-Vokabeln der letzten Lektion, Klasse 8, 27 Schüler',
    erwartet: { modus: 'phase' }
  },
  {
    id: 's1-erdkunde-distanz',
    text: 'Erdkunde Klasse 7 Plattentektonik im Distanzunterricht per Videokonferenz, 45 Minuten, 26 Schüler',
    erwartet: { kriterien: { raum: 'digital' } }
  },
  // Sek II
  {
    id: 's2-deutsch-gedicht-90',
    text: 'Deutsch Q1 Gedichtinterpretation Expressionismus (Heym, Der Gott der Stadt), 90 Minuten, 20 Schüler',
    erwartet: { nicht: ['lautleseverfahren'] }
  },
  {
    id: 's2-mathe-kurvendiskussion',
    text: 'Kurvendiskussion ganzrationaler Funktionen üben',
    anfrage: { fachbereich: 'mathe-informatik', bildungsstufe: 'sek2', zeitMin: 90, gruppe: 18, raum: 'klassenraum', zielart: 'prozeduren', vorwissen: 'mittel' },
    erwartet: { kette: 'prozedur', nichtKriterien: { ansatz: ['diskurs'] } }
  },
  {
    id: 's2-bio-genetik-digital',
    text: 'Proteinbiosynthese: Transkription und Translation',
    anfrage: { fachbereich: 'nawi-technik', bildungsstufe: 'sek2', zeitMin: 45, gruppe: 22, raum: 'digital', raumzeit: ['distanz', 'synchron'], zielart: 'konzepte' },
    erwartet: { kette: 'konzeptaufbau' }
  },
  {
    id: 's2-geschichte-projekttag',
    text: 'Projekttag Geschichte Oberstufe: Alltag in der DDR, Zeitzeugeninterviews vorbereiten und auswerten, 20 Schüler',
    // The project owner dropped the ruling „Projekttag = 270 min“ (2026-11-27): no time is read, the time stays missing.
    // FMT 2.1 (Paket 3) asks back for the time instead of assuming one; that target is not tested here yet.
    erwartet: { pflichtFehlt: ['zeit'] }
  },
  {
    id: 's2-philo-kant-urteil',
    text: 'Kants kategorischer Imperativ an einem Dilemma prüfen',
    anfrage: { fachbereich: 'gesellschaft', bildungsstufe: 'sek2', zeitMin: 45, gruppe: 16, raum: 'klassenraum', zielart: 'urteilen' },
    // No learning function may be read from „prüfen“ (undefined: the field stays empty).
    erwartet: { kette: 'urteilsbildung', kriterien: { lernfunktion: undefined } }
  },
  {
    id: 's2-chemie-fakten-20',
    text: 'Chemie Oberstufe: funktionelle Gruppen der organischen Chemie auswendig können, 20 Minuten Wiederholung, 19 Schüler',
    erwartet: { thema: /^funktionelle Gruppen der organischen Chemie auswendig können$/ }
  },
  // Berufsschule und Betrieb
  {
    id: 'bs-pflege-transfer',
    text: 'Pflegeausbildung 2. Lehrjahr, Lernfeld Mobilisation: Transfer vom Bett in den Rollstuhl üben, Skills Lab, 90 Minuten, 16 Auszubildende',
    erwartet: { kette: 'vollstaendige-handlung', thema: '2. Lehrjahr' }
  },
  {
    id: 'bs-kfz-bremsen',
    text: 'Berufsschule Kfz-Mechatroniker: Bremsbeläge an der Scheibenbremse wechseln, Werkstatt, 90 Minuten, 12 Azubis',
    erwartet: { kette: 'vollstaendige-handlung', angenommen: ['zielart'], regeln: ['sicherheitshinweis'] }
  },
  {
    id: 'bs-einzelhandel-reklamation',
    text: 'Berufsschule Einzelhandel: Reklamationsgespräch führen, Rollenspiel, 45 Minuten, 24 Azubis',
    erwartet: { enthaelt: 'rollenspiel', angenommenWert: { zielart: 'gestalten' }, regelnNicht: ['sicherheitshinweis'] },
    bekannt: { pflichtangaben: Q3, regelNicht: QM }
  },
  {
    id: 'bs-gastro-saucen',
    text: 'Köche 1. Lehrjahr: Grundsaucen herstellen (Lernfeld 2)',
    anfrage: { bildungsstufe: 'berufsbildung', zeitMin: 180, gruppe: 14, raum: 'lehrkueche', zielart: 'handlung', nachweis: 'praktisch', einheit: 'Lernfeld 2' },
    erwartet: {
      kette: 'vollstaendige-handlung',
      planungsprofil: 'berufsschule',
      regeln: ['sicherheitshinweis'],
      hinweisNicht: ['Positionslinie', 'Klassenspaziergang'],
      thema: '1. Lehrjahr'
    }
    // FMT 4.1 (Freigaben 2026-12-08): der Hinweis besteht jetzt, der Marker „wartet auf Q4“ ist entfernt.
  },
  {
    id: 'bs-it-netzwerk-ohneinternet',
    text: 'Fachinformatiker Berufsschule: Netzwerk-Fehlersuche und Subnetting, Computerraum ohne Internet, 90 Minuten, 20 Azubis',
    erwartet: { kriterien: { ohneInternet: true }, regelnNicht: ['sicherheitshinweis'] },
    // Kettenfix 2026-12-16: die vollständige Handlung füllt den Übungsschritt mit teil-ganz-ueben (psychomotorisch), das
    // löst den Hinweis aus. Gehört zur Methodenzuordnung (Bewegungsmethode in einer IT-Übung).
    bekannt: { regelNicht: QM }
    // FMT 4.1: der Computerraum ohne Experiment bekommt keinen Sicherheitshinweis mehr (vorher: wartet auf Q4).
  },
  {
    id: 'betrieb-kasse-unterweisung',
    text: 'Unterweisung im Betrieb: Auszubildende lernen die Kassenabrechnung am Tagesende, 20 Minuten, 4 Azubis',
    // Q3 asks for the plan (modus ablauf); that /match plans on its own is Q6 (server test).
    anfrage: { modus: 'ablauf' },
    erwartet: { planungsprofil: 'betrieb', nicht: ['gebundene-musik-rhythmus'], pflichtFehlt: ['ziel'], enthaelt: 'vier-stufen-methode' },
    bekannt: { enthaelt: QD2, zeit: ZEIT20 }
  },
  {
    id: 'bs-wirtschaft-pruefungsvorb',
    text: 'Berufsschule Industriekaufleute: Deckungsbeitragsrechnung, Prüfungsvorbereitung für die Abschlussprüfung, 90 Minuten, 22 Azubis',
    // Read as an exam preparation in the classroom, no safety note is given (Q4 still checks the rule itself).
    erwartet: { kette: 'prozedur', regelnNicht: ['sicherheitshinweis'] }
  },
  // Hochschule
  {
    id: 'hs-vorlesung-statistik-250',
    text: 'Vorlesung Statistik I, Hörsaal, 250 Studierende, 90 Minuten, Hypothesentests einführen',
    // Test 300 (2026-12-05): the lecture takes 20 minutes at most now, the plan has no passive stretch over 20 minutes.
    erwartet: { kriterien: { raum: 'hoersaal' }, hinweisNicht: ['Mehr als 20 Minuten am Stück'], themaNicht: ['Hörsaal'] }
  },
  {
    id: 'hs-seminar-soziologie-12',
    text: 'Seminar Soziologie im Master, 12 Studierende, Textdiskussion zu Bourdieus Habitusbegriff, 90 Minuten',
    erwartet: { pflichtNichtFehlt: ['fach-und-thema'], kriterien: { fachbereich: 'gesellschaft' } }
  },
  {
    id: 'hs-bwl-fallstudie-online',
    text: 'Marketing-Fallstudie: Markteintritt eines Start-ups',
    anfrage: { fachbereich: 'gesellschaft', bildungsstufe: 'hochschule', zeitMin: 90, gruppe: 40, raum: 'digital', raumzeit: ['distanz', 'synchron'], zielart: 'problemloesen' },
    erwartet: {
      kette: 'problemloesen',
      hinweis: [{ muster: /unvollständig.*„Lösungsversuche“.*höchstens 35 Personen/s, erster: true }],
      hinweisNicht: ['loesungsversuche']
    },
    bekannt: { gueltig: QD2 }
  },
  {
    id: 'hs-labor-titration',
    text: 'Laborpraktikum Chemie im 1. Semester: Säure-Base-Titration, 180 Minuten, 16 Studierende, Labor',
    erwartet: { regeln: ['sicherheitshinweis'], hinweisNicht: ['Positionslinie', 'Klassenspaziergang'], nicht: ['jenaplan-kreis'], thema: '1. Semester' }
    // Test 300 (2026-12-05): Klassenspaziergang ist in der Hochschule als ungeeignet markiert (vorher: wartet auf Q4).
  },
  // Erwachsenenbildung
  {
    id: 'vhs-alpha-einkaufen',
    text: 'Alphabetisierungskurs: Einkaufen, Preise verstehen und vergleichen',
    anfrage: { bildungsstufe: 'erwachsenenbildung', zeitMin: 90, gruppe: 8, raum: 'klassenraum', ohneSchrift: ['lesen', 'schreiben'] },
    // No subject recognised: the gap stays and the answer says how it planned (feld fach).
    erwartet: { ohneSchriftbedarf: ['liest', 'schreibt'], pflichtFehlt: ['fach-und-thema'], angenommen: ['fach'] }
  },
  {
    id: 'vhs-spanisch-a1',
    text: 'VHS Spanisch A1 Abendkurs, sich vorstellen und begrüßen, 90 Minuten, 10 Teilnehmende',
    erwartet: {}
  },
  {
    id: 'vhs-excel-4',
    text: 'VHS-Kurs Excel Grundlagen: Formeln und Funktionen, Computerraum, 4 Teilnehmer, 90 Minuten',
    erwartet: { kriterien: { fachbereich: 'mathe-informatik' }, kette: 'prozedur' }
  },
  {
    id: 'verein-rueckenfit-60',
    text: 'Rückenfit-Kurs für Erwachsene im Sportverein, Kräftigung der Rumpfmuskulatur, 60 Minuten, Turnhalle, 15 Teilnehmende',
    erwartet: { kriterien: { fachbereich: 'sport' }, kette: 'kondition-training' }
  },
  {
    id: 'integrationskurs-a2-arzt',
    text: 'Integrationskurs: einen Arzttermin telefonisch vereinbaren',
    anfrage: { fachbereich: 'sprachen', bildungsstufe: 'erwachsenenbildung', zeitMin: 90, gruppe: 18, raum: 'klassenraum', sprachniveau: 'a2', zielart: 'prozeduren', nachweis: 'muendlich' },
    // The language-level warning stands once in the notes (rule message), not again as a check message.
    // Test 300 (2026-12-05): two methods of the plan carry the warning now; each stands once.
    erwartet: { kette: 'prozedur', hinweis: [{ muster: 'Tandem-Sprachlernen verlangt Lesen oder Schreiben', anzahl: 1 }] }
  },
  // Vage und lückenhaft
  {
    id: 'vage-morgen',
    text: 'Ich brauche was für morgen',
    // The core offers one phase without any frame (/plan still plans and says so, Q6). No learning function may be read
    // from the sentence (undefined: the field stays empty).
    erwartet: { modus: 'phase', kriterien: { lernfunktion: undefined }, pflichtFehlt: ['ziel', 'fach-und-thema', 'bildungsstufe', 'anzahl', 'raum', 'zeit'] }
  },
  {
    id: 'vage-klimawandel',
    text: 'Irgendwas Aktivierendes zum Thema Klimawandel',
    // The core offers one phase without any frame (/plan still plans and says so, Q6).
    erwartet: { modus: 'phase', pflichtFehlt: ['ziel'], angenommen: ['fach'], angenommenWert: { fach: 'Geografie' } }
  },
  {
    id: 'luecke-mathe-45',
    text: 'Mathe 45 Minuten',
    erwartet: { pflichtFehlt: ['ziel', 'fach-und-thema', 'bildungsstufe', 'anzahl', 'raum'] }
  },
  {
    id: 'luecke-nur-zielart',
    text: 'Bruchrechnung',
    anfrage: { zielart: 'prozeduren' },
    erwartet: { kette: 'prozedur', pflichtFehlt: ['bildungsstufe', 'anzahl', 'raum', 'zeit'] }
  },
  {
    id: 'luecke-sport-ohne-raum',
    text: 'Sport Klasse 5 Basketball Korbleger lernen, 45 Minuten',
    erwartet: {
      kette: 'fertigkeit-bewegung',
      praxis: true,
      pflichtFehlt: ['anzahl', 'raum'],
      angenommen: ['raum'],
      regeln: ['sicherheitshinweis'],
      hinweisNicht: ['RiSU']
    },
    bekannt: { hinweis: Q4 }
  }
];
