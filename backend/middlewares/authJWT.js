import jwt from 'jsonwebtoken';

export const authJWT = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      ok: false,
      mensaje: 'Acceso no autorizado: Token Bearer no proporcionado.'
    });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      ok: false,
      mensaje: 'Configuración de autenticación incompleta en el servidor.'
    });
  }

  const token = authHeader.split(' ')[1];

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
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ') || !process.env.JWT_SECRET) {
    return next();
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded?.id_usuario && decoded?.rol) {
      req.usuario = {
        id_usuario: Number(decoded.id_usuario),
        rol: decoded.rol
      };
    }
  } catch {
    // Si el token venció o es inválido, continúa como visitante en rutas públicas de Molly
  }
  return next();
};

export default authJWT;
