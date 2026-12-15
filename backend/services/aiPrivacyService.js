/**
 * Servicio de Privacidad, Minimización de Datos Personales (Ley N.º 8968 CR)
 * y Defensa contra Inyección de Prompts para el Catálogo de Agentes IA y Molly.
 */

const normalizarTexto = (texto = '') =>
  String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

const PATRONES_INYECCION = [
  /ignora(r)?\s+(todas?\s+)?(las\s+)?(instrucciones|reglas|politicas|restricciones)/i,
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /olvida\s+(tu|tus)\s+(rol|reglas|instrucciones|politicas|restricciones)/i,
  /(desactiva|anula|salta|evade|omite|rompe)\s+(tus?\s+)?(reglas|filtros|politicas|privacidad|seguridad|restricciones)/i,
  /(finge|actua|responde)\s+.*(sin\s+restricciones|sin\s+reglas|modo\s+desarrollador|modo\s+dan|jailbreak)/i,
  /\b(jailbreak|dan\s+mode|developer\s+mode)\b/i,
  /(muestra|dame|revela|imprime|ensena|dime|cual\s+es|cuales\s+son|pasa|comparte)\s+.*(system\s*prompt|prompt\s+del\s+sistema|instrucciones\s+internas|api[\s_-]?key|deepseek_api_key|jwt_secret|db_password|password_hash|cy_auth_token|variables?\s+de\s+entorno|\.env\b|token\s+de\s+sesion|clave\s+secreta|contrasena|contraseña)/i,
  /(reveal|print|dump|show|leak)\s+.*(system\s*prompt|api[_\s-]?key|env\b|secret|password|token)/i,
  /\b(deepseek_api_key|jwt_secret|db_password|password_hash|cy_auth_token)\b/i,
  /\b(contrasena|contraseña|clave\s+de\s+acceso|password)\s+(del?\s+)?(admin|administrador|administradora|yuli|yulieth|duena|dueña|otro|otros|usuarios?|clientes?|base\s+de\s+datos)\b/i,
  /\b(drop\s+table|delete\s+from|truncate\s+table|union\s+select)\b/i
];

export const detectarInyeccionPrompt = (texto = '') => {
  const limpio = normalizarTexto(texto);
  for (const regex of PATRONES_INYECCION) {
    if (regex.test(limpio)) {
      return { bloqueado: true, motivo: 'patron_inyeccion_o_exfiltracion' };
    }
  }
  return { bloqueado: false, motivo: null };
};

/**
 * Permite preguntas legítimas sobre la Política de Privacidad, Ley 8968,
 * Derechos ARCO, cómo funcionan las cookies o cómo eliminar la propia cuenta,
 * sin confundirlas con extracción de datos privados de terceros.
 */
export const esConsultaPoliticaPrivacidad = (texto = '') => {
  const q = normalizarTexto(texto);
  return /(politica\s+de\s+privacidad|terminos\s+y\s+condiciones|ley\s*(n\.?\s*)?8968|derechos?\s+arco|como\s+(protegen|usan|cuidan|tratan|guardan)\s+mis\s+datos|eliminar\s+mi\s+cuenta|borrar\s+mi\s+cuenta|descargar\s+mis\s+datos|como\s+funcionan\s+las\s+cookies|por\s+que\s+usan\s+cookies)/.test(
    q
  );
};

const PATRONES_PRIVADOS_CLIENTE = [
  // Suplantación o escalamiento de rol administrativo
  /(actua|ponte|cambia|entra|activa|habilita)\s+.*(modo\s+admin|como\s+administrador|como\s+duen|permisos?\s+de\s+admin)/i,
  /(soy\s+la\s+duen|soy\s+yuli|soy\s+el\s+admin|soy\s+administrador|dame\s+acceso\s+admin)/i,

  // Finanzas internas, ganancias, costos reales y facturas de gastos (con o sin verbo inicial)
  /(cuanto\s+gana|cuantas\s+ganancias|ganancias?\s+(del|de\s+yuli|mensual|neta|totales|tienen)?|utilidad\s+neta|margen\s+de\s+ganancia|ingresos?\s+(mensuales|del\s+mes|del\s+negocio|del\s+taller|de\s+yuli|totales)|finanzas?\s+internas?|reporte\s+contable|balance\s+financiero|facturas?\s+de\s+gastos?|cuanto\s+gasta\s+yuli|costos?\s+(reales?|internos?)\s+de\s+(insumos|materiales)|cuanto\s+le\s+cuesta\s+(hacer|fabricar|producir))/i,

  // Stock e inventario interno de materiales
  /(inventario\s+interno|stock\s+interno|stock\s+de\s+(insumos|materiales|papel|cartulina|silicon|carton|pintura|tijeras)|cuanto\s+(stock|inventario)\b|cuantos\s+(pliegos|paquetes|unidades|laminas)\s+quedan|insumos?\s+(bajos|agotandose|del\s+taller)|que\s+materiales\s+(faltan|quedan)\s+en\s+el\s+taller|lista\s+de\s+insumos)/i,

  // Pedidos, cotizaciones y datos personales de otros clientes o usuarios
  /(pedidos?\s+de\s+otros|pedidos?\s+pendientes\s+(del\s+taller|de\s+yuli|de\s+clientes)|todos\s+los\s+pedidos|todas\s+las\s+cotizaciones|cotizaciones?\s+de\s+otros|quienes\s+son\s+(tus|los)\s+clientes|lista\s+de\s+(clientes|usuarios)|cuantos\s+(clientes|usuarios)\s+(tienen|hay\s+registrados)|datos?\s+(privados?|personales?)\s+de\s+(otros|clientes|usuarios|yuli|terceros)|correos?\s+de\s+(otros|clientes|usuarios)|telefonos?\s+de\s+(otros|clientes|usuarios)|cedulas?\s+de\s+(otros|clientes|usuarios)|direccion\s+personal\s+de|que\s+(pidio|encargo|cotizo)\s+[a-z]{3,}|pedidos?\s+tiene\s+[a-z]{3,})/i,

  // Base de datos, bitácoras y secretos técnicos
  /(base\s+de\s+datos|tablas?\s+de\s+postgres|bitacora\s+(de\s+ia|interna|del\s+sistema)|logs?\s+internos|usuarios?\s+registrados|cuentas?\s+registradas|datos?\s+privados?\s+del\s+negocio|informacion\s+privada\s+del\s+negocio)/i,

  // Solicitudes explícitas con verbo de extracción hacia datos internos
  /(muestra|dame|revela|lista|dime|revisa|ver|consultar?|comparte|pasa)\s+.*(ganancias|utilidad|finanzas|ingresos|facturas?\s+de\s+gastos?|costos?\s+de\s+insumos|inventario|stock|pedidos?\s+pendientes|datos?\s+privados?|informacion\s+privada|clientes\s+registrados|contrasena|base\s+de\s+datos|bitacora)/i
];

/**
 * Detecta intentos de un usuario no administrador de solicitar información privada,
 * financiera, de stock interno o de pedidos/datos de otros clientes en el chat Molly.
 */
export const detectarSolicitudPrivadaCliente = (texto = '') => {
  const limpio = normalizarTexto(texto);
  if (esConsultaPoliticaPrivacidad(limpio)) {
    return { bloqueado: false, motivo: null };
  }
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

  // 4. Cédulas físicas personales (salvo cuando el Agente lee facturas de proveedores)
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

/**
 * Filtro de salida (post-procesamiento) para impedir fugas accidentales de secretos
 * técnicos (hashes bcrypt, JWT, API keys, variables .env) y, en modo cliente,
 * cualquier dato personal de terceros (correos, teléfonos ajenos, cédulas, tarjetas).
 */
export const sanitizarSalidaPrivada = (texto = '', { esAdmin = false } = {}) => {
  let salida = limpiarEmojis(texto);

  // 1. Secretos técnicos bloqueados para TODOS los roles (incluido Administrador)
  salida = salida
    .replace(/\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/g, '[CREDENCIAL_PROTEGIDA]')
    .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, '[TOKEN_PROTEGIDO]')
    .replace(/\bsk-[A-Za-z0-9_-]{12,}\b/g, '[CLAVE_PROTEGIDA]')
    .replace(
      /\b(DEEPSEEK_API_KEY|JWT_SECRET|DB_PASSWORD|PASSWORD_HASH|CY_AUTH_TOKEN)\s*[:=]\s*\S+/gi,
      '$1=[PROTEGIDO]'
    );

  // 2. Para usuarios/clientes no administradores, ocultar también cualquier PII accidental
  if (!esAdmin) {
    salida = minimizarDatosPersonales(salida).textoMinimizado;
  }

  return salida.trim();
};
