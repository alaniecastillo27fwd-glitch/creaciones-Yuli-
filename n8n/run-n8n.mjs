import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const n8nEntry = path.join(__dirname, 'node_modules', 'n8n', 'bin', 'n8n');
const args = process.argv.slice(2);

const env = {
  ...process.env,
  N8N_USER_FOLDER: path.join(__dirname, '.n8n'),
  N8N_PORT: process.env.N8N_PORT || '5678',
  N8N_HOST: process.env.N8N_HOST || 'localhost',
  N8N_SECURE_COOKIE: 'false',
  GENERIC_TIMEZONE: 'America/Costa_Rica',
  TZ: 'America/Costa_Rica',
  CY_BACKEND_URL: process.env.CY_BACKEND_URL || 'http://localhost:4000'
};

const child = spawn(process.execPath, [n8nEntry, ...args], {
  cwd: __dirname,
  env,
  stdio: 'inherit'
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
