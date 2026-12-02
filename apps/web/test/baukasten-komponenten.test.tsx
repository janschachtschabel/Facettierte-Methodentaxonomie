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
import { Vorschau } from '../src/components/baukasten/Vorschau.js';
import { Blatt } from '../src/components/baukasten/Blatt.js';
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

  it('Schalter je Spur (role="switch") und Anzahl der Lernenden mit sichtbarem Label', () => {
    const onSchalten = vi.fn();
    const onAnzahl = vi.fn();
    const eintrag: SpurEintrag = { gruppe: gruppe('adhs', 'ADHS'), spur: null };
    zeitleiste({ spuren: [eintrag], onSchalten, onAnzahl });
    const schalter = screen.getByRole('switch', { name: 'Spur ADHS einschalten' });
    expect(schalter.getAttribute('aria-checked')).toBe('false');
    expect(screen.getByText('Ausgeschaltet: die Gruppe arbeitet wie alle.')).toBeTruthy();
    fireEvent.click(schalter);
    expect(onSchalten).toHaveBeenCalledWith('adhs', true);
    fireEvent.change(screen.getByLabelText('Lernende'), { target: { value: '3' } });
    expect(onAnzahl).toHaveBeenLastCalledWith('adhs', 3);
    cleanup();
    zeitleiste({ spuren: [{ gruppe: gruppe('adhs', 'ADHS', 3), spur: null }], onAnzahl });
    const anzahl = screen.getByLabelText('Lernende') as HTMLInputElement;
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
    const fns = seitenleiste({ gruppen: [{ gruppe: g, zelle }] });
    fireEvent.click(screen.getByRole('button', { name: 'Hilfe: Wortliste für DaZ übernehmen' }));
    expect(fns.onUebernehmen).toHaveBeenCalledWith(zelle, g);
    fireEvent.click(screen.getByRole('button', { name: 'Hilfe: Wortliste für DaZ nicht übernehmen' }));
    expect(fns.onNichtUebernehmen).toHaveBeenCalledWith(zelle, g);
    cleanup();
    seitenleiste({ gruppen: [{ gruppe: g, zelle: { ...zelle, status: 'uebernommen' } }] });
    expect(screen.getByRole('button', { name: 'Entscheidung zu Hilfe: Wortliste für DaZ zurücknehmen' })).toBeTruthy();
    // Die Hilfe steht genau einmal in der Seitenleiste.
    expect(screen.getAllByText(/Hilfe: Wortliste/)).toHaveLength(1);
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
    expect(screen.getAllByRole('listitem', { name: /^Zusammenstellung \d$/ })).toHaveLength(3);
    const erste = screen.getByRole('listitem', { name: 'Zusammenstellung 1' });
    expect(within(erste).getByRole('list', { name: 'Unterschiede zum aktuellen Ablauf' }).textContent).toContain('Phase 2: C statt B');
    expect(screen.queryByText(/ersetzt deinen bearbeiteten Ablauf/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Zusammenstellung 2 übernehmen' }));
    expect(onUebernehmen).toHaveBeenCalledWith(liste[1]);
  });

  it('warnt, wenn Übernehmen eigene Arbeit verwirft; ohne weitere Zusammenstellung ein Satz', () => {
    render(<Alternativen aktuell={arr([['a', 10]])} liste={[]} name={(k) => k} verwirft onUebernehmen={() => {}} onSchliessen={() => {}} />);
    expect(screen.getByText(/ersetzt deinen bearbeiteten Ablauf samt Teilgruppen-Anpassungen/)).toBeTruthy();
    expect(screen.getByText(/keine weitere gleichwertige Zusammenstellung/)).toBeTruthy();
  });
});

describe('Vorschau', () => {
  it('Verlaufsplan mit Zeit, Methode und Rollen; Teilgruppen als Randzeile; genau ein Hauptknopf; Kurz und Voll drucken', () => {
    const onKurz = vi.fn();
    const onVoll = vi.fn();
    const { container } = render(
      <Vorschau
        titel="Mathe"
        rows={ROWS}
        spalten={{ lehrende: 'Tätigkeit der Lehrkraft', lernende: 'Tätigkeit der Lernenden' }}
        gruppenZeilen={(k) => (k === 'step-2' ? [{ gruppe: 'DaZ', text: 'Hilfe: Wortliste' }] : [])}
        onKurz={onKurz}
        onVoll={onVoll}
        material={null}
      />
    );
    const zeilen = within(screen.getByRole('table')).getAllByRole('row');
    expect(zeilen).toHaveLength(4);
    expect(zeilen[2].textContent).toContain('10–40 min');
    expect(zeilen[2].textContent).toContain('DaZ: Hilfe: Wortliste');
    expect(zeilen[2].textContent).toContain('Lehrkraft in step-2');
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
