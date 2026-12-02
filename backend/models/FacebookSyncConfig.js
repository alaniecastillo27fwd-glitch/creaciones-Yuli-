import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const FacebookSyncConfig = sequelize.define(
  'FacebookSyncConfig',
  {
    id_config: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    page_id: {
      type: DataTypes.STRING(80),
      allowNull: false,
      defaultValue: '100086638830047'
    },
    page_name: {
      type: DataTypes.STRING(120),
      allowNull: false,
      defaultValue: 'Creaciones Yuli'
    },
    page_url: {
      type: DataTypes.STRING(255),
      allowNull: false,
      defaultValue: 'https://www.facebook.com/share/1FZeAco7gw/'
    },
    access_token: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    app_secret: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    webhook_verify_token: {
      type: DataTypes.STRING(120),
      allowNull: false,
      defaultValue: 'creaciones_yuli_fb_verify_2026'
    },
    auto_sync_activo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    intervalo_minutos: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 10
    },
    ultima_sincronizacion: {
      type: DataTypes.DATE,
      allowNull: true
    },
    ultimo_estado: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: 'pendiente_clave'
    },
    ultimo_mensaje: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    total_importadas: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    }
  },
  {
    tableName: 'facebook_sync_config',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    underscored: true
  }
);

export default FacebookSyncConfig;
