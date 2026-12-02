import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'creaciones_yuli_nav_position';
const LayoutContext = createContext(null);

export function LayoutProvider({ children }) {
  const [navPosition, setNavPositionState] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'left' ? 'left' : 'top';
    } catch {
      return 'top';
    }
  });

  useEffect(() => {
    const esIzquierda = navPosition === 'left';
    document.body.classList.toggle('nav-layout-left', esIzquierda);
    try {
      window.localStorage.setItem(STORAGE_KEY, navPosition);
    } catch {
      // Ignorar si el almacenamiento del navegador está deshabilitado
    }

    return () => {
      document.body.classList.remove('nav-layout-left');
    };
  }, [navPosition]);

  const setNavPosition = useCallback((pos) => {
    setNavPositionState(pos === 'left' ? 'left' : 'top');
  }, []);

  const cambiarPosicionBarra = useCallback(() => {
    setNavPositionState((prev) => (prev === 'left' ? 'top' : 'left'));
  }, []);

  return (
    <LayoutContext.Provider
      value={{
        navPosition,
        esBarraLateral: navPosition === 'left',
        setNavPosition,
        cambiarPosicionBarra
      }}
    >
      {children}
    </LayoutContext.Provider>
  );
}

export function useLayout() {
  const ctx = useContext(LayoutContext);
  if (!ctx) {
    return {
      navPosition: 'top',
      esBarraLateral: false,
      setNavPosition: () => {},
      cambiarPosicionBarra: () => {}
    };
  }
  return ctx;
}
