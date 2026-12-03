import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DifferentiationMatrixPanel } from '../src/components/DifferentiationMatrixPanel.js';

/** Musterszenarien 2026-12-03: Anzahl, Lesen, Schreiben und Bewegung je Teilgruppe direkt im Schritt Teilgruppen. */
describe('Einstellungen je Teilgruppe', () => {
  const groups = [
    { id: 'regel', label: 'Regelgruppe', profile: '', focus: 'regel', active: true, count: 20 },
    { id: 'daz', label: 'DaZ & Sprachsensibel', profile: '', focus: 'sprachsensibel', active: true, count: 5, matrixValues: { sprachkompetenz: 'sprachkompetenz-gering' } }
  ] as never[];

  function zeige(onGroupsChange = vi.fn()) {
    render(
      <MemoryRouter>
      <DifferentiationMatrixPanel
        groups={groups}
        onGroupsChange={onGroupsChange}
        scenarioRows={[]}
        allBlocks={[]}
        subgroupMethods={{}}
        onSubgroupMethodChange={() => {}}
        aiDiffByStep={{}}
        onAiDiffChange={() => {}}
        onEditDiffMeasure={() => {}}
        onRunAiDifferentiate={() => {}}
        busyDiff={false}
        diffError={null}
        llmAvailable={false}
        totalClassSize={25}
      />
      </MemoryRouter>
    );
    return onGroupsChange;
  }

  it('Häkchen setzen ohneSchrift und ohneBewegung der Gruppe', () => {
    const fn = zeige();
    const liste = screen.getByRole('list', { name: 'Einstellungen je Teilgruppe' });
    expect(liste.textContent).toContain('DaZ & Sprachsensibel');
    expect(liste.textContent).not.toContain('Regelgruppe');
    fireEvent.click(screen.getByRole('checkbox', { name: /liest noch nicht/ }));
    expect((fn.mock.calls.at(-1)![0] as Array<{ id: string; ohneSchrift?: string[] }>).find((g) => g.id === 'daz')!.ohneSchrift).toEqual(['lesen']);
    fireEvent.click(screen.getByRole('checkbox', { name: /nicht frei bewegen/ }));
    expect((fn.mock.calls.at(-1)![0] as Array<{ id: string; ohneBewegung?: boolean }>).find((g) => g.id === 'daz')!.ohneBewegung).toBe(true);
    expect(screen.getByRole('spinbutton', { name: 'Anzahl DaZ & Sprachsensibel' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Merkmale anpassen' })).toBeTruthy();
  });
});
