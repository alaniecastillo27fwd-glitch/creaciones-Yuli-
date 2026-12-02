import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem('cy_token');
    localStorage.removeItem('cy_usuario');
    setUsuario(null);
  }, []);

  // Verifica la sesión real contra el backend al iniciar
  useEffect(() => {
    const token = localStorage.getItem('cy_token');
    if (!token) {
      setCargando(false);
      return;
    }

    api
      .get('/auth/profile')
      .then((res) => {
        if (res.data?.ok && res.data?.data) {
          const perfil = res.data.data;
          const usuarioVerificado = {
            id_usuario: perfil.id_usuario,
            nombre_completo: perfil.nombre_completo,
            email: perfil.email,
            telefono: perfil.telefono || '',
            rol: perfil.rol_activo || perfil.roles?.[0]?.nombre || 'Cliente'
          };
          setUsuario(usuarioVerificado);
          localStorage.setItem('cy_usuario', JSON.stringify(usuarioVerificado));
        } else {
          logout();
        }
      })
      .catch(() => {
        logout();
      })
      .finally(() => {
        setCargando(false);
      });
  }, [logout]);

  useEffect(() => {
    const handleExpired = () => logout();
    window.addEventListener('cy:session-expired', handleExpired);
    return () => window.removeEventListener('cy:session-expired', handleExpired);
  }, [logout]);

  // Inicio de sesión real (Cliente, Administrador, Colaborador o Auditor) contra PostgreSQL + bcrypt + JWT
  const login = async (email, password) => {
    const response = await api.post('/auth/login', {
      email: email.trim().toLowerCase(),
      password
    });

    const { token, usuario: datosUsuario } = response.data;
    if (!token || !datosUsuario) {
      throw new Error('Respuesta de autenticación incompleta del servidor.');
    }

    localStorage.setItem('cy_token', token);
    localStorage.setItem('cy_usuario', JSON.stringify(datosUsuario));
    setUsuario(datosUsuario);
    return datosUsuario;
  };

  // Registro real de nuevo Cliente con consentimiento explícito Ley N.º 8968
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

    // Inicia sesión automáticamente con JWT real tras registrarse
    const usuarioLogueado = await login(email, password);
    return { ...regResponse.data, usuario: usuarioLogueado };
  };

  // Actualización real de perfil en PostgreSQL (requiere password_actual si cambia contraseña)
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
    const actualizado = res.data?.data;

    if (actualizado) {
      localStorage.setItem('cy_usuario', JSON.stringify(actualizado));
      setUsuario(actualizado);
    }

    return actualizado;
  };

  // Solicitud ARCO real de eliminación de cuenta en tabla solicitudes_eliminacion (Ley N.º 8968)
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
