import { APP_NAME } from '../appName.js';
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router-dom';
import { useCatalog } from '../data/CatalogContext.js';
import { useKatalogArten } from '../data/useKatalogArten.js';
import { BaukastenStandProvider, useBaukastenStand } from '../planner/BaukastenStand.js';
import { MerklistenLeiste } from './MerklistenLeiste.js';
import { ByokModal } from './ByokModal.js';
import { Seitenleiste, useLeistenZustand } from './Seitenleiste.js';
import { kiStatus } from '../lib/kiStatus.js';
import { KeyRound, Moon, Plug, Settings, Sun, SunMoon } from 'lucide-react';

/** Symbol des Farbschemas (Auto, Dunkel, Hell), eine Linie, Farbe der Schrift. */
function ThemaIkon({ theme, groesse = 16 }: { theme: string; groesse?: number }) {
  const I = theme === 'auto' ? SunMoon : theme === 'dark' ? Moon : Sun;
  return <I className="ikon" size={groesse} strokeWidth={1.5} />;
}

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
  const ki = kiStatus(byok, meta);
  const ort = useLocation();
  const navArt = useNavigationType();
  // Eine neu geöffnete Seite beginnt oben. Ohne das behält der Browser die Rollposition der vorigen Seite (etwa der
  // Katalogliste), und die Methodenansicht öffnet mitten im Text. Zurück/Vor (POP) und Sprungmarken bleiben unberührt.
  // REPLACE behält die Position nur, wenn der Pfad gleich bleibt (Filter) oder der Zustand `oeffnen`/`springen` trägt
  // (Kachel bei Ablaufmustern und Ansätzen: die Seite rollt selbst); sonst beginnt die Seite oben wie bei PUSH.
  const vorigerPfad = useRef(ort.pathname);
  useEffect(() => {
    const vorher = vorigerPfad.current;
    vorigerPfad.current = ort.pathname;
    if (navArt === 'POP' || ort.hash) return;
    const zustand = ort.state as { oeffnen?: unknown; springen?: unknown } | null;
    if (navArt === 'REPLACE' && (vorher === ort.pathname || zustand?.oeffnen || zustand?.springen)) return;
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
          <span className="status-punkt" data-stand={fromCache ? 'cache' : 'live'} aria-hidden="true" />
          {fromCache ? 'Cache' : 'Live'}
        </span>
      )}
      <button
        type="button"
        className="btn btn-sm"
        data-ki-knopf="fuss"
        onClick={() => setLlmSettingsOpen(true)}
        title={
          ki.art === 'eigene'
            ? `Eigene KI aktiv (${byok.directBrowser ? 'Direkt' : 'Proxy'}: ${byok.model || byok.provider})`
            : ki.art === 'server'
              ? `Server-KI aktiv (${meta?.llmModel}) · Klicken für eigene KI-Einstellungen`
              : 'Zero-LLM-Modus aktiv · Klicken, um eigene OpenAI-kompatible KI zu verbinden'
        }
      >
        {ki.art === 'eigene'
          ? <><KeyRound className="ikon" size={16} strokeWidth={1.5} />KI: {ki.modell ? ki.modell.slice(0, 16) : byok.provider}</>
          : ki.art === 'server'
            ? <><Plug className="ikon" size={16} strokeWidth={1.5} />KI: {ki.modell ? ki.modell.slice(0, 14) : 'Server'}</>
            : <><Settings className="ikon" size={16} strokeWidth={1.5} />KI-Einstellungen</>}
      </button>
      <button type="button" className="btn btn-sm" onClick={cycleTheme} title="Farbschema umschalten">
        <ThemaIkon theme={theme} />
        {theme === 'auto' ? 'Auto' : theme === 'dark' ? 'Dunkel' : 'Hell'}
      </button>
    </>
  );

  const themaName = theme === 'auto' ? 'Auto' : theme === 'dark' ? 'Dunkel' : 'Hell';
  const kiName = `KI-Einstellungen: ${ki.kurz}${ki.modell ? ` (${ki.modell})` : ''}`;
  const schienenFuss = (
    <>
      <button type="button" className="lt-symbol" onClick={() => setLlmSettingsOpen(true)} aria-label={kiName} title={kiName} data-ki={ki.art} data-ki-knopf="schiene">
        <Settings size={18} strokeWidth={1.5} />
        {ki.art !== 'aus' && <span className="lt-ki-punkt" aria-hidden="true" />}
      </button>
      <button
        type="button"
        className="lt-symbol"
        onClick={cycleTheme}
        aria-label={`Farbschema: ${themaName} (umschalten)`}
        title={`Farbschema: ${themaName} (umschalten)`}
      >
        <ThemaIkon theme={theme} groesse={18} />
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
                <strong>{APP_NAME}</strong> · Grundlage: Facettierte Methodentaxonomie (FMT)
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
