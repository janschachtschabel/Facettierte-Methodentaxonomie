/**
 * Prüfung für die gewählte Methode in der Seitenleiste (Paket 7): Zusageklasse mit ihrer Erklärung,
 * offene Punkte, eine Zusagegrenze in einem Satz; alles Weitere aufklappbar. Texte wörtlich aus ui_texte. Der Platz ist
 * reserviert, damit nichts springt, wenn die Prüfung nachlädt.
 */
import type { ReactNode } from 'react';
import { useSuchdaten } from '../../data/SuchdatenContext.js';
import { EintragKarte, zusagegrenzen } from '../suchkern/Baukasten3.js';
import { eintragTexte, methodeVon, type SucheZustand } from '../suchkern/baukastenSuche.js';
import { FELD, SPRUNGZIEL, type SuchkernAbbildung } from '../../planner/suchkernEingabe.js';
import { KlassenMarke } from './KlassenMarke.js';

export function MethodenPruefung3({
  zustand,
  kennung,
  abbildung,
  onSprung,
  lernhandlungWahl
}: {
  zustand: SucheZustand;
  kennung: string;
  abbildung: SuchkernAbbildung;
  onSprung: (feld: string) => void;
  /** Auswahl der Lernhandlung an Ort und Stelle; ohne sie führt ein Verweis zum Feld in Schritt 1. */
  lernhandlungWahl?: ReactNode;
}) {
  const { suchkern: b, methode } = useSuchdaten();
  if (!b) return null;
  const ui = b.uiTexte;
  const angabeText = (kategorie: string) => abbildung.uebertragen.find((u) => u.kategorie === kategorie)?.klartext;
  let inhalt;
  if (zustand.art === 'liste') {
    const e = zustand.antwort.liste.find((x) => methodeVon(x.variant_id) === kennung);
    if (!e) {
      inhalt = <p>Nicht in der Methodensuche: Für diese Methode gibt es keine operative Variante im Katalog.</p>;
    } else {
      const k = ui.klassen[e.klasse];
      const verletzt = zustand.antwort.vorlaeufig_verletzt?.[e.variant_id] ?? [];
      const t = eintragTexte(e, ui, angabeText, verletzt);
      inhalt = (
        <>
          <p>
            <KlassenMarke klasse={e.klasse} label={k?.label ?? e.klasse} />
          </p>
          <p className="bk-klein muted" style={{ marginTop: 'var(--s2)' }}>
            {k?.erklaerung}
          </p>
          {t.vorlaeufigNamen.length > 0 && (
            <p className="bk-klein bk-vorlaeufig-verletzt" style={{ marginTop: 'var(--s3)' }}>
              <strong>Vorläufig nicht erfüllt</strong> (Katalogangaben ungeprüft): {t.vorlaeufigNamen.join(', ')}
            </p>
          )}
          {t.offen.length > 0 && (
            <div style={{ marginTop: 'var(--s3)' }}>
              <strong className="bk-klein">Offene Punkte</strong>
              <ul className="bk-klein" style={{ margin: 'var(--s1) 0 0', paddingLeft: '1.2em' }}>
                {t.offen.slice(0, 3).map((o) => (
                  <li key={o.text}>
                    {o.text}{' '}
                    {o.merkmal && SPRUNGZIEL[o.merkmal] ? (
                      <button type="button" className="bk-link bk-klein" onClick={() => onSprung(SPRUNGZIEL[o.merkmal!]!)}>
                        Angeben
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
              {t.offen.length > 3 && <p className="bk-klein muted">Dazu {t.offen.length - 3 === 1 ? "1 weiterer offener Punkt" : `${t.offen.length - 3} weitere offene Punkte`} (unten aufklappbar).</p>}
            </div>
          )}
          <p className="bk-klein" style={{ marginTop: 'var(--s3)' }}>
            {zusagegrenzen(ui).lernwirksamkeit}
          </p>
          <details className="bk-auf" style={{ marginTop: 'var(--s2)' }}>
            <summary>Alle Angaben der Prüfung</summary>
            <EintragKarte e={e} ui={ui} name={(x) => methode(x)?.name ?? x} angabeText={angabeText} onSprung={onSprung} offen verletzt={verletzt} />
          </details>
        </>
      );
    }
  } else if (zustand.art === 'leer' || zustand.art === 'rueckfrage') {
    inhalt = (
      <>
        <p>Ohne Prüfung: Die Lernhandlung des Vorhabens fehlt.</p>
        {lernhandlungWahl ?? (
          <button type="button" className="bk-link bk-klein" onClick={() => onSprung(FELD.handlung)}>
            Lernhandlung angeben
          </button>
        )}
      </>
    );
  } else if (zustand.art === 'fehler' || zustand.art === 'eingabefehler') {
    inhalt = <p>Die Methodensuche ist gerade nicht erreichbar; die Methode bleibt ungeprüft.</p>;
  } else {
    inhalt = <p role="status">Die Methodensuche prüft deine Angaben …</p>;
  }
  return (
    <div className="bk-pruefplatz" data-suchkern-bereich="methode">
      {inhalt}
    </div>
  );
}
