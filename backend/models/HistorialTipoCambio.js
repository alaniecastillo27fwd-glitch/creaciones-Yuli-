import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const HistorialTipoCambio = sequelize.define(
  'HistorialTipoCambio',
  {
    id_tipo_cambio: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    fecha_consulta: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      unique: true
    },
    compra_crc: {
      type: DataTypes.DECIMAL(8, 2),
      allowNull: false,
      validate: { min: 0.01 }
    },
    venta_crc: {
      type: DataTypes.DECIMAL(8, 2),
      allowNull: false,
      validate: { min: 0.01 }
    },
    fuente_api: {
      type: DataTypes.STRING(80),
      allowNull: false,
      defaultValue: 'BCCR'
    }
  },
  {
    tableName: 'historial_tipo_cambio',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true
  }
);

export default HistorialTipoCambio;
