# Szenariobaukasten – Vokabulare

[Deutsch](#deutsch) · [English](#english)

## Deutsch

Dieses Repository enthält die kontrollierten Vokabulare des [Szenariobaukastens](https://szenariobaukasten.de/) und
seines Methodenkatalogs als SKOS im Turtle-Format, auf Deutsch und Englisch. Aus den Dateien baut
[SkoHub Vocabs](https://skohub.io/) lesbare Webseiten: <https://janschachtschabel.github.io/Szenariobaukasten-Vokabulare/>.

Stand: Version {{VERSION}}. Die Dateien werden aus dem Entwicklungsstand der App erzeugt und hier nicht von Hand geändert.

| Ordner | Inhalt |
|---|---|
| `merkmale/` | Alle Merkmale, mit denen der Baukasten Stunden und Katalogelemente beschreibt (`merkmale.ttl`), und je Merkmal ein Vokabular mit seinen Werten |
| `facetten/` | Die Facetten-Vokabulare der Methodenbeschreibungen, etwa Bildungsstufe, Sozialform und Fachbereich, sowie die Ablaufketten (`ablaufmuster.ttl`, mit ihren Phasen in `funktionskette.ttl`), mit Verweisen auf die OpenEduHub-Vokabulare |
| `methoden/` | Die Methoden des Katalogs mit Namen, Alternativnamen und Kurzbeschreibung, mit Verweisen auf ihre Klasse in den OpenEduHub-Planungsinstrumenten und auf die Materialtypen, die sie brauchen |
| `ansaetze/` | Alle didaktischen Ansätze mit Beschreibung und Kennzeichen, verknüpft mit passenden Methoden und Ablaufketten |
| `teilgruppen/` | Binnendifferenzierung: Merkmale, nach denen der Baukasten Teilgruppen einer Lerngruppe beschreibt |
| `hilfen/` | Binnendifferenzierung: Hilfen und Anpassungen für Teilgruppen, von Lernzielen bis zur Lernumgebung |
| `oeh/` | Kopien der OpenEduHub-Vokabulare, die der Baukasten nutzt: Schulfächer, Hochschulfächer, Bildungsstufe, Materialtyp (fein und zusammengefasst) und didaktische Planungsinstrumente. Jeder Begriff verweist mit `skos:exactMatch` auf das Original und zeigt, welche Begriffe des Baukastens ihm entsprechen |

**Adressen.** Jeder Begriff hat eine dauerhafte Adresse unter `https://w3id.org/szenariobaukasten/`, zum Beispiel
`https://w3id.org/szenariobaukasten/vocab/merkmal/sozialform/`. Die Adressen leiten auf diese Seiten weiter und bleiben gültig,
auch wenn die Seiten umziehen. Die Weiterleitung bei w3id.org ist noch nicht eingerichtet, bis dahin lassen sich die
Adressen nicht aufrufen.

**Lizenz.** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de). Bitte so nennen:
„Szenariobaukasten – Vokabulare, Jan Schachtschabel, CC BY 4.0, https://w3id.org/szenariobaukasten/vocab/“. Ausnahme: Die Begriffe
in `oeh/` stammen von OpenEduHub / WirLernenOnline und stehen unter CC0 1.0, siehe [LICENSE.md](LICENSE.md).

**Englische Bezeichnungen.** Die englischen Texte sind Übersetzungen der deutschen Fassung, die mit Hilfe eines
KI-Sprachmodells entstanden sind. Maßgeblich ist die deutsche Fassung.

**Bauen.** Bei jedem Push auf `main` baut `.github/workflows/veroeffentlichen.yml` die Seiten in einem
SkoHub-Container und legt sie auf GitHub Pages. Einen Server braucht es dafür nicht.

## English

This repository contains the controlled vocabularies of the [Szenariobaukasten](https://szenariobaukasten.de/)
("scenario construction kit", a lesson planning app) and of its method catalog as SKOS in Turtle, in
German and English. [SkoHub Vocabs](https://skohub.io/) turns the files into browsable web pages:
<https://janschachtschabel.github.io/Szenariobaukasten-Vokabulare/>.

Version: {{VERSION}}. The files are generated from the development state of the app and are not edited here by hand.

| Folder | Contents |
|---|---|
| `merkmale/` | All features the kit uses to describe lessons and catalog elements (`merkmale.ttl`), and one vocabulary per feature with its values |
| `facetten/` | The facet vocabularies of the method descriptions, such as educational level, social form and subject area, and the lesson sequences (`ablaufmuster.ttl`, with their phases in `funktionskette.ttl`), with links to the OpenEduHub vocabularies |
| `methoden/` | The methods of the catalog with name, alternative names and short description, linked to their class in the OpenEduHub didactic planning tools and to the material types they need |
| `ansaetze/` | All didactic approaches with description and characteristics, linked to suitable methods and lesson sequences |
| `teilgruppen/` | Differentiated instruction: features the kit uses to describe subgroups of a learning group |
| `hilfen/` | Differentiated instruction: support measures and adaptations for subgroups, from learning goals to the learning environment |
| `oeh/` | Copies of the OpenEduHub vocabularies the kit uses: school subjects, university subjects, educational level, learning resource type (detailed and aggregated) and didactic planning tools. Every concept points to the original with `skos:exactMatch` and shows which concepts of the kit correspond to it |

**Identifiers.** Every concept has a persistent identifier under `https://w3id.org/szenariobaukasten/`, for example
`https://w3id.org/szenariobaukasten/vocab/merkmal/sozialform/`. The identifiers redirect to these pages and stay valid if the pages move.
The redirect at w3id.org is not set up yet, so the identifiers do not resolve until then.

**License.** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Please attribute as:
"Szenariobaukasten – Vocabularies, Jan Schachtschabel, CC BY 4.0, https://w3id.org/szenariobaukasten/vocab/". Exception: the concepts
in `oeh/` come from OpenEduHub / WirLernenOnline and are CC0 1.0, see [LICENSE.md](LICENSE.md).

**English labels.** The English texts are translations of the German version, produced with the help of an AI
language model. The German version is authoritative.

**Build.** On every push to `main`, `.github/workflows/veroeffentlichen.yml` builds the pages in a SkoHub container and
publishes them on GitHub Pages. No server is needed.
