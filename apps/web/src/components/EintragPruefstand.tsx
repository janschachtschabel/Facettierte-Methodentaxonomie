import { useId, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { Baustein } from "@fmt/core";
import { useCatalog } from "../data/CatalogContext.js";
import { useMusterDaten } from "../data/musterDaten.js";
import { useMethodenProfil } from "../data/methodenProfil.js";
import {
  eintragPruefstand,
  einzahl,
  type Zaehlung,
} from "../data/eintragPruefstand.js";
import type { Grad } from "../data/belege.js";

const liste = (z: Zaehlung[]) =>
  z.map((x) => `${x.anzahl} ${x.text}`).join(", ");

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
    <section
      className="card methode-pruefstand"
      aria-labelledby={id}
      aria-busy={laedt && !fehler}
    >
      <h2 id={id}>Prüfstand dieses Eintrags</h2>
      <dl>
        <Zeile titel="Redaktionsstatus">
          {p.status === "kuratiert" ? "Redaktionell kuratiert" : "Ersterfassung"}
        </Zeile>
        {a ? (
          <>
            <Zeile titel="Aussagen">
              {einzahl(a.gesamt, "Aussage", "Aussagen")}: {a.aktiv} aktiv,{" "}
              {einzahl(a.vorschlag, "Vorschlag", "Vorschläge")}
            </Zeile>
            <Zeile titel="Prüfstand der Aussagen">{liste(a.jeReview)}</Zeile>
            <Zeile titel="Herkunft der Aussagen">{liste(a.jeHerkunft)}</Zeile>
            <Zeile titel="Wer die Aussagen erstellt hat">
              {liste(a.jeErsteller)}; {a.mitFundstelle === 0 ? "keine mit eigener Fundstelle" : `${a.mitFundstelle} mit eigener Fundstelle`}
            </Zeile>
          </>
        ) : (
          <Zeile titel="Aussagen">
            {laedt && !fehler ? "…" : "gerade nicht verfügbar"}
          </Zeile>
        )}
        <Zeile titel="Evidenz">
          {(() => {
            const text = `${einzahl(p.evidenz.anzahl, "Evidenzaussage", "Evidenzaussagen")}${p.evidenz.besterGrad ? `, höchster Grad ${p.evidenz.besterGrad}` : ""}`;
            return p.evidenz.anzahl > 0 ? (
              <Link
                to={`/katalog/belege?methode=${encodeURIComponent(baustein.kennung)}`}
              >
                {text}
              </Link>
            ) : (
              text
            );
          })()}
        </Zeile>
        <Zeile titel="Quellen">
          {p.quellen.anzahl === 0
            ? "Keine Quellen"
            : `${einzahl(p.quellen.anzahl, "Quelle", "Quellen")}: ${liste(p.quellen.jeTyp)}`}
        </Zeile>
        <Zeile titel="Verwendung">
          {p.verwendung ? (
            p.verwendung.muster.length + p.verwendung.ansaetze.length === 0 ? (
              "Kein Ablaufmuster und kein Ansatz nennt diesen Eintrag."
            ) : (
              <>
                {p.verwendung.muster.length > 0 && (
                  <>
                    Ablaufmuster:{" "}
                    {p.verwendung.muster.map((m, i) => (
                      <span key={m.id}>
                        {i > 0 && ", "}
                        <Link to={`/katalog/ablaufmuster/${m.id}`}>
                          {m.label}
                        </Link>
                      </span>
                    ))}
                  </>
                )}
                {p.verwendung.muster.length > 0 &&
                  p.verwendung.ansaetze.length > 0 &&
                  ". "}
                {p.verwendung.ansaetze.length > 0 && (
                  <>
                    Ansätze:{" "}
                    {p.verwendung.ansaetze.map((x, i) => (
                      <span key={x.id}>
                        {i > 0 && ", "}
                        <Link to={`/katalog/ansaetze/${x.id}`}>{x.name}</Link>
                      </span>
                    ))}
                  </>
                )}
              </>
            )
          ) : musterFehler ? (
            "gerade nicht verfügbar"
          ) : (
            "…"
          )}
        </Zeile>
      </dl>
      <p className="muted">
        Keine dieser Stufen ist eine unabhängige fachliche Prüfung.
      </p>
    </section>
  );
}
