import { jest, describe, test, expect, beforeEach } from '@jest/globals';
import bcrypt from 'bcrypt';
import sharp from 'sharp';
import {
  refinarYAuditarRecorteIA,
  componerPortadaEstudioDesdeBuffers,
  PALETAS_MARCA,
  STUDIO_WIDTH,
  STUDIO_HEIGHT
} from '../services/studioImageService.js';

const mockTransaction = {
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined)
};

const mockUsuarioFindByPk = jest.fn();
const mockSolicitudCreate = jest.fn();
const mockSolicitudFindAll = jest.fn();
const mockConsentimientoUpdate = jest.fn().mockResolvedValue([1]);
const mockComentarioUpdate = jest.fn().mockResolvedValue([2]);
const mockMollyDestroy = jest.fn().mockResolvedValue(5);
const mockPedidoCount = jest.fn().mockResolvedValue(1);
const mockCotizacionCount = jest.fn().mockResolvedValue(2);
const mockPublicacionFindOne = jest.fn();
const mockPublicacionCreate = jest.fn();

await jest.unstable_mockModule('../models/index.js', () => ({
  sequelize: {
    transaction: jest.fn().mockResolvedValue(mockTransaction)
  },
  Usuario: {
    findByPk: mockUsuarioFindByPk,
    findOne: jest.fn()
  },
  Rol: {},
  UsuarioRol: {},
  ConsentimientoLegal: {
    update: mockConsentimientoUpdate,
    findAll: jest.fn().mockResolvedValue([
      {
        id_consentimiento: 1,
        version_politica: 'v1.0-2026',
        finalidad_tratamiento: 'Gestión de cuenta y privacidad',
        aceptado: true
      }
    ])
  },
  SolicitudEliminacion: {
    create: mockSolicitudCreate,
    findAll: mockSolicitudFindAll
  },
  BitacoraAgenteIA: {
    findAll: jest.fn().mockResolvedValue([])
  },
  ComentarioPublicacion: {
    update: mockComentarioUpdate,
    findAll: jest.fn().mockResolvedValue([])
  },
  MensajeChatMolly: {
    destroy: mockMollyDestroy
  },
  Pedido: {
    count: mockPedidoCount,
    findAll: jest.fn().mockResolvedValue([])
  },
  Cotizacion: {
    count: mockCotizacionCount,
    findAll: jest.fn().mockResolvedValue([])
  },
  Publicacion: {
    findOne: mockPublicacionFindOne,
    create: mockPublicacionCreate,
    findAll: jest.fn().mockResolvedValue([]),
    findByPk: jest.fn()
  }
}));

const { requestAccountDeletion, exportMyPersonalData } = await import(
  '../controllers/authController.js'
);
const { obtenerPublicacionPorId, crearPublicacion } = await import(
  '../controllers/publicacionController.js'
);

const createMockRes = () => {
  const res = {
    cookiesCleared: [],
    statusCode: 200,
    body: null
  };
  res.status = jest.fn((code) => {
    res.statusCode = code;
    return res;
  });
  res.json = jest.fn((data) => {
    res.body = data;
    return res;
  });
  res.clearCookie = jest.fn((name) => {
    res.cookiesCleared.push(name);
    return res;
  });
  return res;
};

describe('Suite Unitaria Backend: Gobernanza de Datos (Ley N.º 8968) y Publicaciones', () => {
  let clienteHash;

  beforeEach(async () => {
    jest.clearAllMocks();
    clienteHash = await bcrypt.hash('ClaveSegura2026!', 4);
  });

  test('requestAccountDeletion rechaza con HTTP 400 (IDENTIDAD_NO_VERIFICADA) si el correo de confirmación no coincide', async () => {
    mockUsuarioFindByPk.mockResolvedValue({
      id_usuario: 12,
      nombre_completo: 'María Rodríguez',
      email: 'maria@correo.cr',
      password_hash: clienteHash,
      activo: true,
      roles: [{ nombre: 'Cliente' }]
    });

    const req = {
      usuario: { id_usuario: 12, rol: 'Cliente' },
      body: {
        email_confirmacion: 'otro@correo.cr',
        password_actual: 'ClaveSegura2026!',
        confirmacion_identidad: 'ELIMINAR MI CUENTA'
      }
    };
    const res = createMockRes();
    const next = jest.fn();

    await requestAccountDeletion(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.body.codigo).toBe('IDENTIDAD_NO_VERIFICADA');
    expect(mockTransaction.rollback).toHaveBeenCalledTimes(1);
    expect(mockSolicitudCreate).not.toHaveBeenCalled();
  });

  test('requestAccountDeletion rechaza con HTTP 400 (CONFIRMACION_FRASE_INVALIDA) si la frase no es ELIMINAR MI CUENTA', async () => {
    mockUsuarioFindByPk.mockResolvedValue({
      id_usuario: 12,
      nombre_completo: 'María Rodríguez',
      email: 'maria@correo.cr',
      password_hash: clienteHash,
      activo: true,
      roles: [{ nombre: 'Cliente' }]
    });

    const req = {
      usuario: { id_usuario: 12, rol: 'Cliente' },
      body: {
        email_confirmacion: 'maria@correo.cr',
        password_actual: 'ClaveSegura2026!',
        confirmacion_identidad: 'BORRAR CUENTA'
      }
    };
    const res = createMockRes();

    await requestAccountDeletion(req, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.body.codigo).toBe('CONFIRMACION_FRASE_INVALIDA');
    expect(mockTransaction.rollback).toHaveBeenCalledTimes(1);
  });

  test('requestAccountDeletion rechaza con HTTP 400 (PASSWORD_ACTUAL_INCORRECTA) si la contraseña actual falla', async () => {
    mockUsuarioFindByPk.mockResolvedValue({
      id_usuario: 12,
      nombre_completo: 'María Rodríguez',
      email: 'maria@correo.cr',
      password_hash: clienteHash,
      activo: true,
      roles: [{ nombre: 'Cliente' }]
    });

    const req = {
      usuario: { id_usuario: 12, rol: 'Cliente' },
      body: {
        email_confirmacion: 'maria@correo.cr',
        password_actual: 'ClaveIncorrecta999',
        confirmacion_identidad: 'ELIMINAR MI CUENTA'
      }
    };
    const res = createMockRes();

    await requestAccountDeletion(req, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.body.codigo).toBe('PASSWORD_ACTUAL_INCORRECTA');
    expect(mockTransaction.rollback).toHaveBeenCalledTimes(1);
  });

  test('requestAccountDeletion anonimiza cuenta Cliente, conserva solo obligaciones legales (Art. 109 CNPT) y emite notificación ARCO', async () => {
    const updateUsuarioMock = jest.fn().mockResolvedValue(true);
    mockUsuarioFindByPk.mockResolvedValue({
      id_usuario: 25,
      nombre_completo: 'Carlos Vargas',
      email: 'carlos@correo.cr',
      password_hash: clienteHash,
      activo: true,
      roles: [{ nombre: 'Cliente' }],
      update: updateUsuarioMock
    });

    mockSolicitudCreate.mockResolvedValue({
      id_solicitud: 77,
      id_usuario: 25,
      estado_solicitud: 'completada_anonimizada'
    });

    const req = {
      usuario: { id_usuario: 25, rol: 'Cliente' },
      headers: {},
      body: {
        email_confirmacion: 'carlos@correo.cr',
        password_actual: 'ClaveSegura2026!',
        confirmacion_identidad: 'ELIMINAR MI CUENTA',
        motivo_solicitud: 'Ejercicio de derecho de supresión Ley 8968'
      }
    };
    const res = createMockRes();

    await requestAccountDeletion(req, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.cuenta_cerrada).toBe(true);
    expect(mockMollyDestroy).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id_usuario: 25 } })
    );
    expect(mockComentarioUpdate).toHaveBeenCalledWith(
      { autor: 'Usuario Anonimizado', id_usuario: null },
      expect.objectContaining({ where: { id_usuario: 25 } })
    );
    expect(mockConsentimientoUpdate).toHaveBeenCalledWith(
      { aceptado: false },
      expect.objectContaining({ where: { id_usuario: 25 } })
    );
    expect(updateUsuarioMock).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre_completo: 'Usuario Anonimizado #25',
        telefono: null,
        activo: false
      }),
      expect.anything()
    );
    expect(mockTransaction.commit).toHaveBeenCalledTimes(1);
    expect(res.cookiesCleared).toContain('cy_auth_token');
    expect(res.body.notificacion.radicado).toBe('ARCO-77');
    expect(res.body.notificacion.datos_conservados_por_ley).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          motivo_legal: expect.stringMatching(/Art\. 109/i)
        }),
        expect.objectContaining({
          motivo_legal: expect.stringMatching(/PRODHAB/i)
        })
      ])
    );
  });

  test('requestAccountDeletion protege la cuenta única Administrador registrando estado en_revision sin cerrarla', async () => {
    const updateAdminMock = jest.fn();
    mockUsuarioFindByPk.mockResolvedValue({
      id_usuario: 1,
      nombre_completo: 'Yuli Ruiz',
      email: 'yuli.rv@hotmail.com',
      password_hash: clienteHash,
      activo: true,
      roles: [{ nombre: 'Administrador' }],
      update: updateAdminMock
    });

    mockSolicitudCreate.mockResolvedValue({
      id_solicitud: 88,
      id_usuario: 1,
      estado_solicitud: 'en_revision'
    });

    const req = {
      usuario: { id_usuario: 1, rol: 'Administrador' },
      body: {
        email_confirmacion: 'yuli.rv@hotmail.com',
        password_actual: 'ClaveSegura2026!',
        confirmacion_identidad: 'ELIMINAR MI CUENTA',
        motivo_solicitud: 'Prueba de protección administrativa'
      }
    };
    const res = createMockRes();

    await requestAccountDeletion(req, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.body.cuenta_cerrada).toBe(false);
    expect(res.body.notificacion.estado).toBe('en_revision');
    expect(res.body.notificacion.radicado).toBe('ARCO-88');
    expect(updateAdminMock).not.toHaveBeenCalled();
    expect(mockTransaction.commit).toHaveBeenCalledTimes(1);
  });

  test('obtenerPublicacionPorId devuelve HTTP 200 con la publicación y HTTP 404 cuando no existe', async () => {
    const pubSimulada = {
      id_publicacion: 15,
      titulo: 'Piñata Número 4 La Casa de Muñecas de Gabby',
      imagen: '/assets/creaciones/real.jpg',
      imagen_portada_ia: '/assets/creaciones/portadas-ia/portada-pub-15.jpg',
      especificaciones: { tamano: '70 cm', materiales: 'Cartón y papel crepé' },
      comentarios: [{ id_comentario: 1, autor: 'Ana', texto: 'Quedó preciosa' }]
    };

    mockPublicacionFindOne.mockResolvedValueOnce(pubSimulada);
    const resOk = createMockRes();
    await obtenerPublicacionPorId({ params: { id: '15' } }, resOk, jest.fn());
    expect(resOk.status).toHaveBeenCalledWith(200);
    expect(resOk.body.data.titulo).toContain('Gabby');
    expect(resOk.body.data.comentarios).toHaveLength(1);

    mockPublicacionFindOne.mockResolvedValueOnce(null);
    const res404 = createMockRes();
    await obtenerPublicacionPorId({ params: { id: '9999' } }, res404, jest.fn());
    expect(res404.status).toHaveBeenCalledWith(404);
    expect(res404.body.ok).toBe(false);
  });

  test('crearPublicacion rechaza con HTTP 400 cuando faltan título válido o descripción mínima', async () => {
    const req = {
      usuario: { id_usuario: 1 },
      body: { titulo: 'Pi', descripcion: 'Cort' }
    };
    const res = createMockRes();

    await crearPublicacion(req, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.body.ok).toBe(false);
    expect(mockPublicacionCreate).not.toHaveBeenCalled();
  });

  test('crearPublicacion normaliza especificaciones e imagen_portada_ia y responde HTTP 201', async () => {
    mockPublicacionCreate.mockImplementation(async (payload) => ({
      ...payload,
      id_publicacion: 155,
      toJSON() {
        return { ...payload, id_publicacion: 155 };
      }
    }));

    const req = {
      usuario: { id_usuario: 1 },
      body: {
        titulo: '  Maqueta Sistema Solar 3D  ',
        categoria: 'Maqueta',
        precio_referencia_crc: 18500,
        descripcion: '  Maqueta escolar detallada con planetas pintados a mano.  ',
        imagen: '/assets/creaciones/maqueta-real.jpg',
        imagen_portada_ia: '/assets/creaciones/portadas-ia/portada-pub-155.jpg',
        especificaciones: {
          tamano: '  60 x 40 cm  ',
          materiales: '  Cartón presentación 3mm y foam moldeado  ',
          tiempo_elaboracion: '  5 días hábiles  ',
          personalizacion: '  Rotulación según grado escolar  ',
          incluye: '  Base reforzada y etiquetas  ',
          campo_no_permitido: 'debe ser ignorado'
        }
      }
    };
    const res = createMockRes();

    await crearPublicacion(req, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.titulo).toBe('Maqueta Sistema Solar 3D');
    expect(res.body.data.imagen_portada_ia).toBe(
      '/assets/creaciones/portadas-ia/portada-pub-155.jpg'
    );
    expect(res.body.data.especificaciones).toEqual({
      tamano: '60 x 40 cm',
      materiales: 'Cartón presentación 3mm y foam moldeado',
      tiempo_elaboracion: '5 días hábiles',
      personalizacion: 'Rotulación según grado escolar',
      incluye: 'Base reforzada y etiquetas'
    });
    expect(res.body.data.especificaciones.campo_no_permitido).toBeUndefined();
  });

  test('exportMyPersonalData devuelve datos portables del titular (Art. 7 Ley 8968) sin exponer password_hash', async () => {
    mockUsuarioFindByPk.mockResolvedValue({
      id_usuario: 14,
      nombre_completo: 'Sofía Méndez',
      email: 'sofia@correo.cr',
      telefono: '88112233',
      activo: true,
      created_at: '2026-12-01T10:00:00.000Z',
      updated_at: '2026-12-09T10:00:00.000Z',
      roles: [{ nombre: 'Cliente' }]
    });
    mockSolicitudFindAll.mockResolvedValue([]);

    const req = { usuario: { id_usuario: 14, rol: 'Cliente' } };
    const res = createMockRes();

    await exportMyPersonalData(req, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.data.perfil.email).toBe('sofia@correo.cr');
    expect(res.body.data.perfil.password_hash).toBeUndefined();
    expect(res.body.data.consentimientos_informados).toHaveLength(1);
    expect(res.body.data.politica_conservacion.respaldos_comerciales_tributarios).toMatch(
      /Art\. 109/i
    );
  });

  test('refinarYAuditarRecorteIA aprueba recortes limpios centrados y genera portada 1200x900 auditada', async () => {
    const w = 120;
    const h = 120;
    const raw = Buffer.alloc(w * h * 4, 0);
    // Objeto sólido limpio centrado (60x60)
    for (let y = 30; y < 90; y++) {
      for (let x = 30; x < 90; x++) {
        const idx = (y * w + x) * 4;
        raw[idx] = 220;
        raw[idx + 1] = 40;
        raw[idx + 2] = 130;
        raw[idx + 3] = 255;
      }
    }
    const cutoutClean = await sharp(raw, { raw: { width: w, height: h, channels: 4 } })
      .png()
      .toBuffer();
    const origRaw = Buffer.alloc(w * h * 3);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx3 = (y * w + x) * 3;
        const esObjeto = x >= 30 && x < 90 && y >= 30 && y < 90;
        origRaw[idx3] = esObjeto ? 220 : 230;
        origRaw[idx3 + 1] = esObjeto ? 40 : 222;
        origRaw[idx3 + 2] = esObjeto ? 130 : 212;
      }
    }
    const originalRgb = await sharp(origRaw, { raw: { width: w, height: h, channels: 3 } })
      .png()
      .toBuffer();

    const res = await refinarYAuditarRecorteIA(cutoutClean, originalRgb);
    expect(res.auditoria.recorte_aprobado).toBe(true);
    expect(res.auditoria.puntaje_calidad).toBeGreaterThanOrEqual(80);

    const comp = await componerPortadaEstudioDesdeBuffers({
      inputBuffer: originalRgb,
      cutoutBuffer: cutoutClean,
      paletaCfg: PALETAS_MARCA.turquesa_marca
    });
    expect(comp.metodo).toBe('segmentacion_neuronal_auditada');
    expect(comp.dimensiones).toEqual({ width: STUDIO_WIDTH, height: STUDIO_HEIGHT });
  });

  test('refinarYAuditarRecorteIA rechaza recortes con centro borrado/niebla y rescata con encuadre_estudio_premium', async () => {
    const w = 120;
    const h = 120;
    const rawBroken = Buffer.alloc(w * h * 4, 0);
    // Simula un recorte roto: centro vacío y niebla semitransparente en esquinas
    for (let y = 5; y < 25; y++) {
      for (let x = 5; x < 25; x++) {
        const idx = (y * w + x) * 4;
        rawBroken[idx] = 200;
        rawBroken[idx + 1] = 200;
        rawBroken[idx + 2] = 200;
        rawBroken[idx + 3] = 95;
      }
    }
    const cutoutBroken = await sharp(rawBroken, { raw: { width: w, height: h, channels: 4 } })
      .png()
      .toBuffer();
    const originalRgb = await sharp({
      create: { width: w, height: h, channels: 3, background: { r: 245, g: 240, b: 235 } }
    })
      .png()
      .toBuffer();

    const res = await refinarYAuditarRecorteIA(cutoutBroken, originalRgb);
    expect(res.auditoria.recorte_aprobado).toBe(false);
    expect(res.auditoria.motivos_rechazo.length).toBeGreaterThan(0);

    const comp = await componerPortadaEstudioDesdeBuffers({
      inputBuffer: originalRgb,
      cutoutBuffer: cutoutBroken,
      paletaCfg: PALETAS_MARCA.crema_dorado
    });
    expect(comp.metodo).toBe('encuadre_estudio_premium');
    expect(comp.dimensiones).toEqual({ width: STUDIO_WIDTH, height: STUDIO_HEIGHT });
  });
});
