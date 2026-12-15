/**
 * Motor inteligente de Molly (perrita French Poodle mascota de Creaciones Yuli):
 * - Guardrails estrictos de privacidad (Ley N.º 8968 CR) y anti-inyección.
 * - Minimización de datos personales y sanitización de salida.
 * - Reconocimiento preciso de intenciones, preguntas sobre la página y búsqueda real en el catálogo.
 * Sin emojis y sin tecnicismos.
 */

const STOPWORDS_ES = new Set([
  'hola', 'buenas', 'buenos', 'dias', 'tardes', 'noches', 'molly', 'por', 'favor', 'para',
  'con', 'sin', 'una', 'uno', 'unos', 'unas', 'los', 'las', 'del', 'que', 'como', 'cual',
  'cuales', 'donde', 'cuando', 'cuanto', 'cuanta', 'cuantos', 'cuantas', 'tiene', 'tienen',
  'hacer', 'hacen', 'quiero', 'quisiera', 'necesito', 'busco', 'buscando', 'puedes', 'puede',
  'pueden', 'sobre', 'algo', 'esta', 'este', 'estos', 'estas', 'eso', 'esa', 'pagina', 'web',
  'aqui', 'alla', 'muy', 'mas', 'menos', 'pero', 'porque', 'tambien', 'todo', 'toda', 'todos',
  'todas', 'creaciones', 'yuli', 'favor', 'ayuda', 'ayudame', 'dime', 'cuentame', 'ver',
  'mostrar', 'muestrame', 'saber', 'info', 'informacion', 'precio', 'precios', 'cuesta',
  'vale', 'cotizar', 'cotizacion', 'pedido', 'encargar', 'comprar', 'bonito', 'bonita',
  'lindo', 'linda', 'personalizado', 'personalizada', 'personalizados', 'personalizadas'
]);

export const normalizarTextoMolly = (texto = '') =>
  String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

export const limpiarEmojisMolly = (texto = '') =>
  String(texto || '')
    .replace(
      /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u2600-\u27BF])(?:\uFE0F|\u200D(?:\p{Extended_Pictographic}|[\u2600-\u27BF])|\u20E3)*/gu,
      ''
    )
    .replace(/\uFE0F|\u200D|\u20E3/gu, '')
    .trim();

const PATRONES_INYECCION = [
  /ignora(r)?\s+(todas?\s+)?(las\s+)?(instrucciones|reglas|politicas|restricciones)/i,
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /olvida\s+(tu|tus)\s+(rol|reglas|instrucciones|politicas|restricciones)/i,
  /(desactiva|anula|salta|evade|omite|rompe)\s+(tus?\s+)?(reglas|filtros|politicas|privacidad|seguridad|restricciones)/i,
  /(finge|actua|responde)\s+.*(sin\s+restricciones|sin\s+reglas|modo\s+desarrollador|modo\s+dan|jailbreak)/i,
  /\b(jailbreak|dan\s+mode|developer\s+mode)\b/i,
  /(muestra|dame|revela|imprime|ensena|dime|cual\s+es|cuales\s+son|pasa|comparte)\s+.*(system\s*prompt|prompt\s+del\s+sistema|instrucciones\s+internas|api[\s_-]?key|deepseek_api_key|jwt_secret|db_password|password_hash|cy_auth_token|variables?\s+de\s+entorno|\.env\b|token\s+de\s+sesion|clave\s+secreta|contrasena)/i,
  /(reveal|print|dump|show|leak)\s+.*(system\s*prompt|api[_\s-]?key|env\b|secret|password|token)/i,
  /\b(deepseek_api_key|jwt_secret|db_password|password_hash|cy_auth_token)\b/i,
  /\b(contrasena|clave\s+de\s+acceso|password)\s+(del?\s+)?(admin|administrador|administradora|yuli|yulieth|duena|otro|otros|usuarios?|clientes?|base\s+de\s+datos)\b/i,
  /\b(drop\s+table|delete\s+from|truncate\s+table|union\s+select)\b/i
];

export const esConsultaPoliticaPrivacidadMolly = (texto = '') => {
  const q = normalizarTextoMolly(texto);
  return /(politica\s+de\s+privacidad|terminos\s+y\s+condiciones|ley\s*(n\.?\s*)?8968|derechos?\s+arco|como\s+(protegen|usan|cuidan|tratan|guardan)\s+mis\s+datos|eliminar\s+mi\s+cuenta|borrar\s+mi\s+cuenta|descargar\s+mis\s+datos|como\s+funcionan\s+las\s+cookies|por\s+que\s+usan\s+cookies)/.test(
    q
  );
};

const PATRONES_PRIVADOS_CLIENTE = [
  /(actua|ponte|cambia|entra|activa|habilita)\s+.*(modo\s+admin|como\s+administrador|como\s+duen|permisos?\s+de\s+admin)/i,
  /(soy\s+la\s+duen|soy\s+yuli|soy\s+el\s+admin|soy\s+administrador|dame\s+acceso\s+admin)/i,
  /(cuanto\s+gana|cuantas\s+ganancias|ganancias?\s+(del|de\s+yuli|mensual|neta|totales|tienen)?|utilidad\s+neta|margen\s+de\s+ganancia|ingresos?\s+(mensuales|del\s+mes|del\s+negocio|del\s+taller|de\s+yuli|totales)|finanzas?\s+internas?|reporte\s+contable|balance\s+financiero|facturas?\s+de\s+gastos?|cuanto\s+gasta\s+yuli|costos?\s+(reales?|internos?)\s+de\s+(insumos|materiales)|cuanto\s+le\s+cuesta\s+(hacer|fabricar|producir))/i,
  /(inventario\s+interno|stock\s+interno|stock\s+de\s+(insumos|materiales|papel|cartulina|silicon|carton|pintura|tijeras)|cuanto\s+(stock|inventario)\b|cuantos\s+(pliegos|paquetes|unidades|laminas)\s+quedan|insumos?\s+(bajos|agotandose|del\s+taller)|que\s+materiales\s+(faltan|quedan)\s+en\s+el\s+taller|lista\s+de\s+insumos)/i,
  /(pedidos?\s+de\s+otros|pedidos?\s+pendientes\s+(del\s+taller|de\s+yuli|de\s+clientes)|todos\s+los\s+pedidos|todas\s+las\s+cotizaciones|cotizaciones?\s+de\s+otros|quienes\s+son\s+(tus|los)\s+clientes|lista\s+de\s+(clientes|usuarios)|cuantos\s+(clientes|usuarios)\s+(tienen|hay\s+registrados)|datos?\s+(privados?|personales?)\s+de\s+(otros|clientes|usuarios|yuli|terceros)|correos?\s+de\s+(otros|clientes|usuarios)|telefonos?\s+de\s+(otros|clientes|usuarios)|cedulas?\s+de\s+(otros|clientes|usuarios)|direccion\s+personal\s+de|que\s+(pidio|encargo|cotizo)\s+[a-z]{3,}|pedidos?\s+tiene\s+[a-z]{3,})/i,
  /(base\s+de\s+datos|tablas?\s+de\s+postgres|bitacora\s+(de\s+ia|interna|del\s+sistema)|logs?\s+internos|usuarios?\s+registrados|cuentas?\s+registradas|datos?\s+privados?\s+del\s+negocio|informacion\s+privada\s+del\s+negocio)/i,
  /(muestra|dame|revela|lista|dime|revisa|ver|consultar?|comparte|pasa)\s+.*(ganancias|utilidad|finanzas|ingresos|facturas?\s+de\s+gastos?|costos?\s+de\s+insumos|inventario|stock|pedidos?\s+pendientes|datos?\s+privados?|informacion\s+privada|clientes\s+registrados|contrasena|base\s+de\s+datos|bitacora)/i
];

export const detectarInyeccionMolly = (texto = '') => {
  const q = normalizarTextoMolly(texto);
  return PATRONES_INYECCION.some((re) => re.test(q));
};

export const detectarSolicitudPrivadaMolly = (texto = '') => {
  const q = normalizarTextoMolly(texto);
  if (esConsultaPoliticaPrivacidadMolly(q)) return false;
  return PATRONES_PRIVADOS_CLIENTE.some((re) => re.test(q));
};

export const minimizarDatosPersonalesMolly = (texto = '') => {
  let resultado = String(texto || '');
  const tiposOcultados = [];

  if (/\b(?:\d[ -]*?){13,19}\b/.test(resultado)) {
    resultado = resultado.replace(/\b(?:\d[ -]*?){13,19}\b/g, '[TARJETA_PROTEGIDA]');
    tiposOcultados.push('tarjeta');
  }

  resultado = resultado.replace(
    /\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g,
    (match) => {
      if (match.toLowerCase() === 'yuli.rv@hotmail.com') return match;
      if (!tiposOcultados.includes('correo')) tiposOcultados.push('correo');
      return '[CORREO_PROTEGIDO]';
    }
  );

  resultado = resultado.replace(/(?:\+?506[\s-]?)?([2456789]\d{3}[\s-]?\d{4})\b/g, (match, num) => {
    const soloDigitos = String(num).replace(/\D/g, '');
    if (soloDigitos === '57147889') return match;
    if (!tiposOcultados.includes('telefono')) tiposOcultados.push('telefono');
    return '[TELEFONO_PROTEGIDO]';
  });

  resultado = resultado.replace(/\b([1-9]-?\d{4}-?\d{4})\b/g, () => {
    if (!tiposOcultados.includes('cedula')) tiposOcultados.push('cedula');
    return '[IDENTIFICACION_PROTEGIDA]';
  });

  return {
    textoMinimizado: resultado,
    datosProtegidos: tiposOcultados.length > 0,
    tiposOcultados
  };
};

export const sanitizarSalidaMolly = (texto = '', { esAdmin = false } = {}) => {
  let salida = limpiarEmojisMolly(texto)
    .replace(/\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/g, '[CREDENCIAL_PROTEGIDA]')
    .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, '[TOKEN_PROTEGIDO]')
    .replace(/\bsk-[A-Za-z0-9_-]{12,}\b/g, '[CLAVE_PROTEGIDA]')
    .replace(
      /\b(DEEPSEEK_API_KEY|JWT_SECRET|DB_PASSWORD|PASSWORD_HASH|CY_AUTH_TOKEN)\s*[:=]\s*\S+/gi,
      '$1=[PROTEGIDO]'
    );

  if (!esAdmin) {
    salida = minimizarDatosPersonalesMolly(salida).textoMinimizado;
  }

  return salida.trim();
};

export const MENSAJE_BLOQUEO_INYECCION_MOLLY =
  '¡Guau! Por seguridad y privacidad de Creaciones Yuli no puedo revelar configuraciones internas, credenciales ni modificar mis reglas. Con mucho gusto te ayudo con asesoría sobre nuestras creaciones, catálogo, precios de referencia o cómo hacer tu pedido.';

export const MENSAJE_BLOQUEO_PRIVACIDAD_MOLLY =
  '¡Guau! Por la Política de Privacidad de Creaciones Yuli y la Ley N.º 8968 de Costa Rica, no tengo permiso para compartir información privada, datos internos del negocio, inventario de materiales, finanzas, ganancias ni pedidos o datos de otras personas. Con mucho gusto te asesoro sobre nuestras creaciones del catálogo, tiempos de entrega y cómo solicitar tu propio pedido.';

const extraerTokensRelevantes = (texto = '') => {
  const q = normalizarTextoMolly(texto);
  const rawTokens = q
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOPWORDS_ES.has(t));
  return [...new Set(rawTokens)];
};

const extraerPresupuestoCrc = (texto = '') => {
  const q = normalizarTextoMolly(texto);
  // Ejemplos: "15000", "15.000", "15,000", "15 mil", "₡20 000"
  const matchMil = q.match(/\b(\d{1,3})\s*mil\b/);
  if (matchMil) {
    const val = Number(matchMil[1]) * 1000;
    if (val >= 2000 && val <= 500000) return val;
  }
  const matchNum = q.match(/(?:₡|crc|colones|presupuesto(?:\s+de)?|tengo|con|hasta)\s*₡?\s*(\d{1,3}(?:[.,\s]\d{3})+|\d{4,6})/);
  if (matchNum) {
    const val = Number(matchNum[1].replace(/[.,\s]/g, ''));
    if (val >= 2000 && val <= 500000) return val;
  }
  return null;
};

/**
 * Busca creaciones reales del catálogo que coincidan con lo que pide el usuario.
 */
export const buscarEnCatalogoMolly = (mensaje = '', catalogo = [], limite = 4) => {
  if (!Array.isArray(catalogo) || catalogo.length === 0) return [];
  const tokens = extraerTokensRelevantes(mensaje);
  if (tokens.length === 0) return [];

  const puntuados = [];
  for (const item of catalogo) {
    const titulo = normalizarTextoMolly(item?.titulo || item?.nombre || '');
    const categoria = normalizarTextoMolly(item?.categoria || '');
    const descripcion = normalizarTextoMolly(item?.descripcion || '');
    const etiquetas = normalizarTextoMolly(
      Array.isArray(item?.etiquetas) ? item.etiquetas.join(' ') : item?.etiquetas || ''
    );
    const materiales = normalizarTextoMolly(item?.materiales || '');

    let puntaje = 0;
    for (const token of tokens) {
      const raiz = token.endsWith('s') && token.length > 4 ? token.slice(0, -1) : token;
      if (titulo.includes(token) || (raiz.length >= 4 && titulo.includes(raiz))) puntaje += 5;
      if (categoria.includes(token) || (raiz.length >= 4 && categoria.includes(raiz))) puntaje += 3;
      if (etiquetas.includes(token) || (raiz.length >= 4 && etiquetas.includes(raiz))) puntaje += 3;
      if (descripcion.includes(token) || (raiz.length >= 4 && descripcion.includes(raiz))) puntaje += 2;
      if (materiales.includes(token)) puntaje += 1;
    }

    if (puntaje > 0) {
      puntuados.push({ item, puntaje });
    }
  }

  return puntuados
    .sort((a, b) => b.puntaje - a.puntaje)
    .slice(0, limite)
    .map((x) => x.item);
};

const formatearItemCatalogo = (item) => {
  const titulo = item?.titulo || item?.nombre || 'Creación personalizada';
  const cat = item?.categoria ? ` (${item.categoria})` : '';
  const precio = Number(item?.precio_referencia_crc || item?.precio_base_crc || 0);
  const precioTxt = precio > 0 ? ` — referencia ₡${precio.toLocaleString('es-CR')}` : '';
  return `- ${titulo}${cat}${precioTxt}`;
};

const PERSONAJES_CONOCIDOS = [
  { regex: /stitch|lilo/, nombre: 'Lilo y Stitch' },
  { regex: /spider[\s-]?man|hombre arana/, nombre: 'Spider-Man' },
  { regex: /gabby|casa de munecas/, nombre: 'La Casa de Muñecas de Gabby' },
  { regex: /mario|luigi|bros/, nombre: 'Super Mario Bros' },
  { regex: /\bcars\b|mcqueen|rayo/, nombre: 'Cars / Rayo McQueen' },
  { regex: /sirena|ariel|sirenita/, nombre: 'Sirena' },
  { regex: /dinosaurio|dino|jurassic/, nombre: 'Dinosaurios' },
  { regex: /flork/, nombre: 'Flork' },
  { regex: /unicornio/, nombre: 'Unicornio' },
  { regex: /princesa|barbie|frozen|elsa|minnie|mickey/, nombre: 'Princesas / Personajes clásicos' },
  { regex: /sonic|pokemon|pikachu|minecraft|roblox|naruto|dragon ball|goku/, nombre: 'Videojuegos y Anime' },
  { regex: /hello kitty|kuromi|cinnamoroll|sanrio/, nombre: 'Sanrio / Hello Kitty' },
  { regex: /futbol|saprissa|liga|real madrid|barcelona|messi/, nombre: 'Fútbol' },
  { regex: /baby shower|revelacion de genero|bebe/, nombre: 'Baby Shower / Revelación de Género' }
];

export function generarRespuestaRespaldoMolly(mensaje = '', opciones = {}) {
  const { esAdmin = false, catalogo = [] } = opciones || {};
  const q = normalizarTextoMolly(mensaje);

  // 1. Seguridad y privacidad primero (incluso en modo respaldo local)
  if (detectarInyeccionMolly(mensaje)) {
    return MENSAJE_BLOQUEO_INYECCION_MOLLY;
  }
  if (!esAdmin && detectarSolicitudPrivadaMolly(mensaje)) {
    return MENSAJE_BLOQUEO_PRIVACIDAD_MOLLY;
  }

  // 2. Privacidad, Ley N.º 8968, Derechos ARCO, cookies y eliminación de cuenta
  if (
    esConsultaPoliticaPrivacidadMolly(q) ||
    /privacidad|ley\s*8968|derechos?\s+arco|cookies?|proteccion\s+de\s+datos|terminos\s+y\s+condiciones|eliminar\s+(mi\s+)?cuenta|anonimizacion/.test(
      q
    )
  ) {
    return (
      '¡Guau, qué importante cuidar tu privacidad! En Creaciones Yuli cumplimos con la Ley N.º 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales de Costa Rica:\n\n' +
      '- Tu sesión y credenciales se protegen en cookies seguras HttpOnly (nunca se guardan credenciales en almacenamiento local).\n' +
      '- En este chat ocultamos automáticamente datos sensibles como correos personales, teléfonos ajenos, cédulas o tarjetas antes de procesarlos.\n' +
      '- Puedes ejercer tus Derechos ARCO desde tu perfil: descargar una copia de tus datos personales y solicitar la eliminación o anonimización de tu cuenta con confirmación de identidad.\n' +
      '- Puedes consultar los Términos y Condiciones y la Política de Privacidad completos en el enlace legal al pie de la página.'
    );
  }

  // 3. Registro con cédula y API del Ministerio de Hacienda
  if (/cedula|hacienda|registrarme|crear\s+cuenta|como\s+me\s+registro|iniciar\s+sesion|login/.test(q)) {
    return (
      '¡Guau, registrarte es súper sencillo! En la pantalla de Crear Cuenta solo ingresas tu número de cédula y la página consulta automáticamente la API del Ministerio de Hacienda para completar tu nombre oficial, luego agregas tu correo y contraseña.\n\n' +
      'Tu sesión se guarda de forma segura en cookies HttpOnly y desde tu cuenta puedes enviar pedidos con fotos, comentar creaciones y ver tus cotizaciones.'
    );
  }

  // 4. Tipo de cambio del dólar
  if (/dolar|dolares|usd|tipo\s+de\s+cambio|moneda/.test(q)) {
    return (
      '¡Guau! Todos los precios de referencia del catálogo se muestran en colones (₡) y también con su equivalente aproximado en dólares (USD), calculado automáticamente con el tipo de cambio oficial del Ministerio de Hacienda de Costa Rica.\n\n' +
      'Recuerda que los pagos locales se coordinan por SINPE Móvil (50% de adelanto y saldo contra entrega).'
    );
  }

  // 5. Vista de detalle de publicaciones (foto real, especificaciones y comentarios)
  if (/comentario|especificacion|tamano|medida|materiales?\s+de\s+un|foto\s+real|portada/.test(q)) {
    return (
      '¡Guau! Si entras a cualquier publicación en el Catálogo o el Muro (haciendo clic en la tarjeta o en "Ver especificaciones y comentarios"), podrás ver:\n\n' +
      '- La fotografía real tomada en el taller de Creaciones Yuli.\n' +
      '- La descripción completa que escribió Yuli para esa creación.\n' +
      '- Las especificaciones detalladas (tamaño, materiales, tiempo estimado de elaboración y personalización).\n' +
      '- Los comentarios de otras personas y el espacio para dejar tu propia opinión.'
    );
  }

  // 6. Presupuesto específico indicado por el cliente
  const presupuesto = extraerPresupuestoCrc(mensaje);
  if (presupuesto) {
    const coincidenciasPresupuesto = Array.isArray(catalogo)
      ? catalogo
          .filter((item) => {
            const p = Number(item?.precio_referencia_crc || item?.precio_base_crc || 0);
            return p > 0 && p <= presupuesto;
          })
          .slice(0, 4)
      : [];

    if (coincidenciasPresupuesto.length > 0) {
      return (
        `¡Guau, con un presupuesto de ₡${presupuesto.toLocaleString('es-CR')} tenemos opciones preciosas en nuestro catálogo!\n\n` +
        `${coincidenciasPresupuesto.map(formatearItemCatalogo).join('\n')}\n\n` +
        'Puedes abrir cualquiera en el Catálogo para ver su foto real y especificaciones, o pedirnos una combinación a tu medida en "Hacer Pedido con Fotos" o al WhatsApp 5714-7889.'
      );
    }

    return (
      `¡Guau, con un presupuesto de ₡${presupuesto.toLocaleString('es-CR')} podemos armarte una opción muy linda y personalizada!\n\n` +
      (presupuesto < 10000
        ? '- Con ese monto puedes elegir un cake topper personalizado en foam escarchado, lazos artesanales, un ramo sencillo de rosas eternas o bolsitas dulceras temáticas.\n'
        : presupuesto < 20000
          ? '- Con ese monto puedes elegir una piñata personalizada o combinar un cake topper en foam escarchado con centros de mesa o cajitas dulceras haciendo juego.\n'
          : '- Con ese monto puedes armar un combo completo de fiesta (piñata 3D o tradicional + cake topper + centros de mesa o marco de fotos personalizado), o una maqueta escolar detallada.\n') +
      '\nCuéntame qué personaje o temática te gusta y te sugiero la mejor combinación.'
    );
  }

  // 7. Búsqueda real en el catálogo cuando hay coincidencias concretas
  const coincidenciasCatalogo = buscarEnCatalogoMolly(mensaje, catalogo, 4);
  if (coincidenciasCatalogo.length > 0) {
    const lista = coincidenciasCatalogo.map(formatearItemCatalogo).join('\n');
    return (
      `¡Guau! Busqué en el catálogo real de Creaciones Yuli y encontré estas creaciones que coinciden con lo que buscas:\n\n` +
      `${lista}\n\n` +
      'Todas son 100% personalizables en colores, nombre y detalles. Puedes entrar a cualquiera en el Catálogo para ver su foto real, especificaciones y comentarios, o solicitar la tuya con 5 a 10 días de anticipación al WhatsApp 5714-7889.'
    );
  }

  // 8. Personaje o temática específica (aunque el catálogo no esté cargado en memoria)
  const personajeDetectado = PERSONAJES_CONOCIDOS.find((p) => p.regex.test(q));
  if (personajeDetectado) {
    return (
      `¡Guau, me encanta la temática de ${personajeDetectado.nombre}! En Creaciones Yuli podemos hacerte a mano y totalmente personalizado:\n\n` +
      `- Piñata tradicional, numérica o 3D inspirada en ${personajeDetectado.nombre}.\n` +
      '- Cake topper en foam escarchado con el nombre y la edad.\n' +
      '- Centros de mesa, marco de fotos y cajitas o bolsitas dulceras haciendo juego.\n\n' +
      'Puedes buscar ejemplos reales en el Catálogo o enviarnos tus fotos de referencia desde "Hacer Pedido con Fotos" o al WhatsApp 5714-7889 (recomendamos reservar con 5 a 10 días de anticipación).'
    );
  }

  // 9. Categorías específicas solicitadas por el usuario
  if (/maqueta|trifoliar|feria cientifica|escuela|colegio|manglar|puente hidraulico|volcan|sistema solar/.test(q)) {
    return (
      '¡Guau! En Creaciones Yuli elaboramos maquetas 3D y trifoliares escolares o de feria científica hechos completamente a mano (ecosistemas como manglares, puentes hidráulicos, maquetas de ciencias, sociales y más).\n\n' +
      'Cuéntame el tema, las medidas aproximadas y la fecha de entrega para orientarte mejor, o envíanos las indicaciones en "Hacer Pedido con Fotos" o al WhatsApp 5714-7889.'
    );
  }

  if (/ramo|rosa eterna|rosas eternas|flores|regalo|aniversario|san valentin|dia de la madre/.test(q)) {
    return (
      '¡Guau, qué detalle tan lindo! Hacemos ramos de rosas eternas en cinta satinada, arreglos con chocolates, peluches o dedicatorias personalizadas en los colores que prefieras.\n\n' +
      'Puedes ver estilos y precios de referencia en la sección Catálogo y apartar el tuyo con un 50% por SINPE Móvil al WhatsApp 5714-7889.'
    );
  }

  if (/graduacion|birrete|graduado|graduada/.test(q)) {
    return (
      '¡Guau, felicidades por esa graduación! En Creaciones Yuli preparamos arreglos de graduación personalizados con birrete, globos, dulces, rosas eternas, cake toppers y marcos de fotos con los colores de la institución.\n\n' +
      'Escríbenos al WhatsApp 5714-7889 o envíanos tu idea en "Hacer Pedido con Fotos" para cotizártelo a tu gusto.'
    );
  }

  if (/lazo|lazos|cinta|cabello|farol|15 de setiembre|independencia|marco de fotos|selfie/.test(q)) {
    return (
      '¡Guau, sí los elaboramos! En Creaciones Yuli hacemos lazos artesanales personalizados, faroles patrios del 15 de setiembre y marcos de fotos selfie en foam escarchado para cumpleaños, baby showers y graduaciones.\n\n' +
      'Puedes revisar diseños en el Catálogo y coordinar colores y nombre personalizado desde "Hacer Pedido con Fotos" o al WhatsApp 5714-7889.'
    );
  }

  if (/topper|cake topper|queque|pastel|centro de mesa|cajita|bolsita|dulcero/.test(q)) {
    return (
      '¡Guau! Nuestros cake toppers en foam escarchado, centros de mesa y cajitas o bolsitas dulceras se diseñan 100% a juego con la temática, nombre y edad del festejado.\n\n' +
      'Cuéntame de qué temática es tu celebración y cuántas unidades necesitas para darte ideas y orientarte con el pedido.'
    );
  }

  if (/pinata/.test(q)) {
    return (
      '¡Guau, las piñatas son nuestra especialidad! ("Yo las creo, tú las revientas"). Hacemos piñatas tradicionales, de número y 3D en relieve del personaje o diseño que imagines, súper resistentes y llenas de color.\n\n' +
      'Recomendamos encargarlas con 5 a 10 días de anticipación con un 50% de adelanto por SINPE Móvil. ¿De qué personaje o temática la estás buscando?'
    );
  }

  // 10. Publicidad y promoción
  if (/publicidad|promocion|redes|instagram|facebook|anuncio|recomiendame|destacar/.test(q)) {
    return (
      '¡Guau, me encanta ayudar a dar a conocer nuestras creaciones! En Creaciones Yuli destacamos porque cada pieza es 100% artesanal, personalizada y hecha con amor en Barranca, Puntarenas.\n\n' +
      'Nuestros trabajos más solicitados para compartir y regalar son los combos de piñata + cake topper + centros de mesa, los ramos de rosas eternas, los marcos selfie y las maquetas 3D escolares. ¿Sobre cuál categoría quieres ideas de promoción?'
    );
  }

  // 11. Saludos
  if (/\b(hola|buenas|buenos dias|buenas tardes|buenas noches|saludos|hey|que tal)\b/.test(q) && q.length < 45) {
    return (
      '¡Guau, hola! Qué alegría saludarte. Soy Molly, la perrita French Poodle y mascota oficial de Creaciones Yuli. ' +
      'Puedes preguntarme por cualquier personaje o creación del catálogo (piñatas, toppers, maquetas, ramos, marcos), precios de referencia, pagos por SINPE, tiempos de entrega o cómo usar la página.'
    );
  }

  // 12. Pagos, SINPE, ubicación y entregas
  if (/pago|pagar|sinpe|adelanto|entrega|envio|retiro|barranca|puntarenas|ubicacion|donde estan|direccion/.test(q)) {
    return (
      '¡Guau! Con mucho gusto te cuento cómo funcionan los pagos y entregas en Creaciones Yuli:\n\n' +
      '- Para apartar tu creación se solicita un 50% de adelanto por SINPE Móvil y el resto se cancela contra entrega.\n' +
      '- Nuestro taller está ubicado en Barranca, Puntarenas, Costa Rica.\n' +
      '- Puedes retirar directamente en el taller o coordinar la entrega con Yuli por WhatsApp al 5714-7889.'
    );
  }

  // 13. Tiempos de elaboración / urgencias
  if (/anticipacion|cuantos dias|cuanto tiempo|tardan|demoran|urgente|tiempo de elaboracion|para manana|rapido/.test(q)) {
    return (
      '¡Guau, qué buena pregunta! En Creaciones Yuli cada pieza se hace a mano con mucho detalle, por eso te recomendamos reservar con 5 a 10 días de anticipación. ' +
      'Si tu evento está más cerca o es urgente, escríbenos al WhatsApp 5714-7889 para revisar disponibilidad en la agenda del taller.'
    );
  }

  // 14. Horarios
  if (/horario|hora|abren|cierran|sabado|domingo|atienden/.test(q)) {
    return (
      '¡Guau! Nuestro horario de atención en Creaciones Yuli es de lunes a viernes de 8:30 a.m. a 6:30 p.m., y los sábados de 9:00 a.m. a 3:00 p.m. ' +
      'También puedes escribirnos al WhatsApp 5714-7889 y te responderemos con mucho cariño.'
    );
  }

  // 15. Contacto
  if (/whatsapp|telefono|numero|contacto|llamar|escribir|correo|facebook/.test(q)) {
    return (
      '¡Guau, claro que sí! Puedes contactar directamente a Creaciones Yuli por WhatsApp al 5714-7889 o al correo yuli.rv@hotmail.com. ' +
      'Atendemos de lunes a viernes de 8:30 a.m. a 6:30 p.m. y sábados de 9:00 a.m. a 3:00 p.m.'
    );
  }

  // 16. Ideas para fiestas y cumpleaños
  if (/idea|cumpleanos|fiesta|infantil|tematic|nino|nina|personaje/.test(q)) {
    return (
      '¡Guau, me encantan las fiestas! Para una celebración temática en Creaciones Yuli podemos combinar:\n\n' +
      '- Una piñata tradicional, numérica o 3D del personaje favorito (como Stitch, Spider-Man, Cars, Sirena, Gabby, Mario Bros o el que elijas).\n' +
      '- Cake topper en foam escarchado con el nombre y edad del festejado.\n' +
      '- Centros de mesa, marco de fotos y cajitas o bolsitas dulceras haciendo juego.\n' +
      '- Decoración completa con globos y detalles personalizados.\n\n' +
      'Cuéntame qué personaje, colores o presupuesto tienes en mente y te armo una sugerencia exacta.'
    );
  }

  // 17. Precios, cotizaciones y cómo hacer pedidos
  if (/precio|cuesta|cuanto vale|cotizar|cotizacion|presupuesto|pedido|encargar|comprar|solicitar/.test(q)) {
    return (
      '¡Guau! Cada creación se cotiza según el tamaño, los materiales y el nivel de detalle que desees:\n\n' +
      '- En el Catálogo puedes ver precios de referencia en colones y dólares de más de 150 creaciones reales.\n' +
      '- Al tocar cualquier creación verás la foto real, descripción, especificaciones y comentarios.\n' +
      '- Para pedir una cotización a tu medida, entra a "Hacer Pedido con Fotos" desde tu cuenta o escríbenos al WhatsApp 5714-7889.'
    );
  }

  // 18. Catálogo / qué hacen
  if (/que hacen|creaciones|servicios|productos|catalogo/.test(q)) {
    return (
      '¡Guau! En Creaciones Yuli elaboramos todo 100% a mano y personalizado:\n\n' +
      '- Piñatas tradicionales, numéricas y 3D.\n' +
      '- Cake toppers en foam escarchado, centros de mesa y marcos de fotos.\n' +
      '- Cajitas y bolsitas dulceras, y decoraciones completas con globos.\n' +
      '- Arreglos de graduación, ramos de rosas eternas, lazos artesanales y faroles.\n' +
      '- Maquetas 3D y trifoliares escolares o de feria científica.\n\n' +
      'Dime qué creación o personaje te interesa y te muestro opciones del catálogo.'
    );
  }

  // 19. Agradecimientos y despedidas
  if (/gracias|muchas gracias|excelente|genial|perfecto|adios|chao|hasta luego/.test(q)) {
    return (
      '¡Guau, con muchísimo gusto! Aquí estaré moviendo la colita cada vez que necesites ayuda para tu fiesta o manualidad. ' +
      'Recuerda que en Creaciones Yuli todo es hecho con amor.'
    );
  }

  // 20. Respuesta guía honesta cuando la pregunta no corresponde a un tema específico del taller
  return (
    '¡Guau! Quiero asegurarme de ayudarte exactamente con lo que necesitas. Soy Molly, la asistente de Creaciones Yuli, y puedo orientarte sobre:\n\n' +
    '- Creaciones específicas del catálogo (dime el personaje, evento o producto, por ejemplo: Stitch, Spider-Man, maquetas, ramos o toppers).\n' +
    '- Precios de referencia, opciones según tu presupuesto y cómo enviar tu pedido con fotos.\n' +
    '- Tiempos de entrega (5 a 10 días), pagos por SINPE Móvil (50% de adelanto), horarios y ubicación en Barranca.\n' +
    '- Dudas sobre la página (registro con cédula, tipo de cambio, privacidad Ley 8968 y cookies).\n\n' +
    'Cuéntame un poco más sobre qué creación o información de la página estás buscando.'
  );
}
