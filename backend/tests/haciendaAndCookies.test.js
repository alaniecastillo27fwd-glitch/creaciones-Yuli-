import { jest, describe, test, expect, beforeEach, afterEach } from '@jest/globals';
import {
  AUTH_COOKIE_NAME,
  parseCookies,
  getAuthCookieOptions,
  setAuthCookie,
  clearAuthCookie
} from '../utils/authCookies.js';

const mockUpsert = jest.fn().mockResolvedValue([{}, true]);
const mockFindOne = jest.fn().mockResolvedValue(null);

await jest.unstable_mockModule('../models/index.js', () => ({
  HistorialTipoCambio: {
    upsert: mockUpsert,
    findOne: mockFindOne
  }
}));

const {
  consultarContribuyente,
  obtenerTipoCambioDolar
} = await import('../controllers/haciendaController.js');

const createMockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.cookie = jest.fn().mockReturnValue(res);
  res.clearCookie = jest.fn().mockReturnValue(res);
  return res;
};

describe('Suite de Cookies HttpOnly y APIs del Ministerio de Hacienda CR', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    mockUpsert.mockClear();
    mockFindOne.mockClear();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('parseCookies extrae correctamente cy_auth_token desde el encabezado Cookie', () => {
    const parsed = parseCookies(`tema=oscuro; ${AUTH_COOKIE_NAME}=jwt.prueba.123; otro=ok`);
    expect(parsed[AUTH_COOKIE_NAME]).toBe('jwt.prueba.123');
    expect(parsed.tema).toBe('oscuro');
  });

  test('setAuthCookie y clearAuthCookie configuran siempre HttpOnly y protecciones SameSite/Secure', () => {
    const res = createMockRes();
    const reqHttp = { secure: false, headers: {} };
    const reqHttps = { secure: true, headers: { 'x-forwarded-proto': 'https' } };

    setAuthCookie(res, reqHttp, 'token_seguro');
    expect(res.cookie).toHaveBeenCalledWith(
      AUTH_COOKIE_NAME,
      'token_seguro',
      expect.objectContaining({ httpOnly: true, path: '/' })
    );

    const httpsOpts = getAuthCookieOptions(reqHttps);
    expect(httpsOpts.httpOnly).toBe(true);
    expect(httpsOpts.secure).toBe(true);
    expect(httpsOpts.sameSite).toBe('none');

    clearAuthCookie(res, reqHttp);
    expect(res.clearCookie).toHaveBeenCalledWith(
      AUTH_COOKIE_NAME,
      expect.objectContaining({ httpOnly: true, path: '/' })
    );
  });

  test('consultarContribuyente rechaza cédulas con menos de 9 dígitos (HTTP 400)', async () => {
    const req = { params: {}, query: { identificacion: '12345' } };
    const res = createMockRes();
    const next = jest.fn();

    await consultarContribuyente(req, res, next);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ ok: false }));
  });

  test('consultarContribuyente devuelve el nombre capitalizado desde Hacienda', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        nombre: 'ESTADO-MINISTERIO DE HACIENDA',
        tipoIdentificacion: '02',
        situacion: { estado: 'Inscrito' }
      })
    });

    const req = { params: { identificacion: '2100042005' }, query: {} };
    const res = createMockRes();
    const next = jest.fn();

    await consultarContribuyente(req, res, next);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        data: expect.objectContaining({
          identificacion: '2100042005',
          nombre: 'Estado-Ministerio De Hacienda',
          tipo_identificacion: 'Cédula Jurídica'
        })
      })
    );
  });

  test('obtenerTipoCambioDolar consulta compra/venta de Hacienda y registra en historial_tipo_cambio', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        compra: { fecha: '2026-12-07', valor: 438.12 },
        venta: { fecha: '2026-12-07', valor: 445.26 }
      })
    });

    const req = {};
    const res = createMockRes();
    const next = jest.fn();

    await obtenerTipoCambioDolar(req, res, next);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        data: expect.objectContaining({
          fecha: '2026-12-07',
          compra_crc: 438.12,
          venta_crc: 445.26
        })
      })
    );
    expect(mockUpsert).toHaveBeenCalled();
  });
});
