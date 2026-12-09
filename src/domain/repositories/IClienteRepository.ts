import { Cliente, MovimientoCta } from '../entities/cliente';

export interface IClienteRepository {
  obtenerTodos(): Promise<Cliente[]>;
  obtenerPorId(id: number): Promise<Cliente | undefined>;
  guardar(cliente: Cliente): Promise<number>;
  actualizar(cliente: Cliente): Promise<void>;

  obtenerMovimientosPorCliente(clienteId: number): Promise<MovimientoCta[]>;
  guardarMovimiento(movimiento: MovimientoCta): Promise<number>;
}