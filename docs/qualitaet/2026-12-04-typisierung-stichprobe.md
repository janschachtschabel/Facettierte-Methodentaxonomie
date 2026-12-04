# Typisierung 3.2.9: inhaltliche Stichprobe

Stand 2026-12-04. Geprüft wurden 66 der 314 Methoden nach den Definitionen der Vokabulare (Klasse, Einsatzzweck, Handlungsebene, Ansatz): alle 6 Ablaufgerüste, 3 schon auffällige Fälle, 29 von der KI korrigierte und 37 regelbasiert abgeleitete Zweckzuordnungen (zufällig, Startwert 329). Grundlage waren Name, Kurzbeschreibung und die Gründe der Zuordnung, nicht die vollen Methodentexte. Die Prüfung machte eine KI in der Rolle einer Fachdidaktikerin; sie ersetzt die vorgesehene Prüfung durch zwei Fachpersonen nicht. Die Zählung ist per Skript nachgeprüft.

## Ergebnis (ok / vertretbar / falsch)

| Kriterium | korrigiert (29) | abgeleitet (37) | gesamt (66) |
|---|---|---|---|
| Klasse | 21 / 6 / 2 | 33 / 2 / 2 | 54 / 8 / 4 |
| Hauptzweck | 24 / 5 / 0 | 31 / 1 / 5 | 55 / 6 / 5 |
| Übrige Zwecke | 25 / 4 / 0 | 20 / 7 / 10 | 45 / 11 / 10 |
| Ebene und Dauer | 24 / 5 / 0 | 31 / 2 / 4 | 55 / 7 / 4 |
| Ansatz (6 Gerüste) | 4 / 0 / 0 | 1 / 1 / 0 | 5 / 1 / 0 |

Die von der KI korrigierten Zwecke sind ohne klaren Fehler. Bei den regelbasiert abgeleiteten ist in 14 von 37 Fällen der Hauptzweck oder die Zweckliste falsch. Hochgerechnet auf die 214 abgeleiteten Methoden betrifft das grob 60 bis 100 Methoden.

## Muster

- **Anwendung zu oft:** aus Lernfunktion anwendung und act.plan an Diskussions- und Feedbackformen gehängt (Fishbowl, Debatte, Museumsgang).
- **Erarbeitung als Auffangzweck:** auch wo Lernende nichts selbst erschließen (Lautes Denken, Pair Programming).
- **Namenstreffer:** „quiz“ → Lernstand (Karikatur-Bildanalyse), „vortrag“ → Darbietung (Poster-Session), „energizer“ beim Entry-Ticket.
- **Teilzwecke ungenutzt:** wörtliche Entsprechungen im Vokabular (Fehler analysieren, fragend-entwickelndes Gespräch, arbeitsteilige Gruppenarbeit) bestimmen den Zweck nicht.
- **Organisation zu selten** (Zielvereinbarung, Coaching); **Reflexion** mit Wertereflexion verwechselt (Dilemmadiskussion).
- **Kooperation/Erarbeitung uneinheitlich:** die Korrektur setzt die kooperative Struktur nach vorn, die Regel den Inhalt.
- **Gerüste zu selten erkannt:** Freiday/Genius Hour, Station-Rotation, Mastery Learning, Lehrkunst geben einen Rahmen vor, der mit anderen Methoden gefüllt wird.
- **Ebene:** Gesprächs- und Langzeitformate mit 15–30 min stehen auf Stunde; bei mehreren Terminen entscheidet die Summendauer, nicht der Zusammenhang.

## Klare Fehler mit Vorschlag

| Methode | Quelle | Falsch | Jetzt (Klasse; Zwecke; Ebene) | Vorschlag | Begründung |
|---|---|---|---|---|---|
| Lernentwicklungsgespräch & Zielvereinbarung | abgeleitet | zwecke, ebene | Methode und Technik; Reflexion und Metakognition, Lernstand sichtbar machen und bewerten; Stunde (30 min) | zwecke: zweck.reflexion, zweck.lernstand, zweck.organisation; ebene: ebene.phase | Die Zielvereinbarung steht im Namen, der Oberzweck Organisation (Ziele setzen, Vereinbarungen) fehlt; 30 min sind laut Definition Phase, nicht Stunde. |
| Lerntagebuch mit Leitfragen (Prompts) | abgeleitet | ebene | Methode und Technik; Reflexion und Metakognition; Stunde (15 min) | ebene: ebene.phase | Ein Eintrag von 15 min ist eine Phase; Stunde (45–90 min) passt weder zur Dauer noch zum längerfristigen Charakter. |
| Schüler- & Lerncoaching | abgeleitet | zwecke, ebene | Methode und Technik; Reflexion und Metakognition, Lernstand sichtbar machen und bewerten; Stunde (30 min) | zwecke: zweck.reflexion, zweck.organisation; ebene: ebene.phase | Coaching zu Lernzielen und Zeitplanung ist Lernorganisation, nicht Lernstandserhebung; ausdrücklich kurze Gespräche von 30 min sind Phase, nicht Stunde. |
| FREI DAY / Genius Hour (freie Zukunftsprojektzeit) | korrigiert | klasse | Methode und Technik; Anwendung und Problemlösen, Lernorganisation und Steuerung; Einheit oder Reihe (1200 min) | klasse: klasse.geruest | Vollständig selbstbestimmte Projektzeit gibt nur den Rahmen vor, die Kernphasen werden mit anderen Methoden gefüllt; analog zur Projektmethode ein Gerüst (Ansatz projektbasiert). |
| Station-Rotation-Modell | korrigiert | klasse | Methode und Technik; Lernorganisation und Steuerung, Übung und Festigung; Stunde (60 min) | klasse: klasse.geruest | Die drei Stationen (Instruktion, kollaborative Anwendung, Online-Lernen) werden erst mit anderen Methoden gefüllt; analog zum Stationenlernen ein Gerüst (Ansatz zeitlich und örtlich flexibel oder wahlgesteuert). Darbietung fehlt als Zweck knapp. |
| Produktive Fehleranalyse (Fehlersuche) | abgeleitet | hauptzweck | Methode und Technik; Erarbeitung, Übung und Festigung, Lernstand sichtbar machen und bewerten; Phase oder Baustein (30 min) | zwecke: zweck.uebung, zweck.erarbeitung | Fehler analysieren und korrigieren ist wörtlich ein Teilzweck von Übung und Festigung und damit der Hauptzweck; Lernstand ist bei vorgegebenen Fehlerbeispielen nur schwach begründet. |
| Fishbowl-Diskussion | abgeleitet | zwecke | Methode und Technik; Kommunikation und Diskurs, Erarbeitung, Anwendung und Problemlösen; Stunde (45 min) | zwecke: zweck.diskurs | Reine Diskussionsform; Anwendung (Übertragen auf Fälle, Probleme, Produkte) ist nicht gedeckt und Erarbeitung nur schwach. |
| Dilemmadiskussion (Konstanzer Methode) | abgeleitet | zwecke | Methode und Technik; Kommunikation und Diskurs, Reflexion und Metakognition, Erarbeitung; Stunde (90 min) | zwecke: zweck.diskurs, zweck.erarbeitung | Werte reflektieren ist keine Reflexion des eigenen Lernens im Sinn der Definition; der Zweck Reflexion und Metakognition ist hier eine Begriffsverwechslung. |
| Arbeitsteilige Gruppenarbeit | abgeleitet | hauptzweck | Methode und Technik; Erarbeitung, Kooperation; Stunde (60 min) | zwecke: zweck.kooperation, zweck.erarbeitung | Arbeitsteilige Gruppenarbeit ist wörtlich ein Teilzweck von Kooperation; wie beim Gruppenpuzzle ist die kooperative Struktur die Form, der Inhalt variabel. |
| Lautes Denken (Cognitive Modeling) | abgeleitet | zwecke | Methode und Technik; Darbietung und Instruktion, Erarbeitung; Phase oder Baustein (15 min) | zwecke: zweck.darbietung | Die Lehrkraft modelliert, die Lernenden erschließen nichts selbst; Erarbeitung widerspricht der eigenen Definition. |
| Entry-Ticket (Eingangsdiagnose) | abgeleitet | hauptzweck | Methode und Technik; Einstieg und Aktivierung, Lernstand sichtbar machen und bewerten; Aufgabe oder Interaktion (7 min) | zwecke: zweck.lernstand, zweck.einstieg | Als Eingangsdiagnose benannt, die Vorwissen und Hausaufgabenverständnis prüft: kurzer formativer Check ist der Hauptzweck, analog zum Exit-Ticket; die Reihenfolge ist vertauscht. |
| Pro-Contra-Debatte (Jugend debattiert) | abgeleitet | zwecke | Methode und Technik; Kommunikation und Diskurs, Erarbeitung, Anwendung und Problemlösen; Stunde (60 min) | zwecke: zweck.diskurs | Reine Debattenform; Anwendung ist nicht gedeckt, Erarbeitung beträfe allenfalls die nicht beschriebene Vorbereitung. |
| Wissenschaftliche Poster-Session | abgeleitet | hauptzweck, zwecke | Methode und Technik; Darbietung und Instruktion, Anwendung und Problemlösen; Stunde (90 min) | zwecke: zweck.anwendung, zweck.gestaltung, zweck.darbietung | Lernende gestalten und verteidigen ein Produkt; das ist Produktaufgabe und Medienproduktion, nicht Instruktion. Darbietung stammt nur aus dem Namenstreffer Vortrag, Gestaltung fehlt. |
| Kriteriengeleitete Bild- & Karikaturenanalyse | abgeleitet | zwecke | Methode und Technik; Erarbeitung, Lernstand sichtbar machen und bewerten, Einstieg und Aktivierung; Phase oder Baustein (35 min) | zwecke: zweck.erarbeitung, zweck.einstieg | Lernstand ist allein über den Namenstreffer quiz begründet und inhaltlich falsch; Analysieren und Interpretieren als Hauptzweck stimmt. |
| Partnerpuzzle | abgeleitet | hauptzweck | Methode und Technik; Erarbeitung, Kooperation; Stunde (45 min) | zwecke: zweck.kooperation, zweck.erarbeitung | Baugleich zum Gruppenpuzzle (gegenseitig erklären), dort steht Kooperation zu Recht vorn; die Reihenfolge ist inkonsistent. |
| Training sozialer Fertigkeiten | abgeleitet | ebene | Methode und Technik; Übung und Festigung, Darbietung und Instruktion, Anwendung und Problemlösen; Block (360 min) | ebene: ebene.einheit | Kurze, wiederkehrende Einheiten sind kein zusammenhängender Block; 360 min verteilen sich über Wochen. Rollenspiel (Erfahrung) wäre statt Anwendung naheliegend. |
| Mastery Learning (Zielerreichendes Lernen nach Bloom) | abgeleitet | klasse | Methode und Technik; Übung und Festigung, Lernstand sichtbar machen und bewerten; Einheit oder Reihe (900 min) | klasse: klasse.geruest | Kurs- und Einheitenmodell aus Zielen, Checks und Korrektivschleifen; die Instruktions- und Übungsphasen werden mit anderen Methoden gefüllt, also Gerüst (Ansatz übend und festigend). |
| Pair Programming mit Live Coding | abgeleitet | zwecke | Methode und Technik; Kooperation, Darbietung und Instruktion, Erarbeitung; Stunde (45 min) | zwecke: zweck.kooperation, zweck.darbietung, zweck.uebung | Nach dem Vormachen lösen die Paare eine ähnliche Aufgabe; das ist Üben an Musteraufgaben, nicht Erarbeitung. Die Fachbindung an Informatik macht die Klasse zum Grenzfall von Frage 1. |
| Fragend-entwickelndes Unterrichtsgespräch | abgeleitet | zwecke | Methode und Technik; Erarbeitung; Phase oder Baustein (35 min) | zwecke: zweck.erarbeitung, zweck.diskurs | Das Vokabular führt Fragend-entwickelndes Gespräch wörtlich als Teilzweck von Kommunikation und Diskurs; dieser Oberzweck fehlt. |
| Lehrkunst (Exemplarisches Lehrstück) | abgeleitet | klasse | Methode und Technik; Erarbeitung, Anwendung und Problemlösen; Einheit oder Reihe (540 min) | klasse: klasse.geruest | Die Beschreibung legt keine Schritte der Beteiligten fest; allgemein ist Lehrkunst ein Einheitengerüst (Ansatz entdeckend), ein einzelnes Lehrstück wäre ein ausgearbeiteter Plan. |

## Empfehlung an das Paket

1. Die abgeleiteten Zwecke wie die korrigierten von einer KI nachbessern lassen (dort ohne klaren Fehler), mit den Teilzwecken als Belegen.
2. Namensmuster „quiz“, „vortrag“, „energizer“ nur noch als Hinweis, nicht als Punkte.
3. Frage 2 (Kernphase mit anderer Methode gefüllt) für Rahmenformate erneut stellen.
4. Ebene aus der Dauer je Termin, Formate über mehrere Termine als Einheit.
5. Danach die vorgesehene Prüfung durch zwei Fachpersonen.

Die Daten der App sind unverändert; Korrekturen gehen als Vorschlag an Jan.
