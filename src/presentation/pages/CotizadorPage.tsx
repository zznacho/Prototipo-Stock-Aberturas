import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Trash2,
  Printer,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import { Cliente } from '@/domain/entities/cliente';
import { ListaPrecio, ReglaDescuento } from '@/domain/entities/precio';
import { Presupuesto } from '@/domain/entities/presupuesto';
import { Producto } from '@/domain/entities/producto';
import {
  calcularItemPresupuesto,
  estaPresupuestoVencido,
} from '@/domain/rules/cotizador.rules';
import {
  calcularDescuentosSobreTotal,
  ModoCombinacionDescuento,
} from '@/domain/rules/descuentos.rules';
import { redondearMoneda } from '@/domain/value-objects/dinero';
import { useAuth } from '@/presentation/context/AuthContext';
import { useAppServices } from '@/presentation/hooks/useAppServices';
import { PresupuestoPrintView } from '@/presentation/print/PresupuestoPrintView';

interface BorradorLinea {
  key: string;
  productoId: number;
  cantidad: number;
  anchoMetros?: number;
  altoMetros?: number;
  descripcionPersonalizada?: string;
}

export function CotizadorPage() {
  const { presupuestos, repos } = useAppServices();
  const { usuarioActual } = useAuth();

  const [productos, setProductos] = useState<Producto[]>([]);
  const [listas, setListas] = useState<ListaPrecio[]>([]);
  const [reglas, setReglas] = useState<ReglaDescuento[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [historial, setHistorial] = useState<Presupuesto[]>([]);

  const [clienteId, setClienteId] = useState<number | ''>('');
  const [clienteOcasional, setClienteOcasional] = useState('Consumidor Final');
  const [listaPrecioId, setListaPrecioId] = useState<number>(0);
  const [validezDias, setValidezDias] = useState('15');
  const [condicionesPago, setCondicionesPago] = useState('Contado / Efectivo');
  const [plazoEntrega, setPlazoEntrega] = useState('7 a 10 días hábiles');
  const [impuestosMonto, setImpuestosMonto] = useState('0');
  const [observaciones, setObservaciones] = useState('');
  const [modoDescuento, setModoDescuento] =
    useState<ModoCombinacionDescuento>('cascada');
  const [reglasSeleccionadas, setReglasSeleccionadas] = useState<number[]>([]);

  const [lineas, setLineas] = useState<BorradorLinea[]>([]);
  const [productoSeleccionadoId, setProductoSeleccionadoId] = useState<number>(0);
  const [cantidadNueva, setCantidadNueva] = useState('1');
  const [anchoNuevo, setAnchoNuevo] = useState('1.20');
  const [altoNuevo, setAltoNuevo] = useState('1.00');

  const [presupuestoImprimir, setPresupuestoImprimir] =
    useState<Presupuesto | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cargarTodo = useCallback(async () => {
    const [prods, lts, rgs, cls, pres] = await Promise.all([
      repos.productoRepo.obtenerTodos(false),
      repos.precioRepo.obtenerListas(true),
      repos.precioRepo.obtenerReglasDescuento(true),
      repos.clienteRepo.obtenerTodos(),
      repos.presupuestoRepo.obtenerTodos(),
    ]);

    setProductos(prods);
    setListas(lts);
    setReglas(rgs);
    setClientes(cls);
    setHistorial(pres);

    if (lts.length > 0 && !listaPrecioId) {
      setListaPrecioId(lts[0].id ?? 0);
    }
    if (prods.length > 0 && !productoSeleccionadoId) {
      setProductoSeleccionadoId(prods[0].id ?? 0);
    }
  }, [repos, listaPrecioId, productoSeleccionadoId]);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  const handleCambioCliente = (valor: string) => {
    if (!valor) {
      setClienteId('');
      return;
    }
    const idNum = Number(valor);
    setClienteId(idNum);
    const cli = clientes.find((c) => c.id === idNum);
    if (cli) {
      setClienteOcasional(cli.nombre);
      if (cli.listaPrecioId) {
        setListaPrecioId(cli.listaPrecioId);
      }
    }
  };

  const productoActualElegido = productos.find(
    (p) => p.id === productoSeleccionadoId
  );

  const handleAgregarLinea = () => {
    if (!productoActualElegido || !productoActualElegido.id) return;
    setError(null);

    const usaMedidas = productoActualElegido.tipoVenta !== 'unidad';
    setLineas((prev) => [
      ...prev,
      {
        key: `${Date.now()}-${Math.random()}`,
        productoId: productoActualElegido.id!,
        cantidad: Number(cantidadNueva) || 1,
        anchoMetros: usaMedidas ? Number(anchoNuevo) : undefined,
        altoMetros: usaMedidas ? Number(altoNuevo) : undefined,
      },
    ]);
  };

  const toggleRegla = (reglaId: number) => {
    setReglasSeleccionadas((prev) =>
      prev.includes(reglaId)
        ? prev.filter((id) => id !== reglaId)
        : [...prev, reglaId]
    );
  };

  const listaActiva = listas.find((l) => l.id === listaPrecioId);

  // Cálculo en vivo para vista previa
  const itemsCalculadosPrevios = (() => {
    if (!listaActiva) return [];
    const res: {
      linea: BorradorLinea;
      producto: Producto;
      precioUnitario: number;
      subtotal: number;
    }[] = [];

    for (const l of lineas) {
      const prod = productos.find((p) => p.id === l.productoId);
      if (!prod) continue;
      try {
        const calc = calcularItemPresupuesto({
          producto: prod,
          listaPrecio: listaActiva,
          cantidad: l.cantidad,
          anchoMetros: l.anchoMetros,
          altoMetros: l.altoMetros,
          descripcionPersonalizada: l.descripcionPersonalizada,
        });
        res.push({
          linea: l,
          producto: prod,
          precioUnitario: calc.precioListaUnitario,
          subtotal: calc.subtotalLinea,
        });
      } catch {
        // Ignora línea inválida en preview hasta corregir
      }
    }
    return res;
  })();

  const subtotalListaPrevio = redondearMoneda(
    itemsCalculadosPrevios.reduce((acc, item) => acc + item.subtotal, 0)
  );

  const reglasActivasElegidas = reglas.filter(
    (r) => r.id !== undefined && reglasSeleccionadas.includes(r.id)
  );

  const resumenDescuentosPrevio = calcularDescuentosSobreTotal(
    subtotalListaPrevio,
    reglasActivasElegidas,
    modoDescuento
  );

  const impuestosNum = Math.max(0, Number(impuestosMonto) || 0);
  const totalFinalPrevio = redondearMoneda(
    resumenDescuentosPrevio.subtotalConDescuento + impuestosNum
  );

  const handleEmitirPresupuesto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuarioActual?.id) return;
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      const creado = await presupuestos.crearPresupuesto.ejecutar({
        usuarioId: usuarioActual.id,
        clienteId: clienteId === '' ? undefined : clienteId,
        clienteNombreOcasional: clienteOcasional,
        listaPrecioId,
        validezDias: Number(validezDias) || 15,
        items: lineas.map((l) => ({
          productoId: l.productoId,
          cantidad: l.cantidad,
          anchoMetros: l.anchoMetros,
          altoMetros: l.altoMetros,
          descripcionPersonalizada: l.descripcionPersonalizada,
        })),
        reglasDescuentoIds: reglasSeleccionadas,
        modoDescuento,
        impuestosMonto: impuestosNum,
        condicionesPago,
        plazoEntrega,
        observaciones,
      });

      setMensaje(`Presupuesto ${creado.numero} emitido correctamente.`);
      setLineas([]);
      await cargarTodo();
      setPresupuestoImprimir(creado);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo emitir el presupuesto.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const handleRecalcular = async (pres: Presupuesto) => {
    if (!pres.id) return;
    setError(null);
    setMensaje(null);
    try {
      const actualizado = await presupuestos.recalcularVencido.ejecutar(
        pres.id,
        listaPrecioId || pres.listaPrecioId,
        undefined,
        modoDescuento
      );
      setMensaje(
        `Presupuesto ${actualizado.numero} recalculado con lista vigente ($${actualizado.totalFinal.toLocaleString('es-AR')}).`
      );
      await cargarTodo();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo recalcular el presupuesto.'
      );
    }
  };

  const handleAprobar = async (pres: Presupuesto) => {
    if (!pres.id || !usuarioActual?.id) return;
    setError(null);
    setMensaje(null);
    try {
      await presupuestos.aprobarPresupuesto.ejecutar({
        presupuestoId: pres.id,
        usuarioId: usuarioActual.id,
        enviarSaldoACuentaCorriente: Boolean(pres.clienteId),
      });
      setMensaje(
        `Presupuesto ${pres.numero} aprobado. Stock descontado${
          pres.clienteId ? ' y saldo impactado en cuenta corriente.' : '.'
        }`
      );
      await cargarTodo();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo aprobar el presupuesto.'
      );
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Cotizador y Presupuestos
        </h2>
        <p className="text-sm text-slate-600">
          Cálculo por unidad, m² o metro lineal, listas de precios, descuentos combinables e impresión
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

      {/* Constructor de Presupuesto */}
      <form
        onSubmit={handleEmitirPresupuesto}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-5 shadow-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Cliente Registrado
            </label>
            <select
              value={clienteId}
              onChange={(e) => handleCambioCliente(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="">-- Cliente ocasional / Mostrador --</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nombre en Presupuesto
            </label>
            <input
              type="text"
              required
              value={clienteOcasional}
              onChange={(e) => setClienteOcasional(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Lista de Precios
            </label>
            <select
              value={listaPrecioId}
              onChange={(e) => setListaPrecioId(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              {listas.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nombre} (×{l.multiplicador})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Agregar ítem */}
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
          <h3 className="text-xs font-bold uppercase text-slate-600">
            Agregar Ítem al Presupuesto
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Producto
              </label>
              <select
                value={productoSeleccionadoId}
                onChange={(e) =>
                  setProductoSeleccionadoId(Number(e.target.value))
                }
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              >
                {productos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.codigoPropio} — {p.nombre} ({p.tipoVenta})
                  </option>
                ))}
              </select>
            </div>

            {productoActualElegido &&
              productoActualElegido.tipoVenta !== 'unidad' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Ancho (m)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={anchoNuevo}
                      onChange={(e) => setAnchoNuevo(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Alto (m)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={altoNuevo}
                      onChange={(e) => setAltoNuevo(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </>
              )}

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Cantidad
              </label>
              <input
                type="number"
                step="1"
                min="1"
                value={cantidadNueva}
                onChange={(e) => setCantidadNueva(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div
              className={
                productoActualElegido?.tipoVenta === 'unidad'
                  ? 'sm:col-span-2 flex justify-end'
                  : 'sm:col-span-5 flex justify-end'
              }
            >
              <button
                type="button"
                onClick={handleAgregarLinea}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar Línea</span>
              </button>
            </div>
          </div>
        </div>

        {/* Tabla de ítems cargados */}
        {itemsCalculadosPrevios.length > 0 && (
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 px-3">Producto</th>
                  <th className="py-2.5 px-3 text-center">Medidas</th>
                  <th className="py-2.5 px-3 text-right">Cant.</th>
                  <th className="py-2.5 px-3 text-right">P. Lista</th>
                  <th className="py-2.5 px-3 text-right">Subtotal</th>
                  <th className="py-2.5 px-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {itemsCalculadosPrevios.map((entry) => (
                  <tr key={entry.linea.key}>
                    <td className="py-2.5 px-3 font-medium">
                      {entry.producto.codigoPropio} · {entry.producto.nombre}
                    </td>
                    <td className="py-2.5 px-3 text-center text-xs">
                      {entry.linea.anchoMetros && entry.linea.altoMetros
                        ? `${entry.linea.anchoMetros}m × ${entry.linea.altoMetros}m`
                        : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {entry.linea.cantidad}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      ${entry.precioUnitario.toLocaleString('es-AR')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold">
                      ${entry.subtotal.toLocaleString('es-AR')}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setLineas((prev) =>
                            prev.filter((item) => item.key !== entry.linea.key)
                          )
                        }
                        className="text-rose-600 hover:bg-rose-50 p-1 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Descuentos combinables y condiciones */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-600">
                Descuentos sobre el Total
              </span>
              <select
                value={modoDescuento}
                onChange={(e) =>
                  setModoDescuento(
                    e.target.value as ModoCombinacionDescuento
                  )
                }
                className="text-xs border border-slate-300 rounded px-2 py-1"
              >
                <option value="cascada">En cascada</option>
                <option value="suma_directa">Suma directa</option>
              </select>
            </div>

            <div className="space-y-2">
              {reglas.map((r) => (
                <label
                  key={r.id}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 text-sm cursor-pointer hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={
                        r.id !== undefined &&
                        reglasSeleccionadas.includes(r.id)
                      }
                      onChange={() => r.id && toggleRegla(r.id)}
                    />
                    <span>{r.nombre}</span>
                  </span>
                  <span className="font-semibold text-emerald-700">
                    -{r.porcentaje}%
                  </span>
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Validez (días)
                </label>
                <input
                  type="number"
                  min="1"
                  value={validezDias}
                  onChange={(e) => setValidezDias(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Impuestos ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={impuestosMonto}
                  onChange={(e) => setImpuestosMonto(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Plazo de Entrega
                </label>
                <input
                  type="text"
                  value={plazoEntrega}
                  onChange={(e) => setPlazoEntrega(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Condiciones de Pago
                </label>
                <input
                  type="text"
                  value={condicionesPago}
                  onChange={(e) => setCondicionesPago(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Observaciones
                </label>
                <input
                  type="text"
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Opcional"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
          </div>

          {/* Resumen financiero */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between space-y-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Subtotal lista:</span>
                <span className="font-semibold">
                  ${subtotalListaPrevio.toLocaleString('es-AR')}
                </span>
              </div>

              {resumenDescuentosPrevio.descuentosAplicados.map((d, i) => (
                <div
                  key={`${d.nombre}-${i}`}
                  className="flex justify-between text-emerald-700 text-xs"
                >
                  <span>
                    {d.nombre} (-{d.porcentaje}%):
                  </span>
                  <span>-${d.montoDescontado.toLocaleString('es-AR')}</span>
                </div>
              ))}

              <div className="flex justify-between text-slate-600">
                <span>Impuestos:</span>
                <span>${impuestosNum.toLocaleString('es-AR')}</span>
              </div>

              <div className="flex justify-between text-lg font-bold text-slate-900 pt-2 border-t border-slate-300">
                <span>Total Final:</span>
                <span>${totalFinalPrevio.toLocaleString('es-AR')}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={guardando || lineas.length === 0}
              className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-bold text-sm"
            >
              {guardando ? 'Emitiendo...' : 'Emitir Presupuesto'}
            </button>
          </div>
        </div>
      </form>

      {/* Historial de Presupuestos */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-800">
            Presupuestos Emitidos
          </h3>
        </div>

        {historial.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Todavía no hay presupuestos emitidos.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2.5 px-4">Número</th>
                  <th className="py-2.5 px-4">Cliente</th>
                  <th className="py-2.5 px-4">Vencimiento</th>
                  <th className="py-2.5 px-4">Estado</th>
                  <th className="py-2.5 px-4 text-right">Total</th>
                  <th className="py-2.5 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historial.map((pr) => {
                  const vencido = estaPresupuestoVencido(pr);
                  return (
                    <tr key={pr.id}>
                      <td className="py-2.5 px-4 font-mono text-xs font-bold">
                        {pr.numero}
                      </td>
                      <td className="py-2.5 px-4">{pr.clienteNombre}</td>
                      <td className="py-2.5 px-4 text-xs">
                        {pr.fechaVencimiento.slice(0, 10)}
                      </td>
                      <td className="py-2.5 px-4 text-xs">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold uppercase ${
                            pr.estado === 'aprobado'
                              ? 'bg-emerald-100 text-emerald-800'
                              : vencido
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {vencido && pr.estado === 'emitido'
                            ? 'vencido'
                            : pr.estado}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold">
                        ${pr.totalFinal.toLocaleString('es-AR')}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPresupuestoImprimir(pr)}
                            title="Imprimir"
                            className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100"
                          >
                            <Printer className="w-4 h-4" />
                          </button>

                          {vencido && pr.estado === 'emitido' && (
                            <button
                              type="button"
                              onClick={() => handleRecalcular(pr)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 hover:bg-amber-200 text-xs font-semibold"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Recalcular</span>
                            </button>
                          )}

                          {pr.estado === 'emitido' && !vencido && (
                            <button
                              type="button"
                              onClick={() => handleAprobar(pr)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Aprobar</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PresupuestoPrintView
        presupuesto={presupuestoImprimir}
        onCerrar={() => setPresupuestoImprimir(null)}
      />
    </div>
  );
}