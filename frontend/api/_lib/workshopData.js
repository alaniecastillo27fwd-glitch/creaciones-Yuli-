import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let catalogoCache = null;

export const cargarCatalogoJson = () => {
  if (catalogoCache) return catalogoCache;
  try {
    const jsonPath = path.resolve(__dirname, '../../public/catalogo-creaciones.json');
    const raw = fs.readFileSync(jsonPath, 'utf8');
    const parsed = JSON.parse(raw);
    catalogoCache = {
      publicaciones: Array.isArray(parsed.publicaciones) ? parsed.publicaciones : [],
      productos: Array.isArray(parsed.productos) ? parsed.productos : []
    };
  } catch {
    catalogoCache = { publicaciones: [], productos: [] };
  }
  return catalogoCache;
};

// Insumos reales del taller (sincronizados con database/02_seed_postgres.sql)
export const INSUMOS_TALLER = [
  {
    id_insumo: 1,
    nombre_insumo: 'Papel crepé italiano alta resistencia',
    unidad_medida: 'pliego',
    stock_actual: 140,
    stock_minimo: 30,
    costo_unitario_crc: 320
  },
  {
    id_insumo: 2,
    nombre_insumo: 'Cartulina metalizada y opalina alto gramaje',
    unidad_medida: 'pliego',
    stock_actual: 88,
    stock_minimo: 20,
    costo_unitario_crc: 650
  },
  {
    id_insumo: 3,
    nombre_insumo: 'Silicón en barra extra fuerte',
    unidad_medida: 'paquete',
    stock_actual: 18,
    stock_minimo: 5,
    costo_unitario_crc: 2400
  },
  {
    id_insumo: 4,
    nombre_insumo: 'Cartón presentación doble cara 3mm (75x100 cm)',
    unidad_medida: 'lamina',
    stock_actual: 24,
    stock_minimo: 6,
    costo_unitario_crc: 1950
  },
  {
    id_insumo: 5,
    nombre_insumo: 'Pinturas acrílicas profesionales',
    unidad_medida: 'unidad',
    stock_actual: 32,
    stock_minimo: 8,
    costo_unitario_crc: 1350
  },
  {
    id_insumo: 6,
    nombre_insumo: 'Papel crepé color rosa claro',
    unidad_medida: 'pliego',
    stock_actual: 7,
    stock_minimo: 5,
    costo_unitario_crc: 300
  },
  {
    id_insumo: 7,
    nombre_insumo: 'Tijeras de precisión',
    unidad_medida: 'unidad',
    stock_actual: 3,
    stock_minimo: 1,
    costo_unitario_crc: 1200
  }
];

export const PEDIDOS_TALLER = [
  {
    id_pedido: 1,
    id_cotizacion: 1,
    id_usuario: 3,
    estado_pedido: 'en_produccion',
    fecha_entrega_comprometida: '2026-12-18',
    created_at: '2026-12-01T14:00:00.000Z',
    cliente: {
      id_usuario: 3,
      nombre_completo: 'Carlos Méndez Rojas (Cliente)',
      email: 'cliente@correo.cr',
      telefono: '+506 8633-4455'
    },
    cotizacion: {
      id_cotizacion: 1,
      categoria_texto: 'Piñata',
      titulo_pedido: 'Piñata Cola de Sirena (50 cm) personalizada',
      especificaciones_personalizadas:
        'Piñata artesanal Cola de Sirena de 50 cm en tonos lila, turquesa y dorado escarchado con nombre de la cumpleañera.',
      monto_estimado_crc: 14500,
      estado: 'aprobada',
      fotos_referencia: [],
      respuesta_admin: 'Adelanto del 50% confirmado por SINPE Móvil. En confección en el taller.'
    }
  },
  {
    id_pedido: 2,
    id_cotizacion: 2,
    id_usuario: 3,
    estado_pedido: 'pendiente_adelanto',
    fecha_entrega_comprometida: '2026-12-22',
    created_at: '2026-12-05T16:30:00.000Z',
    cliente: {
      id_usuario: 3,
      nombre_completo: 'Carlos Méndez Rojas (Cliente)',
      email: 'cliente@correo.cr',
      telefono: '+506 8633-4455'
    },
    cotizacion: {
      id_cotizacion: 2,
      categoria_texto: 'Maqueta',
      titulo_pedido: 'Maqueta universitaria de cuenca hidrográfica 80x60 cm',
      especificaciones_personalizadas:
        'Maqueta universitaria de cuenca hidrográfica 80x60 cm con relieve topográfico y rotulación en español.',
      monto_estimado_crc: 18900,
      estado: 'pendiente',
      fotos_referencia: [],
      respuesta_admin: ''
    }
  }
];

export const CONSENTIMIENTOS_AUDITORIA = [
  {
    id_consentimiento: 1,
    id_usuario: 1,
    version_politica: 'v2.0-2026',
    finalidad_tratamiento: 'gestion_pedidos',
    aceptado: true,
    ip_hash_auditoria: 'e3b0c44298fc1c149afbf4c8996fb924'
  },
  {
    id_consentimiento: 2,
    id_usuario: 2,
    version_politica: 'v2.0-2026',
    finalidad_tratamiento: 'gestion_pedidos',
    aceptado: true,
    ip_hash_auditoria: '8f434346648f6b96df89dda901c5176b'
  },
  {
    id_consentimiento: 3,
    id_usuario: 3,
    version_politica: 'v2.0-2026',
    finalidad_tratamiento: 'gestion_pedidos',
    aceptado: true,
    ip_hash_auditoria: '2c26b46b68ffc68ff99b453c1d304134'
  }
];
