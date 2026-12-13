import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { sequelize, testConnection } from './config/database.js';
import { ensurePostgresRunning, seedCloudDatabaseIfEmpty } from './config/setupPostgres.js';
import authRoutes from './routes/authRoutes.js';
import productoRoutes, { categoriaRouter } from './routes/productoRoutes.js';
import pedidoRoutes from './routes/pedidoRoutes.js';
import inventarioRoutes from './routes/inventarioRoutes.js';
import publicacionRoutes from './routes/publicacionRoutes.js';
import gestionNegocioRoutes from './routes/gestionNegocioRoutes.js';
import facebookRoutes from './routes/facebookRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import haciendaRoutes from './routes/haciendaRoutes.js';
import { iniciarProgramadorFacebook } from './services/facebookSyncService.js';
import { securityHeaders } from './middlewares/security.js';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, './.env') });

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const DB_LABEL = (process.env.DATABASE_URL ? 'postgres' : process.env.DB_DIALECT || 'postgres').toUpperCase();
const ALLOWED_ORIGINS = String(process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
const LOCAL_DEV_ORIGIN_RE = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const RENDER_ORIGIN_RE = /^https:\/\/[a-z0-9-]+\.onrender\.com$/i;
const VERCEL_ORIGIN_RE = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i;

// Confiar en 1 salto de proxy para req.ip sin exponer x-forwarded-for arbitrario
app.set('trust proxy', 1);

// 1. Cabeceras de seguridad y CORS (estricto en producción, flexible con puertos locales, Render y Vercel)
app.use(securityHeaders);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
      if (process.env.NODE_ENV !== 'production' && LOCAL_DEV_ORIGIN_RE.test(origin)) {
        return callback(null, true);
      }
      if (RENDER_ORIGIN_RE.test(origin) || VERCEL_ORIGIN_RE.test(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
  })
);

// 2. Parseo de payloads JSON con límite explícito y rawBody para verificación de firmas Meta
app.use(
  express.json({
    limit: '5mb',
    verify: (req, res, buf) => {
      req.rawBody = buf;
    }
  })
);
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// 3. Ruta de verificación de estado (/api/health)
app.get('/api/health', async (req, res, next) => {
  try {
    await sequelize.authenticate();
    return res.status(200).json({
      ok: true,
      servicio: 'Creaciones Yuli API',
      estado: 'activo',
      motor_bd: DB_LABEL,
      base_datos: 'conectada',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    error.statusCode = 503;
    error.message = `Servicio degradado: sin conexión a ${DB_LABEL}`;
    next(error);
  }
});

// 4. Montaje de rutas siguiendo el flujo models -> controllers -> routes -> app.js
app.use('/api/auth', authRoutes);
app.use('/api/categorias', categoriaRouter);
app.use('/api/productos', productoRoutes);
app.use('/api/pedidos', pedidoRoutes);
app.use('/api/inventario', inventarioRoutes);
app.use('/api/publicaciones', publicacionRoutes);
app.use('/api/gestion', gestionNegocioRoutes);
app.use('/api/facebook', facebookRoutes);
app.use('/api/ia', aiRoutes);
app.use('/api/hacienda', haciendaRoutes);

// Servir portadas generadas por Estudio Fotográfico IA en desarrollo y producción
const portadasIaDir = path.resolve(__dirname, '../frontend/public/assets/creaciones/portadas-ia');
app.use('/assets/creaciones/portadas-ia', express.static(portadasIaDir));

// 5. Servir el frontend compilado (despliegue unificado en Render / producción)
const frontendDistDir = path.resolve(__dirname, '../frontend/dist');
const frontendIndexHtml = path.join(frontendDistDir, 'index.html');
if (process.env.NODE_ENV !== 'test' && fs.existsSync(frontendIndexHtml)) {
  app.use(express.static(frontendDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    return res.sendFile(frontendIndexHtml);
  });
}

// 6. Manejo de rutas inexistentes (404) y middleware centralizado de errores
app.use(notFoundHandler);
app.use(errorHandler);

// 7. Arranque del servidor validando JWT_SECRET y conexión a BD
const startServer = async () => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
    console.error('[ERROR] JWT_SECRET no configurado o demasiado corto en variables de entorno. Abortando arranque.');
    process.exit(1);
  }

  // Si PostgreSQL local está apagado (Windows), encenderlo automáticamente antes de conectar
  try {
    await ensurePostgresRunning();
  } catch (err) {
    console.warn(`[AVISO] Auto-inicio de PostgreSQL omitido: ${err.message}`);
  }

  const dbConnected = await testConnection();
  if (!dbConnected && process.env.NODE_ENV === 'production') {
    console.error(`[ERROR] Sin conexión a ${DB_LABEL} en producción. Abortando arranque.`);
    process.exit(1);
  }

  if (dbConnected) {
    await seedCloudDatabaseIfEmpty();
  }

  const host = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : undefined);
  const onListening = () => {
    console.log(`[OK] Servidor Express de Creaciones Yuli ejecutándose en http://localhost:${PORT}`);
    console.log(`[OK] Healthcheck disponible en http://localhost:${PORT}/api/health`);
    if (dbConnected) {
      iniciarProgramadorFacebook();
    }
  };

  if (host) {
    app.listen(PORT, host, onListening);
  } else {
    app.listen(PORT, onListening);
  }
};

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export default app;
