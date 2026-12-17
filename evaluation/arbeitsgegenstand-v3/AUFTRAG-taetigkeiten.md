# Auftrag: Tätigkeitsangaben und Arbeitsgegenstand je Methode prüfen

Je Zeile eine Methode des Katalogs (`kennung`, `name`, `kurzbeschreibung`, `durchfuehrung`, `material`, Dauer) mit den
bisherigen KI-Angaben:
- `kern`: Kernhandlungen der Lernenden (was sie in der Methode hauptsächlich tun), höchstens 3
- `neben`: Nebenhandlungen (kommen regelmäßig vor, tragen die Methode aber nicht), höchstens 4
- `aufgabentyp`: Aufgabentyp nach Leisen (konfrontation, erarbeitung, vertiefung, uebung, transfer, reflexion), für den
  die Methode taugt; alle, die passen
- `katalog_taetigkeiten`: ältere Katalogangabe aller Tätigkeiten (nur zum Vergleich)
- `klasse`: methode, grossform, sozialform, werkzeug oder hilfe (null = fehlt)

Prüfe jede Methode selbst anhand ihrer Beschreibung und entscheide:
1. `kern`, `neben`: Stimmen sie? Fehlt eine Handlung, die Lernende in dieser Methode typischerweise ausführen, oder steht
   eine falsch? Nur Handlungen der Lernenden, nicht der Lehrkraft. Werte nur aus dieser Liste:
  - act.explore (Offen erkunden): Einen bezeichneten Gegenstand, ein Material oder Ausdrucksmöglichkeiten erproben, ohne dass dafür eine vorab bestimmte Antwort oder ein festes Produkt verlangt sein muss. Nicht: Ein bereits festgelegtes Versuchsverfahren zur Beantwortung einer konkreten Untersuchungsfrage durchführen.
  - act.observe (Beobachten): Einen bezeichneten Gegenstand gezielt wahrnehmen und relevante Merkmale aufnehmen. Nicht: Bloß anwesend sein bestätigt keine Beobachtung.
  - act.recall (Abrufen): Eine Information oder Vorgehensweise aus dem Gedächtnis verfügbar machen. Nicht: Eine Antwort in einer geöffneten Quelle abschreiben ist kein Gedächtnisabruf.
  - act.describe (Beschreiben): Merkmale oder einen Verlauf nachvollziehbar darstellen, ohne notwendigerweise Ursachen zu erklären. Nicht: Eine unbegründete Benennung der Ursache erfüllt keine verlangte Beschreibung.
  - act.explain (Erklären): Einen Zusammenhang durch nachvollziehbare Beziehungen, Gründe oder Mechanismen verständlich machen. Nicht: Die Formel nur nennen oder ein Beispiel ohne Zusammenhang zeigen genügt nicht.
  - act.compare (Vergleichen): Mindestens zwei Gegenstände anhand benannter oder zu entwickelnder Vergleichspunkte gegenüberstellen. Nicht: Zwei Texte nacheinander zusammenfassen enthält noch keinen Vergleich.
  - act.analyse (Analysieren): Einen Gegenstand unter einer Frage in Bestandteile und Beziehungen erschließen. Nicht: Einzelne Stichwörter markieren beweist noch keine Analyse.
  - act.justify (Begründen): Eine Behauptung, Entscheidung oder Vorgehensweise durch einschlägige Gründe stützen. Nicht: Eine Entscheidung ohne Gründe nennen genügt nicht.
  - act.judge (Beurteilen): Einen Gegenstand oder Vorschlag anhand expliziter oder zu begründender Maßstäbe einschätzen. Nicht: Gefallen äußern ist ohne passenden Maßstab kein fachliches Urteil.
  - act.execute_procedure (Verfahren ausführen): Eine bezeichnete regelhafte Vorgehensweise selbst praktisch oder symbolisch durchführen. Nicht: Schritte eines Verfahrens aufsagen bestätigt seine Ausführung nicht.
  - act.perform_movement (Bewegung ausführen): Eine bezeichnete körperliche Bewegungsfolge selbst ausführen. Nicht: Eine Bewegungsfolge erklären oder anschauen ersetzt ihre eigene Ausführung nicht.
  - act.investigate (Untersuchung durchführen): Eine Frage durch eine bezeichnete Untersuchung mit erhobenen oder ausgewerteten Befunden bearbeiten. Nicht: Ein Versuchsvideo ansehen ist keine eigene Durchführung des gezeigten Versuchs.
  - act.create (Ergebnis gestalten oder herstellen): Ein bezeichnetes neues Ergebnis selbst entwerfen, gestalten oder herstellen. Nicht: Ein fremdes Produkt auswählen oder konsumieren erfüllt keine eigene Herstellung.
  - act.plan (Planen): Einen begründeten Entwurf für künftige Schritte, Mittel und Bedingungen erstellen. Nicht: Einen vorgegebenen Ablauf nur befolgen ist nicht dessen eigene Planung.
  - act.monitor_adjust (Eigenes Vorgehen prüfen und anpassen): Den eigenen Arbeitsprozess anhand einer Rückmeldung oder eines Maßstabs prüfen und gegebenenfalls verändern. Nicht: Eine fremde Korrektur ohne eigene Auseinandersetzung übernehmen zeigt dies nicht.
  - act.negotiate (Aushandeln): Mit anderen Beteiligten unterschiedliche Vorschläge oder Interessen zu einer Regelung bearbeiten. Nicht: Ein vorgegebenes Ergebnis nacheinander vorlesen ist kein Aushandeln.
  - act.present (Präsentieren): Ein Ergebnis oder eine Darstellung einem bezeichneten Publikum zugänglich machen. Nicht: Ein Text im privaten Entwurf wurde noch nicht präsentiert.
  - act.read (Lesend erschließen): Einen bezeichneten Text selbst lesen; Tiefe und Ergebnis werden zusätzlich im Handlungsvertrag bestimmt. Nicht: Das Anhören einer fremden Zusammenfassung ist kein Nachweis eigener Leseflüssigkeit.
  - act.listen_watch (Eine Darbietung aufnehmen): Eine bezeichnete Audio- oder Videodarbietung oder einen Vortrag rezipieren; Kanal, eigene Verarbeitung und Ergebnis gesondert beschreiben. Nicht: Das Rezipieren allein bestätigt weder Passivität noch konstruktive Verarbeitung.
  - act.perform_artistic (Künstlerisch ausführen): Eine benannte künstlerische Ausführung selbst vollziehen, beispielsweise singen oder darstellen; Improvisation und Neuschöpfung gegebenenfalls zusätzlich binden. Nicht: Eine Aufführung betrachten ist keine eigene Ausführung.
  - act.give_feedback (Rückmeldung geben): Einer benannten Person Rückmeldung zu einem benannten Gegenstand geben; Beteiligte, Informationsgehalt und geplante Nutzung der Rückmeldung beschreiben. Nicht: Ein Lob ohne Bezug bestätigt keine begründete konstruktive Rückmeldung.
  - act.ask (Fragen stellen): Eigene Fragen zum bezeichneten Gegenstand stellen; Funktion und Qualität durch Aufgabe und Kriterien konkretisieren. Nicht: Eine organisatorische Frage ist kein Beleg für konstruktives fachliches Engagement.
2. `aufgabentyp`: alle Aufgabentypen, in denen die Methode sinnvoll einsetzbar ist. Lieber vollständig als zu eng: eine
   Methode, die zum Erarbeiten und zum Vertiefen taugt, bekommt beide.
3. `klasse`: setzen, wenn null; sonst nur ändern, wenn falsch.
4. `arbeitsgegenstand`: Woran arbeiten die Lernenden in dieser Methode? Ein bis drei Werte aus der Liste. Wenn keiner gut
   passt, `arbeitsgegenstand_fehlt` mit einem Vorschlag (Name + Definition) füllen und trotzdem den nächstliegenden Wert
   setzen. Methoden, die an jedem Gegenstand funktionieren (z. B. Sozialformen, Strukturierungshilfen), bekommen
   `"beliebig"`.
  - sachinformation: Texte, Erklärungen, Medien dienen nur als Informationsquelle.
  - werk-medium: Ein Text, Werk oder Medienprodukt wird analysiert oder gedeutet.
  - quelle-daten: Historische Quellen, Daten, Statistiken, Primärmaterial werden ausgewertet.
  - eigenes-erleben: Eigene Erfahrungen und Gefühle.
  - eigenes-produkt: Ein Produkt, das die Lernenden herstellen.
  - produkte-anderer: Arbeiten von Mitlernenden werden begutachtet.
  - koerper: Bewegung, Belastung, Körperwahrnehmung.
  - sprache: Kommunikation in einer (Fremd-)Sprache.
  - aufgaben: Übungs-, Rechen- oder Problemaufgaben.
  - versuch: Versuche, Messungen, Beobachtungen am Gegenstand.
5. `aenderung`: ein kurzer Satz, was du geändert hast und warum (leer, wenn nichts).
6. `sicher`: hoch, mittel oder niedrig.

Ausgabe: eine JSON-Zeile je Methode, gleiche Reihenfolge, in `ergebnis-NN.jsonl` (NN wie das Paket):
{"kennung":"…","kern":[…],"neben":[…],"aufgabentyp":[…],"klasse":"…","arbeitsgegenstand":[…],"arbeitsgegenstand_fehlt":null,"aenderung":"…","sicher":"hoch"}
Jede Methode selbst lesen und entscheiden, kein Skript zur Entscheidung. Am Ende Zeilenzahl und JSON prüfen.
