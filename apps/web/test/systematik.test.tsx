import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach, vi } from 'vitest';
import type { SystematikMerkmale } from '@fmt/core';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { createSearch, createValidator, fmt4, type CatalogBundle, type FmtData } from '@fmt/core';
import { loadFmt4Data, ladeMusterRegister } from '@fmt/core/fmt4-laden';
import { SystematikPage } from '../src/pages/SystematikPage.js';
import { bestand, verboteneWendungen } from '../src/components/suchkern/systematik/daten.js';
import { profilBestand, neueSprungmarke, aussageBeispiel, aussageHerkunft, ALTE_SEITEN } from '../src/components/profil/systematikDaten.js';
import { HERKUNFT_TEXT, herkunftArt, reviewText } from '../src/data/eintragPruefstand.js';
import { EvidenzGrafik } from '../src/components/suchkern/grafik/EvidenzGrafik.js';
import { belegZahlen } from '../src/data/belege.js';
import { KLASSE_GERUEST, katalogArten, type ArtId } from '../src/data/katalogArten.js';
import { vergissMethodenProfile } from '../src/data/methodenProfil.js';
import { vergissMuster } from '../src/data/musterDaten.js';
import { SuchdatenProvider } from '../src/data/SuchdatenContext.js';
import { ProfileProvider } from '../src/data/ProfileContext.js';
import { SUCHKERN, PROFILE, ROOT } from './suchkern-hilfe.js';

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

/** Vollständige Methodenprofile (wie GET /api/profiles/<kennung>?herkunft=1) und die Ablaufmuster (wie /api/ablaufmuster). */
const PROFILE_VOLL = loadFmt4Data(path.join(ROOT, 'data')).methoden;
const ANSICHT = fmt4.musterAnsicht(ladeMusterRegister(path.join(ROOT, 'data')), {
  label: (schema, code) => {
    const s = BUNDLE.schemes.find((x) => x.id === schema);
    return (s?.werte || []).find((w) => w.id === code)?.label;
  },
  methodeName: (k) => BUNDLE.bausteine.find((b) => b.kennung === k)?.name
});
const ARTEN = katalogArten({
  bundle: BUNDLE,
  muster: ANSICHT,
  profile: PROFILE,
  istGeruest: (k) => SUCHKERN.typisierung?.methoden[k]?.klasse === KLASSE_GERUEST
});
const art = (id: ArtId) => ARTEN.find((a) => a.id === id)!;

/** Kleine Übersicht der Merkmale, wie sie GET /api/systematik/merkmale liefert. */
const SYSTEMATIK: SystematikMerkmale = {
  hinweis: '',
  elemente: { methode: 424, kette: 38, ansatz: 83, hilfe: 172, teilgruppe: 67 },
  tabellen: { kette: 538, ansatz: 545, methode: 580 },
  einfluss: { stand: '2026-12-29', quelle: 'q', faelle: { kette: 2518, ansatz: 2518, einzel: 1674, gross: 1674 } },
  merkmale: [
    { id: 'sozialform', name: 'Sozialform', frage: 'Wie arbeiten die Lernenden zusammen?', gruppe: 'Zusammenarbeit', werte: 5, stunde: true, belegt: { methode: 400 }, wirkt: { kette: ['tabelle'], methode: ['tabelle', 'element'] }, einfluss: { kette: 4.2, einzel: 24.6 } },
    { id: 'zielart', name: 'Art des Lernziels', frage: 'Welche Art Lernziel?', gruppe: 'Ziel und Anspruch', werte: 12, stunde: true, belegt: { methode: 410, kette: 38 }, wirkt: { kette: ['tabelle', 'element'] }, einfluss: { kette: 12.3 } },
    { id: 'aufwand', name: 'Vorbereitungsaufwand', frage: 'Wie viel?', gruppe: 'Rahmen', werte: 3, stunde: false, belegt: { hilfe: 100 }, wirkt: {}, einfluss: {} },
    { id: 'fach', name: 'Fach', frage: 'Welches Fach?', gruppe: 'Rahmen der Anfrage', werte: 0, stunde: true, belegt: {}, wirkt: { methode: ['tabelle'] }, einfluss: { einzel: 1.7 } }
  ]
};

/** fetch für Methodenprofil und Ablaufmuster; `profilOk: false` lässt den Abruf des Profils scheitern. */
function stub(opts: { profilOk?: boolean } = {}) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.startsWith('/api/profiles/')) {
        if (opts.profilOk === false) throw new Error('offline');
        const k = decodeURIComponent(url.slice('/api/profiles/'.length).split('?')[0]);
        return { ok: true, status: 200, json: async () => PROFILE_VOLL.find((p) => p.kennung === k) } as Response;
      }
      if (url.startsWith('/api/systematik/merkmale')) return { ok: true, status: 200, json: async () => SYSTEMATIK } as Response;
      const body = url.startsWith('/api/ansaetze') ? { arten: ANSICHT.arten, ansaetze: ANSICHT.ansaetze } : { regeln: ANSICHT.regeln, muster: ANSICHT.muster };
      return { ok: true, status: 200, json: async () => body } as Response;
    })
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vergissMethodenProfile();
  vergissMuster();
});

function Ort() {
  const o = useLocation();
  return <output data-testid="ort">{o.pathname + o.search + o.hash}</output>;
}
const ort = () => screen.getByTestId('ort').textContent;

const zeige = (url = '/systematik', opts: { profilOk?: boolean } = {}) => {
  stub(opts);
  return render(
    <MemoryRouter initialEntries={[url]}>
      <SuchdatenProvider initial={SUCHKERN}>
        <ProfileProvider initial={PROFILE}>
          <Routes>
            <Route path="/systematik" element={<SystematikPage />} />
            <Route path="/katalog/facetten" element={<p>Facettenseite</p>} />
          </Routes>
          <Ort />
        </ProfileProvider>
      </SuchdatenProvider>
    </MemoryRouter>
  );
};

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
const ABSCHNITT_IDS = ['gesamtbild', 'wahl', 'w-felder', 'aussage', 'evidenz', 'pflege', 'vertraege', 'zusageklasse', 'differenzierung', 'ablaufplanung', 'vokabulare', 'forschung', 'bestand', 'grenzen'];
const de = (n: number) => n.toLocaleString('de-DE');

describe('Systematik mit vier Schaubildern', () => {
  it('Vertiefung steht zugeklappt; ein Klick in der Sprungnavigation öffnet den Abschnitt', () => {
    zeige();
    const klappe = (id: string) => document.querySelector<HTMLDetailsElement>(`#${id} > details.klappe`);
    for (const id of ['gesamtbild', 'w-felder', 'aussage', 'evidenz']) expect(klappe(id), id).toBeNull();
    expect(klappe('ablaufplanung')!.open).toBe(false);
    const nav = screen.getByRole('navigation', { name: 'Abschnitte der Seite' });
    fireEvent.click(within(nav).getByRole('link', { name: 'Ablaufplanung' }));
    expect(klappe('ablaufplanung')!.open).toBe(true);
    expect(klappe('vokabulare')!.open).toBe(false);
  });

  it('Kopf und Abschnitte: Zahlen aus den Daten, 13 Abschnitte mit Sprungnavigation in der Reihenfolge der Seite', () => {
    zeige();
    expect(PROFILE.facetten.length).toBe(65);
    expect(PROFILE.szenarioFacetten.length).toBe(18);
    const kopf = screen.getByRole('heading', { level: 1 }).nextElementSibling?.textContent ?? '';
    expect(kopf).toContain('65 Methodenfacetten');
    expect(kopf).toContain('18 Szenariofacetten');
    expect(kopf).toContain('9 W-Felder');
    expect(kopf).toContain(`${SUCHKERN.vokabulare.length} Vokabulare`);
    const nav = screen.getByRole('navigation', { name: 'Abschnitte der Seite' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual(ABSCHNITT_IDS.map((id) => `#${id}`));
    const reihenfolge = [...document.querySelectorAll('.suchkern-systematik > section[id]')].map((s) => s.id);
    expect(reihenfolge).toEqual(ABSCHNITT_IDS);
    expect(document.getElementById('sichten')).toBeNull();
    expect(document.getElementById('merkmale')).toBeNull();
    expect(document.getElementById('facetten')).toBeNull();
    expect(document.getElementById('einstieg')).toBeNull();
    // Pflege und Prüfung (Literaturprüfung 11.12.2026)
    const pflege = document.getElementById('pflege')!;
    expect(pflege.textContent).toContain('51 gepflegt, 3 abgeleitet, 7 zusammengelegt und 4 Kennzeichen');
    expect(within(pflege).getByRole('table', { name: 'Facetten, die nicht frei gepflegt werden' }).querySelectorAll('tbody tr')).toHaveLength(14);
  });

  it('Forschungsbezug: vier geprüfte Bezüge mit Fundstelle, jede Quelle als DOI-Link, offene Grenze benannt', () => {
    zeige();
    const sec = document.getElementById('forschung')!;
    expect(within(sec).getByRole('heading', { level: 2 }).textContent).toBe('Wie die Taxonomie zur Forschung steht');
    const punkte = within(sec).getByRole('list', { name: 'Bezüge zur Forschung' });
    expect(within(punkte).getAllByRole('listitem')).toHaveLength(4);
    const t = sec.textContent ?? '';
    for (const name of ['Pizard', 'Miller-Young', 'Nind', 'Lewthwaite', 'Emin', 'Tremblay-Wragg', 'Sundstrom']) expect(t, name).toContain(name);
    expect(t).toContain('14 untersuchten Klassifikationen');
    expect(t).toContain('noch nicht geprüft');
    const quellen = within(sec).getByRole('list', { name: 'Quellen' });
    const links = within(quellen).getAllByRole('link');
    expect(links.length).toBeGreaterThanOrEqual(5);
    for (const a of links) expect(a.getAttribute('href')).toMatch(/^https:\/\/doi\.org\/10\./);
    expect(links.map((a) => a.getAttribute('href'))).toContain('https://doi.org/10.1080/02671522.2019.1601756');
    expect(links.map((a) => a.getAttribute('href'))).toContain('https://doi.org/10.1103/ylsr-968q');
  });

  it('Schaubild 1: Gesamtbild vom Szenario zur Methode, jeder Kasten führt in den Katalog, Zahlen aus den Arten', async () => {
    zeige();
    const fig = document.querySelector('figure[aria-label="Gesamtbild: vom Szenario zur Methode"]') as HTMLElement;
    expect(fig).toBeTruthy();
    expect(fig.closest('section')?.id).toBe('gesamtbild');
    const ziele = within(fig)
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'));
    expect(ziele).toEqual(['/', '/katalog/ablaufmuster', '/katalog/methoden', '/katalog/hilfen', '/katalog/differenzierung']);
    const svg = fig.querySelector('svg')!;
    await vi.waitFor(() => expect(svg.textContent).toContain(String(art('ablaufmuster').anzahl)));
    expect(svg.textContent).toContain(String(art('methoden').anzahl));
    expect(svg.textContent).toContain(String(art('hilfen').anzahl));
    const alt = svg.querySelector('desc')?.textContent ?? '';
    for (const t of ['Szenario', 'Ablaufmuster', 'Methoden', 'Hilfen', 'Binnendifferenzierung']) expect(alt, t).toContain(t);
    // Darunter: alle Arten des Katalogs zum Nachschlagen.
    const sec = document.getElementById('gesamtbild')!;
    for (const a of ARTEN) expect(within(sec).getAllByRole('link').some((l) => l.getAttribute('href') === a.pfad), a.id).toBe(true);
  });

  it('Schaubild 2: neun W-Felder führen zu ihren Facetten im Katalog; keine Facettentabelle mehr auf der Seite', () => {
    zeige();
    const sec = document.getElementById('w-felder')!;
    const fig = within(sec).getByRole('figure', { name: 'Übersicht der Taxonomie' });
    const links = within(fig)
      .getAllByRole('link')
      .filter((a) => (a.getAttribute('href') ?? '').startsWith('/katalog/facetten?wfeld='));
    expect(links.length).toBe(PROFILE.wFelder.length);
    expect(new Set(links.map((a) => a.getAttribute('href')))).toEqual(new Set(PROFILE.wFelder.map((w) => `/katalog/facetten?wfeld=${w.id}`)));
    expect(within(fig).getAllByRole('link')[0].getAttribute('href')).toMatch(/^\/katalog\/facetten\?wfeld=/);
    for (const w of PROFILE.wFelder) {
      const a = links.find((l) => l.getAttribute('href') === `/katalog/facetten?wfeld=${w.id}`)!;
      expect(a.textContent).toContain(w.name);
      expect(a.textContent).toContain(String(PROFILE.facetten.filter((f) => f.w_felder.includes(w.id)).length));
    }
    expect(within(fig).getByRole('link', { name: /Szenariofacetten/ }).getAttribute('href')).toBe('/katalog/facetten');
    const gegeben = BUNDLE.wfelder.filter((w) => w.planung === 'gegeben').length;
    expect(within(fig).getByRole('list', { name: 'W-Felder, die die Anfrage vorgibt' }).children.length).toBe(gegeben);
    expect(screen.queryByRole('table', { name: 'Alle Facetten' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'W-Felder' })).toBeNull();
    expect(document.querySelector('header.suchkern-kopf figure')).toBeNull();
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

  it('Anatomie einer Aussage: eine echte Aussage aus den Profilen mit Stand, Rolle, Prüfstand und Herkunft', async () => {
    zeige();
    const sec = document.getElementById('aussage')!;
    const fig = within(sec).getByRole('figure', { name: 'Grafik: Anatomie einer Aussage' });
    const titel = fig.querySelector('svg title')!.textContent ?? '';
    const m = PROFILE.methoden.find((x) => titel.includes(x.name));
    expect(m, titel).toBeTruthy();
    for (const teil of ['Stand', 'Rolle', 'Kraft', 'Aussageart', 'W-Feld', 'Prüfstand', 'Herkunft']) expect(fig.textContent, teil).toContain(teil);
    const x = aussageBeispiel(PROFILE)!;
    const h = aussageHerkunft(PROFILE_VOLL.find((p) => p.kennung === x.kennung)!, x)!;
    expect(h).toBeTruthy();
    const alt = () => fig.querySelector('.sr-alt')!.textContent ?? '';
    await vi.waitFor(() => expect(alt()).toContain(`Prüfstand${reviewText(h.review)}`));
    expect(alt()).toContain(`Herkunft${HERKUNFT_TEXT[herkunftArt(h.quelle)]}`);
    expect(alt()).toContain('Redaktionell kuratiert heißt: durchgesehen, aber noch nicht fachlich geprüft.');
    expect(within(sec).getByRole('link', { name: /Facetten/ }).getAttribute('href')).toBe('/katalog/facetten');
    expect(within(sec).getAllByRole('link').some((a) => a.getAttribute('href') === '/katalog/methoden')).toBe(true);
    expect(sec.textContent).toContain('Prüfstand dieses Eintrags');
  });

  it('Anatomie einer Aussage: scheitert der Abruf des Profils, steht „nicht verfügbar“ und die Grafik bleibt', async () => {
    zeige('/systematik', { profilOk: false });
    const fig = within(document.getElementById('aussage')!).getByRole('figure', { name: 'Grafik: Anatomie einer Aussage' });
    const alt = () => fig.querySelector('.sr-alt')!.textContent ?? '';
    await vi.waitFor(() => expect(alt()).toContain('Prüfstandnicht verfügbar'));
    expect(alt()).toContain('Herkunftnicht verfügbar');
    expect(fig.querySelector('svg')).toBeTruthy();
  });

  it('aussageHerkunft findet die Aussage über Facette und Wert; ohne Profil null', () => {
    const x = aussageBeispiel(PROFILE)!;
    expect(x.kennung).toBeTruthy();
    const voll = PROFILE_VOLL.find((p) => p.kennung === x.kennung)!;
    const a = voll.aussagen.find((y) => y.facette === x.facetteId && JSON.stringify(y.wert) === JSON.stringify(x.roh))!;
    expect(aussageHerkunft(voll, x)).toEqual({ review: a.review, quelle: a.quelle });
    expect(aussageHerkunft(null, x)).toBeNull();
    expect(aussageHerkunft({ ...voll, aussagen: [] }, x)).toBeNull();
  });

  it('Gesamtbild und Anatomie: alle Aussagen heißen „fachlich ungeprüft“', () => {
    zeige();
    const n = de(profilBestand(PROFILE).aussagen);
    expect(document.getElementById('gesamtbild')!.textContent).toContain(`Alle ${n} Aussagen der Methodenprofile sind fachlich ungeprüft`);
    expect(document.getElementById('aussage')!.textContent).toContain('alle Aussagen fachlich ungeprüft sind');
  });

  it('Evidenz-Zahlen im richtigen Plural: „24 Befunde zur Methode“, „1 Befund zum Wirkprinzip“', () => {
    const jeGrad = { A: 25, B: 0, C: 0 };
    const leer = { methode: 0, prinzip: 0, programm: 0, ohne: 0 };
    render(
      <MemoryRouter>
        <EvidenzGrafik
          daten={{
            aussagen: 25,
            jeGrad,
            gradBezug: { A: { ...leer, methode: 24, prinzip: 1 }, B: leer, C: leer },
            gradText: { A: 'Evidenzgrad A: x', B: 'Evidenzgrad B: y', C: 'Evidenzgrad C: z' }
          }}
        />
      </MemoryRouter>
    );
    const t = document.querySelector('svg')!.textContent ?? '';
    expect(t).toContain('24 Befunde zur Methode, 1 Befund zum Wirkprinzip');
  });

  it('Schaubild 4: Evidenzgrade A, B und C mit Zahlen aus dem Bündel; jede Zeile führt zu den Belegen', () => {
    zeige();
    const z = belegZahlen(BUNDLE);
    const sec = document.getElementById('evidenz')!;
    const fig = sec.querySelector('figure[aria-label="Evidenzgrade A, B und C"]') as HTMLElement;
    expect(fig).toBeTruthy();
    expect(
      within(fig)
        .getAllByRole('link')
        .map((a) => a.getAttribute('href'))
    ).toEqual(['/katalog/belege?grad=A', '/katalog/belege?grad=B', '/katalog/belege?grad=C']);
    const t = fig.querySelector('svg')!.textContent ?? '';
    for (const g of ['A', 'B', 'C'] as const) {
      const zeile = within(fig).getAllByRole('link')[['A', 'B', 'C'].indexOf(g)];
      expect(zeile.textContent, g).toContain(`${de(z.jeGrad[g])} Evidenzaussagen`);
    }
    expect(t).toContain(`${de(z.gradBezug.A.methode)} ${z.gradBezug.A.methode === 1 ? 'Befund' : 'Befunde'} zur Methode`);
    expect(sec.textContent).toContain('vier Vertrauensstufen');
    expect(sec.textContent).toContain('noch nicht in den Daten');
    expect(within(sec).getByRole('link', { name: 'Alle Quellen & Belege' }).getAttribute('href')).toBe('/katalog/belege');
  });

  it('frühere Sprungmarken: #sichten und #einstieg führen zu Abschnitten, #merkmale und #facetten in den Katalog', async () => {
    expect(neueSprungmarke('#sichten')).toBe('w-felder');
    expect(neueSprungmarke('#einstieg')).toBe('gesamtbild');
    expect(neueSprungmarke('#bestand')).toBeUndefined();
    expect(ALTE_SEITEN).toEqual({ facetten: '/katalog/facetten', merkmale: '/katalog/facetten' });
    zeige('/systematik#merkmale');
    await vi.waitFor(() => expect(ort()).toBe('/katalog/facetten'));
    cleanup();
    zeige('/systematik#facetten');
    await vi.waitFor(() => expect(ort()).toBe('/katalog/facetten'));
    cleanup();
    zeige('/systematik#sichten');
    await vi.waitFor(() => expect(ort()).toBe('/systematik#w-felder'));
  });

  it('keine Versionsnummern, keine Merkmalscodes, keine Sichten im sichtbaren Text und in den Info-Karten', () => {
    zeige();
    const VERBOTEN = /FMT|\b[23]\.\d\b|\bF\d\d\b|\bE50\b|Altbestand|Altwert|abgelöst/;
    const t = oberflaechentext(document.body);
    expect(t.match(VERBOTEN)?.[0], umgebung(t, [(t.match(VERBOTEN)?.[0] ?? '').toLowerCase()])).toBeUndefined();
    // Außerhalb der Ablaufplanung (dort meint „Merkmal“ eine Eigenschaft der Lernenden) und der Wahl (Merkmale der Stunde und der
    // Elemente) heißen die Bausteine Facetten und W-Felder.
    const ohneAblauf = ABSCHNITT_IDS.filter((id) => id !== 'ablaufplanung' && id !== 'wahl').map((id) => oberflaechentext(document.getElementById(id)!)).join(' ');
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

  it('Das Gesamtbild: Zusagegrenzen wörtlich', () => {
    zeige();
    const sec = document.getElementById('gesamtbild')!;
    const grenzen = within(sec).getByRole('list', { name: 'Zusagegrenzen' });
    for (const [k, v] of Object.entries(SUCHKERN.uiTexte.zusagegrenzen)) expect(grenzen.textContent, k).toContain(v);
    expect(grenzen.textContent).toContain(`Alle ${de(profilBestand(PROFILE).aussagen)} Aussagen der Methodenprofile sind fachlich ungeprüft.`);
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

  it('Stand der Methodenprofile: Einträge, Aussagen, Vorschläge und Facetten mit Aussagen aus den Daten', () => {
    zeige();
    const best = profilBestand(PROFILE);
    const sec = document.getElementById('bestand')!;
    expect(sec.textContent).toContain(de(best.methoden));
    expect(sec.textContent).toContain(de(best.aussagen));
    expect(sec.textContent).toContain(`${de(best.vorschlaege)} davon Vorschläge (ungeprüft)`);
    expect(sec.textContent).toContain(`${best.facettenMitAussagen} von 65`);
    expect(sec.textContent).toContain('Alle Aussagen sind fachlich ungeprüft.');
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
    expect(figuren.length).toBeGreaterThanOrEqual(7);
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

  it('Wie der Baukasten wählt: Ablauf mit Zahlen und stärksten Merkmalen, alle Merkmale nach Gruppe und nach Einfluss', async () => {
    zeige();
    const sec = document.getElementById('wahl')!;
    expect(await within(sec).findByRole('table', { name: 'Merkmale: Zusammenarbeit' })).toBeTruthy();
    const ablauf = within(sec).getByRole('figure', { name: 'Von der Anfrage zum Plan' });
    expect(ablauf.textContent).toContain('Am stärksten: Art des Lernziels 12,3 %, Sozialform 4,2 %');
    expect(ablauf.textContent).toContain('538 gelernten Gewichten');
    expect(within(sec).getByRole('figure', { name: 'Wie die Elemente zusammenhängen' })).toBeTruthy();
    expect(sec.textContent).toContain('gemessen an 2.518 Stunden für Ablaufmuster und Ansatz, 1.674 für die Methoden, Stand 29.12.2026');
    expect(within(sec).getByRole('table', { name: 'Merkmale: Rahmen' }).textContent).toContain('nur Anzeige');
    fireEvent.change(within(sec).getByLabelText('Ordnen nach'), { target: { value: 'einzel' } });
    const reihe = within(within(sec).getByRole('table', { name: /nach Einfluss/ }).querySelector('tbody')!).getAllByRole('row');
    expect(reihe[0].textContent).toContain('Sozialform');
    fireEvent.change(within(sec).getByLabelText('Merkmal suchen'), { target: { value: 'fach' } });
    expect(within(sec).getByRole('status').textContent).toBe('1 von 4 Merkmalen');
  });
});
