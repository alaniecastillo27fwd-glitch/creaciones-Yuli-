import { jest, describe, test, expect } from '@jest/globals';
import {
  validateNumericId,
  validateRegister,
  validateProfileUpdate,
  validateProducto,
  validateProductoUpdate,
  validatePedido,
  validateEstadoPedido,
  validateInsumo
} from '../middlewares/validators.js';
import { securityHeaders, createRateLimiter } from '../middlewares/security.js';

const createMockRes = () => {
  const headers = {};
  const res = {
    statusCode: 200,
    body: null,
    headers
  };
  res.setHeader = jest.fn((k, v) => {
    headers[k] = v;
  });
  res.status = jest.fn((code) => {
    res.statusCode = code;
    return res;
  });
  res.json = jest.fn((data) => {
    res.body = data;
    return res;
  });
  return res;
};

describe('Suite Unitaria Backend: Validadores de Negocio y Seguridad HTTP', () => {
  test('validateNumericId rechaza IDs inválidos con HTTP 400 y permite enteros positivos', () => {
    const middleware = validateNumericId('id');

    for (const badId of ['abc', '0', '-5', '12.5', '999999999999']) {
      const res = createMockRes();
      const next = jest.fn();
      middleware({ params: { id: badId } }, res, next);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(next).not.toHaveBeenCalled();
    }

    const resOk = createMockRes();
    const nextOk = jest.fn();
    middleware({ params: { id: '42' } }, resOk, nextOk);
    expect(nextOk).toHaveBeenCalledTimes(1);
    expect(resOk.status).not.toHaveBeenCalled();
  });

  test('validateRegister exige consentimiento informado Ley N.º 8968 y contraseña segura', () => {
    const resFail = createMockRes();
    const nextFail = jest.fn();
    validateRegister(
      {
        body: {
          nombre_completo: 'Al',
          email: 'correo-invalido',
          password: 'debil',
          acepta_terminos: false,
          acepta_privacidad: false
        }
      },
      resFail,
      nextFail
    );
    expect(resFail.status).toHaveBeenCalledWith(400);
    expect(resFail.body.errores.length).toBeGreaterThanOrEqual(4);
    expect(nextFail).not.toHaveBeenCalled();

    const resOk = createMockRes();
    const nextOk = jest.fn();
    validateRegister(
      {
        body: {
          nombre_completo: 'Valeria Rojas',
          email: 'valeria@correo.cr',
          password: 'Password2026',
          acepta_terminos: true,
          acepta_privacidad: true
        }
      },
      resOk,
      nextOk
    );
    expect(nextOk).toHaveBeenCalledTimes(1);
  });

  test('validateProfileUpdate exige password_actual al cambiar contraseña y valida complejidad', () => {
    const resFail = createMockRes();
    const nextFail = jest.fn();
    validateProfileUpdate(
      {
        body: {
          nombre_completo: 'Valeria Rojas',
          nueva_password: 'corta'
        }
      },
      resFail,
      nextFail
    );
    expect(resFail.status).toHaveBeenCalledWith(400);
    expect(resFail.body.errores).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/contraseña actual/i),
        expect.stringMatching(/mínimo 8 caracteres/i)
      ])
    );

    const resOk = createMockRes();
    const nextOk = jest.fn();
    validateProfileUpdate(
      {
        body: {
          nombre_completo: 'Valeria Rojas Castro',
          telefono: '88776655',
          password_actual: 'Vieja2025',
          nueva_password: 'NuevaClave2026'
        }
      },
      resOk,
      nextOk
    );
    expect(nextOk).toHaveBeenCalledTimes(1);
  });

  test('validateProducto y validateProductoUpdate validan precios no negativos y longitudes mínimas', () => {
    const resBadCreate = createMockRes();
    validateProducto(
      {
        body: {
          id_categoria: 0,
          nombre: 'Pi',
          descripcion: 'ABC',
          precio_base_crc: -100,
          tiempo_elaboracion_dias: -1
        }
      },
      resBadCreate,
      jest.fn()
    );
    expect(resBadCreate.status).toHaveBeenCalledWith(400);
    expect(resBadCreate.body.errores).toHaveLength(5);

    const nextGoodUpdate = jest.fn();
    validateProductoUpdate(
      {
        body: {
          nombre: 'Piñata Temática 3D',
          precio_base_crc: 18500,
          tiempo_elaboracion_dias: 5
        }
      },
      createMockRes(),
      nextGoodUpdate
    );
    expect(nextGoodUpdate).toHaveBeenCalledTimes(1);
  });

  test('validatePedido aplica regla de adelanto mínimo del 50%, fecha válida y método de pago permitido', () => {
    const resBad = createMockRes();
    validatePedido(
      {
        body: {
          tematica: 'Fiesta',
          fecha_deseada: 'fecha-mala',
          metodo_pago: 'criptomoneda',
          porcentaje_adelanto: 25
        }
      },
      resBad,
      jest.fn()
    );
    expect(resBad.status).toHaveBeenCalledWith(400);
    expect(resBad.body.errores).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/fecha/i),
        expect.stringMatching(/Método de pago inválido/i),
        expect.stringMatching(/50 y 100/i)
      ])
    );

    const nextOk = jest.fn();
    validatePedido(
      {
        body: {
          especificaciones_personalizadas: 'Piñata 3D de dinosaurio en verde y dorado de 70 cm',
          fecha_deseada: '2026-12-28',
          metodo_pago: 'sinpe_movil',
          porcentaje_adelanto: 50,
          detalles: [{ id_producto: 1, cantidad: 2 }]
        }
      },
      createMockRes(),
      nextOk
    );
    expect(nextOk).toHaveBeenCalledTimes(1);
  });

  test('validateEstadoPedido acepta solo estados válidos del taller y montos no negativos', () => {
    const resBadEstado = createMockRes();
    validateEstadoPedido({ body: { estado_pedido: 'inventado' } }, resBadEstado, jest.fn());
    expect(resBadEstado.status).toHaveBeenCalledWith(400);

    const resBadMonto = createMockRes();
    validateEstadoPedido(
      { body: { estado_pedido: 'en_produccion', monto_estimado_crc: -500 } },
      resBadMonto,
      jest.fn()
    );
    expect(resBadMonto.status).toHaveBeenCalledWith(400);

    const nextOk = jest.fn();
    validateEstadoPedido(
      { body: { estado_pedido: 'en_produccion', monto_estimado_crc: 17500 } },
      createMockRes(),
      nextOk
    );
    expect(nextOk).toHaveBeenCalledTimes(1);
  });

  test('validateInsumo rechaza stock o costo negativo y aprueba insumos válidos del inventario', () => {
    const resBad = createMockRes();
    validateInsumo(
      {
        body: {
          id_proveedor: 1,
          nombre_insumo: 'A',
          unidad_medida: '',
          stock_actual: -2,
          costo_unitario_crc: -50
        }
      },
      resBad,
      jest.fn()
    );
    expect(resBad.status).toHaveBeenCalledWith(400);
    expect(resBad.body.errores.length).toBeGreaterThanOrEqual(4);

    const nextOk = jest.fn();
    validateInsumo(
      {
        body: {
          id_proveedor: 2,
          nombre_insumo: 'Papel crepé italiano fucsia',
          unidad_medida: 'pliego',
          stock_actual: 30,
          stock_minimo: 10,
          costo_unitario_crc: 350
        }
      },
      createMockRes(),
      nextOk
    );
    expect(nextOk).toHaveBeenCalledTimes(1);
  });

  test('securityHeaders aplica cabeceras de endurecimiento y createRateLimiter bloquea excesos con HTTP 429', () => {
    const resHeaders = createMockRes();
    const nextHeaders = jest.fn();
    securityHeaders({}, resHeaders, nextHeaders);

    expect(resHeaders.headers['X-Content-Type-Options']).toBe('nosniff');
    expect(resHeaders.headers['X-Frame-Options']).toBe('DENY');
    expect(resHeaders.headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(nextHeaders).toHaveBeenCalledTimes(1);

    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const limiter = createRateLimiter({ windowMs: 60000, max: 2 });
      const reqIp = { ip: '192.168.1.50' };

      const n1 = jest.fn();
      const n2 = jest.fn();
      const n3 = jest.fn();
      const res3 = createMockRes();

      limiter(reqIp, createMockRes(), n1);
      limiter(reqIp, createMockRes(), n2);
      limiter(reqIp, res3, n3);

      expect(n1).toHaveBeenCalledTimes(1);
      expect(n2).toHaveBeenCalledTimes(1);
      expect(n3).not.toHaveBeenCalled();
      expect(res3.status).toHaveBeenCalledWith(429);
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });
});
