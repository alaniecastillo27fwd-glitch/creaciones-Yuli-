import jwt from 'jsonwebtoken';
import { AUTH_COOKIE_NAME, parseCookies } from '../utils/authCookies.js';

const extraerToken = (req) => {
  const cookies = parseCookies(req.headers?.cookie);
  if (cookies[AUTH_COOKIE_NAME]) {
    return cookies[AUTH_COOKIE_NAME];
  }

  const authHeader = req.headers?.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }

  return null;
};

export const authJWT = (req, res, next) => {
  const token = extraerToken(req);

  if (!token) {
    return res.status(401).json({
      ok: false,
      mensaje: 'Acceso no autorizado: Token Bearer no proporcionado ni cookie de sesión activa.'
    });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      ok: false,
      mensaje: 'Configuración de autenticación incompleta en el servidor.'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded?.id_usuario || !decoded?.rol) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Token malformado o incompleto. Inicie sesión nuevamente.'
      });
    }

    req.usuario = {
      id_usuario: Number(decoded.id_usuario),
      rol: decoded.rol
    };

    next();
  } catch {
    return res.status(401).json({
      ok: false,
      mensaje: 'Token inválido o expirado. Inicie sesión nuevamente.'
    });
  }
};

export const optionalAuthJWT = (req, res, next) => {
  const token = extraerToken(req);
  if (!token || !process.env.JWT_SECRET) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded?.id_usuario && decoded?.rol) {
      req.usuario = {
        id_usuario: Number(decoded.id_usuario),
        rol: decoded.rol
      };
    }
  } catch {
    // Si la cookie o token venció, continúa como visitante en rutas públicas
  }
  return next();
};

export default authJWT;
