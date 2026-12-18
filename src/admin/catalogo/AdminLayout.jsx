import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAdminAuth } from './AdminAuthContext'
import './AdminLayout.css'

export default function AdminLayout() {
  const { email, esDueno, loading, signOut } = useAdminAuth()
  const location = useLocation()

  if (loading) return null
  if (!email) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  // El vendedor solo trabaja en cotizaciones (la base también se lo impide; esto evita pantallas vacías).
  const p = location.pathname
  const permitidoVendedor = p.startsWith('/admin/cotizaciones') && !p.startsWith('/admin/cotizaciones/ajustes')
  if (!esDueno && !permitidoVendedor) return <Navigate to="/admin/cotizaciones" replace />

  return (
    <div className="adm-app">
      <aside className="adm-sidebar">
        <div className="adm-sidebar-header">
          <div className="adm-sidebar-logo">Brendell</div>
          <div className="adm-sidebar-sub">Admin</div>
        </div>

        {esDueno && <div className="adm-nav-section">
          <NavLink to="/admin" end className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">⌂</span> Dashboard
          </NavLink>
        </div>}

        {esDueno && <div className="adm-nav-section">
          <div className="adm-nav-label">CATÁLOGO</div>
          <NavLink to="/admin/productos" end className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">▤</span> Productos
          </NavLink>
          <NavLink to="/admin/productos/modelos" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">⊞</span> Modelos
          </NavLink>
          <NavLink to="/admin/productos/medidas" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">📐</span> Medidas
          </NavLink>
          <NavLink to="/admin/productos/telas" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">▦</span> Telas y categorías
          </NavLink>
          <NavLink to="/admin/productos/colecciones" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">◫</span> Colecciones
          </NavLink>
          <NavLink to="/admin/productos/colores" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">●</span> Colores
          </NavLink>
          <NavLink to="/admin/productos/precios" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">$</span> Precios
          </NavLink>
        </div>}

        <div className="adm-nav-section">
          <div className="adm-nav-label">VENTAS</div>
          <NavLink to="/admin/ventas" end className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">🧾</span> Ventas
          </NavLink>
          <NavLink to="/admin/ventas/nueva" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">＋</span> Nueva venta
          </NavLink>
        </div>

        <div className="adm-nav-section">
          <div className="adm-nav-label">DIBUJOS</div>
          <NavLink to="/admin/plantas" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">📐</span> Vistas de planta
          </NavLink>
        </div>

        <div className="adm-nav-section">
          <div className="adm-nav-label">COTIZACIONES</div>
          <NavLink to="/admin/cotizaciones" end className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">📄</span> Cotizaciones
          </NavLink>
          <NavLink to="/admin/cotizaciones/nueva" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">＋</span> Nueva cotización
          </NavLink>
          <NavLink to="/admin/cotizaciones/clientes" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">👥</span> Clientes
          </NavLink>
          {esDueno && <NavLink to="/admin/cotizaciones/ajustes" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">⚙</span> Ajustes de cotización
          </NavLink>}
          <NavLink to="/m" className="adm-nav-item"><span className="adm-nav-icon">📱</span> Cotizador del celular</NavLink>
        </div>

        {esDueno && <><div className="adm-nav-section">
          <div className="adm-nav-label">CONTENIDO</div>
          <div className="adm-nav-item adm-disabled"><span className="adm-nav-icon">▧</span> Páginas</div>
          <div className="adm-nav-item adm-disabled"><span className="adm-nav-icon">▭</span> Banners</div>
          <div className="adm-nav-item adm-disabled"><span className="adm-nav-icon">💬</span> Testimonios</div>
          <div className="adm-nav-item adm-disabled"><span className="adm-nav-icon">✦</span> Inspiración</div>
        </div>

        <div className="adm-nav-section">
          <div className="adm-nav-label">SALES TOOLS</div>
          <NavLink to="/admin/sales" end className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">⌂</span> Dashboard
          </NavLink>
          <NavLink to="/admin/sales/prospectos" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">🎯</span> Prospectos
          </NavLink>
          <NavLink to="/admin/sales/prospector" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">🔎</span> Prospector
          </NavLink>
          <NavLink to="/admin/sales/campanas" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">📣</span> Campañas
          </NavLink>
          <div className="adm-nav-item adm-disabled"><span className="adm-nav-icon">🏢</span> Empresas</div>
        </div>

        <div className="adm-nav-section">
          <div className="adm-nav-label">CONFIGURACIÓN</div>
          <NavLink to="/admin/distribuidores" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">🏪</span> Distribuidores
          </NavLink>
          <NavLink to="/admin/catalogos" className={({ isActive }) => `adm-nav-item ${isActive ? 'adm-active' : ''}`}>
            <span className="adm-nav-icon">⇩</span> Descargas
          </NavLink>
          <div className="adm-nav-item adm-disabled"><span className="adm-nav-icon">⚙</span> Ajustes</div>
          <div className="adm-nav-item adm-disabled"><span className="adm-nav-icon">▣</span> Roles</div>
        </div></>}

        <NavLink to="/" className="adm-sidebar-footer">← Volver al sitio</NavLink>
        <button type="button" className="adm-sidebar-footer" onClick={signOut}>⏻ Cerrar sesión ({email})</button>
      </aside>

      <main className="adm-main">
        <Outlet />
      </main>
    </div>
  )
}
