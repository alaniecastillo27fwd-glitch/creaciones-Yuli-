export const notFoundHandler = (req, res, next) => {
  const error = new Error(`Ruta no encontrada: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

export const errorHandler = (err, req, res, next) => {
  // Soporte tanto para err.statusCode como para err.status (ej. express.json() cuerpo malformado)
  let statusCode = err.statusCode || err.status || 500;
  let mensaje = err.message || 'Ocurrió un inconveniente temporal. Intenta nuevamente en unos segundos.';

  const rawMsg = String(err.message || '');
  const isConnectionError =
    [
      'SequelizeConnectionRefusedError',
      'SequelizeConnectionError',
      'SequelizeConnectionTimedOutError',
      'SequelizeHostNotFoundError',
      'SequelizeAccessDeniedError'
    ].includes(err.name) ||
    /ECONNREFUSED|ETIMEDOUT|ENOTFOUND|ECONNRESET/i.test(rawMsg);

  if (isConnectionError) {
    console.error('[ERROR CONEXION INTERNA]:', rawMsg);
    statusCode = 503;
    mensaje = 'El servicio está momentáneamente no disponible. Intenta nuevamente en unos segundos.';
  } else if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && statusCode === 400)) {
    statusCode = 400;
    mensaje = 'La información enviada no tiene un formato válido.';
  } else if (err.name === 'SequelizeValidationError') {
    statusCode = 400;
    mensaje = err.errors.map((e) => e.message).join(', ');
  } else if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    mensaje = 'Ya existe un registro con esos mismos datos.';
  } else if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 400;
    mensaje = 'La referencia seleccionada no es válida o ya no existe.';
  } else if (err.name === 'SequelizeDatabaseError') {
    const pgCode = err.original?.code || err.parent?.code;
    if (['22P02', '22003', '23514', '23502', '22001'].includes(pgCode)) {
      statusCode = 400;
      mensaje = 'Algunos datos ingresados no tienen el formato o tamaño esperado.';
    } else {
      console.error('[ERROR INTERNO]:', rawMsg);
      statusCode = 500;
      mensaje = 'Ocurrió un inconveniente temporal al procesar tu solicitud.';
    }
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    mensaje = 'Tu sesión expiró. Por favor inicia sesión nuevamente.';
  } else if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[ERROR INTERNO 500]:', rawMsg);
    mensaje = 'Ocurrió un inconveniente temporal. Intenta nuevamente en unos segundos.';
  }

  return res.status(statusCode).json({
    ok: false,
    status: statusCode,
    mensaje
  });
};
