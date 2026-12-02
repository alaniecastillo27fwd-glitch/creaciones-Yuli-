import { Router } from 'express';
import {
  obtenerDatosGestion,
  crearSucursal,
  actualizarSucursal,
  eliminarSucursal,
  crearProductoPos,
  actualizarProductoPos,
  eliminarProductoPos,
  importarProductosMasivo,
  crearTransaccion,
  eliminarTransaccion,
  crearDeuda,
  registrarAbonoDeuda,
  eliminarDeuda,
  abrirCaja,
  cerrarCaja,
  crearClienteCrm,
  eliminarClienteCrm,
  crearProveedor,
  eliminarProveedor,
  crearEmpleadoPermiso,
  actualizarEmpleadoPermiso,
  eliminarEmpleadoPermiso
} from '../controllers/gestionNegocioController.js';
import { authJWT } from '../middlewares/authJWT.js';
import { checkRole } from '../middlewares/checkRole.js';
import { validateNumericId } from '../middlewares/validators.js';

const router = Router();

// Toda la suite de gestión de negocios (estilo Treinta) está protegida por JWT + rol Administrador
router.use(authJWT, checkRole(['Administrador']));

router.get('/bootstrap', obtenerDatosGestion);

// Sucursales / Multi-negocio / Tienda Virtual
router.post('/sucursales', crearSucursal);
router.put('/sucursales/:id', validateNumericId('id'), actualizarSucursal);
router.delete('/sucursales/:id', validateNumericId('id'), eliminarSucursal);

// Productos POS, Variantes, Recetas e Importación masiva CSV
router.post('/productos', crearProductoPos);
router.post('/productos/importar', importarProductosMasivo);
router.put('/productos/:id', validateNumericId('id'), actualizarProductoPos);
router.delete('/productos/:id', validateNumericId('id'), eliminarProductoPos);

// Transacciones (Ventas POS + Gastos Categorizados + Pagos combinados)
router.post('/transacciones', crearTransaccion);
router.delete('/transacciones/:id', validateNumericId('id'), eliminarTransaccion);

// Deudas (Cuentas por cobrar / Fiados y Cuentas por pagar + Abonos parciales)
router.post('/deudas', crearDeuda);
router.post('/deudas/:id/abono', validateNumericId('id'), registrarAbonoDeuda);
router.delete('/deudas/:id', validateNumericId('id'), eliminarDeuda);

// Apertura y Cierre / Arqueo de Caja
router.post('/caja/abrir', abrirCaja);
router.post('/caja/:id/cerrar', validateNumericId('id'), cerrarCaja);

// Clientes CRM y Proveedores
router.post('/clientes', crearClienteCrm);
router.delete('/clientes/:id', validateNumericId('id'), eliminarClienteCrm);
router.post('/proveedores', crearProveedor);
router.delete('/proveedores/:id', validateNumericId('id'), eliminarProveedor);

// Empleados y Permisos Granulares
router.post('/empleados', crearEmpleadoPermiso);
router.put('/empleados/:id', validateNumericId('id'), actualizarEmpleadoPermiso);
router.delete('/empleados/:id', validateNumericId('id'), eliminarEmpleadoPermiso);

export default router;
