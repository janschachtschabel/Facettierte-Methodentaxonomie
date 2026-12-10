import React, { createContext, useContext, useMemo, useState } from 'react';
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
