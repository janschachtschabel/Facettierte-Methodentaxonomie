# Kontrollanzeige „Warum dieser Vorschlag?“

**Wunsch (Jan, 2026-12-25):** In einem zugeklappten Bereich soll zur Kontrolle stehen, was die App aus der Anfrage klassifiziert hat, zunächst auf der Ebene der Ketten und Abläufe.

**Ziel:** Bei einem unpassenden Ablauf ist in wenigen Sekunden zu sehen, ob falsch gelesen oder falsch gewählt wurde. Nicht Ziel: Änderung der Planung.

**Erweiterung (Jan, 2026-12-25, 22:30):** Auch die Wahl von Kette, Ansatz, Ablauf und Methoden soll aufklappbar begründet werden, zum Nachprüfen.

## Ansätze
1. **Aufklappbereich im Baukasten, Lesung kommt mit `/api/text-signals`** (gewählt): keine zweite Modellabfrage, zeigt auch unsichere und übergangene Lesungen.
2. Beim Aufklappen `/api/classify` fragen: kein Servercode, aber zweite Lesung und keine unsicheren Werte.
3. Info-Knopf mit Karte: für rund zwanzig Zeilen zu klein.

## Verhalten
- Zugeklappt im Schritt Vorhaben unter „Verstanden“ und im Schritt Methoden vor „Angaben und Hinweise“; nur nach einem Vorschlag, nicht bei geladenen Szenarien.
- Oben: gewählter Ablauf und warum (Satz des Kerns, sonst Kurztext je `kettenGrund`).
- Tabelle der neun Merkmale der Kettenwahl: Wert und Herkunft (von dir gewählt, aus dem Text, lokales Modell mit Prozent, Sprachmodell). Unsicheres (unter der Schwelle) steht als nicht verwendet da; weicht die Lesung vom benutzten Wert ab, wird sie genannt.
- Darunter die übrigen Merkmale des Modells, darunter sein eigener Vorschlag für den Ablauf, als nicht verwendet gekennzeichnet.
- Ohne Modell sagt der Bereich das und zeigt nur Text und Auswahl.

## Technik
- Server: `textsignale()` gibt `lesung: { modell, schwelle, merkmale }` mit. Planung und Felder bleiben unverändert.
- Web: reine Funktion `erkannteMerkmale()` in `planner/erkannt.ts`, Anzeige `components/baukasten/ErkannteMerkmale.tsx`. Der Stand (Auswahl, Sprachmodell-Felder, Lesung) wird beim Vorschlag festgehalten.
- Kern: Jeder Schritt des Ablaufs trägt `begruendung` (`gruendeFuer` in `zuordnung.ts`): zutreffende Signale aus `rankOf` dafür und dagegen, Platz unter den Kandidaten, davor ausgeschiedene mit Grund, die nächsten drei. Nur Auskunft, sie entscheidet nichts. Wer in `rankOf` ein Signal ändert, zieht `gruendeFuer` nach.
- Die Begründung steht auch in den Antworten von `/api/match` und `plan_scenario` (Kandidaten).
- Über die Kette entscheiden die Merkmale (Jan, 2026-12-25). Die direkte Schätzung des Modells (`lesung.merkmale.kette`) steht nur als Kontrolle da, wenn sie sicher ist und abweicht. Wählt die ältere gelernte Kettenwahl, sagt der Text, dass keine Merkmale die Wahl tragen.
- Tauscht jemand danach eine Methode, bleibt die Begründung des Vorschlags mit dem Hinweis „inzwischen ersetzt“.
