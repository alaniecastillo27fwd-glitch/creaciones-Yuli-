import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import FeedbackBanner from '../src/components/FeedbackBanner';
import Button from '../src/components/Button';
import PublicationDetailPage from '../src/pages/PublicationDetailPage';
import AuditorDashboardPage from '../src/pages/AuditorDashboardPage';
import RightFestiveDecorations, {
  PINATA_HITS_TO_BREAK,
  PINATA_RESPAWN_MS,
  BALLOON_RESPAWN_MS
} from '../src/components/RightFestiveDecorations';
import MollyWalkingDecoration, {
  MOLLY_FIRST_WALK_DELAY_MS,
  MOLLY_WALK_DURATION_MS,
  MOLLY_WALK_INTERVAL_MS
} from '../src/components/MollyWalkingDecoration';
import publicacionesHandler from '../api/_handlers/publicaciones.js';
import publicacionByIdHandler from '../api/_handlers/publicaciones/detail.js';
import api from '../src/services/api';

vi.mock('../src/context/LayoutContext', () => ({
  useLayout: () => ({ esBarraLateral: false })
}));

vi.mock('../src/components/Navbar', () => ({
  default: () => <nav>Navbar</nav>
}));

vi.mock('../src/components/Footer', () => ({
  default: () => <footer>Footer</footer>
}));

vi.mock('../src/components/BuntingGarland', () => ({
  default: () => <div>Banderin</div>
}));

vi.mock('../src/components/TipoCambioBadge', () => ({
  default: () => <div>TipoCambio</div>
}));

vi.mock('../src/components/AdminAgentsHub', () => ({
  default: () => <div>AdminAgentsHub</div>
}));

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    estaAutenticado: true,
    rol: 'Cliente',
    usuario: { id_usuario: 10, nombre_completo: 'Laura Jiménez' }
  })
}));

vi.mock('../src/context/WorkshopContext', () => ({
  useWorkshop: () => ({
    agregarComentario: vi.fn().mockResolvedValue(true)
  })
}));

vi.mock('../src/services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn()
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

describe('Suite Unitaria Frontend: Componentes UI, Detalle de Publicación y Panel Auditor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('FeedbackBanner retorna null sin mensaje, muestra títulos por defecto y ejecuta onClose', () => {
    const { container } = render(<FeedbackBanner mensaje="" />);
    expect(container.firstChild).toBeNull();

    const onClose = vi.fn();
    render(
      <FeedbackBanner
        tipo="exito"
        mensaje="Tu pedido personalizado fue registrado."
        onClose={onClose}
      />
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText(/Todo quedó listo/i)).toBeInTheDocument();
    expect(screen.getByText('Tu pedido personalizado fue registrado.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cerrar aviso/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('Button aplica variantes visuales, fullWidth, disabled y dispara onClick cuando está habilitado', () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <Button variant="secondary" fullWidth onClick={onClick}>
        Guardar
      </Button>
    );

    const btn = screen.getByRole('button', { name: 'Guardar' });
    expect(btn).toHaveClass('btn-secondary');
    expect(btn).toHaveStyle({ width: '100%' });
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button variant="outline" disabled onClick={onClick}>
        Guardar
      </Button>
    );
    expect(btn).toHaveClass('btn-outline');
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test('PublicationDetailPage muestra por defecto la foto REAL original, especificaciones y comentarios', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        ok: true,
        data: {
          id_publicacion: 21,
          titulo: 'Piñata Artesanal Sirena',
          categoria: 'Piñata',
          descripcion: 'Piñata artesanal elaborada a mano con escamas brillantes.',
          precio_referencia_crc: 16500,
          imagen: '/assets/creaciones/foto-real-sirena.jpg',
          imagen_portada_ia: '/assets/creaciones/portadas-ia/portada-pub-21.jpg',
          especificaciones: {
            tamano: '70 cm de alto',
            materiales: 'Cartón resistente y papel crepé turquesa',
            tiempo_elaboracion: '5 días hábiles'
          },
          comentarios: [
            {
              id_comentario: 101,
              autor: 'Carmen Solís',
              texto: 'Excelente acabado, a mi hija le encantó.'
            }
          ]
        }
      }
    });

    render(
      <MemoryRouter initialEntries={['/publicacion/21']}>
        <Routes>
          <Route path="/publicacion/:id" element={<PublicationDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    const img = await screen.findByRole('img', { name: 'Piñata Artesanal Sirena' });
    expect(img).toHaveAttribute('src', '/assets/creaciones/foto-real-sirena.jpg');
    expect(screen.getByText('Fotografía real del taller')).toBeInTheDocument();
    expect(screen.getByText('70 cm de alto')).toBeInTheDocument();
    expect(screen.getByText('Cartón resistente y papel crepé turquesa')).toBeInTheDocument();
    expect(screen.getByText('Excelente acabado, a mi hija le encantó.')).toBeInTheDocument();
  });

  test('PublicationDetailPage permite alternar entre Foto Real Original y Portada de Estudio IA', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        ok: true,
        data: {
          id_publicacion: 22,
          titulo: 'Topper Dorado',
          categoria: 'Topper',
          descripcion: 'Topper de cartulina espejo dorada.',
          precio_referencia_crc: 5000,
          imagen: '/assets/creaciones/topper-real.jpg',
          imagen_portada_ia: '/assets/creaciones/portadas-ia/portada-pub-22.jpg',
          comentarios: []
        }
      }
    });

    render(
      <MemoryRouter initialEntries={['/publicacion/22']}>
        <Routes>
          <Route path="/publicacion/:id" element={<PublicationDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    const img = await screen.findByRole('img', { name: 'Topper Dorado' });
    expect(img).toHaveAttribute('src', '/assets/creaciones/topper-real.jpg');

    fireEvent.click(screen.getByRole('button', { name: 'Portada de Estudio' }));
    expect(img).toHaveAttribute('src', '/assets/creaciones/portadas-ia/portada-pub-22.jpg');
    expect(screen.getByText('Portada con fondo de marca')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Foto Real Original' }));
    expect(img).toHaveAttribute('src', '/assets/creaciones/topper-real.jpg');
  });

  test('PublicationDetailPage muestra estado de error amigable cuando la publicación no existe', async () => {
    api.get.mockRejectedValueOnce({ response: { status: 404 } });

    render(
      <MemoryRouter initialEntries={['/publicacion/99999']}>
        <Routes>
          <Route path="/publicacion/:id" element={<PublicationDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('link', { name: /Explorar catálogo completo/i })
    ).toBeInTheDocument();
  });

  test('AuditorDashboardPage renderiza consentimientos, solicitudes ARCO con resolución y bitácora IA en modo solo lectura', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        ok: true,
        data: {
          consentimientos: [
            {
              id_consentimiento: 5,
              id_usuario: 14,
              version_politica: 'v1.0-2026',
              finalidad_tratamiento: 'Gestión de pedidos',
              aceptado: true,
              ip_hash_auditoria: 'abcdef1234567890abcdef'
            }
          ],
          solicitudes_eliminacion: [
            {
              id_solicitud: 11,
              id_usuario: 14,
              estado_solicitud: 'completada_anonimizada',
              motivo_solicitud: 'Derecho al olvido',
              resolucion_observacion: 'Anonimizado; conservado Art. 109 CNPT',
              fecha_resolucion: '2026-12-09T18:00:00.000Z'
            }
          ],
          bitacora_agentes_ia: [
            {
              id_bitacora: 30,
              nombre_agente: 'molly',
              accion_realizada: 'consulta_catalogo',
              estado_ejecucion: 'exito',
              created_at: '2026-12-09T19:00:00.000Z'
            }
          ]
        }
      }
    });

    render(
      <MemoryRouter>
        <AuditorDashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Modo Estrictamente de Solo Lectura/i)).toBeInTheDocument();
    expect(screen.getByText('Gestión de pedidos')).toBeInTheDocument();
    expect(screen.getByText('Anonimizado; conservado Art. 109 CNPT')).toBeInTheDocument();
    expect(
      screen.getByText(/Registro de Actividad del Sistema \(1 eventos\)/i)
    ).toBeInTheDocument();
  });

  test('AuditorDashboardPage muestra FeedbackBanner de error si falla /auth/audit', async () => {
    api.get.mockRejectedValueOnce({
      response: { data: { mensaje: 'Acceso de auditoría denegado temporalmente.' } }
    });

    render(
      <MemoryRouter>
        <AuditorDashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Acceso de auditoría denegado temporalmente.')).toBeInTheDocument();
    });
  });

  test('Vercel Serverless GET /api/publicaciones y /api/publicaciones/[id] retornan catálogo, detalle 200 y 404 para ID inexistente', async () => {
    const listRes = createMockRes();
    await publicacionesHandler({ method: 'GET', headers: {} }, listRes);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.ok).toBe(true);
    expect(Array.isArray(listRes.body.data)).toBe(true);
    expect(listRes.body.data.length).toBeGreaterThan(0);

    const firstId = listRes.body.data[0].id_publicacion || listRes.body.data[0].id;
    const detailRes = createMockRes();
    await publicacionByIdHandler({ method: 'GET', headers: {}, query: { id: String(firstId) } }, detailRes);
    expect(detailRes.statusCode).toBe(200);
    expect(detailRes.body.ok).toBe(true);

    const notFoundRes = createMockRes();
    await publicacionByIdHandler({ method: 'GET', headers: {}, query: { id: '999999' } }, notFoundRes);
    expect(notFoundRes.statusCode).toBe(404);
  });

  test('RightFestiveDecorations rompe la piñata al quinto click con confeti y la vuelve a mostrar tras unos segundos', () => {
    vi.useFakeTimers();
    render(<RightFestiveDecorations />);

    const getPinataBtn = () => screen.getByRole('button', { name: /Golpear piñata artesanal/i });

    for (let i = 1; i < PINATA_HITS_TO_BREAK; i += 1) {
      fireEvent.click(getPinataBtn());
      expect(screen.queryByTestId('explosion-pinata')).not.toBeInTheDocument();
      expect(screen.queryByTestId('pinata-hits-badge')).not.toBeInTheDocument();
    }

    // 5.º click: se rompe la piñata y aparece la explosión de confeti
    fireEvent.click(getPinataBtn());
    expect(screen.getByTestId('explosion-pinata')).toBeInTheDocument();
    expect(screen.getByText('Se rompió!')).toBeInTheDocument();

    // Tras PINATA_RESPAWN_MS vuelve a aparecer intacta
    act(() => {
      vi.advanceTimersByTime(PINATA_RESPAWN_MS);
    });
    expect(screen.queryByTestId('explosion-pinata')).not.toBeInTheDocument();
  });

  test('RightFestiveDecorations explota cada globo al click y los vuelve a aparecer tras unos segundos', () => {
    vi.useFakeTimers();
    render(<RightFestiveDecorations />);

    const globoFucsia = screen.getByRole('button', { name: /Explotar globo fucsia/i });
    const globoTurquesa = screen.getByRole('button', { name: /Explotar globo turquesa/i });

    fireEvent.click(globoFucsia);
    expect(screen.queryByRole('button', { name: /Explotar globo fucsia/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Explotar globo turquesa/i })).toBeInTheDocument();
    expect(screen.getAllByTestId('explosion-globo')).toHaveLength(1);

    fireEvent.click(globoTurquesa);
    expect(screen.getAllByTestId('explosion-globo')).toHaveLength(2);

    // Tras BALLOON_RESPAWN_MS ambos globos vuelven a aparecer
    act(() => {
      vi.advanceTimersByTime(BALLOON_RESPAWN_MS);
    });
    expect(screen.queryByTestId('explosion-globo')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Explotar globo fucsia/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Explotar globo turquesa/i })).toBeInTheDocument();
  });

  test('MollyWalkingDecoration aparece caminando periódicamente por abajo alternando dirección y saluda al click', () => {
    vi.useFakeTimers();
    render(<MollyWalkingDecoration />);

    // Al inicio no aparece de golpe para no molestar la vista
    expect(screen.queryByTestId('molly-walker')).not.toBeInTheDocument();

    // Aparece en el primer paseo de izquierda a derecha
    act(() => {
      vi.advanceTimersByTime(MOLLY_FIRST_WALK_DELAY_MS);
    });
    expect(screen.getByTestId('molly-walker')).toHaveAttribute('data-direction', 'ltr');

    // Al hacer click salta y saluda
    fireEvent.click(screen.getByRole('button', { name: /Saludar a Molly caminando/i }));
    expect(screen.getByTestId('molly-walk-greeting')).toHaveTextContent('Guau!');

    // Desaparece al terminar de cruzar la pantalla
    act(() => {
      vi.advanceTimersByTime(MOLLY_WALK_DURATION_MS);
    });
    expect(screen.queryByTestId('molly-walker')).not.toBeInTheDocument();

    // Tras la pausa vuelve a salir caminando en sentido contrario (rtl)
    act(() => {
      vi.advanceTimersByTime(MOLLY_WALK_INTERVAL_MS);
    });
    expect(screen.getByTestId('molly-walker')).toHaveAttribute('data-direction', 'rtl');
  });
});
