import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { StationId } from '../components/baukasten/Schrittleiste.js';

/**
 * Stand des Baukastens für die Seitenleiste: Station, Zustand und offene Punkte je Schritt. Der Baukasten meldet ihn,
 * solange er offen ist, und beim Verlassen `null`.
 */
export type StationsZustand = 'erledigt' | 'aktuell' | 'offen' | 'gesperrt';

export interface BaukastenStand {
  stationen: { id: StationId; label: string; sub: string; zustand: StationsZustand; offen: number; grund?: string }[];
  aktuell: StationId;
  naechster?: { label: string; sub: string };
  zuStation(id: StationId): void;
  zuOffenemPunkt(): void;
}

export interface BaukastenStandWert {
  stand: BaukastenStand | null;
  melden(s: BaukastenStand | null): void;
}

export const BaukastenStandContext = createContext<BaukastenStandWert>({ stand: null, melden: () => {} });

export function BaukastenStandProvider({ children }: { children: React.ReactNode }) {
  const [stand, melden] = useState<BaukastenStand | null>(null);
  const wert = useMemo<BaukastenStandWert>(() => ({ stand, melden }), [stand]);
  return <BaukastenStandContext.Provider value={wert}>{children}</BaukastenStandContext.Provider>;
}

export function useBaukastenStand(): BaukastenStandWert {
  return useContext(BaukastenStandContext);
}

/**
 * Meldet den Stand des Baukastens an die Seitenleiste und beim Verlassen `null`. Gemeldet wird nur, wenn sich Stationen,
 * aktueller Schritt oder Hinweis wirklich ändern; die Sprünge bleiben stabil und rufen immer die jüngste Fassung auf.
 */
export function StandMelden(p: BaukastenStand): null {
  const { melden } = useBaukastenStand();
  const wege = useRef({ zuStation: p.zuStation, zuOffenemPunkt: p.zuOffenemPunkt });
  useLayoutEffect(() => {
    wege.current = { zuStation: p.zuStation, zuOffenemPunkt: p.zuOffenemPunkt };
  });
  const schluessel = JSON.stringify({ stationen: p.stationen, aktuell: p.aktuell, naechster: p.naechster });
  const stand = useMemo<BaukastenStand>(
    () => ({
      ...(JSON.parse(schluessel) as Pick<BaukastenStand, 'stationen' | 'aktuell' | 'naechster'>),
      zuStation: (id) => wege.current.zuStation(id),
      zuOffenemPunkt: () => wege.current.zuOffenemPunkt()
    }),
    [schluessel]
  );
  useEffect(() => melden(stand), [stand, melden]);
  useEffect(() => () => melden(null), [melden]);
  return null;
}
