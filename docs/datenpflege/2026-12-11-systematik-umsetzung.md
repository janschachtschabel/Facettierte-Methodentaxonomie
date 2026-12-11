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

## Offene Punkte, zweiter Schritt (11.12.2026 nachmittags)

| Punkt | Umsetzung | Wirkung auf die Planung (300er) |
|---|---|---|
| K3 Gerüste ohne Plätze | 25 Gerüste bekommen `komposition.plaetze` aus Kernkomponenten und Schritten (`plaetze_herkunft` „regel:geruest-plaetze-2026-12-11, ungeprüft“). Gradual Release bekommt bewusst eine leere Liste: Ich-, Wir-, Ihr- und Du-Phase sind Teil der Methode, Plätze verdoppelten sie im Plan (mit Plätzen 6 Pläne verändert, u. a. Demonstration in einer Kant-Stunde). K3 meldet nur noch fehlende Angabe, nicht leere Liste. | 1 von 300 Plänen anders (Fall 135, Selbstorganisiertes Lernen mit gefüllten Plätzen Überblick und Auswertung) |
| K5 spezialisiert ohne Anlass | 10 Methoden bekommen einen Anlass (`selection.occasion`, Regel, weich, ungeprüft): Debatte, Kontroverse, Theater, Fachanker Naturwissenschaft/Technik, Rechnerraum. K5 65 → 55; die übrigen 55 brauchen eine fachliche Entscheidung. | 0 Pläne |
| P15 Zuteilung, P19 Ablaufform | `fmt4/ablaufstruktur.ts`: wer bei unterschiedlichen Angeboten wählt (aus Modus und Entscheidungsrecht: Lehrkraft 63, Lernende 81, gemeinsam 31), Ablaufoperatoren aus Texten (Wiederholungsschleife 14, freie Reihenfolge 19, parallel 7, Auswahl 4, sonst Sequenz), Gruppenbildung nur bei klarem Wort. Methodenseite zeigt eine Zeile „Ablaufform“, gekennzeichnet als abgeleitet und ungeprüft. | keine (nur Anzeige) |

Bewusst nicht umgesetzt:

- **braucht/erzeugt je Schritt (P17)** kommt mit den Materialplätzen je Schritt (Materialkonzept M4), weil beide dieselbe Schrittstruktur nutzen; eine zweite, eigene Struktur jetzt würde später zusammengeführt werden müssen.
- **Ereignisbindung der Muster** bleibt leer (siehe oben).
- **Fachliche Prüfung** der regelbasierten Angaben (Nachweisschritte, Plätze, Anlässe, Qualitätszuordnung) braucht Fachpersonen; alle Angaben sind als Regel und ungeprüft markiert.

Konsistenzhinweise danach: K2 64 · K3 0 · K5 55 · K6 3 · K7 34 · K8 7 · K9 61 · K10 64 · K11 15.

## Dritter Schritt (11.12.2026 abends)

- Strittige Typisierungsfälle und die 55 spezialisierten Methoden: von Claude entschieden, siehe `2026-12-11-strittige-faelle-entschieden.md` (K3 0, K5 0, 300er unverändert).
- **braucht/erzeugt je Schritt (P17)** zusammen mit den Materialplätzen: `fmt4/schrittfluss.ts` leitet je Schritt ab, was er braucht (Materialplatz aus dem Materialentwurf oder Ergebnis eines früheren Schritts) und was er erzeugt (Arbeitsergebnis aus `act.create`/`act.plan` oder Wörtern wie „notieren“, „gestalten“; Artefakte aus `komposition.erzeugt` am letzten erzeugenden Schritt). 227 von 345 Methoden haben einen erzeugenden Schritt, 89 einen Schritt, der ein früheres Ergebnis nutzt. Die Methodenseite zeigt es je Schritt in „Was die Schritte anregen können“. Nur Anzeige, ungeprüft.

## Offen (Ausbau)

Prüfung der regelbasierten Angaben durch Fachpersonen; eigene Klasse für Sozialformen, Werkzeuge und Hilfen (Vokabularerweiterung); Kurations- und Statusangaben im künftigen Systematik-Repo prüfen.
