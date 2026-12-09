import { Presupuesto } from '@/domain/entities/presupuesto';
import {
  estaPresupuestoVencido,
  recalcularPresupuestoConListaVigente,
} from '@/domain/rules/cotizador.rules';
import { ModoCombinacionDescuento } from '@/domain/rules/descuentos.rules';
import { IPrecioRepository } from '@/domain/repositories/IPrecioRepository';
import { IPresupuestoRepository } from '@/domain/repositories/IPresupuestoRepository';
import { IProductoRepository } from '@/domain/repositories/IProductoRepository';

export class RecalcularPresupuestoVencidoUseCase {
  constructor(
    private readonly presupuestoRepo: IPresupuestoRepository,
    private readonly productoRepo: IProductoRepository,
    private readonly precioRepo: IPrecioRepository
  ) {}

  async ejecutar(
    presupuestoId: number,
    listaPrecioId?: number,
    reglasDescuentoIds?: number[],
    modoDescuento: ModoCombinacionDescuento = 'cascada'
  ): Promise<Presupuesto> {
    const presupuesto = await this.presupuestoRepo.obtenerPorId(presupuestoId);
    if (!presupuesto || !presupuesto.id) {
      throw new Error('Presupuesto no encontrado.');
    }

    if (presupuesto.estado === 'aprobado' || presupuesto.estado === 'cancelado') {
      throw new Error('No se puede recalcular un presupuesto ya aprobado o cancelado.');
    }

    const ahora = new Date().toISOString();
    const vencido = estaPresupuestoVencido(presupuesto, ahora);

    if (!vencido && presupuesto.estado !== 'vencido') {
      throw new Error('Este presupuesto todavía está dentro de su plazo de vigencia.');
    }

    const listaIdObjetivo = listaPrecioId ?? presupuesto.listaPrecioId;
    const listaVigente = await this.precioRepo.obtenerListaPorId(listaIdObjetivo);
    if (!listaVigente) {
      throw new Error('No se encontró la lista de precios vigente para recalcular.');
    }

    const productosActuales = await this.productoRepo.obtenerTodos(true);
    const reglasActivas = await this.precioRepo.obtenerReglasDescuento(true);

    const reglasAPLICAR =
      reglasDescuentoIds !== undefined
        ? reglasActivas.filter((r) => r.id !== undefined && reglasDescuentoIds.includes(r.id))
        : reglasActivas.filter((r) =>
            presupuesto.descuentosAplicados.some((d) => d.reglaId === r.id)
          );

    const recalculado = recalcularPresupuestoConListaVigente(
      {
        ...presupuesto,
        fechaEmision: ahora,
        fechaVencimiento: new Date(
          new Date(ahora).getTime() + presupuesto.validezDias * 86_400_000
        ).toISOString(),
      },
      productosActuales,
      listaVigente,
      reglasAPLICAR,
      modoDescuento,
      ahora
    );

    await this.presupuestoRepo.actualizar(recalculado);
    return recalculado;
  }
}