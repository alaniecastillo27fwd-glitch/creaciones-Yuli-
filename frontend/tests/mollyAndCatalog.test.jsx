import { describe, test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import MollyPoodleAvatar from '../src/components/MollyPoodleAvatar';
import ProductCard from '../src/components/ProductCard';
import { generarRespuestaRespaldoMolly } from '../src/utils/mollyRespuestas';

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

  test('ProductCard muestra precio en colones, equivalente en USD con tipo de cambio y dispara onCotizar', () => {
    const onCotizar = vi.fn();
    const producto = {
      id_producto: 1,
      id_categoria: 1,
      nombre: 'Piñata Cola de Sirena (50 cm)',
      descripcion: 'Piñata artesanal en foam escarchado.',
      precio_base_crc: 14500,
      tiempo_elaboracion_dias: 5,
      imagen_url: '/assets/creaciones/pinata-cola-sirena-50cm.jpg',
      personalizable: true,
      categoria: { id_categoria: 1, nombre: 'Piñatas' }
    };

    render(
      <ProductCard producto={producto} tipoCambioVenta={445.26} onCotizar={onCotizar} />
    );

    expect(screen.getByText('Piñata Cola de Sirena (50 cm)')).toBeInTheDocument();
    expect(screen.getByText(/14[\s.,]500/)).toBeInTheDocument();
    expect(screen.getByText(/\$32\.57 USD/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Pedir a Medida/i }));
    expect(onCotizar).toHaveBeenCalledWith(producto);
  });
});
