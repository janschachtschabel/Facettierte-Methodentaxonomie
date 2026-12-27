import type { CatalogBundle, MaterialEntwurf, MaterialVokabular } from '@fmt/core';

const JE: Record<string, string> = {
  plan: 'einmal für den Ablauf',
  person: 'je Person',
  gruppe: 'je Gruppe',
  teilthema: 'je Teilthema',
  teilgruppe: 'je Teilgruppe'
};

/** Bezeichnung eines Werts aus einem Materialvokabular; unbekannte Codes erscheinen unverändert. */
export function bezeichner(e: MaterialEntwurf) {
  const karte = new Map<string, Map<string, string>>(
    e.vokabulare.vokabulare.map((v) => [v.id, new Map(v.werte.map((w) => [w.id, w.label]))])
  );
  return (vok: string, code: string) => karte.get(vok)?.get(code) ?? code;
}

const Kennzeichen = () => (
  <span className="diff-pill diff-pill-warn" style={{ marginLeft: 8, fontSize: 12 }}>
    Entwurf
  </span>
);

function VokabularTabelle({ v }: { v: MaterialVokabular }) {
  return (
    <details id={v.id} className="card" style={{ padding: '10px 14px' }} open={typeof window !== 'undefined' && window.location.hash === `#${v.id}`}>
      <summary style={{ cursor: 'pointer', fontFamily: 'var(--display)', fontSize: 16 }}>
        <strong data-daten>{v.titel}</strong> <code style={{ fontSize: 13 }}>{v.id}</code>{' '}
        <span className="muted">· {v.werte.length} Werte</span>
      </summary>
      <p data-daten className="muted" style={{ fontSize: 14, margin: '8px 0' }}>
        {v.beschreibung}
      </p>
      <div className="scroll">
        <table aria-label={`Werte: ${v.titel}`} style={{ fontSize: 14 }}>
          <thead>
            <tr>
              <th>Wert</th>
              <th>Definition</th>
              <th>Beispiel</th>
            </tr>
          </thead>
          <tbody>
            {v.werte.map((w) => (
              <tr key={w.id}>
                <th scope="row" style={{ fontWeight: 600 }}>
                  <span data-daten>{w.label}</span>
                  <div>
                    <code style={{ fontSize: 12 }}>{w.id}</code>
                  </div>
                </th>
                <td data-daten>{w.definition}</td>
                <td data-daten className="muted">
                  {w.beispiel}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 14, margin: '8px 0 0' }}>
        SKOS: <a href={`/vocabs/entwurf/${v.id}.ttl`}>{v.id}.ttl</a>
      </p>
    </details>
  );
}

/** Abschnitt der Systematikseite: die vier Materialvokabulare im Entwurf und wie weit die Methoden ausgezeichnet sind. */
export function MaterialEntwurfAbschnitt({ bundle }: { bundle: CatalogBundle }) {
  const e = bundle.materialEntwurf;
  if (!e) return null;
  const methoden = Object.values(e.auszeichnung.methoden);
  const name = bezeichner(e);
  const jeBedarf = new Map<string, number>();
  for (const m of methoden) jeBedarf.set(m.bedarf, (jeBedarf.get(m.bedarf) ?? 0) + 1);
  const mitPlaetzen = methoden.filter((m) => (m.plaetze ?? []).length > 0).length;
  const bedarf = e.vokabulare.vokabulare.find((v) => v.id === 'materialbedarf');
  return (
    <section aria-labelledby="materialentwurf-h">
      <h3 id="materialentwurf-h" style={{ display: 'flex', alignItems: 'center' }}>
        Materialvokabulare
        <Kennzeichen />
      </h3>
      <p className="suchkern-text">
        Damit Methoden später mit dem richtigen Material verbunden werden können, beschreibt ein Entwurf das Material jeder Methode:
        wie viel sie braucht (Bedarf) und für die meistgenutzten Methoden, welches Material in welchem Schritt wozu dient, woher es
        kommt und welche Anforderungen es erfüllen muss. Die Vokabulare sind eigene der Taxonomie; nur die Funktion verweist auf den OEH-Inhaltstyp.
        Der Entwurf ist ungeprüft und wirkt nicht auf Suche und Planung. Nur die automatischen Materialvorschläge lesen, ob eine Methode Material zum Thema braucht.
      </p>
      <p className="suchkern-text">
        Ausgezeichnet: {methoden.length} Einträge des Katalogs
        {bedarf ? ` (${bedarf.werte.map((w) => `${jeBedarf.get(w.id) ?? 0} ${name('materialbedarf', w.id)}`).join(', ')})` : ''}, davon{' '}
        {mitPlaetzen} mit Materialplätzen je Schritt.
      </p>
      <div role="list" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {e.vokabulare.vokabulare.map((v) => (
          <div role="listitem" key={v.id}>
            <VokabularTabelle v={v} />
          </div>
        ))}
      </div>
    </section>
  );
}

/** Alle ausgelieferten SKOS-Dateien zum Herunterladen. */
export function SkosVerzeichnis({ bundle }: { bundle: CatalogBundle }) {
  const dateien = bundle.skosDateien ?? [];
  if (dateien.length === 0) return null;
  return (
    <details className="card" style={{ padding: '10px 14px', marginTop: 12 }}>
      <summary style={{ cursor: 'pointer' }}>Alle {dateien.length} Vokabulare als SKOS (Turtle)</summary>
      <p className="muted" style={{ fontSize: 14 }}>
        Jede Datei ist ein SKOS-ConceptScheme im Namensraum <code>{bundle.NS}vocab/</code> und wird gegen die SKOHub-Regeln geprüft.
        Abbildungen auf OEH gibt es nur für Bildungsstufe, Fach und Inhaltstyp. Dateien unter <code>entwurf/</code> sind nicht
        festgeschrieben.
      </p>
      <ul style={{ columns: '16rem', fontSize: 14, margin: 0 }}>
        {dateien.map((d) => (
          <li key={d}>
            <a href={`/vocabs/${d}.ttl`}>{d}.ttl</a>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Zugeklappter Block der Methodenseite: Materialbedarf, Herkunft der Angaben und Plätze je Schritt (Entwurf). */
export function MaterialEntwurfMethode({ bundle, kennung, material }: { bundle: CatalogBundle; kennung: string; material: string[] }) {
  const e = bundle.materialEntwurf;
  const m = e?.auszeichnung.methoden[kennung];
  if (!e || !m) return null;
  const name = bezeichner(e);
  const plaetze = [...(m.plaetze ?? [])].sort((a, b) => a.schritt - b.schritt);
  return (
    <details className="card methode-material-entwurf" style={{ padding: '10px 14px' }}>
      <summary style={{ cursor: 'pointer' }}>
        <strong>Material (Entwurf)</strong>
        <span className="muted"> · {name('materialbedarf', m.bedarf)}</span>
      </summary>
      <p className="muted" style={{ fontSize: 14 }}>
        Ungeprüfter Entwurf; wirkt nicht auf Suche und Planung, nur auf die automatischen Materialvorschläge im Baukasten.
      </p>
      <p style={{ fontSize: 14 }}>
        <strong>Bedarf:</strong> {name('materialbedarf', m.bedarf)}
      </p>
      {material.length > 0 && (
        <ul style={{ fontSize: 14 }} aria-label="Materialangaben mit Herkunft">
          {material.map((t, i) => (
            <li key={i}>
              <span data-katalogtext>{t}</span>
              {m.herkunft[i] ? <span className="muted"> · {name('materialherkunft', m.herkunft[i])}</span> : null}
            </li>
          ))}
        </ul>
      )}
      {plaetze.length > 0 && (
        <div className="scroll">
          <table aria-label="Materialplätze je Schritt" style={{ fontSize: 14 }}>
            <thead>
              <tr>
                <th>Schritt</th>
                <th>Funktion</th>
                <th>Herkunft</th>
                <th>Menge</th>
                <th>Anforderungen</th>
              </tr>
            </thead>
            <tbody>
              {plaetze.map((p, i) => (
                <tr key={i}>
                  <th scope="row">
                    Schritt {p.schritt}
                    {p.pflicht === false ? <span className="muted"> (optional)</span> : null}
                  </th>
                  <td>{name('materialfunktion', p.funktion)}</td>
                  <td>
                    {name('materialherkunft', p.herkunft)}
                    {p.aus_schritt ? <span className="muted"> aus Schritt {p.aus_schritt}</span> : null}
                  </td>
                  <td>{p.je ? (JE[p.je] ?? p.je) : '–'}</td>
                  <td>{(p.anforderung ?? []).map((a) => name('materialanforderung', a)).join(', ') || '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}
