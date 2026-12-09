import { MovimientoStock } from '../entities/movimiento-stock';

export interface IMovimientoStockRepository {
  obtenerTodos(): Promise<MovimientoStock[]>;
  obtenerPorProducto(productoId: number): Promise<MovimientoStock[]>;
  guardar(movimiento: MovimientoStock): Promise<number>;
}