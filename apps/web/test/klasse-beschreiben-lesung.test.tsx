// @vitest-environment jsdom
/** Seite Binnendifferenzierung: „Klasse beschreiben“ nutzt die Lesung des Stundenlesers wie der Baukasten (31.12.). */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { KlasseBeschreiben } from '../src/components/matrix/KlasseBeschreiben.js';

afterEach(cleanup);

const leer = () => {};
const text = 'Die Kinder lernen nicht alle gleich schnell.';

describe('KlasseBeschreiben mit Lesung', () => {
  it('fragt ohne Lesung nicht nach, wenn die Regeln nichts finden', () => {
    render(<KlasseBeschreiben text={text} onText={leer} gezeigt={null} onAnsehen={leer} onUebernehmen={leer} />);
    expect(screen.queryByRole('group', { name: 'Unterschiede in der Klasse' })).toBeNull();
  });

  it('fragt mit der Lesung des Stundenlesers nach', () => {
    render(<KlasseBeschreiben text={text} onText={leer} gezeigt={null} onAnsehen={leer} onUebernehmen={leer} gelesen={{ unterschied: { 'tempo-langsam': 0.9 } }} />);
    expect(screen.getByRole('group', { name: 'Unterschiede in der Klasse' })).toBeTruthy();
  });
});
