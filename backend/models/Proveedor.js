import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Proveedor = sequelize.define(
  'Proveedor',
  {
    id_proveedor: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nombre_comercial: {
      type: DataTypes.STRING(120),
      allowNull: false
    },
    cedula_juridica_fisica: {
      type: DataTypes.STRING(25),
      allowNull: false,
      unique: true
    },
    telefono: {
      type: DataTypes.STRING(25),
      allowNull: true
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: true
    },
    activo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    }
  },
  {
    tableName: 'proveedores',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true
  }
);

export default Proveedor;
