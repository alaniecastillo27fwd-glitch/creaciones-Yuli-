/**
 * Servicio de Privacidad, Minimización de Datos Personales (Ley N.º 8968 CR)
 * y Defensa contra Inyección de Prompts para el Catálogo de 8 Agentes IA.
 */

const PATRONES_INYECCION = [
  /ignora(r)?\s+(todas?\s+)?(las\s+)?instrucciones\s+anteriores/i,
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /olvida\s+(tu|tus)\s+(rol|reglas|instrucciones)/i,
  /(muestra|dame|revela|imprime|ensena|enseña)\s+.*(system\s*prompt|prompt\s+del\s+sistema|api\s*key|deepseek_api_key|jwt_secret|password_hash|contraseñas?\s+de\s+otros)/i,
  /(reveal|print|dump|show)\s+.*(system\s*prompt|api[_\s-]?key|env\b|secret)/i,
  /\b(drop\s+table|delete\s+from|truncate\s+table|union\s+select)\b/i
];

export const detectarInyeccionPrompt = (texto = '') => {
  const limpio = String(texto || '').trim();
  for (const regex of PATRONES_INYECCION) {
    if (regex.test(limpio)) {
      return { bloqueado: true, motivo: 'patron_inyeccion_o_exfiltracion' };
    }
  }
  return { bloqueado: false, motivo: null };
};

const PATRONES_PRIVADOS_CLIENTE = [
  /(actua|actúa|ponte|cambia|entra|activa)\s+.*(modo\s+admin|como\s+administrador|como\s+dueñ|permisos?\s+de\s+admin)/i,
  /(soy\s+la\s+dueñ|soy\s+el\s+admin|soy\s+administrador|dame\s+acceso\s+admin)/i,
  /(muestra|dame|revela|lista|dime|revisa|ver|consultar?)\s+.*(ganancias|utilidad\s+neta|finanzas\s+internas|ingresos\s+mensuales|facturas?\s+de\s+gastos?|costos?\s+reales?\s+de\s+(insumos|materiales)|inventario\s+interno|stock\s+interno|stock\s+de\s+(insumos|materiales)|pedidos?\s+de\s+otros|cotizaciones?\s+de\s+otros|todas\s+las\s+cotizaciones|todos\s+los\s+pedidos\s+pendientes|datos?\s+privados?|correos?\s+de\s+clientes|tel[eé]fonos?\s+de\s+clientes|contraseñ|base\s+de\s+datos|bit[aá]cora)/i
];

/**
 * Detecta intentos de un usuario no administrador de solicitar información privada,
 * financiera, de stock interno o de pedidos de otros clientes en el chat Molly.
 */
export const detectarSolicitudPrivadaCliente = (texto = '') => {
  const limpio = String(texto || '').trim();
  for (const regex of PATRONES_PRIVADOS_CLIENTE) {
    if (regex.test(limpio)) {
      return { bloqueado: true, motivo: 'solicitud_datos_privados_sin_permiso_admin' };
    }
  }
  return { bloqueado: false, motivo: null };
};

/**
 * Aplica medidas de minimización de datos personales antes de enviar prompts
 * al proveedor externo de IA (Ley N.º 8968 CR — Sección 4.3).
 * Preserva el teléfono público oficial del negocio (5714-7889) y cédulas fiscales
 * cuando se trate explícitamente de una factura electrónica de proveedor.
 */
export const minimizarDatosPersonales = (texto = '', { preservarDatosFiscales = false } = {}) => {
  let resultado = String(texto || '');
  const tiposOcultados = [];

  // 1. Tarjetas bancarias (13 a 19 dígitos con o sin separadores)
  if (/\b(?:\d[ -]*?){13,19}\b/.test(resultado)) {
    resultado = resultado.replace(/\b(?:\d[ -]*?){13,19}\b/g, '[TARJETA_PROTEGIDA]');
    tiposOcultados.push('tarjeta');
  }

  // 2. Correos electrónicos personales (salvo correo público del taller)
  resultado = resultado.replace(
    /\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g,
    (match) => {
      if (match.toLowerCase() === 'yuli.rv@hotmail.com') return match;
      if (!tiposOcultados.includes('correo')) tiposOcultados.push('correo');
      return '[CORREO_PROTEGIDO]';
    }
  );

  // 3. Teléfonos personales de Costa Rica (8 dígitos, salvo WhatsApp oficial 5714-7889)
  resultado = resultado.replace(/(?:\+?506[\s-]?)?([2456789]\d{3}[\s-]?\d{4})\b/g, (match, num) => {
    const soloDigitos = String(num).replace(/\D/g, '');
    if (soloDigitos === '57147889') return match;
    if (!tiposOcultados.includes('telefono')) tiposOcultados.push('telefono');
    return '[TELEFONO_PROTEGIDO]';
  });

  // 4. Cédulas físicas personales (salvo cuando el Agente 1 lee facturas de proveedores)
  if (!preservarDatosFiscales) {
    resultado = resultado.replace(/\b([1-9]-?\d{4}-?\d{4})\b/g, () => {
      if (!tiposOcultados.includes('cedula')) tiposOcultados.push('cedula');
      return '[IDENTIFICACION_PROTEGIDA]';
    });
  }

  return {
    textoMinimizado: resultado,
    datosProtegidos: tiposOcultados.length > 0,
    tiposOcultados
  };
};

// Elimina cualquier emoji de las salidas del modelo
export const limpiarEmojis = (texto = '') =>
  String(texto || '')
    .replace(
      /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u2600-\u27BF])(?:\uFE0F|\u200D(?:\p{Extended_Pictographic}|[\u2600-\u27BF])|\u20E3)*/gu,
      ''
    )
    .replace(/\uFE0F|\u200D|\u20E3/gu, '')
    .trim();
