import { Presupuesto } from '@/domain/entities/presupuesto';
import { IPresupuestoRepository } from '@/domain/repositories/IPresupuestoRepository';
import { db } from '@/infrastructure/db/appDatabase';

export class DexiePresupuestoRepository implements IPresupuestoRepository {
  async obtenerTodos(): Promise<Presupuesto[]> {
    const lista = await db.presupuestos.toArray();
    return lista.sort((a, b) => b.fechaEmision.localeCompare(a.fechaEmision));
  }

  async obtenerPorId(id: number): Promise<Presupuesto | undefined> {
    return db.presupuestos.get(id);
  }

  async obtenerSiguienteNumero(): Promise<string> {
    const total = await db.presupuestos.count();
    const correlativo = String(total + 1).padStart(4, '0');
    return `P-${correlativo}`;
  }

  async guardar(presupuesto: Presupuesto): Promise<number> {
    return db.presupuestos.add(presupuesto);
  }

  async actualizar(presupuesto: Presupuesto): Promise<void> {
    if (!presupuesto.id) {
      throw new Error('No se puede actualizar un presupuesto sin ID.');
    }
    await db.presupuestos.put(presupuesto);
  }
}