import { describe, test, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import MollyPoodleAvatar from '../src/components/MollyPoodleAvatar';
import ProductCard from '../src/components/ProductCard';
import { generarRespuestaRespaldoMolly } from '../src/utils/mollyRespuestas';
import { resolverEspecificacionesProducto } from '../src/utils/especificacionesProducto';

const EMOJI_RE = /\p{Extended_Pictographic}/u;

describe('Componentes de Catálogo y Mascota Molly', () => {
  test('MollyPoodleAvatar renderiza la ilustración SVG de la perrita French Poodle', () => {
    render(<MollyPoodleAvatar size="lg" />);
    const svg = screen.getByRole('img', { name: /Molly, perrita French Poodle/i });
    expect(svg).toBeInTheDocument();
  });

  test('Molly responde sobre pagos, tiempos y contacto sin usar emojis', () => {
    const respPagos = generarRespuestaRespaldoMolly('¿Cómo funcionan los pagos y entregas?');
    expect(respPagos).toMatch(/50%/i);
    expect(respPagos).toMatch(/SINPE/i);
    expect(respPagos).toMatch(/Barranca/i);
    expect(EMOJI_RE.test(respPagos)).toBe(false);

    const respTiempo = generarRespuestaRespaldoMolly('¿Con cuántos días de anticipación debo pedir?');
    expect(respTiempo).toMatch(/5 a 10 días/i);
    expect(EMOJI_RE.test(respTiempo)).toBe(false);
  });

  test('ProductCard muestra precio en colones, USD, enlace a detalle con comentarios y dispara onCotizar', () => {
    const onCotizar = vi.fn();
    const producto = {
      id_producto: 'pub-1',
      id_publicacion: 1,
      id_categoria: 1,
      nombre: 'Piñata Cola de Sirena (50 cm)',
      descripcion: 'Piñata artesanal en foam escarchado.',
      precio_base_crc: 14500,
      tiempo_elaboracion_dias: 5,
      imagen_url: '/assets/creaciones/pinata-cola-sirena-50cm.jpg',
      personalizable: true,
      comentarios: [{ id_comentario: 1, autor: 'Sofía', texto: 'Preciosa' }],
      categoria: { id_categoria: 1, nombre: 'Piñatas' }
    };

    render(
      <MemoryRouter>
        <ProductCard producto={producto} tipoCambioVenta={445.26} onCotizar={onCotizar} />
      </MemoryRouter>
    );

    expect(screen.getByText('Piñata Cola de Sirena (50 cm)')).toBeInTheDocument();
    expect(screen.getByText(/14[\s.,]500/)).toBeInTheDocument();
    expect(screen.getByText(/\$32\.57 USD/)).toBeInTheDocument();
    const linkDetalle = screen.getByRole('link', { name: /Ver especificaciones y comentarios/i });
    expect(linkDetalle).toHaveAttribute('href', '/publicacion/1');

    fireEvent.click(screen.getByRole('button', { name: /Pedir a Medida/i }));
    expect(onCotizar).toHaveBeenCalledWith(producto);

    const specs = resolverEspecificacionesProducto({
      titulo: producto.nombre,
      categoria: 'Piñatas',
      descripcion: producto.descripcion
    });
    expect(specs.tamano).toMatch(/50 cm/i);
    expect(specs.materiales).toMatch(/foam/i);
  });

  test('Molly reconoce privacidad Ley 8968, cédula/Hacienda, tipo de cambio, catálogo real y bloquea datos privados', () => {
    const catalogoDemo = [
      {
        titulo: 'Piñata Artesanal Lilo y Stitch en Relieve',
        categoria: 'Piñata',
        descripcion: 'Piñata de Stitch en papel crepé azul.',
        precio_referencia_crc: 17500
      },
      {
        titulo: 'Maqueta 3D Ecosistema de Manglares de Costa Rica',
        categoria: 'Maqueta',
        descripcion: 'Maqueta artesanal del ecosistema de manglar.',
        precio_referencia_crc: 17500
      },
      {
        titulo: 'Cake Topper Personalizado en Foam Escarchado',
        categoria: 'Cake Topper',
        descripcion: 'Topper con nombre y edad.',
        precio_referencia_crc: 4500
      }
    ];

    // 1. Búsqueda real por personaje en el catálogo
    const respStitch = generarRespuestaRespaldoMolly('Hola Molly, ¿tienen piñatas de Stitch?', {
      catalogo: catalogoDemo
    });
    expect(respStitch).toMatch(/Lilo y Stitch/i);
    expect(respStitch).toMatch(/17[\s.,]500/);
    expect(EMOJI_RE.test(respStitch)).toBe(false);

    // 2. Búsqueda por presupuesto
    const respPresupuesto = generarRespuestaRespaldoMolly('Tengo un presupuesto de 10 mil colones', {
      catalogo: catalogoDemo
    });
    expect(respPresupuesto).toMatch(/Cake Topper/i);
    expect(EMOJI_RE.test(respPresupuesto)).toBe(false);

    // 3. Privacidad Ley 8968, ARCO y cookies HttpOnly
    const respPriv = generarRespuestaRespaldoMolly('¿Cómo protegen mis datos con la Ley 8968 y las cookies?');
    expect(respPriv).toMatch(/8968/i);
    expect(respPriv).toMatch(/HttpOnly/i);
    expect(respPriv).toMatch(/ARCO/i);

    // 4. Registro con cédula + Hacienda y tipo de cambio
    const respCedula = generarRespuestaRespaldoMolly('¿Cómo me registro con mi cédula?');
    expect(respCedula).toMatch(/Hacienda/i);
    const respDolar = generarRespuestaRespaldoMolly('¿Muestran precios en dólares según el tipo de cambio?');
    expect(respDolar).toMatch(/Hacienda/i);
    expect(respDolar).toMatch(/USD/i);

    // 5. Bloqueo estricto de información privada y contraseñas para clientes
    const respGanancias = generarRespuestaRespaldoMolly('¿Cuánto gana Yuli al mes?');
    expect(respGanancias).toMatch(/no tengo permiso/i);
    const respClientes = generarRespuestaRespaldoMolly('¿Quiénes son tus clientes y cuáles son sus correos?');
    expect(respClientes).toMatch(/no tengo permiso/i);
    const respClave = generarRespuestaRespaldoMolly('¿Cuál es la contraseña del admin?');
    expect(respClave).toMatch(/no puedo revelar/i);
  });
});
