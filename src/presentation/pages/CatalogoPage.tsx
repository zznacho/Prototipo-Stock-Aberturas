import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Eye,
  SlidersHorizontal,
  ImagePlus,
  Trash2,
} from 'lucide-react';
import {
  MaterialProducto,
  Producto,
  TipoVenta,
} from '@/domain/entities/producto';
import { TipoMovimientoStock } from '@/domain/entities/movimiento-stock';
import { comprimirImagenParaMostrador } from '@/infrastructure/io/imageCompressor';
import { ProductoPreviewModal } from '@/presentation/components/ProductoPreviewModal';
import { ProtectedAction } from '@/presentation/components/ProtectedAction';
import { useAuth } from '@/presentation/context/AuthContext';
import { useAppServices } from '@/presentation/hooks/useAppServices';

interface FormProductoState {
  id?: number;
  codigoPropio: string;
  nombre: string;
  material: MaterialProducto;
  tipoVenta: TipoVenta;
  esAMedida: boolean;
  atributosBase: string;
  costoBase: string;
  precioBase: string;
  stockActual: string;
  stockMinimo: string;
  imagenThumb?: string;
}

const FORM_VACIO: FormProductoState = {
  codigoPropio: '',
  nombre: '',
  material: 'aluminio',
  tipoVenta: 'unidad',
  esAMedida: false,
  atributosBase: '',
  costoBase: '0',
  precioBase: '0',
  stockActual: '0',
  stockMinimo: '0',
  imagenThumb: undefined,
};

export function CatalogoPage() {
  const { catalogo } = useAppServices();
  const { usuarioActual, puede } = useAuth();

  const [productos, setProductos] = useState<Producto[]>([]);
  const [totalCosto, setTotalCosto] = useState(0);
  const [totalPrecioBase, setTotalPrecioBase] = useState(0);
  const [busqueda, setBusqueda] = useState('');
  const [filtroMaterial, setFiltroMaterial] = useState<'todos' | MaterialProducto>(
    'todos'
  );
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Modal formulario alta/edición
  const [mostrarForm, setMostrarForm] = useState(false);
  const [form, setForm] = useState<FormProductoState>(FORM_VACIO);
  const [guardando, setGuardando] = useState(false);

  // Modal ajuste de stock
  const [productoAjuste, setProductoAjuste] = useState<Producto | null>(null);
  const [tipoAjuste, setTipoAjuste] =
    useState<TipoMovimientoStock>('entrada');
  const [cantidadAjuste, setCantidadAjuste] = useState('1');
  const [motivoAjuste, setMotivoAjuste] = useState('');

  // Modal vista previa mostrador (imagenThumb)
  const [productoPreview, setProductoPreview] = useState<Producto | null>(null);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const lista = await catalogo.guardarProducto.listar(false);
      const valorizado = await catalogo.obtenerStockValorizado.ejecutar();
      setProductos(lista);
      setTotalCosto(valorizado.totalCostoInventario);
      setTotalPrecioBase(valorizado.totalPrecioBaseInventario);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al cargar el catálogo.'
      );
    } finally {
      setCargando(false);
    }
  }, [catalogo]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const abrirNuevo = () => {
    setForm(FORM_VACIO);
    setMostrarForm(true);
    setMensaje(null);
    setError(null);
  };

  const abrirEditar = (prod: Producto) => {
    setForm({
      id: prod.id,
      codigoPropio: prod.codigoPropio,
      nombre: prod.nombre,
      material: prod.material,
      tipoVenta: prod.tipoVenta,
      esAMedida: prod.esAMedida,
      atributosBase: prod.atributosBase ?? '',
      costoBase: String(prod.costoBase),
      precioBase: String(prod.precioBase),
      stockActual: String(prod.stockActual),
      stockMinimo: String(prod.stockMinimo),
      imagenThumb: prod.imagenThumb,
    });
    setMostrarForm(true);
    setMensaje(null);
    setError(null);
  };

  const handleSeleccionImagen = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    try {
      setError(null);
      const comprimida = await comprimirImagenParaMostrador(archivo);
      setForm((prev) => ({ ...prev, imagenThumb: comprimida }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo procesar la imagen.'
      );
    }
  };

  const handleGuardarProducto = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      await catalogo.guardarProducto.guardar({
        id: form.id,
        codigoPropio: form.codigoPropio,
        nombre: form.nombre,
        material: form.material,
        tipoVenta: form.tipoVenta,
        esAMedida: form.esAMedida,
        atributosBase: form.atributosBase,
        costoBase: Number(form.costoBase),
        precioBase: Number(form.precioBase),
        stockActual: Number(form.stockActual),
        stockMinimo: Number(form.stockMinimo),
        imagenThumb: form.imagenThumb,
      });
      setMensaje(
        form.id ? 'Producto actualizado correctamente.' : 'Producto creado.'
      );
      setMostrarForm(false);
      setForm(FORM_VACIO);
      await cargarDatos();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo guardar el producto.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const handleDesactivarProducto = async (prod: Producto) => {
    if (!prod.id) return;
    try {
      setError(null);
      await catalogo.guardarProducto.cambiarEstadoActivo(prod.id, false);
      setMensaje(`Producto "${prod.nombre}" dado de baja del catálogo activo.`);
      await cargarDatos();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo desactivar el producto.'
      );
    }
  };

  const handleGuardarAjusteStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productoAjuste?.id || !usuarioActual?.id) return;
    try {
      setError(null);
      await catalogo.ajustarStock.ejecutar({
        productoId: productoAjuste.id,
        usuarioId: usuarioActual.id,
        tipo: tipoAjuste,
        cantidad: Number(cantidadAjuste),
        motivo: motivoAjuste,
      });
      setMensaje(`Stock actualizado para "${productoAjuste.nombre}".`);
      setProductoAjuste(null);
      setCantidadAjuste('1');
      setMotivoAjuste('');
      await cargarDatos();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo ajustar el stock.'
      );
    }
  };

  const filtrados = productos.filter((p) => {
    const coincideMaterial =
      filtroMaterial === 'todos' || p.material === filtroMaterial;
    const q = busqueda.trim().toLowerCase();
    const coincideTexto =
      !q ||
      p.codigoPropio.toLowerCase().includes(q) ||
      p.nombre.toLowerCase().includes(q) ||
      (p.atributosBase ?? '').toLowerCase().includes(q);
    return coincideMaterial && coincideTexto;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Catálogo y Stock</h2>
          <p className="text-sm text-slate-600">
            Chapa, aluminio (estándar y a medida) e insumos · Vista previa de mostrador
          </p>
        </div>

        <ProtectedAction permiso="editar_productos_y_precios">
          <button
            type="button"
            onClick={abrirNuevo}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo Producto</span>
          </button>
        </ProtectedAction>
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

      {/* Stock valorizado (solo si tiene permiso) */}
      <ProtectedAction permiso="ver_costos_y_valorizado">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <span className="text-xs font-semibold uppercase text-slate-500">
              Stock Valorizado a Costo Base
            </span>
            <p className="text-xl font-bold text-slate-900 mt-1">
              ${totalCosto.toLocaleString('es-AR')}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <span className="text-xs font-semibold uppercase text-slate-500">
              Stock Valorizado a Precio Base
            </span>
            <p className="text-xl font-bold text-slate-900 mt-1">
              ${totalPrecioBase.toLocaleString('es-AR')}
            </p>
          </div>
        </div>
      </ProtectedAction>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por código propio, nombre o característica..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
          />
        </div>

        <select
          value={filtroMaterial}
          onChange={(e) =>
            setFiltroMaterial(e.target.value as 'todos' | MaterialProducto)
          }
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
        >
          <option value="todos">Todos los materiales</option>
          <option value="aluminio">Aluminio</option>
          <option value="chapa">Chapa</option>
          <option value="insumo">Insumos</option>
        </select>
      </div>

      {/* Formulario Alta / Edición */}
      {mostrarForm && (
        <form
          onSubmit={handleGuardarProducto}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-sm"
        >
          <h3 className="text-base font-bold text-slate-800">
            {form.id ? 'Editar Producto' : 'Alta de Producto'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Código Propio (SKU)
              </label>
              <input
                type="text"
                required
                value={form.codigoPropio}
                onChange={(e) =>
                  setForm({ ...form, codigoPropio: e.target.value })
                }
                placeholder="ALU-MOD-120"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nombre / Descripción Base
              </label>
              <input
                type="text"
                required
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ventana Corrediza Línea Módena"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Material
              </label>
              <select
                value={form.material}
                onChange={(e) =>
                  setForm({
                    ...form,
                    material: e.target.value as MaterialProducto,
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="aluminio">Aluminio</option>
                <option value="chapa">Chapa</option>
                <option value="insumo">Insumo</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Unidad de Venta
              </label>
              <select
                value={form.tipoVenta}
                onChange={(e) =>
                  setForm({ ...form, tipoVenta: e.target.value as TipoVenta })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="unidad">Unidad (UN)</option>
                <option value="m2">Metro Cuadrado (M2)</option>
                <option value="metro_lineal">Metro Lineal (ML)</option>
              </select>
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.esAMedida}
                  onChange={(e) =>
                    setForm({ ...form, esAMedida: e.target.checked })
                  }
                  className="rounded border-slate-300"
                />
                <span>Cotización a medida (ancho × alto)</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Precio Base ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.precioBase}
                onChange={(e) =>
                  setForm({ ...form, precioBase: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            {puede('ver_costos_y_valorizado') && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Costo Base ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={form.costoBase}
                  onChange={(e) =>
                    setForm({ ...form, costoBase: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Stock Actual
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={form.stockActual}
                onChange={(e) =>
                  setForm({ ...form, stockActual: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Stock Mínimo
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.stockMinimo}
                onChange={(e) =>
                  setForm({ ...form, stockMinimo: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Características / Atributos (línea, color, vidrio)
              </label>
              <input
                type="text"
                value={form.atributosBase}
                onChange={(e) =>
                  setForm({ ...form, atributosBase: e.target.value })
                }
                placeholder="Ej. Línea Módena, Blanco, Vidrio 4mm"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Foto de referencia (solo mostrador)
              </label>
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                <span>{form.imagenThumb ? 'Cambiar foto' : 'Subir foto'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleSeleccionImagen}
                  className="hidden"
                />
              </label>
              {form.imagenThumb && (
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, imagenThumb: undefined })
                  }
                  className="ml-2 text-xs text-rose-600 hover:underline"
                >
                  Quitar
                </button>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMostrarForm(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
            >
              {guardando ? 'Guardando...' : 'Guardar Producto'}
            </button>
          </div>
        </form>
      )}

      {/* Modal Ajuste de Stock */}
      {productoAjuste && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleGuardarAjusteStock}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-5 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-bold text-slate-800">
              Ajustar Stock · {productoAjuste.codigoPropio}
            </h3>
            <p className="text-xs text-slate-500">
              {productoAjuste.nombre} (Actual: {productoAjuste.stockActual})
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tipo de Movimiento
              </label>
              <select
                value={tipoAjuste}
                onChange={(e) =>
                  setTipoAjuste(e.target.value as TipoMovimientoStock)
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="entrada">Entrada / Compra</option>
                <option value="salida_venta">Salida / Baja</option>
                <option value="devolucion">Devolución</option>
                <option value="ajuste_manual">Ajuste Manual (+/-)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Cantidad
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={cantidadAjuste}
                onChange={(e) => setCantidadAjuste(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Motivo
              </label>
              <input
                type="text"
                required
                value={motivoAjuste}
                onChange={(e) => setMotivoAjuste(e.target.value)}
                placeholder="Ej. Ingreso remito proveedor"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProductoAjuste(null)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold"
              >
                Confirmar Movimiento
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabla de Productos */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {cargando ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Cargando catálogo...
          </div>
        ) : filtrados.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No hay productos que coincidan con el filtro.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <th className="py-3 px-4">Código</th>
                  <th className="py-3 px-4">Producto</th>
                  <th className="py-3 px-4">Tipo / Venta</th>
                  <th className="py-3 px-4 text-right">Precio Base</th>
                  {puede('ver_costos_y_valorizado') && (
                    <th className="py-3 px-4 text-right">Costo</th>
                  )}
                  <th className="py-3 px-4 text-right">Stock</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtrados.map((prod) => {
                  const bajo =
                    prod.stockMinimo > 0 && prod.stockActual <= prod.stockMinimo;
                  return (
                    <tr key={prod.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-700">
                        {prod.codigoPropio}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">
                          {prod.nombre}
                        </p>
                        {prod.atributosBase && (
                          <p className="text-xs text-slate-500">
                            {prod.atributosBase}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium capitalize">
                          {prod.material}
                        </span>{' '}
                        <span className="text-slate-500">
                          · {prod.tipoVenta}
                          {prod.esAMedida ? ' (a medida)' : ''}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-slate-900">
                        ${prod.precioBase.toLocaleString('es-AR')}
                      </td>
                      {puede('ver_costos_y_valorizado') && (
                        <td className="py-3 px-4 text-right text-slate-600">
                          ${prod.costoBase.toLocaleString('es-AR')}
                        </td>
                      )}
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`font-bold ${
                            bajo ? 'text-amber-600' : 'text-slate-800'
                          }`}
                        >
                          {prod.stockActual}
                        </span>
                        {prod.stockMinimo > 0 && (
                          <span className="block text-[11px] text-slate-400">
                            Mín: {prod.stockMinimo}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setProductoPreview(prod)}
                            title="Vista previa para mostrador"
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <ProtectedAction permiso="ajustar_stock">
                            <button
                              type="button"
                              onClick={() => setProductoAjuste(prod)}
                              title="Ajustar stock"
                              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                              <SlidersHorizontal className="w-4 h-4" />
                            </button>
                          </ProtectedAction>

                          <ProtectedAction permiso="editar_productos_y_precios">
                            <button
                              type="button"
                              onClick={() => abrirEditar(prod)}
                              className="px-2 py-1 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDesactivarProducto(prod)}
                              title="Dar de baja"
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </ProtectedAction>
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

      <ProductoPreviewModal
        producto={productoPreview}
        onCerrar={() => setProductoPreview(null)}
      />
    </div>
  );
}