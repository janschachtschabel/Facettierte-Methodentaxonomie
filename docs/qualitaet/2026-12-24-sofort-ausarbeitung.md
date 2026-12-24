# Ausarbeitung ohne LLM: was sie leistet und was nicht (2026-12-24)

## Ergebnis

Die Sofort-Ausarbeitung ist deutlich besser als die frühere Vorschau ohne LLM. Sie liefert den Ablauf vollständig, nach Rollen getrennt und mit Zeiten. Sie ersetzt das LLM nicht: Aufgaben, Beispiele, Texte und Lösungen zum Thema entstehen ohne LLM nicht. Beide Wege bleiben deshalb nebeneinander.

## Vergleich

Sechs Anfragen (Biologie 7, Mathematik 6, Geschichte 10, Deutsch 9, Berufsschule Wirtschaft, Sachunterricht 3), je die ersten vier Phasen, also 24 Phasen in drei Fassungen:

- früher: Vorschau ohne LLM aus main (5ab18d9)
- sofort: neue Fassung ohne LLM
- LLM: Antworten von Claude Sonnet 5.6 auf die unveränderten Prompts der App

Zwei Modelle (Claude Opus 5.6 und Claude Sonnet 5.6) bewerteten unabhängig voneinander mit 1 bis 5 Punkten, ohne die Herkunft zu kennen und in zufälliger Reihenfolge. Mittelwerte, Urteil 1 / Urteil 2:

| Kriterium | früher | sofort | LLM |
|---|---|---|---|
| Rollen getrennt | 2,4 / 1,3 | 5,0 / 4,9 | 5,0 / 4,9 |
| Ablauf vollständig | 2,0 / 2,2 | 4,8 / 3,9 | 5,0 / 4,5 |
| Auf das Thema zugeschnitten | 1,0 / 1,0 | 1,9 / 2,1 | 4,9 / 5,0 |
| Spart Vorbereitung | 1,0 / 1,0 | 2,1 / 2,0 | 4,5 / 4,8 |
| Sprache | 2,0 / 2,0 | 3,8 / 3,8 | 4,0 / 3,9 |
| Beanstandete Stellen | 3 / 5 | 10 / 11 | 21 / 7 |

In allen 24 Phasen setzten beide Urteile dieselbe Reihenfolge: LLM vor sofort vor früher.

## Grenzen des Vergleichs

- Beide Urteile stammen von Modellen, nicht von Lehrkräften. Claude hat auch die LLM-Fassung und die Schritttexte geschrieben.
- Die drei Fassungen sind am Stil erkennbar. Die Herkunft war verdeckt, die Art der Fassung nicht.
- Die LLM-Fassung stammt von Sonnet 5.6, nicht von dem Modell, das auf einem Server eingestellt ist.
- Die Anfragen enthielten keine Teilgruppen und keine WLO-Materialien.

## Danach behoben (nicht erneut bewertet)

- Verteilte Minuten widersprachen Schritten, die selbst Minuten nennen („5 Minuten einzeln … ca. 4 min“). Solche Methoden bekommen keine verteilten Zeiten mehr.
- Schritte nach der Stunde („nach einigen Tagen wiederholen“) zählten als Minuten der Phase. Schritte vor, nach oder außerhalb der Stunde stehen jetzt als „vorher“, „später“ oder „zu Hause“ (24 Methoden).
- Doppelte Nummern („1. 1. Text überfliegen“) und ein Schreibfehler in der Mystery-Methode.

Offen: Einzelne Katalogtexte nennen Beispiele aus einem Fach, die in anderen Fächern stören, etwa „Term“ beim Darstellungswechsel zum Wasserkreislauf.

## Auch versucht: WLO-Schlagwörter als Themeninhalt

Schlagwörter der jeweils zwölf ersten WLO-Treffer zu 15 aufgezeichneten Themen wurden durchgesehen. Brauchbar waren sie bei etwa fünf bis sechs Themen (etwa Fotosynthese, Stromkreis, Französische Revolution), sonst verrauscht oder leer. Automatisch eingesetzt würden sie Fehler in Pläne bringen; das ist nicht eingebaut.

Möglich bleibt, passende Stellen aus den 35.000 synthetischen Unterrichtsabläufen herauszusuchen. Das setzt deren Annotation voraus und ist nicht getestet.
