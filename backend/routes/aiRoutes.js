import { Router } from 'express';
import {
  listarAgentesIA,
  consultarAgenteIA,
  consultarMollyPublico,
  obtenerHistorialMolly,
  limpiarHistorialMolly,
  generarPortadaEstudioDirecto,
  previsualizarPortadaEstudio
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

// Catálogo filtrado por rol (Sección 4.3: 8 agentes con control RBAC por rol)
router.get(
  '/agentes',
  authJWT,
  checkRole(['Administrador', 'Colaborador', 'Auditor', 'Cliente']),
  listarAgentesIA
);

// Ejecución por agente específico (con validación estricta de rol dentro del servicio)
router.post(
  '/agentes/:agentId/consultar',
  authJWT,
  checkRole(['Administrador', 'Colaborador', 'Auditor', 'Cliente']),
  aiRateLimiter,
  consultarAgenteIA
);

// Generación directa de portada de estudio con fondo oficial sobre foto real de publicación
router.post(
  '/estudio-imagenes/generar',
  authJWT,
  checkRole(['Administrador', 'Colaborador']),
  aiRateLimiter,
  generarPortadaEstudioDirecto
);

router.post(
  '/estudio-imagenes/previsualizar',
  authJWT,
  checkRole(['Administrador', 'Colaborador']),
  aiRateLimiter,
  previsualizarPortadaEstudio
);

// Ruta general (enruta al agente por defecto según el rol)
router.post(
  '/consultar',
  authJWT,
  checkRole(['Administrador', 'Colaborador', 'Auditor', 'Cliente']),
  aiRateLimiter,
  consultarAgenteIA
);

export default router;
