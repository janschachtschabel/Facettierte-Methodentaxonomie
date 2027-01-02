/**
 * Paket 7, Bausteine der Oberfläche: Zeitleiste (Breiten, Auswahl, Tastatur), Teilgruppen-Spur (nur Abweichungen,
 * Anzahl), Seitenleiste (Rollen, Teilgruppen-Entscheidung, Tausch nur mit passenden Kandidaten), Alternativen
 * (höchstens drei, Übernehmen), Vorschau (Kurz- und Vollfassung) und das Blatt (Fokus).
 */
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Arrangement, Baustein, MatchResult } from '@fmt/core';
import { Zeitleiste, type SpurEintrag } from '../src/components/baukasten/Zeitleiste.js';
import { Seitenleiste, type TauschZustand } from '../src/components/baukasten/Seitenleiste.js';
import { Alternativen } from '../src/components/baukasten/Alternativen.js';
import { DruckKnoepfe, Vorschau } from '../src/components/baukasten/Vorschau.js';
import { Blatt, fokusZiele, naechstesZiel } from '../src/components/baukasten/Blatt.js';
import { TeilgruppenEntscheidung } from '../src/components/TeilgruppenEntscheidung.js';
import { zeitleistenModell } from '../src/planner/zeitleiste.js';
import type { LearnerGroup, ScenarioPhaseRow } from '../src/planner/scenarioModel.js';
import type { Spur } from '../src/planner/teilgruppenSpur.js';
import type { Zusammenstellung } from '../src/planner/alternativen.js';

afterEach(cleanup);

const zeile = (key: string, min: number, extra: Partial<ScenarioPhaseRow> = {}): ScenarioPhaseRow =>
  ({
    key,
    orderLabel: key.replace('step-', ''),
    stepIndex: 0,
    isNestedSlot: false,
    phaseLabel: `Phase ${key}`,
    durationMin: min,
    methodId: `m-${key}`,
    methodName: `Methode ${key}`,
    teacherRole: `Lehrkraft in ${key}`,
    learnerRole: `Lernende in ${key}`,
    ...extra
  }) as ScenarioPhaseRow;
const ROWS = [zeile('step-1', 10), zeile('step-2', 30), zeile('step-3', 3)];
const gruppe = (id: string, label: string, count?: number): LearnerGroup => ({ id, label, profile: id, focus: 'custom', active: true, count });

const zeitleiste = (props: Partial<Parameters<typeof Zeitleiste>[0]> = {}) => {
  const onWahl = vi.fn();
  const r = render(
    <Zeitleiste
      modell={zeitleistenModell(ROWS)}
      ausgewaehlt="step-1"
      onWahl={onWahl}
      spuren={[]}
      veraltet={false}
      onSchalten={() => {}}
      onAnzahl={() => {}}
      onZelle={() => {}}
      onPruefen={() => {}}
      onEinrichten={() => {}}
      {...props}
    />
  );
  return { ...r, onWahl };
};

describe('Zeitleiste', () => {
  it('Breite nach Dauer: die Spalten der Spur „Alle“ folgen den Minuten, mit Mindestbreite', () => {
    zeitleiste();
    const spur = screen.getByRole('group', { name: 'Phasen für alle' });
    expect(spur.style.gridTemplateColumns).toBe('minmax(var(--bk-block-min), 10fr) minmax(var(--bk-block-min), 30fr) minmax(var(--bk-block-min), 3fr)');
    expect(within(spur).getAllByRole('button')).toHaveLength(3);
    expect(screen.getByText('3 Phasen · 43 min')).toBeTruthy();
  });

  it('Blöcke sind Knöpfe mit aria-pressed; ein Klick wählt die Phase', () => {
    const { onWahl } = zeitleiste();
    const bloecke = within(screen.getByRole('group', { name: 'Phasen für alle' })).getAllByRole('button');
    expect(bloecke.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
    expect(bloecke[1].getAttribute('aria-label')).toBe('Phase 2: Methode step-2, 30 Minuten');
    fireEvent.click(bloecke[1]);
    expect(onWahl).toHaveBeenCalledWith('step-2');
  });

  it('Tastatur: nur der gewählte Block ist im Tab-Ablauf; Pfeil rechts und Ende wählen und fokussieren', () => {
    const { onWahl } = zeitleiste({ ausgewaehlt: 'step-2' });
    const bloecke = within(screen.getByRole('group', { name: 'Phasen für alle' })).getAllByRole('button');
    expect(bloecke.map((b) => b.tabIndex)).toEqual([-1, 0, -1]);
    fireEvent.keyDown(bloecke[1], { key: 'ArrowRight' });
    expect(onWahl).toHaveBeenLastCalledWith('step-3');
    expect(document.activeElement).toBe(bloecke[2]);
    fireEvent.keyDown(bloecke[1], { key: 'Home' });
    expect(onWahl).toHaveBeenLastCalledWith('step-1');
    onWahl.mockClear();
    fireEvent.keyDown(bloecke[1], { key: 'a' });
    expect(onWahl).not.toHaveBeenCalled();
  });

  it('mit onBewegen: Pfeiltasten, Pos1 und Ende bewegen nur Auswahl und Fokus; Klick (auch Enter/Leertaste) wählt (W7)', () => {
    const onBewegen = vi.fn();
    const { onWahl } = zeitleiste({ ausgewaehlt: 'step-1', onBewegen });
    const bloecke = within(screen.getByRole('group', { name: 'Phasen für alle' })).getAllByRole('button');
    fireEvent.keyDown(bloecke[0], { key: 'ArrowRight' });
    fireEvent.keyDown(bloecke[0], { key: 'End' });
    expect(onBewegen.mock.calls).toEqual([['step-2'], ['step-3']]);
    expect(document.activeElement).toBe(bloecke[2]);
    expect(onWahl).not.toHaveBeenCalled();
    fireEvent.click(bloecke[2]);
    expect(onWahl).toHaveBeenCalledWith('step-3');
  });

  it('Teilgruppen-Spur zeigt nur Abweichungen: „wie alle“ ist kein Knopf, eine Hilfe ist eine wählbare Zelle', () => {
    const onZelle = vi.fn();
    const spur: Spur = {
      groupId: 'daz',
      geprueft: true,
      abweichungen: 1,
      offen: 1,
      zellen: [
        { stepKey: 'step-1', art: 'gleich', text: 'wie alle', status: 'uebernommen' },
        { stepKey: 'step-2', art: 'hilfe', text: 'Hilfe: Wortliste', status: 'offen' },
        { stepKey: 'step-3', art: 'gleich', text: 'wie alle', status: 'uebernommen' }
      ]
    } as Spur;
    zeitleiste({ spuren: [{ gruppe: gruppe('daz', 'DaZ', 4), spur }], onZelle });
    const strecke = screen.getByRole('group', { name: 'Abweichungen von DaZ' });
    const knoepfe = within(strecke).getAllByRole('button');
    expect(knoepfe).toHaveLength(1);
    expect(knoepfe[0].getAttribute('aria-label')).toBe('DaZ, Phase 2: Hilfe, Entscheidung offen');
    expect(knoepfe[0].textContent).toContain('Wortliste');
    expect(strecke.textContent).toContain('Phase 1: wie alle');
    fireEvent.click(knoepfe[0]);
    expect(onZelle).toHaveBeenCalledWith('step-2', 'daz');
    expect(screen.getByText('1 Abweichung, 1 offen')).toBeTruthy();
  });

  it('gebündelte Zelle: mehrere Abweichungen an einer Phase, Klick öffnet die Details der Phase (W2)', () => {
    const onZelle = vi.fn();
    const teile = [
      { stepKey: 'step-2', art: 'hilfe' as const, text: 'Hilfe: Wortliste', status: 'uebernommen' as const },
      { stepKey: 'step-2-slot-a', art: 'tausch' as const, text: 'Andere Methode: Y', status: 'offen' as const, ort: 'Eingebettet: A' }
    ];
    const spur = {
      groupId: 'daz',
      geprueft: true,
      abweichungen: 3,
      offen: 2,
      alle: [...teile, { stepKey: 'wiederkehr', art: 'hilfe', text: 'Hilfe: Satzanfänge', status: 'offen' }],
      zellen: [
        { stepKey: 'step-1', art: 'gleich', text: 'wie alle', status: 'uebernommen' },
        { stepKey: 'step-2', art: 'mehrere', text: '2 Abweichungen', status: 'offen', teile },
        { stepKey: 'step-3', art: 'gleich', text: 'wie alle', status: 'uebernommen' }
      ]
    } as Spur;
    const modell = zeitleistenModell([...ROWS, zeile('wiederkehr', 0, { orderLabel: '◆', methodName: 'Wochenrückblick' })]);
    zeitleiste({ modell, spuren: [{ gruppe: gruppe('daz', 'DaZ'), spur }], onZelle });
    const knopf = within(screen.getByRole('group', { name: 'Abweichungen von DaZ' })).getByRole('button');
    expect(knopf.getAttribute('aria-label')).toBe('DaZ, Phase 2: 2 Abweichungen, Entscheidung offen');
    expect(knopf.textContent).toContain('2 Abweichungen');
    fireEvent.click(knopf);
    expect(onZelle).toHaveBeenCalledWith('step-2', 'daz');
    // Der Zähler zählt auch die Wiederkehr; sie nennt die Gruppe unter „Außerhalb des Hauptablaufs“.
    expect(screen.getByText('3 Abweichungen, 2 offen')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Wochenrückblick/ }).textContent).toContain('anders für DaZ');
    // Mit Phasen außerhalb des Hauptablaufs sagt die Spur „Alle“, welche Summe sie zeigt (Kleinigkeit 8).
    expect(screen.getByText('3 Phasen · 43 min im Hauptablauf')).toBeTruthy();
  });

  it('Schalter je Spur (role="switch", fester Name, Zustand in aria-checked) und Anzahl der Lernenden mit Gruppennamen', () => {
    const onSchalten = vi.fn();
    const onAnzahl = vi.fn();
    const eintrag: SpurEintrag = { gruppe: gruppe('adhs', 'ADHS'), spur: null };
    zeitleiste({ spuren: [eintrag], onSchalten, onAnzahl });
    const schalter = screen.getByRole('switch', { name: 'Spur ADHS' });
    expect(schalter.getAttribute('aria-checked')).toBe('false');
    expect(screen.getByText('Ausgeschaltet: die Gruppe arbeitet wie alle.')).toBeTruthy();
    fireEvent.click(schalter);
    expect(onSchalten).toHaveBeenCalledWith('adhs', true);
    fireEvent.change(screen.getByLabelText('Lernende in ADHS'), { target: { value: '3' } });
    expect(onAnzahl).toHaveBeenLastCalledWith('adhs', 3);
    cleanup();
    const spur = { groupId: 'adhs', geprueft: false, abweichungen: 0, offen: 0, zellen: [], alle: [] } as Spur;
    zeitleiste({ spuren: [{ gruppe: gruppe('adhs', 'ADHS', 3), spur }], onAnzahl });
    expect(screen.getByRole('switch', { name: 'Spur ADHS' }).getAttribute('aria-checked')).toBe('true');
    const anzahl = screen.getByLabelText('Lernende in ADHS') as HTMLInputElement;
    expect(anzahl.value).toBe('3');
    fireEvent.change(anzahl, { target: { value: '' } });
    expect(onAnzahl).toHaveBeenLastCalledWith('adhs', undefined);
  });

  it('eingeschaltet, aber ungeprüft oder veraltet: eine Zeile mit „Abweichungen (neu) prüfen“ statt Zellen', () => {
    const onPruefen = vi.fn();
    const spur = { groupId: 'daz', geprueft: true, abweichungen: 0, offen: 0, zellen: [] } as unknown as Spur;
    zeitleiste({ spuren: [{ gruppe: gruppe('daz', 'DaZ'), spur }], veraltet: true, onPruefen });
    expect(screen.queryByRole('group', { name: 'Abweichungen von DaZ' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Abweichungen neu prüfen' }));
    expect(onPruefen).toHaveBeenCalled();
  });

  it('eine Phase und eine Phase von 3 Minuten: die Spur bleibt lesbar (Mindestbreite)', () => {
    render(
      <Zeitleiste
        modell={zeitleistenModell([zeile('step-1', 3, { methodName: 'Eine sehr lange Methodenbezeichnung mit vielen Wörtern' })])}
        ausgewaehlt={null}
        onWahl={() => {}}
        spuren={[]}
        veraltet={false}
        onSchalten={() => {}}
        onAnzahl={() => {}}
        onZelle={() => {}}
        onPruefen={() => {}}
        onEinrichten={() => {}}
      />
    );
    const spur = screen.getByRole('group', { name: 'Phasen für alle' });
    expect(spur.style.gridTemplateColumns).toBe('minmax(var(--bk-block-min), 3fr)');
    expect(within(spur).getByRole('button').tabIndex).toBe(0);
    expect(screen.getByText('1 Phase', { exact: false })).toBeTruthy();
  });
});

const seitenleiste = (props: Partial<Parameters<typeof Seitenleiste>[0]> = {}) => {
  const block = { kennung: 'm-step-1', name: 'M', durchfuehrung: ['Lehrkraft erklärt die Regel', 'Lernende üben in Paaren'] } as unknown as Baustein;
  const fns = { onTauschOeffnen: vi.fn(), onTauschen: vi.fn(), onUebernehmen: vi.fn(), onNichtUebernehmen: vi.fn(), onZuruecknehmen: vi.fn() };
  render(
    <MemoryRouter>
      <Seitenleiste
        row={ROWS[0]}
        block={block}
        begriffe={{ lehrende: 'Lehrkraft', lernende: 'Lernende' }}
        pruefung3={null}
        gruppen={[]}
        blocksById={new Map([[block.kennung, block]])}
        materialZahl={0}
        tausch={{ offen: false, kandidaten: null }}
        onMaterial={() => {}}
        onTeilgruppen={() => {}}
        klassenLabel={(k) => k}
        {...fns}
        {...props}
      />
    </MemoryRouter>
  );
  return fns;
};

describe('Seitenleiste', () => {
  it('bietet je Phase eine freiwillige Sozialform an, in beiden Ansichten', () => {
    for (const nurKlasse of [true, false]) {
      const onWahl = vi.fn();
      seitenleiste({ nurKlasse, sozialform: { wert: '', onWahl } });
      const wahl = screen.getByRole('combobox', { name: 'Sozialform dieser Phase' }) as HTMLSelectElement;
      expect([...wahl.options].map((o) => o.textContent)).toEqual([
        'frei (Vorschlag)',
        'Einzelarbeit',
        'Partnerarbeit',
        'Gruppenarbeit',
        'Gruppen arbeitsteilig',
        'Stationen',
        'Plenum'
      ]);
      fireEvent.change(wahl, { target: { value: 'partner' } });
      expect(onWahl).toHaveBeenCalledWith('partner');
      cleanup();
    }
    seitenleiste();
    expect(screen.queryByRole('combobox', { name: 'Sozialform dieser Phase' })).toBeNull();
  });

  it('Formen, die laut Eingabe nicht passen, bleiben wählbar und tragen nur einen Hinweis mit den erkannten Werten', () => {
    const onWahl = vi.fn();
    seitenleiste({ sozialform: { wert: '', onWahl, moeglich: ['einzeln', 'partner', 'stationen', 'plenum'], rahmen: '2 Lernende' } });
    const wahl = screen.getByRole('combobox', { name: 'Sozialform dieser Phase' }) as HTMLSelectElement;
    expect([...wahl.options].some((o) => o.disabled)).toBe(false);
    const g = [...wahl.options].find((o) => o.value === 'gruppen-gleich')!;
    expect(g.textContent).toBe('Gruppenarbeit (laut Eingabe eher nicht)');
    expect(g.title).toContain('erkannt: 2 Lernende');
    expect([...wahl.options].find((o) => o.value === 'partner')!.textContent).toBe('Partnerarbeit');
    fireEvent.change(wahl, { target: { value: 'gruppen-gleich' } });
    expect(onWahl).toHaveBeenCalledWith('gruppen-gleich');
  });

  it('ist ein aside mit Überschrift und zeigt den Ablauf nach Rollen; je Schritt die handelnde Rolle', () => {
    seitenleiste();
    const aside = screen.getByRole('complementary', { name: 'Methode step-1' });
    const ablauf = within(aside).getByRole('region', { name: 'So läuft die Methode ab' });
    const dts = [...ablauf.querySelectorAll('dt')].map((d) => d.textContent);
    // Je Schritt nur die Rolle, die laut Katalog handelt; keine wiederholte Begleitformel.
    expect(dts).toEqual(['Lehrkraft', 'Lernende']);
    expect(ablauf.querySelector('[data-katalogtext]')?.textContent).toBe('Lehrkraft erklärt die Regel');
    expect(ablauf.querySelectorAll('[data-ergaenzt]')).toHaveLength(0);
    expect(ablauf.textContent).toContain('begleitet die Lehrkraft');
  });

  it('Teilgruppen: Übernehmen und Nicht übernehmen nennen Hilfe und Gruppe; nach der Entscheidung „zurücknehmen“', () => {
    const g = gruppe('daz', 'DaZ');
    const zelle = { stepKey: 'step-1', art: 'hilfe' as const, text: 'Hilfe: Wortliste', status: 'offen' as const };
    const fns = seitenleiste({ gruppen: [{ gruppe: g, geprueft: true, zellen: [zelle] }] });
    fireEvent.click(screen.getByRole('button', { name: 'Hilfe: Wortliste für DaZ übernehmen' }));
    expect(fns.onUebernehmen).toHaveBeenCalledWith(zelle, g);
    fireEvent.click(screen.getByRole('button', { name: 'Hilfe: Wortliste für DaZ nicht übernehmen' }));
    expect(fns.onNichtUebernehmen).toHaveBeenCalledWith(zelle, g);
    cleanup();
    seitenleiste({ gruppen: [{ gruppe: g, geprueft: true, zellen: [{ ...zelle, status: 'uebernommen' }] }] });
    expect(screen.getByRole('button', { name: 'Entscheidung zu Hilfe: Wortliste für DaZ zurücknehmen' })).toBeTruthy();
    // Die Hilfe steht genau einmal in der Seitenleiste.
    expect(screen.getAllByText(/Hilfe: Wortliste/)).toHaveLength(1);
  });

  it('mehrere Stellen einer Phase (eingebettet, Zweig): jede einzeln mit Ort und eigener Entscheidung (W2)', () => {
    const g = gruppe('daz', 'DaZ');
    const zellen = [
      { stepKey: 'step-1', art: 'hilfe' as const, text: 'Hilfe: Wortliste', status: 'offen' as const },
      { stepKey: 'step-1-slot-a', art: 'hilfe' as const, text: 'Hilfe: Bildkarten', status: 'offen' as const, ort: 'Eingebettet: Sicherung' }
    ];
    const fns = seitenleiste({ gruppen: [{ gruppe: g, geprueft: true, zellen }] });
    const teil = screen.getByRole('region', { name: 'Teilgruppen in dieser Phase' });
    expect(teil.textContent).toContain('Eingebettet: Sicherung: Hilfe: Bildkarten');
    expect(teil.textContent).not.toContain('Noch nicht geprüft');
    fireEvent.click(screen.getByRole('button', { name: 'Eingebettet: Sicherung: Hilfe: Bildkarten für DaZ übernehmen' }));
    expect(fns.onUebernehmen).toHaveBeenCalledWith(zellen[1], g);
    expect(screen.getAllByRole('button', { name: /übernehmen$/ }).filter((b) => !/nicht übernehmen$/.test(b.getAttribute('aria-label') || ''))).toHaveLength(2);
  });

  it('geprüft ohne Abweichung: „Arbeitet wie alle.“; ungeprüft: „Noch nicht geprüft.“ (W2)', () => {
    const g = gruppe('daz', 'DaZ');
    seitenleiste({ gruppen: [{ gruppe: g, geprueft: true, zellen: [{ stepKey: 'wiederkehr', art: 'gleich', text: 'wie alle', status: 'uebernommen' }] }] });
    expect(screen.getByText('Arbeitet wie alle.')).toBeTruthy();
    cleanup();
    seitenleiste({ gruppen: [{ gruppe: g, geprueft: false, zellen: [] }] });
    expect(screen.getByText('Noch nicht geprüft.')).toBeTruthy();
  });

  it('Methode tauschen: aria-expanded, nur die übergebenen passenden Kandidaten, Einsetzen nennt die Methode', () => {
    const offen: TauschZustand = {
      offen: true,
      kandidaten: [
        { baustein: 'k1', name: 'Kandidat Eins', dauerMin: 10, klasse: 'gestützt', warnungen: [] },
        { baustein: 'k2', name: 'Kandidat Zwei', dauerMin: 10, warnungen: ['w'] }
      ]
    };
    const fns = seitenleiste({ tausch: offen });
    expect(screen.getByRole('button', { name: 'Methode tauschen' }).getAttribute('aria-expanded')).toBe('true');
    const einsetzen = screen.getAllByRole('button', { name: / einsetzen$/ });
    expect(einsetzen.map((b) => b.getAttribute('aria-label'))).toEqual(['Kandidat Eins einsetzen', 'Kandidat Zwei einsetzen']);
    fireEvent.click(einsetzen[1]);
    expect(fns.onTauschen).toHaveBeenCalledWith(offen.kandidaten![1]);
    expect(screen.getByText(/1 Hinweis/)).toBeTruthy();
  });

  it('Methode tauschen ohne passende Methode: ein Satz statt einer Liste; eingebettete Phase: kein Tauschknopf', () => {
    seitenleiste({ tausch: { offen: true, kandidaten: [] } });
    expect(screen.getByText(/^Keine weitere Methode für diese Phase/)).toBeTruthy();
    expect(screen.queryAllByRole('button', { name: / einsetzen$/ })).toHaveLength(0);
    cleanup();
    seitenleiste({ tausch: { offen: false, kandidaten: null, nichtHier: 'Eingebettete Methoden tauschst du in der Tabelle.' } });
    expect(screen.queryByRole('button', { name: 'Methode tauschen' })).toBeNull();
    expect(screen.getByText('Eingebettete Methoden tauschst du in der Tabelle.')).toBeTruthy();
  });
});

const arr = (teile: Array<[string, number]>): Arrangement =>
  ({ typ: 'Arrangement', name: 'x', reichweite: 'r2', ablauf: { typ: 'Sequenz', teile: teile.map(([b, d]) => ({ typ: 'Einsatz', baustein: b, dauerMin: d })) } }) as Arrangement;
const zus = (variante: number, a: Arrangement): Zusammenstellung => ({ variante, arrangement: a, result: { modus: 'ablauf', arrangement: a } as MatchResult });

describe('Alternativen', () => {
  it('zeigt die Zusammenstellungen mit Unterschieden; Übernehmen gibt genau diese zurück', () => {
    const onUebernehmen = vi.fn();
    const liste = [zus(1, arr([['a', 10], ['c', 20]])), zus(3, arr([['d', 10], ['b', 20]])), zus(4, arr([['e', 30]]))];
    render(<Alternativen aktuell={arr([['a', 10], ['b', 20]])} liste={liste} name={(k) => k.toUpperCase()} verwirft={false} onUebernehmen={onUebernehmen} onSchliessen={() => {}} />);
    expect(screen.getAllByRole('listitem', { name: /^Vorschlag \d$/ })).toHaveLength(3);
    const erste = screen.getByRole('listitem', { name: 'Vorschlag 1' });
    expect(within(erste).getByRole('list', { name: 'Unterschiede zum aktuellen Ablauf' }).textContent).toContain('Phase 2: C statt B');
    expect(screen.queryByText(/ersetzt deinen bearbeiteten Ablauf/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Vorschlag 2 übernehmen' }));
    expect(onUebernehmen).toHaveBeenCalledWith(liste[1]);
  });

  it('warnt, wenn Übernehmen eigene Arbeit verwirft; ohne anderen Ablauf ein Satz', () => {
    const { rerender } = render(<Alternativen aktuell={arr([['a', 10]])} liste={[zus(1, arr([['b', 10]]))]} name={(k) => k} verwirft onUebernehmen={() => {}} onSchliessen={() => {}} />);
    expect(screen.getByText(/ersetzt deinen bearbeiteten Ablauf samt Teilgruppen-Anpassungen/)).toBeTruthy();
    rerender(<Alternativen aktuell={arr([['a', 10]])} liste={[]} name={(k) => k} verwirft onUebernehmen={() => {}} onSchliessen={() => {}} />);
    expect(screen.queryByText(/ersetzt deinen bearbeiteten Ablauf/)).toBeNull();
    expect(screen.getByText(/keinen anderen gleichwertigen Ablauf/)).toBeTruthy();
  });

  it('nennt die Annahme des zweiten Plans; während der Suche steht ein Satz da', () => {
    const z = { ...zus(0, arr([['c', 10]])), annahme: { merkmal: 'Sozialform', wert: 'Partnerarbeit' } };
    const { rerender } = render(<Alternativen aktuell={arr([['a', 10]])} liste="sucht" name={(k) => k} verwirft={false} onUebernehmen={() => {}} onSchliessen={() => {}} />);
    expect(screen.getByRole('status').textContent).toMatch(/welche offene Angabe/);
    rerender(<Alternativen aktuell={arr([['a', 10]])} liste={[z]} name={(k) => k} verwirft={false} onUebernehmen={() => {}} onSchliessen={() => {}} />);
    expect(screen.getByText(/Angenommen: Sozialform „Partnerarbeit“/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Diesen Ablauf übernehmen' })).toBeTruthy();
  });
});

describe('Vorschau', () => {
  it('Verlaufsplan mit Zeit, Methode und Rollen; Teilgruppen als Randzeile', () => {
    render(
      <Vorschau
        titel="Mathe"
        rows={ROWS}
        spalten={{ lehrende: 'Tätigkeit der Lehrkraft', lernende: 'Tätigkeit der Lernenden' }}
        gruppenZeilen={(k) => (k === 'step-2' ? [{ gruppe: 'DaZ', text: 'Hilfe: Wortliste' }] : [])}
        material={null}
      />
    );
    const zeilen = within(screen.getByRole('table')).getAllByRole('row');
    expect(zeilen).toHaveLength(4);
    expect(zeilen[2].textContent).toContain('10–40 min');
    expect(zeilen[2].textContent).toContain('DaZ: Hilfe: Wortliste');
    expect(zeilen[2].textContent).toContain('Lehrkraft in step-2');
  });

  it('Druckknöpfe für die Fußleiste: genau ein Hauptknopf; Kurz und Voll drucken', () => {
    const onKurz = vi.fn();
    const onVoll = vi.fn();
    const { container } = render(<DruckKnoepfe onKurz={onKurz} onVoll={onVoll} />);
    expect(container.querySelectorAll('.bk-btn--haupt')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Kurzfassung drucken' }));
    fireEvent.click(screen.getByRole('button', { name: 'Vollständige Fassung drucken' }));
    expect(onKurz).toHaveBeenCalledTimes(1);
    expect(onVoll).toHaveBeenCalledTimes(1);
  });
});

describe('Blatt', () => {
  it('Dialog mit Titel im Fokus; Esc schließt; der Fokus kehrt zum Auslöser zurück', () => {
    const Rahmen = () => {
      const [offen, setOffen] = React.useState(false);
      return (
        <>
          <button type="button" onClick={() => setOffen(true)}>
            Öffnen
          </button>
          {offen && (
            <Blatt titel="Teilgruppen" onSchliessen={() => setOffen(false)}>
              <button type="button">Innen</button>
            </Blatt>
          )}
        </>
      );
    };
    render(<Rahmen />);
    const ausloeser = screen.getByRole('button', { name: 'Öffnen' });
    ausloeser.focus();
    fireEvent.click(ausloeser);
    const blatt = screen.getByRole('dialog', { name: 'Teilgruppen' });
    expect(blatt.getAttribute('aria-modal')).toBe('true');
    expect(blatt.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(blatt, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(ausloeser);
  });

  const mitZielen = (onSchliessen = () => {}) =>
    render(
      <>
        <button type="button">Draußen</button>
        <Blatt titel="Phase" onSchliessen={onSchliessen}>
          <button type="button">Erstes</button>
          <details>
            <summary>Zu</summary>
            <button type="button">Im geschlossenen Teil</button>
          </details>
          <details open>
            <summary>Auf</summary>
            <input aria-label="Im offenen Teil" />
          </details>
          <button type="button" hidden>
            Versteckt
          </button>
          <button type="button" disabled>
            Gesperrt
          </button>
          <button type="button">Letztes</button>
        </Blatt>
      </>
    );

  it('nur sichtbare Ziele zählen: nichts aus geschlossenem details außer seiner summary, nichts Verstecktes oder Gesperrtes (W7)', () => {
    mitZielen();
    const blatt = screen.getByRole('dialog', { name: 'Phase' });
    expect(fokusZiele(blatt).map((el) => el.textContent || el.getAttribute('aria-label'))).toEqual(['Schließen', 'Erstes', 'Zu', 'Auf', 'Im offenen Teil', 'Letztes']);
  });

  it('Tab und Umschalt+Tab bleiben im Blatt: von der Überschrift aufs erste bzw. letzte Ziel, am Rand zyklisch (W7)', () => {
    mitZielen();
    const blatt = screen.getByRole('dialog', { name: 'Phase' });
    expect(document.activeElement).toBe(within(blatt).getByRole('heading', { name: 'Phase' }));
    fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: true });
    expect(document.activeElement?.textContent).toBe('Letztes');
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' });
    expect(document.activeElement?.textContent).toBe('Schließen');
    fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: true });
    expect(document.activeElement?.textContent).toBe('Letztes');
    // Mitten im Blatt: das nächste sichtbare Ziel, über den geschlossenen Teil hinweg.
    (screen.getByText('Erstes') as HTMLElement).focus();
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' });
    expect(document.activeElement?.textContent).toBe('Zu');
    fireEvent.keyDown(document.activeElement!, { key: 'Tab' });
    expect(document.activeElement?.textContent).toBe('Auf');
  });

  it('liegt der Fokus außerhalb, holt Tab ihn ins Blatt; Escape wirkt auch dort (W7)', () => {
    const onSchliessen = vi.fn();
    mitZielen(onSchliessen);
    const draussen = screen.getByText('Draußen');
    draussen.focus();
    fireEvent.keyDown(draussen, { key: 'Tab' });
    expect(document.activeElement?.textContent).toBe('Schließen');
    draussen.focus();
    fireEvent.keyDown(draussen, { key: 'Tab', shiftKey: true });
    expect(document.activeElement?.textContent).toBe('Letztes');
    draussen.focus();
    fireEvent.keyDown(draussen, { key: 'Escape' });
    expect(onSchliessen).toHaveBeenCalledTimes(1);
  });

  it('naechstesZiel: vorwärts und rückwärts zyklisch, von außerhalb aufs erste bzw. letzte (W7)', () => {
    const a = document.createElement('button');
    const b = document.createElement('button');
    const c = document.createElement('button');
    expect(naechstesZiel([a, b, c], null, false)).toBe(a);
    expect(naechstesZiel([a, b, c], null, true)).toBe(c);
    expect(naechstesZiel([a, b, c], c, false)).toBe(a);
    expect(naechstesZiel([a, b, c], a, true)).toBe(c);
    expect(naechstesZiel([a, b, c], b, false)).toBe(c);
    expect(naechstesZiel([], a, false)).toBeNull();
  });
});

describe('Größe der Teilgruppe', () => {
  it('jede Teilgruppe hat ein beschriftetes Zahlenfeld; Leeren nimmt die Angabe zurück', () => {
    const onGroupChange = vi.fn();
    render(
      <TeilgruppenEntscheidung
        subgroups={[gruppe('daz', 'DaZ', 4), gruppe('adhs', 'ADHS')]}
        onGroupChange={onGroupChange}
        pruefung={null}
        rows={ROWS}
        subgroupMethods={{}}
        generatedMaterials={[]}
        onTauschUebernehmen={() => {}}
        onTauschZuruecknehmen={() => {}}
        onHilfeUebernehmen={() => {}}
        onHilfeZuruecknehmen={() => {}}
      />
    );
    const felder = screen.getAllByLabelText('Lernende in dieser Teilgruppe') as HTMLInputElement[];
    expect(felder.map((f) => f.value)).toEqual(['4', '']);
    fireEvent.change(felder[1], { target: { value: '2.6' } });
    expect(onGroupChange).toHaveBeenLastCalledWith('adhs', { count: 3 });
    fireEvent.change(felder[0], { target: { value: '' } });
    expect(onGroupChange).toHaveBeenLastCalledWith('daz', { count: undefined });
  });
});
