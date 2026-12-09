import { ReglaDescuento, TipoReglaDescuento } from '@/domain/entities/precio';
import { IPrecioRepository } from '@/domain/repositories/IPrecioRepository';

export interface EntradaGuardarReglaDescuento {
  id?: number;
  nombre: string;
  tipo: TipoReglaDescuento;
  porcentaje: number;
  minimoUnidades?: number;
  fechaInicio?: string;
  fechaFin?: string;
  activa?: boolean;
}

export class GuardarReglaDescuentoUseCase {
  constructor(private readonly precioRepo: IPrecioRepository) {}

  async listar(soloActivas = false): Promise<ReglaDescuento[]> {
    return this.precioRepo.obtenerReglasDescuento(soloActivas);
  }

  async guardar(entrada: EntradaGuardarReglaDescuento): Promise<number> {
    const nombreLimpio = entrada.nombre.trim();
    if (!nombreLimpio) {
      throw new Error('El nombre de la regla de descuento es obligatorio.');
    }

    if (!Number.isFinite(entrada.porcentaje) || entrada.porcentaje <= 0 || entrada.porcentaje > 100) {
      throw new Error('El porcentaje de descuento debe estar entre 0 y 100.');
    }

    if (entrada.tipo === 'volumen') {
      if (!entrada.minimoUnidades || entrada.minimoUnidades < 1) {
        throw new Error('Para descuentos por volumen indicá un mínimo de unidades mayor o igual a 1.');
      }
    }

    if (entrada.tipo === 'campana') {
      if (entrada.fechaInicio && entrada.fechaFin && entrada.fechaInicio > entrada.fechaFin) {
        throw new Error('La fecha de inicio de campaña no puede ser posterior a la fecha de fin.');
      }
    }

    const existente = entrada.id
      ? (await this.precioRepo.obtenerReglasDescuento(false)).find((r) => r.id === entrada.id)
      : undefined;

    if (entrada.id && !existente) {
      throw new Error('Regla de descuento no encontrada.');
    }

    const reglaNormalizada: ReglaDescuento = {
      id: entrada.id,
      nombre: nombreLimpio,
      tipo: entrada.tipo,
      porcentaje: Math.round(entrada.porcentaje * 100) / 100,
      minimoUnidades:
        entrada.tipo === 'volumen' ? Math.floor(entrada.minimoUnidades ?? 1) : undefined,
      fechaInicio: entrada.tipo === 'campana' ? entrada.fechaInicio : undefined,
      fechaFin: entrada.tipo === 'campana' ? entrada.fechaFin : undefined,
      activa: entrada.activa ?? existente?.activa ?? true,
    };

    if (entrada.id) {
      await this.precioRepo.actualizarReglaDescuento(reglaNormalizada);
      return entrada.id;
    }

    return this.precioRepo.guardarReglaDescuento(reglaNormalizada);
  }
}