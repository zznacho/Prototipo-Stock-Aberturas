import { ListaPrecio, ReglaDescuento } from '../entities/precio';

export interface IPrecioRepository {
  obtenerListas(soloActivas?: boolean): Promise<ListaPrecio[]>;
  obtenerListaPorId(id: number): Promise<ListaPrecio | undefined>;
  guardarLista(lista: ListaPrecio): Promise<number>;
  actualizarLista(lista: ListaPrecio): Promise<void>;

  obtenerReglasDescuento(soloActivas?: boolean): Promise<ReglaDescuento[]>;
  guardarReglaDescuento(regla: ReglaDescuento): Promise<number>;
  actualizarReglaDescuento(regla: ReglaDescuento): Promise<void>;
}