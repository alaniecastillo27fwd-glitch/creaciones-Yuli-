import { Router } from 'express';
import {
  listarAgentesIA,
  consultarAgenteIA,
  consultarMollyPublico,
  obtenerHistorialMolly,
  limpiarHistorialMolly
} from '../controllers/aiAgentsController.js';
import { authJWT, optionalAuthJWT } from '../middlewares/authJWT.js';
import { checkRole } from '../middlewares/checkRole.js';
import { createRateLimiter } from '../middlewares/security.js';

const router = Router();
const aiRateLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 60 });

// Chatbot público de la mascota Molly con historial persistente en PostgreSQL (0 herramientas de agente)
router.get('/molly/historial', optionalAuthJWT, obtenerHistorialMolly);
router.delete('/molly/historial', optionalAuthJWT, limpiarHistorialMolly);
router.post('/molly', optionalAuthJWT, aiRateLimiter, consultarMollyPublico);

// Catálogo filtrado por rol (3 agentes para Administrador, 1 agente para Cliente)
router.get(
  '/agentes',
  authJWT,
  checkRole(['Administrador', 'Cliente']),
  listarAgentesIA
);

// Ejecución por agente específico (con validación de mínimo privilegio por rol dentro del servicio)
router.post(
  '/agentes/:agentId/consultar',
  authJWT,
  checkRole(['Administrador', 'Cliente']),
  aiRateLimiter,
  consultarAgenteIA
);

// Ruta general (enruta al agente por defecto según el rol)
router.post(
  '/consultar',
  authJWT,
  checkRole(['Administrador', 'Cliente']),
  aiRateLimiter,
  consultarAgenteIA
);

export default router;
