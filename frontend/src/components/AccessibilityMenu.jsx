import { useState, useRef, useEffect } from 'react';
import {
  MODOS_DALTONISMO,
  TAMANOS_TEXTO,
  useAccessibility
} from '../context/AccessibilityContext';

export default function AccessibilityMenu({ variant = 'topbar' }) {
  const {
    tema,
    esModoOscuro,
    setTema,
    modoColor,
    modoActual,
    escalaTexto,
    tamanoActual,
    tieneFiltroActivo,
    setModoColor,
    setEscalaTexto,
    aumentarTexto,
    disminuirTexto,
    restablecerAccesibilidad
  } = useAccessibility();
  const [abierto, setAbierto] = useState(false);
  const contenedorRef = useRef(null);

  useEffect(() => {
    if (!abierto) return;

    const handleClickOutside = (event) => {
      if (contenedorRef.current && !contenedorRef.current.contains(event.target)) {
        setAbierto(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setAbierto(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [abierto]);

  const esMinimo = escalaTexto <= TAMANOS_TEXTO[0].valor;
  const esMaximo = escalaTexto >= TAMANOS_TEXTO[TAMANOS_TEXTO.length - 1].valor;

  const renderControlTema = () => (
    <div className="p-2.5 rounded-xl bg-surface-container-low/80 border border-outline-variant/70 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
          <span className="material-symbols-outlined text-base text-primary">
            {esModoOscuro ? 'dark_mode' : 'light_mode'}
          </span>
          <span>Apariencia</span>
        </span>
        <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-primary-container text-[11px] font-bold">
          {esModoOscuro ? 'Modo oscuro' : 'Modo claro'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setTema('claro')}
          aria-pressed={tema === 'claro'}
          className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
            tema === 'claro'
              ? 'bg-primary text-on-primary border-primary shadow-xs'
              : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant/70 hover:bg-primary-fixed/60 hover:text-primary'
          }`}
        >
          <span className="material-symbols-outlined text-base">light_mode</span>
          <span>Claro</span>
        </button>

        <button
          type="button"
          onClick={() => setTema('oscuro')}
          aria-pressed={tema === 'oscuro'}
          className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
            tema === 'oscuro'
              ? 'bg-primary text-on-primary border-primary shadow-xs'
              : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant/70 hover:bg-primary-fixed/60 hover:text-primary'
          }`}
        >
          <span className="material-symbols-outlined text-base">dark_mode</span>
          <span>Oscuro</span>
        </button>
      </div>
    </div>
  );

  const renderControlTamanoLetra = () => (
    <div className="p-2.5 rounded-xl bg-surface-container-low/80 border border-outline-variant/70 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
          <span className="material-symbols-outlined text-base text-primary">format_size</span>
          <span>Tamaño de letra</span>
        </span>
        <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-primary-container text-[11px] font-bold">
          {tamanoActual.etiqueta} ({escalaTexto}%)
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={disminuirTexto}
          disabled={esMinimo}
          aria-label="Disminuir tamaño de letra"
          className="flex-1 py-1.5 px-2.5 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-primary-fixed hover:border-primary text-on-surface font-bold text-xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          A− Más pequeña
        </button>
        <button
          type="button"
          onClick={aumentarTexto}
          disabled={esMaximo}
          aria-label="Aumentar tamaño de letra"
          className="flex-1 py-1.5 px-2.5 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-primary-fixed hover:border-primary text-on-surface font-bold text-xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          A+ Más grande
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1">
        {TAMANOS_TEXTO.map((opcion) => {
          const activo = escalaTexto === opcion.valor;
          return (
            <button
              key={opcion.valor}
              type="button"
              onClick={() => setEscalaTexto(opcion.valor)}
              aria-pressed={activo}
              className={`py-1 px-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                activo
                  ? 'bg-primary text-on-primary border-primary shadow-xs'
                  : 'bg-surface-container-lowest text-on-surface-variant border-outline-variant/70 hover:bg-primary-fixed/60 hover:text-primary'
              }`}
            >
              {opcion.etiqueta}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderListaModosColor = () => (
    <div className="space-y-1.5">
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface px-0.5">
        <span className="material-symbols-outlined text-base text-primary">palette</span>
        <span>Tonos de daltonismo y contraste</span>
      </span>

      {MODOS_DALTONISMO.map((modo) => {
        const activo = modoColor === modo.id;
        return (
          <button
            key={modo.id}
            type="button"
            role="menuitemradio"
            aria-checked={activo}
            onClick={() => setModoColor(modo.id)}
            className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
              activo
                ? 'bg-primary-fixed border-primary text-primary-container shadow-xs'
                : 'bg-surface-container-lowest border-outline-variant/60 text-on-surface hover:bg-surface-container-low hover:border-primary/40'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex items-center -space-x-1 shrink-0" aria-hidden="true">
                {modo.muestra.map((hex) => (
                  <span
                    key={hex}
                    className="w-4 h-4 rounded-full border-2 border-white shadow-xs"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
              <div className="min-w-0">
                <span className="block text-xs font-bold leading-tight">{modo.nombre}</span>
                <span className="block text-[11px] text-on-surface-variant leading-tight mt-0.5">
                  {modo.descripcion}
                </span>
              </div>
            </div>
            {activo && (
              <span className="material-symbols-outlined text-lg text-primary shrink-0">
                check_circle
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  if (variant === 'mobile') {
    return (
      <div className="pt-2 border-t border-outline-variant space-y-2">
        <button
          type="button"
          onClick={() => setAbierto((prev) => !prev)}
          aria-expanded={abierto}
          className="w-full flex items-center justify-between px-4 py-2.5 rounded-2xl bg-surface-container-low border border-outline-variant text-on-surface text-sm font-bold cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 flex-wrap">
            <span className="material-symbols-outlined text-lg text-primary">
              accessibility_new
            </span>
            <span>Accesibilidad</span>
            {tieneFiltroActivo && (
              <span className="px-2 py-0.5 rounded-full bg-primary text-on-primary text-[10px] font-bold">
                {esModoOscuro
                  ? 'Oscuro'
                  : modoColor !== 'normal'
                    ? modoActual.nombre
                    : `${escalaTexto}%`}
              </span>
            )}
          </span>
          <span className="material-symbols-outlined text-base text-on-surface-variant">
            {abierto ? 'expand_less' : 'expand_more'}
          </span>
        </button>

        {abierto && (
          <div className="space-y-2.5 pl-1">
            {renderControlTema()}
            {renderControlTamanoLetra()}
            {renderListaModosColor()}
            {tieneFiltroActivo && (
              <button
                type="button"
                onClick={restablecerAccesibilidad}
                className="w-full py-2 rounded-xl border border-secondary text-secondary text-xs font-bold hover:bg-secondary-fixed cursor-pointer"
              >
                Restablecer ajustes
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  const isSidebar = variant === 'sidebar';
  const etiquetaActivaSidebar = esModoOscuro
    ? 'Modo oscuro'
    : modoColor !== 'normal'
      ? `Tono: ${modoActual.nombre}`
      : escalaTexto !== 100
        ? `Letra: ${tamanoActual.etiqueta}`
        : 'Accesibilidad';

  return (
    <div ref={contenedorRef} className="relative">
      <button
        type="button"
        onClick={() => setAbierto((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        title="Accesibilidad: modo claro/oscuro, tamaño de letra y daltonismo"
        aria-label="Abrir opciones de accesibilidad: modo claro u oscuro, tamaño de letra y daltonismo"
        className={
          isSidebar
            ? `w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                tieneFiltroActivo
                  ? 'bg-primary text-on-primary border-primary shadow-sm'
                  : 'bg-surface-container-low hover:bg-primary-fixed text-primary border-outline-variant/80'
              }`
            : `inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                tieneFiltroActivo
                  ? 'bg-primary text-on-primary border-primary shadow-sm'
                  : 'bg-surface-container-low hover:bg-primary-fixed text-primary border-outline-variant/90'
              }`
        }
      >
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <span className="material-symbols-outlined text-[17px] shrink-0">
            accessibility_new
          </span>
          <span className={isSidebar ? 'truncate' : 'hidden xl:inline'}>
            {isSidebar ? etiquetaActivaSidebar : 'Accesibilidad'}
          </span>
        </span>
        {isSidebar && (
          <span className="material-symbols-outlined text-base shrink-0">
            {abierto ? 'chevron_left' : 'chevron_right'}
          </span>
        )}
        {!isSidebar && tieneFiltroActivo && (
          <span
            className="w-2 h-2 rounded-full bg-tertiary-fixed-dim shrink-0"
            aria-hidden="true"
          />
        )}
      </button>

      {abierto && (
        <div
          role="menu"
          aria-label="Opciones de accesibilidad visual: modo claro y oscuro, tamaño de letra y daltonismo"
          className={
            isSidebar
              ? 'fixed left-[282px] top-12 z-[60] w-80 max-w-[calc(100vw-300px)] max-h-[84vh] overflow-y-auto bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-2xl p-3.5 space-y-3'
              : 'absolute right-0 mt-2 z-[60] w-80 max-h-[84vh] overflow-y-auto bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-2xl p-3.5 space-y-3'
          }
        >
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-outline-variant/70">
            <div>
              <p className="text-sm font-bold text-on-surface mb-0 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-base text-primary">
                  visibility
                </span>
                <span>Accesibilidad visual</span>
              </p>
              <p className="text-[11px] text-on-surface-variant mb-0">
                Modo claro/oscuro, letra y tonos de daltonismo
              </p>
            </div>
            {tieneFiltroActivo && (
              <button
                type="button"
                onClick={restablecerAccesibilidad}
                className="text-[11px] font-bold text-secondary hover:underline shrink-0 cursor-pointer bg-transparent border-0"
              >
                Restablecer
              </button>
            )}
          </div>

          {renderControlTema()}
          {renderControlTamanoLetra()}
          {renderListaModosColor()}
        </div>
      )}
    </div>
  );
}
