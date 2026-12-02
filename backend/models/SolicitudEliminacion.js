import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const SolicitudEliminacion = sequelize.define(
  'SolicitudEliminacion',
  {
    id_solicitud: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    id_usuario: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    motivo_solicitud: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    estado_solicitud: {
      type: DataTypes.STRING(40),
      allowNull: false,
      defaultValue: 'recibida',
      validate: {
        isIn: [['recibida', 'en_revision', 'completada_anonimizada', 'rechazada_obligacion_fiscal']]
      }
    },
    fecha_resolucion: {
      type: DataTypes.DATE,
      allowNull: true
    },
    resolucion_observacion: {
      type: DataTypes.STRING(255),
      allowNull: true
    }
  },
  {
    tableName: 'solicitudes_eliminacion',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true
  }
);

export default SolicitudEliminacion;
