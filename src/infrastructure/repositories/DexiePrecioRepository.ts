import { ListaPrecio, ReglaDescuento } from '@/domain/entities/precio';
import { IPrecioRepository } from '@/domain/repositories/IPrecioRepository';
import { db } from '@/infrastructure/db/appDatabase';

export class DexiePrecioRepository implements IPrecioRepository {
  async obtenerListas(soloActivas = false): Promise<ListaPrecio[]> {
    if (soloActivas) {
      return db.listasPrecios.filter((l) => l.activa).toArray();
    }
    return db.listasPrecios.toArray();
  }

  async obtenerListaPorId(id: number): Promise<ListaPrecio | undefined> {
    return db.listasPrecios.get(id);
  }

  async guardarLista(lista: ListaPrecio): Promise<number> {
    return db.listasPrecios.add(lista);
  }

  async actualizarLista(lista: ListaPrecio): Promise<void> {
    if (!lista.id) {
      throw new Error('No se puede actualizar una lista de precios sin ID.');
    }
    await db.listasPrecios.put(lista);
  }

  async obtenerReglasDescuento(soloActivas = false): Promise<ReglaDescuento[]> {
    if (soloActivas) {
      return db.reglasDescuento.filter((r) => r.activa).toArray();
    }
    return db.reglasDescuento.toArray();
  }

  async guardarReglaDescuento(regla: ReglaDescuento): Promise<number> {
    return db.reglasDescuento.add(regla);
  }

  async actualizarReglaDescuento(regla: ReglaDescuento): Promise<void> {
    if (!regla.id) {
      throw new Error('No se puede actualizar una regla de descuento sin ID.');
    }
    await db.reglasDescuento.put(regla);
  }
}