// Cabeceras HTTP de endurecimiento básico (sin dependencias adicionales)
export const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  next();
};

// Rate limiter en memoria por IP para rutas sensibles (login / registro)
export const createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 30 } = {}) => {
  const hits = new Map();

  return (req, res, next) => {
    if (process.env.NODE_ENV === 'test') {
      return next();
    }

    const ip = req.ip || 'unknown';
    const now = Date.now();
    const record = hits.get(ip);

    if (!record || now > record.resetAt) {
      hits.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    record.count += 1;
    if (record.count > max) {
      return res.status(429).json({
        ok: false,
        mensaje: 'Demasiados intentos desde esta dirección. Inténtalo nuevamente en unos minutos.'
      });
    }

    next();
  };
};
