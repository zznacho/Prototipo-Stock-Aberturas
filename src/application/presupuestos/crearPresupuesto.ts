import {
  EstadoPresupuesto,
  ItemPresupuesto,
  Presupuesto,
} from '@/domain/entities/presupuesto';
import {
  calcularFechaVencimiento,
  calcularItemPresupuesto,
  EntradaLineaCotizacion,
} from '@/domain/rules/cotizador.rules';
import {
  calcularDescuentosSobreTotal,
  ModoCombinacionDescuento,
} from '@/domain/rules/descuentos.rules';
import { IClienteRepository } from '@/domain/repositories/IClienteRepository';
import { IPrecioRepository } from '@/domain/repositories/IPrecioRepository';
import { IPresupuestoRepository } from '@/domain/repositories/IPresupuestoRepository';
import { IProductoRepository } from '@/domain/repositories/IProductoRepository';
import { redondearMoneda, validarMontoNoNegativo } from '@/domain/value-objects/dinero';

export interface EntradaItemNuevoPresupuesto {
  productoId: number;
  cantidad: number;
  anchoMetros?: number;
  altoMetros?: number;
  descripcionPersonalizada?: string;
}

export interface EntradaCrearPresupuesto {
  usuarioId: number;
  clienteId?: number;
  clienteNombreOcasional?: string;
  listaPrecioId: number;
  validezDias: number;
  items: EntradaItemNuevoPresupuesto[];
  reglasDescuentoIds?: number[];
  modoDescuento?: ModoCombinacionDescuento;
  impuestosMonto?: number;
  condicionesPago: string;
  plazoEntrega: string;
  observaciones?: string;
  comoBorrador?: boolean;
}

export class CrearPresupuestoUseCase {
  constructor(
    private readonly presupuestoRepo: IPresupuestoRepository,
    private readonly productoRepo: IProductoRepository,
    private readonly precioRepo: IPrecioRepository,
    private readonly clienteRepo: IClienteRepository
  ) {}

  async ejecutar(entrada: EntradaCrearPresupuesto): Promise<Presupuesto> {
    if (!entrada.items || entrada.items.length === 0) {
      throw new Error('El presupuesto debe tener al menos un ítem.');
    }

    const lista = await this.precioRepo.obtenerListaPorId(entrada.listaPrecioId);
    if (!lista) {
      throw new Error('La lista de precios seleccionada no existe.');
    }

    let clienteNombre = entrada.clienteNombreOcasional?.trim() || 'Consumidor Final';
    if (entrada.clienteId) {
      const cliente = await this.clienteRepo.obtenerPorId(entrada.clienteId);
      if (!cliente) {
        throw new Error('El cliente seleccionado no existe.');
      }
      clienteNombre = cliente.nombre;
    }

    const itemsCalculados: ItemPresupuesto[] = [];
    for (const rawItem of entrada.items) {
      const producto = await this.productoRepo.obtenerPorId(rawItem.productoId);
      if (!producto) {
        throw new Error(`Producto ID ${rawItem.productoId} no encontrado.`);
      }

      const lineaEntrada: EntradaLineaCotizacion = {
        producto,
        listaPrecio: lista,
        cantidad: rawItem.cantidad,
        anchoMetros: rawItem.anchoMetros,
        altoMetros: rawItem.altoMetros,
        descripcionPersonalizada: rawItem.descripcionPersonalizada,
      };

      itemsCalculados.push(calcularItemPresupuesto(lineaEntrada));
    }

    const subtotalLista = redondearMoneda(
      itemsCalculados.reduce((acc, it) => acc + it.subtotalLinea, 0)
    );

    const todasLasReglas = await this.precioRepo.obtenerReglasDescuento(true);
    const idsSeleccionados = new Set(entrada.reglasDescuentoIds ?? []);
    const reglasSeleccionadas = todasLasReglas.filter(
      (r) => r.id !== undefined && idsSeleccionados.has(r.id)
    );

    const fechaEmision = new Date().toISOString();
    const resDescuentos = calcularDescuentosSobreTotal(
      subtotalLista,
      reglasSeleccionadas,
      entrada.modoDescuento ?? 'cascada',
      fechaEmision
    );

    const impuestosMonto = validarMontoNoNegativo(
      entrada.impuestosMonto ?? 0,
      'impuestosMonto'
    );
    const totalFinal = redondearMoneda(
      resDescuentos.subtotalConDescuento + impuestosMonto
    );

    const numero = await this.presupuestoRepo.obtenerSiguienteNumero();
    const validezDias = Math.max(1, Math.floor(entrada.validezDias || 15));
    const fechaVencimiento = calcularFechaVencimiento(fechaEmision, validezDias);
    const estado: EstadoPresupuesto = entrada.comoBorrador ? 'borrador' : 'emitido';

    const presupuesto: Presupuesto = {
      numero,
      usuarioId: entrada.usuarioId,
      fechaEmision,
      validezDias,
      fechaVencimiento,
      clienteId: entrada.clienteId,
      clienteNombre,
      listaPrecioId: lista.id ?? entrada.listaPrecioId,
      estado,
      items: itemsCalculados,
      subtotalLista,
      descuentosAplicados: resDescuentos.descuentosAplicados,
      impuestosMonto,
      totalFinal,
      condicionesPago: entrada.condicionesPago.trim() || 'A convenir',
      plazoEntrega: entrada.plazoEntrega.trim() || 'A coordinar',
      observaciones: entrada.observaciones?.trim() || undefined,
    };

    const id = await this.presupuestoRepo.guardar(presupuesto);
    return { ...presupuesto, id };
  }
}