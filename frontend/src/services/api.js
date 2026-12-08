import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Maneja sesiones vencidas sin cerrar sesión por errores de confirmación de contraseña
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || '';
    const codigo = error.response?.data?.codigo;
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/logout') ||
      requestUrl.includes('/auth/session');
    const isPasswordCheck = codigo === 'PASSWORD_ACTUAL_INCORRECTA';

    if (error.response && error.response.status === 401 && !isAuthEndpoint && !isPasswordCheck) {
      window.dispatchEvent(new CustomEvent('cy:session-expired'));
    }
    return Promise.reject(error);
  }
);

export default api;
