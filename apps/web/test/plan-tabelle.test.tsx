/**
 * Runde 3, Schritt Szenario und Material: das Modell „Wer macht was in welcher Phase“ (eine Spalte je Teilgruppe mit
 * „wie alle“, Hilfe, anderer Methode und offenem Vorschlag), die Anlagen, die Druckfassung und die Zeilen im Schritt
 * Material.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { Baustein } from '@fmt/core';
import { planModell, planModellHtml, type PlanModell } from '../src/planner/planTabelle.js';
import { PlanTabelle, AnlagenListe } from '../src/components/baukasten/PlanTabelle.js';
import { MaterialSchritt, type MaterialPhase } from '../src/components/baukasten/MaterialSchritt.js';
import type { GeneratedMaterialItem, LearnerGroup, OerResource, ScenarioPhaseRow } from '../src/planner/scenarioModel.js';
import type { Spur, SpurZelle } from '../src/planner/teilgruppenSpur.js';
import type { ZeitPhase } from '../src/planner/zeitleiste.js';

afterEach(cleanup);

const begriffe = { lehrende: 'Lehrkraft', lernende: 'Lernende' };

const phase = (key: string, nr: string, name: string, minuten: number): ZeitPhase => ({
  key,
  nr,
  name,
  phaseLabel: `Phase ${nr}`,
  minuten,
  methodId: key,
  zweige: [],
  eingebettet: []
});
const haupt = [phase('step-1', '1', 'Einstieg mit Bild', 10), phase('step-2', '2', 'Think-Pair-Share', 30), phase('step-3', '3', 'Blitzlicht', 5)];
const rows = haupt.map((p) => ({ key: p.key, teacherRole: `Lehrkraft in ${p.name}`, learnerRole: `Lernende in ${p.name}` })) as unknown as ScenarioPhaseRow[];

const gruppe = (id: string, label: string, count?: number): LearnerGroup => ({ id, label, profile: '', focus: 'custom', active: true, ...(count ? { count } : {}) });
const zelle = (stepKey: string, extra: Partial<SpurZelle>): SpurZelle => ({ stepKey, art: 'gleich', text: 'wie alle', status: 'uebernommen', ...extra });
const spur = (groupId: string, zellen: SpurZelle[]): Spur => ({ groupId, geprueft: true, zellen, alle: zellen, abweichungen: 0, offen: 0 });

const daz = gruppe('daz', 'DaZ', 5);
const adhs = gruppe('adhs', 'ADHS', 3);
const ohne = gruppe('leer', 'Ohne Spur');

const lerntempo: Baustein = {
  kennung: 'lerntempoduett',
  name: 'Lerntempoduett',
  durchfuehrung: ['Lernende bearbeiten die Aufgabe allein.', 'Die Lehrkraft bildet Paare nach Tempo.']
} as unknown as Baustein;

const oer: OerResource = { id: 'o1', title: 'Brüche addieren (Video)', description: '', url: 'https://example.org/b', source: 'manual', license: 'CC BY 4.0' };
const hilfe: GeneratedMaterialItem = { id: 'm1', stepKey: 'step-2', title: 'Wortspeicher', materialType: 'hilfe', content: '', createdAt: '', groupId: 'daz' };

function modell(): PlanModell {
  return planModell({
    haupt,
    neben: [{ key: 'parallel-1', name: 'Lerntagebuch', art: 'begleit', beschreibung: '', minuten: 0 }],
    rows,
    bahnen: [
      {
        gruppe: daz,
        spur: spur('daz', [
          zelle('step-1', {}),
          zelle('step-2', { art: 'hilfe', text: 'Hilfe: Wortspeicher', antwort: { hilfen: [{ abbau: 'wenn die Begriffe sitzen' }] } as never }),
          zelle('step-3', { art: 'hilfe', text: 'Hilfe: Satzanfänge', status: 'abgelehnt' })
        ])
      },
      {
        gruppe: adhs,
        spur: spur('adhs', [
          zelle('step-1', { art: 'tausch', text: 'Andere Methode: Lerntempoduett', status: 'offen', vorschlag: { zuKennung: 'lerntempoduett' } as never }),
          zelle('step-2', { art: 'eigen', text: 'Andere Methode: Lerntempoduett' }),
          zelle('step-3', {})
        ])
      },
      { gruppe: ohne, spur: null }
    ],
    subgroupMethods: { 'step-2': { adhs: 'lerntempoduett' } },
    blocksById: new Map([['lerntempoduett', lerntempo]]),
    oerByStep: { 'step-1': [oer] },
    generatedMaterials: [hilfe],
    begriffe
  });
}

describe('planModell: eine Spalte je Teilgruppe', () => {
  it('nimmt nur Teilgruppen mit Spur auf, mit Name und Größe', () => {
    expect(modell().gruppen).toEqual([
      { id: 'daz', label: 'DaZ', anzahl: 5 },
      { id: 'adhs', label: 'ADHS', anzahl: 3 }
    ]);
  });

  it('Zeit, Rollen und Zeile außerhalb des Hauptablaufs', () => {
    const z = modell().zeilen;
    expect(z.map((x) => x.zeit)).toEqual(['0–10 min', '10–40 min', '40–45 min', 'nebenher']);
    expect(z[1].lehrkraft).toBe('Lehrkraft in Think-Pair-Share');
    expect(z[1].lernende).toBe('Lernende in Think-Pair-Share');
    expect(z[3]).toMatchObject({ neben: true, phaseLabel: 'Begleitstrang neben dem Hauptablauf' });
  });

  it('„wie alle“, Hilfe mit Satz, abgelehnter Vorschlag als „wie alle“', () => {
    const z = modell().zeilen;
    expect(z[0].gruppen.daz).toEqual([{ art: 'gleich', offen: false, titel: 'wie alle' }]);
    expect(z[1].gruppen.daz[0]).toMatchObject({ art: 'hilfe', offen: false, titel: 'Hilfe: Wortspeicher' });
    expect(z[1].gruppen.daz[0].text).toBe('Arbeitet in derselben Methode wie alle und nutzt dabei die Hilfe. Wann sie entfällt: wenn die Begriffe sitzen');
    expect(z[2].gruppen.daz[0].art).toBe('gleich');
  });

  it('andere Methode mit Kurzablauf und Dauer; offener Vorschlag als offen', () => {
    const z = modell().zeilen;
    const m = z[1].gruppen.adhs[0];
    expect(m).toMatchObject({ art: 'methode', offen: false, titel: 'Andere Methode: Lerntempoduett', dauerMin: 30 });
    expect(m.schritte).toEqual(['Lernende: Lernende bearbeiten die Aufgabe allein.', 'Lehrkraft: Die Lehrkraft bildet Paare nach Tempo.']);
    expect(z[0].gruppen.adhs[0]).toMatchObject({ art: 'methode', offen: true, titel: 'Andere Methode: Lerntempoduett' });
  });

  it('nummeriert die Anlagen in der Reihenfolge der Phasen, mit Quelle, Lizenz, Link und Gruppe', () => {
    const m = modell();
    expect(m.anlagen).toEqual([
      { nr: 1, titel: 'Brüche addieren (Video)', art: 'Freies Material', quelle: 'Eigene Quelle', lizenz: 'CC BY 4.0', url: 'https://example.org/b', stepKey: 'step-1', phase: 'Phase 1 · Phase 1' },
      { nr: 2, titel: 'Wortspeicher', art: 'Hilfe für eine Teilgruppe', quelle: 'Eigenes Material', stepKey: 'step-2', phase: 'Phase 2 · Phase 2', gruppe: 'DaZ' }
    ]);
    expect(m.zeilen.map((z) => z.anlagen)).toEqual([[1], [2], [], []]);
  });

  it('übernimmt keine unsicheren Links', () => {
    const m = planModell({
      haupt: [haupt[0]],
      neben: [],
      rows,
      bahnen: [],
      subgroupMethods: {},
      blocksById: new Map(),
      oerByStep: { 'step-1': [{ ...oer, url: 'javascript:alert(1)' }] },
      generatedMaterials: [],
      begriffe
    });
    expect(m.anlagen[0].url).toBeUndefined();
  });
});

describe('PlanTabelle und AnlagenListe', () => {
  const lernendeKopf = 'Lerngruppe (alle)';

  it('breit: Tabelle mit Spaltenköpfen je Teilgruppe, Zeilenköpfen je Phase und allen vier Zellarten', () => {
    const onTeilgruppen = vi.fn();
    render(<PlanTabelle modell={modell()} begriffe={begriffe} schmal={false} onTeilgruppen={onTeilgruppen} />);
    const t = screen.getByRole('table', { name: 'Wer macht was in welcher Phase' });
    const koepfe = within(t).getAllByRole('columnheader');
    expect(koepfe.map((k) => k.textContent)).toEqual(['Zeit', 'Phase und Methode', 'Lehrkraft', lernendeKopf, 'DaZ5 Lernende', 'ADHS3 Lernende', 'Womit']);
    koepfe.forEach((k) => expect(k.getAttribute('scope')).toBe('col'));
    const zeilenKoepfe = within(t).getAllByRole('rowheader');
    expect(zeilenKoepfe).toHaveLength(4);
    zeilenKoepfe.forEach((k) => expect(k.getAttribute('scope')).toBe('row'));
    expect(within(t).getAllByText('wie alle').length).toBeGreaterThan(0);
    expect(within(t).getByText('Hilfe: Wortspeicher')).toBeTruthy();
    expect(within(t).getAllByText('Andere Methode: Lerntempoduett')).toHaveLength(2);
    expect(within(t).getByText('Lehrkraft: Die Lehrkraft bildet Paare nach Tempo.')).toBeTruthy();
    expect(within(t).getByText('Vorschlag, noch offen')).toBeTruthy();
    fireEvent.click(within(t).getByRole('button', { name: 'Im Schritt Teilgruppen entscheiden' }));
    expect(onTeilgruppen).toHaveBeenCalledTimes(1);
    expect(within(t).getByRole('link', { name: 'Anlage 2' }).getAttribute('href')).toBe('#bk-anlage-2');
    expect(within(t).getByText('(für DaZ)')).toBeTruthy();
    const rolle = screen.getByRole('region', { name: 'Plan, waagrecht rollbar' });
    expect(rolle.getAttribute('tabindex')).toBe('0');
  });

  it('schmal: je Phase eine Karte mit einem Abschnitt je Akteur', () => {
    render(<PlanTabelle modell={modell()} begriffe={begriffe} schmal onTeilgruppen={() => {}} />);
    expect(screen.queryByRole('table')).toBeNull();
    const karten = screen.getAllByRole('heading', { level: 4 });
    expect(karten.map((h) => h.textContent)).toEqual(['Einstieg mit Bild', 'Think-Pair-Share', 'Blitzlicht', 'Lerntagebuch']);
    const zweite = karten[1].closest('li')!;
    const akteure = within(zweite).getAllByRole('term').map((t) => t.textContent);
    expect(akteure).toEqual(['Lehrkraft', lernendeKopf, 'DaZ5 Lernende', 'ADHS3 Lernende', 'Womit']);
    expect(within(zweite).getByText('Hilfe: Wortspeicher')).toBeTruthy();
  });

  it('ohne Teilgruppen: Hinweis, dass alle gleich arbeiten', () => {
    const m = { ...modell(), gruppen: [] };
    render(<PlanTabelle modell={m} begriffe={begriffe} schmal={false} onTeilgruppen={() => {}} />);
    expect(screen.getByText(/Alle arbeiten gleich/)).toBeTruthy();
    expect(screen.getAllByRole('columnheader')).toHaveLength(5);
  });

  it('Anlagen: nummeriert mit Sprungziel, Art, Quelle, Lizenz, Phase, Gruppe und Link; leer mit Weg zum Schritt Material', () => {
    const onMaterial = vi.fn();
    const { unmount } = render(<AnlagenListe anlagen={modell().anlagen} onMaterial={onMaterial} />);
    const items = within(screen.getByRole('list', { name: 'Anlagen' })).getAllByRole('listitem');
    expect(items.map((i) => i.id)).toEqual(['bk-anlage-1', 'bk-anlage-2']);
    expect(items[0].textContent).toContain('Freies Material · Eigene Quelle · CC BY 4.0 · Phase 1 · Phase 1');
    expect(within(items[0]).getByRole('link', { name: 'https://example.org/b' })).toBeTruthy();
    expect(items[1].textContent).toContain('für DaZ');
    unmount();
    render(<AnlagenListe anlagen={[]} onMaterial={onMaterial} />);
    fireEvent.click(screen.getByRole('button', { name: 'Material ordnest du im Schritt Material zu' }));
    expect(onMaterial).toHaveBeenCalledTimes(1);
  });
});

describe('planModellHtml: volle Druckfassung', () => {
  it('bis zwei Teilgruppen als Tabelle mit Spalten je Teilgruppe; offene Vorschläge ohne Ablauf', () => {
    const { plan, anlagen } = planModellHtml(modell(), { lehrende: 'Lehrkraft', lernende: 'Lerngruppe (alle)' });
    expect(plan).toContain('<caption>Wer macht was in welcher Phase</caption>');
    expect(plan).toContain('<th scope="col">DaZ (5)</th>');
    expect(plan).toContain('<th scope="col">ADHS (3)</th>');
    expect(plan).toContain('<em>Vorschlag, noch offen:</em> <strong>Andere Methode: Lerntempoduett</strong>');
    expect(plan).toContain('<strong>Andere Methode: Lerntempoduett</strong> (30 min)<br>Arbeitet parallel zur Klasse mit Lerntempoduett.<ol>');
    expect(plan).toContain('Anlage 1');
    expect(anlagen).toContain('<h2>Anlagen</h2>');
    expect(anlagen).toContain('Anlage 2: Wortspeicher');
    expect(anlagen).toContain('für DaZ');
  });

  it('ab drei Teilgruppen je Phase ein Abschnitt je Akteur; ohne Material keine Anlagen', () => {
    const m = modell();
    const drei: PlanModell = {
      ...m,
      gruppen: [...m.gruppen, { id: 'x', label: 'Schnell' }],
      zeilen: m.zeilen.map((z) => ({ ...z, gruppen: { ...z.gruppen, x: [{ art: 'gleich', offen: false, titel: 'wie alle' }] } })),
      anlagen: []
    };
    const { plan, anlagen } = planModellHtml(drei, { lehrende: 'Lehrkraft', lernende: 'Lerngruppe (alle)' });
    expect(plan).not.toContain('<table');
    expect(plan.match(/<section class="plan-phase">/g)).toHaveLength(4);
    expect(plan).toContain('<dt>Schnell</dt>');
    expect(anlagen).toBe('');
  });
});

describe('MaterialSchritt: Material je Phase', () => {
  const phasen: MaterialPhase[] = [
    { key: 'step-1', nr: '1', phaseLabel: 'Einstieg', methode: 'Einstieg mit Bild', minuten: 10, unter: [], gruppen: [] },
    { key: 'step-2', nr: '2', phaseLabel: 'Erarbeitung', methode: 'Think-Pair-Share', minuten: 30, unter: ['step-2-slot-0'], gruppen: ['ADHS: Andere Methode: Lerntempoduett'] }
  ];
  const props = (extra: Partial<Parameters<typeof MaterialSchritt>[0]> = {}) => ({
    phasen,
    aktiv: 'step-2',
    art: 'oer' as const,
    oerByStep: { 'step-2-slot-0': [oer] },
    generatedMaterials: [hilfe],
    gruppeVon: (id: string) => (id === 'daz' ? 'DaZ' : undefined),
    onWahl: vi.fn(),
    onOerEntfernen: vi.fn(),
    onMaterialEntfernen: vi.fn(),
    panel: <p>Suchfeld</p>,
    schmal: false,
    auto: { laeuft: false, ergebnis: null, fehler: null, starte: vi.fn() },
    onUebernehmen: vi.fn(),
    ...extra
  });

  it('eine Zeile je Phase mit dem Material der Phase und ihrer eingebetteten Methoden; Hilfen mit Gruppenname', () => {
    const p = props();
    render(<MaterialSchritt {...p} />);
    const zeilen = within(screen.getByRole('list', { name: 'Material je Phase' })).getAllByRole('listitem').filter((li) => li.classList.contains('bk-mat-zeile'));
    expect(zeilen).toHaveLength(2);
    expect(within(zeilen[0]).getByText('Noch kein Material.')).toBeTruthy();
    const items = within(within(zeilen[1]).getByRole('list', { name: 'Material zu Think-Pair-Share' })).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByRole('link', { name: 'Brüche addieren (Video)' })).toBeTruthy();
    expect(items[1].textContent).toContain('Hilfe · für DaZ');
    expect(within(zeilen[1]).getByText('ADHS: Andere Methode: Lerntempoduett')).toBeTruthy();
    fireEvent.click(within(items[0]).getByRole('button', { name: 'Brüche addieren (Video) entfernen' }));
    expect(p.onOerEntfernen).toHaveBeenCalledWith('step-2-slot-0', 'https://example.org/b');
    fireEvent.click(within(items[1]).getByRole('button', { name: 'Wortspeicher entfernen' }));
    expect(p.onMaterialEntfernen).toHaveBeenCalledWith('m1');
  });

  it('drei Wege oben; die ganze Zeile wählt die Phase, die gewählte heißt „Gewählt“; die Tafel zeigt die Suche dieser Phase', () => {
    const p = props();
    render(<MaterialSchritt {...p} />);
    const wege = within(screen.getByRole('group', { name: 'Wie du Material zuordnest' })).getAllByRole('button');
    expect(wege.map((b) => b.querySelector('strong')?.textContent)).toEqual(['Automatisch zuordnen', 'Bei WirLernenOnline suchen', 'Selbst erstellen']);
    expect(wege[1].getAttribute('aria-pressed')).toBe('true');
    expect(wege[2].getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(wege[0]);
    expect(p.auto.starte).toHaveBeenCalledTimes(1);
    fireEvent.click(wege[2]);
    expect(p.onWahl).toHaveBeenCalledWith('step-2', 'material');
    const gewaehlt = screen.getByRole('button', { name: 'Phase 2 wählen: Think-Pair-Share' });
    expect(gewaehlt.getAttribute('aria-pressed')).toBe('true');
    expect(within(gewaehlt).getByText('Gewählt')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Phase 1 wählen: Einstieg mit Bild' }).getAttribute('aria-pressed')).toBe('false');
    const seite = screen.getByRole('complementary', { name: /^Freies Material für Think-Pair-Share · Phase 2 · 30 min$/ });
    expect(within(seite).getByText('Suchfeld')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Phase 1 wählen: Einstieg mit Bild' }));
    expect(p.onWahl).toHaveBeenCalledWith('step-1', 'oer');
  });

  it('zeigt das Ergebnis von „Automatisch zuordnen“ über den Phasen', () => {
    render(<MaterialSchritt {...props({ auto: { laeuft: false, fehler: null, starte: vi.fn(), ergebnis: { text: '1 von 2 Phasen haben Material bekommen.', ohne: [{ key: 'step-1', name: '1 · Einstieg mit Bild', grund: 'Braucht kein Material.', moeglich: [] }] } } })} />);
    expect(screen.getByText('1 von 2 Phasen haben Material bekommen.')).toBeTruthy();
    expect(screen.getByText(/1 · Einstieg mit Bild: Braucht kein Material/)).toBeTruthy();
  });

  it('schmal steht die Suche direkt unter der gewählten Phase; ohne Wahl ein Hinweis', () => {
    const { unmount } = render(<MaterialSchritt {...props({ schmal: true })} />);
    const zeilen = within(screen.getByRole('list', { name: 'Material je Phase' })).getAllByRole('listitem').filter((li) => li.classList.contains('bk-mat-zeile'));
    expect(within(zeilen[1]).getByRole('complementary')).toBeTruthy();
    expect(within(zeilen[0]).queryByRole('complementary')).toBeNull();
    unmount();
    render(<MaterialSchritt {...props({ aktiv: null })} />);
    expect(screen.getByRole('complementary', { name: 'Material zuordnen' }).textContent).toContain('Wähle links eine Phase');
  });
});

describe('Plan mit Texten zum Thema (letzter Schritt, Jan 31.12.)', () => {
  const mitTexten = () =>
    planModell({
      haupt,
      neben: [],
      rows,
      bahnen: [],
      subgroupMethods: {},
      blocksById: new Map(),
      oerByStep: {},
      generatedMaterials: [],
      begriffe,
      themaTexte: new Map([['step-2', { ablauf: 'Die Klasse denkt erst allein über Brüche nach, dann zu zweit.', lehrkraft: 'Stellt die Frage zu Brüchen.', lernende: 'Denken über Brüche nach.' }]])
    });

  it('setzt den Ablauf und die Tätigkeiten der Phase aus dem Text zum Thema, sonst bleibt die Methode', () => {
    const m = mitTexten();
    const z2 = m.zeilen.find((z) => z.key === 'step-2')!;
    expect(z2.ablauf).toBe('Die Klasse denkt erst allein über Brüche nach, dann zu zweit.');
    expect(z2.lehrkraft).toBe('Stellt die Frage zu Brüchen.');
    expect(z2.lernende).toBe('Denken über Brüche nach.');
    const z1 = m.zeilen.find((z) => z.key === 'step-1')!;
    expect(z1.ablauf).toBeUndefined();
    expect(z1.lehrkraft).toBe('Lehrkraft in Einstieg mit Bild');
  });

  it('zeigt den Ablauf in der Tabelle, in der schmalen Ansicht und im Druck', () => {
    const m = mitTexten();
    render(<PlanTabelle modell={m} begriffe={begriffe} schmal={false} onTeilgruppen={() => {}} />);
    expect(screen.getByText('Die Klasse denkt erst allein über Brüche nach, dann zu zweit.')).toBeTruthy();
    cleanup();
    render(<PlanTabelle modell={m} begriffe={begriffe} schmal onTeilgruppen={() => {}} />);
    expect(screen.getByText('Die Klasse denkt erst allein über Brüche nach, dann zu zweit.')).toBeTruthy();
    expect(planModellHtml(m, begriffe).plan).toContain('Die Klasse denkt erst allein über Brüche nach, dann zu zweit.');
  });
});
