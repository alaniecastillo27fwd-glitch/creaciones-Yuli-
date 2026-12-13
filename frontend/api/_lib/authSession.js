import crypto from 'crypto';

export const AUTH_COOKIE_NAME = 'cy_auth_token';
const EIGHT_HOURS_SEC = 8 * 60 * 60;

const getSigningSecret = () =>
  String(process.env.JWT_SECRET || 'creaciones_yuli_vercel_jwt_secret_2026_cr_v2').trim();

// Hashes scrypt de las 4 cuentas oficiales (mismas credenciales que PostgreSQL)
const SEED_USERS = [
  {
    id_usuario: 1,
    nombre_completo: 'Yulieth',
    email: 'yuli.rv@hotmail.com',
    telefono: '+506 5714-7889',
    rol: 'Administrador',
    password_scrypt:
      'cy_salt_adm_2026:82b23174367f435389893c20e720eecddf9326062b0422d46bac1403ef18adad'
  },
  {
    id_usuario: 2,
    nombre_completo: 'Valeria Solís (Colaboradora)',
    email: 'colaborador@creacionesyuli.cr',
    telefono: '+506 8722-3344',
    rol: 'Colaborador',
    password_scrypt:
      'cy_salt_usr_2026:c3b83430553562c3ee2eeb811459d9ddfff34334969f9a1919459f87909ca274'
  },
  {
    id_usuario: 3,
    nombre_completo: 'Carlos Méndez Rojas (Cliente)',
    email: 'cliente@correo.cr',
    telefono: '+506 8633-4455',
    rol: 'Cliente',
    password_scrypt:
      'cy_salt_usr_2026:c3b83430553562c3ee2eeb811459d9ddfff34334969f9a1919459f87909ca274'
  },
  {
    id_usuario: 4,
    nombre_completo: 'Marco Vargas Castro (Auditor)',
    email: 'auditor@creacionesyuli.cr',
    telefono: '+506 8544-5566',
    rol: 'Auditor',
    password_scrypt:
      'cy_salt_usr_2026:c3b83430553562c3ee2eeb811459d9ddfff34334969f9a1919459f87909ca274'
  }
];

const runtimeUsers = new Map();
let nextUserId = 100;

export const hashPasswordScrypt = (plain) => {
  const salt = crypto.randomBytes(12).toString('hex');
  const hash = crypto.scryptSync(String(plain), salt, 32).toString('hex');
  return `${salt}:${hash}`;
};

export const verifyPasswordScrypt = (plain, stored) => {
  if (!plain || !stored || !String(stored).includes(':')) return false;
  const [salt, expectedHex] = String(stored).split(':');
  try {
    const derived = crypto.scryptSync(String(plain), salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
};

const base64UrlEncode = (input) =>
  Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

const base64UrlDecode = (str) => {
  const padded = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
};

export const signAuthToken = (user) => {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      id_usuario: user.id_usuario,
      nombre_completo: user.nombre_completo,
      email: user.email,
      telefono: user.telefono || '',
      rol: user.rol || 'Cliente',
      iat: now,
      exp: now + EIGHT_HOURS_SEC
    })
  );
  const signature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${header}.${payload}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${header}.${payload}.${signature}`;
};

export const verifyAuthToken = (token) => {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const [header, payload, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getSigningSecret())
      .update(`${header}.${payload}`)
      .digest('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const decoded = JSON.parse(base64UrlDecode(payload));
    if (!decoded?.id_usuario || !decoded?.exp) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
};

export const parseCookies = (cookieHeader = '') => {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (!k) continue;
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
};

export const parseJsonBody = (req) => {
  if (!req?.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body || '{}');
    } catch {
      return {};
    }
  }
  return typeof req.body === 'object' ? req.body : {};
};

const isHttpsRequest = (req) =>
  process.env.VERCEL === '1' ||
  process.env.NODE_ENV === 'production' ||
  req?.headers?.['x-forwarded-proto'] === 'https';

export const setSessionCookie = (res, req, user) => {
  const token = signAuthToken(user);
  const parts = [
    `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${EIGHT_HOURS_SEC}`,
    'SameSite=Lax'
  ];
  if (isHttpsRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
  return token;
};

export const clearSessionCookie = (res, req) => {
  const parts = [
    `${AUTH_COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
    'SameSite=Lax'
  ];
  if (isHttpsRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
};

export const getAuthenticatedUser = (req) => {
  const cookies = parseCookies(req?.headers?.cookie || '');
  let token = cookies[AUTH_COOKIE_NAME] || '';
  if (!token) {
    const authHeader = req?.headers?.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    }
  }
  if (!token) return null;
  const decoded = verifyAuthToken(token);
  if (!decoded) return null;

  // Si hay perfil actualizado en memoria para esta instancia, devolverlo
  const emailKey = String(decoded.email || '').toLowerCase();
  const runtime = runtimeUsers.get(emailKey);
  if (runtime) {
    return sanitizePublicUser(runtime);
  }
  return sanitizePublicUser(decoded);
};

export const sanitizePublicUser = (u) => ({
  id_usuario: Number(u.id_usuario),
  nombre_completo: String(u.nombre_completo || ''),
  email: String(u.email || '').toLowerCase(),
  telefono: String(u.telefono || ''),
  rol: u.rol || 'Cliente',
  updated_at: u.updated_at || new Date().toISOString()
});

export const findUserByEmail = (email) => {
  const key = String(email || '').trim().toLowerCase();
  if (!key) return null;
  if (runtimeUsers.has(key)) return runtimeUsers.get(key);
  return SEED_USERS.find((u) => u.email.toLowerCase() === key) || null;
};

export const authenticateCredentials = (email, password) => {
  const user = findUserByEmail(email);
  if (!user) return null;
  if (!verifyPasswordScrypt(password, user.password_scrypt)) return null;
  return sanitizePublicUser(user);
};

export const registerNewUser = ({ nombre_completo, email, telefono = '', password }) => {
  const key = String(email || '').trim().toLowerCase();
  if (findUserByEmail(key)) {
    const err = new Error('Ya existe una cuenta registrada con ese correo electrónico.');
    err.statusCode = 409;
    throw err;
  }
  const nuevo = {
    id_usuario: nextUserId++,
    nombre_completo: String(nombre_completo || '').trim(),
    email: key,
    telefono: String(telefono || '').trim(),
    rol: 'Cliente',
    password_scrypt: hashPasswordScrypt(password),
    updated_at: new Date().toISOString()
  };
  runtimeUsers.set(key, nuevo);
  return sanitizePublicUser(nuevo);
};

export const updateAuthenticatedProfile = (currentUser, { nombre_completo, email, telefono, nueva_password }) => {
  const oldKey = String(currentUser.email || '').toLowerCase();
  const existing = findUserByEmail(oldKey) || { ...currentUser, password_scrypt: null };
  const newKey = String(email || oldKey).trim().toLowerCase();

  if (newKey !== oldKey && findUserByEmail(newKey)) {
    const err = new Error('El nuevo correo electrónico ya está en uso por otra cuenta.');
    err.statusCode = 409;
    throw err;
  }

  const updated = {
    ...existing,
    nombre_completo: String(nombre_completo || existing.nombre_completo).trim(),
    email: newKey,
    telefono: telefono !== undefined ? String(telefono).trim() : existing.telefono || '',
    updated_at: new Date().toISOString()
  };
  if (nueva_password) {
    updated.password_scrypt = hashPasswordScrypt(nueva_password);
  }
  if (newKey !== oldKey) runtimeUsers.delete(oldKey);
  runtimeUsers.set(newKey, updated);
  return sanitizePublicUser(updated);
};

/**
 * Si BACKEND_API_URL está configurado en Vercel (ej. Render), reenvía la petición
 * al backend real y propaga cookies en el mismo dominio de Vercel.
 */
export const proxyToBackendIfConfigured = async (req, res, apiPath) => {
  const backendBase = String(process.env.BACKEND_API_URL || '').trim().replace(/\/+$/, '');
  if (!backendBase) return false;

  const targetUrl = `${backendBase}${apiPath.startsWith('/') ? apiPath : `/${apiPath}`}`;
  const headers = { 'Content-Type': 'application/json' };
  if (req.headers?.cookie) headers.cookie = req.headers.cookie;
  if (req.headers?.authorization) headers.authorization = req.headers.authorization;

  const fetchOpts = { method: req.method, headers };
  if (!['GET', 'HEAD'].includes(req.method)) {
    fetchOpts.body = JSON.stringify(parseJsonBody(req));
  }

  try {
    const upstream = await fetch(targetUrl, fetchOpts);
    const setCookie = upstream.headers.get('set-cookie');
    if (setCookie) {
      res.setHeader('Set-Cookie', setCookie);
    }
    const text = await upstream.text();
    try {
      res.status(upstream.status).json(JSON.parse(text));
    } catch {
      res.status(upstream.status).send(text);
    }
    return true;
  } catch {
    return false;
  }
};
