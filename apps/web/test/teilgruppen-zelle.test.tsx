import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TeilgruppenBahnen } from '../src/components/baukasten/TeilgruppenBahnen.js';

const gruppe = { id: 'g1', label: 'DaZ', size: 5 } as never;
const haupt = [{ key: 's1', nr: 1, name: 'Kugellager', minuten: 9 }] as never;
const zelle = (status: 'offen' | 'uebernommen' | 'abgelehnt') => ({
  stepKey: 's1',
  art: 'hilfe' as const,
  text: 'Hilfe: sprachliches Gerüst',
  status,
  antwort: { grund: 'Sprachkompetenz gering: Hilfe in derselben Methode' }
});

function zeige(status: 'offen' | 'uebernommen' | 'abgelehnt', rows: never[] = []) {
  const fn = { onUebernehmen: vi.fn(), onAblehnen: vi.fn(), onZuruecknehmen: vi.fn(), onMethode: vi.fn() };
  const z = zelle(status);
  render(
    <TeilgruppenBahnen
      haupt={haupt}
      rows={rows}
      bahnen={[{ gruppe, spur: { groupId: 'g1', geprueft: true, zellen: [z], alle: [z], abweichungen: 1, offen: status === 'offen' ? 1 : 0 } as never }]}
      subgroupMethods={{}}
      veraltet={false}
      allBlocks={[]}
      methodName={(k) => k}
      onPruefen={() => {}}
      onProfil={() => {}}
      {...fn}
    />
  );
  return fn;
}

describe('Teilgruppen-Zelle: Vorschlag annehmen oder andere Methode wählen', () => {
  it('offener Vorschlag: „Vorschlag annehmen“ ist die erste Aktion, mit Begründung; die Liste nennt nur andere Methoden', () => {
    const fn = zeige('offen');
    expect(screen.getByText(/Sprachkompetenz gering/).textContent).toContain('Warum:');
    const knopf = screen.getByRole('button', { name: 'Vorschlag für DaZ in Phase 1 annehmen' });
    const liste = screen.getByRole('combobox', { name: 'Andere Methode für DaZ in Phase 1' }) as HTMLSelectElement;
    expect(knopf.compareDocumentPosition(liste) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(liste.value).toBe('');
    expect(liste.options[0].textContent).toBe('Andere Methode wählen …');
    expect([...liste.options].map((o) => o.textContent).join('|')).not.toMatch(/Noch offen|übernehmen/);
    fireEvent.click(knopf);
    expect(fn.onUebernehmen).toHaveBeenCalledTimes(1);
  });

  it('„Nicht nötig: wie alle“ lehnt ab; ein angenommener Vorschlag lässt sich zurücknehmen', () => {
    const fn = zeige('offen');
    fireEvent.click(screen.getByRole('button', { name: /nicht annehmen: wie alle/ }));
    expect(fn.onAblehnen).toHaveBeenCalledTimes(1);
  });

  it('angenommen: Stand sichtbar, zurücknehmen möglich', () => {
    const fn = zeige('uebernommen');
    expect(screen.getByText('✓ Angenommen')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /annehmen$/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'zurücknehmen' }));
    expect(fn.onZuruecknehmen).toHaveBeenCalledTimes(1);
  });

  it('eine Hilfe sagt im Info-Knopf, dass sie allgemein und nicht für die Methode ausgearbeitet ist (Jan, 2026-12-03)', () => {
    zeige('offen', [{ key: 's1', methodName: 'Kugellager', methodId: 'kugellager' }] as never[]);
    expect(screen.getByText(/allgemein/, { selector: '.bk-bahn-kopf *' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Info: Allgemeine Hilfe' }));
    const text = screen.getByText(/nicht für „Kugellager“ ausgearbeitet/).textContent ?? '';
    expect(text).toMatch(/in jeder Methode gleich/);
    expect(text).toMatch(/andere Methode/);
  });
});

describe('Hilfe als Material', () => {
  it('nennt die Grenze: allgemein, an die Methode anpassen', async () => {
    const { hilfeAlsMaterial } = await import('../src/planner/differentiationFlow.js');
    const m = hilfeAlsMaterial({ stepKey: 's1', groupId: 'g1', groupLabel: 'DaZ', antwort: 'hilfe', grund: 'Sprachkompetenz gering', hilfen: [{ id: 'h', name: 'Satzanfänge', abbau: 'später' }], alternativen: [] } as never, 'Kugellager');
    expect(m.content).toMatch(/Allgemeine Hilfe/);
    expect(m.content).toMatch(/an die Methode anpassen/);
  });
});
