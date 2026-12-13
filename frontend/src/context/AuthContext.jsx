import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

const limpiarCredencialesLegacyLocalStorage = () => {
  try {
    localStorage.removeItem('cy_token');
    localStorage.removeItem('cy_usuario');
  } catch {
    // Ignorar restricciones de almacenamiento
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
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  const logout = useCallback(async () => {
    limpiarCredencialesLegacyLocalStorage();
    setUsuario(null);
    try {
      await api.post('/auth/logout');
    } catch {
      // Aunque el servidor no responda, el estado local ya cerró sesión
    }
  }, []);

  const refrescarPerfil = useCallback(async () => {
    const res = await api.get('/auth/session', {
      headers: { 'Cache-Control': 'no-cache' },
      params: { _t: Date.now() }
    });

    if (res.data?.ok && res.data?.autenticado && res.data?.data) {
      const usuarioVerificado = normalizarPerfil(res.data.data);
      setUsuario(usuarioVerificado);
      return usuarioVerificado;
    }

    setUsuario(null);
    return null;
  }, []);

  // Limpia cualquier credencial antigua en localStorage y valida la cookie HttpOnly al iniciar
  useEffect(() => {
    limpiarCredencialesLegacyLocalStorage();

    refrescarPerfil()
      .catch(() => {
        setUsuario(null);
      })
      .finally(() => {
        setCargando(false);
      });
  }, [refrescarPerfil]);

  useEffect(() => {
    const handleExpired = () => {
      limpiarCredencialesLegacyLocalStorage();
      setUsuario(null);
    };
    window.addEventListener('cy:session-expired', handleExpired);
    return () => window.removeEventListener('cy:session-expired', handleExpired);
  }, []);

  const login = async (email, password) => {
    limpiarCredencialesLegacyLocalStorage();
    const response = await api.post('/auth/login', {
      email: email.trim().toLowerCase(),
      password
    });

    const { usuario: datosUsuario } = response.data || {};
    if (!datosUsuario) {
      throw new Error('Respuesta de inicio de sesión incompleta del servidor.');
    }

    const normalizado = normalizarPerfil(datosUsuario);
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
    version_politica = 'v2.0-2026'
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

    if (regResponse.data?.usuario) {
      const normalizado = normalizarPerfil(regResponse.data.usuario);
      setUsuario(normalizado);
      return { ...regResponse.data, usuario: normalizado };
    }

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

    const actualizado = normalizarPerfil(res.data.data);
    setUsuario(actualizado);
    window.dispatchEvent(new CustomEvent('cy:profile-updated', { detail: actualizado }));
    return actualizado;
  };

  const solicitarEliminacionCuenta = async ({
    email_confirmacion,
    password_actual,
    confirmacion_identidad,
    motivo_solicitud
  }) => {
    const res = await api.post('/auth/delete-request', {
      email_confirmacion,
      password_actual,
      confirmacion_identidad,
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
