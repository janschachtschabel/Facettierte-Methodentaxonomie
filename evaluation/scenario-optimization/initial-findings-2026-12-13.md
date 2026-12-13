# Initiale Bestandsaufnahme und Messstatus

Stand: 2026-12-13  
Arbeitsbranch: `feat/scenario-optimization-pilot`

## Ergebnis in einem Satz

Die vorhandenen Daten belegen bereits mehrere konkrete Ranking-Probleme und liefern sinnvolle Kandidaten für ein Screening; sie erlauben aber noch keine belastbare, unabhängige Aussage über die optimalen Parameter. Die neue Messinfrastruktur ist angelegt. Eine neue Generator-Messreihe wurde bewusst noch nicht gestartet, weil die Rankingparameter im aktuellen Code Konstanten und keine injizierbare Laufzeitkonfiguration sind.

## 1. Vorhandene Datengrundlage

| Bestand | Umfang | Verwendung / Einschränkung |
|---|---:|---|
| Synthetische Freitextfälle | 300 | Mehrfach in Optimierungsschleifen verwendet; Entwicklungs-/Regressionstests, kein Holdout |
| Echte WLO-Verlaufspläne | 178 | Mehrfach zur Entwicklung und Bewertung verwendet; nicht unabhängig |
| Zurückgehaltener WLO-Prüfsatz | 100 | Nach ersten Änderungen ebenfalls zur Auswahl weiterer Änderungen herangezogen; inzwischen kontaminiert |
| Frischer WLO-Satz | 192 | Für die damalige Schlusskontrolle vor der Messung unangesehen; danach als Entwicklungswissen verwendet, nicht mehr als zukünftiger Holdout |

Die WLO-Dokumentation hält fest, dass nach 605 gelesenen Kandidaten der verfügbare Pool für den frischen Satz erschöpft war. Deshalb ist ein neuer unabhängiger WLO-Holdout kurzfristig nicht einfach nachzuziehen. Ein kuratierter Goldsatz aus synthetisch entworfenen, fachlich geprüften Lehrkraftanfragen ist dafür der pragmatische nächste Schritt.

## 2. Bestehende Qualitätsindikatoren

### 2.1 Frischer WLO-Satz (192 Fälle, damaliger Schlusskontrollstand)

| Kennzahl | Ergebnis |
|---|---:|
| Stufenerkennung | 163/180 (90,6 %) |
| Fachbereich | 157/159 (98,7 %) |
| Zeit erkannt | 148/150 (98,7 %) |
| Zeitbudget gedeckt | 137/150 (91,3 %) |
| Leere Pläne | 0 |
| Phasen je Plan (Lehrkraft / App) | 4,8 / 4,9 |

Das sind Kennzahlen des damaligen dokumentierten Messstands, keine Messung dieses Branches. Insbesondere sagen Erkennungsquoten wenig über die fachliche und didaktische Qualität der ausgewählten Methoden aus.

### 2.2 WLO-Optimierung und Fehlbesetzungen

Im 178er-WLO-Satz sank die Zahl der im Gutachten als unpassend bezeichneten Methoden, die weiterhin im App-Plan standen, im dokumentierten Entwicklungsverlauf von 389 auf 276. Das ist ein nützlicher Indikator, aber kein vollständig unabhängiges Qualitätsmaß: Die Gutachten wurden zur gezielten Optimierung herangezogen und der Prüfsatz wurde wiederholt konsultiert.

### 2.3 E5-Ablation (2026-12-12)

| Vergleich | Geänderte Pläne | Besser : schlechter : gleich |
|---|---:|---:|
| E5 im Betrieb gegen ohne E5 | 254 | 93 : 116 : 45 |
| Zielart allein | 38 | 16 : 21 : 1 |
| Methodenzuschlag | 19 | 11 : 4 : 4 |
| Repräsentation allein | 85 | 28 : 51 : 6 |
| Engagement allein | 76 | 10 : 26 : 40 |
| Interaktion allein | 53 | 18 : 27 : 8 |

Die damalige Auswertung weist selbst darauf hin, dass der Judge in 352/353 Fällen erkannte, welche Variante aus welcher App stammte. Die Paarurteile sind daher nicht streng blind und explorativ. Die im Bericht dokumentierte Folgeentscheidung, Repräsentation, Engagement und Interaktion nicht mehr aus E5 zu befüllen, ist ein Hinweis darauf, dass einzelne Signale nicht automatisch die Planqualität verbessern.

## 3. Tatsächliche Rankingparameter im aktuellen Quellcode

Geprüft wurde `packages/fmt-core/src/ranking.ts`. Die folgenden Werte sind im Quellcode als `SOFT_WEIGHTS` bzw. `EQUIVALENCE_TOLERANCE` definiert:

| Parameter | Istwert | Funktion |
|---|---:|---|
| `textDistance` | 1,5 | Gewicht der semantischen Textdistanz |
| `fachbereichFremd` | 5 | Malus bei fachfremder Methode |
| `spezialisiertOhneAnlass` | 4,0 | Malus für anlassloses Spezialformat |
| `EQUIVALENCE_TOLERANCE` | 0,75 | Äquivalenzband für Kandidaten nahe am besten Soft-Score |
| `handlungFremd` | 5 | Malus, wenn Kernhandlungen nicht zum Schritt passen |
| `aufgabentypFremd` | 3 | Malus bei nicht passendem Aufgabentyp |

Wichtige Präzisierung: Diese Werte sind derzeit keine frei übergebbaren Runtime-Parameter. Ein Experiment, das sie nur in einer JSON-Datei ändert, hätte keinerlei Wirkung. Vor Generatorläufen muss daher eine test-only Injection-Schnittstelle ergänzt und gegen die unveränderte Baseline verifiziert werden. Produktionsdefaults bleiben dabei unangetastet.

## 4. Priorisierung für den ersten Versuch

Nicht alle Parameter gleichzeitig optimieren. Für den ersten Screening-Lauf sollten die Faktoren mit einer plausiblen, direkt prüfbaren Wirkung gewählt werden:

1. `handlungFremd` (5): unmittelbare Schritt-/Handlungspassung.
2. `fachbereichFremd` (5): fachliche Passung.
3. `spezialisiertOhneAnlass` (4): Vermeidung von unmotivierten Spezialmethoden.
4. `EQUIVALENCE_TOLERANCE` (0,75): Stabilität der Auswahl bei nahezu gleichwertigen Kandidaten.

`textDistance` (1,5) kann als fünfter Faktor aufgenommen werden, sofern das Designbudget reicht. `aufgabentypFremd` (3) zunächst getrennt untersuchen, weil es konzeptionell nahe an `handlungFremd` liegt und die Effekte sonst schwer auseinanderzuhalten sind.

Vorgeschlagene Level sind Screeningwerte, keine behaupteten Optima. Nach dem Screening müssen die stärksten Faktoren gezielt in feineren Stufen untersucht werden.

## 5. Goldsatz: Entwurf und Qualitätskontrolle

Zielgröße: 150 Fälle als erster kuratierter Pilot, davon etwa 100 Entwicklung und 50 gesperrte Validierung. Die Aufteilung erfolgt gruppiert nach Fallfamilien (Fach × Lernzieltyp × Stufe × Szenariostruktur), damit nahezu gleiche Aufgaben nicht in beide Partitionen gelangen.

Jeder Fall braucht:
- originalgetreue Lehrkraftanfrage und strukturierte Eingabe;
- harte Anforderungen und Ausschlussbedingungen;
- ein fachlich-didaktisches Erwartungsprofil;
- mehrere akzeptable Alternativen statt einer einzigen Musterlösung;
- Provenienz, Autor-/Reviewstatus und Split-Zuordnung.

Die 150 Fälle sind eine Pilotgröße, keine Power-Garantie. Vor dem Ausbau muss die Streuung der gepaarten Bewertungen und die Rater-Übereinstimmung gemessen werden. Ein primärer Endpunkt ist vorab festzulegen; harte Fehler (z. B. Zeitbudgetverletzung, ignorierte Sicherheitsanforderung, falsche Stufe) bleiben separate Guardrails.

## 6. Was dieser Commit tatsächlich enthält

- JSON-Schema für Goldfälle.
- Validator für eindeutige IDs und vollständige, disjunkte Development-/Validation-Splits.
- deterministischer Generator für vollständige bzw. greedy paarweise Versuchspläne.
- JSONL-Paaranalyse mit Szenario-Paarung, Win/Tie/Loss und Bootstrap-Konfidenzintervall des mittleren Unterschieds.
- Dokumentation des Datenstatus und der Parameter-Injektionsgrenze.

## 7. Noch nicht ausgeführt

- keine 150 Goldfälle erstellt oder fachlich abgenommen;
- keine Generatorvarianten berechnet;
- keine neuen LLM-/Expertenbewertungen erhoben;
- keine Signifikanztests oder Aussagen über Parameterwirkungen dieses Branches;
- keine Änderung der produktiven Rankingdefaults.

## 8. Nächste technische Schritte

1. Test-only Rankingkonfiguration einführen: `softScore`, `explainSoftScore` und `pickOrder` müssen dieselben injizierten Werte verwenden; Baseline-Reproduktion per Tests absichern.
2. Einen kleinen Goldsatz von 20–30 Fällen pilotieren und Bewertungsrubrik/Raterübereinstimmung kalibrieren.
3. Erst danach auf 100/50 Fälle erweitern und das Screening-Design erzeugen.
4. Varianten mit identischen Fällen, fixierter Modell-/Promptversion und anonymisierten, randomisierten Ausgaben bewerten.
5. Ergebnisse samt Rohdaten, Commit, Konfiguration und Judge-Version dokumentieren; Validierungssplit bis zur finalen Auswahl sperren.
