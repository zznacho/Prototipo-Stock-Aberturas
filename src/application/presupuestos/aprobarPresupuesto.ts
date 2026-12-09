import { Presupuesto } from '@/domain/entities/presupuesto';
import { estaPresupuestoVencido } from '@/domain/rules/cotizador.rules';
import { IClienteRepository } from '@/domain/repositories/IClienteRepository';
import { IMovimientoStockRepository } from '@/domain/repositories/IMovimientoStockRepository';
import { IPresupuestoRepository } from '@/domain/repositories/IPresupuestoRepository';
import { IProductoRepository } from '@/domain/repositories/IProductoRepository';
import { redondearMoneda, validarMontoNoNegativo } from '@/domain/value-objects/dinero';

export interface EntradaAprobarPresupuesto {
  presupuestoId: number;
  usuarioId: number;
  /** Si se pasa, registra un anticipo inicial y deja el resto en cuenta corriente */
  anticipoInicial?: number;
  /** Si es true, carga el total (o saldo restante) a la cuenta corriente del cliente */
  enviarSaldoACuentaCorriente?: boolean;
}

export class AprobarPresupuestoUseCase {
  constructor(
    private readonly presupuestoRepo: IPresupuestoRepository,
    private readonly productoRepo: IProductoRepository,
    private readonly movimientoStockRepo: IMovimientoStockRepository,
    private readonly clienteRepo: IClienteRepository
  ) {}

  async ejecutar(entrada: EntradaAprobarPresupuesto): Promise<Presupuesto> {
    const presupuesto = await this.presupuestoRepo.obtenerPorId(entrada.presupuestoId);
    if (!presupuesto || !presupuesto.id) {
      throw new Error('Presupuesto no encontrado.');
    }

    if (presupuesto.estado === 'aprobado') {
      throw new Error('Este presupuesto ya fue aprobado anteriormente.');
    }

    if (presupuesto.estado === 'cancelado') {
      throw new Error('No se puede aprobar un presupuesto cancelado.');
    }

    const ahora = new Date().toISOString();
    if (estaPresupuestoVencido(presupuesto, ahora)) {
      throw new Error(
        'El presupuesto está vencido. Recalculalo con la lista vigente antes de aprobarlo.'
      );
    }

    // 1. Descontar stock de productos estándar / no a medida
    for (const item of presupuesto.items) {
      if (!item.productoId) continue;
      const producto = await this.productoRepo.obtenerPorId(item.productoId);
      if (!producto || !producto.id) continue;

      if (!producto.esAMedida) {
        const delta = -Math.abs(item.cantidad);
        const stockResultante =
          Math.round((producto.stockActual + delta) * 10000) / 10000;

        await this.productoRepo.actualizar({
          ...producto,
          stockActual: stockResultante,
        });

        await this.movimientoStockRepo.guardar({
          productoId: producto.id,
          usuarioId: entrada.usuarioId,
          presupuestoId: presupuesto.id,
          tipo: 'salida_venta',
          cantidad: delta,
          stockResultante,
          fecha: ahora,
          motivo: `Venta aprobada ${presupuesto.numero} (${item.descripcion})`,
        });
      }
    }

    // 2. Impactar cuenta corriente / anticipo si corresponde
    const anticipo = validarMontoNoNegativo(entrada.anticipoInicial ?? 0, 'anticipoInicial');
    if ((anticipo > 0 || entrada.enviarSaldoACuentaCorriente) && presupuesto.clienteId) {
      const cliente = await this.clienteRepo.obtenerPorId(presupuesto.clienteId);
      if (!cliente || !cliente.id) {
        throw new Error('El cliente asociado al presupuesto no existe.');
      }

      let saldoActual = cliente.saldoCtaCte;

      if (entrada.enviarSaldoACuentaCorriente) {
        await this.clienteRepo.guardarMovimiento({
          clienteId: cliente.id,
          presupuestoId: presupuesto.id,
          usuarioId: entrada.usuarioId,
          tipo: 'cargo_venta',
          monto: presupuesto.totalFinal,
          fecha: ahora,
          detalle: `Venta ${presupuesto.numero}`,
        });
        saldoActual = redondearMoneda(saldoActual + presupuesto.totalFinal);
      }

      if (anticipo > 0) {
        await this.clienteRepo.guardarMovimiento({
          clienteId: cliente.id,
          presupuestoId: presupuesto.id,
          usuarioId: entrada.usuarioId,
          tipo: 'anticipo',
          monto: -anticipo,
          fecha: ahora,
          detalle: `Anticipo venta ${presupuesto.numero}`,
        });
        saldoActual = redondearMoneda(saldoActual - anticipo);
      }

      await this.clienteRepo.actualizar({
        ...cliente,
        saldoCtaCte: saldoActual,
      });
    }

    const aprobado: Presupuesto = {
      ...presupuesto,
      estado: 'aprobado',
    };

    await this.presupuestoRepo.actualizar(aprobado);
    return aprobado;
  }
}