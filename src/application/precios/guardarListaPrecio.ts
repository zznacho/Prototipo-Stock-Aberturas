import { ListaPrecio } from '@/domain/entities/precio';
import { IPrecioRepository } from '@/domain/repositories/IPrecioRepository';

export interface EntradaGuardarListaPrecio {
  id?: number;
  nombre: string;
  multiplicador: number;
  activa?: boolean;
}

export class GuardarListaPrecioUseCase {
  constructor(private readonly precioRepo: IPrecioRepository) {}

  async listar(soloActivas = false): Promise<ListaPrecio[]> {
    return this.precioRepo.obtenerListas(soloActivas);
  }

  async guardar(entrada: EntradaGuardarListaPrecio): Promise<number> {
    const nombreLimpio = entrada.nombre.trim();
    if (!nombreLimpio) {
      throw new Error('El nombre de la lista de precios es obligatorio.');
    }

    if (!Number.isFinite(entrada.multiplicador) || entrada.multiplicador <= 0) {
      throw new Error('El multiplicador de la lista debe ser un número mayor a 0.');
    }

    const multiplicadorRedondeado = Math.round(entrada.multiplicador * 10000) / 10000;

    if (entrada.id) {
      const actual = await this.precioRepo.obtenerListaPorId(entrada.id);
      if (!actual) {
        throw new Error('Lista de precios no encontrada.');
      }

      const listaActualizada: ListaPrecio = {
        ...actual,
        nombre: nombreLimpio,
        multiplicador: multiplicadorRedondeado,
        activa: entrada.activa ?? actual.activa,
      };

      await this.precioRepo.actualizarLista(listaActualizada);
      return entrada.id;
    }

    const nuevaLista: ListaPrecio = {
      nombre: nombreLimpio,
      multiplicador: multiplicadorRedondeado,
      activa: entrada.activa ?? true,
    };

    return this.precioRepo.guardarLista(nuevaLista);
  }
}