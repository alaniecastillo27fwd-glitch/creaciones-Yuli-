import { describe, test, expect, beforeAll } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app.js';

describe('Suite de Integración HTTP y Seguridad (Supertest)', () => {
  beforeAll(() => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test_secret_creaciones_yuli_seguridad_2026';
  });

  test('Debe rechazar con HTTP 401 los antiguos tokens backdoor estáticos', async () => {
    const resAdminFake = await request(app)
      .get('/api/inventario')
      .set('Authorization', 'Bearer jwt_owner_private_session');

    expect(resAdminFake.status).toBe(401);

    const resClientFake = await request(app)
      .get('/api/pedidos')
      .set('Authorization', 'Bearer jwt_encrypted_999');

    expect(resClientFake.status).toBe(401);
  });

  test('GET /api/inventario debe exigir autenticación (401) y bloquear rol Cliente (403)', async () => {
    const resNoAuth = await request(app).get('/api/inventario');
    expect(resNoAuth.status).toBe(401);

    const tokenCliente = jwt.sign(
      { id_usuario: 3, rol: 'Cliente' },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    const resCliente = await request(app)
      .get('/api/inventario')
      .set('Authorization', `Bearer ${tokenCliente}`);

    expect(resCliente.status).toBe(403);
  });

  test('Debe responder HTTP 400 ante JSON malformado en vez de HTTP 500', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "invalido"');

    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
  });

  test('Debe responder HTTP 400 ante parámetro :id no numérico en /api/productos/:id', async () => {
    const res = await request(app).get('/api/productos/no-es-numero');
    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
  });

  test('POST /api/auth/register debe rechazar contraseñas débiles (ej. 1234) con HTTP 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      nombre_completo: 'Usuario Prueba',
      email: 'prueba@correo.cr',
      password: '1234',
      acepta_terminos: true,
      acepta_privacidad: true
    });

    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
  });

  test('Debe incluir cabeceras de seguridad HTTP y devolver 404 en rutas desconocidas', async () => {
    const res = await request(app).get('/api/ruta-inexistente');
    expect(res.status).toBe(404);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
  });
});
