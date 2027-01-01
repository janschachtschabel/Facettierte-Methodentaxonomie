import { Klappe, Sprungleiste } from '../components/Klappe.js';
import type { ReactNode } from 'react';
import { MCP_HINWEISE, fmt4 } from '@fmt/core';
import { useCatalog } from '../data/CatalogContext.js';
import { katalogZahlenText } from '../data/katalogZahlen.js';
import { InfoKnopf } from '../components/InfoKnopf.js';

/** Anfrage- und Antwortfelder der Ablaufplanung (wo sie gelesen oder geliefert werden). */
const PLAN_FELDER: Array<[string, string, ReactNode]> = [
  ['planungsprofil', 'Anfrage und Antwort', 'kita, schule, berufsschule, betrieb, hochschule oder erwachsenenbildung. Ohne Angabe folgt das Profil aus der Bildungsstufe (in der Berufsbildung auch aus „Betrieb“ im Text); die Antwort nennt das Profil, ein angenommenes zusätzlich unter pflichtangaben.'],
  ['begleitziel', 'Anfrage', 'sprache, sozial, selbstregulation (auch als Liste). Wählt nie die Kette, ordnet nur unter gleichwertigen Methoden.'],
  ['termine', 'Anfrage', 'Zahl der Termine. Methoden mit termineMin brauchen mehrere; ein Begleitziel in einer einzelnen Stunde meldet die Regel begleitziel-braucht-termine.'],
  ['nachweis', 'Anfrage und Antwort', 'Form der Überprüfung (etwa schriftlich, praktisch). Ohne Angabe trägt die Zielart sie; die Antwort nennt Formen, Quelle und Grund.'],
  [
    'raum',
    'Anfrage',
    <>
      Raumtyp (früher <code>lernort</code>, das alte Feld gilt weiter); dazu <code>raumBietet</code> und <code>fachausstattungArt</code>.
    </>
  ],
  ['ohneSchrift', 'Anfrage', 'lesen oder schreiben: Methoden, die das brauchen, kommen nicht in Frage.'],
  ['pflichtangaben', 'Antwort', 'Welche der sechs Pflichtangaben fehlen (fehlt) und was dafür angenommen ist (angenommen: Feld, Wert, Grund).'],
  ['regelmeldungen', 'Antwort', 'Jede Meldung einer Passungsregel mit regel, wirkung, grundlage, quelle, text und der Methode, wenn sie eine betrifft.'],
  ['begleitstrang', 'Antwort', 'Je Begleitziel (sozial, selbstregulation) ein kurzer Vorschlag am Ende der Stunde mit Methode, Dauer und Grund. Er steht nicht im Ablauf.'],
  ['merkmaleAusText', 'Anfrage', 'Welche Stundenmerkmale, Zielart und Lernhandlung ein Sprachmodell aus dem Text gelesen hat (true für alle oder eine Liste der Felder). Die Kettenwahl zählt sie dann mit der Lesung des Servers je zur Hälfte; ohne die Angabe gelten sie als gewählt. Über MCP ist true voreingestellt.'],
  ['weitereKetten', 'Antwort', 'Die nächstbesten Abläufe nach den Merkmalen der Stunde, mit p und gruenden. Mit kettenWahlKnapp true passt der erste fast genauso gut wie der gewählte; mit zieltyp lässt er sich planen. Trägt der erste genannt true, ist es der Ablauf aus kettennennung. Ist zieltyp schon gesetzt, steht hier zuerst, was nach den Merkmalen besser passt.'],
  ['ansatzVorschlaege', 'Antwort', 'Bis zu zwei didaktische Ansätze des Katalogs (GET /api/ansaetze), die zu den Merkmalen der Stunde passen, mit p und gruenden. Sie kommen, wenn mindestens sieben der neun Merkmale der Ablaufwahl bekannt sind, und ändern den Ablauf nicht. genannt true heißt: Das Sprachmodell nennt den Ansatz selbst.'],
  ['ansatzfamilie', 'Anfrage', 'Didaktischer Ansatz des Katalogs, den dein Sprachmodell aus dem Text liest: höchstens zwei, der wichtigere zuerst, keiner, wenn keiner passt. Zählt bei ansatzVorschlaege neben den Merkmalen zur Hälfte.'],
  ['kettennennung', 'Anfrage', 'Ablauf, den dein Sprachmodell aus dem Text für passend hält: höchstens zwei Ketten, die bessere zuerst. Er entscheidet nicht: Weicht der erste von der Wahl aus den Merkmalen ab, steht er in weitereKetten vorn. Neben zieltyp zählt er nicht.'],
  ['grossformen', 'Antwort', 'Bis zu drei Großformen (z. B. Stationenlernen, Planspiel), die zu den Merkmalen der Anfrage passen, mit dauerMin, dauerMax und gruenden. Sie stehen nicht im Ablauf und kommen nur ab drei Stundenmerkmalen.'],
  ['genannteHilfen', 'Antwort', 'Im Text genannte Hilfen (Eintragsart hilfe): nie eine Phase, sie gehören zu einer Methode.'],
  ['entwurf', 'Antwort (umfang „voll“)', 'Entwurf mit den sieben Kernfeldern in den Begriffen des Planungsprofils, dazu Spalten des Verlaufsplans und Module. In methodenDetails steht je Methode status; „entwurf“ heißt Ersterfassung, noch nicht kuratiert.'],
  ['teilgruppenImpulse', 'Antwort von POST /api/adapt', 'Je Phase und Teilgruppe die Entscheidung antwort (passt; hilfe: die geplante Methode bleibt, die Gruppe bekommt eine Hilfe; tausch) mit beleg (Grund, Merkmal, Grundlage, Quelle) und hilfen samt abbau; gesperrte Merkmale (Lerntypen) stehen unter gesperrt.'],
  ['ohneMethode', 'Antwort von POST /api/adapt (je teilgruppenImpulse)', 'true, wenn für die Phase keine FMT-Methode geplant ist (freier Text ohne Bausteine). Dann ist keine Passung geprüft: antwort hilfe nennt nur die Hilfen der Matrix für die Gruppe, keine Entscheidung über eine Methode.']
];

/** Weitere Anfragefelder (gleiche Namen in REST und MCP; die vollständige Liste liefert GET /api/fields). */
const WEITERE_ANFRAGEFELDER: Array<[string, ReactNode]> = [
  [
    'zielart',
    <>
      Art des Lernziels: fakten, konzepte, prozeduren, problemloesen, bewegung, kondition, urteilen, gestalten, handlung. Daraus
      folgt die Funktionskette (etwa <code>handlung</code> → vollständige Handlung); die alten Codes (psychomotorik,
      einstellungen) gelten weiter. <code>zieltyp</code> wählt eine Kette direkt und übergeht die Stundenmerkmale; setze ihn nur auf ausdrücklichen Wunsch. Die Methoden richten sich weiter nach dem Text.
    </>
  ],
  ['komplexitaet', 'Komplexität des Inhalts (gering, mittel, hoch); Methoden mit hoher Eigenverantwortung warnen bei hoher Komplexität.'],
  ['sprachniveau', 'Sprachniveau der ganzen Lerngruppe (A1 bis C2); Methoden mit viel Schrift warnen bei niedrigem Niveau. Nicht für eine Teilgruppe.'],
  ['lehrende', 'Anzahl der Lehrenden im Raum (Teamteaching: 2). Mit einer Lehrkraft darf nur eine von zwei parallelen Methoden sie binden (Regel lehrkraft-nicht-doppelt); mit zwei entfällt das.'],
  ['einheit', 'Einheit, zu der die Stunde gehört (Lernfeld, Unterrichtsreihe, Modul); sie steht in den Rahmendaten des Entwurfs.'],
  ['bewertet', 'true, wenn die Stunde oder ihr Ergebnis bewertet wird; der Entwurf nennt es.'],
  ['raumBietet', 'Raumeigenschaften, die der Raum abweichend vom Raumtyp bietet (z. B. bewegungsflaeche, wandflaeche).'],
  ['fachausstattungArt', 'Art der Fachausstattung, die der Raum bietet (Sport, Musik, Labor, Werkstatt, Küche, Rechner).']
];

/** Felder einer Methode (Katalogeintrag), die die Ablaufplanung liest. */
const METHODENFELDER: Array<[string, string]> = [
  ['eintragsart', 'methode (trägt eine Phase) oder hilfe (stützt Lernende in einer Methode, nie eine eigene Phase).'],
  ['raumbedarf', 'Raumeigenschaften, die die Methode braucht (schreibplatz, stellflaeche, bewegungsflaeche, wandflaeche, fachausstattung, aussenort).'],
  ['schriftbedarf', 'liest und/oder schreibt: ob die Lernenden lesen oder schreiben; Gegenstück der Anfrage ist ohneSchrift.'],
  ['termineMin', 'Wie viele Termine die Methode mindestens braucht; Gegenstück der Anfrage ist termine.'],
  ['eignungsgrund', 'Je stufe, vorwissen, fachbereich der Grund einer Eignungsaussage mit grundlage (E belegt, S gefolgert, A Setzung) und quelle.'],
  ['evidenz[].evidenzBezug', 'methode, prinzip oder programm: worauf sich ein Befund bezieht; programm heißt ganze Programme, nicht die einzelne Phase.']
];

const PLAN_ANFRAGE = JSON.stringify(
  {
    text: 'Englisch Klasse 7, Wortschatz Freizeit, 45 Minuten, 26 Lernende',
    planungsprofil: 'schule',
    begleitziel: ['sozial', 'sprache'],
    umfang: 'kompakt'
  },
  null,
  2
);

/** Shortened answer of the request above (values as the server returns them). */
const PLAN_ANTWORT = JSON.stringify(
  {
    planungsprofil: { id: 'schule', angenommen: false, dokument: 'Unterrichtsentwurf', einheit: 'Unterrichtsstunde' },
    pflichtangaben: {
      fehlt: ['raum'],
      angenommen: [{ feld: 'raum', wert: 'klassenraum', grund: 'Raum nicht angegeben: Klassenraum angenommen.' }]
    },
    regelmeldungen: [
      {
        regel: 'begleitziel-braucht-termine',
        wirkung: 'weist-hin',
        grundlage: 'E',
        quelle: 'Dignath & Büttner 2008; Durlak et al. 2011; Lee et al. 2015',
        text: 'Wirkungen auf soziales Lernen und Fach- und Bildungssprache sind für Programme über mehrere Wochen belegt. Eine einzelne Stunde genügt dafür nicht.'
      }
    ],
    begleitstrang: [{ begleitziel: 'sozial', baustein: 'votum-ei', dauerMin: 3, position: 'ende', grund: 'Trägt das Begleitziel soziales Lernen: … Ein Vorschlag zum Übernehmen; er steht nicht im Ablauf.' }],
    methodenDetails: [{ kennung: 'gruppenbildung-zufall', status: 'entwurf', '…': '…' }]
  },
  null,
  2
);

/* ---------- Suche nach Lernhandlung, Prüfungen, Vokabular ---------- */

/** Beispielanfrage, wörtlich wie data/fmt4/suche/beispiele/01_suche_zielpassung.eingabe.json (ein Test vergleicht beide). */
export const SUCHE_BEISPIEL_ANFRAGE = {
  id: 'B01',
  text: 'Klasse 7 Englisch, die Lernenden sollen sich gegenseitig neue Wörter erklären, 26 Lernende, 15 Minuten.',
  absicht: 'zielpassung',
  angaben: {
    handlung: 'act.explain',
    austausch: 'exchange',
    stufe: 'sek1-7',
    anzahl: 26,
    zeit: 15,
    raum: ['schreibplatz']
  }
};

/**
 * Gekürzte Antwort auf die Beispielanfrage, Werte aus data/fmt4/suche/beispiele/01_suche_zielpassung.antwort.json: die erste
 * Methode der Liste ohne Rang, Entscheidungsnachweis und Nachweise; „…“ markiert Ausgelassenes.
 */
export const SUCHE_BEISPIEL_ANTWORT = {
  version: '3.0.0',
  ergebnis: 'liste',
  naechste_frage: { merkmal: 'supports_writing', frage: 'Können alle Lernenden schreiben?', haelt_offen: 7, weitere: '…' },
  zusagegrenzen: {
    profil: 'Methodensuche (Stufe 1)',
    lernwirksamkeit: 'Keine Aussage über Lernwirksamkeit.',
    '…': '…'
  },
  liste: [
    {
      variant_id: 'tps',
      klasse: 'zu klären',
      achsen: { zielpassung: 'offen', durchfuehrbarkeit: 'erfüllt', didaktik: 'ohne_befund' },
      datengrundlage: 'ungeprüft',
      offen: ['B01:r1', 'B01:r2', 'system:catalog_scope_coverage'],
      '…': '…'
    },
    '… 4 weitere'
  ]
};

/** Eingabefehler, wörtlich aus data/fmt4/suche/beispiele/06_eingabefehler.antwort.json. */
export const SUCHE_BEISPIEL_FEHLER = { fehler: 'EingabeFehler', meldung: 'B06: raum muss eine Menge sein, nicht str' };

/** Endpunkte für Vokabular, Begriffe, Suche nach Lernhandlung und Prüfungen. */
export const SUCHE_ENDPUNKTE: Array<[string, ReactNode]> = [
  [
    'GET /api/stundenmerkmale',
    <>
      Das Merkmalsblatt für Sprachmodelle: die neun Kernmerkmale der Ablaufwahl und der didaktische Ansatz mit allen Werten,
      Erklärungen und Leseregeln (wie <code>describe_vocabulary</code> mit <code>feld: "stundenmerkmale"</code>). Das Modell liest die Werte aus
      dem Text und gibt sie mit der Anfrage mit.
    </>
  ],
  [
    'GET /api/elementmerkmale/:element',
    <>
      Merkmale einer Methode, Großmethode, eines Ansatzes, Ablaufs, einer Hilfe oder Teilgruppe: was zum Kern gehört, was möglich ist und was eher nicht dazugehört
      (z. B. <code>methode:abc-liste</code>, <code>ansatz:spielbasiert</code>). Von Sprachmodellen bestimmt. Die Merkmale der Methoden und Großformen ordnen auch die Wahl: Merkmale der Stunde unter diesen Namen gibt das Anfragefeld <code>merkmale</code> an. Ohne Element kommen alle Merkmale
      mit Fragen und Werten; über MCP <code>get_methods</code> mit <code>umfang: "merkmale"</code>.
    </>
  ],
  [
    'GET /api/vocabularies',
    <>
      Übersicht: Anfragefelder und Facetten mit Vokabular-ID und Anzahl der Werte (wie <code>describe_vocabulary</code> ohne{' '}
      <code>feld</code>).
    </>
  ],
  [
    'GET /api/vocabularies/:id',
    <>
      Werte eines Vokabulars mit Bezeichnung, Definition, <code>altLabels</code> und Verweisen; <code>id</code> ist ein
      Anfragefeld, eine Facetten-ID oder eine Vokabular-ID. Parameter <code>suche</code>, <code>seite</code>,{' '}
      <code>proSeite</code>; eine unbekannte ID ergibt 404.
    </>
  ],
  [
    'POST /api/terms',
    <>
      Übersetzt Wörter in Codes der Anfragefelder („Klasse 7“ → <code>bildungsstufe: sek1</code>) mit Status eindeutig,
      mehrdeutig oder unbekannt (wie <code>resolve_terms</code>).
    </>
  ],
  ['GET /api/facets', 'Das Facettenregister (Methoden- und Szenariofacetten) und der Anfragevertrag: welches Anfragefeld welche Facette trägt; mit ?herkunft=1 samt Herkunftsfeldern.'],
  ['GET /api/ablaufmuster', 'Die Ablaufmuster: Pflichtschritte mit Lernfunktion, Lernzustand und Zeitanteil, Nachweis, Varianten und Ansätze; imBaukasten nennt die Muster, die der Baukasten nutzt. Ein Muster: GET /api/ablaufmuster/:id.'],
  ['GET /api/ansaetze', 'Die didaktischen Ansätze nach Art (Ansatzfamilie, Querschnittsprinzip, Bildungsaufgabe, Rahmen) mit Mustern und Beispielmethoden.'],
  ['GET /api/profiles', 'Alle Methodenprofile kompakt: W-Felder, Facetten mit Klartext der Werte, aktive Aussagen und Vorschläge je Methode; mit ?v=<Hash> aus GET /api/profiles/version unveränderlich zwischenspeicherbar.'],
  ['GET /api/profiles/:kennung', 'Das Methodenprofil: Aussagen je Facette mit Prüfstand, Beschreibung, Ausführung und Quellen; mit ?herkunft=1 samt Herkunftsfeldern.'],
  [
    'POST /api/search',
    <>
      Methodensuche nach Lernhandlung nach dem Suchvertrag (mit <code>lernort</code>, <code>zweck</code> und{' '}
      <code>verbindlichkeit</code>). <code>ergebnis</code> ist <code>liste</code> oder <code>rueckfrage</code>; je
      Methode stehen <code>klasse</code>, drei <code>achsen</code>, <code>datengrundlage</code>, <code>offen</code> und die
      Nachweise, dazu <code>naechste_frage</code>, <code>zusagegrenzen</code> und <code>katalogstand</code>. Parameter:{' '}
      <code>?modus=streng</code> oder <code>kuratiert</code> (Standard <code>streng</code>, solange keine Aussage geprüft ist;
      ein anderer Wert ist ein Eingabefehler mit <code>kategorie: "modus"</code>) und <code>?limit=1…1000</code> (kürzt nur{' '}
      <code>liste</code>; <code>liste_gesamt</code> nennt dann alle Einträge). Gleich gute Methoden teilen sich einen Platz (
      <code>platz</code>, <code>gleichrang</code>, <code>gleichstand_spitze</code>, <code>hinweis_gleichstand</code>);{' '}
      <code>quittung_3_2</code> sagt je Angabe, wie die Suche sie verwendet hat. <code>?kern=3.0</code> sucht ohne Lernort,
      Zweck und Verbindlichkeit.
    </>
  ],
  ['GET /api/search/examples', 'Die sieben Beispielanfragen der Suche mit ihren Antworten.'],
  ['GET /api/typisierung', 'Art, Einsatzzweck und Handlungsebene jeder Methode (Vorschlag einer KI), filterbar mit klasse, zweck und ebene.'],
  [
    'POST /api/checks/differentiation',
    <>
      Prüft Anpassungen für Teilgruppen mit drei getrennten Befunden; eine Zusage gibt es nur, wenn alle drei gegeben sind.
      Körper: <code>anfrage</code>, <code>variante</code>, <code>anpassungen</code>, optional <code>verfuegbar</code>; andere
      Felder sind Eingabefehler.
    </>
  ],
  [
    'POST /api/checks/plan',
    <>
      Prüft einen Kompositionsplan (Regeln K1–K16, Zeit, Übergänge). Körper: <code>plan</code>, optional{' '}
      <code>bausteine</code> als eigener Katalog; ein ungültiger Plan antwortet mit HTTP <code>422</code>.
    </>
  ],
  [
    'POST /api/checks/order',
    <>
      Prüft einen Planungsauftrag (Regeln K17–K19): Phasen, Teilgruppen und Ressourcen gegen die Methoden. Körper:{' '}
      <code>auftrag</code>, optional <code>bausteine</code>; ein ungültiger Auftrag antwortet mit HTTP <code>422</code>.
    </>
  ],
  [
    'GET /api/bundle',
    <>
      Das Methodenbündel der Web-App mit <code>ETag</code>; mit <code>?v=</code> und dem sha256 des Bündels unveränderlich
      zwischenspeicherbar.
    </>
  ],
  [
    'GET /api/bundle/version',
    <>
      Version und <code>versionHash</code> (sha256) des Bündels, dazu der Pfad <code>katalog</code> mit <code>?v=</code>; die
      Web-App lädt das Bündel darüber.
    </>
  ]
];

/** Die MCP-Werkzeuge, je ein Satz. */
export const MCP_WERKZEUGE: Array<[string, ReactNode]> = [
  [
    'describe_vocabulary',
    <>
      Ohne <code>feld</code> die Übersicht der Anfragefelder und Facetten; mit <code>feld</code> (Anfragefeld, Facetten-ID
      oder Vokabular-ID) die Werte mit Bezeichnung, Definition, <code>altLabels</code> und Verweisen, seitenweise (
      <code>seite</code>, <code>proSeite</code> ≤ 100). Dazu <code>feld: "katalog"</code> (Codes, Funktionsketten,
      Passungsregeln, Raumtypen, Zielarten, Planungsprofile), <code>"differenzierung"</code> (Merkmale, Schnellprofile,
      Personas) und <code>"suchvertrag"</code> (Kategorien der Suche nach Lernhandlung).
    </>
  ],
  [
    'resolve_terms',
    <>
      Übersetzt Wörter in Codes der Anfragefelder („Klasse 7“ → <code>bildungsstufe sek1</code>); mit <code>text</code> liest es
      einen Freitext ohne Sprachmodell: erkannte Felder, Fach, Thema, passende Methoden und <code>pflichtangaben</code> (was
      fehlt, was angenommen würde).
    </>
  ],
  [
    'search_methods',
    <>
      Facettierte Suche über den Katalog, auch nach <code>eintragsart</code> (Methoden oder Hilfen), <code>raum</code>,{' '}
      <code>raumbedarf</code>, <code>schriftbedarf</code>, <code>fach</code>, <code>fachbereich</code> oder Kette (
      <code>zieltyp</code>, optional <code>kettenschritt</code>); mit <code>modus: "lernhandlung"</code> die Suche nach dem,
      was die Lernenden tun, mit Zusageklassen.
    </>
  ],
  [
    'get_methods',
    <>
      Ein bis fünf Einträge mit Bedarf, Eignung (<code>eignungsgrund</code>), Eintragsart, Evidenz samt Bezug, Facettenprofil,
      Prüfstand und Einordnung in Funktionsketten; mit mehreren Kennungen der Vergleich mit der ersten (frühere Kennungen
      werden weitergeleitet).
    </>
  ],
  [
    'plan_scenario',
    <>
      Plant eine Stunde ohne Server-LLM mit <code>pflichtangaben</code>, <code>regelmeldungen</code>, Begleitstrang und
      parallelen Methoden für Teilgruppen; ohne Angabe antwortet es <code>kompakt</code> (REST <code>/plan</code> dagegen{' '}
      <code>voll</code>), mit <code>umfang: "voll"</code> zusätzlich <code>entwurf</code>, <code>llmBriefing</code> und
      JSON-LD, mit <code>umfang: "kandidaten"</code> die Zuordnung in fünf Stufen (<code>fach</code> als Objekt,{' '}
      <code>erkanntesFach</code>, <code>erkanntesThema</code>); mit <code>wlo: true</code> wählt es je
      Phase Material aus WirLernenOnline aus (meist eines, höchstens zwei, Phasen ohne Bedarf bleiben leer), mit{' '}
      <code>wlo: {'{ proPhase: n }'}</code> liefert es je Phase bis zu n Treffer, beides im Kachel-Format.
    </>
  ],
  [
    'check_plan',
    <>
      Prüft einen Plan: <code>pruefen: ["regeln"]</code> gegen R-00 bis R-12 (mit <code>situation</code> auch die{' '}
      <code>regelmeldungen</code> der Passungsregeln), <code>"ersatz"</code> Ersatzmethoden an einem Knotenpfad,{' '}
      <code>"ablauf"</code> einen Kompositionsplan (K1–K16) und <code>"auftrag"</code> einen Planungsauftrag (K17–K19).
    </>
  ],
  [
    'differentiate_plan',
    <>
      Differenziert für Teilgruppen: <code>art: "anpassen"</code> je Phase und Teilgruppe passt, Hilfe oder Tausch mit{' '}
      <code>beleg</code> und <code>abbau</code>, UDL-Basis und Zielkonflikte; <code>"matrix"</code> die normalisierte
      Binnendifferenzierungsmatrix (−100..+100 %); <code>"pruefen"</code> prüft Anpassungen einer Variante mit drei Befunden.
    </>
  ],
  [
    'elaborate_plan',
    <>
      <code>teil: "ausarbeitung"</code> der Entwurf mit den sieben Kernfeldern in den Begriffen des Planungsprofils,
      Verlaufstabelle und <code>llmBriefing</code>, <code>regelmeldungen</code> unter Reflexion; <code>"material"</code> eine
      druckfertige Vorlage zur Methode einer Phase.
    </>
  ],
  [
    'search_oer',
    <>
      Live-OER-Suche auf WLO (<code>redaktion.openeduhub.net</code>), gefiltert nach Fach oder Fachbereich; jeder Treffer im
      Kachel-Format (siehe „WLO-Inhalte im Kachel-Format“).
    </>
  ]
];

/** Frühere MCP-Werkzeuge und Ressourcen → neuer Aufruf (gleiche Tabelle in docs/api/weiterleitungen.md). */
export const FRUEHERE_WERKZEUGE: Array<[string, string]> = [
  ['list_vocabularies', 'describe_vocabulary (feld: "katalog" oder ein Schema)'],
  ['fmt3_contract', 'describe_vocabulary (feld: "suchvertrag")'],
  ['fmt3_features', 'fmt://facets'],
  ['list_differentiation_options', 'describe_vocabulary (feld: "differenzierung")'],
  ['classify_scenario_text', 'resolve_terms (text)'],
  ['fmt3_search', 'search_methods (modus: "lernhandlung")'],
  ['get_method', 'get_methods'],
  ['compare_methods', 'get_methods (mehrere Kennungen)'],
  ['fmt3_method', 'get_methods'],
  ['build_scenario_plan', 'plan_scenario'],
  ['match_scenario', 'plan_scenario (umfang: "kandidaten")'],
  ['validate_arrangement', 'check_plan (pruefen: ["regeln"])'],
  ['suggest_replacements', 'check_plan (pruefen: ["ersatz"])'],
  ['fmt3_check_plan', 'check_plan (pruefen: ["ablauf"])'],
  ['fmt3_check_order', 'check_plan (pruefen: ["auftrag"])'],
  ['adapt_scenario', 'differentiate_plan (art: "anpassen")'],
  ['score_differentiation_matrix', 'differentiate_plan (art: "matrix")'],
  ['fmt3_check_differentiation', 'differentiate_plan (art: "pruefen")'],
  ['elaborate_scenario', 'elaborate_plan (teil: "ausarbeitung")'],
  ['generate_phase_material', 'elaborate_plan (teil: "material")'],
  ['search_wlo_oer', 'search_oer']
];

/**
 * Frühere REST-Pfade → neue (wie WEITERLEITUNGEN in apps/server/src/routes/aliasse.ts; ein Test vergleicht
 * beide). Die früheren Pfade antworten weiter, mit `Deprecation: true` und `Link` auf den neuen Pfad.
 */
export const FRUEHERE_PFADE: Array<[string, string]> = [
  ['GET /api/v1/meta', 'GET /api/meta'],
  ['GET /api/v1/catalog', 'GET /api/catalog'],
  ['GET /api/v1/methods', 'GET /api/methods'],
  ['GET /api/v1/methods/:kennung', 'GET /api/methods/:kennung'],
  ['GET /api/v1/fields', 'GET /api/fields'],
  ['GET /api/v1/schema', 'GET /api/schema'],
  ['GET /api/v1/openapi', 'GET /api/openapi'],
  ['GET /api/v1/match', 'GET /api/match'],
  ['POST /api/v1/match', 'POST /api/match'],
  ['POST /api/v1/validate', 'POST /api/validate'],
  ['POST /api/v1/replacements', 'POST /api/replacements'],
  ['POST /api/v1/begriffe', 'POST /api/terms'],
  ['POST /api/v1/classify', 'POST /api/classify'],
  ['POST /api/v1/textsignale', 'POST /api/text-signals'],
  ['POST /api/v1/plan', 'POST /api/plan'],
  ['POST /api/v1/adapt', 'POST /api/adapt'],
  ['GET /api/v1/differentiation/meta', 'GET /api/differentiation/meta'],
  ['POST /api/v1/differentiation/score', 'POST /api/differentiation/score'],
  ['POST /api/v1/assistant/translate', 'POST /api/assistant/translate'],
  ['POST /api/v1/assistant/briefing', 'POST /api/assistant/briefing'],
  ['POST /api/v1/assistant/elaborate', 'POST /api/assistant/elaborate'],
  ['POST /api/v1/assistant/differentiate', 'POST /api/assistant/differentiate'],
  ['POST /api/v1/assistant/material', 'POST /api/assistant/material'],
  ['GET /api/v1/oer/vorschau', 'GET /api/oer/vorschau'],
  ['POST /api/v1/oer/wlo-search', 'POST /api/oer/wlo-search'],
  ['GET /api/v1/kontakt/adresse', 'GET /api/contact/address']
];

/**
 * Beendete REST-Pfade → Ersatz (wie BEENDET in apps/server/src/routes/aliasse.ts; ein Test vergleicht beide).
 * Sie antworten mit 410 Gone und nennen den Ersatz im `Link`-Kopf und im Feld `ersatz`.
 */
export const BEENDETE_PFADE: Array<[string, string]> = [
  ['GET /api/v3/openapi', 'GET /api/openapi'],
  ['GET /api/v3/katalog', 'GET /api/bundle'],
  ['GET /api/v3/version', 'GET /api/bundle/version'],
  ['GET /api/v3/typisierung', 'GET /api/typisierung'],
  ['GET /api/v3/beispiele', 'GET /api/search/examples'],
  ['POST /api/v3/suche', 'POST /api/search'],
  ['POST /api/v3/differenzierung/pruefen', 'POST /api/checks/differentiation'],
  ['POST /api/v3/baukasten/pruefen', 'POST /api/checks/plan'],
  ['POST /api/v3/auftrag/pruefen', 'POST /api/checks/order'],
  ['GET /api/v3/vertrag', 'GET /api/facets'],
  ['GET /api/v3/vertrag/ergaenzung', 'GET /api/facets'],
  ['GET /api/v3/merkmale', 'GET /api/facets'],
  ['GET /api/v3/sichten', 'GET /api/facets'],
  ['GET /api/v3/texte', 'GET /api/facets'],
  ['GET /api/v3/vokabulare', 'GET /api/vocabularies'],
  ['GET /api/v3/vokabulare/:id', 'GET /api/vocabularies'],
  ['GET /api/v3/methoden', 'GET /api/methods'],
  ['GET /api/v3/methoden/:kennung', 'GET /api/profiles/:kennung']
];

/** Rückfrage bei fehlender Lernhandlung, wörtlich aus ui_texte_3.1.json (rueckfragen.actions). */
export const RUECKFRAGE_HANDLUNG = 'Welche Tätigkeit sollen die Lernenden selbst ausführen?';

/** Zweispaltige Tabelle „Endpunkt – Zweck“. */
function EndpunktTabelle({ label, zeilen }: { label: string; zeilen: Array<[string, ReactNode]> }) {
  return (
    <div className="scroll">
      <table aria-label={label}>
        <thead>
          <tr>
            <th>Endpunkt</th>
            <th>Zweck</th>
          </tr>
        </thead>
        <tbody>
          {zeilen.map(([pfad, text]) => (
            <tr key={pfad}>
              <td style={{ whiteSpace: 'nowrap' }}>
                <code>{pfad}</code>
              </td>
              <td>{text}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SucheTeil({ origin }: { origin: string }) {
  return (
    <section aria-labelledby="suche-h" style={{ marginTop: 22 }}>
      <h3 id="suche-h">Vokabular, Suche nach Lernhandlung und Prüfungen</h3>
      <p style={{ maxWidth: 'var(--prosa)' }}>
        Jedes Codefeld nimmt den Code, die Bezeichnung, ein <code>altLabel</code> oder die Konzept-URI eines Werts; die Werte
        liefert <code>/api/vocabularies</code>. Die Suche nach Lernhandlung nennt je Methode eine Zusageklasse mit Gründen:
        gestützt, gestützt mit Vorbehalt, zu klären, Idee oder Konflikt. Die Antworten sind deterministisch und brauchen kein
        Sprachmodell.
      </p>

      <div className="card" style={{ padding: 18, marginTop: 16 }}>
        <EndpunktTabelle label="Endpunkte für Vokabular, Suche und Prüfungen" zeilen={SUCHE_ENDPUNKTE} />
        <p style={{ fontSize: 15 }} aria-label="Fehler der Suche">
          <strong>Fehler:</strong> Ein Verstoß gegen den Suchvertrag ergibt HTTP <code>422</code> mit <code>fehler</code> und{' '}
          <code>meldung</code>, etwa <code>{JSON.stringify(SUCHE_BEISPIEL_FEHLER)}</code>. Nichts wird still korrigiert. Ein
          Körper über 100 kB ergibt HTTP <code>413</code> im selben Format. Ein Fehler auf dem Server (etwa fehlerhafte
          Kurationsdaten) ergibt HTTP <code>500</code> mit einer neutralen <code>meldung</code>; Einzelheiten stehen nur im
          Protokoll des Servers.
        </p>
      </div>

      <div className="card" style={{ padding: 18, marginTop: 16 }}>
        <h4 style={{ marginTop: 0 }}>Der Suchvertrag in Kürze</h4>
        <ul aria-label="Suchvertrag" style={{ paddingLeft: 18, fontSize: 15, maxWidth: 'var(--prosa)' }}>
          <li>
            <code>text</code>: die Anfrage im Wortlaut. Sie wird mitgegeben und zurückgegeben, aber nicht ausgewertet; es zählen
            nur die <code>angaben</code>.
          </li>
          <li>
            <code>absicht</code>: <code>zielpassung</code> (verbindliche Planung, Standard) oder <code>suche</code> (Ideensuche
            ohne Zusage zur Zielpassung).
          </li>
          <li>
            <code>angaben</code>: geschlossene Kategorien wie <code>handlung</code>, <code>austausch</code>, <code>stufe</code>,{' '}
            <code>anzahl</code>, <code>zeit</code> und <code>raum</code>, jede höchstens einmal, mit Werten aus den Vokabularen
            (<code>describe_vocabulary</code> mit <code>feld: "suchvertrag"</code>). Unbekannte Kategorien, unbekannte Werte,
            falsche Typen und Widersprüche sind Eingabefehler.
          </li>
          <li>
            Fehlt eine Angabe, ist das kein Fehler: Die Bedingung bleibt offen, und die Antwort stellt eine Rückfrage. Ohne{' '}
            <code>handlung</code> antwortet <code>zielpassung</code> mit der Rückfrage „{RUECKFRAGE_HANDLUNG}“.
          </li>
          <li>Der Vertrag kennt keine Angaben über einzelne Lernende; Teilgruppen stehen nur mit Größe und Merkmal darin.</li>
        </ul>
        <p style={{ fontSize: 15, marginTop: 12 }}>
          <strong>Beispielanfrage</strong> (<code>GET /api/search/examples</code>, Beispiel <code>B01</code>):
        </p>
        <pre aria-label="Beispielanfrage der Suche" data-daten>{`curl -s -X POST ${origin}/api/search \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(SUCHE_BEISPIEL_ANFRAGE, null, 2)}'`}</pre>
        <p style={{ fontSize: 15, marginTop: 12 }}>
          <strong>Auszug der Antwort</strong> (gekürzt; alle Aussagen sind ungeprüft, darum ist keine Methode „gestützt“):
        </p>
        <pre aria-label="Auszug der Antwort der Suche" data-daten>{JSON.stringify(SUCHE_BEISPIEL_ANTWORT, null, 2)}</pre>
      </div>
    </section>
  );
}

/** Welche Anbieter die eigene KI-Anbindung kennt (früher als langer Satz vor dem Knopf). */
export const KI_ANBINDUNG_INFO =
  'Jede OpenAI-kompatible Schnittstelle, zum Beispiel OpenAI, Mistral, Gemini, GWDG Academic Cloud, Ollama, LM Studio oder LiteLLM.';

/** Endpunkte der Ablaufplanung, des Katalogs und der Web-App. */
function planEndpunkte(meta: ReturnType<typeof useCatalog>['meta']): Array<[string, ReactNode]> {
  return [
    [
      'GET /api/meta',
      <>
        Version, SHA-256 <code>versionHash</code>, Anzahl der Methoden und Hilfen, <code>wfelder</code>, <code>arten</code>,{' '}
        <code>merkmale</code>, <code>regeln</code> (Passungsregeln), <code>raumtypen</code>, <code>zielarten</code>,{' '}
        <code>ketten</code> mit Wissensart je Schritt, <code>teilgruppen</code> (Tausch oder Hilfe), <code>planungsprofile</code>,{' '}
        <code>differenzierungsPersonas</code>, <code>anfrageFelder</code> (wie <code>describe_vocabulary</code> mit{' '}
        <code>feld: "katalog"</code>), Klassifikations-Engine (<code>{meta?.embeddingsEngine || 'hybrid-bm25-trigram'}</code>),
        Server-LLM ({meta?.llmConfigured ? `aktiv: ${meta.llmModel}` : 'Zero-LLM-Standard'})
      </>
    ],
    ['GET /api/catalog', <>Komplettes Katalog-Bundle mit <code>ETag</code> &amp; <code>304 Not Modified</code></>],
    [
      'GET /api/methods?text=…&lernfunktion=…',
      <>
        Facettierte Suche. <code>fach=Physik</code> oder <code>fuerFachbereich=…</code>: Methoden des Fachbereichs und
        fachübergreifende, ohne ungeeignete; <code>fachbereich=a,b</code>: streng nur diese Fachbereiche. Dazu{' '}
        <code>eintragsart</code> (methode, hilfe), <code>raum</code> (Raumtyp deckt den Bedarf), <code>raumbedarf</code>,{' '}
        <code>ohneRaumbedarf</code>, <code>schriftbedarf</code>, <code>ohneSchrift</code> (lesen, schreiben),{' '}
        <code>termine</code> sowie <code>zieltyp</code> (Kette: nur Methoden, die einen ihrer Schritte füllen können) und{' '}
        <code>kettenschritt</code> (Schritt-ID dieser Kette, nur zusammen mit <code>zieltyp</code>). Blättern mit{' '}
        <code>limit</code> (ab 1) und <code>offset</code> (ab 0); ohne <code>limit</code> kommen alle Treffer.{' '}
        <code>anzahl</code> nennt alle Treffer, <code>angezeigt</code> die gelieferten. Ein unbekannter Parameter, ein
        unbekannter Code oder eine unlesbare Zahl ergibt HTTP 400 mit <code>fehler</code> und <code>erlaubt</code>
      </>
    ],
    ['GET /api/methods/:kennung', 'Einzelne Methode; frühere Kennungen führen zur aktuellen Methode'],
    ['GET /api/fields', 'Anfragefelder mit Typ und erlaubten Werten'],
    ['GET /api/schema', 'JSON-Schema der Anfrage'],
    [
      'POST /api/classify',
      <>Freitext ohne LLM einordnen: Filterskalen, Fach/Thema, Methoden, Matrix-Merkmale und <code>pflichtangaben</code></>
    ],
    [
      'POST /api/plan',
      <>
        Plan ohne LLM (&lt;5 ms) mit allen Anfragefeldern: Arrangement, <code>pflichtangaben</code>, <code>regelmeldungen</code>,{' '}
        <code>begleitstrang</code>, <code>teilgruppenMethoden</code>, <code>zusatzphasen</code>; mit <code>umfang: "voll"</code>{' '}
        der <code>entwurf</code> und ein fertiges <code>llmBriefing</code>; ohne Angabe von <code>umfang</code> antwortet{' '}
        <code>/plan</code> voll (das MCP-Werkzeug kompakt); mit <code>wlo</code> zusätzlich WLO-Inhalte je Phase im Kachel-Format
      </>
    ],
    [
      'POST /api/match',
      <>
        Zuordnung in fünf Stufen (Freitext oder strukturiertes Schema) mit <code>pflichtangaben</code>,{' '}
        <code>regelmeldungen</code> und <code>begleitstrang</code>; <code>fach</code> ist das erkannte Fach als Objekt, der
        gelesene Fachname steht in <code>erkanntesFach</code>, das Thema in <code>erkanntesThema</code>. Alias:{' '}
        <code>POST /zuordnung</code>
      </>
    ],
    ['GET /api/match', <>Zuordnung mit den Anfragefeldern als Parameter (wie <code>POST /api/match</code>)</>],
    [
      'POST /api/validate',
      <>
        Prüfung eines Arrangements gegen R-00..R-12. Mit <code>{'{ arrangement, situation }'}</code> (Felder der Anfrage wie bei{' '}
        <code>/match</code>, z. B. dessen <code>kriterien</code>) zusätzlich <code>regelmeldungen</code> in derselben Form wie
        bei <code>/match</code> und <code>/plan</code>: die Passungsregeln für die Methoden dieses Ablaufs, auch nach einer
        Änderung von Hand, dazu die Meldungen der Lage (Passungsregeln der Situation, Sicherheitshinweis, Begleitziel ohne
        Termine); ein leeres Feld gilt als nicht angegeben. Das Ergebnis von R-00..R-12 bleibt gleich
      </>
    ],
    [
      'POST /api/replacements',
      <>
        Ersatzkandidaten für einen Knotenpfad: nur Methoden, Bedarf in der Situation (<code>raum</code>,{' '}
        <code>ohneSchrift</code>, <code>termine</code>), Wissensart des Kettenschritts; <code>ausgeschlossen</code> nennt bis zu
        20 übrige Methoden, <code>ausgeschlossenGesamt</code> ihre Zahl
      </>
    ],
    [
      'POST /api/adapt',
      <>
        Anpassung an Lerngruppen: je Phase und Teilgruppe passt, Hilfe oder Tausch mit <code>beleg</code> und <code>abbau</code>,{' '}
        <code>gesperrt</code>, <code>regelmeldungen</code>, dazu UDL-Basis, Zielkonflikte, <code>teilgruppenMethoden</code> und{' '}
        <code>zusatzphasen</code> (Gruppe mit <code>id: "regel"</code> = Regelgruppe)
      </>
    ],
    ['GET /api/differentiation/meta', 'Lernvoraussetzungs-Merkmale, Schnellprofile, Personas und Handlungsebenen'],
    [
      'POST /api/differentiation/score',
      'Deterministische Binnendifferenzierungsmatrix (116 Ausprägungen × 172 Maßnahmen, je Zelle −2..+2 Punkte, normalisiert −100..+100 %)'
    ],
    [
      'POST /api/assistant/briefing',
      <>
        Erzeugt in &lt;2 ms vorab gefilterte Prompt-Pakete (<code>translate</code>, <code>elaborate</code>,{' '}
        <code>differentiate</code>, <code>material</code>) fürs Enduser-LLM
      </>
    ],
    ['POST /api/assistant/translate', 'Hybrid LLM Freitext → Schema (mit automatischem Regel-Fallback & LRU-Cache)'],
    [
      'POST /api/assistant/elaborate',
      <>
        Entwurf mit den sieben Kernfeldern (Begriffe des Planungsprofils), Verlaufstabelle und ausformulierter Entwurf unter 4
        Leitplanken; <code>regelmeldungen</code> des Plans stehen mit Regel, Wirkung und Grundlage unter Reflexion.
        Mit <code>mode: &quot;schnell&quot;</code> sofort und ohne LLM; ohne verbundenes LLM kommt dieselbe Fassung mit <code>hinweis</code>
      </>
    ],
    ['POST /api/assistant/differentiate', 'Maßnahmen je Phase und Gruppe: mit mode "schnell" direkt aus der Binnendifferenzierungsmatrix, sonst von der KI verfeinert'],
    ['POST /api/assistant/material', 'Material je Phase (Arbeitsblatt, Quiz, Checkliste, Karten): mit mode "schnell" als Vorlage ohne LLM, sonst vom KI-Materialgenerator'],
    ['POST /api/assistant/material/stream', 'Wie /api/assistant/material, der Text kommt schon während des Schreibens (NDJSON: text …, dann ende oder fehler)'],
    [
      'POST /api/oer/wlo-search',
      <>
        Live-OER-Suche auf WirLernenOnline Prod (<code>redaktion.openeduhub.net</code>); Treffer im Kachel-Format und mit den
        bisherigen Feldern. Filter: <code>fach</code>, sonst <code>fachbereich</code> (alle OEH-Fächer des Bereichs), dazu{' '}
        <code>bildungsstufe</code> und <code>inhaltstyp</code>. Mit <code>methode</code> (Kennung) stehen Treffer der Materialart, die
        die Methode braucht, vorn; andere bleiben in der Liste (Antwortfeld <code>vorrang</code>)
      </>
    ],
    [
      'POST /api/oer/phasenmaterial',
      <>
        Material aus WirLernenOnline für die Phasen eines Plans auswählen: <code>phasen</code> (<code>key</code>,{' '}
        <code>methode</code>), <code>thema</code>, dazu Fach und Stufe. Je Phase meist eines, höchstens zwei; Phasen ohne Bedarf
        und ohne Treffer zum Thema bleiben leer und nennen den <code>grund</code>; dazu bis zu drei <code>alternativen</code> zum
        Austauschen
      </>
    ],
    ['GET /api/oer/vorschau', 'Vorschaubild eines WLO-Treffers über den Server (für die Kacheln der Web-App)'],
    ['POST /api/text-signals', 'Textsignale der Anfrage für den Baukasten der Web-App'],
    ['GET /api/contact/address', 'Kontaktadresse für Impressum und Datenschutz (gegen Adresssammler nicht im HTML)'],
    [
      'GET /api/openapi',
      <>
        OpenAPI-Beschreibung aller Pfade unter <code>/api</code>, mit Kachel-Schema <code>WloKachel</code>, Block{' '}
        <code>WloPlanBlock</code> und Parameter <code>wlo</code> von <code>/plan</code>
      </>
    ]
  ];
}

export function ApiMcpPage() {
  const { bundle, meta, setLlmSettingsOpen } = useCatalog();
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:8080';

  const mcpHttpConfig = JSON.stringify({ mcpServers: { 'fmt-methodendatenbank': { url: `${origin}/mcp` } } }, null, 2);
  const mcpStdioConfig = JSON.stringify(
    { mcpServers: { 'fmt-methodendatenbank-local': { command: 'node', args: ['apps/server/dist/mcp/stdio.js'] } } },
    null,
    2
  );

  return (
    <div className="page-section">
      <h1>API, MCP &amp; Linked Data (OER)</h1>
      <p className="muted" style={{ maxWidth: 'var(--prosa)' }}>
        Zuerst der MCP-Server mit Adresse und Werkzeugen, darunter die REST-API unter <code>/api</code>: Vokabular, Suche und
        Prüfungen, dann die Ablaufplanung.
      </p>

      <Sprungleiste
        ziele={[
          ['mcp-h', 'MCP-Server'],
          ['rest-h', 'REST-API'],
          ['ablaufplanung-h', 'Ablaufplanung'],
          ['fruehere', 'Frühere Namen']
        ]}
      />

      <section aria-labelledby="mcp-h" style={{ marginTop: 22 }}>
        <h2 id="mcp-h">MCP-Server (Model Context Protocol)</h2>
        <p style={{ maxWidth: 'var(--prosa)' }}>
          Ein KI-Client verbindet sich mit einer Adresse und erhält {MCP_WERKZEUGE.length} Werkzeuge. Sie antworten ohne
          Sprachmodell; bei komplexen Aufgaben liefern sie ein fertiges <code>llmBriefing</code> für das Sprachmodell des
          Clients. Klassifikations-Engine: <code>{meta?.embeddingsEngine || 'hybrid-bm25-trigram'}</code>.
        </p>
        <div className="split-2" style={{ marginTop: 16, alignItems: 'stretch' }}>
          <div className="card" style={{ padding: 18 }}>
            <h3>Adresse und Einrichtung</h3>
            <p style={{ fontSize: 15 }}>
              <strong>Remote Streamable HTTP:</strong> <code>{origin}/mcp</code>
            </p>
            <pre>{mcpHttpConfig}</pre>
            <p style={{ fontSize: 15, marginTop: 12 }}>
              <strong>Lokaler stdio-Start (z. B. Claude Desktop / Cursor / Antigravity):</strong>
            </p>
            <pre>{mcpStdioConfig}</pre>
          </div>
          <div className="card" style={{ padding: 18 }}>
            <h3>Werkzeuge, Ressourcen und Prompts</h3>
            <ul aria-label="MCP-Werkzeuge" style={{ paddingLeft: 18, fontSize: 15 }}>
              {MCP_WERKZEUGE.map(([name, text]) => (
                <li key={name}>
                  <code>{name}</code> – {text}
                </li>
              ))}
            </ul>
            <p style={{ fontSize: 14 }} className="muted" aria-label="Fehler der MCP-Tools">
              <strong>Fehler:</strong> Codefelder nehmen Code, Bezeichnung, <code>altLabel</code> oder Konzept-URI; was
              übersetzt wurde, steht in <code>uebersetzt</code>. Ein unbekannter Wert ergibt <code>isError: true</code> mit{' '}
              <code>{'{ fehler, feld, eingabe, vorschlaege }'}</code> (höchstens drei Vorschläge). Eigene Fehler der Werkzeuge
              tragen denselben deutschen Text wie REST (HTTP 400 mit <code>{'{ fehler, erlaubt? }'}</code>). Fehler aus der
              Schemaprüfung des MCP-SDK, etwa ein Wert außerhalb eines kleinen Steuerfelds (<code>plan_scenario</code> mit{' '}
              <code>umfang: "lang"</code>), kommen als englischer SDK-Text („MCP error -32602: Input validation error …
              expected one of …“), ebenfalls mit <code>isError: true</code>; die erlaubten Werte stehen in diesem Text und im
              Schema des Werkzeugs.
            </p>
            <p style={{ fontSize: 14 }} className="muted">
              <strong>Ressourcen:</strong> <code>fmt://catalog/summary</code> · <code>fmt://method/{'{kennung}'}</code> ·{' '}
              <code>fmt://vocab/{'{id}'}</code> · <code>fmt://facets</code> · <code>fmt://differentiation/options</code> ·{' '}
              <code>fmt://sequence-patterns</code> · <code>fmt://approaches</code>
            </p>
            <p style={{ fontSize: 14, marginBottom: 0 }} className="muted">
              <strong>Prompts:</strong> <code>design_learning_scenario</code> · <code>adapt_lesson_differentiation</code> ·{' '}
              <code>audit_lesson_plan</code>
            </p>
          </div>
        </div>
        <div className="card" style={{ padding: 18, marginTop: 16 }}>
          <h3 style={{ marginTop: 0 }}>Hinweise für KI-Clients</h3>
          <ul aria-label="Hinweise für KI-Clients" style={{ paddingLeft: 18, fontSize: 15 }}>
            <li>
              Nur die Klasse „gestützt“ beschreibt eine Passung.{' '}
              <span data-zitat>„Zu klären“, „Idee“ und „Konflikt“ nie mit „passt“, „geeignet“ oder „empfohlen“ umschreiben.</span>
            </li>
            <li>Keine Aussage über Lernwirksamkeit. Eine Klasse sagt, welche Bedingungen mit Angaben belegt sind.</li>
            <li>Fehlt die Lernhandlung, die Lehrkraft danach fragen: „{RUECKFRAGE_HANDLUNG}“ Nicht raten.</li>
            <li>Keine Angaben über einzelne Lernende senden oder erfragen; Teilgruppen nur mit Größe und Merkmal.</li>
            <li>Offene Punkte und die nächste Frage weitergeben, statt fehlende Angaben anzunehmen.</li>
          </ul>
        </div>
      </section>

      <section aria-labelledby="rest-h">
        <h2 id="rest-h" style={{ marginTop: 40, paddingTop: 26, borderTop: '1px solid var(--rule)' }}>
          REST-API
        </h2>
        <p style={{ maxWidth: 'var(--prosa)' }}>
          Alle Endpunkte stehen ohne Versionsnummer unter <code>/api</code>; <code>GET /api/openapi</code> beschreibt sie.
          Frühere Pfade antworten weiter (siehe „Frühere Namen“).
        </p>
        <SucheTeil origin={origin} />
      </section>

      {/* Die Teile darunter beschreiben die Ablaufplanung; ihre Überschriften stehen eine Stufe tiefer. */}
      <h2 id="ablaufplanung-h" style={{ marginTop: 40, paddingTop: 26, borderTop: '1px solid var(--rule)' }}>
        Ablaufplanung (ungeprüfte Ablaufvorlagen)
      </h2>
      <p style={{ maxWidth: 'var(--prosa)' }}>
        Die folgenden Endpunkte und die MCP-Werkzeuge <code>plan_scenario</code>, <code>check_plan</code>,{' '}
        <code>differentiate_plan</code> und <code>elaborate_plan</code> bedienen den Ablaufplaner. Was sie als Ablauf liefern,
        ist eine ungeprüfte Ablaufvorlage (Regel K9): Die Abläufe sind spezifiziert, aber nicht abgenommen. Die Antworten von{' '}
        <code>match</code> (Modus <code>ablauf</code>), <code>plan</code>, <code>assistant/elaborate</code> und{' '}
        <code>adapt</code> und der entsprechenden MCP-Werkzeuge sagen das im Feld <code>ablaufvorlage</code>.
      </p>
      <p className="muted" style={{ maxWidth: 'var(--prosa)' }}>
        {bundle ? `Alle ${katalogZahlenText(bundle.bausteine)}` : 'Alle Unterrichtsmethoden'}, je Vokabular eine SKOS-Datei,
        die deterministische Zuordnung in fünf Stufen mit Passungsregeln (&lt;1 ms, 0 LLM-Tokens) und die Prüfung gegen die
        Kompositionsregeln R-00 bis R-12 stehen für externe KI-Agents über <strong>MCP</strong> und{' '}
        <strong>REST / JSON-LD</strong> offen unter <strong>CC BY 4.0 (Jan Schachtschabel)</strong> bereit.
      </p>

      <section style={{ marginTop: 12 }}>
        <Klappe kopf={<h3>REST API &amp; Caching</h3>} kurz="Alle Endpunkte für Planung, Katalog und KI-Ausarbeitung, mit einem Beispielaufruf.">
          <EndpunktTabelle label="Endpunkte der Ablaufplanung" zeilen={planEndpunkte(meta)} />
          <pre>{`curl -s -X POST ${origin}/api/plan \\
  -H "Content-Type: application/json" \\
  -d '{"text":"Kooperatives Lernen 2 x 45 Minuten Klasse 7 mit DaZ-Kindern zum Thema Nachhaltigkeit"}'`}</pre>
          <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 14 }}>
            <span className="muted">Eigene KI-Anbindung direkt in der App nutzen:</span>
            <button type="button" className="btn btn-sm" onClick={() => setLlmSettingsOpen(true)}>
              KI-Einstellungen öffnen
            </button>
            <InfoKnopf thema="Eigene KI-Anbindung" rechts>
              {KI_ANBINDUNG_INFO}
            </InfoKnopf>
          </div>
        </Klappe>
      </section>

      <section style={{ marginTop: 12 }} aria-label="WLO-Inhalte im Kachel-Format">
        <Klappe kopf={<h3>WLO-Inhalte im Kachel-Format</h3>} kurz="Freie Materialien von WirLernenOnline je Phase: Felder, Parameter und ein Beispiel.">
          <p style={{ fontSize: 15, maxWidth: 'var(--prosa)' }}>
            Jeder Treffer von WirLernenOnline – aus <code>POST /api/oer/wlo-search</code>, <code>search_oer</code> und je Phase
            eines Plans – trägt dieselben Felder für eine Kachelanzeige: <code>id</code>, <code>titel</code>,{' '}
            <code>beschreibung</code> (ohne HTML, höchstens 400 Zeichen), <code>vorschaubild</code> (https-Link),{' '}
            <code>schlagworte</code>, <code>inhaltstyp</code>, <code>fach</code>, <code>bildungsstufe</code>,{' '}
            <code>lizenz</code> (z. B. „CC BY-SA 4.0“), <code>wwwurl</code> und <code>quelle</code>. Fehlt ein Wert in WLO,
            steht <code>null</code> bzw. eine leere Liste. Jede Antwort nennt einmal die <code>einordnung</code>: „Treffer der
            WLO-Suche zu Thema, Fach und Bildungsstufe; nicht fachlich auf die Methode geprüft.“
          </p>
          <p style={{ fontSize: 15, maxWidth: 'var(--prosa)' }}>
            <code>POST /api/plan</code> und <code>plan_scenario</code> nehmen dafür den freiwilligen Parameter <code>wlo</code>{' '}
            an (Voreinstellung aus). <code>true</code> wählt aus: Material nur für Phasen, deren Methode welches zum Thema braucht,
            meist eines, höchstens zwei, jedes nur einmal im Plan; leere Phasen nennen <code>wloGrund</code>. Das Material ist auch in
            Tabelle und Briefing des Plans eingearbeitet.{' '}
            <code>{'{ "proPhase": n }'}</code> (Voreinstellung 1, höchstens 6) gibt stattdessen für jede Phase die Trefferliste.
            In beiden Fällen trägt jede Zeile von <code>methodenDetails</code> das Feld <code>wloTreffer</code>, gesucht mit Thema,
            Fach und Bildungsstufe des Plans. Treffer der Materialart, die die Methode braucht (in der Trefferliste ohne Angabe an der
            Methode: nach der Funktion der Phase), stehen vorn, ohne andere auszuschließen; der Block <code>wlo</code> nennt die{' '}
            <code>suchangaben</code>. Ist WLO nicht erreichbar oder zu langsam, kommt der Plan trotzdem, mit{' '}
            <code>wlo.fehler</code> statt Treffern. Die Binnendifferenzierung bleibt davon unberührt und eigenständig nutzbar (
            <code>differentiate_plan</code> mit <code>art</code> <code>anpassen</code>, <code>matrix</code> oder{' '}
            <code>pruefen</code>; Merkmale über <code>describe_vocabulary</code> mit <code>feld: "differenzierung"</code>).
          </p>
          <pre aria-label="Beispiel WLO-Inhalte je Phase">{`curl -s -X POST ${origin}/api/plan \\
  -H "Content-Type: application/json" \\
  -d '{"text":"Mathematik Klasse 6, Bruchrechnung, 45 Minuten","umfang":"kompakt","wlo":true}'

# Auszug der Antwort
"methodenDetails": [{ "phase": "Konzept generieren oder darbieten und sichern", "kennung": "sos-modell",
  "wloTreffer": [{
    "id": "5b1d0c2e-1f4a-4c55-9a51-3e0f6f7c2a10",
    "titel": "Brüche addieren und subtrahieren",
    "beschreibung": "Arbeitsblatt mit Aufgaben zum Addieren und Subtrahieren von Brüchen, mit Lösungen.",
    "vorschaubild": "https://redaktion.openeduhub.net/edu-sharing/preview?nodeId=5b1d0c2e-…",
    "schlagworte": ["Bruchrechnung", "Addition"],
    "inhaltstyp": "Arbeitsblatt",
    "fach": ["Mathematik"],
    "bildungsstufe": ["Sekundarstufe I"],
    "lizenz": "CC BY-SA 4.0",
    "wwwurl": "https://example.org/brueche-addieren",
    "quelle": "WirLernenOnline"
  }] }],
"wlo": { "quelle": "WirLernenOnline", "einordnung": "Treffer der WLO-Suche …",
  "suchangaben": { "suchbegriff": "Bruchrechnung", "fach": "Mathematik", "bildungsstufe": "sek1", "proPhase": 2, "auswahl": "automatisch" } }`}</pre>
        </Klappe>
      </section>

      <section style={{ marginTop: 12 }}>
        <Klappe kopf={<h3>Felder der Ablaufplanung</h3>} kurz="Anfragefelder und Felder einer Methode, mit Beispielanfrage und Antwort.">
          <p style={{ fontSize: 15, maxWidth: 'var(--prosa)' }}>
            Die Anfragefelder gelten gleich für <code>POST /api/plan</code>, <code>POST /api/match</code> und das MCP-Werkzeug{' '}
            <code>plan_scenario</code>; die vollständige Liste mit Werten liefert <code>GET /api/fields</code>, die Werte je Feld{' '}
            <code>GET /api/vocabularies/:id</code>. Alte Aufrufe laufen weiter: <code>lernort</code> gilt als <code>raum</code>,
            die sechs alten Codes in <code>zielart</code> und der Raumtyp <code>fachraum</code> bleiben gültig.
          </p>
          <div className="scroll">
            <table aria-label="Felder der Ablaufplanung">
              <thead>
                <tr>
                  <th>Feld</th>
                  <th>Wo</th>
                  <th>Bedeutung</th>
                </tr>
              </thead>
              <tbody>
                {PLAN_FELDER.map(([feld, wo, text]) => (
                  <tr key={feld}>
                    <td>
                      <code>{feld}</code>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{wo}</td>
                    <td>{text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h4 style={{ marginTop: 18 }}>Weitere Anfragefelder</h4>
          <div className="scroll">
            <table aria-label="Weitere Anfragefelder">
              <thead>
                <tr>
                  <th>Feld</th>
                  <th>Bedeutung</th>
                </tr>
              </thead>
              <tbody>
                {WEITERE_ANFRAGEFELDER.map(([feld, text]) => (
                  <tr key={feld}>
                    <td>
                      <code>{feld}</code>
                    </td>
                    <td>{text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h4 style={{ marginTop: 18 }}>Felder einer Methode</h4>
          <div className="scroll">
            <table aria-label="Felder einer Methode">
              <thead>
                <tr>
                  <th>Feld</th>
                  <th>Bedeutung</th>
                </tr>
              </thead>
              <tbody>
                {METHODENFELDER.map(([feld, text]) => (
                  <tr key={feld}>
                    <td>
                      <code>{feld}</code>
                    </td>
                    <td>{text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ fontSize: 15, marginTop: 12 }}>
            <strong>Beispielanfrage:</strong>
          </p>
          <pre aria-label="Beispielanfrage der Ablaufplanung">{`curl -s -X POST ${origin}/api/plan \\
  -H "Content-Type: application/json" \\
  -d '${PLAN_ANFRAGE}'`}</pre>
          <p style={{ fontSize: 15, marginTop: 12 }}>
            <strong>Auszug der Antwort</strong> (gekürzt):
          </p>
          <pre aria-label="Auszug der Antwort">{PLAN_ANTWORT}</pre>
        </Klappe>
      </section>

      <section style={{ marginTop: 12 }}>
        <Klappe kopf={<h3>Was die KI beim Nutzer erfragen soll</h3>} kurz="Der Wortlaut der Hinweise, die der MCP-Server jeder KI mitgibt.">
          <p style={{ fontSize: 15, maxWidth: 'var(--prosa)' }}>
            Der MCP-Server gibt einer aufrufenden KI diese Hinweise mit (<code>instructions</code>). Sie gelten genauso für
            einen Aufruf über REST: Fehlt eine Pflichtangabe, nennt die Antwort sie unter <code>pflichtangaben.fehlt</code>,
            und was angenommen wurde, steht unter <code>pflichtangaben.angenommen</code>.
          </p>
          <pre aria-label="Hinweise des MCP-Servers" style={{ whiteSpace: 'pre-wrap' }}>
            {MCP_HINWEISE}
          </pre>
        </Klappe>
      </section>

      <section style={{ marginTop: 12 }}>
        <Klappe kopf={<h3>Linked Data, SKOS &amp; JSON-LD (CC BY 4.0)</h3>} kurz="Kanonische Adressen und Dateien zum Herunterladen.">
          <p style={{ fontSize: 15 }}>
            Kanonische <code>w3id.org/szenariobaukasten/</code>-Pfade (<code>/baustein/:kennung</code>, <code>/vocab/:scheme/</code>,{' '}
            <code>/ns</code>) unterstützen <code>Accept</code>-Content-Negotiation (<code>application/ld+json</code>,{' '}
            <code>text/turtle</code>, <code>text/html</code>). Alle Vokabulare lassen sich auf Deutsch und Englisch unter{' '}
            <a href={fmt4.VOKABULAR_SEITEN} target="_blank" rel="noreferrer">vocabs.szenariobaukasten.de</a> ansehen; die Adressen
            ihrer Begriffe beginnen mit <code>https://w3id.org/szenariobaukasten/vocab/</code>. Als SKOS-Datei liefert die App sie unter{' '}
            <code>/vocabs/&lt;id&gt;.ttl</code>, mit Definition, <code>altLabel</code> und Verweisen; in der ID werden{' '}
            <code>/</code> und <code>:</code> zu <code>__</code> (<code>crosswalk:oeh-faecher</code> →{' '}
            <code>crosswalk__oeh-faecher.ttl</code>).
          </p>
          <ul className="chips">
            <li><a className="btn btn-sm" href="/bausteine/katalog.jsonld" target="_blank" rel="noreferrer">katalog.jsonld</a></li>
            <li><a className="btn btn-sm" href="/context.jsonld" target="_blank" rel="noreferrer">context.jsonld</a></li>
            <li><a className="btn btn-sm" href="/ontologie.ttl" target="_blank" rel="noreferrer">ontologie.ttl</a></li>
            <li><a className="btn btn-sm" href="/vocabs/lernfunktion.ttl" target="_blank" rel="noreferrer">vocabs/lernfunktion.ttl</a></li>
            <li><a className="btn btn-sm" href="/vocabs/ansatz.ttl" target="_blank" rel="noreferrer">vocabs/ansatz.ttl</a></li>
            <li><a className="btn btn-sm" href="/vocabs/actions.ttl" target="_blank" rel="noreferrer">vocabs/actions.ttl</a></li>
            <li><a className="btn btn-sm" href="/schema/fmt.schema.json" target="_blank" rel="noreferrer">fmt.schema.json</a></li>
            <li><a className="btn btn-sm" href="/schema/anfrage.schema.json" target="_blank" rel="noreferrer">anfrage.schema.json</a></li>
          </ul>
        </Klappe>
      </section>

      <section id="fruehere" aria-labelledby="fruehere-h" style={{ marginTop: 12 }}>
        <Klappe kopf={<h2 id="fruehere-h" style={{ marginTop: 0 }}>
            Frühere Namen
          </h2>} kurz="Welche Pfade und Werkzeuge früher anders hießen oder beendet sind.">
          <p style={{ fontSize: 15, maxWidth: 'var(--prosa)' }}>
            Die früheren Pfade antworten weiter mit demselben Inhalt; sie schicken dazu <code>Deprecation: true</code> und{' '}
            <code>Link: &lt;neuer Pfad&gt;; rel="successor-version"</code>. Die früheren MCP-Werkzeuge sind in den neuen
            aufgegangen.
          </p>
          <h3>MCP-Werkzeuge</h3>
          <div className="scroll">
            <table aria-label="Frühere MCP-Werkzeuge">
              <thead>
                <tr>
                  <th>Früher</th>
                  <th>Jetzt</th>
                </tr>
              </thead>
              <tbody>
                {FRUEHERE_WERKZEUGE.map(([alt, neu]) => (
                  <tr key={alt}>
                    <td>
                      <code>{alt}</code>
                    </td>
                    <td>
                      <code>{neu}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3>REST-Pfade</h3>
          <div className="scroll">
            <table aria-label="Frühere Pfade">
              <thead>
                <tr>
                  <th>Früher</th>
                  <th>Jetzt</th>
                </tr>
              </thead>
              <tbody>
                {FRUEHERE_PFADE.map(([alt, neu]) => (
                  <tr key={alt}>
                    <td>
                      <code>{alt}</code>
                    </td>
                    <td>
                      <code>{neu}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3>Beendete Pfade</h3>
          <p>Diese Pfade antworten mit 410 Gone. Der Ersatz steht im Kopf <code>Link</code> und im Feld <code>ersatz</code>.</p>
          <div className="scroll">
            <table aria-label="Beendete Pfade">
              <thead>
                <tr>
                  <th>Früher</th>
                  <th>Ersatz</th>
                </tr>
              </thead>
              <tbody>
                {BEENDETE_PFADE.map(([alt, neu]) => (
                  <tr key={alt}>
                    <td>
                      <code>{alt}</code>
                    </td>
                    <td>
                      <code>{neu}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Klappe>
      </section>
    </div>
  );
}
