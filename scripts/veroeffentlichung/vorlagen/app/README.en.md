# Szenariobaukasten

[Deutsch](README.md) · **English**

**Plan teaching and learning scenarios on sound didactic grounds.** The Szenariobaukasten ("scenario construction
kit") builds a lesson sequence with suitable teaching methods from a short description of a lesson, adapts it to
subgroups of learners and suggests materials. It is based on an open,
machine-readable catalog of teaching methods. The user interface is in German.

- App: https://szenariobaukasten.de/
- Vocabularies (SKOS, German and English): https://vocabs.szenariobaukasten.de/, files: https://github.com/janschachtschabel/Szenariobaukasten-Vokabulare,
  persistent identifiers under `https://w3id.org/szenariobaukasten/`
- Author: Jan Schachtschabel

## Features

- **Five-step kit:** describe the plan, choose a sequence, take subgroups into account, assign materials, work out
  and export the plan.
- **Works without a language model:** lesson features, sequence, approach and methods are determined from rules,
  weighted features and small local models. A language model (OpenAI-compatible, also local) is optional.
- **Catalog:** methods, large-scale formats, didactic approaches, sequence patterns, supports and subgroups, each with
  its features.
- **Interfaces:** REST API under `/api`, Linked Data (SKOS, JSON-LD) and an MCP server for AI tools.
- **Materials:** suggestions from [WirLernenOnline](https://wirlernenonline.de/) for each phase.

## Quick start with Docker

```bash
docker compose up -d
# then: http://localhost:8120
```

The app starts without environment variables. Models are downloaded on first start, not built into the image. All
settings are described in [.env.example](.env.example) and (in German) in
[docs/DEPLOYMENT-UND-KONFIGURATION.md](docs/DEPLOYMENT-UND-KONFIGURATION.md).

## Without Docker (Node.js 22)

```bash
npm ci
npm run build
npm start          # http://localhost:8080
npm test           # test suite
```

## Structure

| Folder | Contents |
|---|---|
| `data/` | Taxonomy, catalog, weights and mappings (source of all data) |
| `packages/fmt-core/` | Core: loading, search, choice of sequence, approach and methods, planning |
| `apps/server/` | Server with REST API, Linked Data and MCP |
| `apps/web/` | User interface |
| `docs/vokabulare/` | Overview of all vocabularies |
| `scripts/` | Build and check scripts |

## Licenses

- Source code: [Apache License 2.0](LICENSE)
- Content, data, vocabularies and graphics: [CC BY 4.0](LICENSE-CONTENT.md), licensor Jan Schachtschabel
- OpenEduHub vocabularies taken over: CC0 1.0
- Fonts: SIL Open Font License 1.1 (via `@fontsource`)

Please attribute as: "Szenariobaukasten, Jan Schachtschabel, https://szenariobaukasten.de/". For citation see
[CITATION.cff](CITATION.cff).

## Use of AI

Parts of the source code, the data curation and the English translations were produced with the help of AI
language models and were reviewed, but not every single entry has been checked by a person. The German version is
authoritative.

## Development

This repository is generated from the development repository. Please report bugs and suggestions as issues.
