# Szenariobaukasten – Vokabulare

[Deutsch](#deutsch) · [English](#english)

## Deutsch

Dieses Repository enthält die kontrollierten Vokabulare des [Szenariobaukastens](https://szenariobaukasten.de/) und der
Facettierten Methodentaxonomie (FMT) als SKOS im Turtle-Format, auf Deutsch und Englisch. Aus den Dateien baut
[SkoHub Vocabs](https://skohub.io/) lesbare Webseiten, die auf GitHub Pages liegen.

Stand: FMT {{VERSION}}. Die Dateien werden aus dem Entwicklungsstand der App erzeugt und hier nicht von Hand geändert.

| Ordner | Inhalt |
|---|---|
| `merkmale/` | Alle Merkmale, mit denen der Baukasten Stunden und Katalogelemente beschreibt (`merkmale.ttl`), und je Merkmal ein Vokabular mit seinen Werten |
| `facetten/` | Die Facetten-Vokabulare der Methodenbeschreibungen, einschließlich der Abbildungen auf die OpenEduHub-Vokabulare |
| `methoden/` | Die Methoden des Katalogs mit Namen, Alternativnamen und Kurzbeschreibung |

**Adressen.** Jeder Begriff hat eine dauerhafte Adresse unter `https://w3id.org/fmt/`, zum Beispiel
`https://w3id.org/fmt/vocab/merkmal/sozialform/`. Die Adressen leiten auf diese Seiten weiter und bleiben gültig,
auch wenn die Seiten umziehen.

**Lizenz.** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de). Bitte so nennen:
„Szenariobaukasten – Vokabulare, Jan Schachtschabel, CC BY 4.0, https://w3id.org/fmt/vocab/“.

**Englische Bezeichnungen.** Die englischen Texte sind Übersetzungen der deutschen Fassung, die mit Hilfe eines
KI-Sprachmodells entstanden sind. Maßgeblich ist die deutsche Fassung.

**Bauen.** Bei jedem Push auf `main` baut `.github/workflows/veroeffentlichen.yml` die Seiten in einem
SkoHub-Container und legt sie auf GitHub Pages. Einen Server braucht es dafür nicht.

## English

This repository contains the controlled vocabularies of the [Szenariobaukasten](https://szenariobaukasten.de/)
("scenario construction kit", a lesson planning app) and of the Faceted Method Taxonomy (FMT) as SKOS in Turtle, in
German and English. [SkoHub Vocabs](https://skohub.io/) turns the files into browsable web pages on GitHub Pages.

Version: FMT {{VERSION}}. The files are generated from the development state of the app and are not edited here by hand.

| Folder | Contents |
|---|---|
| `merkmale/` | All features the kit uses to describe lessons and catalog elements (`merkmale.ttl`), and one vocabulary per feature with its values |
| `facetten/` | The facet vocabularies of the method descriptions, including mappings to the OpenEduHub vocabularies |
| `methoden/` | The methods of the catalog with name, alternative names and short description |

**Identifiers.** Every concept has a persistent identifier under `https://w3id.org/fmt/`, for example
`https://w3id.org/fmt/vocab/merkmal/sozialform/`. The identifiers redirect to these pages and stay valid if the pages move.

**License.** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Please attribute as:
"Szenariobaukasten – Vocabularies, Jan Schachtschabel, CC BY 4.0, https://w3id.org/fmt/vocab/".

**English labels.** The English texts are translations of the German version, produced with the help of an AI
language model. The German version is authoritative.

**Build.** On every push to `main`, `.github/workflows/veroeffentlichen.yml` builds the pages in a SkoHub container and
publishes them on GitHub Pages. No server is needed.
