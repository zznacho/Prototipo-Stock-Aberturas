import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus, Wallet, History } from 'lucide-react';
import { Cliente, MovimientoCta, TipoMovimientoCta } from '@/domain/entities/cliente';
import { ListaPrecio } from '@/domain/entities/precio';
import { ProtectedAction } from '@/presentation/components/ProtectedAction';
import { useAuth } from '@/presentation/context/AuthContext';
import { useAppServices } from '@/presentation/hooks/useAppServices';

export function ClientesPage() {
  const { repos, cuentaCorriente } = useAppServices();
  const { usuarioActual } = useAuth();

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [listas, setListas] = useState<ListaPrecio[]>([]);
  const [clienteSeleccionadoId, setClienteSeleccionadoId] = useState<number | null>(null);
  const [movimientos, setMovimientos] = useState<MovimientoCta[]>([]);

  // Alta de cliente
  const [nombreNuevo, setNombreNuevo] = useState('');
  const [telefonoNuevo, setTelefonoNuevo] = useState('');
  const [cuitNuevo, setCuitNuevo] = useState('');
  const [listaNuevaId, setListaNuevaId] = useState<number>(0);

  // Registro de anticipo o pago de cuota
  const [tipoPago, setTipoPago] =
    useState<Extract<TipoMovimientoCta, 'anticipo' | 'pago_cuota'>>('pago_cuota');
  const [montoPago, setMontoPago] = useState('');
  const [detallePago, setDetallePago] = useState('');

  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cargarMovimientos = useCallback(
    async (id: number) => {
      const estado = await cuentaCorriente.obtenerEstadoCuenta.ejecutar(id);
      setMovimientos(estado.movimientos);
    },
    [cuentaCorriente]
  );

  const cargarDatos = useCallback(async () => {
    const [cls, lts] = await Promise.all([
      repos.clienteRepo.obtenerTodos(),
      repos.precioRepo.obtenerListas(true),
    ]);
    setClientes(cls);
    setListas(lts);

    if (lts.length > 0 && !listaNuevaId) {
      setListaNuevaId(lts[0].id ?? 0);
    }

    const objetivoId = clienteSeleccionadoId ?? cls[0]?.id ?? null;
    if (objetivoId) {
      setClienteSeleccionadoId(objetivoId);
      await cargarMovimientos(objetivoId);
    }
  }, [repos, listaNuevaId, clienteSeleccionadoId, cargarMovimientos]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const handleCrearCliente = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMensaje(null);
    try {
      const nombreLimpio = nombreNuevo.trim();
      if (!nombreLimpio) {
        throw new Error('El nombre del cliente es obligatorio.');
      }
      const nuevoId = await repos.clienteRepo.guardar({
        nombre: nombreLimpio,
        telefono: telefonoNuevo.trim() || undefined,
        cuitDni: cuitNuevo.trim() || undefined,
        listaPrecioId: listaNuevaId || 1,
        saldoCtaCte: 0,
      });
      setNombreNuevo('');
      setTelefonoNuevo('');
      setCuitNuevo('');
      setClienteSeleccionadoId(nuevoId);
      setMensaje(`Cliente "${nombreLimpio}" registrado.`);
      await cargarDatos();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo crear el cliente.'
      );
    }
  };

  const handleRegistrarPago = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clienteSeleccionadoId || !usuarioActual?.id) return;
    setError(null);
    setMensaje(null);
    try {
      const nuevoSaldo = await cuentaCorriente.registrarPago.ejecutar({
        clienteId: clienteSeleccionadoId,
        usuarioId: usuarioActual.id,
        tipo: tipoPago,
        monto: Number(montoPago),
        detalle: detallePago,
      });
      setMontoPago('');
      setDetallePago('');
      setMensaje(
        `Movimiento registrado. Nuevo saldo en cuenta corriente: $${nuevoSaldo.toLocaleString('es-AR')}.`
      );
      await cargarDatos();
      await cargarMovimientos(clienteSeleccionadoId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo registrar el pago.'
      );
    }
  };

  const clienteActual = clientes.find((c) => c.id === clienteSeleccionadoId);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Clientes y Cuenta Corriente
        </h2>
        <p className="text-sm text-slate-600">
          Saldos de cuenta corriente, anticipos y pagos en cuotas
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

      {/* Alta de cliente */}
      <ProtectedAction permiso="gestionar_clientes_y_cobros">
        <form
          onSubmit={handleCrearCliente}
          className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
        >
          <h3 className="text-xs font-bold uppercase text-slate-600 flex items-center gap-1.5">
            <UserPlus className="w-4 h-4" />
            <span>Nuevo Cliente</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nombre o Razón Social
              </label>
              <input
                type="text"
                required
                value={nombreNuevo}
                onChange={(e) => setNombreNuevo(e.target.value)}
                placeholder="Ej. Juan Pérez / Aberturas Sur"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Teléfono
              </label>
              <input
                type="text"
                value={telefonoNuevo}
                onChange={(e) => setTelefonoNuevo(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Lista por Defecto
              </label>
              <select
                value={listaNuevaId}
                onChange={(e) => setListaNuevaId(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                {listas.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <button
                type="submit"
                className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                Agregar Cliente
              </button>
            </div>
          </div>

          <div className="max-w-xs">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              CUIT / DNI (opcional)
            </label>
            <input
              type="text"
              value={cuitNuevo}
              onChange={(e) => setCuitNuevo(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </form>
      </ProtectedAction>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de clientes */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 text-xs font-bold uppercase text-slate-600">
            Clientes ({clientes.length})
          </div>
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {clientes.map((c) => {
              const seleccionada = c.id === clienteSeleccionadoId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    if (c.id) {
                      setClienteSeleccionadoId(c.id);
                      cargarMovimientos(c.id);
                    }
                  }}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between transition-colors ${
                    seleccionada ? 'bg-amber-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {c.nombre}
                    </p>
                    <p className="text-xs text-slate-500">
                      {c.telefono || 'Sin teléfono'}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-bold ${
                      c.saldoCtaCte > 0 ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    ${c.saldoCtaCte.toLocaleString('es-AR')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Detalle de cuenta corriente y cobros */}
        <div className="lg:col-span-2 space-y-4">
          {clienteActual ? (
            <>
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {clienteActual.nombre}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {clienteActual.cuitDni
                      ? `CUIT/DNI: ${clienteActual.cuitDni}`
                      : 'Cuenta corriente local'}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-xs uppercase font-semibold text-slate-500">
                    Saldo Actual
                  </span>
                  <p
                    className={`text-xl font-bold ${
                      clienteActual.saldoCtaCte > 0
                        ? 'text-rose-600'
                        : 'text-emerald-700'
                    }`}
                  >
                    ${clienteActual.saldoCtaCte.toLocaleString('es-AR')}
                  </p>
                </div>
              </div>

              <ProtectedAction permiso="gestionar_clientes_y_cobros">
                <form
                  onSubmit={handleRegistrarPago}
                  className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
                >
                  <h4 className="text-xs font-bold uppercase text-slate-600 flex items-center gap-1.5">
                    <Wallet className="w-4 h-4" />
                    <span>Registrar Anticipo o Pago de Cuota</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Tipo
                      </label>
                      <select
                        value={tipoPago}
                        onChange={(e) =>
                          setTipoPago(
                            e.target.value as
                              | 'anticipo'
                              | 'pago_cuota'
                          )
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      >
                        <option value="pago_cuota">Pago de Cuota</option>
                        <option value="anticipo">Anticipo</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Monto ($)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        required
                        value={montoPago}
                        onChange={(e) => setMontoPago(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Detalle (ej. Cuota 1/3)
                      </label>
                      <input
                        type="text"
                        required
                        value={detallePago}
                        onChange={(e) => setDetallePago(e.target.value)}
                        placeholder="Cuota 1/3"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>

                    <div>
                      <button
                        type="submit"
                        className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        Registrar Cobro
                      </button>
                    </div>
                  </div>
                </form>
              </ProtectedAction>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 text-xs font-bold uppercase text-slate-600 flex items-center gap-1.5">
                  <History className="w-4 h-4" />
                  <span>Historial de Movimientos</span>
                </div>

                {movimientos.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-500">
                    Sin movimientos registrados para este cliente.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                          <th className="py-2 px-4">Fecha</th>
                          <th className="py-2 px-4">Tipo</th>
                          <th className="py-2 px-4">Detalle</th>
                          <th className="py-2 px-4 text-right">Impacto</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {movimientos.map((m) => (
                          <tr key={m.id}>
                            <td className="py-2 px-4 text-xs">
                              {m.fecha.slice(0, 10)}
                            </td>
                            <td className="py-2 px-4 text-xs font-medium">
                              {m.tipo}
                            </td>
                            <td className="py-2 px-4">{m.detalle}</td>
                            <td
                              className={`py-2 px-4 text-right font-semibold ${
                                m.monto > 0
                                  ? 'text-rose-600'
                                  : 'text-emerald-700'
                              }`}
                            >
                              {m.monto > 0 ? '+' : ''}$
                              {m.monto.toLocaleString('es-AR')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              Seleccioná un cliente para ver su cuenta corriente.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}