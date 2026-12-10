# Facetten-Nachtrag: Ergebnis (2026-12-10)

Freigabe: Jan, 2026-12-10 („ok nachtragen und codieren – ist freigegeben“) für den
Datenvorschlag `2026-12-10-facetten-datenvorschlag.md`, Teile A und B.

## Umsetzung

- Skripte: `scripts/fmt4/nachtrag-facetten.mjs` (Teil A, ruft Teil B auf) und
  `scripts/fmt4/nachtrag-facetten-b.mjs` (Regeln und Listen der Kodierrunde).
  Beide schreiben idempotent die Korrekturen `K41-FN…` in
  `data/fmt4/freigabe/datenkorrekturen.json`; angewendet mit
  `node scripts/fmt4/freigabe-anwenden.mjs`.
- 233 Korrekturen (A 20, B 213), dazu 6 vorhandene Vorschläge zu
  `performance.action`, die an Ort und Stelle aktiviert wurden
  (`data/fmt4/freigabe/fmt3-freigaben.json`), damit die Suchkern-Markierung erhalten bleibt.

| Facette | neue Aussagen |
|---|---|
| assessment.norm | 82 (meist kriterial; lernspiel sozial, service-learning individuell) |
| feedback.timing | 59 |
| differentiation.mode | 45 |
| feedback.level | 15 |
| feedback.information | 12 |
| task.demand_level | 9 |
| delivery.time | 6 |
| feedback.source | 5 |
| performance.action | 6 (aktiviert) |

Feedback-Ebene und -Information werden nur vergeben, wenn der Methodentext
ausdrücklich von Rückmeldung spricht. Wörter wie „begründen“ oder „erklären“
beschreiben das Tun der Lernenden und zählen nicht.

## Kontrollmessung (300 Szenarien)

`evaluation/fmt4/facetten-nachtrag.json` gegen `app-etappe2.json`: alle Kennzahlen,
Rohwerte und Fallbewertungen sind identisch. 4 von 300 Plänen weichen ab (Fälle 178, 238,
241, 250). In diesen Fällen wird eine andere Methode gewählt; am häufigsten taucht dann
kooperatives-skript auf.

## Tests

Die Suiten core, server und web laufen grün. Angepasst wurden: der D1-Vergleich in
`fmt2-daten.test.ts`, der nachgetragene Werte zum Anforderungsniveau ausnimmt, die Erwartung für
freinet-druckerei sowie 5 Gründe im Ablösungs-Fixture.

Teil C des Vorschlags (vorhandene Vorschläge) bleibt offen.
