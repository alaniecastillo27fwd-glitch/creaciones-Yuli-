import { Router } from 'express';
import {
  crearPedidoPersonalizado,
  listarPedidos,
  actualizarEstadoPedido,
  eliminarPedido
} from '../controllers/pedidoController.js';
import { authJWT } from '../middlewares/authJWT.js';
import { checkRole } from '../middlewares/checkRole.js';
import {
  validatePedido,
  validateEstadoPedido,
  validateNumericId
} from '../middlewares/validators.js';

const router = Router();

// Cliente (o Admin en pruebas) crea solicitud de pedido personalizado
router.post('/', authJWT, checkRole(['Cliente']), validatePedido, crearPedidoPersonalizado);

// Cliente ve sus propios pedidos; Administrador, Colaborador y Auditor ven todos
router.get(
  '/',
  authJWT,
  checkRole(['Cliente', 'Administrador', 'Colaborador', 'Auditor']),
  listarPedidos
);

// Solo Administrador y Colaborador actualizan el estado operativo del pedido
router.patch(
  '/:id/estado',
  authJWT,
  checkRole(['Administrador', 'Colaborador']),
  validateNumericId('id'),
  validateEstadoPedido,
  actualizarEstadoPedido
);

// Solo Administrador puede eliminar registros de pedidos
router.delete(
  '/:id',
  authJWT,
  checkRole(['Administrador']),
  validateNumericId('id'),
  eliminarPedido
);

export default router;
