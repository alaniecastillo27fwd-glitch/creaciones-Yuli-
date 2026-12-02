import axios from 'axios';

const baseURL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? '/api' : 'http://localhost:4000/api');

const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 1. Adjunta automáticamente el token de sesión en cada petición
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('cy_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 2. Maneja sesiones vencidas sin cerrar sesión por errores de confirmación de contraseña
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || '';
    const codigo = error.response?.data?.codigo;
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');
    const isPasswordCheck = codigo === 'PASSWORD_ACTUAL_INCORRECTA';

    if (error.response && error.response.status === 401 && !isAuthAttempt && !isPasswordCheck) {
      localStorage.removeItem('cy_token');
      localStorage.removeItem('cy_usuario');
      window.dispatchEvent(new CustomEvent('cy:session-expired'));
    }
    return Promise.reject(error);
  }
);

export default api;
