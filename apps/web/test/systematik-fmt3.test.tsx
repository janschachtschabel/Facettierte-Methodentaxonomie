import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createSearch, createValidator, type CatalogBundle, type FmtData } from '@fmt/core';
import { SystematikPage } from '../src/pages/SystematikPage.js';
import { TRAEGER_GRUPPEN, TRAEGER_KLARTEXT, bestand, verboteneWendungen } from '../src/components/fmt3/systematik/daten.js';
import { FMT3, MitFmt3, ROOT } from './fmt3-hilfe.js';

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
    <MitFmt3>
      <SystematikPage />
    </MitFmt3>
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
  for (const a of FMT3.uiTexte.erlaubte_ausnahmen) text = text.split(a).join(' ');
  const klein = text.toLowerCase();
  return treffer
    .map((w) => {
      const i = klein.indexOf(w);
      return i < 0 ? w : `…${text.slice(Math.max(0, i - 80), i + w.length + 40)}…`;
    })
    .join(' | ');
}

// Erst Verstehen, dann Nachschlagen, am Ende Stand und Grenzen (Runde 5: nur der heutige Stand der Systematik).
const ABSCHNITT_IDS = ['einstieg', 'sichten', 'aussage', 'vertraege', 'zusageklasse', 'differenzierung', 'ablaufplanung', 'merkmale', 'vokabulare', 'bestand', 'grenzen'];

describe('Systematik nach FMT 3.0', () => {
  it('Kopf und Abschnitte: Zahlen aus den Daten, 11 Abschnitte mit Sprungnavigation in der Reihenfolge der Seite', () => {
    zeige();
    expect(FMT3.merkmale.length).toBe(55);
    expect(FMT3.vokabulare.length).toBe(54);
    const kopf = screen.getByRole('heading', { level: 1 }).nextElementSibling?.textContent ?? '';
    expect(kopf).toContain(`${FMT3.merkmale.length} Merkmale`);
    expect(kopf).toContain('6 Sichten');
    expect(kopf).toContain(`${FMT3.vokabulare.length} Vokabulare`);
    const nav = screen.getByRole('navigation', { name: 'Abschnitte der Seite' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual(ABSCHNITT_IDS.map((id) => `#${id}`));
    for (const id of ABSCHNITT_IDS) expect(document.getElementById(id), id).not.toBeNull();
    // Die Abschnitte stehen in derselben Reihenfolge auf der Seite wie in der Navigation.
    const reihenfolge = [...document.querySelectorAll('.fmt3-systematik > section[id]')].map((s) => s.id);
    expect(reihenfolge).toEqual(ABSCHNITT_IDS);
    // Der Abschnitt über die alten Facetten entfällt.
    expect(document.getElementById('facetten')).toBeNull();
    expect(screen.queryByRole('table', { name: 'Facetten und Merkmale' })).toBeNull();
  });

  it('beschreibt nur den heutigen Stand: kein „Altbestand“, „FMT 2.0/2.1/2.2“, „Bis FMT“ im sichtbaren Text, auch nicht in den Info-Karten', () => {
    zeige();
    const WOERTER = ['Altbestand', 'FMT 2.0', 'FMT 2.1', 'FMT 2.2', 'Bis FMT'];
    const pruefe = (wo: string) => {
      const t = oberflaechentext(document.body);
      for (const w of WOERTER) expect(t.includes(w), `${wo}: ${umgebung(t, [w.toLowerCase()])}`).toBe(false);
    };
    pruefe('Seite');
    // Grafiken zählen mit: SVG-Text, Titel und Beschreibungen gehören zum sichtbaren bzw. vorgelesenen Text.
    for (const svg of document.querySelectorAll('svg')) for (const w of WOERTER) expect(svg.textContent ?? '', w).not.toContain(w);
    // Jede Info-Karte einzeln öffnen und prüfen.
    const knoepfe = screen.getAllByRole('button', { name: /^Info: / });
    expect(knoepfe.length).toBeGreaterThanOrEqual(8);
    for (const k of knoepfe) {
      fireEvent.click(k);
      const karte = document.getElementById(k.getAttribute('aria-controls')!)!;
      for (const w of WOERTER) expect(karte.textContent ?? '', `${k.getAttribute('aria-label')}: ${w}`).not.toContain(w);
      fireEvent.click(k);
    }
    // Kein Entwicklungsweg-Wortschatz im Oberflächentext.
    const t = oberflaechentext(document.body);
    for (const w of ['löst ab', 'abgelöst', 'Altwert', 'alten Facetten', 'Frühere Facetten']) expect(t, w).not.toContain(w);
  }, 60_000);

  it('Worum es geht: fünf Bausteine mit Sprung zum Abschnitt, Zusagegrenzen wörtlich; das Bild zum Vorgehen steht weiter unten bei den Verträgen', () => {
    zeige();
    const sec = document.getElementById('einstieg')!;
    const bausteine = sec.querySelector('dl[aria-label="Bausteine der Systematik"]') as HTMLElement;
    const links = within(bausteine).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual([
      `${FMT3.merkmale.length} Merkmale`,
      '6 Sichten',
      'Aussagen',
      'Drei Verträge',
      `${Object.keys(FMT3.uiTexte.klassen).length} Zusageklassen`
    ]);
    for (const a of links) expect(document.getElementById(a.getAttribute('href')!.slice(1)), a.textContent ?? '').not.toBeNull();
    expect(bausteine.textContent).toContain('Träger, Rolle, Herkunft und Prüfstand');
    // The top of the page is about the taxonomy only; how request, catalogue and plan work together follows further down.
    expect(within(sec).queryByRole('figure', { name: 'Grafik: FMT auf einen Blick' })).toBeNull();
    expect(within(document.getElementById('vertraege')!).getByRole('figure', { name: 'Grafik: FMT auf einen Blick' })).toBeTruthy();
    const grenzen = within(sec).getByRole('list', { name: 'Zusagegrenzen' });
    for (const [k, v] of Object.entries(FMT3.uiTexte.zusagegrenzen)) expect(grenzen.textContent, k).toContain(v);
    expect(grenzen.textContent).toContain(`Alle ${bestand(FMT3).aussagen.toLocaleString('de-DE')} Aussagen der Methodendatenbank sind ungeprüft.`);
  });

  it('Stand der Datenbank ist kurz: keine Kurationslisten, Prüfstand und Suchfähigkeit bleiben', () => {
    zeige();
    const sec = document.getElementById('bestand')!;
    expect(sec.textContent).toContain('Alle Aussagen sind ungeprüft.');
    expect(sec.textContent).toMatch(/Die Suche braucht die Lernhandlung \(F03\)/);
    expect(within(sec).queryByRole('table', { name: 'Offene Kurationspunkte' })).toBeNull();
    expect(sec.textContent).not.toMatch(/Was die Kuration als Nächstes braucht|Engpass-Prüfliste/);
    expect(sec.querySelectorAll('figure.fmt3-grafik').length).toBe(2);
  });

  it('jeder Trägertyp der Merkmale hat einen Klartext und gehört zu genau einer Gruppe', () => {
    const typen = new Set(FMT3.merkmale.flatMap((m) => m.subject_types));
    expect(typen.size).toBeGreaterThan(0);
    const gruppiert = TRAEGER_GRUPPEN.flatMap((g) => g.typen);
    for (const t of typen) {
      expect(TRAEGER_KLARTEXT[t], t).toBeTruthy();
      expect(gruppiert.filter((x) => x === t).length, t).toBe(1);
    }
  });

  it('die fünf Zusageklassen stehen wörtlich aus ui_texte_3.1.json auf der Seite', () => {
    zeige();
    const liste = document.getElementById('zusageklasse')!.querySelector('dl[aria-label="Zusageklassen"]') as HTMLElement;
    expect(liste).not.toBeNull();
    const klassen = Object.values(FMT3.uiTexte.klassen);
    expect(klassen.length).toBe(5);
    for (const k of klassen) {
      expect(within(liste).getByText(k.label)).toBeTruthy();
      expect(liste.textContent).toContain(k.erklaerung);
    }
  });

  it('Stand der Datenbank: Einträge, Aussagen und Prüfstand aus den Daten', () => {
    zeige();
    const best = bestand(FMT3);
    const sec = document.getElementById('bestand')!;
    const de = (n: number) => n.toLocaleString('de-DE');
    expect(sec.textContent).toContain(de(best.eintraege));
    expect(sec.textContent).toContain(de(best.aussagen));
    expect(best.aussagen).toBe(Object.values(best.rollen).reduce((s, n) => s + n, 0));
    expect(sec.textContent).toContain(`${de(best.geprueft)} davon fachlich geprüft`);
  });

  it('die Prüfung auf verbotene Wendungen findet Beugungen und Zusammensetzungen, lässt erlaubte Sätze stehen', () => {
    const v = FMT3.uiTexte.verbotene_wendungen;
    const a = FMT3.uiTexte.erlaubte_ausnahmen;
    expect(verboteneWendungen('Eine wirksame Methode.', v, a)).toEqual(['wirksame']);
    expect(verboteneWendungen('Hohe Lernwirksamkeit.', v, a)).toEqual(['lernwirksamkeit']);
    expect(verboteneWendungen('Das ist wissenschaftlich belegt.', v, a)).toEqual(['wissenschaftlich belegt']);
    expect(verboteneWendungen('Keine Aussage über Lernwirksamkeit.', v, a)).toEqual([]);
    expect(verboteneWendungen('Die Gruppe ist geeignet.', FMT3.uiTexte.nicht_gestuetzt_verboten, a)).toEqual(['geeignet']);
  });

  it('kein Oberflächentext enthält eine verbotene Wendung (Daten und Zitate ausgenommen)', () => {
    zeige();
    const t = oberflaechentext(document.body);
    const treffer = verboteneWendungen(t, FMT3.uiTexte.verbotene_wendungen, FMT3.uiTexte.erlaubte_ausnahmen);
    expect(treffer, umgebung(t, treffer)).toEqual([]);
  });

  it('im 3.0-Teil beschreibt nur „gestützt“ eine Passung: kein passt, passend, geeignet, empfohlen', () => {
    zeige();
    const teile = ABSCHNITT_IDS.filter((id) => id !== 'ablaufplanung').map((id) => oberflaechentext(document.getElementById(id)!));
    const t = teile.join(' ');
    const treffer = verboteneWendungen(t, FMT3.uiTexte.nicht_gestuetzt_verboten, FMT3.uiTexte.erlaubte_ausnahmen);
    expect(treffer, umgebung(t, treffer)).toEqual([]);
  });

  it('die Ablaufplanung ist heutiger Teil der Systematik und als ungeprüfte Ablaufvorlagen gerahmt', () => {
    zeige();
    const sec = document.getElementById('ablaufplanung')!;
    expect(within(sec).getByRole('heading', { level: 2 }).textContent).toBe('Ablaufplanung: wie der Baukasten Methoden zu einem Ablauf zusammensetzt');
    expect(sec.textContent).toMatch(/Ungeprüfte Ablaufvorlagen/);
    expect(sec.textContent).toContain('Die Planstufe der Systematik (Komposition, Stufe 2) ist beschrieben, aber noch nicht abgenommen.');
    expect(sec.textContent).toContain(FMT3.uiTexte.zusagegrenzen.plan);
  });

  it('Grenzen: Z1–Z3 sind entschieden und umgesetzt (alte Kennungen leiten weiter), Z4 (Cocktail-Party) bleibt eigene Methode (K12)', () => {
    zeige();
    const sec = document.getElementById('grenzen')!;
    const t = (sec.textContent ?? '').replace(/\s+/g, ' ');
    expect(t).not.toMatch(/Zusammenführungen doppelter Einträge \(Z1–Z4\)/);
    expect(t).toMatch(/Z1–Z3 sind entschieden und umgesetzt/);
    expect(t).toMatch(/alten Kennungen leiten zur behaltenen Methode weiter/);
    expect(t).toMatch(/Cocktail-Party \(Z4\) bleibt eine eigene Methode/);
  });

  it('Klick auf eine Sicht wechselt die Liste der Merkmale darunter', () => {
    zeige();
    const wer = FMT3.sichten.views.participants;
    expect(screen.queryByRole('list', { name: `Merkmale der Sicht ${wer.label}` })).toBeNull();
    const knopf = screen.getByRole('button', { name: new RegExp(`^${wer.label} \\(`) });
    fireEvent.click(knopf);
    expect(knopf.getAttribute('aria-pressed')).toBe('true');
    const liste = screen.getByRole('list', { name: `Merkmale der Sicht ${wer.label}` });
    const erwartet = FMT3.sichten.assignments.filter((z) => z.default_view === 'participants' || z.additional_views.includes('participants')).length;
    expect(within(liste).getAllByRole('listitem').length).toBe(erwartet);
    expect(liste.textContent).toContain('F14');
  });

  it('Merkmale-Tabelle: Suche, Sicht- und Aussagenfilter, Aufklappen', () => {
    zeige();
    const sec = document.getElementById('merkmale')!;
    const tabelle = within(sec).getByRole('table', { name: 'Alle Merkmale' });
    const zeilen = () => within(tabelle).getAllByRole('row').slice(1);
    expect(zeilen().length).toBe(55);
    expect(sec.textContent).toContain('55 von 55 Merkmalen');

    fireEvent.change(within(sec).getByLabelText('Suchen'), { target: { value: 'F14' } });
    expect(zeilen().length).toBe(1);
    fireEvent.change(within(sec).getByLabelText('Suchen'), { target: { value: '' } });

    fireEvent.change(within(sec).getByLabelText('Sicht'), { target: { value: 'time' } });
    const zeit = FMT3.sichten.assignments.filter((z) => z.default_view === 'time' || z.additional_views.includes('time')).length;
    expect(zeilen().length).toBe(zeit);
    fireEvent.change(within(sec).getByLabelText('Sicht'), { target: { value: '' } });

    fireEvent.click(within(sec).getByLabelText('nur Merkmale mit Aussagen in der Methodendatenbank'));
    const mitAussagen = new Set(FMT3.methoden.flatMap((m) => m.merkmale.map((a) => a.merkmal))).size;
    expect(mitAussagen).toBe(26);
    expect(zeilen().length).toBe(mitAussagen);

    fireEvent.click(within(tabelle).getByRole('button', { name: 'F14 aufklappen' }));
    const f14 = FMT3.merkmale.find((m) => m.id === 'F14')!;
    expect(tabelle.textContent).toContain(f14.coding_example_de);
    expect(tabelle.textContent).toContain(f14.counterexample_de);
    expect(within(tabelle).getByRole('button', { name: 'F14 zuklappen' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('jede Grafik hat einen Titel und eine Textalternative', () => {
    zeige();
    const figuren = document.querySelectorAll('figure.fmt3-grafik');
    expect(figuren.length).toBeGreaterThanOrEqual(8);
    figuren.forEach((f) => {
      const svg = f.querySelector('svg')!;
      expect(svg.querySelector('title')?.textContent, f.getAttribute('aria-label') ?? '').toBeTruthy();
      expect(['img', 'group']).toContain(svg.getAttribute('role'));
      expect(f.querySelector('figcaption')?.textContent).toBeTruthy();
    });
  });
});

describe('Info-Knöpfe in der Systematik (Runde 3, Aufgabe 2)', () => {
  it('Filter „Träger“ erklärt sich über „Info: Träger“; die Seite trägt kein Wissen mehr im title', async () => {
    const { TRAEGER_INFO } = await import('../src/components/fmt3/systematik/MerkmaleTabelle.js');
    zeige();
    expect(screen.getByLabelText('Träger').tagName).toBe('SELECT');
    expect(infoText('Träger')).toBe(TRAEGER_INFO);
    const mitTitel = [...document.querySelectorAll('[title]')].filter((e) => !e.closest('svg'));
    expect(mitTitel.map((e) => e.getAttribute('title'))).toEqual([]);
    // Das Zeichen ⊃ der Lernzustände nennt Hilfsmitteln ausgeschrieben „impliziert“.
    expect([...document.querySelectorAll('.sr-only')].some((e) => e.textContent === 'impliziert')).toBe(true);
  }, 60_000);
});
