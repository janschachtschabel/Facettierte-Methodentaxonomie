import type { suchkern } from '@fmt/core';
import { bestandZahlen } from './suchkernAnsicht.js';
import { InfoKnopf } from '../InfoKnopf.js';
import '../../styles/suchkern-anzeige.css';

const zahl = (n: number) => n.toLocaleString('de-DE');

/** Erklärt die Marke „Ungeprüfte Katalogangaben“ in einem Satz (Info-Knopf). */
export const UNGEPRUEFT_INFO =
  'Die Merkmale und Aussagen im Katalog sind fachlich noch nicht geprüft; lies sie als Beschreibung der Methoden, nicht als Zusage.';

/** Schlanke Zeile „Stand des Katalogs“: Methoden, Aussagen und die Marke der ungeprüften Angaben; Zahlen aus den Daten. */
export function SuchkernBestand({ data }: { data: suchkern.SuchkernBundle }) {
  const z = bestandZahlen(data.methoden);
  const marke = data.uiTexte.datengrundlage['ungeprüft'];
  return (
    <section className="suchkern-bestand" aria-label="Stand des Katalogs" data-suchkern-bereich>
      <h2>Stand des Katalogs:</h2>
      <span className="suchkern-zahl">
        <strong>{zahl(z.methoden)}</strong> Methoden
      </span>
      <span className="suchkern-zahl">
        <strong>{zahl(z.aussagen)}</strong> Aussagen
      </span>
      <span className="suchkern-bestand-marke">
        <span className="suchkern-ungeprueft">
          <strong>{marke}</strong>
        </span>
        <InfoKnopf thema={marke}>{UNGEPRUEFT_INFO}</InfoKnopf>
      </span>
    </section>
  );
}

/** Derselbe Stand als ein Satz für die Info-Karte im Kopf des Katalogs. */
export function SuchkernBestandSatz({ data }: { data: suchkern.SuchkernBundle }) {
  const z = bestandZahlen(data.methoden);
  return (
    <p data-suchkern-bereich>
      Stand des Katalogs: {zahl(z.methoden)} Methoden, {zahl(z.aussagen)} Aussagen. {UNGEPRUEFT_INFO}
    </p>
  );
}
