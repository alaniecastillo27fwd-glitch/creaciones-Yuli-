import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const BitacoraAgenteIA = sequelize.define(
  'BitacoraAgenteIA',
  {
    id_bitacora: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true
    },
    id_usuario: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    nombre_agente: {
      type: DataTypes.STRING(80),
      allowNull: false
    },
    accion_ejecutada: {
      type: DataTypes.STRING(120),
      allowNull: false
    },
    hash_contexto_anonimo: {
      type: DataTypes.CHAR(64),
      allowNull: false
    },
    tokens_consumidos: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: { min: 0 }
    },
    tiempo_respuesta_ms: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: { min: 0 }
    },
    estado_ejecucion: {
      type: DataTypes.STRING(30),
      allowNull: false,
      validate: { isIn: [['exito', 'error_proveedor', 'bloqueo_seguridad']] }
    }
  },
  {
    tableName: 'bitacora_agentes_ia',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true
  }
);

export default BitacoraAgenteIA;
