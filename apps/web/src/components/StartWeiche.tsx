import { Navigate, useLocation } from 'react-router-dom';
import { KATALOG_FILTER_SCHLUESSEL, SUCHDATEN_FILTER_SCHLUESSEL } from '../data/katalogFilter.js';
import { PlannerPage } from '../pages/PlannerPage.js';

const FILTER_SCHLUESSEL: readonly string[] = [...KATALOG_FILTER_SCHLUESSEL, ...SUCHDATEN_FILTER_SCHLUESSEL];

/**
 * Startseite `/`: der Baukasten. Ein alter Katalog-Link (`/?text=…`) mit bekannten Filtern leitet einmalig auf
 * `/katalog/methoden` um; Query und Hash bleiben erhalten, unbekannte Schlüssel allein ändern nichts.
 */
export function StartWeiche() {
  const { search, hash } = useLocation();
  const params = new URLSearchParams(search);
  if ([...params.keys()].some((k) => FILTER_SCHLUESSEL.includes(k))) {
    return <Navigate to={{ pathname: '/katalog/methoden', search, hash }} replace />;
  }
  return <PlannerPage />;
}

/** Alte Adresse → neue Adresse; Query und Hash bleiben erhalten. */
export function Weiterleitung({ nach }: { nach: string }) {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: nach, search, hash }} replace />;
}
