import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Suspense, lazy, useEffect } from 'react'
import { DistribuidorProvider } from './contexts/DistribuidorContext'
import { AdminAuthProvider } from './admin/catalogo/AdminAuthContext'
import Home from './pages/Home'
import Colecciones from './pages/Colecciones'
import Materiales from './pages/Materiales'
import MaterialColeccion from './pages/MaterialColeccion'
import MaterialDetalle from './pages/MaterialDetalle'
import ProductPage from './pages/ProductPage'
import Distribuidores from './pages/Distribuidores'
import Configurador from './pages/Configurador'
import MiEspacio from './pages/MiEspacio'
import CotizacionEnCurso from './pages/CotizacionEnCurso'
import Legal from './pages/Legal'
import AvisoCookies from './components/AvisoCookies'
import MiPerfil from './pages/MiPerfil'
import MiEspacioDescargas from './pages/MiEspacioDescargas'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

const AdminLayout = lazy(() => import('./admin/catalogo/AdminLayout'))
const AdminLogin = lazy(() => import('./admin/catalogo/AdminLogin'))
const Dashboard = lazy(() => import('./admin/catalogo/Dashboard'))
const AdminProducts = lazy(() => import('./admin/catalogo/AdminProducts'))
const SalesDashboard = lazy(() => import('./admin/sales/SalesDashboard'))
const SalesProspectos = lazy(() => import('./admin/sales/SalesProspectos'))
const SalesProspector = lazy(() => import('./admin/sales/SalesProspector'))
const SalesCampanas = lazy(() => import('./admin/sales/SalesCampanas'))
const AdminDistribuidores = lazy(() => import('./admin/AdminDistribuidores'))
const AdminCatalogos = lazy(() => import('./admin/AdminCatalogos'))
const MovilLayout = lazy(() => import('./admin/cotizaciones/movil/MovilLayout'))
const MovilInicio = lazy(() => import('./admin/cotizaciones/movil/MovilInicio'))
const MovilEditor = lazy(() => import('./admin/cotizaciones/movil/MovilEditor'))
const Cotizaciones = lazy(() => import('./admin/cotizaciones/Cotizaciones'))
const CotizacionEditor = lazy(() => import('./admin/cotizaciones/CotizacionEditor'))
const ClientesCotizacion = lazy(() => import('./admin/cotizaciones/Clientes'))
const AjustesCotizacion = lazy(() => import('./admin/cotizaciones/AjustesCotizacion'))
const Ventas = lazy(() => import('./admin/ventas/Ventas'))
const VentaEditor = lazy(() => import('./admin/ventas/VentaEditor'))
const Plantas = lazy(() => import('./admin/plantas/Plantas'))

function AdminFallback() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontFamily: 'var(--sans)', color: 'var(--taupe)', letterSpacing: '.2em', fontSize: 12 }}>
      CARGANDO PANEL…
    </div>
  )
}

export default function App() {
  return (
    <DistribuidorProvider>
      <AdminAuthProvider>
        <ScrollToTop />
        <AvisoCookies />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/colecciones" element={<Colecciones />} />
          <Route path="/materiales" element={<Materiales />} />
          <Route path="/materiales/coleccion/:slug" element={<MaterialColeccion />} />
          <Route path="/materiales/:idOrSlug" element={<MaterialDetalle />} />
          <Route path="/producto/:slug" element={<ProductPage />} />
          <Route path="/distribuidores" element={<Distribuidores />} />
          <Route path="/configurador" element={<Configurador />} />
          <Route path="/configurador/:categoria" element={<Configurador />} />
          <Route path="/configurador/:categoria/:productoSlug" element={<Configurador />} />
          <Route path="/mi-espacio" element={<MiEspacio />} />
          <Route path="/cotizacion" element={<CotizacionEnCurso />} />
          <Route path="/aviso-de-privacidad" element={<Legal tipo="privacidad" />} />
          <Route path="/terminos" element={<Legal tipo="terminos" />} />
          <Route path="/mi-espacio/perfil" element={<MiPerfil />} />
          <Route path="/mi-espacio/descargas" element={<MiEspacioDescargas />} />
          <Route path="/m" element={<Suspense fallback={<AdminFallback />}><MovilLayout /></Suspense>}>
            <Route index element={<Suspense fallback={<AdminFallback />}><MovilInicio /></Suspense>} />
            <Route path="nueva" element={<Suspense fallback={<AdminFallback />}><MovilEditor key="nueva" /></Suspense>} />
            <Route path="c/:id" element={<Suspense fallback={<AdminFallback />}><MovilEditor /></Suspense>} />
          </Route>
          <Route path="/admin/login" element={<Suspense fallback={<AdminFallback />}><AdminLogin /></Suspense>} />
          <Route
            path="/admin"
            element={
              <Suspense fallback={<AdminFallback />}>
                <AdminLayout />
              </Suspense>
            }
          >
            <Route index element={<Suspense fallback={<AdminFallback />}><Dashboard /></Suspense>} />
            <Route path="productos/*" element={<Suspense fallback={<AdminFallback />}><AdminProducts /></Suspense>} />
            <Route path="sales" element={<Suspense fallback={<AdminFallback />}><SalesDashboard /></Suspense>} />
            <Route path="sales/prospectos" element={<Suspense fallback={<AdminFallback />}><SalesProspectos /></Suspense>} />
            <Route path="sales/prospector" element={<Suspense fallback={<AdminFallback />}><SalesProspector /></Suspense>} />
            <Route path="sales/campanas" element={<Suspense fallback={<AdminFallback />}><SalesCampanas /></Suspense>} />
            <Route path="leads" element={<Navigate to="/admin/sales/prospectos" replace />} />
            <Route path="distribuidores" element={<Suspense fallback={<AdminFallback />}><AdminDistribuidores /></Suspense>} />
            <Route path="ventas" element={<Suspense fallback={<AdminFallback />}><Ventas /></Suspense>} />
            <Route path="ventas/nueva" element={<Suspense fallback={<AdminFallback />}><VentaEditor /></Suspense>} />
            <Route path="ventas/:id" element={<Suspense fallback={<AdminFallback />}><VentaEditor /></Suspense>} />
            <Route path="plantas" element={<Suspense fallback={<AdminFallback />}><Plantas /></Suspense>} />
            <Route path="cotizaciones" element={<Suspense fallback={<AdminFallback />}><Cotizaciones /></Suspense>} />
            <Route path="cotizaciones/nueva" element={<Suspense fallback={<AdminFallback />}><CotizacionEditor /></Suspense>} />
            <Route path="cotizaciones/clientes" element={<Suspense fallback={<AdminFallback />}><ClientesCotizacion /></Suspense>} />
            <Route path="cotizaciones/ajustes" element={<Suspense fallback={<AdminFallback />}><AjustesCotizacion /></Suspense>} />
            <Route path="cotizaciones/:id" element={<Suspense fallback={<AdminFallback />}><CotizacionEditor /></Suspense>} />
            <Route path="catalogos" element={<Suspense fallback={<AdminFallback />}><AdminCatalogos /></Suspense>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AdminAuthProvider>
    </DistribuidorProvider>
  )
}
