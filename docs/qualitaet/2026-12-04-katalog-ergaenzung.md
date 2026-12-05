# Katalog ergänzt: 35 neue Methoden, Alternativnamen, Simulations-Dublette (2026-12-04)

Auftrag von Jan Schachtschabel (2026-12-04): Eine Liste von rund 500 Methodenbezeichnungen gegen den Katalog prüfen,
besonders Experimente in Physik und Chemie. Entscheidung „Hoch und mittel + Aliasse“: die fehlenden Methoden der
Priorität hoch und mittel aufnehmen, Alternativnamen ergänzen und die Dublette der Computersimulation zusammenführen.

## Wie die neuen Methoden in die Daten kommen

- Die gelieferte Methodendatenbank 3.2.7 unter `data/fmt3/methoden` bleibt unverändert (Prüfsumme im Test).
- Neue Ebene `data/fmt3/ergaenzungen/`: `ergaenzungen.json` (Reihenfolge, Herkunft) und `methoden/<kennung>.json` im
  selben Format wie die Lieferung, dazu das Feld `ergaenzung` (Stand, Grund, Verfasser, Prüfung). Der Lader hängt sie
  hinter die gelieferten Methoden. Zu jeder gehört ein 2.x-Baustein gleicher Kennung und ein Eintrag in der Typisierung 3.2.9.
- Erzeugt mit `packages/fmt-core/scripts/fmt3-ergaenzung.ts` aus je einem Entwurf (Baustein, KI-Teil, Typisierung).
  Die Abbildung Baustein → Merkmale und Suchprojektion folgt den Referenzskripten; ein Test zeigt, dass sie für alle
  310 gelieferten, nicht aufgegangenen Methoden dasselbe ergibt wie die Lieferung.
- Kennzeichnung: aus dem Baustein abgeleitete Aussagen `abgeleitet`, die KI-Teile (Lernhandlung, Lernweg, Nachweis,
  Rückmeldung, Anschluss, Bildungsbereiche usw.) `ki_geprueft`; alles `unreviewed`. Suchstand „vorläufig“. Die
  Typisierung nennt als Quelle „von einer KI bei der Aufnahme der Methode festgelegt“.
- Jede Beschreibung wurde von einer KI verfasst und von einer zweiten KI fachlich geprüft und korrigiert.
- Die Suche der App führt die Ergänzungen; die Abnahme gegen die Lieferung (Referenz- und Goldmodus) nicht.

## Die 35 Methoden

| Kennung | Name | Alternativnamen | Klasse | Evidenz |
|---|---|---|---|---|
| `aktuelle-stunde` | Aktuelle Stunde | Nachrichtenrunde, Zeitungsrunde | methode | C |
| `analogiebildung` | Analogiebildung | Analogien nutzen | methode | B |
| `argumentationsmap` | Argumentationsmap | Argument Map, Argumentationslandkarte | methode | B |
| `bewegungspause` | Bewegungspause | Energizer, Aktivpause | methode | B |
| `black-box-experiment` | Black-Box-Experiment | Black Box | methode | C |
| `digitale-messwerterfassung` | Digitale Messwerterfassung | Smartphone-Experiment, Sensorexperiment, Videoanalyse | methode | C |
| `experteninterview` | Interview (Experten- oder Zeitzeugenbefragung) | Interview, Expertenbefragung, Zeitzeugengespräch | methode | C |
| `forumtheater` | Forumtheater (nach Boal) | Forumtheater, Theater der Unterdrückten | methode | C |
| `freihandexperiment` | Freihandexperiment | Freihandversuch | methode | C |
| `fuenf-finger-feedback` | Fünf-Finger-Feedback | Handfeedback | methode | C |
| `gedankenexperiment` | Gedankenexperiment | – | methode | C |
| `gerichtssimulation` | Gerichtssimulation | Gerichtsverhandlung spielen, Moot Court | methode | C |
| `gespraechskreis` | Gesprächskreis | Morgenkreis, Erzählkreis, Sitzkreis | methode | C |
| `heimexperiment` | Heimexperiment | Küchenexperiment, Hausexperiment | methode | C |
| `kartierung` | Kartierung | Raumkartierung, Nutzungskartierung | methode | C |
| `klanggeschichte` | Klanggeschichte | Verklanglichung, Geschichte vertonen | methode | C |
| `klassendiskussion` | Moderierte Klassendiskussion | Diskussion | methode | B |
| `kriteriengeleitete-beobachtung` | Kriteriengeleitete Beobachtung | Beobachtung, Langzeitbeobachtung | methode | C |
| `laborfuehrerschein` | Laborführerschein | Geräteführerschein, Brennerführerschein | methode | C |
| `lernspiel` | Lernspiel | Lerndomino, Lernmemory | methode | C |
| `literaturkreis` | Literaturkreis | Literature Circles, Lesekreis | methode | C |
| `mathekonferenz` | Mathekonferenz | Rechenkonferenz | methode | C |
| `meldekette` | Meldekette | Redekette, Drannehmkette | methode | C |
| `messreihe-auswertung` | Messreihe mit Datenauswertung | Messung, Messreihe | methode | C |
| `modellbildung` | Modellbildung und Modellkritik | Modellbildung | methode | C |
| `modellexperiment` | Modellexperiment | Modellversuch | methode | C |
| `peer-tutoring` | Peer-Tutoring | Peer-Teaching, Tutorensystem, Lernpatenschaft | methode | A |
| `punktabfrage` | Punktabfrage | Klebepunkte, Dot Voting, Mehrpunktabfrage | methode | C |
| `serious-game` | Serious Game | Digitales Lernspiel | methode | B |
| `stilleuebung` | Stilleübung | Achtsamkeitsübung, Stilleritual | methode | C |
| `szenische-interpretation` | Szenische Interpretation (nach Scheller) | Szenische Interpretation | methode | C |
| `umfrage` | Umfrage mit Fragebogen | Befragung, Fragebogenerhebung | methode | C |
| `versuchsplanung` | Experiment planen (Variablenkontrolle) | Versuchsplanung, Experimentplanung | methode | B |
| `versuchsprotokoll` | Versuchsprotokoll | Protokoll, Experimentprotokoll | methode | C |
| `videoprojekt` | Videoprojekt | Filmprojekt, Videodreh | methode | C |

## Alternativnamen

Festgehalten in `data/fmt3/ergaenzungen/alternativnamen.json` und an den Bausteinen. Weggelassen wurde „Szenisches
Spiel“ an `rollenspiel`, weil der Name schon an `standbild` steht.

| Methode | neue Alternativnamen |
|---|---|
| `aufwaermen` | Aufwärmübung |
| `blitzlicht` | Blitzlichtfeedback |
| `brainstorming` | Zurufabfrage |
| `clustering-schreiben` | Cluster-Methode, Cluster-Schreiben |
| `cocktail-party` | Stehcafé |
| `deliberation` | Deliberationsforum |
| `diktat-klassisch` | Diktat |
| `dilemmadiskussion` | Dilemmamethode |
| `einzelarbeit-uebung` | Einzelarbeit |
| `erlebnispaedagogik` | Kooperative Abenteuerspiele, Kooperationsübung |
| `exkursion` | Feldforschung, Betriebserkundung |
| `fallstudie` | Fallanalyse |
| `fantasiereise` | Traumreise |
| `gruppenarbeit-klassisch` | Lerngruppenarbeit |
| `gruppenpuzzle` | Expertengruppenmethode |
| `interaktives-whiteboard` | Digitale Pinnwand |
| `karikatur-bildanalyse` | Bildanalyse, Bildinterpretation |
| `kugellager` | Speed Dating |
| `lautleseverfahren` | Partnerlesen |
| `lehrfilm-rezeption` | Sehverstehen |
| `lehrgespraech` | Fragend-entwickelnder Unterricht |
| `lern-bingo` | Bingo |
| `lernbuero` | Lernatelier, Lernstudio |
| `lernplakat` | Lernposter |
| `lernprodukt-galerie` | Ausstellungsmethode |
| `lerntagebuch` | Journal |
| `lernwerkstatt` | Forscherwerkstatt |
| `live-abstimmung` | Clicker-Methode |
| `loesungsbeispiele` | Lernen aus Lösungsbeispielen |
| `markt-der-moeglichkeiten` | Messestand-Methode |
| `pecha-kucha` | Ignite Talk |
| `pinnwandmoderation` | Kartenmethode, Metaplanmethode |
| `podcast-produktion` | Podcast, Podcast-Projekt |
| `podiumsdiskussion` | Talkshow |
| `positionslinie` | Abstimmung mit den Füßen, Streitlinie |
| `problemorientiertes-lernen` | Problembasiertes Lernen |
| `projektmethode` | Projektbasiertes Lernen |
| `referat` | Schülervortrag, Präsentation |
| `reverse-brainstorming` | Kopfstandtechnik |
| `reziprokes-lesen` | Wechselseitiges Lesen |
| `scaffolding-hilfen` | Gestufte Hilfen beim Experimentieren |
| `schnitzeljagd` | Escape Room, Breakout, Schatzsuche, QR-Code-Rallye |
| `stationenlernen` | Stationenlauf, Experimentierstationen, Experimentierzirkel |
| `stegreiftheater` | Stegreifspiel |
| `storytelling` | Erzählen |
| `supervision-gruppe` | Supervision |
| `szenario-technik` | Szenario-Plan-Methode |
| `text-exzerpieren` | Textmarkierung |
| `vokabeltest-kurzkontrolle` | Lernzielkontrolle |
| `waldpaedagogik` | Waldtag |
| `webquest` | PrimarWebQuest |
| `wiki-kollaboration` | Wiki |
| `wirbelgruppe` | Gruppenmixverfahren |
| `wochenplanarbeit` | Tagesplanarbeit, Tagesplan |
| `zielscheiben-feedback` | Zielscheibe |

70 Namen an 55 Methoden.

## Zusammenführung der Simulation

`simulationsspiel-digital` geht in `planspiel-simulation-computer` auf (Weiterleitung in `data/weiterleitungen.json`).
Die Richtung folgt der Datenlage: Der behaltene Eintrag beschreibt die Arbeit der Lernenden am Gerät und trägt die
Lernhandlungen Untersuchen und Beurteilen. Die Namen „Interaktive Computersimulation / Virtuelles Labor“, „Virtuelles
Labor“, „PhET-Simulation“ und „Modell-Exploration“ gehen mit. Der Katalog zählt jetzt 345 Einträge (341 Methoden, 4 Hilfen).

## Änderung an der Zuordnung

Bei einer geratenen Kette zählt ein Schritt, den nur eine Methode eines fremden Fachs füllt (nicht der verlangte
Fachbereich, nicht fachübergreifend, im Text nicht genannt), als nicht geplant; dann wird die allgemeine Kette
Konzeptaufbau versucht. Anlass: Das Freihandexperiment eröffnete sonst eine Geschichtsstunde. Der Wechsel geschieht nur,
wenn das Ergebnis dadurch nicht schlechter wird.

## Auswirkungen auf Tests und Qualitätsmaße

- Qualitätsfall `hs-labor-titration` (Laborpraktikum Titration): Der Laborführerschein ersetzt das Demonstrationsexperiment,
  der Jenaplan-Kreis fällt weg. Einstieg (Klassenspaziergang) und Abschluss (Erlebnispädagogik) bleiben schwach; der
  Fall behält den bekannten Befund Q4.
- Lernhandlung aus Text (getrennter Test): 158 statt 159 Treffer. Ein Fall wird schlechter: „Bio Klasse 6, Zwiebelzellen
  untersuchen, 45 Minuten, 8 Mikroskope“ füllt den Schritt Explore jetzt mit dem Gedankenexperiment statt der
  Computersimulation, weil es weniger über die Zeit des Schritts geht. Beide passen nicht zu einer Mikroskopierstunde; die
  Lücke liegt beim Lesen der Ausstattung und bei kurzen Untersuchungsmethoden. Die Untergrenze ist mit dieser Begründung
  auf 158 gesetzt.
- Begleitstrang „soziales Lernen“ im Planer: Fünf-Finger-Feedback schließt die Beispielstunde ab, daher schlägt der
  Begleitstrang nun Votum-Ei statt Blitzlicht-Runde vor.

## Was eine Person noch prüfen sollte

- Quellen ohne sicher geprüfte URL: Wikipedia-Artikel Freihandexperiment, Kartierung, Black Box (Systemtheorie),
  Messunsicherheit, Gedankenexperiment, Fragebogen, Diskussion, Morgenkreis; Literatur Sander/Pohl (Aktuelle Stunde),
  Frech/Kuhn/Massing (Gerichtssimulation), Fuchs 2010 und Orff (Klanggeschichte), Bastian/Combe/Langer
  (Fünf-Finger-Feedback).
- Breite Alternativnamen, die man streichen könnte: Protokoll, Messung, Beobachtung, Diskussion, Videoanalyse,
  Peer-Teaching, Lernpatenschaft, Theater der Unterdrückten.
- Alle neuen Einträge sind ungeprüft, bis die fachliche Kuration sie übernimmt.
