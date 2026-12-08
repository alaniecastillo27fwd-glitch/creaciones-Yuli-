import { Router } from 'express';
import {
  consultarContribuyente,
  obtenerTipoCambioDolar
} from '../controllers/haciendaController.js';
import { createRateLimiter } from '../middlewares/security.js';

const router = Router();
const haciendaLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 90 });

router.get('/contribuyente', haciendaLimiter, consultarContribuyente);
router.get('/contribuyente/:identificacion', haciendaLimiter, consultarContribuyente);
router.get('/tipo-cambio', haciendaLimiter, obtenerTipoCambioDolar);

export default router;
