const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Mínimo 8 caracteres, al menos 1 mayúscula, 1 minúscula y 1 número
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

const METODOS_PAGO_VALIDOS = ['sinpe_movil', 'transferencia', 'efectivo', 'tarjeta'];
const ESTADOS_PEDIDO_VALIDOS = [
  'Pendiente de cotización',
  'pendiente_adelanto',
  'en_produccion',
  'listo_entrega',
  'entregado',
  'cancelado'
];

export const validateNumericId = (paramName = 'id') => (req, res, next) => {
  const raw = req.params[paramName];
  const parsed = Number(raw);

  if (!raw || !Number.isInteger(parsed) || parsed <= 0 || parsed > 2147483647) {
    return res.status(400).json({
      ok: false,
      mensaje: `El parámetro "${paramName}" debe ser un entero positivo válido.`
    });
  }

  next();
};

export const validateRegister = (req, res, next) => {
  const {
    nombre_completo,
    email,
    password,
    acepta_terminos,
    acepta_privacidad
  } = req.body;

  const errores = [];

  if (!nombre_completo || typeof nombre_completo !== 'string' || nombre_completo.trim().length < 3) {
    errores.push('El nombre completo es obligatorio y debe tener al menos 3 caracteres.');
  }

  if (!email || !EMAIL_REGEX.test(String(email).trim())) {
    errores.push('Debe proporcionar un correo electrónico válido.');
  }

  if (!password || !PASSWORD_REGEX.test(String(password))) {
    errores.push(
      'La contraseña debe tener mínimo 8 caracteres, incluyendo al menos una mayúscula, una minúscula y un número.'
    );
  }

  // Gobernanza Ley N.º 8968 CR: Consentimiento informado expreso obligatorio
  if (acepta_terminos !== true || acepta_privacidad !== true) {
    errores.push(
      'Cumplimiento Ley N.º 8968: Es obligatorio aceptar explícitamente los términos y la política de privacidad (acepta_terminos: true, acepta_privacidad: true).'
    );
  }

  if (errores.length > 0) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Datos de registro inválidos.',
      errores
    });
  }

  next();
};

export const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const errores = [];

  if (!email || !EMAIL_REGEX.test(String(email).trim())) {
    errores.push('Debe proporcionar un correo electrónico válido.');
  }

  if (!password || typeof password !== 'string' || password.trim().length === 0) {
    errores.push('La contraseña es obligatoria.');
  }

  if (errores.length > 0) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Datos de inicio de sesión inválidos.',
      errores
    });
  }

  next();
};

export const validateProfileUpdate = (req, res, next) => {
  const { nombre_completo, email, telefono, password_actual, nueva_password } = req.body;
  const errores = [];

  if (nombre_completo !== undefined) {
    const limpio = typeof nombre_completo === 'string' ? nombre_completo.trim() : '';
    if (limpio.length < 3) {
      errores.push('El nombre completo debe tener al menos 3 caracteres.');
    } else if (limpio.length > 120) {
      errores.push('El nombre completo no puede superar los 120 caracteres.');
    }
  }

  if (email !== undefined) {
    const emailLimpio = typeof email === 'string' ? email.trim() : '';
    if (!EMAIL_REGEX.test(emailLimpio) || emailLimpio.length > 150) {
      errores.push('El correo electrónico no tiene un formato válido.');
    }
  }

  if (telefono !== undefined && telefono !== null) {
    if (typeof telefono !== 'string') {
      errores.push('El teléfono debe ser texto válido.');
    } else if (telefono.trim().length > 25) {
      errores.push('El teléfono no puede superar los 25 caracteres.');
    }
  }

  if (nueva_password !== undefined && String(nueva_password).trim().length > 0) {
    if (!password_actual || typeof password_actual !== 'string') {
      errores.push('Debe confirmar su contraseña actual para establecer una nueva contraseña.');
    }
    if (!PASSWORD_REGEX.test(String(nueva_password))) {
      errores.push(
        'La nueva contraseña debe tener mínimo 8 caracteres, incluyendo una mayúscula, una minúscula y un número.'
      );
    }
  }

  if (errores.length > 0) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Datos de actualización de perfil inválidos.',
      errores
    });
  }

  next();
};

export const validateProducto = (req, res, next) => {
  const { id_categoria, nombre, descripcion, precio_base_crc, tiempo_elaboracion_dias } = req.body;
  const errores = [];

  if (!id_categoria || !Number.isInteger(Number(id_categoria)) || Number(id_categoria) <= 0) {
    errores.push('El campo id_categoria es obligatorio y debe ser un entero positivo.');
  }

  if (!nombre || typeof nombre !== 'string' || nombre.trim().length < 3) {
    errores.push('El nombre del producto es obligatorio (mínimo 3 caracteres).');
  }

  if (!descripcion || typeof descripcion !== 'string' || descripcion.trim().length < 5) {
    errores.push('La descripción del producto es obligatoria.');
  }

  if (precio_base_crc === undefined || Number.isNaN(Number(precio_base_crc)) || Number(precio_base_crc) < 0) {
    errores.push('El precio_base_crc debe ser un número mayor o igual a 0.');
  }

  if (
    tiempo_elaboracion_dias !== undefined &&
    (!Number.isInteger(Number(tiempo_elaboracion_dias)) || Number(tiempo_elaboracion_dias) < 0)
  ) {
    errores.push('tiempo_elaboracion_dias debe ser un entero mayor o igual a 0.');
  }

  if (errores.length > 0) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Datos del producto inválidos.',
      errores
    });
  }

  next();
};

export const validateProductoUpdate = (req, res, next) => {
  const { id_categoria, nombre, descripcion, precio_base_crc, tiempo_elaboracion_dias } = req.body;
  const errores = [];

  if (id_categoria !== undefined && (!Number.isInteger(Number(id_categoria)) || Number(id_categoria) <= 0)) {
    errores.push('id_categoria debe ser un entero positivo.');
  }
  if (nombre !== undefined && (typeof nombre !== 'string' || nombre.trim().length < 3)) {
    errores.push('El nombre debe tener al menos 3 caracteres.');
  }
  if (descripcion !== undefined && (typeof descripcion !== 'string' || descripcion.trim().length < 5)) {
    errores.push('La descripción debe tener al menos 5 caracteres.');
  }
  if (precio_base_crc !== undefined && (Number.isNaN(Number(precio_base_crc)) || Number(precio_base_crc) < 0)) {
    errores.push('precio_base_crc debe ser un número mayor o igual a 0.');
  }
  if (
    tiempo_elaboracion_dias !== undefined &&
    (!Number.isInteger(Number(tiempo_elaboracion_dias)) || Number(tiempo_elaboracion_dias) < 0)
  ) {
    errores.push('tiempo_elaboracion_dias debe ser un entero mayor o igual a 0.');
  }

  if (errores.length > 0) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Datos de actualización del producto inválidos.',
      errores
    });
  }

  next();
};

export const validateCategoria = (req, res, next) => {
  const { nombre } = req.body;

  if (!nombre || typeof nombre !== 'string' || nombre.trim().length < 3) {
    return res.status(400).json({
      ok: false,
      mensaje: 'El nombre de la categoría es obligatorio (mínimo 3 caracteres).'
    });
  }

  next();
};

export const validateCategoriaUpdate = (req, res, next) => {
  const { nombre } = req.body;

  if (nombre !== undefined && (typeof nombre !== 'string' || nombre.trim().length < 3)) {
    return res.status(400).json({
      ok: false,
      mensaje: 'El nombre de la categoría debe tener al menos 3 caracteres.'
    });
  }

  next();
};

export const validatePedido = (req, res, next) => {
  const {
    tematica,
    especificaciones,
    especificaciones_personalizadas,
    fecha_deseada,
    fecha_entrega_comprometida,
    metodo_pago,
    porcentaje_adelanto,
    detalles
  } = req.body;

  const detalleTexto = especificaciones_personalizadas || especificaciones || tematica;
  const fechaObjetivo = fecha_entrega_comprometida || fecha_deseada;
  const errores = [];

  if (!detalleTexto || typeof detalleTexto !== 'string' || detalleTexto.trim().length < 5) {
    errores.push('Debe indicar la temática y especificaciones personalizadas del pedido.');
  }

  if (!fechaObjetivo || Number.isNaN(Date.parse(fechaObjetivo))) {
    errores.push('Debe indicar una fecha deseada o fecha de entrega válida (YYYY-MM-DD).');
  }

  if (metodo_pago !== undefined && !METODOS_PAGO_VALIDOS.includes(metodo_pago)) {
    errores.push(`Método de pago inválido. Permitidos: ${METODOS_PAGO_VALIDOS.join(', ')}.`);
  }

  if (porcentaje_adelanto !== undefined) {
    const pct = Number(porcentaje_adelanto);
    if (Number.isNaN(pct) || pct < 50 || pct > 100) {
      errores.push('El porcentaje de adelanto debe estar entre 50 y 100.');
    }
  }

  if (detalles !== undefined) {
    if (!Array.isArray(detalles)) {
      errores.push('El campo detalles debe ser una lista de ítems.');
    } else {
      for (const item of detalles) {
        if (!item?.id_producto || !Number.isInteger(Number(item.id_producto)) || Number(item.id_producto) <= 0) {
          errores.push('Cada ítem en detalles debe incluir un id_producto entero positivo.');
          break;
        }
        if (item.cantidad !== undefined && (!Number.isInteger(Number(item.cantidad)) || Number(item.cantidad) <= 0)) {
          errores.push('Cada ítem en detalles debe tener una cantidad entera mayor a 0.');
          break;
        }
      }
    }
  }

  if (errores.length > 0) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Datos del pedido personalizado inválidos.',
      errores
    });
  }

  next();
};

export const validateEstadoPedido = (req, res, next) => {
  const { estado_pedido, monto_estimado_crc } = req.body;

  if (!estado_pedido || !ESTADOS_PEDIDO_VALIDOS.includes(estado_pedido)) {
    return res.status(400).json({
      ok: false,
      mensaje: `Estado inválido. Valores permitidos: ${ESTADOS_PEDIDO_VALIDOS.join(', ')}.`
    });
  }

  if (
    monto_estimado_crc !== undefined &&
    monto_estimado_crc !== null &&
    monto_estimado_crc !== '' &&
    (Number.isNaN(Number(monto_estimado_crc)) || Number(monto_estimado_crc) < 0)
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: 'El monto_estimado_crc debe ser un número mayor o igual a 0.'
    });
  }

  next();
};

export const validateInsumo = (req, res, next) => {
  const { id_proveedor = 1, nombre_insumo, unidad_medida, stock_actual, stock_minimo, costo_unitario_crc } = req.body;
  const errores = [];

  if (!Number.isInteger(Number(id_proveedor)) || Number(id_proveedor) <= 0) {
    errores.push('El campo id_proveedor debe ser un entero positivo.');
  }

  if (!nombre_insumo || typeof nombre_insumo !== 'string' || nombre_insumo.trim().length < 2) {
    errores.push('El nombre_insumo es obligatorio (mínimo 2 caracteres).');
  }

  if (!unidad_medida || typeof unidad_medida !== 'string' || unidad_medida.trim().length < 1) {
    errores.push('La unidad_medida es obligatoria (ej. pliego, paquete, unidad).');
  }

  if (stock_actual !== undefined && (Number.isNaN(Number(stock_actual)) || Number(stock_actual) < 0)) {
    errores.push('El stock_actual debe ser un número mayor o igual a 0.');
  }

  if (stock_minimo !== undefined && (Number.isNaN(Number(stock_minimo)) || Number(stock_minimo) < 0)) {
    errores.push('El stock_minimo debe ser un número mayor o igual a 0.');
  }

  if (costo_unitario_crc !== undefined && (Number.isNaN(Number(costo_unitario_crc)) || Number(costo_unitario_crc) < 0)) {
    errores.push('El costo_unitario_crc debe ser un número mayor o igual a 0.');
  }

  if (errores.length > 0) {
    return res.status(400).json({
      ok: false,
      mensaje: 'Datos de insumo inválidos.',
      errores
    });
  }

  next();
};
