import { TipoMovimientoStock } from '@/domain/entities/movimiento-stock';
import { IMovimientoStockRepository } from '@/domain/repositories/IMovimientoStockRepository';
import { IProductoRepository } from '@/domain/repositories/IProductoRepository';

export interface EntradaAjusteStock {
  productoId: number;
  usuarioId: number;
  presupuestoId?: number;
  tipo: TipoMovimientoStock;
  /** Cantidad absoluta positiva (ej. 5 unidades a ingresar o descontar) */
  cantidad: number;
  motivo: string;
}

export class AjustarStockUseCase {
  constructor(
    private readonly productoRepo: IProductoRepository,
    private readonly movimientoRepo: IMovimientoStockRepository
  ) {}

  async ejecutar(entrada: EntradaAjusteStock): Promise<number> {
    if (!Number.isFinite(entrada.cantidad) || entrada.cantidad <= 0) {
      throw new Error('La cantidad del movimiento de stock debe ser mayor a 0.');
    }

    const motivoLimpio = entrada.motivo.trim();
    if (!motivoLimpio) {
      throw new Error('Indicá un motivo para el movimiento de stock.');
    }

    const producto = await this.productoRepo.obtenerPorId(entrada.productoId);
    if (!producto || !producto.id) {
      throw new Error('Producto no encontrado.');
    }

    const esSalida = entrada.tipo === 'salida_venta';
    const delta = esSalida
      ? -Math.abs(entrada.cantidad)
      : entrada.tipo === 'ajuste_manual'
      ? entrada.cantidad
      : Math.abs(entrada.cantidad);

    const stockResultante = Math.round((producto.stockActual + delta) * 10000) / 10000;

    await this.productoRepo.actualizar({
      ...producto,
      stockActual: stockResultante,
    });

    await this.movimientoRepo.guardar({
      productoId: producto.id,
      usuarioId: entrada.usuarioId,
      presupuestoId: entrada.presupuestoId,
      tipo: entrada.tipo,
      cantidad: delta,
      stockResultante,
      fecha: new Date().toISOString(),
      motivo: motivoLimpio,
    });

    return stockResultante;
  }
}