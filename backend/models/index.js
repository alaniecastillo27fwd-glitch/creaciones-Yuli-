import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';
import { Rol } from './Rol.js';
import { Usuario } from './Usuario.js';
import { ConsentimientoLegal } from './ConsentimientoLegal.js';
import { SolicitudEliminacion } from './SolicitudEliminacion.js';
import { Categoria } from './Categoria.js';
import { Producto } from './Producto.js';
import { Cotizacion } from './Cotizacion.js';
import { Pedido } from './Pedido.js';
import { DetallePedido } from './DetallePedido.js';
import { Proveedor } from './Proveedor.js';
import { InsumoInventario } from './InsumoInventario.js';
import { HistorialTipoCambio } from './HistorialTipoCambio.js';
import { FacturaGasto } from './FacturaGasto.js';
import { BitacoraAgenteIA } from './BitacoraAgenteIA.js';
import { MensajeChatMolly } from './MensajeChatMolly.js';
import { Publicacion } from './Publicacion.js';
import { ComentarioPublicacion } from './ComentarioPublicacion.js';
import { FacebookSyncConfig } from './FacebookSyncConfig.js';
import {
  GestionSucursal,
  GestionProductoPos,
  GestionTransaccion,
  GestionDeuda,
  GestionCierreCaja,
  GestionEmpleadoPermiso,
  GestionClienteCrm
} from './GestionNegocio.js';

export const UsuarioRol = sequelize.define(
  'UsuarioRol',
  {
    id_usuario: {
      type: DataTypes.INTEGER,
      primaryKey: true
    },
    id_rol: {
      type: DataTypes.INTEGER,
      primaryKey: true
    }
  },
  {
    tableName: 'usuario_roles',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    underscored: true
  }
);

// 1. Seguridad: Usuario N:M Rol
Usuario.belongsToMany(Rol, { through: UsuarioRol, foreignKey: 'id_usuario', otherKey: 'id_rol', as: 'roles' });
Rol.belongsToMany(Usuario, { through: UsuarioRol, foreignKey: 'id_rol', otherKey: 'id_usuario', as: 'usuarios' });

// 2. Gobernanza Ley 8968: Usuario -> ConsentimientoLegal y SolicitudEliminacion
Usuario.hasMany(ConsentimientoLegal, { foreignKey: 'id_usuario', as: 'consentimientos' });
ConsentimientoLegal.belongsTo(Usuario, { foreignKey: 'id_usuario', as: 'usuario' });

Usuario.hasMany(SolicitudEliminacion, { foreignKey: 'id_usuario', as: 'solicitudes_eliminacion' });
SolicitudEliminacion.belongsTo(Usuario, { foreignKey: 'id_usuario', as: 'usuario' });

// 3. Catálogo: Categoria -> Producto
Categoria.hasMany(Producto, { foreignKey: 'id_categoria', as: 'productos' });
Producto.belongsTo(Categoria, { foreignKey: 'id_categoria', as: 'categoria' });

// 4. Cotizaciones: Usuario/Producto -> Cotizacion
Usuario.hasMany(Cotizacion, { foreignKey: 'id_usuario', as: 'cotizaciones' });
Cotizacion.belongsTo(Usuario, { foreignKey: 'id_usuario', as: 'cliente' });

Producto.hasMany(Cotizacion, { foreignKey: 'id_producto', as: 'cotizaciones' });
Cotizacion.belongsTo(Producto, { foreignKey: 'id_producto', as: 'producto_base' });

// 5. Pedidos: Usuario/Cotizacion/HistorialTipoCambio -> Pedido -> DetallePedido
Usuario.hasMany(Pedido, { foreignKey: 'id_usuario', as: 'pedidos' });
Pedido.belongsTo(Usuario, { foreignKey: 'id_usuario', as: 'cliente' });

Cotizacion.hasOne(Pedido, { foreignKey: 'id_cotizacion', as: 'pedido' });
Pedido.belongsTo(Cotizacion, { foreignKey: 'id_cotizacion', as: 'cotizacion' });

HistorialTipoCambio.hasMany(Pedido, { foreignKey: 'id_tipo_cambio', as: 'pedidos' });
Pedido.belongsTo(HistorialTipoCambio, { foreignKey: 'id_tipo_cambio', as: 'tipo_cambio' });

Pedido.hasMany(DetallePedido, { foreignKey: 'id_pedido', as: 'detalles' });
DetallePedido.belongsTo(Pedido, { foreignKey: 'id_pedido', as: 'pedido' });

Producto.hasMany(DetallePedido, { foreignKey: 'id_producto', as: 'detalles_pedido' });
DetallePedido.belongsTo(Producto, { foreignKey: 'id_producto', as: 'producto' });

// 6. Proveedores, Inventario y Gastos
Proveedor.hasMany(InsumoInventario, { foreignKey: 'id_proveedor', as: 'insumos' });
InsumoInventario.belongsTo(Proveedor, { foreignKey: 'id_proveedor', as: 'proveedor' });

Proveedor.hasMany(FacturaGasto, { foreignKey: 'id_proveedor', as: 'facturas' });
FacturaGasto.belongsTo(Proveedor, { foreignKey: 'id_proveedor', as: 'proveedor' });

HistorialTipoCambio.hasMany(FacturaGasto, { foreignKey: 'id_tipo_cambio', as: 'facturas' });
FacturaGasto.belongsTo(HistorialTipoCambio, { foreignKey: 'id_tipo_cambio', as: 'tipo_cambio' });

// 7. Bitácora IA y Chat de la Mascota Molly
Usuario.hasMany(BitacoraAgenteIA, { foreignKey: 'id_usuario', as: 'eventos_ia' });
BitacoraAgenteIA.belongsTo(Usuario, { foreignKey: 'id_usuario', as: 'usuario' });

Usuario.hasMany(MensajeChatMolly, { foreignKey: 'id_usuario', as: 'mensajes_molly' });
MensajeChatMolly.belongsTo(Usuario, { foreignKey: 'id_usuario', as: 'usuario' });

// 8. Muro de Publicaciones y Comentarios
Usuario.hasMany(Publicacion, { foreignKey: 'id_usuario', as: 'publicaciones' });
Publicacion.belongsTo(Usuario, { foreignKey: 'id_usuario', as: 'autor_admin' });

Publicacion.hasMany(ComentarioPublicacion, { foreignKey: 'id_publicacion', as: 'comentarios' });
ComentarioPublicacion.belongsTo(Publicacion, { foreignKey: 'id_publicacion', as: 'publicacion' });

Usuario.hasMany(ComentarioPublicacion, { foreignKey: 'id_usuario', as: 'comentarios' });
ComentarioPublicacion.belongsTo(Usuario, { foreignKey: 'id_usuario', as: 'usuario' });

export {
  sequelize,
  Rol,
  Usuario,
  ConsentimientoLegal,
  SolicitudEliminacion,
  Categoria,
  Producto,
  Cotizacion,
  Pedido,
  DetallePedido,
  Proveedor,
  InsumoInventario,
  HistorialTipoCambio,
  FacturaGasto,
  BitacoraAgenteIA,
  MensajeChatMolly,
  Publicacion,
  ComentarioPublicacion,
  FacebookSyncConfig,
  GestionSucursal,
  GestionProductoPos,
  GestionTransaccion,
  GestionDeuda,
  GestionCierreCaja,
  GestionEmpleadoPermiso,
  GestionClienteCrm
};
