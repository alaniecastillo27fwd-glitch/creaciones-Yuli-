import { Router } from 'express';
import {
  obtenerConfigFacebook,
  actualizarConfigFacebook,
  sincronizarFacebookAhora,
  verificarWebhookFacebook,
  recibirWebhookFacebook
} from '../controllers/facebookController.js';
import { authJWT } from '../middlewares/authJWT.js';
import { checkRole } from '../middlewares/checkRole.js';

const router = Router();

// Rutas administrativas protegidas por JWT + rol Administrador
router.get('/config', authJWT, checkRole(['Administrador']), obtenerConfigFacebook);
router.put('/config', authJWT, checkRole(['Administrador']), actualizarConfigFacebook);
router.post('/sync', authJWT, checkRole(['Administrador']), sincronizarFacebookAhora);

// Rutas oficiales de suscripción en tiempo real de Meta (verificadas por token + firma HMAC-SHA256)
router.get('/webhook', verificarWebhookFacebook);
router.post('/webhook', recibirWebhookFacebook);

export default router;
