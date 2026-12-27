# FMT 4.1 – Auswertungsstand 16 für die fachliche Durchsicht

Bezugsstand im Projekt ist 3001f1709d6375cf0451d0533570654bc75b70a1. Diese Fassung ist ein Entwicklungsvorschlag. Die Nummer 16 bezeichnet den Analyselauf, die Schema- und Produktversion bleibt 4.1. Die Datengrundlage ist synthetisch. Sie belegt keine Lernwirkung.

## Neuer Ablauf und didaktischer Ansatz

Die Kette `anwendung-sicherung-transfer` und das Muster `sequence.application_consolidation_transfer` sind im Entwicklungsbranch technisch aktiv, damit sie im Planer auswählbar sind. Der zugehörige Ansatz `approach.gesicherter-transfer` steht als Entwurf im Ansatzregister. Er ist eine zu prüfende didaktische Beschreibung. Einzuordnen ist vor allem, ob eine Variante der direkten Instruktion ausreicht. Das Muster setzt eine eigenständige Anwendung vor dem Abgleich und einen veränderten Fall nach der Sicherung voraus. Die letzte Einzelaufgabe soll zeigen, ob die Anpassung gelingt. Eine Unterrichtsphase kann mehrere Ereignisse enthalten. Die Zeitanteile sind Vorschläge für den Planer.

| Schritt | Funktion | Erwartetes Ergebnis |
|---|---|---|
| ast1 | Orientierung | Vermutung zur Ausgangsfrage |
| ast2 | Erwerb | Verstandenes Beispiel oder Regel |
| ast3 | Anwendung | Erster Lösungsweg |
| ast4 | Konsolidierung | Verglichene Lösungen und gesicherte Regel |
| ast5 | Problemlösen oder Anwendung | Angepasste Lösung im veränderten Fall |
| ast6 | Diagnose | Individuell zurechenbarer Nachweis |

Ein Beispiel ist B4-04038. Nach der gemeinsamen Klärung einer Zahlungsdifferenz kommt eine Fremdwährung ins Spiel. Danach werden individuell Kontrollfragen beantwortet. B4-03421 und B6-01793 illustrieren den Wechsel ebenfalls. Als Gegenprobe B5-00088 prüfen, wo eine weitere Rechenaufgabe auch reine Übung sein kann.

Die bisherige enge Suche in V15 fand 135 mögliche Pfade. Das zusätzliche Funktionsmerkmal Anwendung bei ast5 bindet auch vorhandene Transfermethoden wie transferaufgabe an. Der breitere Vergleich liefert 279 Kandidaten. 144 davon sind nur durch die Öffnung hinzugekommen. Diese Fälle zuerst auf echten Bedingungswechsel prüfen. Kein Training auf ungeprüften Vorschlägen. Die Gewichte der Klassifikatoren zur automatischen Kettenwahl sind unverändert. Den neuen Ablauf zur Prüfung gezielt auswählen.

## Vier neue Methodenprofile

| Kennung | Abgrenzung |
|---|---|
| teach-back | Eine Person erklärt zurück. Die erklärende Person nutzt die Wiedergabe zur Anpassung ihrer eigenen Erklärung. |
| kriterien-kartensortierung | Zuordnung nach explizitem Merkmal mit Begründung von Grenzfällen. Gegen Bildkarten-Zuordnung und freie Kategorienbildung abgrenzen. |
| getaktete-ergebnisrunde | Vergleichbare Kurzberichte zum selben Arbeitsauftrag. Als mögliche Variante des Referats prüfen. |
| stationsrotation-getaktet | Großform mit verbindlichem Zeitraster und Wechselrichtung. Freie Wahl der Reihenfolge und obligatorische Digitalstation sind getrennte Varianten im Bestand. |

Die kanonischen Profile befinden sich unter data/fmt4/methoden und ihre generierten Projektionen unter data/bausteine. Die Großform hat schrittklasse grossform, Reichweite r3 und einen Stationsplatz. Die übrigen Profile sind Methoden. Der fachliche Status ist entwurf. Operative Facetten sind für die technische Prüfung aktiv. Klasse, Zweck und Handlungsebene sind in der Vorschlagsliste zur Freigabe offen. K6 meldet einen vorhandenen Vorschlag ausdrücklich und unterscheidet ihn von einer fehlenden Angabe. Alle vier Methoden nutzen die vorhandene Zurückhaltung ohne spezifischen Anlass. Der Branch ändert das Matching über die Daten. Keine neuen namensbezogenen Regeln im Matcher.

Die 97 gleichlautenden Fälle der schrittweisen Verantwortungsübergabe verweisen zur Prüfung auf gradual-release. Expertengruppen mit gemeinsamer Ergebnissicherung sind häufig durch gruppenarbeit-klassisch beschreibbar. Für das Gruppenpuzzle müsste ein weiterer Wechsel in neu zusammengesetzte Gruppen belegt sein.

## Prüfen

Mit Node und npm aus dem Projektstamm ausführen. Die CI verwendet Node 22.

    npm ci
    npm run build
    npm test
    node scripts/fmt4/projektion.mjs --pruefen

Falls die Umgebung keine IPC-Sockets für die tsx-CLI zulässt, besteht der Build aus folgenden Schritten.

    npm -w @fmt/core run build
    cd packages/fmt-core
    node --import tsx scripts/build-artefacts.ts
    cd ../..
    npm -w @fmt/web run build
    npm -w @fmt/server run build

Die zusätzlichen Regressionstests liegen in packages/fmt-core/test/fmt4/szenarien-transfer.test.ts. Die Web-Testvorlage enthält nach der Stunde einen verteilten Abruf als Wiederkehr für die bestehende Regel R-07. Er ist kein siebtes Pflichtereignis. Vor einem Merge bitte die didaktischen Abgrenzungen, die Zeitwerte, die automatischen Vorschläge und die rechtliche Zuordnung der Inhalte prüfen.

## Datenverknüpfung

Die fünf neuen HF-Konfigurationen im Datensatz JanSchachtschabel/synthetic-german-lesson-plan-annotations beginnen mit fmt16_. Dieser Datensatz ist seit dem 27.12.2026 überholt. Aktuelle Annotationen stehen in JanSchachtschabel/synthetic-german-lesson-plans, die fmt16_-Konfigurationen wurden nicht übernommen. Registerschlüssel immer mit Typ verwenden. experiment und direkte-instruktion kommen sowohl als Kette als auch als Methode vor. Die Pfade referenzieren Muster und Ereignis, letztere sind im Kontext des Musters zu lesen. Für die Rückverfolgung Hauptphase und Plan mit fmt16_phasen verknüpfen. Die Phase trägt die ursprüngliche ID und gegebenenfalls den Textbereich. Originaltexte stehen in JanSchachtschabel/synthetic-german-lesson-plans. Die Daten und Profile beruhen auf den unter CC BY 4.0 bereitgestellten Materialien von Jan Schachtschabel und wurden für diese Auswertung erweitert.
