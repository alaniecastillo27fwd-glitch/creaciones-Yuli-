-- =============================================================================
-- PROYECTO: Plataforma Full Stack "Creaciones Yuli"
-- ARCHIVO:  database/01_schema_postgres.sql
-- MOTOR:    PostgreSQL (Compatible con SQLPro for Postgres / pgAdmin / psql)
-- DISEÑO:   Normalizado hasta Tercera Forma Normal (3FN) + Muro de Publicaciones
-- =============================================================================

CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- NIVEL 0: TABLAS MAESTRAS / CATÁLOGOS
-- =============================================================================

CREATE TABLE IF NOT EXISTS roles (
  id_rol SERIAL PRIMARY KEY,
  nombre VARCHAR(50) NOT NULL UNIQUE,
  descripcion VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS usuarios (
  id_usuario SERIAL PRIMARY KEY,
  nombre_completo VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  telefono VARCHAR(25),
  password_hash VARCHAR(255) NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categorias (
  id_categoria SERIAL PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL UNIQUE,
  descripcion VARCHAR(255),
  activa BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS proveedores (
  id_proveedor SERIAL PRIMARY KEY,
  nombre_comercial VARCHAR(120) NOT NULL,
  cedula_juridica_fisica VARCHAR(25) NOT NULL UNIQUE,
  telefono VARCHAR(25),
  email VARCHAR(150),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS historial_tipo_cambio (
  id_tipo_cambio SERIAL PRIMARY KEY,
  fecha_consulta DATE NOT NULL UNIQUE,
  compra_crc DECIMAL(8, 2) NOT NULL,
  venta_crc DECIMAL(8, 2) NOT NULL,
  fuente_api VARCHAR(80) NOT NULL DEFAULT 'BCCR',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_tasas_positivas CHECK (compra_crc > 0 AND venta_crc > 0)
);

-- =============================================================================
-- NIVEL 1: TABLAS CON DEPENDENCIA DIRECTA DE TABLAS MAESTRAS
-- =============================================================================

CREATE TABLE IF NOT EXISTS usuario_roles (
  id_usuario INT NOT NULL,
  id_rol INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_usuario, id_rol),
  CONSTRAINT fk_usuario_roles_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_usuario_roles_rol
    FOREIGN KEY (id_rol) REFERENCES roles (id_rol)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS productos (
  id_producto SERIAL PRIMARY KEY,
  id_categoria INT NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  descripcion TEXT NOT NULL,
  precio_base_crc DECIMAL(10, 2) NOT NULL,
  tiempo_elaboracion_dias SMALLINT NOT NULL DEFAULT 3,
  imagen_url VARCHAR(255),
  personalizable BOOLEAN NOT NULL DEFAULT TRUE,
  disponible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_producto_precio CHECK (precio_base_crc >= 0),
  CONSTRAINT chk_producto_dias CHECK (tiempo_elaboracion_dias >= 0),
  CONSTRAINT fk_productos_categoria
    FOREIGN KEY (id_categoria) REFERENCES categorias (id_categoria)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS insumos_inventario (
  id_insumo SERIAL PRIMARY KEY,
  id_proveedor INT NOT NULL,
  nombre_insumo VARCHAR(120) NOT NULL,
  unidad_medida VARCHAR(30) NOT NULL,
  stock_actual DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  stock_minimo DECIMAL(10, 2) NOT NULL DEFAULT 5.00,
  costo_unitario_crc DECIMAL(10, 2) NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_insumo_stock CHECK (stock_actual >= 0 AND stock_minimo >= 0),
  CONSTRAINT chk_insumo_costo CHECK (costo_unitario_crc >= 0),
  CONSTRAINT fk_insumos_proveedor
    FOREIGN KEY (id_proveedor) REFERENCES proveedores (id_proveedor)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS facturas_gastos (
  id_factura_gasto SERIAL PRIMARY KEY,
  id_proveedor INT NOT NULL,
  id_tipo_cambio INT NOT NULL,
  numero_comprobante VARCHAR(60) NOT NULL UNIQUE,
  fecha_emision DATE NOT NULL,
  moneda_original VARCHAR(10) NOT NULL DEFAULT 'CRC' CHECK (moneda_original IN ('CRC', 'USD')),
  monto_neto DECIMAL(12, 2) NOT NULL,
  monto_impuesto DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  concepto_gasto VARCHAR(200) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_gasto_montos CHECK (monto_neto >= 0 AND monto_impuesto >= 0),
  CONSTRAINT fk_gastos_proveedor
    FOREIGN KEY (id_proveedor) REFERENCES proveedores (id_proveedor)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_gastos_tipo_cambio
    FOREIGN KEY (id_tipo_cambio) REFERENCES historial_tipo_cambio (id_tipo_cambio)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS bitacora_agentes_ia (
  id_bitacora BIGSERIAL PRIMARY KEY,
  id_usuario INT NULL,
  nombre_agente VARCHAR(80) NOT NULL,
  accion_ejecutada VARCHAR(120) NOT NULL,
  hash_contexto_anonimo CHAR(64) NOT NULL,
  tokens_consumidos INT NOT NULL DEFAULT 0 CHECK (tokens_consumidos >= 0),
  tiempo_respuesta_ms INT NOT NULL CHECK (tiempo_respuesta_ms >= 0),
  estado_ejecucion VARCHAR(30) NOT NULL CHECK (estado_ejecucion IN ('exito', 'error_proveedor', 'bloqueo_seguridad')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bitacora_ia_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario)
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS consentimientos_legales (
  id_consentimiento SERIAL PRIMARY KEY,
  id_usuario INT NOT NULL,
  version_politica VARCHAR(20) NOT NULL,
  finalidad_tratamiento VARCHAR(40) NOT NULL CHECK (finalidad_tratamiento IN ('gestion_pedidos', 'notificaciones_whatsapp', 'uso_imagenes_portafolio')),
  aceptado BOOLEAN NOT NULL,
  ip_hash_auditoria CHAR(64) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_consentimientos_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario)
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS solicitudes_eliminacion (
  id_solicitud SERIAL PRIMARY KEY,
  id_usuario INT NOT NULL,
  motivo_solicitud TEXT,
  estado_solicitud VARCHAR(40) NOT NULL DEFAULT 'recibida' CHECK (estado_solicitud IN ('recibida', 'en_revision', 'completada_anonimizada', 'rechazada_obligacion_fiscal')),
  fecha_resolucion TIMESTAMP NULL,
  resolucion_observacion VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_solicitudes_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

-- =============================================================================
-- NIVEL 2: PREVENTA, PRESUPUESTOS Y MURO DE PUBLICACIONES
-- =============================================================================

CREATE TABLE IF NOT EXISTS cotizaciones (
  id_cotizacion SERIAL PRIMARY KEY,
  id_usuario INT NOT NULL,
  id_producto INT NULL,
  categoria_texto VARCHAR(80) NULL,
  titulo_pedido VARCHAR(160) NULL,
  especificaciones_personalizadas TEXT NOT NULL,
  fotos_referencia JSONB NOT NULL DEFAULT '[]'::jsonb,
  respuesta_admin TEXT NULL,
  fecha_evento DATE NOT NULL,
  monto_estimado_crc DECIMAL(10, 2) NULL,
  estado VARCHAR(30) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'enviada', 'aprobada', 'rechazada', 'vencida')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cotizaciones_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_cotizaciones_producto
    FOREIGN KEY (id_producto) REFERENCES productos (id_producto)
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS publicaciones (
  id_publicacion SERIAL PRIMARY KEY,
  id_usuario INT NOT NULL,
  titulo VARCHAR(160) NOT NULL,
  categoria VARCHAR(80) NOT NULL DEFAULT 'Piñata',
  cliente_referencia VARCHAR(140) NULL,
  precio_referencia_crc DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  descripcion TEXT NOT NULL,
  especificaciones JSONB NOT NULL DEFAULT '{}'::jsonb,
  imagen TEXT NULL,
  imagen_portada_ia TEXT NULL,
  facebook_post_id VARCHAR(120) NULL UNIQUE,
  facebook_permalink TEXT NULL,
  activa BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_publicaciones_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS comentarios_publicaciones (
  id_comentario SERIAL PRIMARY KEY,
  id_publicacion INT NOT NULL,
  id_usuario INT NULL,
  autor VARCHAR(120) NOT NULL,
  texto TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comentarios_publicacion
    FOREIGN KEY (id_publicacion) REFERENCES publicaciones (id_publicacion)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_comentarios_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario)
    ON DELETE SET NULL ON UPDATE CASCADE
);

-- =============================================================================
-- NIVEL 3: TRANSACCIONES DE PEDIDOS
-- =============================================================================

CREATE TABLE IF NOT EXISTS pedidos (
  id_pedido SERIAL PRIMARY KEY,
  id_usuario INT NOT NULL,
  id_cotizacion INT NULL UNIQUE,
  id_tipo_cambio INT NULL,
  fecha_entrega_comprometida DATE NOT NULL,
  porcentaje_adelanto DECIMAL(5, 2) NOT NULL DEFAULT 50.00,
  estado_pedido VARCHAR(30) NOT NULL DEFAULT 'pendiente_adelanto' CHECK (estado_pedido IN ('pendiente_adelanto', 'en_produccion', 'listo_entrega', 'entregado', 'cancelado')),
  metodo_pago VARCHAR(30) NOT NULL CHECK (metodo_pago IN ('sinpe_movil', 'transferencia', 'efectivo', 'tarjeta')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_porcentaje_adelanto CHECK (porcentaje_adelanto >= 0 AND porcentaje_adelanto <= 100),
  CONSTRAINT fk_pedidos_usuario
    FOREIGN KEY (id_usuario) REFERENCES usuarios (id_usuario)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_pedidos_cotizacion
    FOREIGN KEY (id_cotizacion) REFERENCES cotizaciones (id_cotizacion)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_pedidos_tipo_cambio
    FOREIGN KEY (id_tipo_cambio) REFERENCES historial_tipo_cambio (id_tipo_cambio)
    ON DELETE SET NULL ON UPDATE CASCADE
);

-- =============================================================================
-- NIVEL 4: LÍNEAS DE DETALLE DE PEDIDOS (3FN)
-- =============================================================================

CREATE TABLE IF NOT EXISTS detalle_pedidos (
  id_detalle_pedido SERIAL PRIMARY KEY,
  id_pedido INT NOT NULL,
  id_producto INT NOT NULL,
  cantidad SMALLINT NOT NULL,
  precio_unitario_crc DECIMAL(10, 2) NOT NULL,
  nota_personalizacion VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_detalle_cantidad CHECK (cantidad > 0),
  CONSTRAINT chk_detalle_precio CHECK (precio_unitario_crc >= 0),
  CONSTRAINT fk_detalle_pedido
    FOREIGN KEY (id_pedido) REFERENCES pedidos (id_pedido)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_detalle_producto
    FOREIGN KEY (id_producto) REFERENCES productos (id_producto)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Triggers BEFORE UPDATE para mantener updated_at en PostgreSQL
DROP TRIGGER IF EXISTS trg_usuarios_updated_at ON usuarios;
CREATE TRIGGER trg_usuarios_updated_at BEFORE UPDATE ON usuarios FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

DROP TRIGGER IF EXISTS trg_productos_updated_at ON productos;
CREATE TRIGGER trg_productos_updated_at BEFORE UPDATE ON productos FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

DROP TRIGGER IF EXISTS trg_insumos_updated_at ON insumos_inventario;
CREATE TRIGGER trg_insumos_updated_at BEFORE UPDATE ON insumos_inventario FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

DROP TRIGGER IF EXISTS trg_cotizaciones_updated_at ON cotizaciones;
CREATE TRIGGER trg_cotizaciones_updated_at BEFORE UPDATE ON cotizaciones FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

DROP TRIGGER IF EXISTS trg_pedidos_updated_at ON pedidos;
CREATE TRIGGER trg_pedidos_updated_at BEFORE UPDATE ON pedidos FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

DROP TRIGGER IF EXISTS trg_publicaciones_updated_at ON publicaciones;
CREATE TRIGGER trg_publicaciones_updated_at BEFORE UPDATE ON publicaciones FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

DROP TRIGGER IF EXISTS trg_comentarios_updated_at ON comentarios_publicaciones;
CREATE TRIGGER trg_comentarios_updated_at BEFORE UPDATE ON comentarios_publicaciones FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

-- =============================================================================
-- NIVEL 5: SISTEMA INTEGRAL DE GESTIÓN DE NEGOCIOS (ESTILO TREINTA)
-- Multi-sucursal, POS, Variantes/Recetas, Balance/Gastos, Deudas, Caja, CRM y Empleados
-- =============================================================================

CREATE TABLE IF NOT EXISTS gestion_sucursales (
  id_sucursal SERIAL PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  tipo_negocio VARCHAR(80) NOT NULL DEFAULT 'Taller Artesanal y Fiestas',
  moneda VARCHAR(10) NOT NULL DEFAULT 'CRC' CHECK (moneda IN ('CRC', 'USD')),
  telefono_whatsapp VARCHAR(30) DEFAULT '+506 5714-7889',
  direccion VARCHAR(220) DEFAULT 'San José, Costa Rica',
  horario VARCHAR(120) DEFAULT 'Lunes a Sábado • 8:30 a.m. - 6:00 p.m.',
  tienda_activa BOOLEAN NOT NULL DEFAULT TRUE,
  tienda_slug VARCHAR(100) NOT NULL UNIQUE,
  tienda_mensaje TEXT DEFAULT '¡Hola! Selecciona tus creaciones favoritas y envíanos tu pedido directo por WhatsApp.',
  activa BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gestion_productos_pos (
  id_producto_pos SERIAL PRIMARY KEY,
  id_sucursal INT NOT NULL DEFAULT 1,
  nombre VARCHAR(140) NOT NULL,
  categoria VARCHAR(80) NOT NULL DEFAULT 'Piñata',
  codigo_barras VARCHAR(60) NULL,
  precio_compra_crc DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  precio_venta_crc DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  stock_actual DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  stock_minimo DECIMAL(10, 2) NOT NULL DEFAULT 5.00,
  unidad_compra VARCHAR(30) NOT NULL DEFAULT 'unidad',
  unidad_venta VARCHAR(30) NOT NULL DEFAULT 'unidad',
  factor_conversion DECIMAL(10, 2) NOT NULL DEFAULT 1.00,
  variantes JSONB NOT NULL DEFAULT '[]'::jsonb,
  receta_insumos JSONB NOT NULL DEFAULT '[]'::jsonb,
  imagen_url TEXT NULL,
  descripcion TEXT NULL,
  publicado_tienda BOOLEAN NOT NULL DEFAULT TRUE,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_pos_precios CHECK (precio_compra_crc >= 0 AND precio_venta_crc >= 0),
  CONSTRAINT chk_pos_stock CHECK (stock_actual >= 0 AND stock_minimo >= 0 AND factor_conversion > 0),
  CONSTRAINT fk_pos_sucursal
    FOREIGN KEY (id_sucursal) REFERENCES gestion_sucursales (id_sucursal)
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS gestion_transacciones (
  id_transaccion SERIAL PRIMARY KEY,
  id_sucursal INT NOT NULL DEFAULT 1,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('venta', 'gasto')),
  categoria VARCHAR(80) NOT NULL DEFAULT 'Venta General',
  concepto VARCHAR(200) NOT NULL,
  cliente_nombre VARCHAR(120) NULL,
  cliente_telefono VARCHAR(30) NULL,
  id_proveedor INT NULL,
  empleado_nombre VARCHAR(120) NOT NULL DEFAULT 'Yuliana Morales (Admin)',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal_crc DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  descuento_crc DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  impuesto_porcentaje DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  impuesto_crc DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  total_crc DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  monto_cobrado_crc DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  pagos_detalle JSONB NOT NULL DEFAULT '[]'::jsonb,
  tipo_comprobante VARCHAR(30) NOT NULL DEFAULT 'recibo_interno' CHECK (tipo_comprobante IN ('recibo_interno', 'factura_electronica')),
  numero_comprobante VARCHAR(60) NULL,
  notas TEXT NULL,
  fecha_transaccion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tx_sucursal
    FOREIGN KEY (id_sucursal) REFERENCES gestion_sucursales (id_sucursal)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tx_proveedor
    FOREIGN KEY (id_proveedor) REFERENCES proveedores (id_proveedor)
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS gestion_deudas (
  id_deuda SERIAL PRIMARY KEY,
  id_sucursal INT NOT NULL DEFAULT 1,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('por_cobrar', 'por_pagar')),
  contraparte_nombre VARCHAR(140) NOT NULL,
  contraparte_telefono VARCHAR(30) NULL,
  concepto VARCHAR(220) NOT NULL,
  monto_total_crc DECIMAL(12, 2) NOT NULL,
  monto_abonado_crc DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  fecha_vencimiento DATE NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'parcial', 'pagada')),
  historial_abonos JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_deuda_montos CHECK (monto_total_crc > 0 AND monto_abonado_crc >= 0),
  CONSTRAINT fk_deuda_sucursal
    FOREIGN KEY (id_sucursal) REFERENCES gestion_sucursales (id_sucursal)
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS gestion_cierres_caja (
  id_cierre SERIAL PRIMARY KEY,
  id_sucursal INT NOT NULL DEFAULT 1,
  responsable VARCHAR(120) NOT NULL DEFAULT 'Yuliana Morales (Admin)',
  monto_inicial_crc DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  esperado_efectivo_crc DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  esperado_sinpe_crc DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  esperado_transferencia_crc DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  esperado_tarjeta_crc DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  total_gastos_crc DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  efectivo_contado_crc DECIMAL(12, 2) NULL,
  diferencia_crc DECIMAL(12, 2) NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'abierta' CHECK (estado IN ('abierta', 'cerrada')),
  observaciones TEXT NULL,
  fecha_apertura TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_cierre TIMESTAMP NULL,
  CONSTRAINT fk_cierre_sucursal
    FOREIGN KEY (id_sucursal) REFERENCES gestion_sucursales (id_sucursal)
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS gestion_empleados_permisos (
  id_empleado SERIAL PRIMARY KEY,
  id_sucursal INT NOT NULL DEFAULT 1,
  nombre VARCHAR(120) NOT NULL,
  cargo VARCHAR(80) NOT NULL DEFAULT 'Vendedor / Cajero',
  telefono VARCHAR(30) NULL,
  email VARCHAR(150) NULL,
  permisos JSONB NOT NULL DEFAULT '{"puede_vender_pos":true,"puede_ver_inventario":true,"puede_editar_inventario":false,"puede_ver_utilidades":false,"puede_gestionar_deudas":true,"puede_cerrar_caja":false,"puede_eliminar":false,"puede_ver_reportes":false}'::jsonb,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_emp_sucursal
    FOREIGN KEY (id_sucursal) REFERENCES gestion_sucursales (id_sucursal)
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS gestion_clientes_crm (
  id_cliente_crm SERIAL PRIMARY KEY,
  id_sucursal INT NOT NULL DEFAULT 1,
  nombre VARCHAR(140) NOT NULL,
  telefono VARCHAR(30) NULL,
  email VARCHAR(150) NULL,
  notas TEXT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_crm_sucursal
    FOREIGN KEY (id_sucursal) REFERENCES gestion_sucursales (id_sucursal)
    ON DELETE CASCADE ON UPDATE CASCADE
);

DROP TRIGGER IF EXISTS trg_gestion_sucursales_updated_at ON gestion_sucursales;
CREATE TRIGGER trg_gestion_sucursales_updated_at BEFORE UPDATE ON gestion_sucursales FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

DROP TRIGGER IF EXISTS trg_gestion_productos_pos_updated_at ON gestion_productos_pos;
CREATE TRIGGER trg_gestion_productos_pos_updated_at BEFORE UPDATE ON gestion_productos_pos FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

DROP TRIGGER IF EXISTS trg_gestion_deudas_updated_at ON gestion_deudas;
CREATE TRIGGER trg_gestion_deudas_updated_at BEFORE UPDATE ON gestion_deudas FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

DROP TRIGGER IF EXISTS trg_gestion_empleados_updated_at ON gestion_empleados_permisos;
CREATE TRIGGER trg_gestion_empleados_updated_at BEFORE UPDATE ON gestion_empleados_permisos FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

DROP TRIGGER IF EXISTS trg_gestion_clientes_crm_updated_at ON gestion_clientes_crm;
CREATE TRIGGER trg_gestion_clientes_crm_updated_at BEFORE UPDATE ON gestion_clientes_crm FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

-- =============================================================================
-- NIVEL 6: CONEXIÓN Y SINCRONIZACIÓN AUTOMÁTICA CON FACEBOOK (META GRAPH API)
-- =============================================================================

CREATE TABLE IF NOT EXISTS facebook_sync_config (
  id_config SERIAL PRIMARY KEY,
  page_id VARCHAR(80) NOT NULL DEFAULT '100086638830047',
  page_name VARCHAR(120) NOT NULL DEFAULT 'Creaciones Yuli',
  page_url VARCHAR(255) NOT NULL DEFAULT 'https://www.facebook.com/share/1FZeAco7gw/',
  access_token TEXT NULL,
  app_secret TEXT NULL,
  webhook_verify_token VARCHAR(120) NOT NULL DEFAULT 'creaciones_yuli_fb_verify_2026',
  auto_sync_activo BOOLEAN NOT NULL DEFAULT TRUE,
  intervalo_minutos INT NOT NULL DEFAULT 10 CHECK (intervalo_minutos >= 1 AND intervalo_minutos <= 1440),
  ultima_sincronizacion TIMESTAMP NULL,
  ultimo_estado VARCHAR(30) NOT NULL DEFAULT 'pendiente_clave',
  ultimo_mensaje TEXT NULL,
  total_importadas INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

DROP TRIGGER IF EXISTS trg_facebook_sync_config_updated_at ON facebook_sync_config;
CREATE TRIGGER trg_facebook_sync_config_updated_at BEFORE UPDATE ON facebook_sync_config FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

-- =============================================================================
-- NIVEL 7: HISTORIAL PERSISTENTE DEL CHATBOT MASCOTA MOLLY
-- =============================================================================

CREATE TABLE IF NOT EXISTS mensajes_chat_molly (
  id_mensaje BIGSERIAL PRIMARY KEY,
  id_usuario INT NULL REFERENCES usuarios(id_usuario) ON DELETE SET NULL,
  sesion_chat VARCHAR(80) NOT NULL,
  emisor VARCHAR(20) NOT NULL CHECK (emisor IN ('usuario', 'molly')),
  contenido TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_molly_usuario ON mensajes_chat_molly (id_usuario, id_mensaje);
CREATE INDEX IF NOT EXISTS idx_molly_sesion ON mensajes_chat_molly (sesion_chat, id_mensaje);
