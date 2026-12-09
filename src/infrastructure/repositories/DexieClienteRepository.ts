import { Cliente, MovimientoCta } from '@/domain/entities/cliente';
import { IClienteRepository } from '@/domain/repositories/IClienteRepository';
import { db } from '@/infrastructure/db/appDatabase';

export class DexieClienteRepository implements IClienteRepository {
  async obtenerTodos(): Promise<Cliente[]> {
    return db.clientes.orderBy('nombre').toArray();
  }

  async obtenerPorId(id: number): Promise<Cliente | undefined> {
    return db.clientes.get(id);
  }

  async guardar(cliente: Cliente): Promise<number> {
    return db.clientes.add(cliente);
  }

  async actualizar(cliente: Cliente): Promise<void> {
    if (!cliente.id) {
      throw new Error('No se puede actualizar un cliente sin ID.');
    }
    await db.clientes.put(cliente);
  }

  async obtenerMovimientosPorCliente(clienteId: number): Promise<MovimientoCta[]> {
    const movs = await db.movimientosCta.where('clienteId').equals(clienteId).toArray();
    return movs.sort((a, b) => b.fecha.localeCompare(a.fecha));
  }

  async guardarMovimiento(movimiento: MovimientoCta): Promise<number> {
    return db.movimientosCta.add(movimiento);
  }
}