import fs from 'fs';
import path from 'path';
import os from 'os';
import net from 'net';
import { execFileSync, spawn } from 'child_process';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import pg from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const PG_BIN_DIR = path.resolve(
  __dirname,
  '../node_modules/@embedded-postgres/windows-x64/native/bin'
);
const PG_DATA_DIR = path.join(os.homedir(), 'pgdata_creaciones_yuli');
const PG_LOG_FILE = path.join(PG_DATA_DIR, 'postgres.log');
const PG_HOST = process.env.DB_HOST || '127.0.0.1';
const PG_PORT = Number(process.env.DB_PORT) || 5432;
const PG_USER = process.env.DB_USER || 'postgres';
const PG_PASSWORD = process.env.DB_PASSWORD || '1234';
const PG_DB = process.env.DB_NAME || 'creaciones_yuli';

const IDENT_REGEX = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

const isPortOpen = (host, port, timeoutMs = 600) =>
  new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    const done = (ok) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });

const waitForPort = async (host, port, maxWaitMs = 8000) => {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    if (await isPortOpen(host, port, 500)) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
};

/**
 * Garantiza que PostgreSQL embebido esté encendido antes de conectar Sequelize.
 * Si el puerto ya responde (servicio externo o ya iniciado), retorna inmediatamente.
 */
export const ensurePostgresRunning = async () => {
  if (process.env.DATABASE_URL || process.env.NODE_ENV === 'production' || process.platform !== 'win32') {
    return true;
  }

  const dialect = (process.env.DB_DIALECT || 'postgres').toLowerCase();
  if (dialect !== 'postgres') return true;

  const isLocal = PG_HOST === '127.0.0.1' || PG_HOST === 'localhost';
  if (!isLocal) return true;

  if (await isPortOpen(PG_HOST, PG_PORT)) {
    return true;
  }

  const pgCtlExe = path.join(PG_BIN_DIR, 'pg_ctl.exe');
  const postgresExe = path.join(PG_BIN_DIR, 'postgres.exe');
  const dataVersionFile = path.join(PG_DATA_DIR, 'PG_VERSION');

  // Si es una instalación limpia sin carpeta de datos aún, inicializar y poblar automáticamente
  if (!fs.existsSync(dataVersionFile)) {
    if (fs.existsSync(path.join(PG_BIN_DIR, 'initdb.exe'))) {
      console.log('[INFO] Inicializando PostgreSQL local por primera vez...');
      await startAndSeedPostgres();
      return await waitForPort(PG_HOST, PG_PORT, 8000);
    }
    return false;
  }

  // Limpiar archivo postmaster.pid huérfano tras un cierre abrupto si el puerto no está activo
  const pidFile = path.join(PG_DATA_DIR, 'postmaster.pid');
  if (fs.existsSync(pidFile)) {
    try {
      fs.unlinkSync(pidFile);
    } catch {
      // Ignorar si el proceso ya está tomando el archivo
    }
  }

  console.log(`[INFO] PostgreSQL apagado en ${PG_HOST}:${PG_PORT}. Iniciando automáticamente...`);

  let started = false;
  // Iniciar postgres.exe directamente en segundo plano (arranque rápido ~1s en Windows sin bloqueos de pg_ctl)
  if (fs.existsSync(postgresExe)) {
    try {
      const child = spawn(postgresExe, ['-D', PG_DATA_DIR, '-p', String(PG_PORT)], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true
      });
      child.unref();
      started = await waitForPort(PG_HOST, PG_PORT, 8000);
    } catch {
      started = false;
    }
  }

  // Respaldo con pg_ctl si postgres.exe directo no estuvo disponible
  if (!started && fs.existsSync(pgCtlExe)) {
    try {
      execFileSync(
        pgCtlExe,
        ['-D', PG_DATA_DIR, '-l', PG_LOG_FILE, '-o', `-p ${PG_PORT}`, '-w', 'start'],
        { stdio: 'ignore', windowsHide: true, timeout: 10000 }
      );
      started = await waitForPort(PG_HOST, PG_PORT, 4000);
    } catch {
      started = false;
    }
  }

  if (started) {
    console.log(`[OK] PostgreSQL local iniciado automáticamente en ${PG_HOST}:${PG_PORT}`);
  }
  return started;
};

export const startAndSeedPostgres = async () => {
  if (!IDENT_REGEX.test(PG_USER) || !IDENT_REGEX.test(PG_DB)) {
    throw new Error('DB_USER y DB_NAME deben contener únicamente letras, números y guiones bajos.');
  }

  const initdbExe = path.join(PG_BIN_DIR, 'initdb.exe');
  const pgCtlExe = path.join(PG_BIN_DIR, 'pg_ctl.exe');

  console.log(`Configurando PostgreSQL (${PG_HOST}:${PG_PORT}, BD: ${PG_DB})...`);

  if (fs.existsSync(initdbExe) && !fs.existsSync(path.join(PG_DATA_DIR, 'PG_VERSION'))) {
    fs.mkdirSync(PG_DATA_DIR, { recursive: true });
    execFileSync(
      initdbExe,
      ['-D', PG_DATA_DIR, '-U', PG_USER, '-E', 'UTF8', '--no-locale', '-A', 'trust'],
      { stdio: 'inherit' }
    );
  }

  let running = false;
  if (fs.existsSync(pgCtlExe)) {
    try {
      execFileSync(pgCtlExe, ['-D', PG_DATA_DIR, 'status'], { stdio: 'ignore' });
      running = true;
    } catch {
      running = false;
    }

    if (!running) {
      try {
        execFileSync(
          pgCtlExe,
          ['-D', PG_DATA_DIR, '-l', PG_LOG_FILE, '-o', `-p ${PG_PORT}`, 'start'],
          { stdio: 'inherit' }
        );
      } catch {
        // Puede estar corriendo ya como servicio externo
      }
    }
  }

  const adminClient = new pg.Client({
    host: PG_HOST,
    port: PG_PORT,
    user: PG_USER,
    password: PG_PASSWORD,
    database: 'postgres'
  });

  await adminClient.connect();
  const dbCheck = await adminClient.query(
    'SELECT 1 FROM pg_database WHERE datname = $1',
    [PG_DB]
  );

  if (dbCheck.rowCount === 0) {
    await adminClient.query(`CREATE DATABASE "${PG_DB}" ENCODING 'UTF8'`);
  }
  await adminClient.end();

  const appClient = new pg.Client({
    host: PG_HOST,
    port: PG_PORT,
    user: PG_USER,
    password: PG_PASSWORD,
    database: PG_DB
  });

  await appClient.connect();

  // Migración incremental segura si las tablas cotizaciones / publicaciones ya existían
  await appClient.query(`
    DO $$
    BEGIN
      IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'cotizaciones') THEN
        ALTER TABLE cotizaciones
          ADD COLUMN IF NOT EXISTS categoria_texto VARCHAR(80),
          ADD COLUMN IF NOT EXISTS titulo_pedido VARCHAR(160),
          ADD COLUMN IF NOT EXISTS fotos_referencia JSONB NOT NULL DEFAULT '[]'::jsonb,
          ADD COLUMN IF NOT EXISTS respuesta_admin TEXT;
      END IF;
      IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'publicaciones') THEN
        ALTER TABLE publicaciones
          ADD COLUMN IF NOT EXISTS facebook_post_id VARCHAR(120) UNIQUE,
          ADD COLUMN IF NOT EXISTS facebook_permalink TEXT,
          ADD COLUMN IF NOT EXISTS especificaciones JSONB NOT NULL DEFAULT '{}'::jsonb,
          ADD COLUMN IF NOT EXISTS imagen_portada_ia TEXT NULL;
      END IF;
    END $$;
  `);

  const schemaSql = fs.readFileSync(
    path.resolve(__dirname, '../../database/01_schema_postgres.sql'),
    'utf8'
  );
  const seedSql = fs.readFileSync(
    path.resolve(__dirname, '../../database/02_seed_postgres.sql'),
    'utf8'
  );
  const fbPublicacionesSqlPath = path.resolve(
    __dirname,
    '../../database/03_seed_facebook_publicaciones_postgres.sql'
  );
  const portadasIaSqlPath = path.resolve(
    __dirname,
    '../../database/04_seed_portadas_ia_postgres.sql'
  );

  await appClient.query(schemaSql);
  await appClient.query(seedSql);
  if (fs.existsSync(fbPublicacionesSqlPath)) {
    const fbPublicacionesSql = fs.readFileSync(fbPublicacionesSqlPath, 'utf8');
    await appClient.query(fbPublicacionesSql);
  }
  if (fs.existsSync(portadasIaSqlPath)) {
    await appClient.query(fs.readFileSync(portadasIaSqlPath, 'utf8'));
  }

  const tablesRes = await appClient.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name;
  `);

  console.log(`[OK] PostgreSQL "${PG_DB}" sincronizado (${tablesRes.rowCount} tablas):`);
  console.log(tablesRes.rows.map((r) => ` - ${r.table_name}`).join('\n'));

  await appClient.end();
};

/**
 * Inicializa automáticamente el esquema y los datos semilla si la base de datos PostgreSQL
 * (por ejemplo en Render o la nube) está recién creada y todavía no tiene tablas.
 */
export const seedCloudDatabaseIfEmpty = async () => {
  const dbUrl = String(process.env.DATABASE_URL || '').trim();
  if (!dbUrl && process.env.NODE_ENV !== 'production') return false;

  const client = new pg.Client(
    dbUrl
      ? {
          connectionString: dbUrl,
          ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false }
        }
      : {
          host: PG_HOST,
          port: PG_PORT,
          user: PG_USER,
          password: PG_PASSWORD,
          database: PG_DB,
          ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
        }
  );

  try {
    await client.connect();
    const check = await client.query(
      "SELECT to_regclass('public.usuarios') AS tabla_usuarios, to_regclass('public.publicaciones') AS tabla_publicaciones;"
    );
    const yaInicializada = Boolean(check.rows?.[0]?.tabla_usuarios && check.rows?.[0]?.tabla_publicaciones);
    if (yaInicializada) {
      await client.query(`
        ALTER TABLE publicaciones
          ADD COLUMN IF NOT EXISTS especificaciones JSONB NOT NULL DEFAULT '{}'::jsonb,
          ADD COLUMN IF NOT EXISTS imagen_portada_ia TEXT NULL;
      `);
      // Si la BD en la nube aún conserva el hash antiguo de la semilla para la administradora, actualizarlo
      await client.query(
        `UPDATE usuarios
            SET password_hash = $1
          WHERE email = 'yuli.rv@hotmail.com'
            AND password_hash = $2;`,
        [
          '$2b$10$TCqGqWmX/zl5Sjq/d0QWCeyiO8ga/vlemMdYsV8ZQYXSbnALNEQfm',
          '$2b$10$/cWNP784cKNc7pavzuXP0.24Mj0EjLuUaHTt4HppS4tEONGAFgiGa'
        ]
      );
      return false;
    }

    console.log('[INFO] Base de datos PostgreSQL vacía detectada. Ejecutando esquema y semillas iniciales...');
    const schemaSql = fs.readFileSync(
      path.resolve(__dirname, '../../database/01_schema_postgres.sql'),
      'utf8'
    );
    const seedSql = fs.readFileSync(
      path.resolve(__dirname, '../../database/02_seed_postgres.sql'),
      'utf8'
    );
    const fbPublicacionesSqlPath = path.resolve(
      __dirname,
      '../../database/03_seed_facebook_publicaciones_postgres.sql'
    );
    const portadasIaSqlPath = path.resolve(
      __dirname,
      '../../database/04_seed_portadas_ia_postgres.sql'
    );

    await client.query(schemaSql);
    await client.query(seedSql);
    if (fs.existsSync(fbPublicacionesSqlPath)) {
      await client.query(fs.readFileSync(fbPublicacionesSqlPath, 'utf8'));
    }
    if (fs.existsSync(portadasIaSqlPath)) {
      await client.query(fs.readFileSync(portadasIaSqlPath, 'utf8'));
    }
    console.log('[OK] Esquema y catálogo inicial cargados automáticamente en PostgreSQL.');
    return true;
  } catch (err) {
    console.warn('[AVISO] Inicialización automática de BD omitida:', err.message);
    return false;
  } finally {
    await client.end().catch(() => {});
  }
};

if (process.argv[1] === __filename) {
  startAndSeedPostgres().catch((err) => {
    console.error('[ERROR PostgreSQL]:', err.message);
    process.exit(1);
  });
}
