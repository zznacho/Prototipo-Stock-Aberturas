import { Producto } from '../entities/producto';

export interface IProductoRepository {
  obtenerTodos(incluirInactivos?: boolean): Promise<Producto[]>;
  obtenerPorId(id: number): Promise<Producto | undefined>;
  obtenerPorCodigoPropio(codigoPropio: string): Promise<Producto | undefined>;
  guardar(producto: Producto): Promise<number>;
  actualizar(producto: Producto): Promise<void>;
  eliminarFisicamente(id: number): Promise<void>;
}