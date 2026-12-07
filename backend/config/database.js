import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const dbUrl = String(process.env.DATABASE_URL || '').trim();
const dbDialect = dbUrl ? 'postgres' : process.env.DB_DIALECT || 'postgres';
const defaultPort = dbDialect === 'postgres' ? 5432 : 3306;
const defaultUser = dbDialect === 'postgres' ? 'postgres' : 'root';
const dbHost = process.env.DB_HOST || '127.0.0.1';
const isLocalHost = dbHost === '127.0.0.1' || dbHost === 'localhost';
const useSsl =
  process.env.DB_SSL === 'true' ||
  (process.env.DB_SSL !== 'false' && (Boolean(dbUrl) || (!isLocalHost && process.env.NODE_ENV === 'production')));

const commonOptions = {
  dialect: dbDialect,
  logging: false,
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000
  },
  define: {
    timestamps: true,
    underscored: true
  },
  ...(useSsl
    ? {
        dialectOptions: {
          ssl: {
            require: true,
            rejectUnauthorized: false
          }
        }
      }
    : {})
};

export const sequelize = dbUrl
  ? new Sequelize(dbUrl, commonOptions)
  : new Sequelize(
      process.env.DB_NAME || 'creaciones_yuli',
      process.env.DB_USER || defaultUser,
      process.env.DB_PASSWORD || '',
      {
        ...commonOptions,
        host: dbHost,
        port: Number(process.env.DB_PORT) || defaultPort
      }
    );

export const testConnection = async () => {
  try {
    await sequelize.authenticate();
    const destino = dbUrl
      ? 'DATABASE_URL (nube)'
      : `"${process.env.DB_NAME || 'creaciones_yuli'}" en ${dbHost}:${process.env.DB_PORT || defaultPort}`;
    console.log(`[OK] Conexión exitosa a ${dbDialect.toUpperCase()} -> Base de datos: ${destino}`);
    return true;
  } catch (error) {
    console.error(`[ERROR] No se pudo conectar a la base de datos ${dbDialect.toUpperCase()}.`);
    if (error.original?.code === 'ECONNREFUSED') {
      console.error(`Causa: El servicio de ${dbDialect.toUpperCase()} parece estar apagado o el puerto es incorrecto.`);
    } else if (error.original?.code === 'ER_ACCESS_DENIED_ERROR' || error.original?.code === '28P01') {
      console.error('Causa: Credenciales inválidas (revisa DATABASE_URL o DB_USER/DB_PASSWORD).');
    } else if (error.original?.code === 'ER_BAD_DB_ERROR' || error.original?.code === '3D000') {
      console.error(`Causa: La base de datos "${process.env.DB_NAME}" aún no existe.`);
    } else {
      console.error('Detalle técnico:', error.message);
    }
    return false;
  }
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  testConnection().finally(() => sequelize.close());
}
