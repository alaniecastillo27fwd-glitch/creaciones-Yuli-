import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

const leerUsuarioGuardado = () => {
  try {
    const token = localStorage.getItem('cy_token');
    const raw = localStorage.getItem('cy_usuario');
    if (!token || !raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.id_usuario ? parsed : null;
  } catch {
    return null;
  }
};

const normalizarPerfil = (perfil) => ({
  id_usuario: perfil.id_usuario,
  nombre_completo: perfil.nombre_completo || '',
  email: perfil.email || '',
  telefono: perfil.telefono || '',
  rol: perfil.rol || perfil.rol_activo || perfil.roles?.[0]?.nombre || 'Cliente',
  updated_at: perfil.updated_at || null
});

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(leerUsuarioGuardado);
  const [cargando, setCargando] = useState(() => Boolean(localStorage.getItem('cy_token')));

  const logout = useCallback(() => {
    localStorage.removeItem('cy_token');
    localStorage.removeItem('cy_usuario');
    setUsuario(null);
  }, []);

  const refrescarPerfil = useCallback(async () => {
    const token = localStorage.getItem('cy_token');
    if (!token) {
      setUsuario(null);
      return null;
    }

    const res = await api.get('/auth/profile', {
      headers: { 'Cache-Control': 'no-cache' },
      params: { _t: Date.now() }
    });

    if (res.data?.ok && res.data?.data) {
      const usuarioVerificado = normalizarPerfil(res.data.data);
      setUsuario(usuarioVerificado);
      localStorage.setItem('cy_usuario', JSON.stringify(usuarioVerificado));
      return usuarioVerificado;
    }

    logout();
    return null;
  }, [logout]);

  // Verifica y sincroniza la sesión real al iniciar la aplicación
  useEffect(() => {
    const token = localStorage.getItem('cy_token');
    if (!token) {
      setCargando(false);
      return;
    }

    refrescarPerfil()
      .catch((error) => {
        // Solo cerrar sesión si el servidor rechazó el acceso (401/403/404)
        const status = error?.response?.status;
        if (status === 401 || status === 403 || status === 404) {
          logout();
        }
      })
      .finally(() => {
        setCargando(false);
      });
  }, [refrescarPerfil, logout]);

  useEffect(() => {
    const handleExpired = () => logout();
    window.addEventListener('cy:session-expired', handleExpired);
    return () => window.removeEventListener('cy:session-expired', handleExpired);
  }, [logout]);

  const login = async (email, password) => {
    const response = await api.post('/auth/login', {
      email: email.trim().toLowerCase(),
      password
    });

    const { token, usuario: datosUsuario } = response.data;
    if (!token || !datosUsuario) {
      throw new Error('Respuesta de inicio de sesión incompleta del servidor.');
    }

    const normalizado = normalizarPerfil(datosUsuario);
    localStorage.setItem('cy_token', token);
    localStorage.setItem('cy_usuario', JSON.stringify(normalizado));
    setUsuario(normalizado);
    return normalizado;
  };

  const register = async ({
    nombre_completo,
    email,
    telefono,
    password,
    acepta_privacidad,
    acepta_terminos,
    version_politica = 'v1.0-2026'
  }) => {
    const regResponse = await api.post('/auth/register', {
      nombre_completo: nombre_completo.trim(),
      email: email.trim().toLowerCase(),
      telefono: telefono ? telefono.trim() : null,
      password,
      acepta_privacidad: Boolean(acepta_privacidad),
      acepta_terminos: Boolean(acepta_terminos),
      version_politica
    });

    const usuarioLogueado = await login(email, password);
    return { ...regResponse.data, usuario: usuarioLogueado };
  };

  const actualizarPerfil = async ({
    nombre_completo,
    email,
    telefono,
    password_actual,
    nueva_password
  }) => {
    const payload = {
      nombre_completo: nombre_completo.trim(),
      email: email.trim().toLowerCase(),
      telefono: telefono !== undefined ? telefono.trim() : ''
    };

    if (nueva_password && nueva_password.trim().length > 0) {
      payload.password_actual = password_actual;
      payload.nueva_password = nueva_password.trim();
    }

    const res = await api.put('/auth/profile', payload);
    if (!res.data?.ok || !res.data?.data) {
      throw new Error(res.data?.mensaje || 'No se pudo confirmar el guardado del perfil.');
    }

    if (res.data.token) {
      localStorage.setItem('cy_token', res.data.token);
    }

    const actualizado = normalizarPerfil(res.data.data);
    localStorage.setItem('cy_usuario', JSON.stringify(actualizado));
    setUsuario(actualizado);
    window.dispatchEvent(new CustomEvent('cy:profile-updated', { detail: actualizado }));
    return actualizado;
  };

  const solicitarEliminacionCuenta = async ({ password_actual, motivo_solicitud }) => {
    const res = await api.post('/auth/delete-request', {
      password_actual,
      motivo_solicitud
    });
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        rol: usuario?.rol || null,
        estaAutenticado: Boolean(usuario),
        cargando,
        login,
        register,
        refrescarPerfil,
        actualizarPerfil,
        solicitarEliminacionCuenta,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider.');
  }
  return context;
};
