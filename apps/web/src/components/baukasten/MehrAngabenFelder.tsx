/**
 * Felder von „Mehr Angaben (freiwillig)“ in Schritt 1 (Paket 7 aus der Seite gelöst): didaktischer Rahmen, Lerngruppe,
 * Rahmen der Methodenwahl, Nachweis und Entwurf, Begleitziele. Die Felder halten keinen eigenen Zustand; jede Änderung
 * geht über `aendern` an die Seite, die sie wie bisher in Anfrage und Kontext schreibt.
 */
import { InfoKnopf } from '../InfoKnopf.js';
import { LERNMERKMAL_FELDER, LERNMERKMAL_TITEL, STUNDENMERKMAL_FELDER, STUNDENMERKMAL_TITEL } from '../../planner/mehrAngaben.js';
import type { ReactNode } from 'react';
import type { MehrAngaben } from '../../planner/mehrAngaben.js';
import { SCHRIFT_ORDER } from '../../planner/rahmen.js';

type Code = { code: string; label: string };
type Wert = { id: string; label: string };
export type KontextFeld = 'bildungsstufe' | 'vorwissen' | 'sprachniveau' | 'komplexitaet';

export interface MehrAngabenWerte {
  fach: string;
  thema: string;
  mehr: MehrAngaben;
  /** Wert der Auswahl „Funktionskette / Zieltyp“ (auch der freie Ablauf). */
  kette: string;
  reichweite: string;
  lernziele: string;
  problemstellung: string;
  gruppeSize: string;
  lehrkraefteInfo: string;
  maxTechnik: string;
  termine: string;
  raumzeitFilter: string;
  ohneInternet: boolean;
  ohneKI: boolean;
  ohneSchrift: string[];
  begleitziele: string[];
}

export interface MehrAngabenAendern {
  fach: (v: string) => void;
  thema: (v: string) => void;
  kontext: (feld: KontextFeld, v: string | undefined) => void;
  zeit: (min: number | undefined) => void;
  kette: (v: string) => void;
  reichweite: (v: string) => void;
  lernziele: (v: string) => void;
  problemstellung: (v: string) => void;
  gruppeSize: (v: string) => void;
  lehrkraefteInfo: (v: string) => void;
  mehr: <K extends keyof MehrAngaben>(key: K, wert: MehrAngaben[K] | undefined) => void;
  maxTechnik: (v: string) => void;
  termine: (v: string) => void;
  raumzeit: (v: string) => void;
  ohneInternet: (an: boolean) => void;
  ohneKI: (an: boolean) => void;
  ohneSchrift: (was: string, an: boolean) => void;
  begleitziel: (id: string, an: boolean) => void;
}

const Feld = ({ titel, children }: { titel: string; children: ReactNode }) => (
  <label className="bk-angabe-feld">
    {titel}
    {children}
  </label>
);

const Ankreuzen = ({ checked, onChange, children, id }: { checked: boolean; onChange: (an: boolean) => void; children: ReactNode; id?: string }) => (
  <label className="bk-angabe-kreuz">
    <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    {children}
  </label>
);

export function MehrAngabenFelder({
  werte: w,
  aendern: a,
  werteVon,
  valuesOf,
  ketten,
  freierAblauf,
  felder
}: {
  werte: MehrAngabenWerte;
  aendern: MehrAngabenAendern;
  werteVon: (feld: string) => Code[];
  valuesOf: (dim: string) => Wert[];
  ketten: Array<{ id: string; label: string }>;
  /** Wert der Option „Freier Ablauf (ohne Kette)“. */
  freierAblauf: string;
  /** Ids der Felder, auf die Rückfragen springen. */
  felder: { sprachniveau: string; zeit: string; klassengroesse: string; lehrende: string; termine: string; ki: string };
}) {
  const codeAuswahl = (feld: string, wert: string | undefined, onChange: (v: string | undefined) => void, leer = 'nicht angegeben', id?: string) => (
    <select id={id} value={wert || ''} onChange={(e) => onChange(e.target.value || undefined)}>
      <option value="">{leer}</option>
      {werteVon(feld).map((x) => (
        <option key={x.code} value={x.code}>
          {x.label}
        </option>
      ))}
    </select>
  );
  const wertAuswahl = (dim: string, wert: string, onChange: (v: string) => void) => (
    <select value={wert} onChange={(e) => onChange(e.target.value)}>
      <option value="">beliebig</option>
      {valuesOf(dim).map((x) => (
        <option key={x.id} value={x.id}>
          {x.label}
        </option>
      ))}
    </select>
  );
  const kontext = (feld: KontextFeld, id?: string) => codeAuswahl(feld, w.mehr[feld], (v) => a.kontext(feld, v), 'nicht angegeben', id);

  return (
    <div className="bk-angaben">
      <div>
        <strong className="bk-angabe-titel">1. Didaktischer Rahmen &amp; Ziele</strong>
        <div className="bk-angabe-raster">
          <Feld titel="Fach">
            <input type="text" value={w.fach} onChange={(e) => a.fach(e.target.value)} placeholder="z. B. Mathematik, Physik, Deutsch" />
          </Feld>
          <Feld titel="Thema">
            <input type="text" value={w.thema} onChange={(e) => a.thema(e.target.value)} placeholder="z. B. Bruchrechnen, Dichte" />
          </Feld>
          <Feld titel="Bildungsstufe">{kontext('bildungsstufe')}</Feld>
          <Feld titel="Vorwissen">{kontext('vorwissen')}</Feld>
          <Feld titel="Sprachniveau">{kontext('sprachniveau', felder.sprachniveau)}</Feld>
          <Feld titel="Komplexität des Inhalts">{kontext('komplexitaet')}</Feld>
          <Feld titel="Zeitbudget (Min.)">
            <input
              id={felder.zeit}
              type="number"
              min={0}
              placeholder="nicht angegeben"
              value={w.mehr.zeitMin ?? ''}
              onChange={(e) => {
                const min = Math.max(0, Number(e.target.value) || 0);
                a.zeit(min > 0 ? min : undefined);
              }}
            />
          </Feld>
          <div className="bk-angabe-feld-mit-link">
            <Feld titel="Funktionskette / Zieltyp">
              <select value={w.kette} onChange={(e) => a.kette(e.target.value)}>
                <option value="">Aus der Zielart (Vorschlag des Baukastens)</option>
                <option value={freierAblauf}>Freier Ablauf (ohne Kette)</option>
                {ketten.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.label}
                  </option>
                ))}
              </select>
            </Feld>
            <a
              className="bk-feld-link"
              href={`/katalog/ablaufmuster${w.kette && w.kette !== freierAblauf ? `?kette=${encodeURIComponent(w.kette)}` : ''}`}
              target="_blank"
              rel="noopener"
            >
              Ablaufmuster ansehen (neuer Tab)
            </a>
          </div>
          <Feld titel="Granularität / Rahmen">
            <select value={w.reichweite} onChange={(e) => a.reichweite(e.target.value)}>
              <option value="r2">Szenario / Einzelstunde (R2)</option>
              <option value="r3">Reihe / Ensemble (R3)</option>
              <option value="r4">Modul / Kurs (R4)</option>
            </select>
          </Feld>
        </div>
        <div className="bk-angabe-raster bk-angabe-raster--breit">
          <Feld titel="Lernziele (optional)">
            <textarea rows={4} value={w.lernziele} onChange={(e) => a.lernziele(e.target.value)} placeholder="Was sollen die Lernenden am Ende können?" />
          </Feld>
          <Feld titel="Ausgangslage / typische Hürden (optional)">
            <textarea
              rows={4}
              value={w.problemstellung}
              onChange={(e) => a.problemstellung(e.target.value)}
              placeholder="z. B. Fehlvorstellungen, geringe Motivation, heterogene Vorkenntnisse"
            />
          </Feld>
        </div>
      </div>

      <div className="bk-angabe-gruppe bk-angabe-gruppe--halb">
        <strong className="bk-angabe-titel">
          2. Lerngruppe &amp; Begleitung
          <InfoKnopf thema="Lerngruppe">
            Bleibt die Klassengröße leer, übernimmt der Baukasten Zahlen aus deinem Text (z. B. „6 Kinder“ oder „120 Studierende“). Teilgruppen legst du im
            Schritt Teilgruppen an.
          </InfoKnopf>
        </strong>
        <div className="bk-angabe-raster bk-angabe-raster--schmal">
          <Feld titel="Klassengröße (optional, Personen)">
            <input
              id={felder.klassengroesse}
              type="number"
              min={1}
              max={300}
              value={w.gruppeSize}
              placeholder="aus Text oder offen (z. B. 26)"
              onChange={(e) => a.gruppeSize(e.target.value)}
            />
          </Feld>
          <Feld titel="Lehrkraft / Begleitung">
            <input type="text" value={w.lehrkraefteInfo} onChange={(e) => a.lehrkraefteInfo(e.target.value)} placeholder="z. B. 1 Lehrkraft, Co-Teaching + Sonderpädagogik" />
          </Feld>
          <Feld titel="Anzahl Lehrende">
            <input
              id={felder.lehrende}
              type="number"
              min={1}
              max={10}
              value={w.mehr.lehrende ?? ''}
              placeholder="nicht angegeben (z. B. 2 beim Teamteaching)"
              onChange={(e) => a.mehr('lehrende', Number(e.target.value) > 0 ? Math.round(Number(e.target.value)) : undefined)}
            />
          </Feld>
        </div>
      </div>

      <div className="bk-angabe-gruppe bk-angabe-gruppe--halb">
        <strong className="bk-angabe-titel">3. Rahmen (Fachausstattung, Technik, Lesen und Schreiben, Termine – filtert Methoden direkt)</strong>
        <div className="bk-angabe-raster bk-angabe-raster--schmal">
          <Feld titel="Art der Fachausstattung">{codeAuswahl('fachausstattungArt', w.mehr.fachausstattungArt, (v) => a.mehr('fachausstattungArt', v))}</Feld>
        </div>
        <div className="bk-angabe-raster bk-angabe-raster--schmal">
          <Feld titel="Verfügbare Technik (max.)">{wertAuswahl('technikbedarf', w.maxTechnik, a.maxTechnik)}</Feld>
          <Feld titel="Termine">
            <input
              id={felder.termine}
              aria-label="Termine"
              type="number"
              min={1}
              max={60}
              value={w.termine}
              placeholder="Anzahl der Termine, z. B. 3"
              onChange={(e) => a.termine(e.target.value)}
            />
          </Feld>
          <Feld titel="Raum-Zeit-Modus">{wertAuswahl('raumzeit', w.raumzeitFilter, a.raumzeit)}</Feld>
        </div>
        <div className="bk-angabe-kreuze">
          <Ankreuzen checked={w.ohneInternet} onChange={a.ohneInternet}>
            Ohne Internet / Offline
          </Ankreuzen>
          <Ankreuzen id={felder.ki} checked={w.ohneKI} onChange={a.ohneKI}>
            Ohne KI-Methoden im Unterricht
          </Ankreuzen>
          {SCHRIFT_ORDER.map((was) => (
            <Ankreuzen key={was} checked={w.ohneSchrift.includes(was)} onChange={(an) => a.ohneSchrift(was, an)}>
              Die Lernenden können noch nicht {was}
            </Ankreuzen>
          ))}
        </div>
      </div>

      {/* Nachweis, Bewertung, Einheit und Planungsprofil erreichen die Suche und den Entwurf im Schritt Szenario. */}
      <div className="bk-angabe-gruppe bk-angabe-gruppe--halb">
        <strong className="bk-angabe-titel">
          4. Nachweis, Bewertung und Entwurf
          <InfoKnopf thema="Planungsprofil">Das Planungsprofil bestimmt Begriffe und Aufbau des Entwurfs im Schritt Szenario. Du kannst es dort noch ändern.</InfoKnopf>
        </strong>
        <div className="bk-angabe-raster">
          <Feld titel="Nachweis">{codeAuswahl('nachweis', w.mehr.nachweis, (v) => a.mehr('nachweis', v))}</Feld>
          <Feld titel="Wird die Stunde bewertet?">
            <select
              value={w.mehr.bewertet === undefined ? '' : w.mehr.bewertet ? 'ja' : 'nein'}
              onChange={(e) => a.mehr('bewertet', e.target.value === '' ? undefined : e.target.value === 'ja')}
            >
              <option value="">nicht angegeben</option>
              <option value="ja">ja</option>
              <option value="nein">nein</option>
            </select>
          </Feld>
          <Feld titel="Übergeordnete Einheit">
            <input type="text" value={w.mehr.einheit ?? ''} placeholder="z. B. Lernfeld 3, Reihe Ökologie" onChange={(e) => a.mehr('einheit', e.target.value || undefined)} />
          </Feld>
          <Feld titel="Planungsprofil">{codeAuswahl('planungsprofil', w.mehr.planungsprofil, (v) => a.mehr('planungsprofil', v), 'aus der Bildungsstufe')}</Feld>
        </div>
      </div>

      {/* Stundenmerkmale: ab drei Angaben wählt der Kern den Ablauf aus diesen Werten und nennt die tragenden im Entwurf. */}
      <div className="bk-angabe-gruppe">
        <strong className="bk-angabe-titel">
          5. So läuft die Stunde ab (optional)
          <InfoKnopf thema="Stundenmerkmale">
            Ab drei Angaben wählt der Baukasten den Ablauf aus diesen Merkmalen statt aus dem Text und nennt im Entwurf, welche Angaben den Ausschlag
            gegeben haben. Eine gewählte Funktionskette geht immer vor. Einzelne Angaben wiegen wenig, ein Fehlgriff kippt den Ablauf daher selten.
          </InfoKnopf>
        </strong>
        <div className="bk-angabe-raster">
          {STUNDENMERKMAL_FELDER.map((f) => (
            <Feld key={f} titel={STUNDENMERKMAL_TITEL[f]}>
              {codeAuswahl(f, w.mehr[f], (v) => a.mehr(f, v))}
            </Feld>
          ))}
        </div>
        <details className="bk-angabe-weitere" open={LERNMERKMAL_FELDER.some((f) => w.mehr[f]) || undefined}>
          <summary>Art des Lernens genauer angeben</summary>
          <div className="bk-angabe-raster">
            {LERNMERKMAL_FELDER.map((f) => (
              <Feld key={f} titel={LERNMERKMAL_TITEL[f]}>
                {codeAuswahl(f, w.mehr[f], (v) => a.mehr(f, v))}
              </Feld>
            ))}
          </div>
        </details>
      </div>

      {/* Begleitziele (D3): nichts vorausgewählt, nichts sperrt. */}
      <div className="bk-angabe-gruppe bk-angabe-gruppe--halb">
        <strong className="bk-angabe-titel">
          Was soll nebenbei gefördert werden?
          <InfoKnopf thema="Begleitziele" rechts>
            Ein Begleitziel wählt nie den Ablauf. Unter gleichwertigen Methoden rückt eine nach vorn, deren Katalogangaben zum Begleitziel gehören, und du
            bekommst einen kurzen Begleitstrang am Ende als Vorschlag. Wirkungen sind für Programme über mehrere Wochen belegt.
          </InfoKnopf>
        </strong>
        <div role="group" aria-label="Was soll nebenbei gefördert werden?" className="bk-angabe-kreuze">
          {valuesOf('begleitziel').map((x) => (
            <Ankreuzen key={x.id} checked={w.begleitziele.includes(x.id)} onChange={(an) => a.begleitziel(x.id, an)}>
              {x.label}
            </Ankreuzen>
          ))}
        </div>
      </div>
    </div>
  );
}
