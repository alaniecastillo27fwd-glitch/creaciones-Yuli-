import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const FacturaGasto = sequelize.define(
  'FacturaGasto',
  {
    id_factura_gasto: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    id_proveedor: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    id_tipo_cambio: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    numero_comprobante: {
      type: DataTypes.STRING(60),
      allowNull: false,
      unique: true
    },
    fecha_emision: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    moneda_original: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: 'CRC',
      validate: { isIn: [['CRC', 'USD']] }
    },
    monto_neto: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      validate: { min: 0 }
    },
    monto_impuesto: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0.0,
      validate: { min: 0 }
    },
    concepto_gasto: {
      type: DataTypes.STRING(200),
      allowNull: false
    }
  },
  {
    tableName: 'facturas_gastos',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true
  }
);

export default FacturaGasto;
