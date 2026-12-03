import type { fmt3 } from '@fmt/core';
import { bestandZahlen } from './fmt3Ansicht.js';
import { InfoKnopf } from '../InfoKnopf.js';
import '../../styles/fmt3-anzeige.css';

const zahl = (n: number) => n.toLocaleString('de-DE');

/** Erklärt die Marke „Ungeprüfte Katalogangaben“ in einem Satz (Info-Knopf). */
export const UNGEPRUEFT_INFO =
  'Die Merkmale und Aussagen im Katalog sind fachlich noch nicht geprüft; lies sie als Beschreibung der Methoden, nicht als Zusage.';

/** Schlanke Zeile „Stand der Datenbank 3.0“: Methoden, Aussagen und die Marke der ungeprüften Angaben; Zahlen aus den Daten. */
export function Fmt3Bestand({ data }: { data: fmt3.Fmt3Bundle }) {
  const z = bestandZahlen(data.methoden);
  const marke = data.uiTexte.datengrundlage['ungeprüft'];
  return (
    <section className="fmt3-bestand" aria-label="Stand der Datenbank 3.0" data-fmt3-bereich>
      <h2>Stand der Datenbank 3.0:</h2>
      <span className="fmt3-zahl">
        <strong>{zahl(z.methoden)}</strong> Methoden
      </span>
      <span className="fmt3-zahl">
        <strong>{zahl(z.aussagen)}</strong> Aussagen
      </span>
      <span className="fmt3-bestand-marke">
        <span className="fmt3-ungeprueft">
          <strong>{marke}</strong>
        </span>
        <InfoKnopf thema={marke}>{UNGEPRUEFT_INFO}</InfoKnopf>
      </span>
    </section>
  );
}
