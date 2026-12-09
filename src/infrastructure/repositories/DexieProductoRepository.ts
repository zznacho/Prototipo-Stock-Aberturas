import { Producto } from '@/domain/entities/producto';
import { IProductoRepository } from '@/domain/repositories/IProductoRepository';
import { db } from '@/infrastructure/db/appDatabase';

export class DexieProductoRepository implements IProductoRepository {
  async obtenerTodos(incluirInactivos = false): Promise<Producto[]> {
    if (incluirInactivos) {
      return db.productos.orderBy('nombre').toArray();
    }
    return db.productos.filter((p) => p.activo).sortBy('nombre');
  }

  async obtenerPorId(id: number): Promise<Producto | undefined> {
    return db.productos.get(id);
  }

  async obtenerPorCodigoPropio(codigoPropio: string): Promise<Producto | undefined> {
    const limpio = codigoPropio.trim().toUpperCase();
    return db.productos.where('codigoPropio').equalsIgnoreCase(limpio).first();
  }

  async guardar(producto: Producto): Promise<number> {
    return db.productos.add({
      ...producto,
      codigoPropio: producto.codigoPropio.trim().toUpperCase(),
    });
  }

  async actualizar(producto: Producto): Promise<void> {
    if (!producto.id) {
      throw new Error('No se puede actualizar un producto sin ID.');
    }
    await db.productos.put({
      ...producto,
      codigoPropio: producto.codigoPropio.trim().toUpperCase(),
    });
  }

  async eliminarFisicamente(id: number): Promise<void> {
    await db.productos.delete(id);
  }
}