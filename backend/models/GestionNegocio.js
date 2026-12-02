import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const GestionSucursal = sequelize.define(
  'GestionSucursal',
  {
    id_sucursal: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nombre: { type: DataTypes.STRING(120), allowNull: false },
    tipo_negocio: { type: DataTypes.STRING(80), allowNull: false, defaultValue: 'Taller Artesanal y Fiestas' },
    moneda: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'CRC' },
    telefono_whatsapp: { type: DataTypes.STRING(30), allowNull: true },
    direccion: { type: DataTypes.STRING(220), allowNull: true },
    horario: { type: DataTypes.STRING(120), allowNull: true },
    tienda_activa: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    tienda_slug: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    tienda_mensaje: { type: DataTypes.TEXT, allowNull: true },
    activa: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  },
  {
    tableName: 'gestion_sucursales',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true
  }
);

export const GestionProductoPos = sequelize.define(
  'GestionProductoPos',
  {
    id_producto_pos: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    id_sucursal: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    nombre: { type: DataTypes.STRING(140), allowNull: false },
    categoria: { type: DataTypes.STRING(80), allowNull: false, defaultValue: 'Piñata' },
    codigo_barras: { type: DataTypes.STRING(60), allowNull: true },
    precio_compra_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    precio_venta_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    stock_actual: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    stock_minimo: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 5 },
    unidad_compra: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'unidad' },
    unidad_venta: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'unidad' },
    factor_conversion: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 1 },
    variantes: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    receta_insumos: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    imagen_url: { type: DataTypes.TEXT, allowNull: true },
    descripcion: { type: DataTypes.TEXT, allowNull: true },
    publicado_tienda: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  },
  {
    tableName: 'gestion_productos_pos',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true
  }
);

export const GestionTransaccion = sequelize.define(
  'GestionTransaccion',
  {
    id_transaccion: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    id_sucursal: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    tipo: { type: DataTypes.STRING(20), allowNull: false },
    categoria: { type: DataTypes.STRING(80), allowNull: false, defaultValue: 'Venta General' },
    concepto: { type: DataTypes.STRING(200), allowNull: false },
    cliente_nombre: { type: DataTypes.STRING(120), allowNull: true },
    cliente_telefono: { type: DataTypes.STRING(30), allowNull: true },
    id_proveedor: { type: DataTypes.INTEGER, allowNull: true },
    empleado_nombre: { type: DataTypes.STRING(120), allowNull: false, defaultValue: 'Yuliana Morales (Admin)' },
    items: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    subtotal_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    descuento_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    impuesto_porcentaje: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
    impuesto_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    total_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    monto_cobrado_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    pagos_detalle: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    tipo_comprobante: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'recibo_interno' },
    numero_comprobante: { type: DataTypes.STRING(60), allowNull: true },
    notas: { type: DataTypes.TEXT, allowNull: true },
    fecha_transaccion: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
  },
  {
    tableName: 'gestion_transacciones',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true
  }
);

export const GestionDeuda = sequelize.define(
  'GestionDeuda',
  {
    id_deuda: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    id_sucursal: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    tipo: { type: DataTypes.STRING(20), allowNull: false },
    contraparte_nombre: { type: DataTypes.STRING(140), allowNull: false },
    contraparte_telefono: { type: DataTypes.STRING(30), allowNull: true },
    concepto: { type: DataTypes.STRING(220), allowNull: false },
    monto_total_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    monto_abonado_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    fecha_vencimiento: { type: DataTypes.DATEONLY, allowNull: true },
    estado: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'pendiente' },
    historial_abonos: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] }
  },
  {
    tableName: 'gestion_deudas',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true
  }
);

export const GestionCierreCaja = sequelize.define(
  'GestionCierreCaja',
  {
    id_cierre: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    id_sucursal: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    responsable: { type: DataTypes.STRING(120), allowNull: false, defaultValue: 'Yuliana Morales (Admin)' },
    monto_inicial_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    esperado_efectivo_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    esperado_sinpe_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    esperado_transferencia_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    esperado_tarjeta_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    total_gastos_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    efectivo_contado_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    diferencia_crc: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    estado: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'abierta' },
    observaciones: { type: DataTypes.TEXT, allowNull: true },
    fecha_apertura: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    fecha_cierre: { type: DataTypes.DATE, allowNull: true }
  },
  {
    tableName: 'gestion_cierres_caja',
    timestamps: false,
    underscored: true
  }
);

export const GestionEmpleadoPermiso = sequelize.define(
  'GestionEmpleadoPermiso',
  {
    id_empleado: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    id_sucursal: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    nombre: { type: DataTypes.STRING(120), allowNull: false },
    cargo: { type: DataTypes.STRING(80), allowNull: false, defaultValue: 'Vendedor / Cajero' },
    telefono: { type: DataTypes.STRING(30), allowNull: true },
    email: { type: DataTypes.STRING(150), allowNull: true },
    permisos: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
    activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  },
  {
    tableName: 'gestion_empleados_permisos',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true
  }
);

export const GestionClienteCrm = sequelize.define(
  'GestionClienteCrm',
  {
    id_cliente_crm: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    id_sucursal: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    nombre: { type: DataTypes.STRING(140), allowNull: false },
    telefono: { type: DataTypes.STRING(30), allowNull: true },
    email: { type: DataTypes.STRING(150), allowNull: true },
    notas: { type: DataTypes.TEXT, allowNull: true },
    activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  },
  {
    tableName: 'gestion_clientes_crm',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true
  }
);
