import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router-dom';
import { useCatalog } from '../data/CatalogContext.js';
import { useKatalogArten } from '../data/useKatalogArten.js';
import { BaukastenStandProvider, useBaukastenStand } from '../planner/BaukastenStand.js';
import { MerklistenLeiste } from './MerklistenLeiste.js';
import { ByokModal } from './ByokModal.js';
import { Seitenleiste, useLeistenZustand } from './Seitenleiste.js';
import { isUserLlmConfigured } from '../lib/directLlm.js';

/** Rahmen jeder Seite: Seitenleiste plus Inhalt. Der Baukasten meldet seinen Stand über den Context an die Leiste. */
export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <BaukastenStandProvider>
      <Rahmen>{children}</Rahmen>
    </BaukastenStandProvider>
  );
}

function Rahmen({ children }: { children: React.ReactNode }) {
  const { bundle, meta, error, fromCache, refreshNotice, byok, setByok, llmSettingsOpen, setLlmSettingsOpen } =
    useCatalog();
  const { stand } = useBaukastenStand();
  const arten = useKatalogArten();
  const { schiene, setSchiene } = useLeistenZustand();
  const userLlmActive = isUserLlmConfigured(byok);
  const ort = useLocation();
  const navArt = useNavigationType();
  // Eine neu geöffnete Seite beginnt oben. Ohne das behält der Browser die Rollposition der vorigen Seite (etwa der
  // Katalogliste), und die Methodenansicht öffnet mitten im Text. Zurück/Vor (POP) und Sprungmarken bleiben unberührt,
  // ebenso REPLACE: So ersetzt die App nur Adressen auf derselben Seite (Kachel öffnen, Filter) oder leitet beim Laden um.
  useEffect(() => {
    if (navArt === 'POP' || navArt === 'REPLACE' || ort.hash) return;
    if (typeof window === 'undefined') return;
    window.scrollTo({ top: 0, left: 0 });
  }, [ort.pathname, ort.hash, navArt]);
  const [theme, setTheme] = useState<'auto' | 'light' | 'dark'>(() => {
    try {
      return (localStorage.getItem('fmt_theme') as 'auto' | 'light' | 'dark') || 'auto';
    } catch {
      return 'auto';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('fmt_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const cycleTheme = () => {
    setTheme((t) => (t === 'auto' ? 'dark' : t === 'dark' ? 'light' : 'auto'));
  };

  const fuss = (
    <>
      {bundle && (
        <span
          className="status-badge"
          title={`Katalog v${bundle.version} · Hash ${bundle.versionHash.slice(0, 8)} · ${fromCache ? 'aus Browser-Cache (abgeglichen)' : 'frisch geladen'}`}
        >
          {fromCache ? '⚡ Cache' : '✓ Live'}
        </span>
      )}
      <button
        type="button"
        className="btn btn-sm"
        onClick={() => setLlmSettingsOpen(true)}
        title={
          userLlmActive
            ? `Eigene KI aktiv (${byok.directBrowser ? 'Direkt' : 'Proxy'}: ${byok.model || byok.provider})`
            : meta?.llmConfigured
              ? `Server-KI aktiv (${meta.llmModel}) · Klicken für eigene KI-Einstellungen`
              : 'Zero-LLM-Modus aktiv · Klicken, um eigene OpenAI-kompatible KI zu verbinden'
        }
      >
        {userLlmActive
          ? `🔑 KI: ${byok.model ? byok.model.slice(0, 16) : byok.provider}`
          : meta?.llmConfigured
            ? `✨ KI: ${meta.llmModel ? meta.llmModel.slice(0, 14) : 'Server'}`
            : '⚙ KI-Einstellungen'}
      </button>
      <button type="button" className="btn btn-sm" onClick={cycleTheme} title="Farbschema umschalten">
        {theme === 'auto' ? '◐ Auto' : theme === 'dark' ? '☾ Dunkel' : '☀ Hell'}
      </button>
    </>
  );

  const themaName = theme === 'auto' ? 'Auto' : theme === 'dark' ? 'Dunkel' : 'Hell';
  const schienenFuss = (
    <>
      <button type="button" className="lt-symbol" onClick={() => setLlmSettingsOpen(true)} aria-label="KI-Einstellungen" title="KI-Einstellungen">
        <span aria-hidden="true">⚙</span>
      </button>
      <button
        type="button"
        className="lt-symbol"
        onClick={cycleTheme}
        aria-label={`Farbschema: ${themaName} (umschalten)`}
        title={`Farbschema: ${themaName} (umschalten)`}
      >
        <span aria-hidden="true">{theme === 'auto' ? '◐' : theme === 'dark' ? '☾' : '☀'}</span>
      </button>
    </>
  );

  return (
    <>
      <a className="lt-sprung" href="#inhalt">
        Zum Inhalt
      </a>
      <div className="lt-app" data-schiene={String(schiene)}>
        <Seitenleiste arten={arten} baukasten={stand} schiene={schiene} onSchiene={setSchiene} fuss={fuss} schienenFuss={schienenFuss} dialogOffen={llmSettingsOpen} />
        <div className="lt-inhalt">
          {refreshNotice && (
            <div
              role="status"
              style={{
                background: 'var(--dC-soft)',
                borderBottom: '1px solid var(--dC)',
                padding: '6px 22px',
                fontFamily: 'var(--display)',
                fontSize: 14,
                textAlign: 'center'
              }}
            >
              {refreshNotice}
            </div>
          )}

          <main id="inhalt" className="wrap" tabIndex={-1}>
            {error && !bundle ? (
              <div className="msg msg-err" role="alert" style={{ marginTop: 18 }}>
                <strong>Katalog konnte nicht geladen werden:</strong> {error}
              </div>
            ) : (
              <>
                {children}
                <MerklistenLeiste />
              </>
            )}
          </main>

          <footer className="footer">
            <div className="wrap footer-inner">
              <div>
                <strong>Facettierte Methodentaxonomie (FMT)</strong>
                {bundle?.version ? ` · Version ${bundle.version}` : ''}
                <br />
                Inhalte, Daten, Vokabulare &amp; Grafiken:{' '}
                <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noreferrer">
                  CC BY 4.0
                </a>{' '}
                · Autor: <strong>{bundle?.creator || 'Jan Schachtschabel'}</strong> · Quellcode: Apache-2.0
              </div>
              <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap', fontFamily: 'var(--display)' }}>
                <a href="/bausteine/katalog.jsonld" target="_blank" rel="noreferrer">
                  JSON-LD Katalog
                </a>
                <a href="/vocabs/lernfunktion.ttl" target="_blank" rel="noreferrer">
                  SKOS Vokabulare
                </a>
                <Link to="/api-mcp">MCP &amp; REST API</Link>
                <a href="https://github.com/janschachtschabel/Facettierte-Methodentaxonomie" target="_blank" rel="noreferrer">
                  GitHub
                </a>
                <Link to="/impressum">Impressum &amp; Kontakt</Link>
                <Link to="/datenschutz">Datenschutz</Link>
                <Link to="/nutzungsbedingungen">Nutzungsbedingungen</Link>
              </div>
            </div>
          </footer>
        </div>
      </div>

      <ByokModal
        open={llmSettingsOpen}
        onClose={() => setLlmSettingsOpen(false)}
        value={byok}
        onSave={setByok}
        meta={meta}
      />
    </>
  );
}
