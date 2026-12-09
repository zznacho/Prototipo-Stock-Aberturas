import { ListaPrecio, ReglaDescuento } from '../entities/precio';
import {
  EstadoPresupuesto,
  ItemPresupuesto,
  Presupuesto,
} from '../entities/presupuesto';
import { Producto } from '../entities/producto';
import { redondearMoneda, validarMontoNoNegativo } from '../value-objects/dinero';
import {
  calcularPerimetroLineal,
  calcularSuperficieM2,
} from '../value-objects/medidas';
import {
  calcularDescuentosSobreTotal,
  ModoCombinacionDescuento,
} from './descuentos.rules';

export interface EntradaLineaCotizacion {
  producto: Producto;
  listaPrecio: ListaPrecio;
  cantidad: number;
  anchoMetros?: number;
  altoMetros?: number;
  descripcionPersonalizada?: string;
}

export function calcularPrecioUnitarioEnLista(
  producto: Producto,
  listaPrecio: ListaPrecio
): number {
  const precioBase = validarMontoNoNegativo(producto.precioBase, 'precioBase');
  const multiplicador = listaPrecio.activa ? listaPrecio.multiplicador : 1;
  return redondearMoneda(precioBase * multiplicador);
}

export function calcularItemPresupuesto(
  entrada: EntradaLineaCotizacion
): ItemPresupuesto {
  const { producto, listaPrecio, cantidad, anchoMetros, altoMetros, descripcionPersonalizada } =
    entrada;

  if (!Number.isFinite(cantidad) || cantidad <= 0) {
    throw new Error('La cantidad de ítems debe ser mayor a 0.');
  }

  const precioListaUnitario = calcularPrecioUnitarioEnLista(producto, listaPrecio);
  let factorMedida = 1;

  if (producto.tipoVenta === 'm2') {
    factorMedida = calcularSuperficieM2(anchoMetros ?? 0, altoMetros ?? 0);
  } else if (producto.tipoVenta === 'metro_lineal') {
    factorMedida = calcularPerimetroLineal(anchoMetros ?? 0, altoMetros ?? 0);
  }

  const subtotalLinea = redondearMoneda(precioListaUnitario * factorMedida * cantidad);

  return {
    productoId: producto.id ?? 0,
    codigoPropio: producto.codigoPropio,
    descripcion: descripcionPersonalizada?.trim() || producto.nombre,
    tipoVenta: producto.tipoVenta,
    ancho: anchoMetros,
    alto: altoMetros,
    cantidad,
    precioListaUnitario,
    subtotalLinea,
  };
}

export function calcularFechaVencimiento(fechaEmisionIso: string, validezDias: number): string {
  const base = new Date(fechaEmisionIso);
  const dias = Math.max(1, Math.floor(validezDias));
  base.setDate(base.getDate() + dias);
  return base.toISOString();
}

export function estaPresupuestoVencido(
  presupuesto: Presupuesto,
  fechaActualIso = new Date().toISOString()
): boolean {
  if (presupuesto.estado === 'aprobado' || presupuesto.estado === 'cancelado') {
    return false;
  }
  return fechaActualIso.slice(0, 10) > presupuesto.fechaVencimiento.slice(0, 10);
}

export function recalcularPresupuestoConListaVigente(
  presupuesto: Presupuesto,
  productosActuales: Producto[],
  listaVigente: ListaPrecio,
  reglasDescuento: ReglaDescuento[],
  modoDescuento: ModoCombinacionDescuento = 'cascada',
  fechaReferenciaIso = new Date().toISOString()
): Presupuesto {
  const itemsActualizados: ItemPresupuesto[] = presupuesto.items.map((item) => {
    const prod = productosActuales.find((p) => p.id === item.productoId);
    if (!prod) {
      return item;
    }
    return calcularItemPresupuesto({
      producto: prod,
      listaPrecio: listaVigente,
      cantidad: item.cantidad,
      anchoMetros: item.ancho,
      altoMetros: item.alto,
      descripcionPersonalizada: item.descripcion,
    });
  });

  const subtotalLista = redondearMoneda(
    itemsActualizados.reduce((acc, it) => acc + it.subtotalLinea, 0)
  );

  const resDescuentos = calcularDescuentosSobreTotal(
    subtotalLista,
    reglasDescuento,
    modoDescuento,
    fechaReferenciaIso
  );

  const impuestosMonto = validarMontoNoNegativo(presupuesto.impuestosMonto, 'impuestosMonto');
  const totalFinal = redondearMoneda(
    resDescuentos.subtotalConDescuento + impuestosMonto
  );

  const nuevoEstado: EstadoPresupuesto =
    presupuesto.estado === 'vencido' ? 'emitido' : presupuesto.estado;

  return {
    ...presupuesto,
    listaPrecioId: listaVigente.id ?? presupuesto.listaPrecioId,
    estado: nuevoEstado,
    items: itemsActualizados,
    subtotalLista,
    descuentosAplicados: resDescuentos.descuentosAplicados,
    totalFinal,
  };
}