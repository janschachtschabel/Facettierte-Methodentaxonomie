import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { WFelderUebersicht } from '../src/components/profil/WFelderUebersicht.js';
import { PROFILE } from './suchkern-hilfe.js';

afterEach(cleanup);

describe('W-Felder-Übersicht', () => {
  it('ein W-Feld ohne Facetten sagt, dass die Anfrage und der Plan es beschreiben', () => {
    const leer = { ...PROFILE.wFelder[0], id: 'w_ohne_facetten', name: 'Leeres Feld' };
    const buendel = { ...PROFILE, wFelder: [...PROFILE.wFelder, leer] };
    render(<WFelderUebersicht buendel={buendel} ausgewaehlt={leer.id} onWaehle={() => {}} />);
    expect(screen.getByText(/Zu diesem W-Feld beschreibt das Methodenprofil nichts; es wird in der Anfrage und im Plan beschrieben\./)).toBeTruthy();
    expect(screen.queryByRole('list', { name: /Facetten im W-Feld/ })).toBeNull();
  });
});
