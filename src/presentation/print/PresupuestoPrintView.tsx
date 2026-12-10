import { X, Printer } from 'lucide-react';
import { Presupuesto } from '@/domain/entities/presupuesto';

interface PresupuestoPrintViewProps {
  presupuesto: Presupuesto | null;
  onCerrar: () => void;
}

export function PresupuestoPrintView({
  presupuesto,
  onCerrar,
}: PresupuestoPrintViewProps) {
  if (!presupuesto) return null;

  const handleImprimir = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 overflow-y-auto p-4 flex justify-center items-start print-container">
      <div className="bg-white text-slate-900 w-full max-w-4xl rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-4 print-sheet">
        {/* Barra superior oculta al imprimir */}
        <div className="flex items-center justify-between px-6 py-3 bg-slate-100 border-b border-slate-200 no-print">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Vista Imprimible · Presupuesto {presupuesto.numero}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleImprimir}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / Guardar PDF</span>
            </button>
            <button
              type="button"
              onClick={onCerrar}
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200"
              aria-label="Cerrar comprobante"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Comprobante (sin imagenThumb de producto) */}
        <div className="p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-300 pb-5">
            <div className="flex items-center gap-4">
              <img
                src="/logo-negocio.png"
                alt="Logo del negocio"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
                className="w-16 h-16 object-contain rounded border border-slate-200 p-1"
              />
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  PRESUPUESTO DE ABERTURAS
                </h2>
                <p className="text-xs text-slate-500">
                  Chapa y Aluminio · Comprobante No Fiscal
                </p>
              </div>
            </div>

            <div className="text-sm sm:text-right space-y-1">
              <p className="font-bold text-base">N° {presupuesto.numero}</p>
              <p className="text-xs text-slate-600">
                Emisión: {presupuesto.fechaEmision.slice(0, 10)}
              </p>
              <p className="text-xs text-slate-600">
                Validez: {presupuesto.validezDias} días (Vence:{' '}
                {presupuesto.fechaVencimiento.slice(0, 10)})
              </p>
              <p className="text-xs font-semibold uppercase text-slate-700">
                Estado: {presupuesto.estado}
              </p>
            </div>
          </div>

          {/* Datos del cliente y condiciones */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-lg border border-slate-200">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">
                Cliente
              </p>
              <p className="font-semibold text-slate-900">
                {presupuesto.clienteNombre}
              </p>
            </div>
            <div className="space-y-1 text-xs sm:text-right">
              <p>
                <strong>Condiciones de pago:</strong> {presupuesto.condicionesPago}
              </p>
              <p>
                <strong>Plazo de entrega:</strong> {presupuesto.plazoEntrega}
              </p>
            </div>
          </div>

          {/* Detalle de ítems */}
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-slate-800 text-xs uppercase text-slate-700">
                <th className="py-2 pr-2">Código</th>
                <th className="py-2 px-2">Descripción</th>
                <th className="py-2 px-2 text-center">Medidas</th>
                <th className="py-2 px-2 text-right">Cant.</th>
                <th className="py-2 px-2 text-right">Precio Lista</th>
                <th className="py-2 pl-2 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {presupuesto.items.map((item, idx) => (
                <tr key={`${item.productoId}-${idx}`}>
                  <td className="py-2.5 pr-2 font-mono text-xs">
                    {item.codigoPropio}
                  </td>
                  <td className="py-2.5 px-2">
                    <span className="font-medium">{item.descripcion}</span>
                    <span className="block text-[11px] text-slate-500">
                      Unidad: {item.tipoVenta}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-center text-xs">
                    {item.ancho && item.alto
                      ? `${item.ancho}m × ${item.alto}m`
                      : '—'}
                  </td>
                  <td className="py-2.5 px-2 text-right">{item.cantidad}</td>
                  <td className="py-2.5 px-2 text-right">
                    ${item.precioListaUnitario.toLocaleString('es-AR')}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-semibold">
                    ${item.subtotalLinea.toLocaleString('es-AR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totales */}
          <div className="flex flex-col sm:flex-row justify-between gap-6 pt-4 border-t border-slate-300">
            <div className="text-xs text-slate-600 max-w-md space-y-1">
              {presupuesto.observaciones && (
                <p>
                  <strong>Observaciones:</strong> {presupuesto.observaciones}
                </p>
              )}
              <p className="text-slate-400">
                Pasada la fecha de vencimiento, los precios están sujetos a
                recálculo según lista vigente.
              </p>
            </div>

            <div className="w-full sm:w-72 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-700">
                <span>Subtotal de lista:</span>
                <span>${presupuesto.subtotalLista.toLocaleString('es-AR')}</span>
              </div>

              {presupuesto.descuentosAplicados.map((desc, i) => (
                <div
                  key={`${desc.nombre}-${i}`}
                  className="flex justify-between text-emerald-700 text-xs"
                >
                  <span>
                    Descuento {desc.nombre} ({desc.porcentaje}%):
                  </span>
                  <span>-${desc.montoDescontado.toLocaleString('es-AR')}</span>
                </div>
              ))}

              <div className="flex justify-between text-slate-700">
                <span>Impuestos / IVA:</span>
                <span>${presupuesto.impuestosMonto.toLocaleString('es-AR')}</span>
              </div>

              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-800">
                <span>TOTAL FINAL:</span>
                <span>${presupuesto.totalFinal.toLocaleString('es-AR')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}