# Kettenfix und Methodenwahl: Messungen und Vorgehen (2026-12-16/17)

Dieser Bericht hält fest, welche Anfrageparameter die Wahl der Kette (Ablaufvorlage) und die Wahl der Methode je Kettenschritt vorhersagen, wie das gemessen wurde und welche Änderungen danach übernommen oder verworfen wurden. Er ist als Grundlage für das Taxonomie-Paper gedacht.

## 1 Datengrundlage

- **Ketten-Gold** (`evaluation/kettenfix/`): 770 Szenarien aus vier Sätzen (q = 300 synthetische API-Szenarien, w = WLO-Grundsatz, p = Prüfsatz, f = Frischsatz aus realen WLO-Unterrichtsplänen). Je Fall hat ein Gutachtermodell (Fable 5.2, blind gegen die App) die passende Kette und die akzeptablen Ketten aus 29 Ketten bestimmt. Übereinstimmung mit älteren, unabhängig erstellten WLO-Labels: 82,5 % gleiche Kette, 99,4 % gegenseitig akzeptabel.
- **Parameter-Gold**: Für dieselben Fälle wurden 40 Anfrageparameter (Zielart, Lernhandlung, Lernzielniveau, Weltbezug, Repräsentation …) als Gold annotiert, jeweils mit Quelle „im Text genannt“ oder „erschlossen“.
- **Methoden-Gold** (`evaluation/method-selection/gold/method-gold-60-v1.0.json`, aus Branch `ketten-fix-v2-sprint`): 60 Szenarien mit 259 Kettenschritten, je Schritt Primärmethode, akzeptable und ungeeignete Methoden.
- **Kandidatenpools** (`evaluation/modell-messung/paare.json`): die Kandidaten, aus denen die Engine je Schritt wählt (34 908 Schritt-Kandidat-Paare, davon 3,3 % akzeptabel).

## 2 Messverfahren

1. **Informationsanteil je Parameter**: Transinformation I(Parameter; Gold-Kette) geteilt durch die Entropie der Gold-Kette (4,02 bit), einmal mit Gold-Parameterwerten, einmal mit den Werten des Lesers (regelbasierte Texterkennung der App) und einmal bedingt auf die Kette, die die Regel bereits wählt („über Regel hinaus“).
2. **Lesegenauigkeit**: Anteil der Fälle, in denen der Leser einen Parameter überhaupt liest, und Anteil, in dem der gelesene Wert dem Gold entspricht.
3. **Modellvergleich**: Logistische Regression, 5-fach-Kreuzvalidierung, Zielgröße „gewählte Kette ist akzeptabel“. Varianten: nur Regel, Leser, Leser + Regel, + Wortanfänge, Parameter-Gold (Obergrenze), Pipeline (Parameter erst vorhersagen, dann Kette).
4. **Weglassversuch** (Ablation): Parameter-Gold ohne Zielart, je ein Parameter entfernt.
5. **Abhängigkeiten**: Cramér's V zwischen allen Parameterpaaren im Gold.
6. **Methodenstufe**: Akzeptanzquote je Methodenmerkmal und Passungsmerkmal Schritt↔Methode; bedingtes Logit je Schritt (Softmax über den Kandidatenpool, 5-fach-CV nach Szenario) mit Weglassversuch je Merkmalsgruppe.
7. **Blindvergleich ganzer Pläne**: Für jede Engine-Änderung werden alle 770 Szenarien wie `/api/v1/plan` geplant (`scripts/kettenfix/plaene.mts`, ohne E5). Nur geänderte Pläne gehen in Pakete (`pakete.py`), A/B zufällig, Schlüssel außerhalb des Paketordners. Gutachter (Fable 5.2) urteilen ohne Kenntnis der Version; Auswertung mit Vorzeichentest (`auswerten.py`). Übernommen wird nur, was im Blindurteil gewinnt.

## 3 Ergebnisse Kettenwahl

### 3.1 Welche Parameter tragen

Die Regelkette allein erklärt 23,9 % der Entropie der Gold-Kette. Mit Gold-Parametern erreicht ein Modell 81,5 % akzeptable Ketten, mit den tatsächlich gelesenen Werten 66,0 % (Leser + Regel) bzw. 71,9 % mit zusätzlichen Wortanfängen. **Der Engpass ist das Lesen, nicht die Statistik.**

- Stärkste Einzelparameter (Info Gold): Zielart 28,8 %, Lernhandlung 21,4 %, Fachbereich 17,3 %, Lernzielniveau 15,8 %, Ansatz 12,8 %, Lernfunktion 9,8 %, Weltbezug 7,9 %, Repräsentation 7,5 %.
- Ungelesene, aber informative Parameter: Lernzielniveau (15,8 %), Weltbezug (7,9 %), Repräsentation (7,5 %), Planungsprofil (5,2 %). Der Leser liest sie nie.
- Zielart ist zu 98 % im Gold belegt, aber nur zu 4 % ausdrücklich im Text genannt: sie wird fast immer erschlossen. Der Leser liest sie in 29 % der Fälle, davon 54 % richtig.
- Ohne Zielart kosten im Weglassversuch am meisten: Fachbereich (4,5 Punkte), Lernhandlung (2,8), Ansatz (2,2), Weltbezug (1,6), Lernfunktion (1,4), Repräsentation (1,3).
- Starke Abhängigkeiten: Bildungsstufe × Planungsprofil (V = 0,80), Raum × Raumzeit (0,75), Lernhandlung × Lernzielniveau (0,55), Lernzielniveau × Zielart (0,55), Lernhandlung × Zielart (0,45). Lernzielniveau ist also über Lernhandlung und Zielart teilweise ersetzbar.

### 3.2 Gelernte Kettenwahl und Raster

Die gelernte Kettenwahl (PR 83, `data/kettenmodell.json`) überstimmt die Regel nur bei schwachen Gründen. Kreuzvalidiert 61 → 71 % akzeptabel, Holdout (Prüf- und Frischsatz) 59 → 68 %, blind 72:38 für das Modell.

Rastersuche über Wortanfanglänge, Mindesthäufigkeit, Regularisierung, Vorsprung und weiche Labels: bestes CV-Ergebnis 72,1 % gegenüber 68,3 % Basis, auf dem Holdout aber 64,6–69,1 % gegenüber 68,7 % Basis. Naive Bayes und Gradient Boosting schneiden schlechter ab. Eine Pipeline, die neun Parameter zuerst vorhersagt, erreicht ebenfalls 71,9 %. **Die Modellfamilie ist ausgereizt; Gewinne sind nur über besseres Lesen zu erwarten.**

### 3.3 Alle Parameter der Taxonomie in der Kettenwahl

Das Kettenmodell nutzt jeden Parameter, den der Leser aus dem Text liest (zielart, handlung, fachbereich, ansatz, lernfunktion, bildungsstufe, raum, zeit, interaktion, anleitung, Technik und kleinere), dazu die Regelkette und Wortanfänge. Lernzielniveau, Weltbezug, Repräsentation, Planungsprofil, Fachausstattung, Nachweisform, Feedback und Lernzustände liest der Leser nicht; die Gruppengröße liest er, sie war aber nicht im Modell.

**Leser aus den Vokabularen der Taxonomie** (`scripts/kettenmodell/vokabular_leser.py`): Für jeden Wert der Vokabulare in `data/vocab.json` bilden Bezeichnung, Beschreibung und Definition ein Wortfeld (Wortstämme, nur in höchstens zwei Werten vorkommend); ein Wert gilt als gelesen, wenn ein Stamm im Anfragetext steht. Dazu kommen die Anspruchsbänder je Lernhandlung aus `data/niveausysteme.json` und die Gruppengröße in drei Stufen. Lesegenauigkeit gegen das Parameter-Gold: Lernzielniveau 59 % präzise bei 37 % Abdeckung, Planungsprofil 83 % bei 16 %, Weltbezug 60 % bei 4 %, Repräsentation 30 % bei 9 %, alle übrigen unter 30 % Präzision. Im Kettenmodell (`vokabular_merkmale.py`): kreuzvalidiert 69,5–71,2 % gegenüber 71,1 %, Holdout 67,0–68,0 % gegenüber 68,0 %, also kein Gewinn.

**Orakeltest** (`scripts/kettenmodell/orakel.py`): Wie viel brächte ein Parameter, wenn er fehlerfrei gelesen würde? Dazu kommt sein Gold-Wert zusätzlich zu allen heutigen Merkmalen ins Modell (freies Modell, 5-fach-CV, Basis 70,0 %):

| Parameter (Gold-Wert zusätzlich) | Gewinn (Punkte) |
|---|---:|
| zielart | +8,5 |
| handlung | +4,5 |
| lernfunktion | +1,3 |
| lernzielniveau | +1,2 |
| weltbezug | +0,9 |
| ansatz | +0,7 |
| repraesentation, feedback | je +0,4 |
| planungsprofil, nachweis, fachausstattungArt | je +0,1 |
| gruppe, vorhanden, liefert, raumBietet, engagement, interaktion, reichweite | ≤ 0 |
| alle bisher ungelesenen zusammen | +2,9 |
| zielart und handlung zusammen | +9,6 |

Die ungelesenen Parameter haben im Gold zwar hohen Informationsanteil (Lernzielniveau 15,8 %), dieselbe Information steckt aber weitgehend schon in den gelesenen Merkmalen und den Wörtern (Abhängigkeit Lernzielniveau × Handlung V = 0,55, × Zielart 0,55). Selbst fehlerfrei gelesen bringen sie zusammen knapp drei Punkte. Der Hebel liegt beim genaueren Lesen von Zielart und Lernhandlung, die der Leser heute in 29 % bzw. 54 % der Fälle liest und dann zu 54 % bzw. 51 % richtig. Einschränkung: Die Zielart ist im Gold fast immer erschlossen (nur 4 % im Text genannt) und hängt eng mit der Kette selbst zusammen; ihr Orakelgewinn ist daher eine Obergrenze, die ein Leser kaum erreichen kann. Die Lernhandlung steht dagegen in 59 % der Texte ausdrücklich.

### 3.4 Kettenwahl aus ketten-fix-v2-sprint nachgeprüft

Die v2-Kettenwahl (`kettenwahl.ts`, Stand 5972f6f) addiert für jede Kette sieben Felder mit von Hand gesetzten Gewichten (Ziele, Fachlogik, Didaktik, Lernende, Soziales, Kontext, Topologie). Sie wurde im v2-Stand unverändert auf alle 770 Gold-Szenarien angewandt.

| Satz | v2 akzeptabel | main Regel + Modell, Holdout |
|---|---:|---:|
| 300er (q, an dem v2 entwickelt wurde) | 84,8 % | – |
| WLO-Grundsatz (w) | 53,2 % | – |
| Prüfsatz (p) | 51,5 % | – |
| Frischsatz (f) | 42,7 % | – |
| Prüf- + Frischsatz zusammen | 45,7 % | 68,0 % (Regel allein 59,1 %) |

Auf dem Satz, an dem v2 entwickelt wurde, ist v2 gut, auf realen WLO-Plänen deutlich schlechter als main. Ein Grund ist das Feld Fachlogik: Es erkennt Handlungen über lange Listen einzelner Begriffe aus den Testszenarien (z. B. „knallgas“, „faust“, „kafka“, „macbeth“, „zauberlehrling“), die auf neue Texte nicht übertragen.

Als zusätzliche Merkmale im gelernten Kettenmodell (freies Modell, Basis CV 70,0 %, Holdout p+f trainiert auf q+w 66,3 %): v2-Gesamtpunkte je Kette 73,6 % / 68,7 %, alle sieben Felder 73,1 % / 66,0 %, einzelne Felder 69,9–72,9 % / 65,6–67,7 %. Der Gewinn im Holdout (+2,4 Punkte, 7 von 291 Fällen) liegt im Rauschen und stammt aus den Begriffslisten; übernommen wird nichts (`scripts/kettenmodell/v2_felder_test.py`).

### 3.5 Zielart und Lernhandlung besser lesen

Der Orakeltest (3.3) nennt Zielart (+8,5) und Lernhandlung (+4,5) als die Hebel. Lesegenauigkeit des Lesers gegen das Parameter-Gold (755 Fälle mit Zielart, 698 mit Lernhandlung):

| Parameter | gelesen | richtig, wo gelesen | Gold nur erschlossen (Quelle e) |
|---|---:|---:|---:|
| Zielart | 30 % | 54 % | 96 % |
| Lernhandlung (Schnittmenge) | 59 % | 74 % | 41 % |

Das Gold der Zielart ist fast nie wörtlich im Text belegt, sondern vom Gutachter aus dem Ganzen erschlossen. Drei Versuche, das Lesen zu verbessern:

1. **Gelernter Textleser** (TF-IDF über Wörter und Wortpaare, logistische Regression, trainiert auf dem Parameter-Gold): Zielart 56,6 % richtig gegen 39,5 % für die häufigste Klasse (`zielart_text.py`). Gestapelt als Merkmal im Kettenmodell (innere Kreuzvalidierung, damit kein Gold durchsickert): CV 70,0 → 70,3–70,6 %, Holdout p+f 66,3 → 66,0–67,7 % (`lesen_gelernt.py`). Kein belastbarer Gewinn: Das Kettenmodell nutzt dieselben Wörter schon direkt.
2. **Nominalformen der Lernhandlung** (Vergleich, Analyse, Beurteilung, Untersuchung, Lektüre), nur wo der Leser nichts findet: 26 neue Lesungen, 20 davon im Gold. Kettenmodell CV 69,6 → 70,0 % (Mittel über drei Faltungen), Holdout unverändert 66,3 % (`lesen_nominal.py`). Breitere Wortformen (entwickeln, Präsentation, darstellen, diskutieren, kritisch) treffen das Gold nur zu 13–31 % und wurden nicht verwendet.
3. Frühere Messungen ohne Gewinn: E5-Zielart-Rückfall (abgeschaltet, PR 80), E5-Textvektoren (4.6), Vokabularleser (3.3).

Folgerung: Der Abstand zum Orakel liegt nicht in fehlenden Wortformen, sondern im Erschließen der Absicht aus dem ganzen Szenario. Ohne Sprachmodell ist die Kettenwahl damit nahe an dem, was der Text an der Oberfläche hergibt. Im MCP-Weg setzt das Sprachmodell des Nutzers Zielart und Lernhandlung selbst; dort wirkt der Orakelgewinn direkt.

### 3.6 Zielart und Lernhandlung per Sprachmodell gelesen

Ein kleines Sprachmodell (Claude Haiku) las für alle 770 Szenarien nur Zielart und Lernhandlung (Auftrag `evaluation/kettenfix/llm/zielart-handlung-AUFTRAG.md`, Werte und Definitionen wie im Parameter-Gold, Ergebnis `llm/zielart-handlung-haiku.jsonl`).

| | Leser (Regeln) | Sprachmodell |
|---|---:|---:|
| Zielart richtig (alle 755 Fälle) | 16 % (30 % gelesen, davon 54 % richtig) | 76,6 % |
| Lernhandlung, Schnitt mit Gold | 44 % | 85,5 % |

Wirkung auf die Kettenwahl (akzeptable Kette laut Ketten-Gold):

| Variante | CV (3 Faltungen) | Holdout p+f (trainiert auf q+w) |
|---|---:|---:|
| Kettenmodell wie main | 69,6 % | 66,3 % |
| + Zielart vom Sprachmodell | 77,7 % | 74,9 % |
| + Lernhandlung vom Sprachmodell | 74,9 % | 73,2 % |
| + beides | 79,2 % | 79,0 % |
| + beides aus dem Gold (Orakel) | 79,0 % | 75,3 % |

Das Sprachmodell erreicht damit den Orakelgewinn aus 3.3. Werden die gelesenen Werte als Anfragefelder an die unveränderte Engine gegeben (wie im MCP-Weg, Zielart entscheidet dann per Regel, das Kettenmodell greift nicht), sind 76,2 % der Ketten auf allen vier Sätzen akzeptabel, ohne dass dafür etwas am Gold trainiert ist (Skript `plaene.mts` mit `FMT_LESEN`).

Blindurteil der Pläne (Fable, 120 Pläne aus Prüf- und Frischsatz): 64:55 für die gelesenen Felder, p = 0,46. Der Vergleichsstand nutzt das Kettenmodell, das auf allen Gold-Fällen trainiert ist, und wählt auf diesen Fällen daher besser als auf neuen Texten; wo nur der Vergleichsstand die akzeptable Kette traf, gewann er 16:6, umgekehrt 9:3. Bei gleicher Kette gewannen die gelesenen Felder 25:15 (die Lernhandlung lenkt auch die Methodenwahl). Ein fairer Blindvergleich braucht ein Kettenmodell, das die gelesenen Werte als Merkmal nutzt und ohne die Prüffälle trainiert ist.

Folgerung: Der Engpass der Kettenwahl ist das Erschließen der Absicht. Ein Sprachmodell leistet das gut; im KI-freien Weg (Baukasten) bleibt es beim Stand aus 3.5.

### 3.7 Drei Wege, ein Sprachmodell in die Kettenwahl einzubeziehen

Verglichen auf allen 770 Gold-Szenarien, jeweils mit Claude Haiku (Aufträge und Ergebnisse in `evaluation/kettenfix/llm/`, Auswertung `scripts/kettenmodell/llm_varianten.py`):

- **A** Das Modell liest Zielart und Lernhandlung, das Kettenmodell gewichtet sie (3.6).
- **B** Das Modell liest alle rund 40 Anfrageparameter (Auftrag wie Parameter-Gold), das Kettenmodell gewichtet sie.
- **C** Das Modell wählt die Kette direkt aus den 29 Ketten (Kettenbeschreibungen wie beim Ketten-Gold, ohne Lehrkraft-Ablauf).

| Variante | CV (3 Faltungen) | Holdout p+f |
|---|---:|---:|
| Kettenmodell wie main | 69,6 % | 66,3 % |
| A | 79,2 % | 79,0 % |
| B | 76,3 % | 73,2 % |
| C als Merkmal | 82,1 % | 78,7 % |
| A + B | 81,2 % | 78,7 % |
| A + C | 85,7 % | 84,2 % |
| B + C | 84,5 % | 80,8 % |
| A + B + C | 86,8 % | 82,8 % |
| **C direkt** (ohne Kettenmodell) | 89,5 % (alle) | 88,3 % |

Als zweite Wahl nennt das Modell in weiteren Fällen eine akzeptable Kette (erste oder zweite akzeptabel: 96,1 %). Viele gelesene Parameter mit gelernten Gewichten (B) sind schwächer als zwei gezielt gelesene (A): Die zusätzlichen Parameter bringen mehr Rauschen als Information. Am besten ist es, die Kette selbst vom Sprachmodell wählen zu lassen; das Kettenmodell verschlechtert dessen Wahl, wenn es sie nur als Merkmal unter vielen gewichtet.

In der Engine wird die gewählte Kette als `zieltyp` übergeben (wie im MCP-Weg möglich). Kettenwahl auf Prüf- und Frischsatz: 88,3 % akzeptabel gegenüber 68,0 % für main mit einem Kettenmodell, das ohne diese Fälle trainiert ist (ein fairer Vergleichsstand; das ausgelieferte Modell ist auf allen Gold-Fällen trainiert und kommt dort auf 87,6 %).

Blindurteil der Pläne (Fable, 120 Pläne aus Prüf- und Frischsatz, C mit gelesener Lernhandlung gegen den fairen Vergleichsstand): **69:50 für C**, p = 0,10. Wo nur C die akzeptable Kette traf, gewann C 31:9; bei gleicher Kette 14:17 (die zusätzlich übergebene Lernhandlung verbessert die Methodenwahl nicht). Gegen das auf allen Fällen trainierte main-Modell steht es 60:60.

Einschränkung: Gold und Gutachter sind ebenfalls Sprachmodelle (Fable); ein kleineres Modell derselben Familie teilt ihren Blick. Die Messung mit dem im Betrieb eingesetzten Modell (gpt-6-luna) steht aus.

### 3.8 Lücken zwischen wertebasierter und direkter Kettenwahl: fehlende Parameter

Ziel (Jan, 2026-12-17): Die Kettenwahl soll deterministisch und erklärbar bleiben. Die direkte Wahl durch ein Sprachmodell (3.7) dient als Vergleichsgröße. Aus den Abweichungen werden fehlende Parameter abgeleitet.

**Schritt 1, Lückenfälle:** In 123 Gold-Fällen trifft die direkte LLM-Wahl eine akzeptable Kette, das Modell aus Zielart und Lernhandlung (A) nicht; umgekehrt nur in 48. Am häufigsten fällt A auf Konzeptaufbau zurück, wo Erfahrung, Urteilsbildung, Experiment, Spiel oder Projekt passen.

**Schritt 2, entscheidendes Merkmal je Fall** (Fable, Auftrag `evaluation/kettenfix/llm/luecken-AUFTRAG.md`, Ergebnis `luecken-fable.jsonl`): In 40 Fällen war die Zielart falsch gelesen, in 15 die Lernhandlung. Die übrigen Begründungen bündeln sich zu sechs allgemeinen Merkmalen: Hauptarbeitsform (31 Nennungen), Ausgangspunkt der Stunde (23), Arbeitsgegenstand bzw. Rolle des Materials (21), Produkt am Ende (16), Funktion im Lernweg (15), Arbeitsorganisation (9).

**Schritt 3, Messung:** Haiku las die sechs Merkmale mit festen Wertelisten für alle 770 Szenarien (`neue-merkmale-AUFTRAG.md`, `neue-merkmale-haiku.jsonl`). Logistische Regression nur über gelesene Werte, ohne Textwörter (`scripts/kettenmodell/neue_merkmale.py`):

| Werte | CV | Holdout p+f |
|---|---:|---:|
| main (Regelleser + Wörter) | 69,6 % | 66,3 % |
| Zielart + Lernhandlung (LLM) | 78,1 % | 77,3 % |
| + sechs neue Merkmale, nur Werte | 83,4 % | 80,4 % |
| dasselbe mit Regelleser und Wörtern | 84,2 % | 81,1 % |
| Vergleich: LLM wählt Kette direkt | – | 88,3 % |

Einzeln bringt jedes neue Merkmal 1–2 Punkte, ohne je eines verliert die Kombination höchstens 1,4 Punkte: Die Merkmale überlappen sich. Ein Entscheidungsbaum über dieselben Werte bleibt schwächer (Tiefe 10: 73,5 %); die gewichtete Summe je Wert (logistische Regression) ist zugleich erklärbar („Kette X, weil Ausgangspunkt = Streitfrage und Zielart = Urteilen“).

Folgerung: Mit zwei bis sechs zusätzlich gelesenen Werten schließt die wertebasierte Wahl rund 60 % des Abstands zwischen main und der direkten LLM-Wahl. Drei Merkmale überschneiden sich mit vorhandenen Parametern (Funktion ↔ lernfunktion, Organisation ↔ interaktion/raumzeit, Produkt ↔ nachweis/liefert), drei sind neu (Ausgangspunkt, Arbeitsgegenstand, Hauptarbeitsform).

### 3.9 Statistische Prüfung der neuen Parameter

Jan (2026-12-17) gab die Aufnahme aller sechs frei. Vorab geprüft (`scripts/kettenmodell/neue_merkmale_statistik.py`):

**Lesbarkeit** (zwei Modelle lesen unabhängig, Haiku gegen Fable, 200 zufällige Fälle, `neue-merkmale-fable-200.jsonl`):

| Parameter | Übereinstimmung | Cohens Kappa |
|---|---:|---:|
| Ausgangspunkt | 72 % | 0,66 |
| Arbeitsgegenstand | 76 % | 0,71 |
| Hauptarbeitsform | 62 % | 0,57 |
| Produkt | 74 % | 0,65 |
| Funktion im Lernweg | 70 % | 0,50 |
| Organisation | 75 % | 0,69 |
| zum Vergleich: Zielart (Haiku gegen Gold) | 77 % | 0,71 |

Alle Parameter sind mäßig bis gut lesbar, Hauptarbeitsform und Funktion am schwächsten: Ihre Wertelisten werden vor der Aufnahme geschärft.

**Überschneidung mit vorhandenen Parametern** (Cramérs V gegen das Parameter-Gold): Organisation hängt stark mit interaktion zusammen (0,73) und wird dort angehängt. Funktion im Lernweg hängt nur mäßig mit lernfunktion zusammen (0,47); ihre Werte sind zudem sehr ungleich verteilt (Einführung, Erarbeitung, Üben 97 %; Transfer, Vertiefung, Prüfungsvorbereitung, Diagnose je unter 10 Fälle). Die neuen Parameter hängen mit Zielart nur mäßig zusammen (0,44–0,49), tragen also eigene Information.

**Signifikanz** (Kreuzvalidierung, alle 761 Fälle): Zielart + Lernhandlung + sechs neue Werte gegen main 70,0 → 82,5 % akzeptabel, McNemar 166:71, p = 6·10⁻¹⁰, 95-%-Bootstrap-Intervall des Gewinns 8,7 bis 16,3 Punkte. Gegen nur Zielart + Lernhandlung: 78,8 → 82,5 %, McNemar 75:47, p = 0,014, Intervall 0,9 bis 6,4 Punkte.

**Stabilität je Satz:** Der Gewinn zeigt sich in allen vier Sätzen (300er 69,4 → 81,1 %, WLO 66,5 → 85,0 %, Prüfsatz 73,7 → 87,9 %, Frischsatz 72,4 → 79,7 %).

**Reicht die Datenmenge?** Lernkurve (Holdout p+f): 117 Trainingsfälle 75,9 %, 235 78,1 %, 352 80,1 %, 470 80,4 %. Die Kurve flacht ab, aber zehn Ketten haben im Gold weniger als zehn Fälle (Flipped Q&A 5, direkte Instruktion 8, Diagnostizieren 3, aufgabenbasiert 6, Prüfungsvorbereitung 6, Design-Zyklus 4, SEL 3, Konditionstraining 2, PBL-Siebensprung 2, Peer-Review 2), und mehrere Werte sind selten (Ausgangspunkt Lernstand 9, Arbeitsgegenstand Produkte anderer 3, Organisation asynchron 1). Für sie sind gezielte zusätzliche Szenarien nötig, um Gewichte sauber zu schätzen.

### 3.10 Gezielte Zusatzszenarien und geschärfte Wertelisten

**Zusatzszenarien.** Zehn Ketten hatten unter 10 Gold-Fällen, einige Werte (lernstand, produkte-anderer, vorab-asynchron,
funktion transfer/vertiefung/prüfung/diagnose) unter 10 Belegen. Der WLO-Pool ist erschöpft, deshalb schrieb Fable 190 kurze
Szenarien zu 14 vorgegebenen Lagen (15 je seltener Kette, 10 je seltenem Wert; `evaluation/kettenfix/synth/`, als synthetisch
gekennzeichnet, Präfix `s-`). Ein zweiter Fable-Durchlauf labelte die Kette blind (ohne Lage, gleicher Auftrag wie der Gold-Satz).
Das Blindlabel trifft die beabsichtigte Kette in 8 von 10 Kettenlagen klar (12–15 von 15; Lernspiel 10/10), bei direkter
Instruktion 8/15 (sonst Prozedur oder Bewegung) und bei SEL 7/15 (sonst Erfahrung).
Seltene Ketten haben jetzt 10–20 Gold-Fälle.

| Kettenwahl auf den 190 Zusatzfällen (akzeptabel laut Blindlabel) | |
|---|---|
| main ohne Anfragefelder | 27,4 % |
| main mit gelesener Zielart/Handlung als Feldern | 52,1 % |
| Wertemodell Zielart+Handlung (nur auf echten Fällen trainiert) | 44,2 % |
| Wertemodell + sechs neue Merkmale (nur auf echten Fällen trainiert) | 70,5 % |
| dasselbe, Training mit der anderen Hälfte der Zusatzfälle | 87,2 % |

Die neuen Merkmale tragen also auch Ketten, die im Training kaum vorkamen. Wo das Wertemodell trotz klarer Werte versagt
(kondition 27 %, diagnose 40 %: Werte koerper/trainieren bzw. lernstand/diagnose korrekt gelesen), fehlen Trainingsfälle,
nicht Lesbarkeit. Auf echten Fällen ändern die Zusatzfälle im Training nichts messbar (Holdout p+f 80,4 → 78,7 %,
McNemar 6:11, p = 0,33).

**Wertelisten Fassung 2.** Aus den Verwechslungen Haiku–Fable (einfuehrung/erarbeitung 34-mal, lesen-deuten/zuhoeren 13,
keines/ergebnissicherung 16) wurden Abgrenzungen formuliert (`evaluation/kettenfix/llm/neue-merkmale-v2-AUFTRAG.md`):
Merkmale gelten für die Hauptarbeit; organisation ist nur die Sozialform in der Stunde; neues Merkmal `vorlauf`
(keiner | selbstlernphase), weil vorab-asynchron in Fassung 1 als Sozialform fast nie gelesen wurde (3 von 20 Flipped-Fällen).
Alle 960 Fälle neu gelesen (Haiku), 200 davon von Fable.

| Kappa Haiku–Fable (200 Fälle) | Fassung 1 | Fassung 2 |
|---|---|---|
| ausgangspunkt | 0,66 | 0,77 |
| arbeitsgegenstand | 0,71 | 0,74 |
| hauptarbeitsform | 0,57 | 0,72 |
| produkt | 0,65 | 0,60 |
| funktion | 0,50 | 0,72 |
| organisation | 0,69 | 0,59 |
| vorlauf | – | 1,00 (20/20 Flipped-Fälle erkannt) |

Vorhersagekraft unverändert: Holdout p+f 80,4 % (Fassung 1) gegen 79,4 % (Fassung 2 + vorlauf), McNemar 28:31, p = 0,79;
Kreuzvalidierung mit Zusatzfällen 84,1 gegen 81,3 %. Lesbarkeit und Vorhersagekraft laufen auseinander; Fassung 2 wird trotzdem
übernommen, weil verlässlich lesbare Werte Voraussetzung für Erklärbarkeit und für die Auswahl durch Nutzende ohne LLM sind.

**Ablation (Fassung 2).** Kein einzelnes Merkmal kostet beim Weglassen mehr als 1 Punkt (zielart 0,6; handlung 0,8;
arbeitsgegenstand 1,0; produkt und organisation −0,6): die Merkmale sind redundant.

**Robustheit gegen Einzelfehler.** Genau das macht sie wertvoll: Wird je Prüffall die Zielart falsch gelesen, fällt das Modell
aus Zielart und Handlung von 75,6 auf 34,2 %, das Modell mit den sieben zusätzlichen Merkmalen nur von 79,4 auf 70,2 %. Ein
zufälliger Fehlwert in irgendeinem der acht Merkmale kostet dieses Modell 1,0 Punkt. Viele, unterschiedlich gewichtete
Parameter dämpfen Einzelfehlerkennungen.

Skripte: `scripts/kettenmodell/synth_auswertung.py`, `scripts/kettenmodell/wertelisten_v2.py`.

### 3.11 Wertebasierte Kettenwahl in der Engine

Umsetzung (Jan, 2026-12-17: eigene Szenario-Merkmale): sieben Anfragefelder `ausgangspunkt`, `arbeitsgegenstand`,
`hauptarbeitsform`, `stundenprodukt`, `stundenfunktion`, `sozialform`, `vorlauf` mit Schemas in `data/vocab.json`
(Definitionen Fassung 2, Bezug zu Methodenmerkmalen als `skos:relatedMatch`). Sind mindestens drei gesetzt, wählt die
Gewichtstabelle `data/kettenwerte.json` (logistische Regression, `scripts/kettenmodell/trainiere_werte.py`, 950 Fälle) die
Kette aus ihnen, der genannten Zielart und den genannten Lernhandlungen; ein genannter Zieltyp bleibt. Die Annahme im Plan
nennt die Kette, die Wahrscheinlichkeit und die bis zu drei Werte mit dem größten Beitrag. Ohne Merkmale bleibt jeder Plan
unverändert (300er- und WLO-Tests unverändert grün). Die MCP-Hinweise bitten das Sprachmodell der Nutzenden, die Merkmale
mitzugeben. Schalter `FMT_KETTENWERTE=aus`.

Messung mit Haiku-Lesungen als Anfragefeldern, Tabelle jeweils ohne die geprüften Fälle trainiert:

| Akzeptable Kette (Gold) | Prüf- und Frischsatz (291) | Zusatzfälle (189) |
|---|---|---|
| main ohne Felder (Textmodell fair, nur q+w) | 68,0 % | 27,0 % |
| Felder Zielart + Lernhandlung | 77,3 % | 51,9 % |
| dazu sieben Stundenmerkmale (Gewichtstabelle) | 78,0 % | 63,0 % |

Blindurteil (Fable, Pläne mit unterschiedlicher Tafel, Felder Zielart/Handlung gegen dazu Stundenmerkmale):
Prüf- und Frischsatz 69:60 (1 gleich, p = 0,48), Zusatzfälle 74:38 (p = 0,001); zusammen 143:98 (p ≈ 0,005).
Auf gewöhnlichen Stunden sind die Pläne gleichwertig; bei seltenen Formaten (Flipped, Diagnose, Peer-Review, Kondition,
PBL u. a.) sind sie klar besser. Hinzu kommen Erklärbarkeit (tragende Werte im Plan) und Robustheit gegen eine falsch gelesene
Zielart (Abschnitt 3.10). Übernommen.

Ein Fehler fiel dabei auf und ist behoben: Trug eine Lernhandlung die Wahl, brach die Begründung (Bezeichnung aus einem
nicht vorhandenen Schema); Test in `packages/fmt-core/test/stundenmerkmale.test.ts`.

### 3.12 Stundenmerkmale ohne LLM lesen: SetFit und feinabgestimmte Klassifikatoren

Frage: Liest ein kleines, lokal laufendes Modell (CPU, ohne LLM-Aufruf) die Stundenmerkmale, Zielart und Lernhandlung gut genug, damit die wertebasierte Kettenwahl (3.11) auch ohne LLM wirkt? Gemessen auf Jans PC (`evaluation/kettenfix/setfit/PROTOKOLL.md`): Training auf 668 Fällen (300er, WLO-Grundsatz, synthetisch), Test auf Prüf- und Frischsatz (292), Ziel ist die Haiku-Lesung (Fassung 2). Volles SetFit mit Kontrastschritt hätte auf der CPU rund 45 Stunden gebraucht; gemessen sind deshalb eingefrorene Encoder mit Logit-Kopf (V1a multilingual-e5-small, V2a paraphrase-multilingual-mpnet) und feinabgestimmte Encoder mit zehn Köpfen (V3a2 e5-small, V3b xlm-roberta-base). Ein Token-Klassifikator braucht Spannen-Gold und ist nicht gebaut.

Lesegenauigkeit: Das beste Modell (V3b) liegt je Merkmal 3 bis 15 Punkte über der Mehrheitsklasse (Kette 46 % gegen 32 %, Lernhandlung 35 % gegen 22 %, Makro-F1 0,26–0,59). Seltene Werte werden kaum getroffen; bei 668 Fällen haben viele Klassen unter zehn Beispiele.

Kettenwahl (fair: Kettenmodell nur auf 300er+WLO, Wertetabelle nur auf den Trainingsfällen; akzeptable Kette, 291 Fälle; `scripts/kettenfix/setfit_auswerten.py`):

| Lesung | akzeptabel | exakt | gegen ohne Lesung (McNemar) |
|---|---:|---:|---:|
| ohne Lesung (Regeln + Kettenmodell, Stand ohne LLM) | 68,0 % | 45,0 % | – |
| Haiku | 78,0 % | 54,0 % | 56:27 (p = 0,002) |
| V1a e5-small, Kopf | 62,9 % | 36,1 % | 32:47 |
| V2a mpnet, Kopf | 63,2 % | 39,9 % | 33:47 |
| V3a2 e5-small, feinabgestimmt | 64,6 % | 38,1 % | 32:42 |
| V3b xlm-roberta-base, feinabgestimmt | 67,0 % | 43,3 % | 42:45 |
| V3b, nur Werte mit p ≥ 0,5 | 69,8 % | 44,3 % | 40:35 (p = 0,64) |
| V3b, nur Stundenmerkmale | 65,3 % | 40,5 % | 38:46 |

Ergebnis: Kein lokales Modell hebt die Kettenwahl ohne LLM messbar; die schwächeren schaden. Nur V3b mit Sicherheitsschwelle liegt knapp und nicht signifikant vorn, bei 1,1 GB Modell und rund 200 ms je Text. Nicht übernommen. Der Abstand zu Haiku zeigt, dass der Hebel weiter das Lesen ist; ohne LLM bleibt die Kettenwahl beim Stand aus 3.5. Naheliegende nächste Hebel wären mehr Trainingsfälle je seltenem Wert und eine Wertetabelle, die auf den (fehlerhaften) Modell-Lesungen statt auf Haiku-Lesungen trainiert ist; beides ist nicht gemessen.

### 3.13 Lokaler Stundenleser: deutsche Encoder, Kettenwahl, Auslieferung

Anschluss an 3.12. Drei Änderungen an den Daten: 240 weitere synthetische Szenarien für seltene Werte (`s-05` bis `s-08`, Fable geschrieben, blind gelabelt, Haiku-Lesung Fassung 2), die neue Entwurfskette „Gemeinsam entscheiden“ (`entscheiden`, Harvard-Konzept, Nominal Group Technique, Klassenrat) und eine Neulabelung der 38 Gold-Fälle ohne passende Kette mit allen 33 Ketten (auftakt 12, entscheiden 6, erkundung 3, recherche 2, weiter ohne Kette 8). Die Wertetabelle ist auf 1192 Fällen neu trainiert (blind 18:14 gegen die alte, n. s.).

Modellvergleich (Jans PC, Protokoll V3b: Mehrkopf-Feinabstimmung, 6 Epochen; Training auf 668 Fällen, Test 292, frische seltene Fälle s2 234; nur MIT-lizenzierte Encoder, ModernGBERT wegen RAIL-M ausgeschlossen). Kettenwahl fair wie in 3.12 (Kettenmodell nur 300er+WLO, Wertetabelle ohne Prüf-/Frischsatz und für s2 ohne s2), akzeptable Kette:

| Lesung | p+f (291) | gegen ohne | s2 (234) | Makro-F1 Mittel 10 Merkmale | int8 4 Threads | Größe fp32 |
|---|---:|---:|---:|---:|---:|---:|
| ohne Lesung | 68,2 % | – | 28,6 % | – | – | – |
| xlm-roberta-base (V3b, p ≥ 0,5) | 69,9 % | 40:35 | – | 0,42 | – | 1,1 GB |
| mmBERT-small | 65,8 % | 36:43 | 41,0 % | 0,38 | – | 0,56 GB |
| mmBERT-base | 73,6 % | 44:28 | 50,9 % | 0,42 | 65 ms | 1,2 GB |
| gbert-base | 72,3 % | 42:30 | 50,9 % | 0,46 | 46 ms | 0,44 GB |
| **gbert-large** | **74,0 %** | 49:32 (p = 0,08) | **59,0 %** | 0,49 | 126 ms | 1,3 GB |
| Haiku (Vergleich) | 79,5 % | 60:27 | 70,1 % | – | – | – |

Lesungen gehen mit p ≥ 0,5 ein, Zielart und Lernhandlung eingeschlossen (nur die sieben Stundenmerkmale: gbert-base 71,2 % / 48,3 %). Blind (Fable, je 120 unterschiedliche Pläne) gbert-base gegen ohne: p+f 67:53 (p = 0,24), s2 89:29 (p < 0,001). Der Gewinn liegt bei den seltenen Situationen, für die die Stundenmerkmale eingeführt wurden; auf dem Prüf- und Frischsatz ist er nicht gesichert.

Gewählt: gbert-large (Jan, 2026-12-18). Kreuzvalidierte Lesungen (3 Falten, 668 Fälle) als Trainingsgrundlage der Wertetabelle verschlechtern die Wahl (p+f 71,9 %, s2 56,0 %); die Tabelle bleibt auf Haiku-Lesungen trainiert. Das Auslieferungsmodell ist auf allen 1200 Fällen trainiert (`evaluation/kettenfix/setfit/daten-final.jsonl`) und nach ONNX exportiert (Mean-Pooling und Softmax-Köpfe im Graphen, Parität fp32 gegen PyTorch: gleiche Spitzenwerte, Abweichung ≤ 2·10⁻⁴). Die dynamische int8-Quantisierung ändert auf einer ungesehenen Falte 11 % der Spitzenwerte (Kette 18 %) und senkt den Makro-F1 im Mittel von 0,57 auf 0,49; ausgeliefert wird fp32. Im App-Code auf Jans PC (`evaluation/kettenfix/setfit/server-gbert-large-zeiten.json`): Lesezeit fp32 213–283 ms je Text (4 Threads, int8 108–149 ms), Arbeitsspeicher des Servers rund 1,9 GB (int8 0,9 GB), Planantwort rund 0,25 s; int8 wählt auf p+f bei 29 von 292 Fällen eine andere Kette als fp32. Eine blockweise 8-Bit-Fassung (0,47 GB) hält die Lesegüte (Makro-F1 0,56), ist auf der CPU aber etwa doppelt so langsam wie fp32.

Einbau: `apps/server/src/embeddings/stundenleser.ts` (ONNX Runtime wie E5, Modell in `models/stundenleser`, ohne Modell abgeschaltet). Der Leser füllt Stundenmerkmale, Zielart und Lernhandlung mit p ≥ 0,5, wenn weder Anfrage noch LLM sie setzen und keine Kette vorgegeben ist; ab drei Stundenmerkmalen wählt die Engine die Kette über die Wertetabelle (3.11). Der Serverweg ergibt dieselbe Quote wie die Messung (`plaene.mts`, `FMT_STUNDENLESER_SIM`: 72,3 % p+f, 50,4 % s2 mit gbert-base). Der Baukasten (KI-frei, Kern im Browser) erhält die gelesenen Werte über `POST /api/text-signals` und füllt damit nur leere Felder; REST und MCP nutzen denselben Weg. Liefert das LLM des Nutzers die Merkmale (MCP), haben dessen Werte Vorrang. Schalter: `FMT_STUNDENLESER_DIR` (none = aus), `_DTYPE`, `_SCHWELLE`, `_THREADS`.

## 4 Ergebnisse Methodenwahl

### 4.1 Engine am Methoden-Gold

| Engine | Exact-1 | Acc-1 | Uns-1 |
|---|---:|---:|---:|
| main vor PR 84 | 25,5 % | 61,8 % | 2,3 % |
| Gewichte aus v2 (PR 84) | 26,6 % | 62,5 % | 2,7 % |

Exact-1 = erste Wahl ist Gold-Primärmethode, Acc-1 = erste Wahl ist akzeptabel, Uns-1 = erste Wahl ist ungeeignet.

### 4.2 Welche Merkmale tragen

Ein bedingtes Logit über alle Methodenmerkmale erreicht 56,4 % Acc-1 (Zufall 3,8 %), bleibt also unter der Engine. Entfernt man die **Handlungspassung** (Lernhandlung des Schritts ist Kern-, Neben- oder fremde Handlung der Methode), fällt es auf 43,2 % (−12,4 Punkte). Jedes andere Merkmal kostet höchstens 1,5 Punkte (Feedback, Dauer). Einzeln am informativsten: Reichweite 7,2 %, Handlungspassung 7,0 %, Aufgabentyp-Passung 5,1 %, Schrittklasse 4,3 %, Lernfunktion an erster Stelle 3,6 %, Dauer 9,2 % (lange Methoden sind fast nie akzeptabel).

Unterstützungsfunktion (support.function) und Feedbackebene tragen nichts: Info-Anteil 0,2 %, Akzeptanzquote mit „guidance“ 3 % wie ohne Wert; „prozessebene“ liegt mit 2,4 % sogar unter der Grundquote.

### 4.3 Reranker und Embedding-Modelle

Aufnahme auf Jans PC (CPU, ONNX, 4 Threads; Rohdaten im Tag `archiv/claude/modellmessung-pc`, `evaluation/modell-messung/`, Protokoll `AUFNAHME-PC.md`). Die Modellscores ordnen die ersten K Kandidaten der Engine um (Rangsumme, Gewicht 1). Engine allein: Acc-1 62,5 %.

| Modell | Acc-1 allein | mit Engine, K = 3 | K = 5 | Zeit |
|---|---:|---:|---:|---:|
| syntriq/lupe-german-reranker-small | 25,5 % | 61,8 % | 61,4 % | 75 ms/Paar |
| syntriq/lupe-multilingual-reranker-small | 23,6 % | 62,5 % | 61,4 % | 75 ms/Paar |
| syntriq/lupe-multilingual-reranker-base | 23,6 % | 59,5 % | 56,8 % | 176 ms/Paar |
| Horizon-Labs multilingual-reranker-small | 24,3 % | 59,8 % | 58,3 % | 76 ms/Paar |
| multilingual-e5-small | 16,6 % | 59,8 % | – | 24 ms/Text |
| Arctic-Embed-M v2.0 int8 (Anfrage mit, Dokument ohne Präfix) | 17,0 % | 58,7 % | 55,2 % | 67 ms/Text |
| Arctic-Embed-M v2.0 fp32 (ebenso) | 17,0 % | – | – | 110 ms/Text |

Kein Modell verbessert die Wahl der Engine; das größere Modell (lupe-multilingual-base) schneidet in der Kombination sogar schlechter ab. Arctic liegt mit korrekter Präfixregel nicht über E5 und ist drei- bis fünfmal langsamer. Reranker und ein Embedding-Wechsel werden nicht eingebaut.

### 4.4 Gelerntes Methodenmodell

Das bedingte Logit aus 4.2 wurde als Umordnung der ersten zehn Kandidaten je Schritt in die Engine eingesetzt (Rangsumme Ranking + Modell, genannte Methoden behalten ihren Platz; `packages/fmt-core/src/methodenmodell.ts`). Kreuzvalidiert über fünf Falten nach Szenario, jeweils im echten Einsatzweg der Engine: Acc-1 62,5 → 65,2 %, Uns-1 2,7 → 1,5 %, Exact-1 26,8 → 24,4 %. Das Modell ändert 666 von 770 Plänen; im Blindurteil ganzer Pläne (160 Pläne, vier Gutachter) steht es 83:74 bei 3 Unentschieden (p = 0,52). Der Gewinn je Schritt trägt sich also nicht in die Planqualität. Das Modell ist nicht aktiv; es liegt unter `evaluation/methodenmodell/` und wirkt nur, wenn es als `data/methodenmodell.json` abgelegt oder über `FMT_METHODENMODELL=<pfad>` geladen wird.

### 4.5 Kettenmodell gegen starke Regelgründe

Darf das Kettenmodell auch vom Leser gelesene Zielarten oder Zieltypen aus dem Text überstimmen (Vorsprung 0,15–0,5)? Kreuzvalidiert 70,8–71,5 % gegenüber 71,1 %, Holdout 67,4–68,0 % gegenüber 68,0 %: kein Gewinn, unverändert.

### 4.6 E5-Textvektoren als Merkmal der Kettenwahl

Für 464 reale WLO-Szenarien liegen E5-Vektoren des ganzen Anfragetexts vor. Kreuzvalidiert: Lesermerkmale 69,4 %, E5 allein 64,7 %, beide 69,8 % akzeptabel (Regel 60,6 %). Der Textvektor bringt über die gelesenen Merkmale hinaus nichts (`scripts/kettenmodell/e5_merkmal_test.py`).

### 4.7 Nicht übernommene Ideen aus den Testbranches

- Medien-, Sicherheits- und Altersprüfungen aus `ketten-fix-v2-sprint` (Commit 5972f6f) arbeiten mit festen Wortlisten (z. B. bestimmte Gefahrstoffe, Geräte). Sie widersprechen der Vorgabe, nur generische Lösungen zu übernehmen.
- Das Prozess-Gold für 300 Szenarien (`feat/gold-scenario-method-comparison-20`) ist laut eigener Beschreibung regelbasiert erzeugt und ungeprüft; das Ketten-Gold dieses Berichts ersetzt es.
- Zeitverteilung aus `ketten-fix-v2-sprint` (hybrid-rerank.ts, Stufe 3): Abschlussdeckel (≤ 22 % des Budgets), Auffüllen langer Einheiten auf 90 % und der Darbietungsdeckel von 20 min standen schon in main. Neu geprüft und übernommen sind die zwei fehlenden Deckel (Variante F in Abschnitt 5). Die feste Liste rezeptiver und gesprächsförmiger Methoden aus v2 ist durch Facetten ersetzt: Darbietung = erste Interaktion `plenum-lehrergeleitet` mit Rolle `instrukteur`, Plenumsgespräch = erste Interaktion beginnt mit `plenum`. Eine breitere Fassung (Engagement `passiv` oder Darbietung) traf 43 Methoden, darunter aktive wie Chorsprechen und Bewegungspause, und wurde nicht verwendet.
- Zwei-Block-Gliederung aus v2 (`routes/api.ts`, über 120 min): teilt die Schritte in zwei Blöcke und setzt eine Pause von 10 min dazu. Die Pause kommt zum Zeitbudget hinzu statt aus ihm, der Plan selbst ändert sich nicht (nur ein zusätzliches Antwortfeld). Nicht übernommen; eine Pause innerhalb des Budgets wäre eine eigene Änderung der Zeitverteilung.
- Vorabprüfungen aus v2: der Altershinweis für die Primarstufe steht schon in main; der Hinweis „Mikro-Impuls“ unter 20 min betrifft keinen Fall der Gold-Sätze und ist eine feste Textvorlage. Nicht übernommen.
- Der Befund desselben Branches, dass die Lernhandlungssuche (search_methods) alle Kandidaten als „zu klären“ führt, liegt an der ungeprüften Tätigkeitsangabe im Katalog. Das ist Datenkuration, keine Ranking-Frage, und bleibt offen.

### 4.8 Brauchen Methoden die Stundenmerkmale?

Für die 60 Szenarien des Methoden-Golds liegen die sieben Stundenmerkmale vor (Haiku, Fassung 2; 40 aus den Lesungen der Kettenwahl, 20 neu gelesen; `evaluation/method-selection/gold/stundenmerkmale-haiku.jsonl`). Bedingtes Logit je Kettenschritt wie in 4.2, gleiche Falten (`scripts/modell-messung/methoden_werte.py`). Acc-1 aller Methodenmerkmale: 56,4 %.

| Variante | Acc-1 | gewinnt:verliert gegen 56,4 % (Schritte) | p (McNemar) |
|---|---:|---:|---:|
| Brücke über den SKOS-Bezug (Methode trägt den relatedMatch-Wert: Hauptarbeitsform → Handlung, Funktion → Lernfunktion, Sozialform → Interaktion, Vorlauf → Raum-Zeit) | 57,1 % | 15:13 | 0,85 |
| gelernte Paare Stundenmerkmal × Methodenwert (Kategorie, erste Handlung, Interaktion, Lernfunktion) | 64,1 % | 37:17 | 0,01 |
| nur Paare mit **Arbeitsgegenstand** | 65,3 % | 33:10 | < 0,01 |
| nur Paare mit Hauptarbeitsform | 61,4 % | 25:12 | 0,05 |
| nur Paare mit Ausgangspunkt | 59,8 % | 24:15 | 0,20 |
| nur Paare mit Sozialform, Stundenprodukt, Stundenfunktion oder Vorlauf | 54,8–58,3 % | – | ≥ 0,46 |
| Kontrolle: Stundenmerkmale zwischen Szenarien vertauscht (3 Läufe) | 44,4–51,7 % | – | – |

Die Brücke über den bestehenden SKOS-Bezug bringt nichts, weil die Handlungspassung des Kettenschritts dieselbe Information schon trägt. Der Arbeitsgegenstand der Stunde dagegen trägt eigene Information für die Methodenwahl, die keine Methodenfacette abbildet; die Kontrolle mit vertauschten Werten fällt unter die Grundlinie, der Gewinn hängt also am Szenario. Die tragenden Paare sind allgemein und fachlich plausibel: Körper ↔ Bewegungshandlung, Versuch ↔ Experimentierkategorie und Problemlösen, Sprache ↔ darstellende Handlung, eigenes Produkt ↔ Gestalten und Rückmeldung. Folgerung: Methoden sollten einen Arbeitsgegenstand tragen (Werte der Liste `arbeitsgegenstand`), die Engine sollte ihn mit dem Arbeitsgegenstand der Stunde abgleichen. Das ist eine Datenerweiterung und braucht Freigabe; das Logit liegt unter der Engine (62,5 %), der Gewinn in der Engine ist erst noch zu messen.

### 4.9 Rückwärtsanalyse der Methodenzuordnung

Die Engine plant jedes Gold-Szenario mit der Gold-Kette; je Schritt werden ihre Wahl und die ersten 15 Kandidaten festgehalten (`scripts/modell-messung/methoden_rueckwaerts.mts`, Auswertung `methoden_rueckwaerts.py`). Von 259 Schritten sind 96 nicht akzeptabel besetzt:

| Fehlwahl | Schritte |
|---|---:|
| akzeptable Methode auf Rang 2–3 der Engine (knapp) | 52 |
| akzeptable Methode auf Rang 4–15 | 28 |
| keine akzeptable Methode unter den ersten 15 | 13 |
| Rang 1, später im Plan ersetzt | 3 |

Was die knapp verfehlte akzeptable Methode von der gewählten unterscheidet (Vorzeichentest über 78 Schritte): Sie passt öfter mit ihrer **Kernhandlung** zum Schritt (21:7), ist kürzer (Mindestdauer ≤ 20 min, 15:3), zielt öfter auf „erschaffen“ (20:7) und lässt den Lernweg öfter bei den Lernenden (22:10). Die gewählte ist öfter lehrergeleitet (Plenum 24:11, Rolle Instrukteur 22:9) und gehört öfter zum Fachbereich Sprachen oder Gesellschaft, ohne dass das Szenario dazu gehört (13:3, 12:3). Auffällig: Die akzeptable Methode verfehlt öfter den **Aufgabentyp** des Schritts (15:1). Die Aufgabentypen an Schritten oder Methoden sind also zu eng; der Malus selbst ändert am Gold nichts (Gewicht 3, 1,5 und 0 geben dieselbe Wahl), weil die Reihenfolge vorher entschieden ist. In 13 Schritten fehlt jede akzeptable Methode unter den ersten 15, obwohl sie im Pool liegt; meist sind es lange Arbeitsformen (Experiment, Sechs Denkhüte, Lernwerkstatt) in Hauptschritten, die die Engine zugunsten kurzer allgemeiner Methoden übergeht, einmal eine Lernfunktion, die der Schritt nicht vorsieht.

### 4.10 Vokabular Arbeitsgegenstand, Fassung 3

Fable hat alle 363 Methoden mit der Liste aus Fassung 2 ausgezeichnet und dabei 63-mal einen fehlenden Wert vorgeschlagen. Die Vorschläge bündeln sich zu vier Lücken: Fall oder Problemsituation (auch simuliert, z. B. Planspiel, problemorientiertes Lernen), Positionen zu einer Streitfrage (Debattenformen), eigenes Lernen (Lernstand, Vorwissen, Lernprozess; Feedback- und Reflexionsformen) und realer Ort (Exkursion). Fassung 3 (`evaluation/arbeitsgegenstand-v3/LISTE.md`) ergänzt diese vier Werte und weitet drei Definitionen (Werk schließt einzustudierende Stücke ein, Versuch den Umgang mit Geräten, eigenes Erleben das Miteinander der Gruppe).

| | Fassung 2 | Fassung 3 |
|---|---:|---:|
| Werte | 10 | 14 (+ „beliebig“ für Methoden) |
| Methoden ohne passenden Wert (Fable) | 63 von 363 | 8 von 363 |
| Szenarien ohne passenden Wert (Haiku / Fable) | – | 5 von 960 / 5 von 200 |
| Kappa Haiku–Fable (200 Szenarien) | 0,74 | 0,73 |

Die restlichen Lücken sind klein: Abruf gelernten Wissens (4 Methoden), KI-Ausgaben prüfen (2), eigene Darbietung oder Fertigkeit (2). Der Weltbezug ist keine gröbere Fassung desselben Merkmals: Sachinformation verteilt sich über alle vier Weltbezüge (82 Gegenstand, 10 Selbst, 33 Andere, 32 Gesellschaft), eigenes Produkt ebenso. Weltbezug sagt, worauf sich der Inhalt bezieht, der Arbeitsgegenstand, in welcher Form er bearbeitet wird.

Für die Methodenwahl gilt: Der direkte Abgleich (Methode trägt den Arbeitsgegenstand der Stunde) hebt die Akzeptanzquote je Paar stark (10 % gegenüber 2 % im Hauptschritt), verbessert die erste Wahl im Logit aber nicht (54,4 %, n. s.); gelernte Paare Arbeitsgegenstand × Kategorie/Handlung der Methode heben das Logit wie in 4.8 (65,3 %, 29:6). In der Engine bringt keins von beiden etwas: Als Umordnung der ersten zehn Kandidaten erreichen Logit mit und ohne Paare je 67,6 % Acc-1. Was der Arbeitsgegenstand trägt, nimmt die Engine schon über Text und Handlung auf. Fassung 3 ist damit vor allem ein besseres Beschreibungsmerkmal der Stunde (Kettenwahl, Anzeige); an Methoden lohnt es sich als Katalogangabe, nicht als Rangkriterium.

### 4.11 Tätigkeitsangaben der Methoden geprüft

Fable hat Kern- und Nebenhandlungen, Aufgabentypen und Klasse aller 363 Methoden gegen ihre Beschreibung geprüft (ohne Gold-Hinweise; `evaluation/arbeitsgegenstand-v3/taetigkeiten-pruefung-fable.jsonl`). Geändert: Kern bei 93, Neben bei 171, Aufgabentyp bei 158 Methoden (im Mittel 1,6 → 2,2 Aufgabentypen je Methode), Klasse bei 21; 17 Methoden hatten noch keine Angaben.

| Fassung | Gold Acc-1 | Blindurteil (neu:alt) |
|---|---:|---:|
| alle Korrekturen | 61,8 % | 69:78 (148 Pläne) |
| Sozialformen, Hilfen, Werkzeuge und Methoden ohne Kernhandlung bleiben neutral | 62,5 % | 62:50 (112 Pläne, p = 0,30) |

Die erste Fassung verlor, weil Sozialformen (Partnerarbeit, arbeitsteilige Gruppenarbeit) Kernhandlungen bekamen und damit in Schritten mit anderer Handlung als „handlungsfremd“ zurückfielen; die Gutachter vermissten sie gerade dort. Übernommen ist die zweite Fassung (`data/entwurf/schrittpassung.json`, Feld `pruefung`). Für Tafelabschrift bleibt die alte Angabe, weil die Handlungsliste keinen Wert für Abschreiben hat; für freies Sprechen gibt es seit 4.12 den Wert act.communicate. Die Angaben bleiben KI-Angaben (Regel K-3); „zu klären“ in der Lernhandlungssuche löst sich erst mit der Bestätigung durch eine Fachperson (Prüfliste).

### 4.12 Fassung 3 übernommen und Lernhandlung „sich sprachlich verständigen“

Fassung 3 des Arbeitsgegenstands ersetzt die bisherige Werteliste im Szenario (`data/vocab.json`, 14 Werte); die Kettenwahl ist neu trainiert (`trainiere_werte.py --ag=v3`). Methoden tragen den Arbeitsgegenstand nicht (4.10).

Die Handlungsliste hatte keinen Wert für freies Sprechen und Gesprächeführen; Sprachmethoden fielen deshalb auf „Verfahren ausführen“ zurück. Neu ist `act.communicate` („Sich sprachlich verständigen“, Zielart Prozeduren, ICAP interaktiv, Entwurf `proposal_unreviewed`). Angebunden sind:

- Lesemuster in `lernhandlung.ts` (Dialog/Gespräch führen, üben oder spielen; sich unterhalten oder verständigen; frei sprechen; Sprechen üben; telefonieren), generisch über Satzbau, nicht über Einzelbegriffe einer Methode;
- Kette „Sprechen üben“: Schritte 3 und 4 erwarten die Handlung;
- 14 Methoden: Kern bei Aktivem Zuhören, Simulation globale, Tandem-Lernen; Neben bei 11 Gesprächs- und Austauschformen (Fable-Prüfung gegen die Beschreibung, KI-Angabe nach K-3);
- Hauptarbeitsform „sprechen-ueben“ verweist per `skos:relatedMatch` auf den Wert.

Dazu eine allgemeine Regel der Zuordnung: Nennt die Anfrage eine Lernhandlung, zählt sie in Übungs- und Transferschritten mit, sofern sie zur selben Zielart gehört wie die Handlung des Schritts. So gewinnt Tandem-Lernen im A2-Integrationskurs („Arztgespräch üben“) den Übungsschritt, ohne dass Sprachmethoden in fachfremden Übungsschritten vorrücken.

Wirkung: Im Lese-Gold erwarten zwei Fälle die neue Handlung und werden gelesen. Von 770 Gold-Plänen ändert sich einer (Englisch Klasse 3, Scratch-Übersetzer programmieren: Tandem-Sprachlernen fällt aus dem Übungsschritt, dort steht jetzt variierendes Üben, im Wiederholen Peer-Tutoring); Ketten bleiben gleich. Ein Blindurteil über einen Plan trägt nichts; der Tausch ist fachlich plausibel, weil die Stunde Programmieren übt. Die Untergrenze `ausText` sinkt um eins, weil das strengere Gold in S05 eine Methode mit der neuen Handlung erwartet, die der Plan nicht hat. Der Gewinn liegt vor allem in Suche und Anzeige: Sprachmethoden sind unter der Lernhandlung auffindbar statt unter „Verfahren ausführen“.

## 5 Blind geprüfte Änderungen

| Variante | Inhalt | Urteil (neu:alt) | Entscheidung |
|---|---|---:|---|
| A | Ranking-Gewichte aus v2 (Toleranz 0,25, Entwurf 1,2, Fachbereich passt −1,5, Begleitziel −0,2) | 88:62, p = 0,04 | übernommen |
| B | A + genannte Merkmale vor Entwurfsstatus, letzter Schritt nie ungesichert, keine zweite Darbietung, kooperative Kette verlangt Zusammenarbeit im Hauptschritt | 144:118; auf gleichen Plänen 213:168, p ≈ 0,02 | übernommen |
| C | genannte Darbietung nicht ans Ende/neben andere Darbietung; Ausreißer-Fix „verstehen“ | 3:15, p = 0,0075 | verworfen |
| D | Lerngruppenpassung aus der Differenzierungsmatrix (E50): passende Methode −0,45, unpassende +1,5 | 6:3, p = 0,51 (9 Pläne) | übernommen, schwache Evidenz |
| E | gelerntes Methodenmodell ordnet die ersten zehn Kandidaten je Schritt um | 83:74, p = 0,52 | nicht aktiv |
| F | Zeitdeckel aus v2, über Facetten: Darbietung ≤ ein Viertel des Budgets (≤ 20 min, Primar ≤ 12), Plenumsgespräch in Einheiten > 120 min ≤ 35 min, nie unter der Mindestdauer; frei gewordene Minuten an die übrigen Arbeitsschritte, was sie nicht aufnehmen, bleibt beim gekappten Schritt | erste Fassung 54:32 (86 Pläne, p = 0,02); endgültige Fassung 53:24 (77 Pläne, p = 0,001) | übernommen (`FMT_PACING=aus` schaltet ab) |
| – | support.function/feedback.level als Bonus (v2) | statistisch kein Signal | nicht geprüft, verworfen |
| – | psychomotorische Methoden nur in Praxisräumen als Gefahrenquelle | verlor Sicherheitshinweis (Erste Hilfe) | verworfen |

Datenkorrektur: Das Hörsaalexperiment (POE) ist nur für Hochschule und Erwachsenenbildung vorgesehen (Quelldaten `data/fmt4/methoden`).

## 6 Folgerungen für das Paper

1. Für die Kettenwahl sind Zielart, Lernhandlung, Fachbereich, Lernzielniveau und Ansatz die tragenden Parameter. Mehrere davon (Lernzielniveau, Weltbezug, Repräsentation) werden aus Lehrkrafttexten heute nicht gelesen; die Lücke zwischen 72 % (gelesen) und 82 % (Gold) ist eine Lese-, keine Modelllücke.
2. Für die Methodenwahl ist die Passung der Lernhandlung zwischen Kettenschritt und Methode das einzige starke Merkmal. Die übrigen Facetten wirken als Ausschluss- und Feinkriterien, nicht als Rangkriterium.
3. Ein am Schritt-Gold gelerntes Methodenmodell verbessert die Schrittwahl um knapp drei Punkte, aber nicht das Urteil über den ganzen Plan. Gold je Schritt und Planurteil messen Verschiedenes; für die Methodenwahl braucht es Gold auf Planebene.
4. Neuronale Reranker und Embeddings verbessern die regelbasierte, facettengestützte Wahl nicht.
5. Statistische Verbesserungen auf Gold-Sätzen gelten erst nach Blindurteil ganzer Pläne als belegt; mehrere rechnerisch gute Varianten verloren blind.

## 7 Reproduktion

- Kettenparameter: `npx tsx scripts/kettenmodell/merkmale.mts /tmp/km.jsonl`, dann `python3 scripts/kettenmodell/parameter_messung.py /tmp/km.jsonl --json=docs/qualitaet/kettenfix-parameter.json`
- Methodenparameter: `python3 scripts/modell-messung/methoden_parameter.py --json=docs/qualitaet/kettenfix-methoden-parameter.json`
- Engine am Methoden-Gold, optional mit Modellscores: `npx tsx scripts/modell-messung/methodengold.mts [scores.json.gz] [K] [gewicht]`
- Methodenmodell: `python3 scripts/modell-messung/methoden_parameter.py --modell=<pfad> [--falte=k/5]`, Prüfung im Einsatzweg `MM=<pfad> MM_FAELLE=<ids> npx tsx scripts/modell-messung/methodengold.mts`
- Pläne und Blindpakete: `scripts/kettenfix/plaene.mts`, `pakete.py`, `auswerten.py`

## Anhang A: Parameter und Kettenwahl (vollständige Ausgabe)

761 Szenarien, H(Kette) = 4.02 bit, I(Regelkette; Gold) / H = 23.9%.

| Parameter | im Gold belegt | davon im Text | Leser liest | Leser = Gold | Info Gold | über Regel hinaus | Info Leser |
|---|---:|---:|---:|---:|---:|---:|---:|
| zielart | 98% | 4% | 29% | 54% | 28.8% | 14.5% | 6.4% |
| handlung | 91% | 59% | 54% | 51% | 21.4% | 6.8% | 6.5% |
| fachbereich | 93% | 18% | 95% | 96% | 17.3% | 5.4% | 16.2% |
| lernzielniveau | 85% | 28% | 0% | – | 15.8% | 8.6% | 0.0% |
| ansatz | 42% | 29% | 85% | 48% | 12.8% | 5.0% | 6.0% |
| lernfunktion | 77% | 12% | 59% | 28% | 9.8% | 3.8% | 3.0% |
| weltbezug | 38% | 18% | 0% | – | 7.9% | 3.5% | 0.0% |
| repraesentation | 36% | 19% | 0% | – | 7.5% | 1.6% | 0.0% |
| bildungsstufe | 94% | 44% | 98% | 99% | 7.2% | 3.7% | 6.9% |
| raum | 16% | 81% | 19% | 85% | 5.5% | 0.5% | 3.6% |
| planungsprofil | 98% | 13% | 0% | – | 5.2% | 3.2% | 0.0% |
| gruppe | 39% | 98% | 41% | 100% | 3.2% | 2.6% | 3.0% |
| fachausstattungArt | 7% | 26% | 0% | – | 2.7% | 0.3% | 0.0% |
| zeitMin | 82% | 99% | 84% | 99% | 2.4% | 2.1% | 2.4% |
| liefert | 7% | 13% | 1% | 50% | 2.4% | 0.4% | 0.3% |
| maxTechnik | 39% | 28% | 32% | 54% | 2.3% | 1.2% | 1.4% |
| interaktion | 15% | 54% | 3% | 52% | 1.6% | 1.2% | 0.2% |
| raumBietet | 8% | 20% | 0% | – | 1.6% | 0.5% | 0.0% |
| nachweis | 5% | 11% | 0% | – | 1.5% | 0.3% | 0.0% |
| engagement | 7% | 7% | 9% | 57% | 1.4% | 0.7% | 0.6% |
| vorhanden | 4% | 0% | 0% | – | 1.2% | 0.6% | 0.0% |
| begleitziel | 5% | 25% | 1% | 100% | 1.2% | 0.7% | 0.2% |
| raumzeit | 10% | 27% | 7% | 32% | 1.1% | 0.2% | 0.5% |
| feedback | 3% | 29% | 0% | – | 1.1% | 0.9% | 0.0% |
| anleitung | 3% | 5% | 69% | 28% | 0.9% | 0.3% | 1.5% |
| vorwissen | 23% | 29% | 5% | 91% | 0.6% | 0.6% | -0.1% |
| sprachniveau | 1% | 71% | 0% | 67% | 0.5% | -0.0% | 0.1% |
| ohneSchrift | 1% | 36% | 1% | 100% | 0.4% | 0.2% | 0.2% |
| termine | 2% | 75% | 1% | 100% | 0.4% | 0.3% | 0.3% |
| reichweite | 84% | 2% | 0% | – | 0.3% | 0.7% | 0.0% |
| dqr | 1% | 0% | 0% | – | 0.2% | 0.2% | 0.0% |
| sequenz | 1% | 0% | 0% | – | 0.2% | 0.1% | 0.0% |
| rolle | 2% | 8% | 0% | – | 0.1% | -0.2% | 0.0% |
| maxVorbereitung | 0% | 100% | 0% | – | 0.0% | -0.1% | -0.0% |
| komplexitaet | 0% | 0% | 0% | – | 0.0% | -0.0% | 0.0% |
| lehrende | 2% | 67% | 1% | 100% | -0.1% | -0.2% | -0.1% |
| ohneInternet | 0% | 100% | 0% | 100% | -0.1% | -0.1% | -0.1% |

### Modellvergleich (5-fach-Kreuzvalidierung, akzeptable Kette)

| Variante | akzeptabel |
|---|---:|
| Regel allein | 61.2% |
| Leser | 62.0% |
| Leser + Regel | 66.0% |
| Leser + Regel + Wörter | 71.9% |
| Parameter-Gold (Obergrenze) | 81.5% |
| Parameter-Gold + Regel | 81.5% |
| Parameter-Gold ohne Zielart | 78.3% |
| Pipeline über 9 vorhergesagte Parameter | 71.9% |

### Weglassversuch (Parameter-Gold ohne Zielart, je ein Parameter weg)

| Parameter | Verlust (Punkte) |
|---|---:|
| fachbereich | +4.5 |
| handlung | +2.8 |
| ansatz | +2.2 |
| weltbezug | +1.6 |
| lernfunktion | +1.4 |
| repraesentation | +1.3 |
| interaktion | +0.8 |
| liefert | +0.5 |
| lernzielniveau | +0.5 |
| bildungsstufe | +0.5 |
| zeitMin | +0.4 |
| reichweite | +0.4 |
| nachweis | +0.4 |
| gruppe | +0.4 |
| raum | +0.3 |
| planungsprofil | +0.3 |
| engagement | +0.3 |
| begleitziel | +0.3 |
| termine | +0.1 |
| fachausstattungArt | +0.1 |
| anleitung | +0.1 |
| vorhanden | +0.0 |
| sprachniveau | +0.0 |
| sequenz | +0.0 |
| raumzeit | +0.0 |
| raumBietet | +0.0 |
| ohneInternet | +0.0 |
| maxVorbereitung | +0.0 |
| maxTechnik | +0.0 |
| lehrende | +0.0 |
| komplexitaet | +0.0 |
| feedback | +0.0 |
| dqr | +0.0 |
| vorwissen | -0.1 |
| rolle | -0.1 |
| ohneSchrift | -0.1 |

### Abhängigkeiten zwischen Parametern (Cramér's V, Gold, stärkste 25 Paare)

| Paar | V |
|---|---:|
| bildungsstufe × planungsprofil | 0.80 |
| raum × raumzeit | 0.75 |
| fachausstattungArt × raum | 0.74 |
| reichweite × zeitMin | 0.62 |
| handlung × lernzielniveau | 0.55 |
| lernzielniveau × zielart | 0.55 |
| feedback × vorhanden | 0.50 |
| raum × raumBietet | 0.47 |
| reichweite × termine | 0.46 |
| handlung × zielart | 0.45 |
| ansatz × lernfunktion | 0.45 |
| fachbereich × handlung | 0.44 |
| gruppe × raum | 0.43 |
| fachbereich × raum | 0.43 |
| fachbereich × zielart | 0.41 |
| maxVorbereitung × zielart | 0.41 |
| ansatz × interaktion | 0.41 |
| handlung × repraesentation | 0.40 |
| lernfunktion × zielart | 0.38 |
| liefert × zielart | 0.36 |
| fachbereich × planungsprofil | 0.36 |
| ansatz × handlung | 0.36 |
| ansatz × feedback | 0.36 |
| lernfunktion × lernzielniveau | 0.35 |
| feedback × lernfunktion | 0.35 |

## Anhang B: Methodenmerkmale (vollständige Ausgabe)

34908 Schritt-Kandidat-Paare aus 259 Schritten, akzeptabel 3.3%.

| Merkmal | Info-Anteil | Cramér V | Akzeptanz je Wert (häufigste) |
|---|---:|---:|---|
| anleitung | 1.3% | 0.07 | geleitet 3% (n=29642), explizit 5% (n=8157), offen 2% (n=5251) |
| ansatz | 4.7% | 0.12 | forschend 2% (n=8362), kooperativ 3% (n=8340), uebung 6% (n=6007), diskurs 4% (n=5984) |
| aufgabe | 0.5% | 0.04 | konzepte 3% (n=27785), afb2 3% (n=27705), wohlstrukturiert 3% (n=14403), afb3 2% (n=13666) |
| dauerMin | 9.2% | 0.15 | ≤20 4% (n=9899), >45 0% (n=8544), ≤45 2% (n=6625), ≤10 3% (n=5003) |
| engagement | 0.8% | 0.05 | konstruktiv 3% (n=24716), interaktiv 2% (n=21134), aktiv 4% (n=11392), passiv 3% (n=960) |
| evidenz | 0.3% | 0.03 | C 3% (n=23496), B 4% (n=8142), A 4% (n=3270) |
| fachbereich | 0.9% | 0.05 | uebergreifend 4% (n=22387), gesellschaft 2% (n=5650), sprachen 3% (n=5522), nawi-technik 3% (n=4214) |
| feedback | 0.3% | 0.04 | unmittelbar 3% (n=29084), fb-lehrkraft 3% (n=27876), bn-kriterial 3% (n=25705), formativ 3% (n=25619) |
| interaktion | 2.2% | 0.08 | einzel 4% (n=15968), kleingruppe-kooperativ 2% (n=15213), partner 4% (n=13543), plenum-lehrergeleitet 4% (n=11155) |
| internet | 1.4% | 0.05 | False 4% (n=31601), True 0% (n=3307) |
| kategorie | 10.1% | 0.24 | http://w3id.org/openeduhub/vocabs/didacticPlanningTools/18 2% (n=4430), http://w3id.org/openeduhub/vocabs/didacticPlanningTools/15 5% (n=4389), http://w3id.org/openeduhub/vocabs/didacticPlanningTools/14 3% (n=3675), http://w3id.org/openeduhub/vocabs/didacticPlanningTools/16 3% (n=3083) |
| lernfunktion | 1.2% | 0.06 | verstehen 3% (n=18660), anwendung 2% (n=15904), konsolidierung 4% (n=10475), orientierung 3% (n=10046) |
| lernzielniveau | 0.9% | 0.04 | verstehen 3% (n=30786), analysieren 3% (n=23335), anwenden 3% (n=21336), erinnern 4% (n=15421) |
| passt:aufgabentyp | 5.1% | 0.11 | ja 5% (n=19338), nein 1% (n=13860), ? 0% (n=1710) |
| passt:funktion1 | 3.6% | 0.10 | True 5% (n=17834), False 1% (n=17074) |
| passt:handlung | 7.0% | 0.14 | neben 2% (n=11700), kern 7% (n=11181), fremd 1% (n=9498), ? 1% (n=2529) |
| passt:rolle | 0.8% | 0.05 | haupt 3% (n=20289), rand 5% (n=8256), sicherung 3% (n=6363) |
| raumzeit | 0.5% | 0.03 | praesenz 3% (n=34367), synchron 3% (n=33594), distanz 4% (n=10929), asynchron 3% (n=5874) |
| reichweite | 7.2% | 0.13 | r2 3% (n=17083), r1 6% (n=8523), r3 0% (n=7694), r4 0% (n=1608) |
| repraesentation | 0.4% | 0.04 | symbolisch 3% (n=30546), ikonisch 3% (n=16992), enaktiv 2% (n=11407) |
| rolle | 0.7% | 0.05 | coach 3% (n=20566), moderator 3% (n=17115), instrukteur 4% (n=7250), feedbackgeber 2% (n=1327) |
| schrittklasse | 4.3% | 0.09 | e 4% (n=54311), o 3% (n=38416), m 3% (n=32528), h 4% (n=26949) |
| sequenz | 0.2% | 0.03 | instruktion-vor-problem 3% (n=17761), geblockt 2% (n=17543), massiert 3% (n=12052), problem-vor-instruktion 4% (n=4944) |
| spezialisiert | 0.9% | 0.05 | False 4% (n=25340), True 2% (n=9568) |
| status | 0.5% | 0.04 | entwurf 3% (n=33184), kuratiert 6% (n=1724) |
| steuerung.bewertung | 0.7% | 0.04 | geteilt 3% (n=18383), lehrkraft 4% (n=11997), lernende 3% (n=4528) |
| steuerung.inhalt | 1.7% | 0.06 | lehrkraft 4% (n=25318), geteilt 2% (n=6382), lernende 1% (n=3208) |
| steuerung.lernweg | 1.3% | 0.06 | lehrkraft 5% (n=14609), lernende 2% (n=12159), geteilt 2% (n=8140) |
| steuerung.organisation | 2.8% | 0.07 | lehrkraft 4% (n=28694), geteilt 1% (n=3554), lernende 0% (n=2660) |
| steuerung.sozial | 1.6% | 0.06 | lehrkraft 4% (n=27370), lernende 1% (n=4709), geteilt 3% (n=2829) |
| support.function | 0.2% | 0.02 | keine 3% (n=28316), support.scaffold 4% (n=5394), support.guidance 3% (n=2111), support.access 1% (n=735) |
| technik | 2.2% | 0.07 | t-keine 4% (n=29424), t-einzeln 0% (n=2200), t-geteilt 0% (n=2053), t-projektion 1% (n=1231) |
| vorbereitung | 2.4% | 0.08 | ≤15 4% (n=18347), ≤45 3% (n=10675), >45 1% (n=5756), ≤0 2% (n=130) |
| weltbezug | 0.8% | 0.04 | gegenstand 3% (n=28850), andere 3% (n=13449), gesellschaft 2% (n=9067), selbst 3% (n=8201) |

### Bedingtes Logit je Schritt (5-fach-CV nach Szenario)

Acc-1 mit allen Merkmalen: 56.4% (zum Vergleich Engine 62,5 %, Zufall 3.8%).

| weggelassen | Acc-1 | Verlust (Punkte) |
|---|---:|---:|
| passt:handlung | 45.6% | +10.8 |
| dauerMin | 54.4% | +1.9 |
| feedback | 54.8% | +1.5 |
| aufgabe | 54.8% | +1.5 |
| steuerung.sozial | 55.2% | +1.2 |
| raumzeit | 55.2% | +1.2 |
| interaktion | 55.2% | +1.2 |
| support.function | 55.6% | +0.8 |
| steuerung.bewertung | 55.6% | +0.8 |
| spezialisiert | 55.6% | +0.8 |
| sequenz | 56.0% | +0.4 |
| schrittklasse | 56.0% | +0.4 |
| rolle | 56.0% | +0.4 |
| lernzielniveau | 56.0% | +0.4 |
| anleitung | 56.0% | +0.4 |
| weltbezug | 56.4% | +0.0 |
| technik | 56.4% | +0.0 |
| steuerung.organisation | 56.4% | +0.0 |
| steuerung.lernweg | 56.4% | +0.0 |
| steuerung.inhalt | 56.4% | +0.0 |
| status | 56.4% | +0.0 |
| reichweite | 56.4% | +0.0 |
| passt:rolle | 56.4% | +0.0 |
| passt:aufgabentyp | 56.4% | +0.0 |
| engagement | 56.4% | +0.0 |
| vorbereitung | 56.8% | -0.4 |
| repraesentation | 56.8% | -0.4 |
| kategorie | 56.8% | -0.4 |
| internet | 56.8% | -0.4 |
| fachbereich | 56.8% | -0.4 |
| passt:funktion1 | 57.1% | -0.8 |
| lernfunktion | 57.1% | -0.8 |
| evidenz | 57.1% | -0.8 |
| ansatz | 57.1% | -0.8 |
