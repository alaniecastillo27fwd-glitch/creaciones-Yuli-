import {
  Pedido,
  DetallePedido,
  Cotizacion,
  InsumoInventario,
  Publicacion,
  Producto,
  Categoria,
  Proveedor,
  HistorialTipoCambio,
  FacturaGasto,
  ConsentimientoLegal,
  SolicitudEliminacion,
  BitacoraAgenteIA,
  GestionTransaccion
} from '../models/index.js';
import { detectarInyeccionPrompt } from './aiPrivacyService.js';
import {
  analizarImagenReal,
  generarPortadaEstudioMarca
} from './studioImageService.js';

export { detectarInyeccionPrompt };

const STOP_WORDS_ES = new Set([
  'de', 'la', 'el', 'en', 'y', 'a', 'los', 'las', 'un', 'una', 'unos', 'unas',
  'para', 'con', 'por', 'del', 'al', 'que', 'como', 'me', 'mi', 'mis', 'su',
  'sus', 'lo', 'le', 'les', 'se', 'es', 'son', 'quiero', 'busco', 'tienen',
  'tienes', 'hay', 'hola', 'porfa', 'favor', 'sobre', 'cual', 'cuales'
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
 * Etiquetas en español sencillo para trazabilidad en pantalla (sin tecnicismos).
 */
export const TOOL_LABELS_ES = {
  listar_publicaciones_fotos: 'Galería de fotografías reales subidas',
  analizar_foto_publicacion: 'Análisis visual de foto original',
  generar_portada_estudio_ia: 'Generación de portada con fondo de marca',
  registrar_factura_gasto: 'Registro en facturas de gastos',
  consultar_facturas_gastos: 'Historial de facturas de insumos',
  buscar_catalogo_rag: 'Catálogo real y políticas de Creaciones Yuli',
  preparar_pieza_multimedia: 'Propuesta multimedia para redes',
  reporte_contable_mensual: 'Resumen contable mensual y márgenes',
  consultar_costos_insumos: 'Inventario y costos de materiales',
  consultar_pedidos_pendientes: 'Pedidos y cotizaciones registradas',
  calcular_cotizacion_capacidad_2: 'Cálculo de costos y capacidad (2 personas)',
  preparar_propuesta_cotizacion: 'Propuesta de cotización lista para aprobar',
  clasificar_ticket_cliente: 'Priorización y borrador de atención al cliente',
  analizar_top_productos_y_stock: 'Análisis histórico de ventas e inventario',
  auditar_cumplimiento_ley_8968: 'Auditoría de cumplimiento Ley N.º 8968 CR'
};

/**
 * Extrae campos de una factura electrónica XML de Hacienda CR si el texto contiene etiquetas XML.
 */
export const extraerCamposXmlFactura = (contenido = '') => {
  const txt = String(contenido || '');
  if (!/<FacturaElectronica|<TiqueteElectronico|<Emisor|<ResumenFactura/i.test(txt)) {
    return null;
  }

  const extraerTag = (bloque, tag) => {
    const m = bloque.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
    return m ? m[1].trim() : '';
  };

  const bloqueEmisor = extraerTag(txt, 'Emisor') || txt;
  const bloqueResumen = extraerTag(txt, 'ResumenFactura') || txt;

  const emisor = extraerTag(bloqueEmisor, 'NombreComercial') || extraerTag(bloqueEmisor, 'Nombre') || '';
  const cedula = extraerTag(bloqueEmisor, 'Numero') || '';
  const numeroComprobante =
    extraerTag(txt, 'NumeroConsecutivo') || extraerTag(txt, 'Clave').slice(0, 50) || '';
  const fechaRaw = extraerTag(txt, 'FechaEmision');
  const fecha = fechaRaw ? fechaRaw.slice(0, 10) : new Date().toISOString().slice(0, 10);
  const moneda = (extraerTag(bloqueResumen, 'CodigoMoneda') || 'CRC').toUpperCase() === 'USD' ? 'USD' : 'CRC';
  const subtotal = Number(
    extraerTag(bloqueResumen, 'TotalVentaNeta') ||
      extraerTag(bloqueResumen, 'TotalGravado') ||
      extraerTag(bloqueResumen, 'TotalVenta') ||
      0
  );
  const iva = Number(extraerTag(bloqueResumen, 'TotalImpuesto') || 0);
  const total = Number(extraerTag(bloqueResumen, 'TotalComprobante') || subtotal + iva);
  const detalle = extraerTag(txt, 'Detalle') || 'Compra de insumos artesanales';

  return {
    emisor: emisor || 'Proveedor de Insumos',
    cedula_emisor: cedula,
    numero_comprobante: numeroComprobante,
    fecha_emision: fecha,
    moneda_original: moneda,
    subtotal: Number.isFinite(subtotal) ? Number(subtotal.toFixed(2)) : 0,
    iva: Number.isFinite(iva) ? Number(iva.toFixed(2)) : 0,
    total: Number.isFinite(total) ? Number(total.toFixed(2)) : Number((subtotal + iva).toFixed(2)),
    concepto_gasto: detalle.slice(0, 180)
  };
};

/**
 * Recuperación RAG top-k sobre las 154+ publicaciones reales, productos base y políticas internas.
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
      fuente: `Sección Catálogo • Publicación #${p.id_publicacion}`,
      titulo: p.titulo,
      categoria: p.categoria || 'Otro',
      descripcion: p.descripcion || '',
      precio_crc: Number(p.precio_referencia_crc || 0)
    });
  }
  for (const pr of productos) {
    documentos.push({
      fuente: `Sección Catálogo Base • Producto #${pr.id_producto}`,
      titulo: pr.nombre,
      categoria: pr.categoria?.nombre || 'Catálogo',
      descripcion: pr.descripcion || '',
      precio_crc: Number(pr.precio_base_crc || 0)
    });
  }

  const calificados = [];
  for (const doc of documentos) {
    if (maxPrecio !== null && doc.precio_crc > 0 && doc.precio_crc > maxPrecio) continue;

    const normTitulo = normalizarTexto(doc.titulo);
    const normCat = normalizarTexto(doc.categoria);
    const normDesc = normalizarTexto(doc.descripcion);

    if (catFiltro && !normCat.includes(catFiltro) && !normTitulo.includes(catFiltro)) continue;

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

    if (puntaje > 0) calificados.push({ ...doc, relevancia: puntaje });
  }

  calificados.sort((a, b) => b.relevancia - a.relevancia);
  const topK = calificados.slice(0, maxItems);

  return {
    total_revisados: documentos.length,
    total_coincidencias: calificados.length,
    politicas_internas: {
      seccion_tiempos: 'Política de Tiempos: piñatas y pedidos a medida requieren 5 a 10 días de anticipación (maquetas complejas 6 a 10 días).',
      seccion_pagos: 'Política de Adelantos: 50% de adelanto por SINPE Móvil, transferencia o efectivo para iniciar producción y 50% contra entrega.',
      seccion_ubicacion: 'Taller Creaciones Yuli: Barranca, Puntarenas, Costa Rica • Horario L-V 8:30 a.m. a 6:30 p.m., Sábados 9:00 a.m. a 3:00 p.m. • WhatsApp 5714-7889.'
    },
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
 * Definiciones de herramientas para el Catálogo Oficial de 8 Agentes (Sección 4.3).
 */
export const TOOL_SCHEMAS = {
  // ---- AGENTE 1: LECTOR DE FACTURAS DE INSUMOS ----
  registrar_factura_gasto: {
    type: 'function',
    function: {
      name: 'registrar_factura_gasto',
      description:
        'Extrae y registra automáticamente una factura de librería o ferretería (emisor, fecha, subtotal, IVA y total) en la tabla facturas_gastos de la base de datos.',
      parameters: {
        type: 'object',
        properties: {
          emisor: { type: 'string', description: 'Nombre comercial de la librería, papelería o ferretería emisora.' },
          cedula_emisor: { type: 'string', description: 'Cédula jurídica o física del proveedor (opcional).' },
          numero_comprobante: { type: 'string', description: 'Número consecutivo o número de factura.' },
          fecha_emision: { type: 'string', description: 'Fecha de la factura en formato YYYY-MM-DD.' },
          moneda_original: { type: 'string', enum: ['CRC', 'USD'], description: 'Moneda de la factura (por defecto CRC).' },
          subtotal: { type: 'number', description: 'Monto neto/subtotal antes de IVA.' },
          iva: { type: 'number', description: 'Monto del impuesto IVA (0 si es exento).' },
          concepto_gasto: { type: 'string', description: 'Descripción de los insumos comprados (ej. papel crepé, foam, silicón).' }
        },
        required: ['emisor', 'subtotal', 'concepto_gasto']
      }
    }
  },
  consultar_facturas_gastos: {
    type: 'function',
    function: {
      name: 'consultar_facturas_gastos',
      description:
        'Consulta las facturas de compra de insumos registradas en facturas_gastos (con emisor, fecha, subtotal, IVA y total).',
      parameters: {
        type: 'object',
        properties: {
          limite: { type: 'number', description: 'Cantidad máxima de facturas a listar (por defecto 15).' }
        }
      }
    }
  },

  // ---- AGENTE 2 & 3: CATÁLOGO RAG + GENERADOR MULTIMEDIA ----
  buscar_catalogo_rag: {
    type: 'function',
    function: {
      name: 'buscar_catalogo_rag',
      description:
        'Busca en el catálogo real de más de 150 creaciones y políticas internas de Creaciones Yuli por tema, categoría o presupuesto.',
      parameters: {
        type: 'object',
        properties: {
          consulta: { type: 'string', description: 'Tema, producto o temporada a buscar.' },
          categoria: { type: 'string', description: 'Categoría opcional (Piñata, Toppers, Maqueta, Decoración de fiesta, Manualidad).' },
          precio_max_crc: { type: 'number', description: 'Presupuesto máximo opcional en colones.' },
          limite: { type: 'number', description: 'Máximo de resultados (1 a 10).' }
        },
        required: ['consulta']
      }
    }
  },
  preparar_pieza_multimedia: {
    type: 'function',
    function: {
      name: 'preparar_pieza_multimedia',
      description:
        'Estructura una propuesta completa de contenido multimedia para redes sociales (copy, guion corto, hashtags y propuesta visual) lista para que el Administrador o Colaborador la revise y publique.',
      parameters: {
        type: 'object',
        properties: {
          titulo: { type: 'string', description: 'Título de la campaña o publicación (sin emojis).' },
          categoria: {
            type: 'string',
            enum: ['Piñata', 'Decoración de fiesta', 'Toppers', 'Centros de mesa', 'Manualidad', 'Maqueta', 'Otro']
          },
          ocasion: { type: 'string', description: 'Temporada u ocasión (cumpleaños, graduación, Navidad, Día del Niño, etc.).' },
          tono: { type: 'string', description: 'Tono elegido (alegre, elegante, emotivo, urgente).' },
          copy_redes: { type: 'string', description: 'Texto promocional listo para Facebook o Instagram (sin emojis).' },
          guion_corto: { type: 'string', description: 'Guion breve de 15 a 30 segundos para reel o historia.' },
          hashtags: { type: 'array', items: { type: 'string' }, description: 'Lista de 4 a 8 hashtags relevantes.' },
          propuesta_visual: { type: 'string', description: 'Descripción detallada de la composición fotográfica o pieza visual sugerida.' },
          precio_referencia_crc: { type: 'number', description: 'Precio referencial sugerido en colones (0 si es a cotizar).' }
        },
        required: ['titulo', 'categoria', 'copy_redes', 'guion_corto', 'hashtags', 'propuesta_visual']
      }
    }
  },

  // ---- AGENTE 4: AGENTE CONTABLE Y DE COSTOS ----
  reporte_contable_mensual: {
    type: 'function',
    function: {
      name: 'reporte_contable_mensual',
      description:
        'Clasifica ingresos reales por categoría (fiestas, maquetas, hogar, otros) y gastos de materiales (facturas_gastos + transacciones) dentro de un rango de fechas, calculando utilidad neta y alertas de margen.',
      parameters: {
        type: 'object',
        properties: {
          fecha_inicio: { type: 'string', description: 'Fecha inicial YYYY-MM-DD (opcional).' },
          fecha_fin: { type: 'string', description: 'Fecha final YYYY-MM-DD (opcional).' }
        }
      }
    }
  },

  // ---- AGENTE 5: COTIZADOR INTELIGENTE A MEDIDA (CAPACIDAD 2 PERSONAS) ----
  consultar_costos_insumos: {
    type: 'function',
    function: {
      name: 'consultar_costos_insumos',
      description:
        'Consulta todos los insumos y materiales registrados en insumos_inventario con su costo unitario real en colones, stock actual y stock mínimo.',
      parameters: {
        type: 'object',
        properties: {
          busqueda: { type: 'string', description: 'Palabra clave del material o vacío para listar todos.' }
        }
      }
    }
  },
  consultar_pedidos_pendientes: {
    type: 'function',
    function: {
      name: 'consultar_pedidos_pendientes',
      description:
        'Consulta las solicitudes de pedidos y cotizaciones registradas en el taller con fecha de entrega, presupuesto, estado y especificaciones.',
      parameters: {
        type: 'object',
        properties: {
          solo_pendientes: { type: 'boolean', description: 'Si es true filtra únicamente los pedidos pendientes.' },
          limite: { type: 'number', description: 'Cantidad máxima de pedidos (1 a 15).' }
        }
      }
    }
  },
  calcular_cotizacion_capacidad_2: {
    type: 'function',
    function: {
      name: 'calcular_cotizacion_capacidad_2',
      description:
        'Estima costo de materiales, horas de trabajo artesanal considerando la capacidad de 2 personas del taller, días calendario necesarios frente a la fecha límite, merma, margen y precio sugerido en colones.',
      parameters: {
        type: 'object',
        properties: {
          tipo_pieza: { type: 'string', description: 'Tipo de pieza (ej. piñata 3D, maqueta universitaria, centro de mesa).' },
          tamano_cm: { type: 'number', description: 'Tamaño aproximado en centímetros (opcional).' },
          costo_materiales_crc: { type: 'number', description: 'Costo estimado de materiales en colones (CRC).' },
          horas_totales_trabajo: { type: 'number', description: 'Horas totales de mano de obra artesanal requeridas.' },
          fecha_limite: { type: 'string', description: 'Fecha límite de entrega YYYY-MM-DD (opcional).' },
          tarifa_hora_crc: { type: 'number', description: 'Tarifa por hora artesanal en colones (por defecto 2200).' },
          porcentaje_margen: { type: 'number', description: 'Margen de ganancia deseado en porcentaje (por defecto 35).' }
        },
        required: ['tipo_pieza', 'costo_materiales_crc', 'horas_totales_trabajo']
      }
    }
  },
  preparar_propuesta_cotizacion: {
    type: 'function',
    function: {
      name: 'preparar_propuesta_cotizacion',
      description:
        'Prepara una propuesta de cotización estructurada lista para que la Administradora la apruebe y aplique al pedido con un clic.',
      parameters: {
        type: 'object',
        properties: {
          id_pedido: { type: 'number', description: 'ID del pedido del cliente (opcional).' },
          titulo_pedido: { type: 'string', description: 'Nombre del proyecto personalizado.' },
          precio_sugerido_crc: { type: 'number', description: 'Precio final sugerido en colones.' },
          tiempo_estimado_dias: { type: 'number', description: 'Días calendario estimados considerando capacidad de 2 personas.' },
          resumen_costos: { type: 'string', description: 'Resumen del desglose de materiales, horas y margen.' },
          mensaje_cliente: { type: 'string', description: 'Mensaje cálido sin emojis para enviar al cliente con precio, plazo y adelanto 50% SINPE.' }
        },
        required: ['titulo_pedido', 'precio_sugerido_crc', 'mensaje_cliente']
      }
    }
  },

  // ---- AGENTE 6: AGENTE DE ATENCIÓN AL CLIENTE ----
  clasificar_ticket_cliente: {
    type: 'function',
    function: {
      name: 'clasificar_ticket_cliente',
      description:
        'Clasifica y prioriza una consulta, solicitud urgente o reclamo de cliente y genera un borrador de respuesta cordial listo para enviar.',
      parameters: {
        type: 'object',
        properties: {
          prioridad: { type: 'string', enum: ['alta', 'media', 'baja'] },
          categoria_ticket: {
            type: 'string',
            enum: ['pedido_urgente', 'reclamo_calidad', 'cambio_diseno', 'consulta_precio', 'seguimiento_entrega', 'otro']
          },
          motivo_prioridad: { type: 'string', description: 'Justificación breve del nivel de prioridad asignado.' },
          tiempo_respuesta_objetivo: { type: 'string', description: 'Ej. Inmediato (< 1 hora), Mismo día, 24 horas.' },
          borrador_respuesta: { type: 'string', description: 'Propuesta de respuesta cálida y profesional sin emojis para el cliente.' }
        },
        required: ['prioridad', 'categoria_ticket', 'motivo_prioridad', 'borrador_respuesta']
      }
    }
  },

  // ---- AGENTE 7: ANALISTA DE DATOS Y REPORTES ----
  analizar_top_productos_y_stock: {
    type: 'function',
    function: {
      name: 'analizar_top_productos_y_stock',
      description:
        'Consulta los datos históricos de pedidos, detalle de pedidos, catálogo, transacciones e inventario para generar rankings de productos más vendidos, rotación de materiales y métricas clave.',
      parameters: {
        type: 'object',
        properties: {
          top_n: { type: 'number', description: 'Cantidad de productos top a mostrar (por defecto 5).' },
          ultimos_dias: { type: 'number', description: 'Rango en días hacia atrás (ej. 30, 90). Si se omite analiza todo el histórico.' }
        }
      }
    }
  },

  // ---- ESTUDIO FOTOGRÁFICO IA (PORTADAS CON FONDO DE MARCA) ----
  listar_publicaciones_fotos: {
    type: 'function',
    function: {
      name: 'listar_publicaciones_fotos',
      description:
        'Lista las publicaciones ya subidas en Creaciones Yuli con su fotografía real original y el estado de su portada de estudio.',
      parameters: {
        type: 'object',
        properties: {
          busqueda: { type: 'string', description: 'Palabra clave opcional para filtrar por título o categoría.' },
          limite: { type: 'integer', description: 'Cantidad máxima de resultados (por defecto 12).' }
        }
      }
    }
  },
  analizar_foto_publicacion: {
    type: 'function',
    function: {
      name: 'analizar_foto_publicacion',
      description:
        'Analiza la fotografía real de una publicación existente (resolución, color dominante del objeto/decoración, fondo original y paleta oficial de Creaciones Yuli recomendada).',
      parameters: {
        type: 'object',
        properties: {
          id_publicacion: { type: 'integer', description: 'ID de la publicación cuya foto original se analizará.' }
        },
        required: ['id_publicacion']
      }
    }
  },
  generar_portada_estudio_ia: {
    type: 'function',
    function: {
      name: 'generar_portada_estudio_ia',
      description:
        'Analiza la foto real de una publicación ya subida, conserva el objeto o decoración original fielmente, reemplaza el fondo por los colores oficiales de la página Creaciones Yuli y la guarda como portada principal para los espectadores (manteniendo la imagen real al entrar a la publicación).',
      parameters: {
        type: 'object',
        properties: {
          id_publicacion: { type: 'integer', description: 'ID de la publicación ya subida en la base de datos.' },
          paleta: {
            type: 'string',
            enum: ['auto', 'crema_dorado', 'turquesa_marca', 'fucsia_fiesta', 'atelier_combinado'],
            description: 'Paleta oficial de fondo de la página (usa "auto" para que se elija según el análisis de color del objeto).'
          }
        },
        required: ['id_publicacion']
      }
    }
  },

  // ---- AGENTE 8: ASISTENTE DE CUMPLIMIENTO Y GOBERNANZA (LEY N.º 8968) ----
  auditar_cumplimiento_ley_8968: {
    type: 'function',
    function: {
      name: 'auditar_cumplimiento_ley_8968',
      description:
        'Consulta consentimientos_legales, solicitudes_eliminacion (ARCO) y bitacora_agentes_ia en la base de datos y emite un dictamen estructurado de cumplimiento frente a la Política de Privacidad y la Ley N.º 8968 de Costa Rica.',
      parameters: {
        type: 'object',
        properties: {
          dictamen: { type: 'string', enum: ['cumple', 'cumple_con_observaciones', 'riesgo_incumplimiento'] },
          resumen_auditoria: { type: 'string', description: 'Conclusión clara del análisis legal.' },
          hallazgos: { type: 'array', items: { type: 'string' }, description: 'Lista de hallazgos detectados.' },
          recomendaciones: { type: 'array', items: { type: 'string' }, description: 'Ajustes recomendados para asegurar cumplimiento.' }
        },
        required: ['dictamen', 'resumen_auditoria', 'hallazgos', 'recomendaciones']
      }
    }
  }
};

/**
 * Matriz estricta de mínimo privilegio por agente (Catálogo Oficial de 8 Agentes).
 */
export const HERRAMIENTAS_POR_AGENTE = {
  estudio_imagenes: [
    'listar_publicaciones_fotos',
    'analizar_foto_publicacion',
    'generar_portada_estudio_ia'
  ],
  // Molly para usuarios/clientes: 0 herramientas internas (solo RAG público del catálogo y políticas)
  molly_rag: [],
  // Molly para la Administradora (verificado estrictamente por JWT en servidor):
  // incluye todo lo de clientes/publicidad + stock, cotizaciones, pendientes y seguimiento interno
  molly_admin: [
    'buscar_catalogo_rag',
    'consultar_costos_insumos',
    'consultar_pedidos_pendientes',
    'reporte_contable_mensual',
    'consultar_facturas_gastos',
    'analizar_top_productos_y_stock'
  ],
  generador_contenido: ['buscar_catalogo_rag', 'preparar_pieza_multimedia'],
  agente_contable: ['reporte_contable_mensual', 'consultar_facturas_gastos', 'consultar_costos_insumos'],
  cotizador_medida: [
    'consultar_costos_insumos',
    'consultar_pedidos_pendientes',
    'calcular_cotizacion_capacidad_2',
    'preparar_propuesta_cotizacion'
  ],
  atencion_cliente: ['consultar_pedidos_pendientes', 'clasificar_ticket_cliente'],
  analista_datos: ['analizar_top_productos_y_stock', 'consultar_pedidos_pendientes'],
  cumplimiento_gobernanza: ['auditar_cumplimiento_ley_8968']
};

export const obtenerHerramientasDeAgente = (agentId) => {
  const idNorm = agentId === 'agente_asesor_cliente' ? 'molly_rag' : agentId;
  const permitidas = HERRAMIENTAS_POR_AGENTE[idNorm] || [];
  return permitidas.map((name) => TOOL_SCHEMAS[name]).filter(Boolean);
};

const clasificarRubroContable = (categoria = '', concepto = '') => {
  const txt = normalizarTexto(`${categoria} ${concepto}`);
  if (/maqueta|trifoliar|feria|escolar|universit|didactic|fieltro/.test(txt)) return 'maquetas';
  if (/hogar|cuadro|flor|rosa|ramo|navid|farol|graduaci|regalo|caja/.test(txt)) return 'hogar';
  if (/pinata|topper|centro|fiesta|cumple|globo|dulcero|bolsita|lazo|decoraci/.test(txt)) return 'fiestas';
  return 'otros';
};

export const ejecutarHerramientaAgente = async (agentId, toolName, rawArgs = {}) => {
  const idNorm = agentId === 'agente_asesor_cliente' ? 'molly_rag' : agentId;
  const permitidas = HERRAMIENTAS_POR_AGENTE[idNorm] || [];
  if (!permitidas.includes(toolName)) {
    return {
      ok: false,
      error: `Herramienta "${toolName}" no permitida para este agente (principio de mínimo privilegio).`
    };
  }

  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};

  switch (toolName) {
    // ---- ESTUDIO FOTOGRÁFICO IA: PORTADAS CON FONDO DE MARCA ----
    case 'listar_publicaciones_fotos': {
      const limite = Math.min(Math.max(Number(args.limite) || 12, 1), 30);
      const q = normalizarTexto(args.busqueda || '');
      const pubs = await Publicacion.findAll({
        where: { activa: true },
        order: [['id_publicacion', 'DESC']],
        limit: 160
      });
      const filtradas = q
        ? pubs.filter((p) => normalizarTexto(`${p.titulo} ${p.categoria}`).includes(q))
        : pubs;
      return {
        ok: true,
        total: filtradas.length,
        publicaciones: filtradas.slice(0, limite).map((p) => ({
          id_publicacion: p.id_publicacion,
          titulo: p.titulo,
          categoria: p.categoria,
          imagen_real: p.imagen,
          tiene_portada_ia: Boolean(p.imagen_portada_ia),
          imagen_portada_ia: p.imagen_portada_ia || null
        }))
      };
    }

    case 'analizar_foto_publicacion': {
      const idPub = Number(args.id_publicacion);
      if (!Number.isInteger(idPub) || idPub <= 0) {
        return { ok: false, error: 'Indica un id_publicacion numérico válido.' };
      }
      const pub = await Publicacion.findByPk(idPub);
      if (!pub || !pub.imagen) {
        return { ok: false, error: `No se encontró una publicación con foto original para el ID #${idPub}.` };
      }
      const analisis = await analizarImagenReal(pub.imagen);
      return {
        ok: true,
        id_publicacion: pub.id_publicacion,
        titulo: pub.titulo,
        categoria: pub.categoria,
        imagen_real: pub.imagen,
        analisis_visual: analisis
      };
    }

    case 'generar_portada_estudio_ia': {
      const idPub = Number(args.id_publicacion);
      if (!Number.isInteger(idPub) || idPub <= 0) {
        return { ok: false, error: 'Indica un id_publicacion numérico válido.' };
      }
      const pub = await Publicacion.findByPk(idPub);
      if (!pub || !pub.imagen) {
        return { ok: false, error: `No se encontró la publicación #${idPub} o no tiene foto original.` };
      }

      const resultado = await generarPortadaEstudioMarca({
        idPublicacion: pub.id_publicacion,
        imagenOriginal: pub.imagen,
        paletaSolicitada: args.paleta || 'auto'
      });

      if (typeof pub.update === 'function') {
        await pub.update({ imagen_portada_ia: resultado.imagen_portada_ia });
      }

      const datosPortada = {
        id_publicacion: pub.id_publicacion,
        titulo: pub.titulo,
        categoria: pub.categoria,
        imagen_real: pub.imagen,
        imagen_portada_ia: resultado.imagen_portada_ia,
        paleta_aplicada: resultado.paleta_aplicada,
        analisis_visual: resultado.analisis_visual
      };

      return {
        ok: true,
        guardado_como_portada_principal: true,
        foto_real_conservada_en_detalle: true,
        accion_pendiente: {
          tipo: 'portada_ia_generada',
          datos: datosPortada
        },
        ...datosPortada
      };
    }

    // ---- AGENTE 1: LECTOR DE FACTURAS DE INSUMOS ----
    case 'registrar_factura_gasto': {
      const emisor = String(args.emisor || '').trim();
      const subtotal = Number(args.subtotal);
      const iva = Math.max(0, Number(args.iva) || 0);
      const concepto = String(args.concepto_gasto || 'Insumos artesanales').trim().slice(0, 200);

      if (!emisor || !Number.isFinite(subtotal) || subtotal < 0) {
        return { ok: false, error: 'Se requiere emisor y un subtotal numérico válido para registrar la factura.' };
      }

      const moneda = String(args.moneda_original || 'CRC').toUpperCase() === 'USD' ? 'USD' : 'CRC';
      const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(args.fecha_emision || ''))
        ? String(args.fecha_emision)
        : new Date().toISOString().slice(0, 10);
      const numeroComprobante =
        String(args.numero_comprobante || '').trim().slice(0, 60) ||
        `FAC-${Date.now().toString(36).toUpperCase()}`;

      // Buscar o crear proveedor real en PostgreSQL
      let proveedor = null;
      const proveedores = await Proveedor.findAll({ limit: 80 });
      const normEmisor = normalizarTexto(emisor);
      proveedor = proveedores.find((p) => normalizarTexto(p.nombre_comercial).includes(normEmisor) || normEmisor.includes(normalizarTexto(p.nombre_comercial)));

      if (!proveedor && Proveedor?.create) {
        const cedula =
          String(args.cedula_emisor || '').replace(/[^0-9-]/g, '').slice(0, 25) ||
          `PROV-${Date.now().toString().slice(-8)}`;
        proveedor = await Proveedor.create({
          nombre_comercial: emisor.slice(0, 120),
          cedula_juridica_fisica: cedula,
          activo: true
        });
      }

      // Buscar último tipo de cambio registrado (o crear referencia)
      let tc = await HistorialTipoCambio.findOne({ order: [['fecha_consulta', 'DESC']] });
      if (!tc && HistorialTipoCambio?.create) {
        tc = await HistorialTipoCambio.create({
          fecha_consulta: fecha,
          compra_crc: 438.12,
          venta_crc: 445.26,
          fuente_api: 'Ministerio de Hacienda CR'
        });
      }

      const yaExiste = await FacturaGasto.findOne({ where: { numero_comprobante: numeroComprobante } });
      const numeroFinal = yaExiste
        ? `${numeroComprobante.slice(0, 48)}-${Date.now().toString(36).slice(-4).toUpperCase()}`
        : numeroComprobante;

      const creada = await FacturaGasto.create({
        id_proveedor: proveedor?.id_proveedor || 1,
        id_tipo_cambio: tc?.id_tipo_cambio || 1,
        numero_comprobante: numeroFinal,
        fecha_emision: fecha,
        moneda_original: moneda,
        monto_neto: Number(subtotal.toFixed(2)),
        monto_impuesto: Number(iva.toFixed(2)),
        concepto_gasto: concepto
      });

      const total = Number((subtotal + iva).toFixed(2));
      const facturaJson = {
        id_factura_gasto: creada.id_factura_gasto,
        emisor: proveedor?.nombre_comercial || emisor,
        numero_comprobante: numeroFinal,
        fecha,
        moneda,
        subtotal: Number(subtotal.toFixed(2)),
        iva: Number(iva.toFixed(2)),
        total,
        concepto_gasto: concepto
      };

      return {
        ok: true,
        guardado_en_tabla: 'facturas_gastos',
        factura: facturaJson,
        accion_pendiente: {
          tipo: 'factura_registrada',
          datos: facturaJson
        }
      };
    }

    case 'consultar_facturas_gastos': {
      const limite = Math.min(Math.max(Number(args.limite) || 15, 1), 40);
      const filas = await FacturaGasto.findAll({
        include: [{ model: Proveedor, as: 'proveedor', attributes: ['nombre_comercial'] }],
        order: [['fecha_emision', 'DESC'], ['id_factura_gasto', 'DESC']],
        limit: limite
      });

      const facturas = filas.map((f) => {
        const sub = Number(f.monto_neto || 0);
        const iva = Number(f.monto_impuesto || 0);
        return {
          id_factura_gasto: f.id_factura_gasto,
          emisor: f.proveedor?.nombre_comercial || `Proveedor #${f.id_proveedor}`,
          numero_comprobante: f.numero_comprobante,
          fecha: f.fecha_emision,
          moneda: f.moneda_original,
          subtotal: sub,
          iva,
          total: Number((sub + iva).toFixed(2)),
          concepto: f.concepto_gasto
        };
      });

      return { ok: true, total_facturas: facturas.length, facturas };
    }

    // ---- AGENTE 3: GENERADOR DE CONTENIDO MULTIMEDIA ----
    case 'buscar_catalogo_rag': {
      const rag = await buscarCatalogoRAG({
        consulta: args.consulta || '',
        categoria: args.categoria || '',
        precio_max_crc: args.precio_max_crc ?? null,
        limite: args.limite || 6
      });
      return { ok: true, ...rag };
    }

    case 'preparar_pieza_multimedia': {
      const titulo = String(args.titulo || '').trim();
      const copy = String(args.copy_redes || '').trim();
      if (titulo.length < 4 || copy.length < 10) {
        return { ok: false, error: 'Indica un título y copy promocional válidos.' };
      }
      const pieza = {
        titulo,
        categoria: String(args.categoria || 'Piñata'),
        ocasion: String(args.ocasion || 'Temporada'),
        tono: String(args.tono || 'Alegre y cercano'),
        copy_redes: copy,
        guion_corto: String(args.guion_corto || '').trim(),
        hashtags: Array.isArray(args.hashtags) ? args.hashtags.slice(0, 10) : [],
        propuesta_visual: String(args.propuesta_visual || '').trim(),
        precio_referencia_crc: Math.max(0, Number(args.precio_referencia_crc) || 0)
      };
      return {
        ok: true,
        requiere_aprobacion_humana: true,
        accion_pendiente: {
          tipo: 'publicar_pieza_multimedia',
          datos: pieza
        },
        pieza
      };
    }

    // ---- AGENTE 4: AGENTE CONTABLE Y DE COSTOS ----
    case 'reporte_contable_mensual': {
      const [transacciones, facturas] = await Promise.all([
        GestionTransaccion.findAll({ order: [['fecha_transaccion', 'DESC']], limit: 300 }),
        FacturaGasto.findAll({ order: [['fecha_emision', 'DESC']], limit: 200 })
      ]);

      const inicioMs = args.fecha_inicio ? new Date(`${args.fecha_inicio}T00:00:00`).getTime() : null;
      const finMs = args.fecha_fin ? new Date(`${args.fecha_fin}T23:59:59`).getTime() : null;

      const enRango = (fechaVal) => {
        const t = new Date(fechaVal).getTime();
        if (Number.isNaN(t)) return true;
        if (inicioMs && t < inicioMs) return false;
        if (finMs && t > finMs) return false;
        return true;
      };

      const ingresosPorCategoria = { fiestas: 0, maquetas: 0, hogar: 0, otros: 0 };
      const gastosPorRubro = { materiales: 0, operacion: 0, otros: 0 };
      let totalIngresos = 0;
      let totalGastos = 0;

      for (const tx of transacciones) {
        if (!enRango(tx.fecha_transaccion)) continue;
        const monto = Number(tx.total_crc || 0);
        if (tx.tipo === 'venta') {
          totalIngresos += monto;
          const cat = clasificarRubroContable(tx.categoria, tx.concepto);
          ingresosPorCategoria[cat] += monto;
        } else {
          totalGastos += monto;
          const norm = normalizarTexto(`${tx.categoria} ${tx.concepto}`);
          if (/material|insumo|papel|carton|foam|silicon|pintura/.test(norm)) gastosPorRubro.materiales += monto;
          else if (/envio|luz|agua|alquiler|transporte|empaque/.test(norm)) gastosPorRubro.operacion += monto;
          else gastosPorRubro.otros += monto;
        }
      }

      let totalFacturasInsumos = 0;
      for (const f of facturas) {
        if (!enRango(f.fecha_emision)) continue;
        const montoFactura = Number(f.monto_neto || 0) + Number(f.monto_impuesto || 0);
        totalFacturasInsumos += montoFactura;
        gastosPorRubro.materiales += montoFactura;
        totalGastos += montoFactura;
      }

      const utilidadNeta = Math.round(totalIngresos - totalGastos);
      const margenPct = totalIngresos > 0 ? Number(((utilidadNeta / totalIngresos) * 100).toFixed(1)) : 0;

      const alertasMargen = [];
      if (totalIngresos === 0) alertasMargen.push('No hay ventas registradas en el rango seleccionado.');
      else if (margenPct < 25) alertasMargen.push(`Margen neto bajo (${margenPct}%): revisar precios de venta y costos de materiales.`);
      else if (margenPct < 35) alertasMargen.push(`Margen moderado (${margenPct}%): vigilar compras de insumos y mermas.`);
      else alertasMargen.push(`Margen saludable (${margenPct}%) dentro de la meta artesanal del taller.`);

      return {
        ok: true,
        rango: { fecha_inicio: args.fecha_inicio || 'Histórico', fecha_fin: args.fecha_fin || 'Hoy' },
        ingresos_por_categoria_crc: ingresosPorCategoria,
        gastos_por_rubro_crc: gastosPorRubro,
        facturas_insumos_incluidas_crc: Math.round(totalFacturasInsumos),
        total_ingresos_crc: Math.round(totalIngresos),
        total_gastos_crc: Math.round(totalGastos),
        utilidad_neta_crc: utilidadNeta,
        margen_neto_porcentaje: margenPct,
        alertas_margen: alertasMargen
      };
    }

    // ---- AGENTE 5: COTIZADOR INTELIGENTE A MEDIDA ----
    case 'consultar_costos_insumos': {
      const busqueda = normalizarTexto(args.busqueda || '');
      const insumos = await InsumoInventario.findAll({ order: [['nombre_insumo', 'ASC']], limit: 80 });
      const filtrados = busqueda
        ? insumos.filter((i) => normalizarTexto(i.nombre_insumo).includes(busqueda))
        : insumos;
      const mapeados = filtrados.slice(0, 25).map((i) => ({
        nombre: i.nombre_insumo,
        unidad: i.unidad_medida,
        costo_unitario_crc: Number(i.costo_unitario_crc || 0),
        stock_actual: Number(i.stock_actual || 0),
        stock_minimo: Number(i.stock_minimo || 0),
        alerta_stock_bajo: Number(i.stock_actual || 0) <= Number(i.stock_minimo || 0)
      }));
      const enAlerta = mapeados.filter((i) => i.alerta_stock_bajo);
      return {
        ok: true,
        total: filtrados.length,
        total_en_alerta: enAlerta.length,
        insumos_en_alerta: enAlerta,
        insumos: mapeados
      };
    }

    case 'consultar_pedidos_pendientes': {
      const limite = Math.min(Math.max(Number(args.limite) || 10, 1), 15);
      const pedidos = await Pedido.findAll({
        include: [{ model: Cotizacion, as: 'cotizacion' }],
        order: [['created_at', 'DESC']],
        limit: 30
      });
      const pendientesLista = pedidos.filter(
        (p) => p.estado_pedido === 'pendiente_adelanto' || p.cotizacion?.estado === 'pendiente'
      );
      const aceptadosLista = pedidos.filter(
        (p) => p.estado_pedido === 'en_produccion' || p.cotizacion?.estado === 'aceptado'
      );
      const filtrados = args.solo_pendientes ? pendientesLista : pedidos;
      return {
        ok: true,
        total_registrados: pedidos.length,
        pendientes_count: pendientesLista.length,
        aceptados_o_en_proceso_count: aceptadosLista.length,
        pedidos: filtrados.slice(0, limite).map((p) => ({
          id_pedido: p.id_pedido,
          titulo: p.cotizacion?.titulo_pedido || `Pedido #${p.id_pedido}`,
          categoria: p.cotizacion?.categoria_texto || 'Personalizado',
          estado: p.estado_pedido,
          fecha_entrega: p.fecha_entrega_comprometida,
          presupuesto_crc: Number(p.cotizacion?.monto_estimado_crc || 0),
          detalle: String(p.cotizacion?.especificaciones_personalizadas || '').slice(0, 180)
        }))
      };
    }

    case 'calcular_cotizacion_capacidad_2': {
      const mat = Number(args.costo_materiales_crc);
      const horas = Number(args.horas_totales_trabajo);
      if (!Number.isFinite(mat) || mat < 0 || !Number.isFinite(horas) || horas <= 0) {
        return { ok: false, error: 'Indica costo_materiales_crc (>= 0) y horas_totales_trabajo (> 0).' };
      }

      const CAPACIDAD_PERSONAS = 2;
      const HORAS_PRODUCTIVAS_DIA_EQUIPO = CAPACIDAD_PERSONAS * 6; // 12 horas/día entre 2 personas
      const tarifa = Number(args.tarifa_hora_crc) > 0 ? Number(args.tarifa_hora_crc) : 2200;
      const margenPct = Number(args.porcentaje_margen) >= 5 ? Math.min(Number(args.porcentaje_margen), 120) : 35;

      // Días de trabajo con 2 personas + 1-2 días de secado artesanal
      const diasProduccion = Math.max(1, Math.ceil(horas / HORAS_PRODUCTIVAS_DIA_EQUIPO));
      const diasSecado = /pinata|maqueta|3d/i.test(String(args.tipo_pieza || '')) ? 2 : 1;
      const diasTotalesEstimados = diasProduccion + diasSecado;

      let diasHastaFecha = null;
      let recargoUrgenciaPct = 0;
      if (args.fecha_limite) {
        const target = new Date(`${String(args.fecha_limite).slice(0, 10)}T12:00:00`);
        if (!Number.isNaN(target.getTime())) {
          diasHastaFecha = Math.ceil((target.getTime() - Date.now()) / 86400000);
          if (diasHastaFecha < diasTotalesEstimados) {
            recargoUrgenciaPct = diasHastaFecha <= 2 ? 25 : 15;
          }
        }
      }

      const merma = Math.round(mat * 0.1);
      const manoObra = Math.round(horas * tarifa);
      const costoBase = Math.round(mat + merma + manoObra);
      const recargoUrgencia = Math.round(costoBase * (recargoUrgenciaPct / 100));
      const subtotal = costoBase + recargoUrgencia;
      const precioSugerido = Math.ceil((subtotal * (1 + margenPct / 100)) / 500) * 500;
      const adelantoSinpe = Math.round(precioSugerido * 0.5);

      return {
        ok: true,
        planificacion_equipo: {
          tipo_pieza: args.tipo_pieza,
          tamano_cm: args.tamano_cm || null,
          capacidad_personas: CAPACIDAD_PERSONAS,
          horas_totales_trabajo: horas,
          horas_por_persona: Number((horas / CAPACIDAD_PERSONAS).toFixed(1)),
          dias_calendario_estimados: diasTotalesEstimados,
          fecha_limite: args.fecha_limite || 'No indicada',
          dias_disponibles: diasHastaFecha,
          requiere_urgencia: recargoUrgenciaPct > 0
        },
        desglose_crc: {
          costo_materiales_crc: Math.round(mat),
          merma_indirectos_10pct_crc: merma,
          mano_de_obra_crc: manoObra,
          costo_base_total_crc: costoBase,
          recargo_urgencia_crc: recargoUrgencia,
          margen_porcentaje: margenPct,
          utilidad_estimada_crc: precioSugerido - costoBase,
          precio_venta_sugerido_crc: precioSugerido,
          adelanto_50_sinpe_crc: adelantoSinpe,
          saldo_contra_entrega_crc: precioSugerido - adelantoSinpe
        }
      };
    }

    case 'preparar_propuesta_cotizacion': {
      const titulo = String(args.titulo_pedido || '').trim();
      const mensajeCliente = String(args.mensaje_cliente || '').trim();
      const precio = Math.round(Number(args.precio_sugerido_crc) || 0);
      if (titulo.length < 3 || precio <= 0 || mensajeCliente.length < 10) {
        return { ok: false, error: 'Indica titulo_pedido, precio_sugerido_crc y mensaje_cliente válidos.' };
      }
      const propuesta = {
        id_pedido: args.id_pedido ? Number(args.id_pedido) : null,
        titulo_pedido: titulo,
        precio_sugerido_crc: precio,
        adelanto_sinpe_crc: Math.round(precio * 0.5),
        tiempo_estimado_dias: Math.max(1, Number(args.tiempo_estimado_dias) || 4),
        resumen_costos: String(args.resumen_costos || '').trim(),
        mensaje_cliente: mensajeCliente
      };
      return {
        ok: true,
        requiere_aprobacion_humana: true,
        accion_pendiente: { tipo: 'aplicar_propuesta_cotizacion', datos: propuesta }
      };
    }

    // ---- AGENTE 6: AGENTE DE ATENCIÓN AL CLIENTE ----
    case 'clasificar_ticket_cliente': {
      const ticket = {
        prioridad: args.prioridad || 'media',
        categoria_ticket: args.categoria_ticket || 'otro',
        motivo_prioridad: String(args.motivo_prioridad || '').trim(),
        tiempo_respuesta_objetivo: String(args.tiempo_respuesta_objetivo || 'Mismo día').trim(),
        borrador_respuesta: String(args.borrador_respuesta || '').trim()
      };
      return {
        ok: true,
        accion_pendiente: { tipo: 'ticket_clasificado', datos: ticket },
        ticket
      };
    }

    // ---- AGENTE 7: ANALISTA DE DATOS Y REPORTES ----
    case 'analizar_top_productos_y_stock': {
      const topN = Math.min(Math.max(Number(args.top_n) || 5, 1), 15);
      const [detalles, insumos, transacciones, publicaciones] = await Promise.all([
        DetallePedido.findAll({
          include: [{ model: Producto, as: 'producto', attributes: ['nombre', 'precio_base_crc'] }],
          limit: 300
        }),
        InsumoInventario.findAll({ order: [['stock_actual', 'ASC']], limit: 80 }),
        GestionTransaccion.findAll({ where: { tipo: 'venta' }, order: [['fecha_transaccion', 'DESC']], limit: 200 }),
        Publicacion.findAll({ where: { activa: true }, attributes: ['categoria'], limit: 250 })
      ]);

      const dias = Number(args.ultimos_dias);
      const corte = Number.isFinite(dias) && dias > 0 ? Date.now() - dias * 86400000 : null;

      const ventasPorProducto = new Map();
      for (const d of detalles) {
        if (corte && new Date(d.created_at).getTime() < corte) continue;
        const nombre = d.producto?.nombre || `Producto #${d.id_producto}`;
        const prev = ventasPorProducto.get(nombre) || { nombre, unidades: 0, ingresos_crc: 0 };
        prev.unidades += Number(d.cantidad || 1);
        prev.ingresos_crc += Number(d.cantidad || 1) * Number(d.precio_unitario_crc || 0);
        ventasPorProducto.set(nombre, prev);
      }

      for (const tx of transacciones) {
        if (corte && new Date(tx.fecha_transaccion).getTime() < corte) continue;
        const items = Array.isArray(tx.items) ? tx.items : [];
        for (const it of items) {
          const nombre = it.nombre || tx.concepto || 'Creación personalizada';
          const prev = ventasPorProducto.get(nombre) || { nombre, unidades: 0, ingresos_crc: 0 };
          prev.unidades += Number(it.cantidad || 1);
          prev.ingresos_crc += Number(it.subtotal_crc || it.precio_crc || tx.total_crc || 0);
          ventasPorProducto.set(nombre, prev);
        }
      }

      const topProductos = Array.from(ventasPorProducto.values())
        .sort((a, b) => b.unidades - a.unidades || b.ingresos_crc - a.ingresos_crc)
        .slice(0, topN);

      const insumosCriticos = insumos
        .filter((i) => Number(i.stock_actual) <= Number(i.stock_minimo))
        .map((i) => ({
          nombre: i.nombre_insumo,
          stock_actual: Number(i.stock_actual),
          stock_minimo: Number(i.stock_minimo),
          unidad: i.unidad_medida
        }));

      const categoriasCatalogo = {};
      for (const p of publicaciones) {
        const c = p.categoria || 'Otro';
        categoriasCatalogo[c] = (categoriasCatalogo[c] || 0) + 1;
      }

      return {
        ok: true,
        periodo: corte ? `Últimos ${dias} días` : 'Histórico completo',
        top_productos_vendidos: topProductos,
        total_insumos_registrados: insumos.length,
        insumos_en_alerta_stock: insumosCriticos,
        distribucion_catalogo: categoriasCatalogo
      };
    }

    // ---- AGENTE 8: ASISTENTE DE CUMPLIMIENTO Y GOBERNANZA (LEY N.º 8968) ----
    case 'auditar_cumplimiento_ley_8968': {
      const [consentimientos, solicitudes, bitacora] = await Promise.all([
        ConsentimientoLegal.findAll({ order: [['created_at', 'DESC']], limit: 50 }),
        SolicitudEliminacion.findAll({ order: [['created_at', 'DESC']], limit: 50 }),
        BitacoraAgenteIA.findAll({ order: [['created_at', 'DESC']], limit: 50 })
      ]);

      const pendientesArco = solicitudes.filter((s) =>
        ['recibida', 'en_revision'].includes(String(s.estado_solicitud))
      ).length;
      const bloqueosSeguridad = bitacora.filter((b) => b.estado_ejecucion === 'bloqueo_seguridad').length;

      const dictamenObj = {
        dictamen: args.dictamen || 'cumple_con_observaciones',
        resumen_auditoria: String(args.resumen_auditoria || '').trim(),
        hallazgos: Array.isArray(args.hallazgos) ? args.hallazgos : [],
        recomendaciones: Array.isArray(args.recomendaciones) ? args.recomendaciones : [],
        metricas_bd: {
          consentimientos_registrados: consentimientos.length,
          solicitudes_arco_totales: solicitudes.length,
          solicitudes_arco_pendientes: pendientesArco,
          eventos_bitacora_ia: bitacora.length,
          bloqueos_seguridad_ia: bloqueosSeguridad
        }
      };

      return {
        ok: true,
        accion_pendiente: { tipo: 'dictamen_cumplimiento', datos: dictamenObj },
        ...dictamenObj
      };
    }

    default:
      return { ok: false, error: `Herramienta desconocida: ${toolName}` };
  }
};
