# Szenariobaukasten – Vokabulare

[Deutsch](#deutsch) · [English](#english)

## Deutsch

Dieses Repository enthält die kontrollierten Vokabulare des [Szenariobaukastens](https://szenariobaukasten.de/) und
seines Methodenkatalogs als SKOS im Turtle-Format, auf Deutsch und Englisch. Aus den Dateien baut
[SkoHub Vocabs](https://skohub.io/) lesbare Webseiten: <https://vocabs.szenariobaukasten.de/>.

Stand: Version {{VERSION}}. Die Dateien werden aus dem Entwicklungsstand der App erzeugt und hier nicht von Hand geändert.

### Was die Vokabulare enthalten

Die Vokabulare beschreiben, wie Unterricht aufgebaut ist: womit gelernt wird, wie eine Stunde abläuft, wer mit wem arbeitet
und wie man sie an eine Lerngruppe anpasst. Alle {{ELEMENTE}} Elemente, aus denen die App Stunden zusammenstellt, sind enthalten,
dazu die Merkmale, nach denen sie ausgewählt werden.

**Bausteine für den Unterricht**

| Vokabular | Was man findet | Beispiele |
|---|---|---|
| Methoden (`methoden/`) | {{METHODEN}} Unterrichtsmethoden mit Kurzbeschreibung und anderen Namen; dazu ihre Einordnung bei OpenEduHub und die Materialtypen, die sie brauchen | Placemat-Methode, Gruppenpuzzle (Jigsaw), Offenes Stationenlernen |
| Ablaufketten (`facetten/ablaufmuster.ttl`) | {{KETTEN}} typische Abläufe einer Stunde, je nach Art des Ziels; ihre Schritte stehen in `facetten/funktionskette.ttl` | Konzept aufbauen und vernetzen, Wohldefinierte Probleme lösen |
| Didaktische Ansätze (`ansaetze/`) | {{ANSAETZE}} Ansätze mit Beschreibung und Kennzeichen, verknüpft mit passenden Methoden und Ablaufketten | Forschend, Sprachsensibel |

**Binnendifferenzierung**

| Vokabular | Was man findet | Beispiele |
|---|---|---|
| Teilgruppen (`teilgruppen/`) | {{TEILGRUPPEN}} Ausprägungen, mit denen sich Teilgruppen einer Lerngruppe beschreiben lassen, von Vorwissen über Sprache bis Förderbedarf. Lerntypen und Lernstile fehlen bewusst, weil sie als Grundlage der Methodenwahl nicht belegt sind | Vorwissen: gering, Selbstwirksamkeit: hoch |
| Hilfen (`hilfen/`) | {{HILFEN}} Hilfen und Anpassungen, von Lernzielen über Material und Zeit bis zur Lernumgebung | Gestufte Hilfestellungen, Individuelles Arbeitstempo |

**Merkmale zum Beschreiben und Auswählen**

| Vokabular | Was man findet | Beispiele |
|---|---|---|
| Merkmale (`merkmale/`) | {{MERKMALE}} Merkmale in acht Gruppen, jedes mit Leitfrage (`merkmale.ttl`) und eigener Werteliste. {{GETEILT}} davon nutzen die Werteliste der gleichnamigen Facette, damit nichts doppelt ist | Wissensart, Rolle der Lehrkraft, Form der Rückmeldung |
| Facetten (`facetten/`) | {{FACETTEN}} Wertelisten, mit denen Methoden, Abläufe und Anfragen in der App beschrieben sind | Bildungsstufe, Sozialform, Fachbereich, Funktion im Lernprozess, Aufgabentyp eines Schritts, W-Fragen der Planung |

**Merkmal oder Facette?** Merkmale beschreiben Stunden und alle Elemente der App in einfachen Worten, damit beides verglichen
werden kann. Facetten beschreiben vor allem Methoden und Abläufe genauer. Deshalb gibt es zu manchen Themen beides, zum
Beispiel zum Raumbedarf.

**Übernommen von OpenEduHub**

`oeh/` enthält Kopien der sechs OpenEduHub-Vokabulare, die der Baukasten nutzt: Schulfächer, Hochschulfächer, Bildungsstufe,
Materialtyp (fein und zusammengefasst) und didaktische Planungsinstrumente. Jeder Begriff verweist mit `skos:exactMatch` auf
das Original und zeigt, welche Begriffe des Baukastens ihm entsprechen. So lassen sich Inhalte aus OpenEduHub und
WirLernenOnline passend zu einer Methode oder einem Fach finden.

**Was an jedem Begriff steht:** eine dauerhafte Adresse, eine deutsche und eine englische Bezeichnung und die Verweise auf
verwandte Begriffe. Methoden, Ansätze, Merkmale und die meisten Facettenwerte haben außerdem eine Erklärung oder Leitfrage, ein
Teil der Hilfen Beispiele. Jede Seite gibt es auch als JSON-LD, das ganze Vokabular als Turtle-Datei in diesem Repository.

**Adressen.** Jeder Begriff hat eine dauerhafte Adresse unter `https://w3id.org/szenariobaukasten/`, zum Beispiel
`https://w3id.org/szenariobaukasten/vocab/methode/placemat`. Die Adressen leiten auf diese Seiten weiter und bleiben gültig,
auch wenn die Seiten umziehen. Der letzte Teil der Adresse ist die Kennung, die auch die App verwendet. Die Weiterleitung
bei w3id.org ist noch nicht eingerichtet, bis dahin lassen sich die Adressen nicht aufrufen.

**Lizenz.** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de). Bitte so nennen:
„Szenariobaukasten – Vokabulare, Jan Schachtschabel, CC BY 4.0, https://w3id.org/szenariobaukasten/vocab/“. Ausnahme: Die Begriffe
in `oeh/` stammen von OpenEduHub / WirLernenOnline und stehen unter CC0 1.0, siehe [LIZENZHINWEISE.md](LIZENZHINWEISE.md).

**Englische Bezeichnungen.** Die englischen Texte sind Übersetzungen der deutschen Fassung, die mit Hilfe eines
KI-Sprachmodells entstanden sind. Maßgeblich ist die deutsche Fassung.

**Bauen.** Bei jedem Push auf `main` baut `.github/workflows/veroeffentlichen.yml` die Seiten in einem
SkoHub-Container und legt sie auf GitHub Pages. Einen Server braucht es dafür nicht.

## English

This repository contains the controlled vocabularies of the [Szenariobaukasten](https://szenariobaukasten.de/)
("scenario construction kit", a lesson planning app) and of its method catalog as SKOS in Turtle, in
German and English. [SkoHub Vocabs](https://skohub.io/) turns the files into browsable web pages:
<https://vocabs.szenariobaukasten.de/>.

Version: {{VERSION}}. The files are generated from the development state of the app and are not edited here by hand.

### What the vocabularies contain

The vocabularies describe how teaching is built: what learners work with, how a lesson unfolds, who works with whom and how
to adapt it to a learning group. All {{ELEMENTE}} elements from which the app assembles lessons are included, along with the
features used to select them.

**Building blocks for lessons**

| Vocabulary | What you will find | Examples |
|---|---|---|
| Methods (`methoden/`) | {{METHODEN}} teaching methods with short description and alternative names, their class at OpenEduHub and the material types they need | placemat method, jigsaw, open learning stations |
| Lesson sequences (`facetten/ablaufmuster.ttl`) | {{KETTEN}} typical sequences of a lesson, depending on the type of goal; their steps are in `facetten/funktionskette.ttl` | building and connecting concepts, solving well-defined problems |
| Didactic approaches (`ansaetze/`) | {{ANSAETZE}} approaches with description and characteristics, linked to suitable methods and lesson sequences | inquiry-based, language-sensitive |

**Differentiated instruction**

| Vocabulary | What you will find | Examples |
|---|---|---|
| Subgroups (`teilgruppen/`) | {{TEILGRUPPEN}} values for describing subgroups of a learning group, from prior knowledge and language to special educational needs. Learning types and learning styles are deliberately left out because there is no evidence for them as a basis for choosing methods | prior knowledge: low, self-efficacy: high |
| Support measures (`hilfen/`) | {{HILFEN}} support measures and adaptations, from learning goals, materials and time to the learning environment | tiered support, individual work pace |

**Features for describing and selecting**

| Vocabulary | What you will find | Examples |
|---|---|---|
| Features (`merkmale/`) | {{MERKMALE}} features in eight groups, each with a guiding question (`merkmale.ttl`) and its own list of values. {{GETEILT}} of them use the value list of the facet with the same name so that nothing appears twice | type of knowledge, role of the teacher, form of feedback |
| Facets (`facetten/`) | {{FACETTEN}} value lists that describe methods, sequences and requests in the app | educational level, grouping format, subject area, function in the learning process, task type of a step, questions of lesson planning |

**Feature or facet?** Features describe lessons and all elements of the app in simple words so that the two can be compared.
Facets describe mainly methods and sequences in more detail. This is why some topics have both, for example room requirements.

**Taken from OpenEduHub**

`oeh/` contains copies of the six OpenEduHub vocabularies the kit uses: school subjects, university subjects, educational level,
learning resource type (detailed and aggregated) and didactic planning tools. Every concept points to the original with
`skos:exactMatch` and shows which concepts of the kit correspond to it. This makes it possible to find content from OpenEduHub
and WirLernenOnline that fits a method or a subject.

**What every concept has:** a persistent identifier, a German and an English label, and links to related concepts. Methods,
approaches, features and most facet values also have an explanation or guiding question, and some support measures have examples. Every page is
also available as JSON-LD, and each whole vocabulary as a Turtle file in this repository.

**Identifiers.** Every concept has a persistent identifier under `https://w3id.org/szenariobaukasten/`, for example
`https://w3id.org/szenariobaukasten/vocab/methode/placemat`. The identifiers redirect to these pages and stay valid if the pages move.
The last part of the identifier is the key the app uses. The redirect at w3id.org is not
set up yet, so the identifiers do not resolve until then.

**License.** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Please attribute as:
"Szenariobaukasten – Vocabularies, Jan Schachtschabel, CC BY 4.0, https://w3id.org/szenariobaukasten/vocab/". Exception: the concepts
in `oeh/` come from OpenEduHub / WirLernenOnline and are CC0 1.0, see [LIZENZHINWEISE.md](LIZENZHINWEISE.md).

**English labels.** The English texts are translations of the German version, produced with the help of an AI
language model. The German version is authoritative.

**Build.** On every push to `main`, `.github/workflows/veroeffentlichen.yml` builds the pages in a SkoHub container and
publishes them on GitHub Pages. No server is needed.
