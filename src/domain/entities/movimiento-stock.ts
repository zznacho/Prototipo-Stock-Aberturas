export type TipoMovimientoStock =
  | 'entrada'
  | 'salida_venta'
  | 'ajuste_manual'
  | 'devolucion';

export interface MovimientoStock {
  id?: number;
  productoId: number;
  usuarioId: number;
  presupuestoId?: number;
  tipo: TipoMovimientoStock;
  cantidad: number;
  stockResultante: number;
  fecha: string;
  motivo: string;
}