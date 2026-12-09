import { TipoVenta } from './producto';

export type EstadoPresupuesto =
  | 'borrador'
  | 'emitido'
  | 'vencido'
  | 'aprobado'
  | 'cancelado';

export interface ItemPresupuesto {
  productoId: number;
  codigoPropio: string;
  descripcion: string;
  tipoVenta: TipoVenta;
  ancho?: number;
  alto?: number;
  cantidad: number;
  precioListaUnitario: number;
  subtotalLinea: number;
}

export interface DescuentoAplicadoSnapshot {
  reglaId?: number;
  nombre: string;
  porcentaje: number;
  montoDescontado: number;
}

export interface Presupuesto {
  id?: number;
  numero: string;
  usuarioId: number;
  fechaEmision: string;
  validezDias: number;
  fechaVencimiento: string;
  clienteId?: number;
  clienteNombre: string;
  listaPrecioId: number;
  estado: EstadoPresupuesto;
  items: ItemPresupuesto[];
  subtotalLista: number;
  descuentosAplicados: DescuentoAplicadoSnapshot[];
  impuestosMonto: number;
  totalFinal: number;
  condicionesPago: string;
  plazoEntrega: string;
  observaciones?: string;
}