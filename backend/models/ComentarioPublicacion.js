import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const ComentarioPublicacion = sequelize.define(
  'ComentarioPublicacion',
  {
    id_comentario: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    id_publicacion: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    id_usuario: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    autor: {
      type: DataTypes.STRING(120),
      allowNull: false
    },
    texto: {
      type: DataTypes.TEXT,
      allowNull: false
    }
  },
  {
    tableName: 'comentarios_publicaciones',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true
  }
);

export default ComentarioPublicacion;
