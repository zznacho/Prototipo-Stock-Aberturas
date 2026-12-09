export interface Cliente {
  id?: number;
  nombre: string;
  telefono?: string;
  cuitDni?: string;
  listaPrecioId: number;
  saldoCtaCte: number;
}

export type TipoMovimientoCta = 'cargo_venta' | 'anticipo' | 'pago_cuota' | 'ajuste';

export interface MovimientoCta {
  id?: number;
  clienteId: number;
  presupuestoId?: number;
  usuarioId: number;
  tipo: TipoMovimientoCta;
  monto: number;
  fecha: string;
  detalle: string;
}