import {
  Pedido,
  Cotizacion,
  InsumoInventario,
  Publicacion,
  Producto,
  Categoria,
  FacebookSyncConfig,
  GestionProductoPos,
  GestionTransaccion,
  GestionDeuda,
  GestionClienteCrm
} from '../models/index.js';

const STOP_WORDS_ES = new Set([
  'de',
  'la',
  'el',
  'en',
  'y',
  'a',
  'los',
  'las',
  'un',
  'una',
  'unos',
  'unas',
  'para',
  'con',
  'por',
  'del',
  'al',
  'que',
  'como',
  'me',
  'mi',
  'mis',
  'su',
  'sus',
  'lo',
  'le',
  'les',
  'se',
  'es',
  'son',
  'quiero',
  'busco',
  'tienen',
  'tienes',
  'hay',
  'hola',
  'porfa',
  'favor'
]);

const normalizarTexto = (texto = '') =>
  String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const extraerTokens = (texto = '') =>
  normalizarTexto(texto)
    .split(' ')
    .filter((t) => t.length >= 2 && !STOP_WORDS_ES.has(t));

/**
 * Guardia de seguridad contra inyección de prompts y exfiltración (Slide 21).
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

/**
 * Etiquetas en español sencillo para mostrar al usuario qué consultó el agente (sin tecnicismos).
 */
export const TOOL_LABELS_ES = {
  consultar_pedidos_pendientes: 'Pedidos pendientes',
  consultar_costos_insumos: 'Costos de materiales',
  consultar_recetas_y_productos_pos: 'Productos y recetas',
  calcular_cotizacion_artesanal: 'Cálculo de cotización',
  revisar_alertas_stock: 'Alertas de inventario',
  resumen_financiero_caja: 'Balance de caja',
  consultar_deudas_pendientes: 'Cuentas por cobrar y pagar',
  consultar_clientes_frecuentes: 'Clientes y proveedores',
  buscar_publicaciones_catalogo: 'Catálogo de creaciones',
  resumen_categorias_catalogo: 'Categorías del catálogo',
  revisar_estado_facebook: 'Conexión con Facebook',
  preparar_borrador_publicacion: 'Borrador de publicación',
  buscar_catalogo_rag: 'Catálogo de Creaciones Yuli',
  consultar_mis_pedidos: 'Tus pedidos registrados',
  consultar_info_taller: 'Información del taller',
  preparar_borrador_pedido: 'Borrador de solicitud de pedido'
};

/**
 * Recuperación RAG top-k sobre las 154+ publicaciones reales y productos del taller (Slide 12).
 */
export const buscarCatalogoRAG = async ({
  consulta = '',
  categoria = '',
  precio_max_crc = null,
  limite = 6
} = {}) => {
  const maxItems = Math.min(Math.max(Number(limite) || 6, 1), 12);
  const maxPrecio =
    precio_max_crc !== null && precio_max_crc !== undefined && Number(precio_max_crc) > 0
      ? Number(precio_max_crc)
      : null;

  const [publicaciones, productos] = await Promise.all([
    Publicacion.findAll({
      where: { activa: true },
      order: [['id_publicacion', 'DESC']],
      limit: 200
    }),
    Producto.findAll({
      where: { disponible: true },
      include: [{ model: Categoria, as: 'categoria', attributes: ['nombre'] }],
      limit: 50
    })
  ]);

  const tokens = extraerTokens(consulta);
  const catFiltro = normalizarTexto(categoria);

  const documentos = [];
  for (const p of publicaciones) {
    documentos.push({
      fuente: `Publicación #${p.id_publicacion}`,
      titulo: p.titulo,
      categoria: p.categoria || 'Otro',
      descripcion: p.descripcion || '',
      precio_crc: Number(p.precio_referencia_crc || 0)
    });
  }
  for (const pr of productos) {
    documentos.push({
      fuente: `Catálogo #${pr.id_producto}`,
      titulo: pr.nombre,
      categoria: pr.categoria?.nombre || 'Catálogo',
      descripcion: pr.descripcion || '',
      precio_crc: Number(pr.precio_base_crc || 0)
    });
  }

  const calificados = [];
  for (const doc of documentos) {
    if (maxPrecio !== null && doc.precio_crc > 0 && doc.precio_crc > maxPrecio) {
      continue;
    }

    const normTitulo = normalizarTexto(doc.titulo);
    const normCat = normalizarTexto(doc.categoria);
    const normDesc = normalizarTexto(doc.descripcion);

    if (catFiltro && !normCat.includes(catFiltro) && !normTitulo.includes(catFiltro)) {
      continue;
    }

    let puntaje = 0;
    if (tokens.length === 0) {
      puntaje = 1;
    } else {
      for (const tok of tokens) {
        if (normTitulo.includes(tok)) puntaje += 4;
        if (normCat.includes(tok)) puntaje += 2.5;
        if (normDesc.includes(tok)) puntaje += 1.5;
      }
    }

    if (puntaje > 0) {
      calificados.push({ ...doc, relevancia: puntaje });
    }
  }

  calificados.sort((a, b) => b.relevancia - a.relevancia);
  const topK = calificados.slice(0, maxItems);

  return {
    total_revisados: documentos.length,
    total_coincidencias: calificados.length,
    resultados: topK.map(({ fuente, titulo, categoria: cat, precio_crc, descripcion }) => ({
      fuente,
      titulo,
      categoria: cat,
      precio_referencia_crc: precio_crc > 0 ? precio_crc : 'A cotizar',
      resumen: String(descripcion).slice(0, 180)
    }))
  };
};

/**
 * Definiciones de herramientas (formato OpenAI/DeepSeek function calling).
 * Principio de pocas herramientas, bien definidas y con mínimo privilegio (Slides 10 y 21).
 */
export const TOOL_SCHEMAS = {
  // ---- AGENTE 1 (ADMIN): COTIZADOR Y COSTOS ----
  consultar_pedidos_pendientes: {
    type: 'function',
    function: {
      name: 'consultar_pedidos_pendientes',
      description:
        'Consulta las solicitudes de pedidos y cotizaciones registradas en el taller (pendientes, en producción o recientes). Úsala cuando la dueña pregunte por pedidos o agenda.',
      parameters: {
        type: 'object',
        properties: {
          solo_pendientes: {
            type: 'boolean',
            description: 'Si es true devuelve únicamente los pedidos pendientes de revisión.'
          },
          limite: {
            type: 'number',
            description: 'Máximo de pedidos a devolver (entre 1 y 15).'
          }
        }
      }
    }
  },
  consultar_costos_insumos: {
    type: 'function',
    function: {
      name: 'consultar_costos_insumos',
      description:
        'Busca insumos y materiales del inventario del taller con su costo unitario en colones y stock actual. Úsala para estimar costos de materiales.',
      parameters: {
        type: 'object',
        properties: {
          busqueda: {
            type: 'string',
            description: 'Palabra clave del material (ej. papel, cartón, silicón, foam) o vacío para listar todos.'
          }
        }
      }
    }
  },
  consultar_recetas_y_productos_pos: {
    type: 'function',
    function: {
      name: 'consultar_recetas_y_productos_pos',
      description:
        'Consulta productos registrados en la gestión del negocio con su precio de compra, precio de venta, margen y receta de insumos.',
      parameters: {
        type: 'object',
        properties: {
          busqueda: {
            type: 'string',
            description: 'Nombre o categoría del producto a buscar (opcional).'
          }
        }
      }
    }
  },
  calcular_cotizacion_artesanal: {
    type: 'function',
    function: {
      name: 'calcular_cotizacion_artesanal',
      description:
        'Calcula de forma exacta una cotización artesanal en colones costarricenses (costo de materiales, mano de obra por horas, margen sugerido y adelanto del 50% por SINPE Móvil).',
      parameters: {
        type: 'object',
        properties: {
          costo_materiales_crc: {
            type: 'number',
            description: 'Costo total estimado de los materiales en colones (CRC).'
          },
          horas_trabajo: {
            type: 'number',
            description: 'Horas estimadas de elaboración artesanal.'
          },
          tarifa_hora_crc: {
            type: 'number',
            description: 'Valor de la hora de trabajo artesanal en colones (por defecto 2200).'
          },
          porcentaje_margen: {
            type: 'number',
            description: 'Margen de ganancia deseado en porcentaje (por defecto 35).'
          }
        },
        required: ['costo_materiales_crc', 'horas_trabajo']
      }
    }
  },

  // ---- AGENTE 2 (ADMIN): OPERACIONES, INVENTARIO Y FINANZAS ----
  revisar_alertas_stock: {
    type: 'function',
    function: {
      name: 'revisar_alertas_stock',
      description:
        'Revisa el inventario de insumos del taller y los productos de venta para detectar existencias bajas o agotadas.',
      parameters: {
        type: 'object',
        properties: {
          incluir_todos: {
            type: 'boolean',
            description: 'Si es true incluye también los insumos con stock normal.'
          }
        }
      }
    }
  },
  resumen_financiero_caja: {
    type: 'function',
    function: {
      name: 'resumen_financiero_caja',
      description:
        'Obtiene el resumen real de ventas, gastos, utilidad neta y últimos movimientos registrados en la caja del negocio.',
      parameters: {
        type: 'object',
        properties: {
          ultimos_dias: {
            type: 'number',
            description: 'Cantidad de días hacia atrás a analizar (ej. 7, 30, 90). Si se omite, analiza todo el historial.'
          }
        }
      }
    }
  },
  consultar_deudas_pendientes: {
    type: 'function',
    function: {
      name: 'consultar_deudas_pendientes',
      description:
        'Consulta las cuentas por cobrar a clientes y cuentas por pagar a proveedores que siguen pendientes o con abono parcial.',
      parameters: {
        type: 'object',
        properties: {
          tipo: {
            type: 'string',
            enum: ['todas', 'por_cobrar', 'por_pagar'],
            description: 'Filtrar por tipo de cuenta pendiente.'
          }
        }
      }
    }
  },
  consultar_clientes_frecuentes: {
    type: 'function',
    function: {
      name: 'consultar_clientes_frecuentes',
      description:
        'Obtiene un resumen de la cartera de clientes y proveedores registrados en el negocio (sin exponer información confidencial).',
      parameters: {
        type: 'object',
        properties: {
          tipo: {
            type: 'string',
            enum: ['todos', 'cliente', 'proveedor']
          }
        }
      }
    }
  },

  // ---- AGENTE 3 (ADMIN): CONTENIDO, CATÁLOGO Y PUBLICACIONES ----
  buscar_publicaciones_catalogo: {
    type: 'function',
    function: {
      name: 'buscar_publicaciones_catalogo',
      description:
        'Busca en las más de 150 publicaciones reales de Creaciones Yuli por palabra clave o categoría para inspirar nuevas campañas o evitar repetir contenido.',
      parameters: {
        type: 'object',
        properties: {
          consulta: { type: 'string', description: 'Tema o palabra clave a buscar.' },
          categoria: { type: 'string', description: 'Categoría opcional (Piñata, Toppers, Maqueta, Manualidad, Decoración de fiesta).' },
          limite: { type: 'number', description: 'Cantidad máxima de resultados (1 a 10).' }
        },
        required: ['consulta']
      }
    }
  },
  resumen_categorias_catalogo: {
    type: 'function',
    function: {
      name: 'resumen_categorias_catalogo',
      description:
        'Cuenta cuántas publicaciones existen por cada categoría en el catálogo actual de Creaciones Yuli para detectar oportunidades de contenido.',
      parameters: { type: 'object', properties: {} }
    }
  },
  revisar_estado_facebook: {
    type: 'function',
    function: {
      name: 'revisar_estado_facebook',
      description:
        'Consulta el estado actual de la conexión automática con la página oficial de Facebook de Creaciones Yuli (sin mostrar claves privadas).',
      parameters: { type: 'object', properties: {} }
    }
  },
  preparar_borrador_publicacion: {
    type: 'function',
    function: {
      name: 'preparar_borrador_publicacion',
      description:
        'Prepara un borrador estructurado de publicación para el muro de Creaciones Yuli. Requiere confirmación humana de la dueña antes de publicarse.',
      parameters: {
        type: 'object',
        properties: {
          titulo: { type: 'string', description: 'Título atractivo (mínimo 5 caracteres, sin emojis).' },
          categoria: {
            type: 'string',
            enum: ['Piñata', 'Decoración de fiesta', 'Toppers', 'Centros de mesa', 'Manualidad', 'Maqueta', 'Otro']
          },
          descripcion: { type: 'string', description: 'Texto promocional cálido y claro (sin emojis).' },
          precio_referencia_crc: { type: 'number', description: 'Precio de referencia sugerido en colones (0 si es a cotizar).' }
        },
        required: ['titulo', 'categoria', 'descripcion']
      }
    }
  },

  // ---- AGENTE 4 (CLIENTE / USUARIO): ASESOR CREATIVO DE COMPRAS Y PEDIDOS ----
  buscar_catalogo_rag: {
    type: 'function',
    function: {
      name: 'buscar_catalogo_rag',
      description:
        'Busca creaciones reales en el catálogo de Creaciones Yuli por personaje, temática, categoría o presupuesto máximo en colones. Úsala siempre que el cliente pida ideas, diseños o precios.',
      parameters: {
        type: 'object',
        properties: {
          consulta: { type: 'string', description: 'Temática, personaje o producto que busca el cliente.' },
          categoria: { type: 'string', description: 'Categoría opcional (Piñata, Toppers, Maqueta, Decoración de fiesta, Manualidad).' },
          precio_max_crc: { type: 'number', description: 'Presupuesto máximo en colones si el cliente indicó un límite.' },
          limite: { type: 'number', description: 'Máximo de sugerencias (por defecto 6).' }
        },
        required: ['consulta']
      }
    }
  },
  consultar_mis_pedidos: {
    type: 'function',
    function: {
      name: 'consultar_mis_pedidos',
      description:
        'Consulta únicamente los pedidos y cotizaciones pertenecientes al cliente actualmente autenticado y su estado actual.',
      parameters: { type: 'object', properties: {} }
    }
  },
  consultar_info_taller: {
    type: 'function',
    function: {
      name: 'consultar_info_taller',
      description:
        'Devuelve la información oficial de Creaciones Yuli: ubicación, horarios, tiempos de entrega, adelanto por SINPE Móvil y WhatsApp de atención.',
      parameters: { type: 'object', properties: {} }
    }
  },
  preparar_borrador_pedido: {
    type: 'function',
    function: {
      name: 'preparar_borrador_pedido',
      description:
        'Prepara un borrador prellenado para la solicitud de pedido personalizado del cliente. El cliente revisará el formulario y confirmará antes de enviarlo.',
      parameters: {
        type: 'object',
        properties: {
          titulo_pedido: { type: 'string', description: 'Título claro del pedido personalizado.' },
          categoria: {
            type: 'string',
            enum: ['Piñata', 'Decoración de fiesta', 'Toppers', 'Centros de mesa', 'Manualidad', 'Maqueta', 'Otro']
          },
          descripcion: { type: 'string', description: 'Especificaciones recomendadas: personaje, tamaño, colores y detalles.' },
          presupuesto_estimado_crc: { type: 'number', description: 'Presupuesto estimado sugerido en colones.' }
        },
        required: ['titulo_pedido', 'categoria', 'descripcion']
      }
    }
  }
};

/**
 * Matriz de mínimo privilegio: qué herramientas puede ejecutar cada uno de los 4 agentes.
 */
export const HERRAMIENTAS_POR_AGENTE = {
  agente_cotizador: [
    'consultar_pedidos_pendientes',
    'consultar_costos_insumos',
    'consultar_recetas_y_productos_pos',
    'calcular_cotizacion_artesanal'
  ],
  agente_inventario_finanzas: [
    'revisar_alertas_stock',
    'resumen_financiero_caja',
    'consultar_deudas_pendientes',
    'consultar_clientes_frecuentes'
  ],
  agente_creativo_marketing: [
    'buscar_publicaciones_catalogo',
    'resumen_categorias_catalogo',
    'revisar_estado_facebook',
    'preparar_borrador_publicacion'
  ],
  // Molly (rol Usuario/Cliente) funciona únicamente como chatbot conversacional sin herramientas
  agente_asesor_cliente: []
};

export const obtenerHerramientasDeAgente = (agentId) => {
  const permitidas = HERRAMIENTAS_POR_AGENTE[agentId] || [];
  return permitidas.map((name) => TOOL_SCHEMAS[name]).filter(Boolean);
};

/**
 * Ejecuta una herramienta validando permisos del agente y argumentos (Slides 10 y 21).
 */
export const ejecutarHerramientaAgente = async (agentId, toolName, rawArgs = {}, usuarioContexto = {}) => {
  const permitidas = HERRAMIENTAS_POR_AGENTE[agentId] || [];
  if (!permitidas.includes(toolName)) {
    return {
      ok: false,
      error: `Herramienta "${toolName}" no permitida para este agente (principio de mínimo privilegio).`
    };
  }

  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};

  switch (toolName) {
    // ---- AGENTE 1 ----
    case 'consultar_pedidos_pendientes': {
      const limite = Math.min(Math.max(Number(args.limite) || 10, 1), 15);
      const pedidos = await Pedido.findAll({
        include: [{ model: Cotizacion, as: 'cotizacion' }],
        order: [['created_at', 'DESC']],
        limit: 30
      });

      const filtrados = args.solo_pendientes
        ? pedidos.filter(
            (p) =>
              p.estado_pedido === 'pendiente' ||
              p.cotizacion?.estado === 'pendiente'
          )
        : pedidos;

      return {
        ok: true,
        total_registrados: pedidos.length,
        total_mostrados: Math.min(filtrados.length, limite),
        pedidos: filtrados.slice(0, limite).map((p) => ({
          id_pedido: p.id_pedido,
          titulo: p.cotizacion?.titulo_pedido || `Pedido #${p.id_pedido}`,
          categoria: p.cotizacion?.categoria_texto || 'Personalizado',
          estado: p.estado_pedido,
          fecha_entrega: p.fecha_entrega_comprometida,
          presupuesto_crc: Number(p.cotizacion?.monto_estimado_crc || p.total_crc || 0),
          detalle: String(p.cotizacion?.especificaciones_personalizadas || '').slice(0, 160)
        }))
      };
    }

    case 'consultar_costos_insumos': {
      const busqueda = normalizarTexto(args.busqueda || '');
      const insumos = await InsumoInventario.findAll({
        order: [['nombre_insumo', 'ASC']],
        limit: 60
      });
      const filtrados = busqueda
        ? insumos.filter((i) => normalizarTexto(i.nombre_insumo).includes(busqueda))
        : insumos;

      return {
        ok: true,
        total: filtrados.length,
        insumos: filtrados.slice(0, 20).map((i) => ({
          nombre: i.nombre_insumo,
          unidad: i.unidad_medida,
          costo_unitario_crc: Number(i.costo_unitario_crc || 0),
          stock_actual: Number(i.stock_actual || 0),
          stock_minimo: Number(i.stock_minimo || 0)
        }))
      };
    }

    case 'consultar_recetas_y_productos_pos': {
      const busqueda = normalizarTexto(args.busqueda || '');
      const prods = await GestionProductoPos.findAll({
        where: { activo: true },
        order: [['nombre', 'ASC']],
        limit: 50
      });
      const filtrados = busqueda
        ? prods.filter(
            (p) =>
              normalizarTexto(p.nombre).includes(busqueda) ||
              normalizarTexto(p.categoria).includes(busqueda)
          )
        : prods;

      return {
        ok: true,
        total: filtrados.length,
        productos: filtrados.slice(0, 15).map((p) => ({
          nombre: p.nombre,
          categoria: p.categoria,
          costo_compra_crc: Number(p.precio_compra_crc || 0),
          precio_venta_crc: Number(p.precio_venta_crc || 0),
          stock_actual: Number(p.stock_actual || 0),
          receta_insumos: Array.isArray(p.receta_insumos) ? p.receta_insumos : []
        }))
      };
    }

    case 'calcular_cotizacion_artesanal': {
      const mat = Number(args.costo_materiales_crc);
      const horas = Number(args.horas_trabajo);
      if (!Number.isFinite(mat) || mat < 0) {
        return { ok: false, error: 'Falta un valor numérico válido para costo_materiales_crc.' };
      }
      if (!Number.isFinite(horas) || horas <= 0) {
        return { ok: false, error: 'Falta un valor numérico positivo para horas_trabajo.' };
      }
      const tarifa = Number.isFinite(Number(args.tarifa_hora_crc)) && Number(args.tarifa_hora_crc) > 0
        ? Number(args.tarifa_hora_crc)
        : 2200;
      const margenPct = Number.isFinite(Number(args.porcentaje_margen)) && Number(args.porcentaje_margen) >= 5
        ? Math.min(Number(args.porcentaje_margen), 120)
        : 35;

      const manoObra = Math.round(horas * tarifa);
      const costoTotal = Math.round(mat + manoObra);
      const ganancia = Math.round(costoTotal * (margenPct / 100));
      const precioSugerido = Math.ceil((costoTotal + ganancia) / 500) * 500;
      const adelantoSinpe = Math.round(precioSugerido * 0.5);

      return {
        ok: true,
        desglose_crc: {
          costo_materiales_crc: Math.round(mat),
          mano_de_obra_crc: manoObra,
          costo_base_total_crc: costoTotal,
          margen_aplicado_porcentaje: margenPct,
          utilidad_estimada_crc: precioSugerido - costoTotal,
          precio_venta_sugerido_crc: precioSugerido,
          adelanto_50_sinpe_crc: adelantoSinpe,
          saldo_contra_entrega_crc: precioSugerido - adelantoSinpe
        }
      };
    }

    // ---- AGENTE 2 ----
    case 'revisar_alertas_stock': {
      const [insumos, productosPos] = await Promise.all([
        InsumoInventario.findAll({ order: [['stock_actual', 'ASC']], limit: 60 }),
        GestionProductoPos.findAll({ where: { activo: true }, order: [['stock_actual', 'ASC']], limit: 60 })
      ]);

      const insumosBajos = insumos.filter((i) => Number(i.stock_actual) <= Number(i.stock_minimo));
      const productosBajos = productosPos.filter((p) => Number(p.stock_actual) <= Number(p.stock_minimo));

      return {
        ok: true,
        insumos_en_alerta: insumosBajos.map((i) => ({
          nombre: i.nombre_insumo,
          stock_actual: Number(i.stock_actual),
          stock_minimo: Number(i.stock_minimo),
          unidad: i.unidad_medida,
          costo_reposicion_unit_crc: Number(i.costo_unitario_crc)
        })),
        productos_bajo_stock: productosBajos.map((p) => ({
          nombre: p.nombre,
          stock_actual: Number(p.stock_actual),
          stock_minimo: Number(p.stock_minimo)
        })),
        total_insumos_registrados: insumos.length,
        ...(args.incluir_todos && {
          resumen_insumos: insumos.slice(0, 15).map((i) => ({
            nombre: i.nombre_insumo,
            stock_actual: Number(i.stock_actual),
            stock_minimo: Number(i.stock_minimo),
            unidad: i.unidad_medida
          }))
        })
      };
    }

    case 'resumen_financiero_caja': {
      const transacciones = await GestionTransaccion.findAll({
        order: [['fecha_transaccion', 'DESC']],
        limit: 200
      });

      const dias = Number(args.ultimos_dias);
      const corte = Number.isFinite(dias) && dias > 0 ? Date.now() - dias * 86400000 : null;
      const filtradas = corte
        ? transacciones.filter((t) => new Date(t.fecha_transaccion).getTime() >= corte)
        : transacciones;

      let totalVentas = 0;
      let totalGastos = 0;
      let countVentas = 0;
      let countGastos = 0;

      for (const t of filtradas) {
        const monto = Number(t.total_crc || 0);
        if (t.tipo === 'venta') {
          totalVentas += monto;
          countVentas++;
        } else {
          totalGastos += monto;
          countGastos++;
        }
      }

      return {
        ok: true,
        periodo_dias: corte ? dias : 'completo',
        cantidad_ventas: countVentas,
        cantidad_gastos: countGastos,
        total_ventas_crc: Math.round(totalVentas),
        total_gastos_crc: Math.round(totalGastos),
        utilidad_neta_crc: Math.round(totalVentas - totalGastos),
        ultimos_movimientos: filtradas.slice(0, 6).map((t) => ({
          tipo: t.tipo,
          concepto: t.concepto,
          categoria: t.categoria,
          total_crc: Number(t.total_crc || 0),
          fecha: t.fecha_transaccion
        }))
      };
    }

    case 'consultar_deudas_pendientes': {
      const deudas = await GestionDeuda.findAll({
        order: [['fecha_vencimiento', 'ASC']],
        limit: 100
      });
      const activas = deudas.filter((d) => d.estado !== 'pagada');
      const filtradas =
        args.tipo && args.tipo !== 'todas'
          ? activas.filter((d) => d.tipo === args.tipo)
          : activas;

      let totalPorCobrar = 0;
      let totalPorPagar = 0;
      for (const d of activas) {
        const saldo = Math.max(0, Number(d.monto_total_crc || 0) - Number(d.monto_abonado_crc || 0));
        if (d.tipo === 'por_cobrar') totalPorCobrar += saldo;
        else totalPorPagar += saldo;
      }

      return {
        ok: true,
        total_por_cobrar_crc: Math.round(totalPorCobrar),
        total_por_pagar_crc: Math.round(totalPorPagar),
        deudas: filtradas.slice(0, 12).map((d) => ({
          tipo: d.tipo,
          contraparte: d.contraparte_nombre,
          concepto: d.concepto,
          saldo_pendiente_crc: Math.max(
            0,
            Math.round(Number(d.monto_total_crc || 0) - Number(d.monto_abonado_crc || 0))
          ),
          estado: d.estado,
          vencimiento: d.fecha_vencimiento
        }))
      };
    }

    case 'consultar_clientes_frecuentes': {
      const contactos = await GestionClienteCrm.findAll({
        where: { activo: true },
        order: [['id_cliente_crm', 'DESC']],
        limit: 50
      });

      return {
        ok: true,
        total_clientes: contactos.length,
        clientes: contactos.slice(0, 12).map((c) => ({
          nombre: c.nombre,
          notas: String(c.notas || '').slice(0, 100)
        }))
      };
    }

    // ---- AGENTE 3 ----
    case 'buscar_publicaciones_catalogo': {
      if (!args.consulta || !String(args.consulta).trim()) {
        return { ok: false, error: 'Falta el campo consulta con el tema a buscar en el catálogo.' };
      }
      const rag = await buscarCatalogoRAG({
        consulta: args.consulta,
        categoria: args.categoria || '',
        limite: args.limite || 6
      });
      return { ok: true, ...rag };
    }

    case 'resumen_categorias_catalogo': {
      const pubs = await Publicacion.findAll({
        where: { activa: true },
        attributes: ['categoria']
      });
      const conteo = {};
      for (const p of pubs) {
        const c = p.categoria || 'Otro';
        conteo[c] = (conteo[c] || 0) + 1;
      }
      return {
        ok: true,
        total_publicaciones_activas: pubs.length,
        por_categoria: conteo
      };
    }

    case 'revisar_estado_facebook': {
      const cfg = await FacebookSyncConfig.findOne({ order: [['id_config', 'ASC']] });
      return {
        ok: true,
        pagina: cfg?.page_name || 'Creaciones Yuli',
        auto_sync_activo: Boolean(cfg?.auto_sync_activo),
        intervalo_minutos: Number(cfg?.intervalo_minutos || 10),
        clave_vinculada: Boolean(cfg?.access_token || process.env.FACEBOOK_PAGE_ACCESS_TOKEN),
        ultima_sincronizacion: cfg?.ultima_sincronizacion || null,
        total_importadas: Number(cfg?.total_importadas || 0)
      };
    }

    case 'preparar_borrador_publicacion': {
      const titulo = String(args.titulo || '').trim();
      const descripcion = String(args.descripcion || '').trim();
      const categoria = String(args.categoria || 'Piñata').trim();
      if (titulo.length < 5 || descripcion.length < 10) {
        return {
          ok: false,
          error: 'Debes indicar un título de al menos 5 caracteres y una descripción de al menos 10 caracteres.'
        };
      }
      const borrador = {
        titulo,
        categoria,
        descripcion,
        precio_referencia_crc: Math.max(0, Number(args.precio_referencia_crc) || 0),
        cliente_referencia: 'Borrador asistido • Creaciones Yuli'
      };
      return {
        ok: true,
        requiere_aprobacion_humana: true,
        accion_pendiente: {
          tipo: 'publicar_borrador',
          datos: borrador
        },
        mensaje: 'Borrador listo para revisión y aprobación manual de la dueña.'
      };
    }

    // ---- AGENTE 4 (CLIENTE) ----
    case 'buscar_catalogo_rag': {
      if (!args.consulta || !String(args.consulta).trim()) {
        return { ok: false, error: 'Falta el campo consulta con lo que busca el cliente.' };
      }
      const rag = await buscarCatalogoRAG({
        consulta: args.consulta,
        categoria: args.categoria || '',
        precio_max_crc: args.precio_max_crc ?? null,
        limite: args.limite || 6
      });
      return { ok: true, ...rag };
    }

    case 'consultar_mis_pedidos': {
      const idUsuario = usuarioContexto?.id_usuario;
      if (!idUsuario) {
        return { ok: false, error: 'No se pudo identificar tu sesión para revisar tus pedidos.' };
      }

      const misPedidos = await Pedido.findAll({
        where: { id_usuario: idUsuario },
        include: [{ model: Cotizacion, as: 'cotizacion' }],
        order: [['created_at', 'DESC']],
        limit: 10
      });

      return {
        ok: true,
        total_mis_pedidos: misPedidos.length,
        pedidos: misPedidos.map((p) => ({
          id_pedido: p.id_pedido,
          titulo: p.cotizacion?.titulo_pedido || `Pedido #${p.id_pedido}`,
          categoria: p.cotizacion?.categoria_texto || 'Personalizado',
          estado: p.estado_pedido,
          fecha_entrega: p.fecha_entrega_comprometida,
          presupuesto_crc: Number(p.cotizacion?.monto_estimado_crc || p.total_crc || 0),
          respuesta_taller: p.cotizacion?.respuesta_admin || ''
        }))
      };
    }

    case 'consultar_info_taller': {
      return {
        ok: true,
        taller: {
          nombre: 'Creaciones Yuli',
          lema: 'Yo las creo, tú las revientas — Hecho con amor',
          ubicacion: 'Barranca, Puntarenas, Costa Rica (con entregas coordinadas y retiro en taller)',
          whatsapp: '5714-7889',
          horario: 'Lunes a Viernes 8:30 a.m. a 6:30 p.m. • Sábados 9:00 a.m. a 3:00 p.m.',
          anticipacion_recomendada: '5 a 10 días de anticipación para pedidos personalizados',
          forma_pago: '50% de adelanto por SINPE Móvil al confirmar y 50% al entregar',
          especialidades: [
            'Piñatas tradicionales, numéricas y 3D',
            'Cake toppers en foam escarchado',
            'Centros de mesa, cajitas dulceros y arreglos de graduación',
            'Decoraciones completas de fiestas y arcos de globos',
            'Maquetas escolares, trifoliares, faroles y manualidades en foam y fieltro'
          ]
        }
      };
    }

    case 'preparar_borrador_pedido': {
      const titulo = String(args.titulo_pedido || '').trim();
      const descripcion = String(args.descripcion || '').trim();
      const categoria = String(args.categoria || 'Piñata').trim();
      if (titulo.length < 4 || descripcion.length < 10) {
        return {
          ok: false,
          error: 'Debes indicar un titulo_pedido y una descripcion claros para preparar el borrador.'
        };
      }
      const borrador = {
        titulo_pedido: titulo,
        categoria,
        descripcion,
        presupuesto_estimado_crc: Math.max(0, Number(args.presupuesto_estimado_crc) || 0)
      };
      return {
        ok: true,
        requiere_aprobacion_humana: true,
        accion_pendiente: {
          tipo: 'aplicar_borrador_pedido',
          datos: borrador
        },
        mensaje: 'Borrador de pedido listo para que el cliente lo revise y envíe.'
      };
    }

    default:
      return { ok: false, error: `Herramienta desconocida: ${toolName}` };
  }
};
