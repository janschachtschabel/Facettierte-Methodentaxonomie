import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { fmt3 } from '@fmt/core';
import { Fmt3Provider, type Fmt3Fetch } from '../src/data/Fmt3Context.js';
import { ProfileProvider, type ProfileFetch } from '../src/data/ProfileContext.js';
import { PROFILE } from './fmt3-hilfe.js';
import { MethodDetailPage } from '../src/pages/MethodDetailPage.js';
import { CatalogPage } from '../src/pages/CatalogPage.js';
import { ComparePage } from '../src/pages/ComparePage.js';
import { BUNDLE, CATALOG, FMT3 } from './katalogMock.js';

/** Öffnet den Info-Knopf „Info: <thema>“ und gibt den Text seiner Karte zurück. */
function infoText(thema: string, wurzel: HTMLElement = document.body): string {
  const knopf = within(wurzel).getAllByRole('button', { name: `Info: ${thema}` })[0];
  fireEvent.click(knopf);
  return document.getElementById(knopf.getAttribute('aria-controls')!)!.textContent ?? '';
}


vi.mock('../src/data/CatalogContext.js', async () => {
  const { CATALOG: C } = await import('./katalogMock.js');
  return { useCatalog: () => C };
});

afterEach(() => cleanup());

const m3 = (k: string) => FMT3.methoden.find((m) => m.kennung === k)!;
const sectionOf = (heading: string | RegExp) => screen.getByRole('heading', { name: heading }).closest('section') as HTMLElement;

function zeigeMethode(
  kennung: string,
  provider: { initial?: fmt3.Fmt3Bundle; fetcher?: Fmt3Fetch } = { initial: FMT3 },
  profil: { initial?: typeof PROFILE; fetcher?: ProfileFetch } = { initial: PROFILE }
) {
  return render(
    <Fmt3Provider {...provider}>
      <ProfileProvider {...profil}>
        <MemoryRouter initialEntries={[`/methoden/${kennung}`]}>
          <Routes>
            <Route path="/methoden/:kennung" element={<MethodDetailPage />} />
          </Routes>
        </MemoryRouter>
      </ProfileProvider>
    </Fmt3Provider>
  );
}

describe('Methodendetail: Eigenschaften nach W-Feldern', () => {
  it('Kuration: Stand der Angaben mit Suchfähigkeit, Zahl der Aussagen, „Ungeprüfte Katalogangaben“ und Lernhandlung (Setzung)', () => {
    const m = m3('gruppenpuzzle');
    zeigeMethode('gruppenpuzzle');
    const stand = screen.getByRole('region', { name: 'Stand der Angaben' });
    expect(stand.textContent).toContain(fmt3.suchstandKlartext('pilot'));
    expect(stand.textContent).toContain(`${m.merkmale.length} Aussagen`);
    expect(stand.textContent).toContain(FMT3.uiTexte.datengrundlage['ungeprüft']);
    expect(stand.textContent).toContain('Alle Angaben ungeprüft');
    expect(stand.textContent).toContain('Lernhandlung: Analysieren, Erklären (Setzung im Pilot)');
    expect(stand.textContent).toContain(`${m.kuration_offen.length} offene Kurationspunkte`);
  });

  it('Kopf: ein von der KI bestätigter Vorschlag heißt vorläufig', () => {
    zeigeMethode('egg-race');
    const stand = screen.getByRole('region', { name: 'Stand der Angaben' });
    expect(stand.textContent).toContain(fmt3.suchstandKlartext('vorlaeufig'));
    expect(stand.textContent).toContain('Lernhandlung: Ergebnis gestalten oder herstellen, Untersuchung durchführen, Planen (vorläufig, von einer KI geprüft)');
  });

  it('Eigenschaften der Methode: W-Felder in der Reihenfolge des W-Rasters mit ihrer Frage', () => {
    zeigeMethode('gruppenpuzzle');
    const sec = sectionOf('Eigenschaften der Methode');
    const felder = within(sec).getAllByRole('heading', { level: 3 }).map((h) => h.textContent ?? '');
    const erwartet = PROFILE.wFelder.filter((w) => felder.some((t) => t.startsWith(w.name)));
    expect(felder.map((t) => erwartet.find((w) => t.startsWith(w.name))?.id)).toEqual(erwartet.map((w) => w.id));
    expect(felder.length).toBeGreaterThan(4);
    const methode = within(sec).getByRole('region', { name: 'Lehr- und Lernmethode' });
    expect(methode.textContent).toContain('Wie wird gelernt?');
    expect(methode.textContent).toContain('Didaktischer Ansatz');
  });

  it('Werte im Klartext; Bedingungen und Vorschläge gekennzeichnet; keine Versionen, Sichten oder F-Codes', () => {
    zeigeMethode('gruppenpuzzle');
    const sec = sectionOf('Eigenschaften der Methode');
    const t = sec.textContent ?? '';
    expect(t).not.toMatch(/FMT|\b[23]\.[0-9]\b|\bF[0-5][0-9]\b|Sicht/);
    expect(within(sec).getAllByText('Bedingung').length).toBeGreaterThan(0);
    const a = PROFILE.methoden.find((m) => m.kennung === 'gruppenpuzzle')!;
    if (a.a.some(([, , e]) => e?.v)) expect(within(sec).getAllByText('Vorschlag (ungeprüft)').length).toBeGreaterThan(0);
  });

  it('Herkunft jeder Aussage steht zugeklappt unter „Angaben zur Kuration“ ganz unten', () => {
    const m = m3('gruppenpuzzle');
    zeigeMethode('gruppenpuzzle');
    const kuration = screen.getByText('Angaben zur Kuration', { selector: 'summary *' }).closest('details') as HTMLDetailsElement;
    expect(kuration.open).toBe(false);
    const tab = within(kuration).getByRole('table', { name: 'Herkunft der Aussagen' });
    const a14 = m.merkmale.find((a) => a.merkmal === 'F14')!;
    const zeile = tab.querySelector('[data-herkunft="F14"]') as HTMLElement;
    expect(zeile.textContent).toContain('aus FMT 2.1 übernommen');
    expect(zeile.textContent).toContain('ungeprüft');
    expect(zeile.textContent).toContain(a14.quelle);
    expect(zeile.textContent).toContain(a14.hinweis!);
    expect(tab.querySelectorAll('[data-herkunft]').length).toBe(m.merkmale.length);
    expect(within(kuration).getByRole('region', { name: 'Stand der Angaben' })).toBeTruthy();
    expect(kuration.textContent).toContain('Redaktionsstatus');
  });

  it('Feldvorschläge (ungeprüft): Werte lesbar, Abweichung zum Bestand gekennzeichnet, Vorschläge filtern nie', () => {
    zeigeMethode('gruppenpuzzle');
    const sec = sectionOf('Feldvorschläge (ungeprüft)');
    expect(sec.textContent).toContain('nie');
    expect(sec.textContent).toMatch(/filter/i);
    const tab = within(sec).getByRole('table', { name: 'Feldvorschläge' });
    const wissen = within(tab).getByText('Wissensart').closest('tr') as HTMLElement;
    expect(wissen.textContent).toContain('Fakten, Konzepte');
    const raum = within(tab).getByText('Raumbedarf').closest('tr') as HTMLElement;
    expect(raum.textContent).toContain('weicht vom Bestand ab');
    expect(raum.textContent).toContain('Stellfläche');
    expect(raum.textContent).toContain('kein Wert vorgeschlagen');
  });

  it('Evidenz (ungeprüft) ersetzt „Q4 Evidenzlage“: Grad, Befund als Katalogtext, Geltung, Quelle, vorgeschlagene Richtung', () => {
    const m = m3('gruppenpuzzle');
    zeigeMethode('gruppenpuzzle');
    expect(screen.queryByRole('heading', { name: /Q4 Evidenzlage/ })).toBeNull();
    const sec = sectionOf('Evidenz (ungeprüft)');
    expect(sec.textContent).toContain('ungeprüfte Angabe');
    for (const e of m.evidenz) {
      const befund = within(sec).getByText(e.befund);
      expect(befund.closest('[data-katalogtext]')).toBeTruthy();
      expect(sec.textContent).toContain(e.geltung);
      expect(sec.textContent).toContain(e.quelle);
    }
    expect(within(sec).getAllByText(/Vorgeschlagene Richtung/).length).toBe(m.evidenz.length);
  });

  it('Offene Kurationspunkte: die Liste kuration_offen', () => {
    const m = m3('gruppenpuzzle');
    zeigeMethode('gruppenpuzzle');
    const liste = within(sectionOf('Offene Kurationspunkte')).getByRole('list');
    expect(within(liste).getAllByRole('listitem').map((li) => li.textContent)).toEqual(m.kuration_offen);
  });

  it('alte Hauptabschnitte entfallen; ihr Inhalt steht zugeklappt unter „Weitere Angaben des Bausteins“', () => {
    zeigeMethode('fehleranalyse');
    for (const h of ['13-Facetten-Profil', 'Vollständiges 13-Facetten-Profil', 'Was die Methode beiträgt', 'Was die Methode braucht', 'Eignung'])
      expect(screen.queryByRole('heading', { name: h, level: 2 })).toBeNull();
    const alt = screen.getByText('Weitere Angaben des Bausteins', { selector: 'summary *, summary' }).closest('details') as HTMLElement;
    expect((alt as HTMLDetailsElement).open).toBe(false);
    for (const t of ['Eignung nach W-Feld', 'Bedarf nach W-Feld', 'Einordnung nach W-Feld', 'Kurzprofil']) expect(within(alt).getByRole('table', { name: t })).toBeTruthy();
    expect(alt.textContent).toContain('Steuerungsort');
    expect(alt.textContent).toContain('Kernkomponenten');
    expect(alt.textContent).toContain('Grundlage: belegt');
    // Practice and sources stay as main sections.
    expect(sectionOf('Durchführung & Praxis')).toBeTruthy();
    expect(sectionOf('Quellen & Lizenz (CC BY 4.0)')).toBeTruthy();
    expect(sectionOf('Einordnung in Funktionsketten')).toBeTruthy();
  });

  it('lädt das Profilbündel noch: Ladehinweis an der Stelle der Eigenschaften, übrige Inhalte bleiben', () => {
    zeigeMethode('gruppenpuzzle', { initial: FMT3 }, { fetcher: () => new Promise(() => {}) });
    expect(sectionOf('Eigenschaften der Methode').textContent).toContain('werden geladen');
    expect(sectionOf('Durchführung & Praxis')).toBeTruthy();
  });

  it('schlägt das Laden fehl: neutrale Meldung an der Stelle der Eigenschaften, übrige Inhalte bleiben', async () => {
    zeigeMethode('gruppenpuzzle', { initial: FMT3 }, { fetcher: () => Promise.resolve({ ok: false, status: 503, json: async () => ({}) }) });
    expect(await within(sectionOf('Eigenschaften der Methode')).findByText('Die Eigenschaften der Methode sind gerade nicht verfügbar.')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Gruppenpuzzle');
    expect(sectionOf('Durchführung & Praxis')).toBeTruthy();
  });
});

function Ort() {
  const l = useLocation();
  return <div data-testid="ort">{l.search}</div>;
}
const zeigeKatalog = (url = '/') =>
  render(
    <Fmt3Provider initial={FMT3}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route
            path="/"
            element={
              <>
                <CatalogPage />
                <Ort />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </Fmt3Provider>
  );
const anzahl = () => Number((screen.getByTestId('trefferzahl').textContent || '').match(/\d+/)![0]);

describe('Katalog nach FMT 3.0', () => {
  const mitHandlung = (act: string) => new Set(FMT3.methoden.filter((m) => fmt3.lernhandlungen(m).some((l) => l.handlung === act)).map((m) => m.kennung));

  it('Filter „Lernhandlung“: 22 Handlungen, filtert nach F03, steht im Link, mit Kennzeichnung ungeprüft', () => {
    zeigeKatalog('/?lernhandlung=act.analyse');
    fireEvent.click(screen.getByRole('button', { name: 'Tabelle' }));
    const sel = screen.getByLabelText('Lernhandlung') as HTMLSelectElement;
    const actions = FMT3.vokabulare.find((v) => v.id === 'actions')!;
    expect(sel.options.length).toBe(actions.terms.length + 1);
    expect(actions.terms.length).toBe(22);
    expect(sel.value).toBe('act.analyse');
    expect(anzahl()).toBe(mitHandlung('act.analyse').size);
    fireEvent.change(sel, { target: { value: 'act.create' } });
    expect(screen.getByTestId('ort').textContent).toContain('lernhandlung=act.create');
    expect(anzahl()).toBe(mitHandlung('act.create').size);
    expect(anzahl()).toBeGreaterThan(0);
    const hinweis = screen.getByTestId('lernhandlung-hinweis');
    expect(hinweis.textContent).toMatch(/Setzung/);
    expect(hinweis.textContent).toMatch(/Vorschlag/);
    expect(hinweis.textContent).toMatch(/ungeprüft/);
  }, 60_000);

  it('Filter „Stand in FMT 3.0“: Stand der Lernhandlung nach den Aussagen 3.2.7', () => {
    zeigeKatalog();
    fireEvent.click(screen.getByRole('button', { name: 'Tabelle' }));
    const sel = screen.getByLabelText('Stand in FMT 3.0') as HTMLSelectElement;
    for (const s of fmt3.SUCHSTAENDE) {
      fireEvent.change(sel, { target: { value: s } });
      expect(anzahl(), s).toBe(FMT3.methoden.filter((m) => fmt3.suchstand(m) === s).length);
      expect(screen.getByTestId('ort').textContent).toContain(`stand3=${s}`);
    }
  }, 60_000);

  it('Kachel: Kennzeichnung der Lernhandlung in fester Höhe; Vorschläge und KI-Kuration als vorläufig', () => {
    zeigeKatalog('/?lernhandlung=act.create');
    const karten = screen.getAllByRole('article');
    expect(karten.length).toBe(mitHandlung('act.create').size);
    const egg = karten.find((k) => k.textContent!.includes('Egg Race') || k.querySelector('a[href="/methoden/egg-race"]'))!;
    const lh = egg.querySelector('.method-card-lh') as HTMLElement;
    expect(lh.textContent).toContain('Ergebnis gestalten oder herstellen');
    expect(lh.textContent).toContain('Lernhandlung (vorläufig):');
  }, 60_000);

  it('Filtergruppen nach den sechs Sichten, Facettenfilter als Altwerte gekennzeichnet; vorhandene Filter bleiben', () => {
    zeigeKatalog();
    const panel = screen.getByRole('region', { name: 'Such- und Facettenfilter' });
    for (const s of ['goals_contents', 'participants', 'activities', 'resources', 'time'] as const)
      expect(within(panel).getByRole('group', { name: new RegExp(FMT3.sichten.views[s].label) })).toBeTruthy();
    expect(panel.textContent).toContain('Klassifikation (Altwerte FMT 2.1)');
    for (const l of ['Raum', 'ohne Lesen', 'ohne Schreiben', 'Lernhandlung', 'Stand in FMT 3.0']) expect(within(panel).getByLabelText(l)).toBeTruthy();
  }, 60_000);

  it('Übersicht „Stand der Datenbank 3.0“: Methoden und Aussagen aus den Daten, Marke „ungeprüft“ mit Info-Knopf', () => {
    zeigeKatalog('/?lernhandlung=act.create');
    const box = screen.getByRole('region', { name: 'Stand der Datenbank 3.0' });
    const zahl = (n: number) => n.toLocaleString('de-DE');
    const aussagen = FMT3.methoden.reduce((s, m) => s + m.merkmale.length, 0);
    const t = box.textContent!;
    expect(t).toContain(`${zahl(FMT3.methoden.length)} Methoden`);
    expect(t).toContain(`${zahl(aussagen)} Aussagen`);
    // Runde 3: Kurationspunkte und die drei Zahlen zur Lernhandlung entfallen aus der Zeile.
    expect(t).not.toContain('offene Kurationspunkte');
    expect(t).not.toContain('suchfähig (Pilot)');
    expect(t).not.toContain('Lernhandlung als Vorschlag');
    expect(t).not.toContain('ohne Lernhandlung');
    expect(t).toContain(FMT3.uiTexte.datengrundlage['ungeprüft']);
    const info = within(box).getByRole('button', { name: `Info: ${FMT3.uiTexte.datengrundlage['ungeprüft']}` });
    fireEvent.click(info);
    expect(within(box).getByRole('note').textContent).toMatch(/nicht geprüft/);
  }, 60_000);
});

const zeigeVergleich = (provider: { initial?: fmt3.Fmt3Bundle } = { initial: FMT3 }) =>
  render(
    <Fmt3Provider {...provider}>
      <MemoryRouter>
        <ComparePage />
      </MemoryRouter>
    </Fmt3Provider>
  );

describe('Vergleich nach FMT 3.0', () => {
  it('Merkmale nebeneinander nach den sechs Sichten, Unterschiede hervorgehoben, F47 am Ende', () => {
    CATALOG.comparePair = ['gruppenpuzzle', 'ki-tutor'];
    zeigeVergleich();
    const tab = screen.getByRole('table', { name: 'Merkmale im Vergleich' });
    const gruppen = within(tab).getAllByRole('columnheader').filter((th) => th.getAttribute('scope') === 'colgroup').map((th) => th.textContent);
    const labels = fmt3.SICHT_REIHENFOLGE.map((s) => FMT3.sichten.views[s].label);
    expect(labels.every((l) => gruppen.some((g) => g!.startsWith(l)))).toBe(true);
    expect(gruppen.at(-1)).toMatch(/Altwert/);
    const f14 = within(tab).getByTestId('vergleich-F14');
    expect(f14.textContent).toContain('9 bis 36 Personen');
    expect(f14.textContent).toContain('ab 1 Person, ohne Obergrenze');
    expect(f14.className).toContain('diff');
    for (const id of ['F37', 'F40', 'F41']) expect(within(tab).getByTestId(`vergleich-${id}`)).toBeTruthy();
    expect(within(tab).getByTestId('vergleich-F37').textContent).toContain('Minuten');
    // Seit Datenbank 3.2.7 tragen beide eine Aussage zur Rückmeldung; zwei Methoden ohne solche Aussage zeigen den Satz.
    expect(tab.textContent).not.toContain('Für diese Sicht gibt es an beiden Methoden noch keine Aussage.');
    cleanup();
    CATALOG.comparePair = ['abc-liste', 'advance-organizer'];
    zeigeVergleich();
    expect(screen.getByRole('table', { name: 'Merkmale im Vergleich' }).textContent).toContain('Für diese Sicht gibt es an beiden Methoden noch keine Aussage.');
  });

  it('Termine (F39) und Schriftbedarf (F15) gehen in den Merkmalen auf; Fachbereich, Eignung, Evidenzbezug im Altbestand', () => {
    const t = BUNDLE.bausteine.find((b) => b.termineMin && (b.schriftbedarf || []).length)!;
    CATALOG.comparePair = [t.kennung, 'scaffolding-hilfen'];
    zeigeVergleich();
    const tab = screen.getByRole('table', { name: 'Merkmale im Vergleich' });
    expect(within(tab).getByTestId('vergleich-F39').textContent).toContain(`mindestens ${t.termineMin} Termine`);
    expect(within(tab).getByTestId('vergleich-F15')).toBeTruthy();
    const alt = within(sectionOf('Weitere Angaben (Altbestand)')).getByRole('table');
    const zeile = (label: string) => within(alt).getByText(label).closest('tr') as HTMLElement;
    expect(zeile('Eintragsart').textContent).toContain('Hilfe');
    for (const l of ['Fachbereich', 'Fachbereich ungeeignet', 'Evidenzbezug', 'Vorbereitung']) expect(zeile(l)).toBeTruthy();
    expect(zeile('Bildungsstufe und Vorwissen')).toBeTruthy();
    cleanup();
    CATALOG.comparePair = ['fehleranalyse', 'scaffolding-hilfen'];
    zeigeVergleich();
    const alt2 = within(sectionOf('Weitere Angaben (Altbestand)')).getByRole('table');
    const eig = within(alt2).getByText('Bildungsstufe und Vorwissen').closest('tr') as HTMLElement;
    expect(eig.textContent).toContain('Grundlage: belegt');
    expect(eig.textContent).toContain('keine Einschränkung erfasst');
  });
});

describe('Info-Knöpfe in Methodendetail und Vergleich (Runde 3, Aufgabe 2)', () => {
  it('Methodendetail: Redaktionsstatus und Bedeutung der Marken über „Info: …“ statt title', async () => {
    const { REDAKTIONSSTATUS_INFO, MARKEN_INFO } = await import('../src/pages/MethodDetailPage.js');
    zeigeMethode('gruppenpuzzle');
    expect(document.querySelector('[title="Redaktionsstatus in FMT 2.1"]')).toBeNull();
    expect(document.querySelector('[title="Lernfunktion (Altwert aus FMT 2.1)"]')).toBeNull();
    expect(infoText('Redaktionsstatus')).toBe(REDAKTIONSSTATUS_INFO);
    expect(infoText('Marken')).toBe(MARKEN_INFO);
  }, 60_000);

  it('Methodendetail: die Altwerte tragen weder title noch Herkunftshinweis (Herkunft steht in der Kuration)', () => {
    zeigeMethode('gruppenpuzzle');
    expect(document.querySelector('.fmt3-altwerte li[title]')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Info: Stand der Altwerte' })).toBeNull();
  }, 60_000);

  it('Vergleich: Erklärung des Altbestands und Lesehilfe des Radars hinter „Info: …“', async () => {
    const { ALTBESTAND_INFO, RADAR_INFO } = await import('../src/pages/ComparePage.js');
    CATALOG.comparePair = ['gruppenpuzzle', 'ki-tutor'];
    zeigeVergleich();
    expect(screen.queryByText(ALTBESTAND_INFO)).toBeNull();
    expect(infoText('Weitere Angaben (Altbestand)')).toBe(ALTBESTAND_INFO);
    expect(infoText('Lesehilfe Radar')).toBe(RADAR_INFO);
  }, 60_000);
});
