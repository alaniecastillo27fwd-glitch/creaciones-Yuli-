import { useEffect, useState } from 'react';
import { obtenerTipoCambioDolar } from '../services/haciendaService';

export default function TipoCambioBadge({ compact = false, onLoaded }) {
  const [tipoCambio, setTipoCambio] = useState(null);

  useEffect(() => {
    let activo = true;
    obtenerTipoCambioDolar().then((datos) => {
      if (!activo || !datos) return;
      setTipoCambio(datos);
      if (onLoaded) onLoaded(datos);
    });
    return () => {
      activo = false;
    };
  }, [onLoaded]);

  if (!tipoCambio) return null;

  const compraFmt = Number(tipoCambio.compra_crc).toLocaleString('es-CR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const ventaFmt = Number(tipoCambio.venta_crc).toLocaleString('es-CR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  if (compact) {
    return (
      <div
        className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container-lowest border border-outline-variant/80 text-xs text-on-surface shadow-xs"
        title={`Tipo de cambio oficial del dólar (${tipoCambio.fecha}) — ${tipoCambio.fuente}`}
      >
        <span className="material-symbols-outlined text-sm text-primary">currency_exchange</span>
        <span className="font-bold text-primary">USD Hoy:</span>
        <span>
          Compra <strong>₡{compraFmt}</strong>
        </span>
        <span className="opacity-40">•</span>
        <span>
          Venta <strong>₡{ventaFmt}</strong>
        </span>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-3 px-4 py-2.5 rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-xs text-xs">
      <div className="w-8 h-8 rounded-xl bg-primary-fixed text-primary flex items-center justify-center shrink-0">
        <span className="material-symbols-outlined text-base">currency_exchange</span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
        <span className="font-bold text-on-surface">Tipo de cambio del dólar (Hacienda CR)</span>
        <span className="text-on-surface-variant">
          Compra: <strong className="text-primary">₡{compraFmt}</strong>
        </span>
        <span className="text-on-surface-variant">
          Venta: <strong className="text-secondary">₡{ventaFmt}</strong>
        </span>
        <span className="text-[11px] text-on-surface-variant/80">({tipoCambio.fecha})</span>
      </div>
    </div>
  );
}
