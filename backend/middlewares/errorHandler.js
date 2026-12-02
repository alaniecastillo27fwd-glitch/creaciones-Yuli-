export const notFoundHandler = (req, res, next) => {
  const error = new Error(`Ruta no encontrada: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

export const errorHandler = (err, req, res, next) => {
  // Soporte tanto para err.statusCode como para err.status (ej. express.json() JSON malformado)
  let statusCode = err.statusCode || err.status || 500;
  let mensaje = err.message || 'Error interno del servidor';

  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && statusCode === 400)) {
    statusCode = 400;
    mensaje = 'El cuerpo de la petición no es un JSON válido.';
  } else if (err.name === 'SequelizeValidationError') {
    statusCode = 400;
    mensaje = err.errors.map((e) => e.message).join(', ');
  } else if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    mensaje = 'El registro ya existe (conflicto de valor único).';
  } else if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 400;
    mensaje = 'Referencia inválida a un registro relacionado (llave foránea).';
  } else if (err.name === 'SequelizeDatabaseError') {
    const pgCode = err.original?.code || err.parent?.code;
    if (['22P02', '22003', '23514', '23502'].includes(pgCode)) {
      statusCode = 400;
      mensaje = 'Los datos proporcionados no cumplen con el formato o las restricciones de la base de datos.';
    }
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    mensaje = 'Token de autenticación inválido o expirado.';
  }

  // En producción, evitar filtrar detalles internos de errores 500
  const isDevOrTest = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';
  if (statusCode >= 500 && !isDevOrTest) {
    mensaje = 'Error interno del servidor.';
  }

  return res.status(statusCode).json({
    ok: false,
    status: statusCode,
    mensaje,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};
