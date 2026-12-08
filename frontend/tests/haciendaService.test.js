import { describe, test, expect, vi, beforeEach } from 'vitest';
import {
  buscarContribuyentePorCedula,
  obtenerTipoCambioDolar
} from '../src/services/haciendaService';
import api from '../src/services/api';

vi.mock('../src/services/api', () => ({
  default: {
    get: vi.fn()
  }
}));

describe('Servicio Frontend de Hacienda (Cédula y Tipo de Cambio USD)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('buscarContribuyentePorCedula rechaza cédulas cortas sin llamar a red', async () => {
    await expect(buscarContribuyentePorCedula('1234')).rejects.toThrow(/9 a 12 dígitos/i);
    expect(api.get).not.toHaveBeenCalled();
  });

  test('buscarContribuyentePorCedula devuelve el nombre oficial obtenido desde Hacienda', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        ok: true,
        data: {
          identificacion: '2100042005',
          nombre: 'Estado-Ministerio De Hacienda',
          tipo_identificacion: 'Cédula Jurídica'
        }
      }
    });

    const res = await buscarContribuyentePorCedula('2100042005');
    expect(res.nombre).toBe('Estado-Ministerio De Hacienda');
    expect(res.tipo_identificacion).toBe('Cédula Jurídica');
  });

  test('obtenerTipoCambioDolar retorna compra y venta oficiales del dólar', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        ok: true,
        data: {
          fecha: '2026-12-07',
          compra_crc: 438.12,
          venta_crc: 445.26,
          fuente: 'Ministerio de Hacienda (CR)'
        }
      }
    });

    const tc = await obtenerTipoCambioDolar();
    expect(tc.compra_crc).toBe(438.12);
    expect(tc.venta_crc).toBe(445.26);
  });
});
