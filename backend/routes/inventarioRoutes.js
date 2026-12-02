import { Router } from 'express';
import {
  listarInsumos,
  crearInsumo,
  actualizarInsumo,
  actualizarCantidadInsumo,
  eliminarInsumo
} from '../controllers/inventarioController.js';
import { authJWT } from '../middlewares/authJWT.js';
import { checkRole } from '../middlewares/checkRole.js';
import { validateInsumo, validateNumericId } from '../middlewares/validators.js';

const router = Router();

// Lectura protegida (no expone costos ni existencias públicamente)
router.get('/', authJWT, checkRole(['Administrador', 'Colaborador', 'Auditor']), listarInsumos);

// Gestión de materiales: solo Administrador y Colaborador
router.post('/', authJWT, checkRole(['Administrador', 'Colaborador']), validateInsumo, crearInsumo);
router.put('/:id', authJWT, checkRole(['Administrador', 'Colaborador']), validateNumericId('id'), validateInsumo, actualizarInsumo);
router.patch('/:id/cantidad', authJWT, checkRole(['Administrador', 'Colaborador']), validateNumericId('id'), actualizarCantidadInsumo);
router.delete('/:id', authJWT, checkRole(['Administrador', 'Colaborador']), validateNumericId('id'), eliminarInsumo);

export default router;
