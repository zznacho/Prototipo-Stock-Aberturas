import { MovimientoStock } from '@/domain/entities/movimiento-stock';
import { IMovimientoStockRepository } from '@/domain/repositories/IMovimientoStockRepository';
import { db } from '@/infrastructure/db/appDatabase';

export class DexieMovimientoStockRepository implements IMovimientoStockRepository {
  async obtenerTodos(): Promise<MovimientoStock[]> {
    const movs = await db.movimientosStock.toArray();
    return movs.sort((a, b) => b.fecha.localeCompare(a.fecha));
  }

  async obtenerPorProducto(productoId: number): Promise<MovimientoStock[]> {
    const movs = await db.movimientosStock.where('productoId').equals(productoId).toArray();
    return movs.sort((a, b) => b.fecha.localeCompare(a.fecha));
  }

  async guardar(movimiento: MovimientoStock): Promise<number> {
    return db.movimientosStock.add(movimiento);
  }
}