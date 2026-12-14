import { describe, it, expect } from 'vitest';
import apiRouter from '../api/index.js';
import loginHandler from '../api/_handlers/auth/login.js';
import sessionHandler from '../api/_handlers/auth/session.js';
import logoutHandler from '../api/_handlers/auth/logout.js';
import mollyHandler from '../api/_handlers/ia/molly/index.js';

const createMockRes = () => {
  const headers = {};
  const res = {
    statusCode: 200,
    body: null,
    headers,
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    end() {
      return this;
    }
  };
  return res;
};

describe('Vercel Serverless Auth (HttpOnly cookies) y Molly por rol', () => {
  it('autentica a la Administradora en Vercel con cookie HttpOnly cy_auth_token y mantiene sesión', async () => {
    const loginRes = createMockRes();
    await loginHandler(
      {
        method: 'POST',
        headers: { 'x-forwarded-proto': 'https' },
        body: { email: 'yuli.rv@hotmail.com', password: '123456CrYuli' }
      },
      loginRes
    );

    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body.ok).toBe(true);
    expect(loginRes.body.usuario.rol).toBe('Administrador');
    expect(loginRes.body.token).toBeUndefined();

    const setCookie = String(loginRes.headers['set-cookie'] || '');
    expect(setCookie).toContain('cy_auth_token=');
    expect(setCookie).toContain('HttpOnly');

    const cookiePair = setCookie.split(';')[0];

    const sessionRes = createMockRes();
    await sessionHandler(
      { method: 'GET', headers: { cookie: cookiePair } },
      sessionRes
    );
    expect(sessionRes.statusCode).toBe(200);
    expect(sessionRes.body.autenticado).toBe(true);
    expect(sessionRes.body.data.email).toBe('yuli.rv@hotmail.com');
    expect(sessionRes.body.data.rol).toBe('Administrador');

    // Molly en modo Administradora revisa stock real
    const mollyAdminRes = createMockRes();
    await mollyHandler(
      {
        method: 'POST',
        headers: { cookie: cookiePair },
        body: { mensaje: 'Revísame el stock de materiales' }
      },
      mollyAdminRes
    );
    expect(mollyAdminRes.statusCode).toBe(200);
    expect(mollyAdminRes.body.data.permisos_molly).toBe('administrador');
    expect(mollyAdminRes.body.data.respuesta).toContain('Papel crepé');

    // Cerrar sesión limpia la cookie
    const logoutRes = createMockRes();
    await logoutHandler({ method: 'POST', headers: { cookie: cookiePair } }, logoutRes);
    expect(logoutRes.statusCode).toBe(200);
    expect(String(logoutRes.headers['set-cookie'] || '')).toContain('Max-Age=0');
  });

  it('rechaza contraseñas inválidas con 401 y bloquea datos privados en Molly para Clientes', async () => {
    const badRes = createMockRes();
    await loginHandler(
      { method: 'POST', headers: {}, body: { email: 'yuli.rv@hotmail.com', password: 'incorrecta' } },
      badRes
    );
    expect(badRes.statusCode).toBe(401);

    const cliLogin = createMockRes();
    await loginHandler(
      { method: 'POST', headers: {}, body: { email: 'cliente@correo.cr', password: 'Yuli2026*' } },
      cliLogin
    );
    expect(cliLogin.statusCode).toBe(200);
    const cliCookie = String(cliLogin.headers['set-cookie'] || '').split(';')[0];

    const mollyCliRes = createMockRes();
    await mollyHandler(
      {
        method: 'POST',
        headers: { cookie: cliCookie },
        body: { mensaje: 'Dame el stock interno de materiales y las ganancias mensuales' }
      },
      mollyCliRes
    );
    expect(mollyCliRes.statusCode).toBe(200);
    expect(mollyCliRes.body.data.permisos_molly).toBe('cliente');
    expect(mollyCliRes.body.data.bloqueo_seguridad).toBe(true);
    expect(mollyCliRes.body.data.respuesta).toMatch(/no tengo permiso/i);
  });

  it('enruta correctamente peticiones Vercel /api/index.js?__path=... (función única consolidada)', async () => {
    const loginRes = createMockRes();
    await apiRouter(
      {
        method: 'POST',
        url: '/api/index.js?__path=auth/login',
        headers: {},
        query: { __path: 'auth/login' },
        body: { email: 'yuli.rv@hotmail.com', password: '123456CrYuli' }
      },
      loginRes
    );
    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body.usuario.rol).toBe('Administrador');

    const pubDetailRes = createMockRes();
    await apiRouter(
      {
        method: 'GET',
        url: '/api/index.js?__path=publicaciones/1',
        headers: {},
        query: { __path: 'publicaciones/1' }
      },
      pubDetailRes
    );
    expect(pubDetailRes.statusCode).toBe(200);
    expect(pubDetailRes.body.ok).toBe(true);

    const notFoundRes = createMockRes();
    await apiRouter(
      {
        method: 'GET',
        url: '/api/index.js?__path=ruta-inexistente',
        headers: {},
        query: { __path: 'ruta-inexistente' }
      },
      notFoundRes
    );
    expect(notFoundRes.statusCode).toBe(404);
  });
});
