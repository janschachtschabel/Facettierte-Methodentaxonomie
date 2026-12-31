import { APP_NAME } from '../appName.js';
import { useEffect, useState } from 'react';

interface Antwort {
  teile: [string, string];
  telefon?: string[];
  anschrift?: string[][];
}

/** Anschrift (Zeilen aus Teilen), E-Mail und Telefon des Impressums. */
export interface Kontakt {
  email: string;
  telefon: string[];
  anschrift: string[][];
}

/**
 * Angaben des Impressums. Sie stehen weder im Quelltext der Seite noch im Skriptbündel: Die Seite holt sie in Teilen vom
 * Server, wenn sie geöffnet wird, und setzt sie erst im Browser zusammen. So finden einfache Adresssammler sie nicht.
 * undefined = lädt, null = Server nicht erreichbar.
 */
export function useKontakt() {
  const [kontakt, setKontakt] = useState<Kontakt | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    fetch('/api/contact/address')
      .then((res) => (res.ok ? (res.json() as Promise<Antwort>) : Promise.reject(new Error())))
      .then((data) => {
        if (!alive) return;
        setKontakt({ email: data.teile.join('@'), telefon: data.telefon ?? [], anschrift: data.anschrift ?? [] });
      })
      .catch(() => alive && setKontakt(null));
    return () => {
      alive = false;
    };
  }, []);
  return kontakt;
}

/** Nur die E-Mail-Adresse (Kontaktformular, Datenschutz). */
export function useContactAddress() {
  const kontakt = useKontakt();
  return { address: kontakt === undefined ? undefined : kontakt?.email ?? null, kontakt };
}

const LAEDT = <span className="muted">wird geladen …</span>;
const FEHLT = <span className="muted">konnte gerade nicht geladen werden; bitte lade die Seite neu</span>;

/** Teile mit Leerzeichen, jedes in einem eigenen Element: im Bild ein Text, im Quelltext keine zusammenhängende Angabe. */
function Teile({ teile }: { teile: string[] }) {
  return (
    <>
      {teile.map((t, i) => (
        <span key={i}>
          {i > 0 ? ' ' : ''}
          {t}
        </span>
      ))}
    </>
  );
}

/** E-Mail als Text, ohne mailto-Link. */
export function EmailAddress({ address }: { address: string | null | undefined }) {
  if (address === undefined) return LAEDT;
  if (address === null) return FEHLT;
  const [local, domain] = address.split('@');
  return (
    <span>
      {local}
      <span>@</span>
      {domain}
    </span>
  );
}

/** Telefon als Text, ohne tel-Link. */
export function Telefon({ kontakt }: { kontakt: Kontakt | null | undefined }) {
  if (kontakt === undefined) return LAEDT;
  if (!kontakt?.telefon.length) return FEHLT;
  return <Teile teile={kontakt.telefon} />;
}

/** Anschrift Zeile für Zeile; `einzeilig` mit Kommas (Datenschutz). */
export function Anschrift({ kontakt, einzeilig }: { kontakt: Kontakt | null | undefined; einzeilig?: boolean }) {
  if (kontakt === undefined) return LAEDT;
  if (!kontakt?.anschrift.length) return FEHLT;
  return (
    <>
      {kontakt.anschrift.map((zeile, i) => (
        <span key={i}>
          {i > 0 ? einzeilig ? ', ' : <br /> : null}
          <Teile teile={zeile} />
        </span>
      ))}
    </>
  );
}

export function usePageTitle(title: string) {
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} · ${APP_NAME}`;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
