import React, { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { TipoRespaldo } from '@/application/respaldos/exportarDatosExcelCsv';
import { FormatoArchivoExportacion } from '@/infrastructure/io/excelCsvAdapter';
import { useAuth } from '@/presentation/context/AuthContext';
import { useAppServices } from '@/presentation/hooks/useAppServices';

export function RespaldosPage() {
  const { respaldos } = useAppServices();
  const { puede } = useAuth();

  const [formato, setFormato] = useState<FormatoArchivoExportacion>('xlsx');
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);

  const handleExportar = async (tipo: TipoRespaldo) => {
    setError(null);
    setMensaje(null);
    setProcesando(true);
    try {
      const cantidad = await respaldos.exportar.ejecutar(
        tipo,
        formato,
        puede('ver_costos_y_valorizado')
      );
      setMensaje(
        `Exportación de "${tipo}" completada (${cantidad} filas en .${formato}).`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo exportar el respaldo.'
      );
    } finally {
      setProcesando(false);
    }
  };

  const handleImportarCatalogo = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setError(null);
    setMensaje(null);
    setProcesando(true);
    try {
      const res = await respaldos.importarCatalogo.ejecutar(
        archivo,
        puede('ver_costos_y_valorizado')
      );
      setMensaje(
        `Catálogo importado (${res.totalProcesados} filas): ${res.creados} nuevos, ${res.actualizados} actualizados.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo importar el archivo.'
      );
    } finally {
      setProcesando(false);
      e.target.value = '';
    }
  };

  const botonesExportacion: { tipo: TipoRespaldo; titulo: string; desc: string }[] = [
    {
      tipo: 'productos',
      titulo: 'Catálogo y Stock',
      desc: 'Códigos propios, precios, stock y mínimos (sin fotos para mantener liviano)',
    },
    {
      tipo: 'clientes',
      titulo: 'Clientes',
      desc: 'Datos de contacto, lista asignada y saldo actual de cuenta corriente',
    },
    {
      tipo: 'presupuestos',
      titulo: 'Presupuestos',
      desc: 'Historial de presupuestos emitidos, vencimientos y totales',
    },
    {
      tipo: 'cuenta_corriente',
      titulo: 'Movimientos Cta. Cte.',
      desc: 'Cargos por venta, anticipos y pagos de cuotas registrados',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Respaldos y Actualización CSV / Excel
        </h2>
        <p className="text-sm text-slate-600">
          Copias de seguridad locales en un clic y actualización de catálogo desde planilla (ej. Drive)
        </p>
      </div>

      {mensaje && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {mensaje}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* Exportación */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-800">
              Exportar Respaldos
            </h3>
            <p className="text-xs text-slate-500">
              Guardá los archivos en una carpeta local o en Google Drive al cerrar la jornada
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600">
              Formato:
            </label>
            <select
              value={formato}
              onChange={(e) =>
                setFormato(e.target.value as FormatoArchivoExportacion)
              }
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="xlsx">Excel (.xlsx)</option>
              <option value="csv">CSV (.csv)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {botonesExportacion.map((item) => (
            <div
              key={item.tipo}
              className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-4"
            >
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  {item.titulo}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
              </div>

              <button
                type="button"
                disabled={procesando}
                onClick={() => handleExportar(item.tipo)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>Exportar</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Importación de catálogo */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h3 className="text-base font-bold text-slate-800">
          Importar / Actualizar Catálogo desde Excel o CSV
        </h3>
        <p className="text-xs text-slate-600">
          Actualiza precios, descripciones o agrega productos nuevos a partir de{' '}
          <code className="bg-slate-100 px-1 py-0.5 rounded">codigoPropio</code> y{' '}
          <code className="bg-slate-100 px-1 py-0.5 rounded">nombre</code>, sin borrar presupuestos ni movimientos de cuenta corriente.
        </p>

        <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold cursor-pointer">
          <Upload className="w-4 h-4" />
          <span>
            {procesando ? 'Procesando archivo...' : 'Seleccionar Archivo (.xlsx / .csv)'}
          </span>
          <input
            type="file"
            accept=".xlsx,.csv"
            disabled={procesando}
            onChange={handleImportarCatalogo}
            className="hidden"
          />
        </label>
      </div>
    </div>
  );
}