import '../../styles/systematik-wahl.css';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { EinflussZiel, SystematikMerkmal, SystematikMerkmale, Wahl } from '@fmt/core';

/** Daten der Übersicht (GET /api/systematik/merkmale); null, solange sie laden; 'fehler' ohne Antwort. */
function useSystematik(): SystematikMerkmale | null | 'fehler' {
  const [d, setD] = useState<SystematikMerkmale | null | 'fehler'>(null);
  useEffect(() => {
    let aktiv = true;
    if (typeof fetch !== 'function') {
      setD('fehler');
      return;
    }
    fetch('/api/systematik/merkmale')
      .then(async (r) => {
        const j = r.ok ? ((await r.json()) as Partial<SystematikMerkmale>) : null;
        if (aktiv) setD(j && Array.isArray(j.merkmale) ? (j as SystematikMerkmale) : 'fehler');
      })
      .catch(() => aktiv && setD('fehler'));
    return () => {
      aktiv = false;
    };
  }, []);
  return d;
}

const zahl = (n: number) => n.toLocaleString('de-DE');
const prozent = (n: number) => `${n.toLocaleString('de-DE', { maximumFractionDigits: 1 })} %`;
const datum = (iso: string) => {
  const [j, m, t] = iso.split('-');
  return t ? `${Number(t)}.${Number(m)}.${j}` : iso;
};

export const ART_TEXT: Record<string, string> = {
  methode: 'Methoden und Großformen',
  ansatz: 'Ansätze',
  kette: 'Ablaufmuster',
  hilfe: 'Hilfen',
  teilgruppe: 'Lernvoraussetzungen'
};
const ARTEN = ['methode', 'ansatz', 'kette', 'hilfe', 'teilgruppe'] as const;
export const WAHL_TEXT: Record<Wahl, string> = { kette: 'Ablaufmuster', ansatz: 'Ansatz', methode: 'Methoden', hilfe: 'Hilfen' };
export const ZIEL_TEXT: Record<EinflussZiel, string> = { kette: 'Ablaufmuster', ansatz: 'Ansatz', einzel: 'Methode im Schritt', gross: 'Großform' };
const ZIELE: readonly EinflussZiel[] = ['kette', 'ansatz', 'einzel', 'gross'];
const WEG_TEXT = { tabelle: 'gelernte Gewichte je Wert der Stunde', element: 'Abgleich mit den Angaben am Element' } as const;

/** Die stärksten Merkmale einer gemessenen Wahl. */
function staerkste(m: SystematikMerkmal[], ziel: EinflussZiel, n = 3) {
  return [...m]
    .filter((x) => (x.einfluss[ziel] ?? 0) > 0)
    .sort((a, b) => (b.einfluss[ziel] ?? 0) - (a.einfluss[ziel] ?? 0))
    .slice(0, n);
}

/** Ablauf der Wahl: von der Anfrage zu den Phasentexten; an jedem Schritt, wie viele Merkmale dort wirken und welche am stärksten. */
function Ablauf({ d }: { d: SystematikMerkmale | null }) {
  const m = d?.merkmale ?? [];
  const wirkenIn = (w: Wahl) => m.filter((x) => x.wirkt[w]).length;
  const stunde = m.filter((x) => x.stunde).length;
  const z = (n: number | undefined) => (d ? zahl(n ?? 0) : '…');
  const stark = (ziel: EinflussZiel) =>
    d && staerkste(m, ziel).length ? `Am stärksten: ${staerkste(m, ziel).map((x) => `${x.name} ${prozent(x.einfluss[ziel]!)}`).join(', ')}` : undefined;
  const schritte: Array<{ id: string; titel: string; zahl?: string; einheit?: string; text: string; stark?: string; to?: string }> = [
    { id: 'anfrage', titel: 'Anfrage', text: 'Freier Text oder Felder: Thema, Ziel, Zeit, Lerngruppe, Rahmen.' },
    {
      id: 'stunde',
      titel: 'Merkmale der Stunde',
      zahl: z(stunde),
      einheit: 'Merkmale',
      text: 'Aus den Angaben, vom Stundenleser ohne KI oder von einem Sprachmodell gelesen; weitere lassen sich in der Anfrage nennen. Fehlt eines, zählt es nicht.'
    },
    {
      id: 'kette',
      titel: 'Ablaufmuster',
      zahl: z(d?.elemente.kette),
      einheit: 'zur Wahl',
      text: `${z(wirkenIn('kette'))} Merkmale wirken, mit ${z(d?.tabellen.kette)} gelernten Gewichten und den Angaben an jedem Ablaufmuster.`,
      stark: stark('kette'),
      to: '/katalog/ablaufmuster'
    },
    {
      id: 'ansatz',
      titel: 'Ansatz (Vorschlag)',
      zahl: z(d?.elemente.ansatz),
      einheit: 'zur Wahl',
      text: `${z(wirkenIn('ansatz'))} Merkmale wirken. Der Vorschlag ändert den Ablauf nicht; ein in der Anfrage genannter Ansatz zählt beim Ablaufmuster mit.`,
      stark: stark('ansatz'),
      to: '/katalog/ansaetze'
    },
    {
      id: 'methode',
      titel: 'Methoden und Großformen je Schritt',
      zahl: z(d?.elemente.methode),
      einheit: 'zur Wahl',
      text: `${z(wirkenIn('methode'))} Merkmale wirken, auch Fach und gewähltes Ablaufmuster, mit ${z(d?.tabellen.methode)} gelernten Gewichten.`,
      stark: stark('einzel'),
      to: '/katalog/methoden'
    },
    {
      id: 'teilgruppen',
      titel: 'Teilgruppen und Hilfen',
      zahl: z(d?.elemente.hilfe),
      einheit: 'Hilfen',
      text: `Regeln entscheiden je Teilgruppe: alles bleibt, eine Hilfe kommt dazu oder die Methode wird getauscht. ${z(wirkenIn('hilfe'))} Merkmale ordnen Hilfen mit gleichem Matrixwert.`,
      to: '/katalog/differenzierung'
    },
    { id: 'material', titel: 'Material je Phase', text: 'Freies Material von WirLernenOnline, höchstens zwei je Phase; Phasen ohne Bedarf bleiben frei.' },
    { id: 'texte', titel: 'Phasentexte', text: 'Was in jeder Phase geschieht, mit Thema und Material, mit oder ohne Sprachmodell.' }
  ];
  return (
    <figure className="wahl-ablauf" aria-labelledby="wahl-ablauf-titel">
      <figcaption id="wahl-ablauf-titel" className="wahl-titel">
        Von der Anfrage zum Plan
      </figcaption>
      <ol className="wahl-schritte">
        {schritte.map((s) => (
          <li key={s.id} className={`wahl-schritt wahl-schritt--${s.id}`}>
            <strong className="wahl-schritt-titel">{s.to ? <Link to={s.to}>{s.titel}</Link> : s.titel}</strong>
            {s.zahl && (
              <span className="wahl-schritt-zahl">
                {s.zahl} <span>{s.einheit}</span>
              </span>
            )}
            <span className="wahl-schritt-text">{s.text}</span>
            {s.stark && <span className="wahl-schritt-stark">{s.stark}</span>}
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** Wie die Elemente zusammenhängen: wer wen vorgibt, enthält oder ändert. */
function Zusammenhang() {
  const zeilen: Array<[string, string, string, string?]> = [
    ['Merkmale der Stunde', 'ordnen', 'Ablaufmuster, Ansätze, Methoden und Hilfen'],
    ['Ablaufmuster', 'gibt vor', 'Schritte mit Lernfunktion und Zeitanteil', '/katalog/ablaufmuster'],
    ['Schritt', 'bekommt', 'eine Methode oder Großform; gewählt wird mit dem Ablaufmuster als Merkmal'],
    ['Ansatz', 'rahmt', 'die Stunde als Ganzes; er nennt Ablaufmuster und Methoden, die zu ihm gehören', '/katalog/ansaetze'],
    ['Methode', 'trägt', 'Hilfen für Teilgruppen und eine Materialrolle (welches Material die Phase braucht)', '/katalog/methoden'],
    ['Teilgruppe', 'bekommt', 'je Methode: nichts ändert sich, eine Hilfe oder einen Tausch der Methode', '/katalog/differenzierung'],
    ['Phase', 'bekommt', 'Material und einen Text, der Thema und Material aufnimmt']
  ];
  return (
    <figure className="wahl-zusammenhang" aria-labelledby="wahl-zus-titel">
      <figcaption id="wahl-zus-titel" className="wahl-titel">
        Wie die Elemente zusammenhängen
      </figcaption>
      <ul className="wahl-zus-liste">
        {zeilen.map(([von, verb, zu, to]) => (
          <li key={von + verb}>
            <span className="wahl-knoten">{to ? <Link to={to}>{von}</Link> : von}</span>
            <span className="wahl-verb" aria-hidden="true">
              {verb} →
            </span>
            <span className="sr-only"> {verb} </span>
            <span className="wahl-ziel">{zu}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** Vier kleine Balken: Anteil der Fälle, in denen die erste Wahl ohne das Merkmal wechselt. */
function EinflussBalken({ m, hoechst }: { m: SystematikMerkmal; hoechst: number }) {
  const werte = ZIELE.filter((z) => m.einfluss[z] !== undefined);
  if (!werte.length) return <span className="muted">nicht gemessen</span>;
  return (
    <ul className="wahl-balken" aria-label={`Einfluss von ${m.name}`}>
      {werte.map((z) => {
        const w = m.einfluss[z]!;
        return (
          <li key={z} title={`${ZIEL_TEXT[z]}: ${prozent(w)} der Fälle wechseln ohne dieses Merkmal`}>
            <span className="wahl-balken-name">{ZIEL_TEXT[z]}</span>
            <span className="wahl-balken-spur" aria-hidden="true">
              <span style={{ width: `${hoechst ? Math.max(w > 0 ? 3 : 0, (w / hoechst) * 100) : 0}%` }} />
            </span>
            <span className="wahl-balken-wert">{prozent(w)}</span>
          </li>
        );
      })}
    </ul>
  );
}

type Ordnung = 'gruppe' | EinflussZiel;

function Tabelle({ zeilen, hoechst, beschriftung }: { zeilen: SystematikMerkmal[]; hoechst: number; beschriftung: string }) {
  return (
    <table className="wahl-tabelle" aria-label={beschriftung}>
      <thead>
        <tr>
          <th scope="col">Merkmal</th>
          <th scope="col">Stunde</th>
          <th scope="col">Angaben an</th>
          <th scope="col">Wirkt in</th>
          <th scope="col">Gemessener Einfluss</th>
        </tr>
      </thead>
      <tbody>
        {zeilen.map((m) => (
          <tr key={m.id}>
            <td data-titel="Merkmal">
              <strong>{m.name}</strong>
              {m.werte > 0 && <span className="muted"> · {zahl(m.werte)} Werte</span>}
              {m.frage && <span className="wahl-frage">{m.frage}</span>}
            </td>
            <td data-titel="Stunde">{m.stunde ? 'gelesen' : '–'}</td>
            <td data-titel="Angaben an">
              {ARTEN.some((a) => m.belegt[a]) ? (
                <ul className="wahl-marken">
                  {ARTEN.filter((a) => m.belegt[a]).map((a) => (
                    <li key={a}>
                      {ART_TEXT[a]} {zahl(m.belegt[a])}
                    </li>
                  ))}
                </ul>
              ) : (
                '–'
              )}
            </td>
            <td data-titel="Wirkt in">
              {Object.keys(m.wirkt).length ? (
                <ul className="wahl-marken wahl-marken--wirkt">
                  {(Object.entries(m.wirkt) as Array<[Wahl, Array<'tabelle' | 'element'>]>).map(([w, wege]) => (
                    <li key={w} title={wege.map((x) => WEG_TEXT[x]).join('; ')}>
                      {WAHL_TEXT[w]}
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="muted">nur Anzeige</span>
              )}
            </td>
            <td data-titel="Einfluss">
              <EinflussBalken m={m} hoechst={hoechst} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Alle Parameter: nach Gruppen zugeklappt oder nach Einfluss gereiht, mit Suche. */
function AlleParameter({ d }: { d: SystematikMerkmale }) {
  const [suche, setSuche] = useState('');
  const [ordnung, setOrdnung] = useState<Ordnung>('gruppe');
  const wort = suche.trim().toLowerCase();
  const treffer = useMemo(
    () => d.merkmale.filter((m) => !wort || [m.name, m.frage, m.gruppe].some((t) => t.toLowerCase().includes(wort))),
    [d.merkmale, wort]
  );
  const hoechst = Math.max(0, ...d.merkmale.flatMap((m) => ZIELE.map((z) => m.einfluss[z] ?? 0)));
  const gruppen = [...new Set(d.merkmale.map((m) => m.gruppe))];

  return (
    <div className="wahl-parameter">
      <div className="wahl-steuerung">
        <label>
          <span>Merkmal suchen</span>
          <input type="search" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder="z. B. Sozialform, Rückmeldung" />
        </label>
        <label>
          <span>Ordnen nach</span>
          <select value={ordnung} onChange={(e) => setOrdnung(e.target.value as Ordnung)}>
            <option value="gruppe">Gruppe</option>
            {ZIELE.map((z) => (
              <option key={z} value={z}>
                Einfluss auf {ZIEL_TEXT[z] === 'Ansatz' ? 'den Ansatz' : ZIEL_TEXT[z] === 'Ablaufmuster' ? 'das Ablaufmuster' : `die ${ZIEL_TEXT[z]}`}
              </option>
            ))}
          </select>
        </label>
        <p className="wahl-anzahl" role="status">
          {zahl(treffer.length)} von {zahl(d.merkmale.length)} Merkmalen
        </p>
      </div>
      {treffer.length === 0 ? (
        <p className="muted">Kein Merkmal enthält dieses Wort.</p>
      ) : ordnung === 'gruppe' ? (
        gruppen
          .map((g) => [g, treffer.filter((m) => m.gruppe === g)] as const)
          .filter(([, z]) => z.length)
          .map(([g, z]) => (
            <details key={g} className="wahl-gruppe" open={Boolean(wort)}>
              <summary>
                <span className="wahl-gruppe-name">{g}</span>
                <span className="muted">
                  {zahl(z.length)} {z.length === 1 ? 'Merkmal' : 'Merkmale'}, {zahl(z.filter((m) => Object.keys(m.wirkt).length).length)} wirken in der Wahl
                </span>
              </summary>
              <Tabelle zeilen={z} hoechst={hoechst} beschriftung={`Merkmale: ${g}`} />
            </details>
          ))
      ) : (
        <Tabelle
          zeilen={[...treffer].sort((a, b) => (b.einfluss[ordnung] ?? -1) - (a.einfluss[ordnung] ?? -1))}
          hoechst={hoechst}
          beschriftung={`Merkmale nach Einfluss auf ${ZIEL_TEXT[ordnung]}`}
        />
      )}
    </div>
  );
}

/** Abschnitt „Wie der Baukasten wählt“ der Systematik (31.12.2026): Ablauf, Zusammenhang der Elemente und alle Parameter. */
export function WahlInhalt() {
  const d = useSystematik();
  const daten = d && d !== 'fehler' ? d : null;
  const elementart = daten ? Object.values(daten.elemente).reduce((a, b) => a + b, 0) : null;
  return (
    <>
      <p className="suchkern-text">
        Der Baukasten liest aus der Anfrage die Merkmale der Stunde, etwa Art des Lernziels, Sozialform oder Arbeitsgegenstand. Dieselben Merkmale stehen an
        {elementart === null ? ' den' : ` ${zahl(elementart)}`} Elementen des Katalogs. Jede Wahl rechnet mit allen Merkmalen, die sie kennt, und gewichtet sie:
        mit Gewichten, die aus Unterrichtsabläufen und Unterrichtsplänen von WirLernenOnline gelernt sind, und mit dem Abgleich zwischen Stunde und Element. Was
        übereinstimmt, rückt einen Eintrag nach vorn, ein Widerspruch zurück.
      </p>
      <div className="wahl-grafiken">
        <Ablauf d={daten} />
        <Zusammenhang />
      </div>
      <h3 className="wahl-h3">Alle Merkmale</h3>
      <p className="suchkern-text">
        Je Merkmal: ob es aus der Stunde gelesen wird, an wie vielen Elementen es Angaben gibt, in welcher Wahl es wirkt und wie stark. Der Einfluss ist der Anteil
        der Fälle, in denen die erste Wahl ohne das Merkmal anders ausfällt
        {daten?.einfluss
          ? ` (gemessen an ${zahl(daten.einfluss.faelle.kette ?? 0)} Stunden für Ablaufmuster und Ansatz, ${zahl(daten.einfluss.faelle.einzel ?? 0)} für die Methoden, Stand ${datum(daten.einfluss.stand)})`
          : ''}
        . Ein Wechsel sagt nicht, ob die Wahl dadurch besser wird. Die Angaben an den Elementen haben Sprachmodelle bestimmt; Menschen haben sie noch nicht geprüft.
      </p>
      {d === null && <p className="muted">Die Merkmale werden geladen …</p>}
      {d === 'fehler' && <p className="muted">Die Übersicht der Merkmale konnte gerade nicht geladen werden. Bitte lade die Seite neu.</p>}
      {daten && <AlleParameter d={daten} />}
    </>
  );
}
