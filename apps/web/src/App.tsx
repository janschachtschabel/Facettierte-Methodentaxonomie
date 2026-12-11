import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { CatalogProvider } from './data/CatalogContext.js';
import { SuchdatenProvider } from './data/SuchdatenContext.js';
import { ProfileProvider } from './data/ProfileContext.js';
import { Layout } from './components/Layout.js';
import { CatalogPage } from './pages/CatalogPage.js';
import { MethodDetailPage } from './pages/MethodDetailPage.js';
import { ComparePage } from './pages/ComparePage.js';
import { KatalogUebersicht } from './pages/KatalogUebersicht.js';
import { StartWeiche, Weiterleitung } from './components/StartWeiche.js';
import { DifferentiationPage } from './pages/DifferentiationPage.js';
import { SystematikPage } from './pages/SystematikPage.js';
import { AblaufmusterPage } from './pages/AblaufmusterPage.js';
import { BelegePage } from './pages/BelegePage.js';
import { RegelnPage } from './pages/RegelnPage.js';
import { FacettenPage } from './pages/FacettenPage.js';
import { KLASSE_GERUEST } from './data/katalogArten.js';
import { ApiMcpPage } from './pages/ApiMcpPage.js';
import { ImpressumPage } from './pages/ImpressumPage.js';
import { DatenschutzPage } from './pages/DatenschutzPage.js';
import { NutzungsbedingungenPage } from './pages/NutzungsbedingungenPage.js';

const GROSSFORMEN = { klasse: KLASSE_GERUEST };
const HILFEN = { eintragsart: 'hilfe' };

/** Alle Adressen der Oberfläche; getrennt vom Router, damit sich die Adresstabelle testen lässt. */
export function AppRoutes() {
  return (
    <Routes>
            <Route path="/" element={<StartWeiche />} />
            <Route path="/katalog" element={<KatalogUebersicht />} />
            <Route path="/katalog/methoden" element={<CatalogPage />} />
            <Route path="/katalog/belege" element={<BelegePage />} />
            <Route path="/katalog/regeln" element={<RegelnPage />} />
            {/* Großformen und Hilfen: der Katalog mit fester Voreinstellung */}
            <Route path="/katalog/grossformen" element={<CatalogPage art="grossformen" voreinstellung={GROSSFORMEN} />} />
            <Route path="/katalog/hilfen" element={<CatalogPage art="hilfen" voreinstellung={HILFEN} />} />
            <Route path="/katalog/ablaufmuster/:id?" element={<AblaufmusterPage teil="muster" />} />
            <Route path="/katalog/ansaetze/:id?" element={<AblaufmusterPage teil="ansaetze" />} />
            <Route path="/katalog/differenzierung" element={<DifferentiationPage />} />
            <Route path="/katalog/facetten" element={<FacettenPage />} />
            <Route path="/methoden/:kennung" element={<MethodDetailPage />} />
            <Route path="/vergleich" element={<ComparePage />} />
            {/* Alte Adressen */}
            <Route path="/planer" element={<Weiterleitung nach="/" />} />
            <Route path="/differenzierung" element={<Weiterleitung nach="/katalog/differenzierung" />} />
            <Route path="/katalog/teilgruppen" element={<Weiterleitung nach="/katalog/differenzierung" />} />
            <Route path="/matrix" element={<Weiterleitung nach="/katalog/differenzierung" />} />
            <Route path="/katalog/merkmale" element={<Weiterleitung nach="/katalog/facetten" />} />
            <Route path="/ablaufmuster" element={<Weiterleitung nach="/katalog/ablaufmuster" />} />
            <Route path="/systematik" element={<SystematikPage />} />
            <Route path="/api-mcp" element={<ApiMcpPage />} />
            <Route path="/impressum" element={<ImpressumPage />} />
            <Route path="/datenschutz" element={<DatenschutzPage />} />
            <Route path="/nutzungsbedingungen" element={<NutzungsbedingungenPage />} />
    </Routes>
  );
}

export function App() {
  return (
    <CatalogProvider>
      <SuchdatenProvider>
        <ProfileProvider>
          <BrowserRouter>
            <Layout>
              <AppRoutes />
            </Layout>
          </BrowserRouter>
        </ProfileProvider>
      </SuchdatenProvider>
    </CatalogProvider>
  );
}
