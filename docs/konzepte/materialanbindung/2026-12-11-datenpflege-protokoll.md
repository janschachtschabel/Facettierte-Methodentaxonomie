# Datenpflege Materialangaben (M1–M3), Entwurf

Stand 2026-12-11. Grundlage: Vorabkonzept Materialanbindung (von Jan angenommen). Die Auszeichnung liegt in `data/entwurf/materialauszeichnung.json` und wirkt nicht auf Suche und Planung.

## Was geändert wurde

- **M1 Materialbedarf:** alle 345 Methoden haben einen Bedarf aus vier Stufen (keins, standardausstattung, vorzubereiten, speziell).
- **M2 Platzhalter:** 99 Methoden hatten nur die Sammelangaben „Arbeitsblätter, Tafel oder Pinnwand“, „Arbeitsblätter, Moderationskarten“ oder „Arbeitsmaterial, Kriterienbogen“. Diese Angaben wurden in `data/fmt4/methoden/*.json` durch das ersetzt, was die Methode laut Beschreibung und Durchführung braucht. Wo nichts Besonderes nötig ist, steht „Kein besonderes Material“. Die Bausteine wurden mit `scripts/fmt4/projektion.mjs` neu erzeugt.
- **M3 Herkunft:** jede Materialangabe hat eine Herkunft (thema, vorlage, werkzeug, lernprodukt, ausstattung, allgemein). 12 Methoden mit regelbasiert unklarer Einstufung wurden von Hand eingestuft; ihr Materialtext blieb.

Die Materialtexte speisen weder Suche noch E5-Zuordnung (geprüft per Codesuche); sie erscheinen in Methodenseite, Seitenleiste, Druckansicht und KI-Briefing.

## Ersetzte Platzhalter

| Methode | Bedarf | Neue Angaben (Herkunft) |
|---|---|---|
| aktives-zuhoeren | vorzubereiten | Gesprächsanlässe oder Rollenkarten für die Übung (vorlage); Kurze Anleitung mit Satzanfängen zum Paraphrasieren (vorlage) |
| barcamp | standardausstattung | Sessionplan als großes Raster an Wand oder Pinnwand (vorlage); Moderationskarten und Stifte (ausstattung) |
| bisoziation | vorzubereiten | Zufallswörter oder Bildkarten (vorlage); Moderationskarten (ausstattung) |
| blended-learning | speziell | Online-Lernumgebung mit Selbsttests und Forum (werkzeug); Lernmaterial zum Thema für die Online-Phase (thema) |
| blitz-anwendung | vorzubereiten | Kurze Anwendungsaufgabe zum gerade erklärten Inhalt (thema) |
| british-parliamentary-debate | vorzubereiten | Streitfrage (Motion) mit kurzem Hintergrundtext (thema); Ablauf- und Redezeitkarte (vorlage) |
| catwoe-analyse | vorzubereiten | Fallbeschreibung des zu analysierenden Systems (thema); Analyseraster mit den sechs CATWOE-Blickwinkeln (vorlage) |
| chorsprechen | keins | Kein besonderes Material; Begriffe oder Sätze an der Tafel (allgemein) |
| clustering-schreiben | keins | Kein besonderes Material; Papier und Stift (allgemein) |
| collective-notebook | vorzubereiten | Gemeinsames Notizbuch oder geteiltes digitales Dokument mit Leitfrage (werkzeug) |
| computerunterstuetztes-lernen | speziell | Adaptive Übungssoftware oder Tutorsystem (werkzeug); Geräte für alle Lernenden (ausstattung) |
| cooperatives-offenes-lernen | vorzubereiten | Schriftliche Arbeitsaufträge (Assignments) mit Pflicht- und Wahlteilen (vorlage); Lernmaterial zum Thema (thema) |
| cornell-methode | vorzubereiten | Dreigeteiltes Notizblatt (Vorlage) (vorlage) |
| daltonplan | vorzubereiten | Lernpensen (Assignments) mit Zeitrahmen (vorlage); Lernmaterial je Fach (thema) |
| deduktives-erlaeutern | vorzubereiten | Regel und Beispielreihe zur Anwendung (thema) |
| deliberation | vorzubereiten | Pro- und Contra-Dossier zur Streitfrage (thema); Ablaufplan der Beratung mit Rollen (vorlage) |
| demonstration-nachmachen | standardausstattung | Geräte oder Sportgeräte für den vorgeführten Ablauf (ausstattung) |
| dialogisches-lernen | vorzubereiten | Offener Auftrag zur Kernidee (thema); Lernjournal (vorlage) |
| differenzielles-lernen | standardausstattung | Sportgeräte und Variationskarten für die Bewegungsaufgaben (ausstattung) |
| dual-praxismodul | vorzubereiten | Beobachtungs- und Reflexionsbogen für die Praxisphase (vorlage) |
| dynamische-urteilsbildung | vorzubereiten | Fallbeispiel oder Streitfrage (thema); Schrittfolge der Urteilsbildung als Arbeitsblatt (vorlage) |
| e-portfolio-kurs | speziell | E-Portfolio-Plattform mit Kommentarfunktion (werkzeug); Kriterien für Einträge und Peer-Kommentare (vorlage) |
| ecriture-automatique | keins | Kein besonderes Material; Papier und Stift (allgemein) |
| einzelarbeit-uebung | vorzubereiten | Aufgabe oder Text für die Einzelarbeit (thema) |
| entdeckendes-lernen | vorzubereiten | Vorbereitetes Problem- oder Materialfeld zum Thema (thema); Impulsfragen oder gestufte Hilfen (vorlage) |
| entry-ticket | vorzubereiten | Karte oder digitale Abfrage mit 1–3 Einstiegsfragen (vorlage) |
| epochenunterricht | vorzubereiten | Material zum Epochenthema für mehrere Wochen (thema) |
| erotematik | keins | Kein besonderes Material; vorbereitete Fragenfolge der Lehrkraft (allgemein) |
| eselsbruecken-mnemonik | keins | Kein besonderes Material; Lernstoff liegt vor (allgemein) |
| fall-simulation-osce | speziell | Fallvignette und Rollenanweisung für die Simulationsperson (thema); Prüfcheckliste für die Beobachtung (vorlage) |
| fantasiereise | vorzubereiten | Vorlesetext der Fantasiereise (thema) |
| feynman-methode | keins | Kein besonderes Material; Papier und Stift (allgemein) |
| flashcard-spaced-repetition | speziell | Karteikarten-App oder Karteikasten (werkzeug); Kartensatz zum Lernstoff (thema) |
| freewriting | keins | Kein besonderes Material; Schreibimpuls und Papier (allgemein) |
| freies-stoebern-leseecke | standardausstattung | Bücher und Sachtexte zur freien Auswahl (ausstattung) |
| freinet-druckerei | standardausstattung | Schreibmaterial und Möglichkeit zum Drucken oder Vervielfältigen (ausstattung) |
| gamification | vorzubereiten | Quest- und Fortschrittsübersicht (vorlage); Aufgaben zum Thema für die Quests (thema) |
| gebundene-musik-rhythmus | keins | Kein besonderes Material; Körper als Instrument (allgemein) |
| gemeinschaftliche-wissenskonstruktion | vorzubereiten | Gemeinsame Wissensfläche (Wand oder digitales Board) (werkzeug); Leitfrage oder Phänomen zum Thema (thema) |
| gruppenarbeit-klassisch | vorzubereiten | Material zu den Teilthemen je Gruppe (thema); Rollenkarten (vorlage) |
| handlungsorientiertes-projekt | vorzubereiten | Handlungsauftrag mit realem Bezug (thema); Planungs- und Reflexionsbogen (vorlage) |
| herausforderung-projekt | vorzubereiten | Planungsbogen mit Budget und Sicherheitsregeln (vorlage) |
| induktives-entdecken | vorzubereiten | Kontrastierte Beispielreihe zum Thema (thema) |
| interaktives-whiteboard | speziell | Digitales Whiteboard mit Zugängen für alle (werkzeug) |
| jenaplan-kreis | keins | Kein besonderes Material (allgemein) |
| just-in-time-teaching | speziell | Online-Vorbereitungsaufgaben mit Abgabe vor der Stunde (werkzeug); Lesetext oder Video zum Thema (thema) |
| ki-lernbegleiter-adaptiv | speziell | Konfigurierter KI-Tutor mit Leitplanken (werkzeug); Mastery-Check ohne KI (vorlage) |
| ki-prompt-werkstatt | speziell | Zugang zu einem Sprachmodell (werkzeug); Prüfraster für KI-Ausgaben (vorlage) |
| ki-simulationsdialog | speziell | Chatbot mit Rollenvorgabe und Leitplanken (werkzeug); Quellen zur Rolle zum Abgleich (thema) |
| kollegiale-fallberatung | vorzubereiten | Ablaufkarte der sechs Phasen mit Rollen (vorlage) |
| kraftfeldanalyse | vorzubereiten | Veränderungsvorhaben oder Fall (thema); Kraftfeld-Raster (vorlage) |
| kreatives-schreiben | vorzubereiten | Schreibimpuls zum Fachinhalt oder Stoff (thema) |
| kriteriales-rubric | vorzubereiten | Bewertungsraster (Rubric) mit Stufenbeschreibungen (vorlage) |
| lautleseverfahren | vorzubereiten | Lesetexte passender Schwierigkeit (thema) |
| lehrfilm-rezeption | vorzubereiten | Kurzer Lehr- oder Dokumentarfilm (thema); Beobachtungsaufträge (vorlage) |
| lehrgang | vorzubereiten | Aufbauende Lernschritte mit Übungen (thema) |
| lehrkunst | vorzubereiten | Schlüsselphänomen oder Originaltext des Lehrstücks (thema) |
| lernen-am-modell | keins | Kein besonderes Material; Vormachen durch die Lehrkraft (allgemein) |
| lernentwicklungsgespraech | vorzubereiten | Gesprächsleitfaden und Zielvereinbarungsbogen (vorlage) |
| lernfeld-curriculum | vorzubereiten | Berufliche Lernsituation mit Handlungsauftrag (thema) |
| lernpodcast-hoeren | vorzubereiten | Podcast oder Hörbeitrag zum Thema (thema); Höraufträge (vorlage) |
| loci-methode | keins | Kein besonderes Material (allgemein) |
| microlearning-impuls | speziell | Kurze digitale Lerneinheit zum Konzept (thema) |
| microteaching | standardausstattung | Kriterienbogen für die Rückmeldung (vorlage); Gegebenenfalls Videoaufnahme (ausstattung) |
| model-united-nations | vorzubereiten | Länderprofile und Positionspapiere (thema); Geschäftsordnung der Konferenz (vorlage) |
| mooc-kursformat | speziell | Online-Kursplattform (werkzeug); Erklärvideos und Tests zum Thema (thema) |
| morphologischer-kasten | vorzubereiten | Leeres Parameter-Raster (Zwicky-Box) (vorlage) |
| netzplantechnik-projekt | vorzubereiten | Liste der Arbeitspakete mit Dauern (thema); Netzplan-Vorlage (vorlage) |
| nominal-group-technique | standardausstattung | Karten für Einzelideen und Punkte zum Bewerten (ausstattung) |
| osborn-checkliste | vorzubereiten | Osborn-Fragenkatalog (vorlage) |
| parlamentssimulation | vorzubereiten | Gesetzentwurf und Fraktionsrollen (thema); Ablaufplan des Verfahrens (vorlage) |
| partnerarbeit | vorzubereiten | Klar umrissene Aufgabe zum Thema (thema) |
| peer-assessment | vorzubereiten | Kriterienbogen für die Begutachtung (vorlage) |
| planspiel-simulation-computer | speziell | Digitale Simulation oder virtuelles Labor (werkzeug); Erkundungsaufträge (vorlage) |
| pomodoro-lernzyklus | standardausstattung | Timer (ausstattung) |
| produktives-lernen | vorzubereiten | Praxislerntagebuch und Reflexionsbogen (vorlage) |
| programmierte-unterweisung | speziell | Programmierte Lernsequenz mit Rückmeldung (Heft oder Software) (thema) |
| provokationstechnik | keins | Kein besonderes Material (allgemein) |
| referat | vorzubereiten | Leitfragen und Kriterien für das Referat (vorlage); Quellen zum Teilthema (thema) |
| relevanzbaum | vorzubereiten | Gesamtziel oder Problem als Ausgangspunkt (thema); Baum-Vorlage (vorlage) |
| reverse-brainstorming | standardausstattung | Moderationskarten (ausstattung) |
| scamper | vorzubereiten | SCAMPER-Leitfragen (vorlage); Ausgangsprodukt oder Problem (thema) |
| schneeball-verfahren | keins | Kein besonderes Material; Leitfrage und Papier (allgemein) |
| selbstevaluation-bogen | vorzubereiten | Selbstevaluationsbogen mit Kriterien (vorlage) |
| selbstorganisiertes-lernen | vorzubereiten | Lernplan mit Phasen (vorlage); Lernmaterial zum Thema (thema) |
| spiral-wiederholung | vorzubereiten | Mischfragen aus früheren Stunden (thema) |
| stegreiftheater | vorzubereiten | Situationskarten (vorlage) |
| storytelling | vorzubereiten | Geschichte mit Figur, Konflikt und Wendepunkt (thema) |
| supervision-gruppe | vorzubereiten | Ablauf- und Rollenkarte (vorlage) |
| survey-feedback | vorzubereiten | Kurzer Fragebogen (Papier oder digital) (vorlage) |
| synektik | vorzubereiten | Ablaufkarte mit Analogiefragen (vorlage) |
| tafelbild-entwicklung | standardausstattung | Tafel oder digitale Tafel (ausstattung) |
| tandem-lernen | vorzubereiten | Gesprächs- und Aufgabenkarten für das Tandem (vorlage) |
| thinking-at-the-edge | vorzubereiten | Schrittkarte mit Reflexionsfragen (vorlage) |
| uebung-variation | vorzubereiten | Aufgabenserie mit gezielt veränderten Parametern (thema) |
| ursache-wirkungs-diagramm | vorzubereiten | Fischgräten-Vorlage (vorlage) |
| vorlesung-klassisch | standardausstattung | Präsentationsfolien (vorlage); Beamer (ausstattung) |
| zukunftskonferenz | standardausstattung | Große Wandflächen, Moderationskarten und Stifte (ausstattung) |
| zwei-sterne-ein-wunsch | standardausstattung | Kriterien zur Aufgabe (vorlage) |

## Von Hand eingestuft (Material unverändert)

| Methode | Bedarf | Herkunft je Angabe |
|---|---|---|
| bestimmungsuebung | speziell | vorlage, thema, ausstattung |
| concept-cartoon | vorzubereiten | thema |
| cool-down-auswertung | standardausstattung | vorlage |
| dilemmadiskussion | vorzubereiten | thema |
| erfindungsaufgabe | vorzubereiten | thema |
| freispiel-primar | standardausstattung | ausstattung |
| fuenf-e-zyklus | vorzubereiten | allgemein |
| gruppenrallye | vorzubereiten | thema, thema, vorlage |
| modellexperiment | speziell | ausstattung, vorlage |
| stationenlernen | vorzubereiten | thema, vorlage |
| strukturierte-kontroverse | vorzubereiten | thema |
| vokabeltest-kurzkontrolle | vorzubereiten | thema |

## Grenzen

Die Texte und Einstufungen sind modellgestützt aus Kurzbeschreibung und Durchführung abgeleitet und fachlich ungeprüft. Die übrigen 234 Methoden behalten die regelbasierte Herkunftseinstufung aus Beilage A; dort sind Fehleinstufungen möglich.

## M4: Materialplätze für die meistgenutzten Methoden

Für die 50 in der 300er-Messung (app-etappe2) am häufigsten geplanten Methoden haben alle 35 Methoden mit Bedarf „vorzubereiten“ oder „speziell“ Materialplätze je Ablaufschritt (Funktion, Herkunft, je, höchstens zwei Anforderungen). Dabei wurden 14 regelbasierte Einstufungen berichtigt, etwa Würfel als Ausstattung statt Thema, Fachtext als Thema statt Werkzeug, Stoppuhr und Karteikarten als Standardausstattung.

Berichtigte Einstufungen: aufwaermen, drei-schritt-interview, elevator-pitch, exit-ticket, freihandexperiment, fuenf-finger-feedback, kooperatives-skript, lautes-denken, numbered-heads-together, peer-tutoring, rollenspiel, soziometrie-aufstellung, text-exzerpieren, vortrag-prompts.

## Kontrollmessung (300 Szenarien)

`npx tsx scripts/fmt4/messung-300.mts materialentwurf` → `evaluation/fmt4/materialentwurf.json`. Gegen den letzten Stand (`facetten-nachtrag.json`): alle Kennzahlen gleich, 0 von 300 Plänen anders. Gegen `app-etappe2.json` weichen 4 Pläne ab; das ist die bekannte Änderung durch den Facetten-Nachtrag (PR 62), nicht dieser Entwurf. Die Materialangaben und die Auszeichnung wirken also nicht auf die Planung.

## Nach der Gegenprüfung (Fable 5.2)

Die Prüfung meldet jetzt auch Widersprüche zwischen Bedarf und Herkunft („keins“ nur mit allgemeinem Material oder Lernprodukten, „standardausstattung“ ohne Themenmaterial, Vorlage oder Werkzeug, „speziell“ nur mit Werkzeug oder Ausstattung) und Plätze, deren Herkunft bei keiner Materialangabe steht. Dadurch wurden 31 Einstufungen berichtigt, etwa Nadeln und Tische als allgemein bzw. Ausstattung statt Thema, 6-3-5-Blätter und Feedbackbögen als Vorlage, Schreib- und Mathekonferenz, Textlupe und Rubric-Feedback als „vorzubereiten“, Experiment, Black Box und Modellbildung als „speziell“. Methoden, die Papier und Stift brauchen, stehen nicht mehr auf „keins“, sondern auf „standardausstattung“ (die Definition von „keins“ schließt Notizen aus). Materialplätze: Aufwärmen ohne Platz, induktive Beispielreihe als Untersuchungsgegenstand, kooperatives Skript „in gleichwertige Teile teilbar“, Protokollvorlage im Experiment ab Schritt 3; Erotematik, Two Stars and a Wish und Cool-down erhielten Plätze.
