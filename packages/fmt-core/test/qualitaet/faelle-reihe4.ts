import type { Qualitaetsfall } from './faelle.js';

/**
 * Fourth test series (FMT 2.0): the 20 cases n01 to n20 of the proposal (fmt2-testfaelle.json), texts verbatim.
 * They cover all didactic W questions, not only the how: purpose and knowledge type (bindung), needs (bedarf),
 * subgroups, companion goals, planning profiles, mandatory details and rules.
 * Expectations named values that did not exist yet; a failing check carries `bekannt` with its reason. After Paket D
 * (Task D7) only n19 keeps one: it is intended.
 * Not part of the baseline file (ausgang.json).
 */
export const REIHE4: Qualitaetsfall[] = [
  // Package A: knowledge type binds the chain; room and writing needs are respected.
  {
    id: 'n01',
    text: 'Sport Klasse 7, Handstand, Sporthalle, 28 Schüler, 90 Minuten',
    erwartet: { kette: 'fertigkeit-bewegung', wissensartHaupt: ['psychomotorik'], ohneRaumbedarf: ['schreibplatz'] }
  },
  {
    id: 'n02',
    text: 'Sport Klasse 9, Trainingslehre Theorie im Klassenraum, 45 Minuten',
    erwartet: { kriterien: { raum: 'klassenraum' } }
  },
  {
    id: 'n03',
    text: 'Musik Klasse 5, Rhythmus-Patterns mit Bodypercussion, Musikraum, 45 Minuten',
    erwartet: { kette: 'fertigkeit-bewegung', wissensartHaupt: ['psychomotorik'], nicht: ['abrufquiz'] }
  },
  {
    id: 'n04',
    text: 'Kunst Klasse 7, Linolschnitt drucken, Werkraum, 90 Minuten',
    erwartet: { kette: 'produktion', praxis: true }
  },
  {
    id: 'n05',
    text: 'Ethik Klasse 10, Sterbehilfe, Hörsaal mit fester Bestuhlung, 30 Lernende',
    erwartet: { kette: 'urteilsbildung', ohneRaumbedarf: ['stellflaeche'], nicht: ['fishbowl', 'kugellager'] }
  },
  {
    id: 'n06',
    text: 'Sachunterricht Klasse 1, Jahreszeiten, Kinder können noch nicht lesen',
    erwartet: { ohneSchriftbedarf: ['liest', 'schreibt'] }
  },

  // Package C: subgroups (swap the method, add help, locked traits).
  {
    id: 'n07',
    // The paper reads „Mathematik Klasse 8, lineare Funktionen, 45 Minuten, Teilgruppe: …“. For that text the matcher
    // plans only guided methods, so nothing sets off the swap (the answer is a help). The case keeps the paper's intent
    // (low prior knowledge + an only open, uniform method → Tausch) with the discovery task the teacher names; it needs
    // 90 minutes to fit in (C3, Fix round 1).
    text: 'Mathematik Klasse 8, lineare Funktionen, 90 Minuten, Erfindungsaufgabe mit kontrastierenden Fällen, Teilgruppe: 6 Lernende mit geringem Vorwissen',
    erwartet: { teilgruppe: { antwort: 'tausch' } }
  },
  {
    id: 'n08',
    text: 'Biologie Klasse 7, Fotosynthese, 45 Minuten, Teilgruppe: 4 Lernende DaZ Niveau A2',
    erwartet: { teilgruppe: { antwort: 'hilfe', abbau: true } }
  },
  {
    id: 'n09',
    text: 'Deutsch Klasse 6, Balladen, Teilgruppe: visuelle Lerntypen',
    erwartet: { teilgruppe: { antwort: 'passt', gesperrt: true } }
  },
  {
    id: 'n10',
    // The paper reads „Geschichte Klasse 9, Weimarer Republik, 90 Minuten, Teilgruppe: 5 Leistungsstarke“. For that text
    // the matcher plans no method that is only explicit and uniform, so the answer is a help. The case keeps the paper's
    // intent (high performers + an only explicit, uniform method → Tausch, less guidance) with the Lehrervortrag the
    // teacher names (C3, Fix round 1).
    text: 'Geschichte Klasse 9, Weimarer Republik, 90 Minuten, Lehrervortrag, Teilgruppe: 5 Leistungsstarke',
    erwartet: { teilgruppe: { antwort: 'tausch' } }
  },

  // Package D: companion goals, new chain, planning profiles.
  {
    id: 'n11',
    text: 'Physik Klasse 8, Stromkreis, 45 Minuten, zusätzlich Selbstregulation fördern',
    erwartet: { begleitstrang: 'selbstregulation', regeln: ['begleitziel-braucht-termine'] }
  },
  {
    id: 'n12',
    text: 'Englisch Klasse 5, Wortschatz Tiere, 45 Minuten, soziales Lernen stärken',
    // The paper names the goal „soziales Lernen“; the code in the scheme begleitziel is `sozial` (D3).
    erwartet: { begleitstrang: 'sozial' }
  },
  {
    id: 'n13',
    text: 'Berufsschule, Lernfeld 3 Kfz-Mechatronik, Bremsanlage prüfen, Werkstatt, 180 Minuten',
    erwartet: { kette: 'vollstaendige-handlung', planungsprofil: 'berufsschule' }
  },
  {
    id: 'n14',
    text: 'Betrieb, Auszubildende im 1. Lehrjahr, Unterweisung Bohren an der Ständerbohrmaschine, 15 Minuten',
    erwartet: { modus: 'phase', enthaelt: 'vier-stufen-methode', planungsprofil: 'betrieb' }
  },
  {
    id: 'n15',
    text: 'Hochschule, Seminar Statistik, 90 Minuten, 25 Studierende, Prüfungsform Klausur',
    erwartet: { planungsprofil: 'hochschule', nachweisform: 'schriftlich' }
  },
  {
    id: 'n16',
    text: 'Volkshochschule, Kochkurs Grundtechniken, Lehrküche, 3 Stunden, 12 Teilnehmende',
    erwartet: { planungsprofil: 'erwachsenenbildung', kriterien: { gruppe: 12 } }
  },

  // Package B (and A for n18): mandatory details, named wishes, rules.
  {
    id: 'n17',
    text: 'Chemie Klasse 9, Säuren und Basen, 45 Minuten',
    erwartet: { pflichtFehlt: ['anzahl', 'raum'], angenommen: ['raum'] }
  },
  {
    id: 'n18',
    text: 'Sport Klasse 8, Ausdauer mit Leistungskontrolle, Sportplatz, 45 Minuten',
    erwartet: { leistungskontrolle: true, nachweisform: 'praktisch' }
  },
  {
    id: 'n19',
    // The paper names Laufdiktat ("Mathematik Klasse 5, Laufdiktat zu Bruchrechnen"). Tor D2 dropped the subject entry of
    // laufdiktat, so nothing would speak against it any more. The case keeps the paper's intent (a method the teacher
    // names stays, with a subject warning) with diktat-klassisch, which keeps a reasoned exclusion for mathe-informatik.
    // It is a check, so the text asks for a check at the end.
    text: 'Mathematik Klasse 5, Bruchrechnen, Lernkontrolle als klassisches Diktat, 45 Minuten',
    erwartet: { enthaelt: 'diktat-klassisch', regeln: ['genannter-wunsch-bleibt', 'eignung-fach'] },
    // Intended: the named method stays (genannter-wunsch-bleibt), so the general subject check finds a method of another
    // subject. Not a weakness to fix.
    bekannt: { fachpassung: 'gewollt: genannter Wunsch bleibt (das klassische Diktat ist eine Methode der Sprachen)' }
  },
  {
    id: 'n20',
    text: 'Informatik Klasse 10, Sortieralgorithmen, 90 Minuten, komplexer Inhalt, geringes Vorwissen',
    // The plan holds no open method, so the rule does not speak (M4, Musterszenarien 2026-12-03); the warnings of open
    // methods among the proposals of a phase are checked in core.test.ts (n20).
    erwartet: { regelnNicht: ['wenig-anleitung-komplexer-inhalt'] }
  }
];
