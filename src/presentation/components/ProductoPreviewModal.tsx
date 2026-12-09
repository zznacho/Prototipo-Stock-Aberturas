import { X, ImageOff } from 'lucide-react';
import { Producto } from '@/domain/entities/producto';

interface ProductoPreviewModalProps {
  producto: Producto | null;
  onCerrar: () => void;
}

export function ProductoPreviewModal({
  producto,
  onCerrar,
}: ProductoPreviewModalProps) {
  if (!producto) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 no-print">
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {producto.codigoPropio} · {producto.material}
            </span>
            <h3 className="text-base font-bold text-slate-800">{producto.nombre}</h3>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Cerrar vista previa"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="w-full h-64 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden">
            {producto.imagenThumb ? (
              <img
                src={producto.imagenThumb}
                alt={producto.nombre}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center text-slate-400 gap-2">
                <ImageOff className="w-8 h-8" />
                <span className="text-xs">Sin foto de referencia cargada</span>
              </div>
            )}
          </div>

          {producto.atributosBase && (
            <p className="text-sm text-slate-600">
              <strong className="text-slate-800">Características:</strong>{' '}
              {producto.atributosBase}
            </p>
          )}

          <div className="flex items-center justify-between text-sm pt-2 border-t border-slate-100">
            <span className="text-slate-500">
              Unidad de venta: <strong className="text-slate-700">{producto.tipoVenta}</strong>
            </span>
            <span className="text-base font-bold text-slate-900">
              Base: ${producto.precioBase.toLocaleString('es-AR')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}