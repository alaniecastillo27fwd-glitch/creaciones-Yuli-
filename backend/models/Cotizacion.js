import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Cotizacion = sequelize.define(
  'Cotizacion',
  {
    id_cotizacion: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    id_usuario: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    id_producto: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    categoria_texto: {
      type: DataTypes.STRING(80),
      allowNull: true
    },
    titulo_pedido: {
      type: DataTypes.STRING(160),
      allowNull: true
    },
    especificaciones_personalizadas: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    fotos_referencia: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: []
    },
    respuesta_admin: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    fecha_evento: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    monto_estimado_crc: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true
    },
    estado: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: 'pendiente',
      validate: {
        isIn: [['pendiente', 'enviada', 'aprobada', 'rechazada', 'vencida']]
      }
    }
  },
  {
    tableName: 'cotizaciones',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true
  }
);

export default Cotizacion;
