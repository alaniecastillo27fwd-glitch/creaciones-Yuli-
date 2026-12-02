import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync } from 'child_process';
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
          ADD COLUMN IF NOT EXISTS facebook_permalink TEXT;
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

  await appClient.query(schemaSql);
  await appClient.query(seedSql);
  if (fs.existsSync(fbPublicacionesSqlPath)) {
    const fbPublicacionesSql = fs.readFileSync(fbPublicacionesSqlPath, 'utf8');
    await appClient.query(fbPublicacionesSql);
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

if (process.argv[1] === __filename) {
  startAndSeedPostgres().catch((err) => {
    console.error('[ERROR PostgreSQL]:', err.message);
    process.exit(1);
  });
}
