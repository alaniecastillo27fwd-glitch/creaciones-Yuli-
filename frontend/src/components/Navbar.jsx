import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLayout } from '../context/LayoutContext';
import BrandLogo from './BrandLogo';
import AccessibilityMenu from './AccessibilityMenu';

function IconoBarraIzquierda() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <rect x="3" y="4" width="6.5" height="16" rx="2" fill="currentColor" fillOpacity="0.25" />
      <line x1="9.5" y1="4" x2="9.5" y2="20" />
    </svg>
  );
}

function IconoBarraArriba() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <rect x="3" y="4" width="18" height="5.5" rx="2" fill="currentColor" fillOpacity="0.25" />
      <line x1="3" y1="9.5" x2="21" y2="9.5" />
    </svg>
  );
}

export default function Navbar() {
  const { usuario, rol, estaAutenticado, logout } = useAuth();
  const { esBarraLateral, cambiarPosicionBarra } = useLayout();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuAbierto(false);
    navigate('/');
  };

  const navItems = [
    { to: '/', label: 'Inicio', icon: 'home', end: true },
    { to: '/catalogo', label: 'Catálogo & Piñatas', icon: 'storefront' },
    ...(estaAutenticado && rol === 'Cliente'
      ? [{ to: '/cliente', label: 'Muro & Pedidos', mobileLabel: 'Mis Pedidos', icon: 'shopping_bag' }]
      : []),
    ...(estaAutenticado && rol === 'Administrador'
      ? [
          {
            to: '/admin',
            label: 'Administración',
            fullLabel: 'Panel de Administración',
            mobileLabel: 'Panel Admin',
            icon: 'admin_panel_settings'
          }
        ]
      : []),
    ...(estaAutenticado && (rol === 'Colaborador' || rol === 'Administrador')
      ? [{ to: '/colaborador', label: 'Taller & Stock', icon: 'inventory_2' }]
      : []),
    ...(estaAutenticado && (rol === 'Auditor' || rol === 'Administrador')
      ? [{ to: '/auditor', label: 'Auditoría Ley 8968', icon: 'verified_user' }]
      : []),
    ...(estaAutenticado ? [{ to: '/perfil', label: 'Mi Perfil', icon: 'person' }] : [])
  ];

  const navPillClass = ({ isActive }) =>
    isActive
      ? 'px-3.5 py-2 rounded-full bg-primary-container text-on-primary-container font-semibold text-xs xl:text-sm shadow-sm transition-all whitespace-nowrap'
      : 'px-3.5 py-2 rounded-full text-on-surface-variant hover:text-primary hover:bg-primary-fixed/60 font-semibold text-xs xl:text-sm transition-all whitespace-nowrap';

  const sideLinkClass = ({ isActive }) =>
    isActive
      ? 'flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-primary-container text-on-primary-container font-bold text-sm shadow-sm transition-all'
      : 'flex items-center gap-3 px-4 py-2.5 rounded-2xl text-on-surface-variant hover:text-primary hover:bg-primary-fixed/70 font-semibold text-sm transition-all';

  return (
    <>
      {/* =====================================================================
          MODO BARRA LATERAL IZQUIERDA (ESCRITORIO >= 1024px)
          ===================================================================== */}
      {esBarraLateral && (
        <aside
          aria-label="Barra lateral de navegación"
          className="hidden lg:flex fixed top-0 left-0 h-screen w-[272px] z-50 bg-surface/98 backdrop-blur-xl border-r border-outline-variant/80 shadow-[4px_0_24px_rgba(41,37,36,0.06)] flex-col justify-between"
        >
          {/* Marca + Selector para regresar barra arriba */}
          <div className="p-4 border-b border-outline-variant/60 space-y-3">
            <Link
              to="/"
              onClick={() => setMenuAbierto(false)}
              className="flex items-center gap-3 group"
            >
              <BrandLogo size="header" />
              <div className="flex flex-col min-w-0">
                <span className="font-headline-md text-xl font-bold tracking-tight text-primary leading-tight truncate">
                  Creaciones Yuli
                </span>
                <span className="text-[10px] text-secondary tracking-widest uppercase font-bold mt-0.5 truncate">
                  Arte Hecho con Amor
                </span>
              </div>
            </Link>

            <div className="space-y-2">
              <button
                type="button"
                onClick={cambiarPosicionBarra}
                title="Mover la barra de navegación hacia arriba"
                aria-label="Mover la barra de navegación hacia arriba"
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-surface-container-low hover:bg-primary-fixed text-primary border border-outline-variant/80 text-xs font-bold transition-all cursor-pointer"
              >
                <IconoBarraArriba />
                <span>Pasar barra arriba</span>
              </button>

              <AccessibilityMenu variant="sidebar" />
            </div>
          </div>

          {/* Enlaces Verticales */}
          <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1.5">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={sideLinkClass}>
                <span className="material-symbols-outlined text-[20px] shrink-0">{item.icon}</span>
                <span className="truncate">{item.fullLabel || item.label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Pie de Barra Lateral: WhatsApp + Sesión */}
          <div className="p-4 border-t border-outline-variant/60 bg-surface-container-low/70 space-y-2.5">
            <a
              href="https://wa.me/50657147889?text=Hola%20Creaciones%20Yuli,%20deseo%20cotizar%20una%20creaci%C3%B3n%20personalizada"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-container shadow-sm transition-all text-sm font-semibold"
            >
              <span className="material-symbols-outlined text-base">chat</span>
              <span>WhatsApp 5714-7889</span>
            </a>

            {!estaAutenticado ? (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  className="text-center px-3 py-2 rounded-full border border-primary text-primary hover:bg-primary-fixed text-xs font-bold transition-all"
                >
                  Ingresar
                </Link>
                <Link
                  to="/registro"
                  className="text-center px-3 py-2 rounded-full bg-secondary text-on-secondary hover:bg-[#A3125B] text-xs font-bold shadow-sm transition-all"
                >
                  Crear Cuenta
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="px-3.5 py-2 rounded-2xl bg-primary-fixed/80 border border-primary/20 text-center">
                  <p className="text-xs font-bold text-primary-container truncate mb-0">
                    {usuario.nombre_completo}
                  </p>
                  <p className="text-[11px] font-semibold text-primary truncate mb-0">{rol}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-secondary text-on-secondary hover:bg-[#A3125B] text-xs font-bold transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">logout</span>
                  <span>Salir</span>
                </button>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* =====================================================================
          MODO BARRA SUPERIOR (Y CABECERA MÓVIL SIEMPRE VISIBLE EN < 1024px)
          ===================================================================== */}
      <header
        className={`sticky top-0 w-full z-50 bg-surface/95 backdrop-blur-xl border-b border-outline-variant/60 shadow-[0_2px_12px_rgba(41,37,36,0.05)] ${
          esBarraLateral ? 'lg:hidden' : ''
        }`}
      >
        <div className="min-h-[5rem] max-w-[1400px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-3 py-2">
          {/* Identidad Oficial Creaciones Yuli */}
          <Link
            to="/"
            onClick={() => setMenuAbierto(false)}
            className="flex items-center gap-2.5 group shrink-0"
          >
            <BrandLogo size="header" />
            <div className="flex flex-col">
              <span className="font-headline-md text-lg sm:text-xl font-bold tracking-tight text-primary leading-none whitespace-nowrap">
                Creaciones Yuli
              </span>
              <span className="text-[10px] text-secondary tracking-widest uppercase font-bold mt-1 whitespace-nowrap">
                Arte Hecho con Amor
              </span>
            </div>
          </Link>

          {/* Navegación Desktop (Stitch Pill Nav) */}
          <nav className="hidden lg:flex items-center gap-1 flex-wrap justify-center">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navPillClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Acciones Derecha: Accesibilidad + Cambiar a Lateral + WhatsApp + Sesión */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <AccessibilityMenu variant="topbar" />

            <button
              type="button"
              onClick={cambiarPosicionBarra}
              title="Mover la barra al lado izquierdo"
              aria-label="Mover la barra al lado izquierdo"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-surface-container-low hover:bg-primary-fixed text-primary border border-outline-variant/90 text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
            >
              <IconoBarraIzquierda />
              <span className="hidden xl:inline">Lateral</span>
            </button>

            <a
              href="https://wa.me/50657147889?text=Hola%20Creaciones%20Yuli,%20deseo%20cotizar%20una%20creaci%C3%B3n%20personalizada"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-primary text-on-primary hover:bg-primary-container shadow-sm transition-all text-xs xl:text-sm font-semibold whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-base">chat</span>
              <span>5714-7889</span>
            </a>

            {!estaAutenticado ? (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-full border border-primary text-primary hover:bg-primary-fixed text-xs xl:text-sm font-bold transition-all whitespace-nowrap"
                >
                  Ingresar
                </Link>
                <Link
                  to="/registro"
                  className="px-3.5 py-2 rounded-full bg-secondary text-on-secondary hover:bg-[#A3125B] text-xs xl:text-sm font-bold shadow-sm transition-all whitespace-nowrap"
                >
                  Crear Cuenta
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="px-3 py-1.5 rounded-full bg-primary-fixed text-primary-container text-xs font-bold border border-primary/20 whitespace-nowrap">
                  {usuario.nombre_completo} • {rol}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3.5 py-1.5 rounded-full bg-secondary text-on-secondary hover:bg-[#A3125B] text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
                >
                  Salir
                </button>
              </div>
            )}
          </div>

          {/* Botón Menú Hamburguesa Móvil */}
          <button
            type="button"
            aria-label="Abrir menú de navegación"
            onClick={() => setMenuAbierto((prev) => !prev)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-primary text-on-primary text-sm font-bold shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">
              {menuAbierto ? 'close' : 'menu'}
            </span>
            <span>{menuAbierto ? 'Cerrar' : 'Menú'}</span>
          </button>
        </div>

        {/* Menú Desplegable Móvil */}
        {menuAbierto && (
          <div className="lg:hidden bg-surface-container-lowest border-t border-outline-variant px-6 py-4 flex flex-col gap-2.5 shadow-lg">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={navPillClass}
                onClick={() => setMenuAbierto(false)}
              >
                {item.mobileLabel || item.label}
              </NavLink>
            ))}

            <AccessibilityMenu variant="mobile" />

            <div className="pt-2 border-t border-outline-variant flex flex-wrap gap-2">
              {!estaAutenticado ? (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuAbierto(false)}
                    className="flex-1 text-center px-4 py-2 rounded-full border border-primary text-primary font-bold text-sm"
                  >
                    Ingresar
                  </Link>
                  <Link
                    to="/registro"
                    onClick={() => setMenuAbierto(false)}
                    className="flex-1 text-center px-4 py-2 rounded-full bg-secondary text-on-secondary font-bold text-sm"
                  >
                    Crear Cuenta
                  </Link>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full px-4 py-2 rounded-full bg-secondary text-on-secondary font-bold text-sm"
                >
                  Cerrar sesión ({usuario.nombre_completo})
                </button>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
