import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const COLOR_STORAGE_KEY = 'creaciones_yuli_color_mode';
const FONT_STORAGE_KEY = 'creaciones_yuli_font_scale';

export const MODOS_DALTONISMO = [
  {
    id: 'normal',
    nombre: 'Colores originales',
    descripcion: 'Paleta festiva estándar de Creaciones Yuli',
    muestra: ['#007B8A', '#D81B7A', '#FFC107']
  },
  {
    id: 'protanopia',
    nombre: 'Protanopía',
    descripcion: 'Adaptación para dificultad con tonos rojos',
    muestra: ['#2563EB', '#D4A017', '#64748B']
  },
  {
    id: 'deuteranopia',
    nombre: 'Deuteranopía',
    descripcion: 'Adaptación para dificultad con tonos verdes',
    muestra: ['#1D4ED8', '#CA8A04', '#94A3B8']
  },
  {
    id: 'tritanopia',
    nombre: 'Tritanopía',
    descripcion: 'Adaptación para dificultad con azules y amarillos',
    muestra: ['#E11D48', '#0F766E', '#F472B6']
  },
  {
    id: 'acromatopsia',
    nombre: 'Acromatopsia',
    descripcion: 'Visión monocromática en escala de grises nítida',
    muestra: ['#1F2937', '#6B7280', '#D1D5DB']
  },
  {
    id: 'alto-contraste',
    nombre: 'Alto contraste',
    descripcion: 'Colores y bordes reforzados para lectura más clara',
    muestra: ['#004D56', '#9D0D54', '#1C1917']
  }
];

export const TAMANOS_TEXTO = [
  { valor: 85, etiqueta: 'Pequeño' },
  { valor: 100, etiqueta: 'Normal' },
  { valor: 115, etiqueta: 'Grande' },
  { valor: 130, etiqueta: 'Extra' }
];

const ESCALAS_VALIDAS = TAMANOS_TEXTO.map((t) => t.valor);
const IDS_VALIDOS = new Set(MODOS_DALTONISMO.map((m) => m.id));
const AccessibilityContext = createContext(null);

function DaltonismSvgFilters() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      style={{
        position: 'absolute',
        width: 0,
        height: 0,
        overflow: 'hidden',
        pointerEvents: 'none'
      }}
    >
      <defs>
        {/* Protanopía (Rojo - Verde: deficiencia en conos L) */}
        <filter id="yuli-cvd-protanopia" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="
              0.567 0.433 0.000 0 0
              0.558 0.442 0.000 0 0
              0.000 0.242 0.758 0 0
              0.000 0.000 0.000 1 0
            "
          />
        </filter>

        {/* Deuteranopía (Rojo - Verde: deficiencia en conos M) */}
        <filter id="yuli-cvd-deuteranopia" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="
              0.625 0.375 0.000 0 0
              0.700 0.300 0.000 0 0
              0.000 0.300 0.700 0 0
              0.000 0.000 0.000 1 0
            "
          />
        </filter>

        {/* Tritanopía (Azul - Amarillo: deficiencia en conos S) */}
        <filter id="yuli-cvd-tritanopia" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="
              0.950 0.050 0.000 0 0
              0.000 0.433 0.567 0 0
              0.000 0.475 0.525 0 0
              0.000 0.000 0.000 1 0
            "
          />
        </filter>

        {/* Acromatopsia (Escala de grises luminosa con alto contraste) */}
        <filter id="yuli-cvd-acromatopsia" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="
              0.299 0.587 0.114 0 0
              0.299 0.587 0.114 0 0
              0.299 0.587 0.114 0 0
              0.000 0.000 0.000 1 0
            "
          />
        </filter>
      </defs>
    </svg>
  );
}

export function AccessibilityProvider({ children }) {
  const [modoColor, setModoColorState] = useState(() => {
    try {
      const saved = window.localStorage.getItem(COLOR_STORAGE_KEY);
      return saved && IDS_VALIDOS.has(saved) ? saved : 'normal';
    } catch {
      return 'normal';
    }
  });

  const [escalaTexto, setEscalaTextoState] = useState(() => {
    try {
      const saved = Number(window.localStorage.getItem(FONT_STORAGE_KEY));
      return ESCALAS_VALIDAS.includes(saved) ? saved : 100;
    } catch {
      return 100;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (modoColor === 'normal') {
      root.removeAttribute('data-color-mode');
    } else {
      root.setAttribute('data-color-mode', modoColor);
    }

    try {
      window.localStorage.setItem(COLOR_STORAGE_KEY, modoColor);
    } catch {
      // Ignorar si el almacenamiento está deshabilitado
    }
  }, [modoColor]);

  useEffect(() => {
    const root = document.documentElement;
    const basePx = Number(((16 * escalaTexto) / 100).toFixed(2));
    root.style.fontSize = `${basePx}px`;

    try {
      window.localStorage.setItem(FONT_STORAGE_KEY, String(escalaTexto));
    } catch {
      // Ignorar si el almacenamiento está deshabilitado
    }

    return () => {
      root.style.fontSize = '';
    };
  }, [escalaTexto]);

  const setModoColor = useCallback((nuevoModo) => {
    if (IDS_VALIDOS.has(nuevoModo)) {
      setModoColorState(nuevoModo);
    }
  }, []);

  const setEscalaTexto = useCallback((nuevaEscala) => {
    const num = Number(nuevaEscala);
    if (ESCALAS_VALIDAS.includes(num)) {
      setEscalaTextoState(num);
    }
  }, []);

  const aumentarTexto = useCallback(() => {
    setEscalaTextoState((prev) => {
      const idx = ESCALAS_VALIDAS.indexOf(prev);
      if (idx === -1) return 115;
      return ESCALAS_VALIDAS[Math.min(idx + 1, ESCALAS_VALIDAS.length - 1)];
    });
  }, []);

  const disminuirTexto = useCallback(() => {
    setEscalaTextoState((prev) => {
      const idx = ESCALAS_VALIDAS.indexOf(prev);
      if (idx === -1) return 85;
      return ESCALAS_VALIDAS[Math.max(idx - 1, 0)];
    });
  }, []);

  const restablecerAccesibilidad = useCallback(() => {
    setModoColorState('normal');
    setEscalaTextoState(100);
  }, []);

  const modoActual =
    MODOS_DALTONISMO.find((m) => m.id === modoColor) || MODOS_DALTONISMO[0];
  const tamanoActual =
    TAMANOS_TEXTO.find((t) => t.valor === escalaTexto) || TAMANOS_TEXTO[1];
  const tieneFiltroActivo = modoColor !== 'normal' || escalaTexto !== 100;

  return (
    <AccessibilityContext.Provider
      value={{
        modoColor,
        modoActual,
        escalaTexto,
        tamanoActual,
        tieneFiltroActivo,
        setModoColor,
        setEscalaTexto,
        aumentarTexto,
        disminuirTexto,
        restablecerModoColor: restablecerAccesibilidad,
        restablecerAccesibilidad
      }}
    >
      <DaltonismSvgFilters />
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    return {
      modoColor: 'normal',
      modoActual: MODOS_DALTONISMO[0],
      escalaTexto: 100,
      tamanoActual: TAMANOS_TEXTO[1],
      tieneFiltroActivo: false,
      setModoColor: () => {},
      setEscalaTexto: () => {},
      aumentarTexto: () => {},
      disminuirTexto: () => {},
      restablecerModoColor: () => {},
      restablecerAccesibilidad: () => {}
    };
  }
  return ctx;
}
