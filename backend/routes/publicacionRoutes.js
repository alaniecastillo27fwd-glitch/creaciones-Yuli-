import { Router } from 'express';
import {
  listarPublicaciones,
  obtenerPublicacionPorId,
  crearPublicacion,
  actualizarPublicacion,
  eliminarPublicacion,
  crearComentario,
  actualizarComentario,
  eliminarComentario
} from '../controllers/publicacionController.js';
import { authJWT } from '../middlewares/authJWT.js';
import { checkRole } from '../middlewares/checkRole.js';
import { validateNumericId } from '../middlewares/validators.js';

const router = Router();

// Lectura pública / usuarios autenticados
router.get('/', listarPublicaciones);
router.get('/:id', validateNumericId('id'), obtenerPublicacionPorId);

// CRUD de publicaciones: solo Administrador
router.post('/', authJWT, checkRole(['Administrador']), crearPublicacion);
router.put('/:id', authJWT, checkRole(['Administrador']), validateNumericId('id'), actualizarPublicacion);
router.delete('/:id', authJWT, checkRole(['Administrador']), validateNumericId('id'), eliminarPublicacion);

// Comentarios: cualquier usuario autenticado comenta; Administrador edita y elimina
router.post(
  '/:id/comentarios',
  authJWT,
  checkRole(['Administrador', 'Colaborador', 'Cliente', 'Auditor']),
  validateNumericId('id'),
  crearComentario
);
router.put(
  '/:id/comentarios/:idComentario',
  authJWT,
  checkRole(['Administrador']),
  validateNumericId('id'),
  validateNumericId('idComentario'),
  actualizarComentario
);
router.delete(
  '/:id/comentarios/:idComentario',
  authJWT,
  checkRole(['Administrador']),
  validateNumericId('id'),
  validateNumericId('idComentario'),
  eliminarComentario
);

export default router;
