import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Publicacion = sequelize.define(
  'Publicacion',
  {
    id_publicacion: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    id_usuario: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    titulo: {
      type: DataTypes.STRING(160),
      allowNull: false
    },
    categoria: {
      type: DataTypes.STRING(80),
      allowNull: false,
      defaultValue: 'Piñata'
    },
    cliente_referencia: {
      type: DataTypes.STRING(140),
      allowNull: true
    },
    precio_referencia_crc: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0.0,
      validate: { min: 0 }
    },
    descripcion: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    especificaciones: {
      type: DataTypes.JSONB,
      allowNull: false,
      defaultValue: {}
    },
    imagen: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    imagen_portada_ia: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    facebook_post_id: {
      type: DataTypes.STRING(120),
      allowNull: true,
      unique: true
    },
    facebook_permalink: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    activa: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    }
  },
  {
    tableName: 'publicaciones',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true
  }
);

export default Publicacion;
