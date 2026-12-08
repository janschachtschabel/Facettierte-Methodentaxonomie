import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createSearch, createValidator, type CatalogBundle, type FmtData } from '@fmt/core';
import { SystematikPage } from '../src/pages/SystematikPage.js';
import { bestand, verboteneWendungen } from '../src/components/suchkern/systematik/daten.js';
import { profilBestand, neueSprungmarke } from '../src/components/profil/systematikDaten.js';
import { SUCHKERN, MitSuchdaten, PROFILE, ROOT } from './suchkern-hilfe.js';

/** Öffnet den Info-Knopf „Info: <thema>“ und gibt den Text seiner Karte zurück. */
function infoText(thema: string, wurzel: HTMLElement = document.body): string {
  const knopf = within(wurzel).getAllByRole('button', { name: `Info: ${thema}` })[0];
  fireEvent.click(knopf);
  return document.getElementById(knopf.getAttribute('aria-controls')!)!.textContent ?? '';
}


const BUNDLE = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist-data', 'catalog.bundle.json'), 'utf8')) as CatalogBundle;
const DATA = { ...BUNDLE, VERSION: BUNDLE.version } as unknown as FmtData;
const CATALOG = {
  bundle: BUNDLE,
  loading: false,
  error: null,
  blocksById: new Map(BUNDLE.bausteine.map((b) => [b.kennung, b])),
  search: createSearch(DATA, createValidator(DATA)),
  comparePair: [null, null],
  setComparePair: () => {},
  queueBlockForPlanner: () => {},
  labelOf: (_s: string, code: string) => code,
  valuesOf: (scheme: string) => {
    const s = BUNDLE.schemes.find((x) => x.id === scheme);
    return s ? s.werte || (s.gruppen || []).flatMap((g) => g.werte) : [];
  }
};
vi.mock('../src/data/CatalogContext.js', () => ({ useCatalog: () => CATALOG }));

afterEach(() => cleanup());

const zeige = () =>
  render(
    <MitSuchdaten>
      <SystematikPage />
    </MitSuchdaten>
  );

/** Sichtbarer Text eines Bereichs, Textknoten mit Leerzeichen getrennt; wörtliche Daten und Zitate ausgenommen. */
function oberflaechentext(wurzel: Element, ohne: string[] = []): string {
  const klon = wurzel.cloneNode(true) as Element;
  for (const sel of ['[data-daten]', '[data-zitat]', 'style', ...ohne]) klon.querySelectorAll(sel).forEach((e) => e.remove());
  const teile: string[] = [];
  const gehe = (n: Node) => {
    if (n.nodeType === 3) teile.push(n.textContent ?? '');
    n.childNodes.forEach(gehe);
  };
  gehe(klon);
  return teile.join(' ').replace(/\s+/g, ' ');
}

/** Fundstellen eines Treffers mit Umgebung, für eine lesbare Fehlermeldung. */
function umgebung(roh: string, treffer: string[]): string {
  let text = roh;
  for (const a of SUCHKERN.uiTexte.erlaubte_ausnahmen) text = text.split(a).join(' ');
  const klein = text.toLowerCase();
  return treffer
    .map((w) => {
      const i = klein.indexOf(w);
      return i < 0 ? w : `…${text.slice(Math.max(0, i - 80), i + w.length + 40)}…`;
    })
    .join(' | ');
}

// Erst Verstehen, dann Nachschlagen, am Ende Stand und Grenzen.
const ABSCHNITT_IDS = ['einstieg', 'w-felder', 'aussage', 'vertraege', 'zusageklasse', 'differenzierung', 'ablaufplanung', 'facetten', 'vokabulare', 'bestand', 'grenzen'];
const de = (n: number) => n.toLocaleString('de-DE');

describe('Systematik nach Facetten und W-Feldern', () => {
  it('Kopf und Abschnitte: Zahlen aus den Daten, 11 Abschnitte mit Sprungnavigation in der Reihenfolge der Seite', () => {
    zeige();
    expect(PROFILE.facetten.length).toBe(65);
    expect(PROFILE.szenarioFacetten.length).toBe(9);
    const kopf = screen.getByRole('heading', { level: 1 }).nextElementSibling?.textContent ?? '';
    expect(kopf).toContain('65 Methodenfacetten');
    expect(kopf).toContain('9 Szenariofacetten');
    expect(kopf).toContain('9 W-Felder');
    expect(kopf).toContain(`${SUCHKERN.vokabulare.length} Vokabulare`);
    const nav = screen.getByRole('navigation', { name: 'Abschnitte der Seite' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual(ABSCHNITT_IDS.map((id) => `#${id}`));
    const reihenfolge = [...document.querySelectorAll('.suchkern-systematik > section[id]')].map((s) => s.id);
    expect(reihenfolge).toEqual(ABSCHNITT_IDS);
    expect(document.getElementById('sichten')).toBeNull();
    expect(document.getElementById('merkmale')).toBeNull();
  });

  it('Seitenkopf: Übersicht der Taxonomie mit neun W-Feldern, Facetten je W-Feld, Sprung und Auswahl', () => {
    zeige();
    const kopf = document.querySelector('header.suchkern-kopf') as HTMLElement;
    const fig = within(kopf).getByRole('figure', { name: 'Übersicht der Taxonomie' });
    expect(fig.textContent).toContain('65 Methodenfacetten in 9 W-Feldern');
    const links = within(fig).getAllByRole('link').filter((a) => a.getAttribute('href') === '#w-felder');
    expect(links.length).toBe(9);
    for (const w of PROFILE.wFelder) {
      const a = links.find((l) => (l.textContent ?? '').includes(w.name))!;
      expect(a, w.id).toBeTruthy();
      expect(a.textContent).toContain(String(PROFILE.facetten.filter((f) => f.w_felder.includes(w.id)).length));
    }
    // Gruppen nach dem Planungsstatus der W-Felder (Anfrage gibt vor, Planung schlägt vor).
    const gegeben = BUNDLE.wfelder.filter((w) => w.planung === 'gegeben').length;
    expect(within(fig).getByRole('list', { name: 'W-Felder, die die Anfrage vorgibt' }).children.length).toBe(gegeben);
    expect(within(fig).getByRole('list', { name: 'W-Felder, für die die Planung Vorschläge macht' }).children.length).toBe(9 - gegeben);
    expect(fig.textContent).toContain(`${SUCHKERN.vokabulare.length} Vokabulare`);
    expect(fig.textContent).toContain('9 Szenariofacetten');
    // Ein Klick wählt das W-Feld im Abschnitt darunter.
    fireEvent.click(links.find((l) => (l.textContent ?? '').includes('Zeit'))!);
    expect(within(document.getElementById('w-felder')!).getByRole('button', { name: /^Zeit/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('Gesamtbild bei den Verträgen: jeder Kasten führt zu einem Abschnitt der Seite', () => {
    zeige();
    const sec = document.getElementById('vertraege')!;
    const fig = within(sec).getByRole('figure', { name: 'Grafik: Die Systematik auf einen Blick' });
    const svg = fig.querySelector('svg')!;
    expect(svg.textContent).toContain('65 Facetten in 9 W-Feldern');
    expect(svg.textContent).toContain(`${BUNDLE.ketten.length} Ablaufmuster`);
    const ziele = [...svg.querySelectorAll('a')].map((a) => a.getAttribute('href')!);
    expect(ziele.length).toBeGreaterThanOrEqual(7);
    for (const z of ziele) expect(document.getElementById(z.slice(1)), z).not.toBeNull();
  });

  it('Anatomie einer Aussage: eine echte Aussage aus den Profilen mit ihren Bestandteilen', () => {
    zeige();
    const sec = document.getElementById('aussage')!;
    const fig = within(sec).getByRole('figure', { name: 'Grafik: Anatomie einer Aussage' });
    const titel = fig.querySelector('svg title')!.textContent ?? '';
    const m = PROFILE.methoden.find((x) => titel.includes(x.name));
    expect(m, titel).toBeTruthy();
    for (const teil of ['Rolle', 'Kraft', 'Aussageart', 'W-Feld', 'Prüfstand']) expect(fig.textContent, teil).toContain(teil);
  });

  it('frühere Sprungmarken #sichten und #merkmale führen zu #w-felder und #facetten', () => {
    expect(neueSprungmarke('#sichten')).toBe('w-felder');
    expect(neueSprungmarke('#merkmale')).toBe('facetten');
    expect(neueSprungmarke('#bestand')).toBeUndefined();
    window.history.replaceState(null, '', '/systematik#merkmale');
    zeige();
    expect(window.location.hash).toBe('#facetten');
    window.history.replaceState(null, '', '/');
  });

  it('keine Versionsnummern, keine Merkmalscodes, keine Sichten im sichtbaren Text und in den Info-Karten', () => {
    zeige();
    const VERBOTEN = /FMT|\b[23]\.\d\b|\bF\d\d\b|\bE50\b|Altbestand|Altwert|abgelöst/;
    const t = oberflaechentext(document.body);
    expect(t.match(VERBOTEN)?.[0], umgebung(t, [(t.match(VERBOTEN)?.[0] ?? '').toLowerCase()])).toBeUndefined();
    // Außerhalb der Ablaufplanung (dort meint „Merkmal“ eine Eigenschaft der Lernenden) heißen die Bausteine Facetten und W-Felder.
    const ohneAblauf = ABSCHNITT_IDS.filter((id) => id !== 'ablaufplanung').map((id) => oberflaechentext(document.getElementById(id)!)).join(' ');
    expect(ohneAblauf.match(/Sicht|Merkmal/)?.[0], umgebung(ohneAblauf, [(ohneAblauf.match(/Sicht|Merkmal/)?.[0] ?? '').toLowerCase()])).toBeUndefined();
    for (const svg of document.querySelectorAll('svg')) expect(svg.textContent ?? '').not.toMatch(/FMT|\b[23]\.\d\b|\bF\d\d\b/);
    const knoepfe = screen.getAllByRole('button', { name: /^Info: / });
    expect(knoepfe.length).toBeGreaterThanOrEqual(5);
    for (const k of knoepfe) {
      fireEvent.click(k);
      const karte = document.getElementById(k.getAttribute('aria-controls')!)!;
      expect(karte.textContent ?? '', k.getAttribute('aria-label') ?? '').not.toMatch(/FMT|\b[23]\.\d\b|\bF\d\d\b/);
      fireEvent.click(k);
    }
  }, 60_000);

  it('Worum es geht: fünf Bausteine mit Sprung zum Abschnitt, Zusagegrenzen wörtlich', () => {
    zeige();
    const sec = document.getElementById('einstieg')!;
    const bausteine = sec.querySelector('dl[aria-label="Bausteine der Systematik"]') as HTMLElement;
    const links = within(bausteine).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(['65 Facetten', '9 W-Felder', 'Aussagen', 'Drei Verträge', `${Object.keys(SUCHKERN.uiTexte.klassen).length} Zusageklassen`]);
    for (const a of links) expect(document.getElementById(a.getAttribute('href')!.slice(1)), a.textContent ?? '').not.toBeNull();
    const grenzen = within(sec).getByRole('list', { name: 'Zusagegrenzen' });
    for (const [k, v] of Object.entries(SUCHKERN.uiTexte.zusagegrenzen)) expect(grenzen.textContent, k).toContain(v);
    expect(grenzen.textContent).toContain(`Alle ${de(profilBestand(PROFILE).aussagen)} Aussagen der Methodenprofile sind ungeprüft.`);
  });

  it('Klick auf ein W-Feld zeigt seine Facetten; ein W-Feld ohne Facetten sagt das', () => {
    zeige();
    const sec = document.getElementById('w-felder')!;
    const knoepfe = within(sec).getAllByRole('button', { name: /Facetten?$/ });
    expect(knoepfe.length).toBe(9);
    const zeit = PROFILE.facetten.filter((f) => f.w_felder.includes('zeit'));
    const knopf = within(sec).getByRole('button', { name: /^Zeit/ });
    fireEvent.click(knopf);
    expect(knopf.getAttribute('aria-pressed')).toBe('true');
    if (zeit.length) {
      const liste = within(sec).getByRole('list', { name: 'Facetten im W-Feld Zeit' });
      expect(within(liste).getAllByRole('listitem').length).toBe(zeit.length);
    }
    const leer = PROFILE.wFelder.find((w) => !PROFILE.facetten.some((f) => f.w_felder.includes(w.id)));
    if (leer) {
      fireEvent.click(within(sec).getByRole('button', { name: new RegExp(`^${leer.name}`) }));
      expect(sec.textContent).toContain('Zu diesem W-Feld beschreibt das Methodenprofil nichts');
    }
  });

  it('Rolle und Aussageart: fünf Aussagearten und drei Rollen mit Zahlen aus den Profilen', () => {
    zeige();
    const best = profilBestand(PROFILE);
    const arten = document.querySelector('dl[aria-label="Aussagearten"]')!;
    for (const a of BUNDLE.arten) expect(arten.textContent, a.id).toContain(a.name);
    const rollen = document.querySelector('dl[aria-label="Rollen einer Aussage"]')!;
    for (const r of ['Angebot', 'Bedingung', 'Hinweis']) expect(rollen.textContent).toContain(r);
    expect(rollen.textContent).not.toContain('Interpretation');
    expect(Object.values(best.rollen).reduce((s, n) => s + n, 0)).toBe(best.aussagen);
    expect(rollen.textContent).toContain(`${de(best.rollen.angebot)} Aussagen`);
  });

  it('die fünf Zusageklassen stehen wörtlich auf der Seite', () => {
    zeige();
    const liste = document.getElementById('zusageklasse')!.querySelector('dl[aria-label="Zusageklassen"]') as HTMLElement;
    const klassen = Object.values(SUCHKERN.uiTexte.klassen);
    expect(klassen.length).toBe(5);
    for (const k of klassen) {
      expect(within(liste).getByText(k.label)).toBeTruthy();
      expect(liste.textContent).toContain(k.erklaerung);
    }
  });

  it('Facettentabelle: 65 Zeilen, Suche und Filter nach W-Feld; Szenariofacetten darunter', () => {
    zeige();
    const sec = document.getElementById('facetten')!;
    const tabelle = within(sec).getByRole('table', { name: 'Alle Facetten' });
    const zeilen = () => within(tabelle).getAllByRole('row').slice(1);
    expect(zeilen().length).toBe(65);
    expect(sec.textContent).toContain('65 von 65 Facetten');
    fireEvent.change(within(sec).getByLabelText('Facetten durchsuchen'), { target: { value: 'method.approach' } });
    expect(zeilen().length).toBe(1);
    fireEvent.change(within(sec).getByLabelText('Facetten durchsuchen'), { target: { value: '' } });
    fireEvent.change(within(sec).getByLabelText('W-Feld'), { target: { value: 'lernende' } });
    expect(zeilen().length).toBe(PROFILE.facetten.filter((f) => f.w_felder.includes('lernende')).length);
    const szenario = within(sec).getByRole('list', { name: 'Szenariofacetten' });
    expect(within(szenario).getAllByRole('listitem').length).toBe(9);
  });

  it('Stand der Methodenprofile: Einträge, Aussagen, Vorschläge und Facetten mit Aussagen aus den Daten', () => {
    zeige();
    const best = profilBestand(PROFILE);
    const sec = document.getElementById('bestand')!;
    expect(sec.textContent).toContain(de(best.methoden));
    expect(sec.textContent).toContain(de(best.aussagen));
    expect(sec.textContent).toContain(`${de(best.vorschlaege)} davon Vorschläge (ungeprüft)`);
    expect(sec.textContent).toContain(`${best.facettenMitAussagen} von 65`);
    expect(sec.textContent).toContain('Alle Aussagen sind ungeprüft.');
    expect(within(sec).getByRole('table', { name: 'Aussagen je W-Feld' })).toBeTruthy();
  });

  it('die Prüfung auf verbotene Wendungen findet Beugungen und Zusammensetzungen, lässt erlaubte Sätze stehen', () => {
    const v = SUCHKERN.uiTexte.verbotene_wendungen;
    const a = SUCHKERN.uiTexte.erlaubte_ausnahmen;
    expect(verboteneWendungen('Eine wirksame Methode.', v, a)).toEqual(['wirksame']);
    expect(verboteneWendungen('Keine Aussage über Lernwirksamkeit.', v, a)).toEqual([]);
    expect(verboteneWendungen('Die Gruppe ist geeignet.', SUCHKERN.uiTexte.nicht_gestuetzt_verboten, a)).toEqual(['geeignet']);
  });

  it('kein Oberflächentext enthält eine verbotene Wendung (Daten und Zitate ausgenommen)', () => {
    zeige();
    const t = oberflaechentext(document.body);
    const treffer = verboteneWendungen(t, SUCHKERN.uiTexte.verbotene_wendungen, SUCHKERN.uiTexte.erlaubte_ausnahmen);
    expect(treffer, umgebung(t, treffer)).toEqual([]);
  });

  it('außer in der Ablaufplanung beschreibt nur „gestützt“ eine Passung: kein passt, passend, geeignet, empfohlen', () => {
    zeige();
    const t = ABSCHNITT_IDS.filter((id) => id !== 'ablaufplanung').map((id) => oberflaechentext(document.getElementById(id)!)).join(' ');
    const treffer = verboteneWendungen(t, SUCHKERN.uiTexte.nicht_gestuetzt_verboten, SUCHKERN.uiTexte.erlaubte_ausnahmen);
    expect(treffer, umgebung(t, treffer)).toEqual([]);
  });

  it('die Ablaufplanung ist als ungeprüfte Ablaufvorlagen gerahmt', () => {
    zeige();
    const sec = document.getElementById('ablaufplanung')!;
    expect(within(sec).getByRole('heading', { level: 2 }).textContent).toBe('Ablaufplanung: wie der Baukasten Methoden zu einem Ablauf zusammensetzt');
    expect(sec.textContent).toMatch(/Ungeprüfte Ablaufvorlagen/);
    expect(sec.textContent).toContain(SUCHKERN.uiTexte.zusagegrenzen.plan);
  });

  it('Grenzen: Z1–Z3 entschieden und umgesetzt, Z4 (Cocktail-Party) bleibt eigene Methode', () => {
    zeige();
    const t = (document.getElementById('grenzen')!.textContent ?? '').replace(/\s+/g, ' ');
    expect(t).toMatch(/Z1–Z3 sind entschieden und umgesetzt/);
    expect(t).toMatch(/Cocktail-Party \(Z4\) bleibt eine eigene Methode/);
    expect(t).toContain(`${de(bestand(SUCHKERN).suchfaehig.vorschlag ?? 0)} nur einen Vorschlag`);
  });

  it('jede Grafik hat einen Titel und eine Textalternative', () => {
    zeige();
    const figuren = document.querySelectorAll('figure.suchkern-grafik');
    expect(figuren.length).toBeGreaterThanOrEqual(6);
    figuren.forEach((f) => {
      const svg = f.querySelector('svg')!;
      expect(svg.querySelector('title')?.textContent, f.getAttribute('aria-label') ?? '').toBeTruthy();
      expect(['img', 'group']).toContain(svg.getAttribute('role'));
      expect(f.querySelector('figcaption')?.textContent).toBeTruthy();
    });
  });

  it('die Seite trägt kein Wissen im title; ⊃ der Lernzustände heißt für Hilfsmittel „impliziert“', () => {
    zeige();
    const mitTitel = [...document.querySelectorAll('[title]')].filter((e) => !e.closest('svg'));
    expect(mitTitel.map((e) => e.getAttribute('title'))).toEqual([]);
    expect([...document.querySelectorAll('.sr-only')].some((e) => e.textContent === 'impliziert')).toBe(true);
    expect(infoText('W-Felder')).toMatch(/Aussage gibt es nur einmal/);
  }, 60_000);
});
