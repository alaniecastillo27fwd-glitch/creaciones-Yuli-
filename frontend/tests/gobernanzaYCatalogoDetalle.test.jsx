import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { resolverEspecificacionesProducto } from '../src/utils/especificacionesProducto';
import ProductCard from '../src/components/ProductCard';
import ProfileDeleteAccountPage from '../src/pages/ProfileDeleteAccountPage';
import CookiePrivacyBanner from '../src/components/CookiePrivacyBanner';
import loginHandler from '../api/_handlers/auth/login.js';
import deleteRequestHandler from '../api/_handlers/auth/delete-request.js';
import myDataHandler from '../api/_handlers/auth/my-data.js';

const mockSolicitarEliminacion = vi.fn();
const mockRefrescarPerfil = vi.fn();
const mockActualizarPerfil = vi.fn();
const mockLogout = vi.fn();

vi.mock('../src/components/Navbar', () => ({
  default: () => <nav>Navbar</nav>
}));

vi.mock('../src/components/Footer', () => ({
  default: () => <footer>Footer</footer>
}));

vi.mock('../src/components/BuntingGarland', () => ({
  default: () => <div>Banderin</div>
}));

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    usuario: {
      id_usuario: 14,
      nombre_completo: 'Sofía Méndez',
      email: 'sofia@correo.cr',
      telefono: '88112233'
    },
    rol: 'Cliente',
    refrescarPerfil: mockRefrescarPerfil,
    actualizarPerfil: mockActualizarPerfil,
    solicitarEliminacionCuenta: mockSolicitarEliminacion,
    logout: mockLogout
  })
}));

vi.mock('../src/services/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: { ok: true, data: [] } })
  }
}));

const createMockRes = () => {
  const headers = {};
  return {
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
};

describe('Suite Unitaria Frontend: Especificaciones, Portada IA y Gobernanza ARCO (Ley N.º 8968)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRefrescarPerfil.mockResolvedValue({
      id_usuario: 14,
      nombre_completo: 'Sofía Méndez',
      email: 'sofia@correo.cr',
      telefono: '88112233'
    });
  });

  test('resolverEspecificacionesProducto prioriza las especificaciones explícitas definidas por la Administradora', () => {
    const res = resolverEspecificacionesProducto({
      titulo: 'Piñata Temática Personalizada',
      categoria: 'Piñata',
      descripcion: 'Elaborada a mano.',
      especificaciones: {
        tamano: '85 cm de alto',
        materiales: 'Cartón doble refuerzo y papel crepé dorado',
        tiempo_elaboracion: '6 días hábiles',
        personalizacion: 'Nombre en relieve 3D',
        incluye: 'Palo decorado y cinta para colgar'
      }
    });

    expect(res.tamano).toBe('85 cm de alto');
    expect(res.materiales).toBe('Cartón doble refuerzo y papel crepé dorado');
    expect(res.tiempo_elaboracion).toBe('6 días hábiles');
    expect(res.personalizacion).toBe('Nombre en relieve 3D');
    expect(res.incluye).toBe('Palo decorado y cinta para colgar');
  });

  test('resolverEspecificacionesProducto extrae medidas del texto (75 cm) e infiere materiales y palo decorado', () => {
    const res = resolverEspecificacionesProducto({
      titulo: 'Piñata 3D Dinosaurio de 75 cm con Palo',
      categoria: 'Piñata',
      descripcion: 'Hecha con foam escarchado y detalles en cartulina metalizada.'
    });

    expect(res.tamano).toContain('75 cm');
    expect(res.materiales).toMatch(/Cartón resistente y papel crepé italiano/i);
    expect(res.materiales).toMatch(/Foam \/ foami escarchado/i);
    expect(res.incluye).toMatch(/palo decorado a juego/i);
  });

  test('resolverEspecificacionesProducto infiere especificaciones de maquetas y respeta tiempo_elaboracion_dias', () => {
    const res = resolverEspecificacionesProducto({
      titulo: 'Maqueta del Volcán Arenal',
      categoria: 'Maquetas escolares/universitarias',
      descripcion: 'Proyecto educativo escolar.',
      tiempo_elaboracion_dias: 7
    });

    expect(res.tamano).toMatch(/40 x 50 cm/i);
    expect(res.materiales).toMatch(/Cartón presentación 3mm/i);
    expect(res.tiempo_elaboracion).toBe('7 días hábiles aproximadamente');
  });

  test('ProductCard muestra imagen_portada_ia como portada principal, enlace a /publicacion/:id y conversión a USD', () => {
    const producto = {
      id_producto: 42,
      id_publicacion: 42,
      id_categoria: 1,
      nombre: 'Piñata Número 4 Gabby',
      descripcion: 'Piñata artesanal hecha a mano con técnica de escamas.',
      precio_base_crc: 20000,
      tiempo_elaboracion_dias: 5,
      imagen_url: '/assets/creaciones/real-gabby.jpg',
      imagen_portada_ia: '/assets/creaciones/portadas-ia/portada-pub-42.jpg',
      categoria: { nombre: 'Piñatas' },
      comentarios: [{ id_comentario: 1, autor: 'Laura', texto: 'Muy linda' }]
    };

    render(
      <MemoryRouter>
        <ProductCard producto={producto} tipoCambioVenta={500} onCotizar={vi.fn()} />
      </MemoryRouter>
    );

    const img = screen.getByRole('img', { name: 'Piñata Número 4 Gabby' });
    expect(img).toHaveAttribute('src', '/assets/creaciones/portadas-ia/portada-pub-42.jpg');
    expect(screen.getByText('Portada Estudio')).toBeInTheDocument();
    expect(screen.getByText(/\$40\.00 USD/i)).toBeInTheDocument();

    const linkDetalle = screen.getByRole('link', {
      name: /Ver especificaciones y comentarios \(1\)/i
    });
    expect(linkDetalle).toHaveAttribute('href', '/publicacion/42');
  });

  test('ProductCard usa imagen_url real como respaldo cuando imagen_portada_ia no está presente', () => {
    const producto = {
      id_producto: 19,
      id_publicacion: 19,
      id_categoria: 2,
      nombre: 'Cake Topper Dorado',
      descripcion: 'Topper personalizado en cartulina espejo.',
      precio_base_crc: 4500,
      imagen_url: '/assets/creaciones/cake-toppers-foam.jpg',
      imagen_portada_ia: null
    };

    render(
      <MemoryRouter>
        <ProductCard producto={producto} onCotizar={vi.fn()} />
      </MemoryRouter>
    );

    const img = screen.getByRole('img', { name: 'Cake Topper Dorado' });
    expect(img).toHaveAttribute('src', '/assets/creaciones/cake-toppers-foam.jpg');
    expect(screen.queryByText('Portada Estudio')).not.toBeInTheDocument();
  });

  test('ProfileDeleteAccountPage deshabilita el envío hasta completar triple confirmación y alerta si el correo no coincide', async () => {
    render(
      <MemoryRouter>
        <ProfileDeleteAccountPage />
      </MemoryRouter>
    );

    const submitBtn = screen.getByRole('button', {
      name: /Confirmar identidad y eliminar\/anonimizar mi cuenta/i
    });
    expect(submitBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Confirma el correo electrónico de tu cuenta/i), {
      target: { value: 'otro@correo.cr' }
    });
    fireEvent.change(screen.getByLabelText(/Reconfirma tu contraseña actual/i), {
      target: { value: 'Clave2026!' }
    });
    fireEvent.change(screen.getByPlaceholderText('ELIMINAR MI CUENTA'), {
      target: { value: 'ELIMINAR MI CUENTA' }
    });
    fireEvent.click(screen.getByRole('checkbox'));

    expect(submitBtn).not.toBeDisabled();
    fireEvent.click(submitBtn);

    expect(await screen.findByText(/Confirmación de identidad requerida/i)).toBeInTheDocument();
    expect(mockSolicitarEliminacion).not.toHaveBeenCalled();
  });

  test('ProfileDeleteAccountPage procesa la eliminación ARCO válida y muestra la Notificación Oficial con radicado y conservación legal', async () => {
    mockSolicitarEliminacion.mockResolvedValueOnce({
      ok: true,
      cuenta_cerrada: true,
      mensaje: 'Solicitud completada.',
      data: { id_solicitud: 99, estado_solicitud: 'completada_anonimizada' },
      notificacion: {
        radicado: 'ARCO-99',
        estado: 'completada_anonimizada',
        correo_notificado: 'sofia@correo.cr',
        fecha_notificacion: '2026-12-09T20:00:00.000Z',
        asunto: 'Confirmación de eliminación y anonimización (ARCO-99)',
        resumen: 'Tu cuenta fue anonimizada irreversiblemente conforme a la Ley N.º 8968.',
        datos_eliminados: ['Correo electrónico, teléfono y credenciales de acceso'],
        datos_anonimizados: ['Perfil reemplazado por Usuario Anonimizado #14'],
        datos_conservados_por_ley: [
          {
            dato: 'Constancia ARCO y registros contables sin PII',
            motivo_legal: 'Art. 109 CNPT Costa Rica (5 años) y Ley N.º 8968 (PRODHAB).'
          }
        ]
      }
    });

    render(
      <MemoryRouter>
        <ProfileDeleteAccountPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Confirma el correo electrónico de tu cuenta/i), {
      target: { value: 'sofia@correo.cr' }
    });
    fireEvent.change(screen.getByLabelText(/Reconfirma tu contraseña actual/i), {
      target: { value: 'Clave2026!' }
    });
    fireEvent.change(screen.getByPlaceholderText('ELIMINAR MI CUENTA'), {
      target: { value: 'ELIMINAR MI CUENTA' }
    });
    fireEvent.click(screen.getByRole('checkbox'));

    fireEvent.click(
      screen.getByRole('button', {
        name: /Confirmar identidad y eliminar\/anonimizar mi cuenta/i
      })
    );

    await waitFor(() => {
      expect(mockSolicitarEliminacion).toHaveBeenCalledWith({
        email_confirmacion: 'sofia@correo.cr',
        password_actual: 'Clave2026!',
        confirmacion_identidad: 'ELIMINAR MI CUENTA',
        motivo_solicitud: ''
      });
    });

    expect(
      await screen.findByText(/Notificación Oficial de Resolución — ARCO-99/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Radicado ARCO-99/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Conservado únicamente por obligación legal \(motivo explicado\)/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Art\. 109 CNPT Costa Rica/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Descargar comprobante \(\.txt\)/i })
    ).toBeInTheDocument();
  });

  test('Vercel Serverless POST /api/auth/delete-request valida identidad y procesa eliminación ARCO limpiando la cookie HttpOnly', async () => {
    const loginRes = createMockRes();
    await loginHandler(
      {
        method: 'POST',
        headers: {},
        body: { email: 'cliente@correo.cr', password: 'Yuli2026*' }
      },
      loginRes
    );
    expect(loginRes.statusCode).toBe(200);
    const cookiePair = String(loginRes.headers['set-cookie'] || '').split(';')[0];

    const badRes = createMockRes();
    await deleteRequestHandler(
      {
        method: 'POST',
        headers: { cookie: cookiePair },
        body: {
          email_confirmacion: 'equivocado@correo.cr',
          password_actual: 'Yuli2026*',
          confirmacion_identidad: 'ELIMINAR MI CUENTA'
        }
      },
      badRes
    );
    expect(badRes.statusCode).toBe(400);
    expect(badRes.body.codigo).toBe('IDENTIDAD_NO_VERIFICADA');

    const okRes = createMockRes();
    await deleteRequestHandler(
      {
        method: 'POST',
        headers: { cookie: cookiePair },
        body: {
          email_confirmacion: 'cliente@correo.cr',
          password_actual: 'Yuli2026*',
          confirmacion_identidad: 'ELIMINAR MI CUENTA',
          motivo_solicitud: 'Prueba unitaria Ley 8968'
        }
      },
      okRes
    );
    expect(okRes.statusCode).toBe(201);
    expect(okRes.body.cuenta_cerrada).toBe(true);
    expect(okRes.body.notificacion.estado).toBe('completada_anonimizada');
    expect(String(okRes.headers['set-cookie'] || '')).toContain('Max-Age=0');
  });

  test('CookiePrivacyBanner muestra aviso de cookies técnicas HttpOnly y se oculta al aceptar guardando cookie de preferencia', () => {
    document.cookie = 'cy_privacy_notice=; Path=/; Max-Age=0';

    render(
      <MemoryRouter>
        <CookiePrivacyBanner />
      </MemoryRouter>
    );

    expect(screen.getByText(/Privacidad y Cookies Técnicas \(Ley N\.º 8968 CR\)/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Política de Privacidad/i })).toHaveAttribute(
      'href',
      '/privacidad'
    );

    fireEvent.click(screen.getByRole('button', { name: /Entendido/i }));
    expect(
      screen.queryByText(/Privacidad y Cookies Técnicas \(Ley N\.º 8968 CR\)/i)
    ).not.toBeInTheDocument();
    expect(document.cookie).toContain('cy_privacy_notice=accepted');
  });

  test('Vercel Serverless GET /api/auth/my-data exige sesión (401) y exporta los datos portables del titular autenticado (200)', async () => {
    const anonRes = createMockRes();
    await myDataHandler({ method: 'GET', headers: {} }, anonRes);
    expect(anonRes.statusCode).toBe(401);

    const loginRes = createMockRes();
    await loginHandler(
      {
        method: 'POST',
        headers: {},
        body: { email: 'cliente@correo.cr', password: 'Yuli2026*' }
      },
      loginRes
    );
    const cookiePair = String(loginRes.headers['set-cookie'] || '').split(';')[0];

    const dataRes = createMockRes();
    await myDataHandler({ method: 'GET', headers: { cookie: cookiePair } }, dataRes);
    expect(dataRes.statusCode).toBe(200);
    expect(dataRes.body.ok).toBe(true);
    expect(dataRes.body.data.perfil.email).toBe('cliente@correo.cr');
    expect(dataRes.body.data.politica_conservacion.respaldos_comerciales_tributarios).toMatch(
      /Art\. 109/i
    );
  });
});
