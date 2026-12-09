import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Package,
  FileSpreadsheet,
  Wallet,
  ArrowRight,
} from 'lucide-react';
import { RutaApp } from '@/presentation/components/Layout';
import { useAuth } from '@/presentation/context/AuthContext';
import { useAppServices } from '@/presentation/hooks/useAppServices';

interface DashboardPageProps {
  onIrARuta: (ruta: RutaApp) => void;
}

export function DashboardPage({ onIrARuta }: DashboardPageProps) {
  const { catalogo, repos, cuentaCorriente } = useAppServices();
  const { puede } = useAuth();

  const [totalProductos, setTotalProductos] = useState(0);
  const [bajoMinimo, setBajoMinimo] = useState(0);
  const [totalCostoInventario, setTotalCostoInventario] = useState<number | null>(
    null
  );
  const [totalPresupuestos, setTotalPresupuestos] = useState(0);
  const [saldoCtaTotal, setSaldoCtaTotal] = useState(0);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    async function cargarResumen() {
      setCargando(true);
      try {
        const valorizado = await catalogo.obtenerStockValorizado.ejecutar();
        const presupuestos = await repos.presupuestoRepo.obtenerTodos();
        const clientes = await repos.clienteRepo.obtenerTodos();

        let deudaAcumulada = 0;
        for (const c of clientes) {
          if (!c.id) continue;
          const estado = await cuentaCorriente.obtenerEstadoCuenta.ejecutar(c.id);
          deudaAcumulada += Math.max(0, estado.saldoActual);
        }

        if (!activo) return;
        setTotalProductos(valorizado.filas.length);
        setBajoMinimo(valorizado.productosBajoMinimo);
        setTotalCostoInventario(
          puede('ver_costos_y_valorizado')
            ? valorizado.totalCostoInventario
            : null
        );
        setTotalPresupuestos(presupuestos.length);
        setSaldoCtaTotal(deudaAcumulada);
      } finally {
        if (activo) setCargando(false);
      }
    }

    cargarResumen();
    return () => {
      activo = false;
    };
  }, [catalogo, repos, cuentaCorriente, puede]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Panel General</h2>
          <p className="text-sm text-slate-600">
            Resumen en tiempo real de stock, presupuestos y cuenta corriente
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {puede('crear_presupuestos') && (
            <button
              type="button"
              onClick={() => onIrARuta('cotizador')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-sm"
            >
              <span>Nuevo Presupuesto</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onIrARuta('catalogo')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-semibold text-sm"
          >
            <span>Ver Catálogo</span>
          </button>
        </div>
      </div>

      {cargando ? (
        <div className="p-8 text-center text-sm text-slate-500 bg-white rounded-xl border border-slate-200">
          Cargando indicadores...
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
              <span>Productos Activos</span>
              <Package className="w-4 h-4 text-slate-700" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">
              {totalProductos}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Chapa, aluminio e insumos
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
              <span>Stock Bajo Mínimo</span>
              <AlertTriangle
                className={`w-4 h-4 ${
                  bajoMinimo > 0 ? 'text-amber-600' : 'text-emerald-600'
                }`}
              />
            </div>
            <p
              className={`text-2xl font-bold mt-2 ${
                bajoMinimo > 0 ? 'text-amber-600' : 'text-emerald-700'
              }`}
            >
              {bajoMinimo}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Ítems por debajo o en su mínimo
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
              <span>Presupuestos</span>
              <FileSpreadsheet className="w-4 h-4 text-slate-700" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">
              {totalPresupuestos}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Emitidos, borradores o aprobados
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
              <span>Saldo Cta. Cte.</span>
              <Wallet className="w-4 h-4 text-slate-700" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-2">
              ${saldoCtaTotal.toLocaleString('es-AR')}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {totalCostoInventario !== null
                ? `Stock valorizado (costo): $${totalCostoInventario.toLocaleString('es-AR')}`
                : 'Saldo deudor de clientes'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}