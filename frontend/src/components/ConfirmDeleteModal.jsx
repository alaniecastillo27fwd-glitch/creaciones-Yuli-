import { useEffect } from 'react';

export default function ConfirmDeleteModal({
  abierto,
  titulo = '¿Confirmar eliminación permanente?',
  entidad = 'Registro',
  elemento = '',
  detalle = '',
  advertencia = 'Esta acción eliminará el elemento de forma permanente y no se puede deshacer.',
  eliminando = false,
  onCancelar,
  onConfirmar
}) {
  useEffect(() => {
    if (!abierto) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !eliminando) {
        onCancelar?.();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [abierto, eliminando, onCancelar]);

  if (!abierto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      aria-describedby="confirm-delete-description"
      onClick={() => {
        if (!eliminando) onCancelar?.();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-surface-container-lowest border-2 border-[#c5221f]/35 shadow-2xl overflow-hidden animate-[fadeIn_0.15s_ease-out]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Franja superior de alerta de seguridad */}
        <div className="bg-[#fce8e6] border-b border-[#c5221f]/20 px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#c5221f] text-white flex items-center justify-center shadow-sm flex-shrink-0">
              <span className="material-symbols-outlined text-xl">gpp_maybe</span>
            </div>
            <div>
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#c5221f]">
                Alerta de seguridad
              </span>
              <h3
                id="confirm-delete-title"
                className="text-base font-bold text-on-surface leading-tight mb-0"
              >
                {titulo}
              </h3>
            </div>
          </div>

          <button
            type="button"
            disabled={eliminando}
            onClick={onCancelar}
            aria-label="Cerrar alerta de seguridad"
            className="w-8 h-8 rounded-full hover:bg-[#c5221f]/10 text-[#c5221f] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Cuerpo de la alerta */}
        <div className="p-5 space-y-4">
          <p id="confirm-delete-description" className="text-sm text-on-surface-variant mb-0">
            Estás a punto de eliminar el siguiente elemento desde tu cuenta de{' '}
            <strong className="text-on-surface">Administradora</strong>:
          </p>

          <div className="rounded-xl bg-surface-container-low border border-outline-variant p-3.5 space-y-1">
            <span className="inline-block px-2 py-0.5 rounded-full bg-secondary-fixed text-secondary text-[11px] font-bold">
              {entidad}
            </span>
            <p className="text-sm font-bold text-on-surface mb-0 break-words">{elemento}</p>
            {detalle && (
              <p className="text-xs text-on-surface-variant mb-0 break-words">{detalle}</p>
            )}
          </div>

          <div className="rounded-xl bg-[#fce8e6]/70 border border-[#c5221f]/25 px-3.5 py-2.5 flex items-start gap-2.5">
            <span className="material-symbols-outlined text-[#c5221f] text-lg flex-shrink-0 mt-0.5">
              warning
            </span>
            <p className="text-xs font-medium text-[#8c1d18] mb-0">{advertencia}</p>
          </div>
        </div>

        {/* Acciones: Cancelar con foco seguro por defecto */}
        <div className="px-5 py-4 bg-surface-container-low/70 border-t border-outline-variant/60 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            disabled={eliminando}
            onClick={onCancelar}
            className="px-5 py-2.5 rounded-full border border-outline-variant bg-white hover:bg-surface-container text-on-surface text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancelar y conservar
          </button>

          <button
            type="button"
            disabled={eliminando}
            onClick={onConfirmar}
            className="px-5 py-2.5 rounded-full bg-[#c5221f] hover:bg-[#a31917] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-base">delete_forever</span>
            <span>{eliminando ? 'Eliminando...' : 'Sí, eliminar definitivamente'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
