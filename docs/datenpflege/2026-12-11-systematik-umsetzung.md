# Umsetzung der Literaturprüfung (11.12.2026)

Grundlage: Bericht und Nachtrag der Literaturprüfung (Projektablage `systematik-pruefung/`), Plan
`docs/superpowers/plans/2026-12-11-systematik-umsetzung.md`. Freigabe: Jan, 11.12.2026 13:18/13:19.

## Was umgesetzt ist

| Etappe | Inhalt | Wirkung auf die Planung |
|---|---|---|
| 1 Konsistenz | `fmt4/konsistenz.ts`, Regeln K2–K11, Test hält „fehler“ bei null; Bericht `npx tsx scripts/fmt4/konsistenz.mts [--liste]` | keine |
| 1 Daten | 8 aktive Ablaufmuster mit Nachweisschritt (regelbasiert, Begründung, als „nachgetragen“ gekennzeichnet), 3 mit Zielart; Handlungsebene für 19 Methoden aus Reichweite und Dauer | keine |
| 2 Herkunft | `fmt4/vermerk.ts`: Herkunftsgruppe, Art (KI, Person, Regel, Durchsicht), Fundstelle ja/nein, stabile ID; `/api/profiles/:kennung` liefert `vermerk` je Aussage; Prüfstand zeigt „Wer die Aussagen erstellt hat“ | keine |
| 3 Register | Feld `pflege` (51 gepflegt, 3 abgeleitet, 7 zusammengelegt, 4 Kennzeichen) mit Regel; K7 prüft die Ableitungen; KI-Rolle „keine“ gestrichen (327 Aussagen); 14 Aufgabenkontexte an die Bezugspraxis angeglichen; eine doppelte Aussage entfernt | keine (0 von 300 Plänen) |
| 4 Schritte | `fmt4/schritte.ts`: ICAP je Schritt aus den Lernhandlungen, interaktiv bei konstruktivem Schritt mit Partner/Gruppe im Text; Hauptfunktion abgeleitet; Methodenseite „Was die Schritte anregen können“ als Potenzial | keine |
| 5 Alignment | Denkstufe (Bloom) ↔ Handlungen ↔ Nachweisform, Hinweise K10/K11 und Zeile auf der Methodenseite | keine |
| 6 Qualität | 447 Risikotexte den Basisdimensionen zugeordnet (`data/entwurf/qualitaetshinweise.json`, Sprachmodell, ungeprüft; Wortmuster als Rückfall); Methodenseite gliedert Q3 | keine |
| 7 App | Systematik-Abschnitt „Wie Facetten gepflegt und geprüft werden“ | keine |

## Abweichungen vom Nachtrag (nach Messung)

- **Feedbackquelle bleibt gepflegt.** Die Feedbackbeziehung steht nur an 136 Methoden, die Quelle an 339; eine Ableitung würde 203 Methoden die Quelle nehmen. K7 meldet Widersprüche als Hinweis (heute 28).
- **„KI nötig“ bleibt gepflegt.** Der Nachtrag nahm „KI nötig ⇔ KI-Rolle“ an. Tatsächlich gilt nur „KI nötig ⇒ KI-Rolle“ (7 von 7); 22 weitere Methoden nennen KI-Rollen für freiwillige Nutzung. K7 prüft die Richtung, die gilt.
- **Vorwissen entfällt nicht.** Die drei Aussagen tragen belegte Ausschlüsse (Expertise-Reversal, Große & Renkl 2007, Kalyuga u. a. 2003, Alfieri u. a. 2011) und wirken als Filter; sie bleiben als Kennzeichen.
- **Reichweite ist nicht eindeutig ableitbar** (Phase → r1 oder r2). Sie bleibt Feld, K6 prüft erlaubte Paare.
- **Zusammengelegte Facetten bleiben als Feld**, bis der Planer umgestellt ist; das Register nennt ihr Ziel (`pflege_in`).
- **Ereignisbindung der Muster (konstitutiv/begründet/üblich) nicht befüllt**: eine Ableitung aus der Rolle (Haupt/Rand) wäre inhaltlich falsch.

## Messung

300er-Lauf (`FMT_E5_MODEL_DIR=none`, main 4c6d889 gegen diesen Stand): 120/469 Fehlbesetzungen, 9/1589 fachfremd, 149 verschiedene Methoden, Top-3-Anteil 23,2 % – vorher wie nachher, **0 von 300 Plänen geändert**. Ein Modellurteil war daher nicht nötig.

Konsistenzhinweise (Pflegebedarf, nicht Fehler): K2 64 · K3 26 · K5 65 · K6 3 · K7 34 · K8 7 · K9 61 · K10 64 · K11 15.

## Offen (Ausbau, nicht in diesem Schritt)

Zuteilung bei Differenzierung (P15), Schleifen über Ablaufoperatoren (P19), braucht/erzeugt je Schritt (P17), Plätze für 26 Gerüste (K3), Begründung für 65 spezialisierte Methoden ohne Anlass oder Fach (K5), Prüfung der regelbasierten Nachweisschritte und Qualitätszuordnung durch Fachpersonen.
