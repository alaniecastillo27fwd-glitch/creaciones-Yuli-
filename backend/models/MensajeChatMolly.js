import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const MensajeChatMolly = sequelize.define(
  'MensajeChatMolly',
  {
    id_mensaje: {
      type: DataTypes.BIGINT,
      primaryKey: true,
      autoIncrement: true
    },
    id_usuario: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    sesion_chat: {
      type: DataTypes.STRING(80),
      allowNull: false
    },
    emisor: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: { isIn: [['usuario', 'molly']] }
    },
    contenido: {
      type: DataTypes.TEXT,
      allowNull: false
    }
  },
  {
    tableName: 'mensajes_chat_molly',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true
  }
);

export default MensajeChatMolly;
