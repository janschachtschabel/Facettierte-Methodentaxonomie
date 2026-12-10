import { useId, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Baustein } from '@fmt/core';
import { useCatalog } from '../data/CatalogContext.js';
import { useMusterDaten } from '../data/musterDaten.js';
import { useMethodenProfil } from '../data/methodenProfil.js';
import { eintragPruefstand, type Zaehlung } from '../data/eintragPruefstand.js';
import type { Grad } from '../data/belege.js';

const liste = (z: Zaehlung[]) => z.map((x) => `${x.anzahl} ${x.text}`).join(', ');

function Zeile({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <div>
      <dt>{titel}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Prüfstand eines Eintrags: Zahlen aus dem Profil, dem Baustein und den Ablaufmustern. Keine Stufe ist eine fachliche Prüfung. */
export function EintragPruefstandKarte({ baustein }: { baustein: Baustein }) {
  const id = useId();
  const { search } = useCatalog();
  const { profil, laedt, fehler } = useMethodenProfil(baustein.kennung);
  const { daten: muster, fehler: musterFehler } = useMusterDaten();
  const besterGrad = (search?.bestGrade(baustein) ?? null) as Grad | null;
  const p = eintragPruefstand({ baustein, besterGrad, profil, muster });
  const a = p.aussagen;

  return (
    <section className="card methode-pruefstand" aria-labelledby={id} style={{ marginTop: 28, padding: 16 }}>
      <h2 id={id}>Prüfstand dieses Eintrags</h2>
      <dl>
        <Zeile titel="Redaktionsstatus">{p.status === 'kuratiert' ? 'Kuratiert' : 'Ersterfassung'}</Zeile>
        {a ? (
          <>
            <Zeile titel="Aussagen">
              {a.gesamt} Aussagen: {a.aktiv} aktiv, {a.vorschlag} Vorschläge
            </Zeile>
            <Zeile titel="Prüfstand der Aussagen">{liste(a.jeReview)}</Zeile>
            <Zeile titel="Herkunft der Aussagen">{liste(a.jeHerkunft)}</Zeile>
          </>
        ) : (
          <Zeile titel="Aussagen">{laedt && !fehler ? '…' : 'Aussagen: gerade nicht verfügbar'}</Zeile>
        )}
        <Zeile titel="Evidenz">
          <Link to={`/katalog/belege?text=${encodeURIComponent(baustein.name)}`}>
            {p.evidenz.anzahl} Evidenzaussagen{p.evidenz.besterGrad ? `, bester Grad ${p.evidenz.besterGrad}` : ''}
          </Link>
        </Zeile>
        <Zeile titel="Quellen">
          {p.quellen.anzahl === 0 ? 'Keine Quellen' : `${p.quellen.anzahl} Quellen: ${liste(p.quellen.jeTyp)}`}
        </Zeile>
        <Zeile titel="Verwendung">
          {p.verwendung ? (
            p.verwendung.muster.length + p.verwendung.ansaetze.length === 0 ? (
              'Kein Ablaufmuster und kein Ansatz nennt diesen Eintrag.'
            ) : (
              <>
                {p.verwendung.muster.length > 0 && (
                  <>
                    Ablaufmuster:{' '}
                    {p.verwendung.muster.map((m, i) => (
                      <span key={m.id}>
                        {i > 0 && ', '}
                        <Link to={`/katalog/ablaufmuster/${m.id}`}>{m.label}</Link>
                      </span>
                    ))}
                  </>
                )}
                {p.verwendung.muster.length > 0 && p.verwendung.ansaetze.length > 0 && '. '}
                {p.verwendung.ansaetze.length > 0 && <>Ansätze: {p.verwendung.ansaetze.map((x) => x.name).join(', ')}</>}
              </>
            )
          ) : musterFehler ? (
            'gerade nicht verfügbar'
          ) : (
            '…'
          )}
        </Zeile>
      </dl>
      <p className="muted" style={{ marginBottom: 0 }}>
        Keine dieser Stufen ist eine unabhängige fachliche Prüfung.
      </p>
    </section>
  );
}
