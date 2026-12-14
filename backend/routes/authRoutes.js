import { Router } from 'express';
import {
  register,
  login,
  logout,
  getSession,
  getProfile,
  updateProfile,
  exportMyPersonalData,
  requestAccountDeletion,
  getMyDeletionRequests,
  getAuditSummary
} from '../controllers/authController.js';
import {
  validateRegister,
  validateLogin,
  validateProfileUpdate
} from '../middlewares/validators.js';
import { authJWT, optionalAuthJWT } from '../middlewares/authJWT.js';
import { checkRole } from '../middlewares/checkRole.js';
import { createRateLimiter } from '../middlewares/security.js';

const router = Router();
const authRateLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30 });

// Rutas públicas con rate limiting, validación y cumplimiento Ley N.º 8968
router.post('/register', authRateLimiter, validateRegister, register);
router.post('/login', authRateLimiter, validateLogin, login);
router.post('/logout', logout);
router.get('/session', optionalAuthJWT, getSession);

// Rutas protegidas de perfil y Derechos ARCO (Ley N.º 8968)
router.get(
  '/profile',
  authJWT,
  checkRole(['Administrador', 'Colaborador', 'Cliente', 'Auditor']),
  getProfile
);

router.put(
  '/profile',
  authJWT,
  checkRole(['Administrador', 'Colaborador', 'Cliente', 'Auditor']),
  validateProfileUpdate,
  updateProfile
);

router.get(
  '/my-data',
  authJWT,
  checkRole(['Administrador', 'Colaborador', 'Cliente', 'Auditor']),
  exportMyPersonalData
);

router.get(
  '/delete-request/mine',
  authJWT,
  checkRole(['Administrador', 'Colaborador', 'Cliente', 'Auditor']),
  getMyDeletionRequests
);

router.post(
  '/delete-request',
  authJWT,
  checkRole(['Administrador', 'Colaborador', 'Cliente', 'Auditor']),
  requestAccountDeletion
);

// Panel de Auditoría solo lectura (Auditor y Administrador)
router.get(
  '/audit',
  authJWT,
  checkRole(['Auditor', 'Administrador']),
  getAuditSummary
);

export default router;
