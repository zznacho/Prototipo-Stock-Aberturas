export interface ListaPrecio {
  id?: number;
  nombre: string;
  multiplicador: number;
  activa: boolean;
}

export type TipoReglaDescuento = 'volumen' | 'cliente' | 'pronto_pago' | 'campana';

export interface ReglaDescuento {
  id?: number;
  nombre: string;
  tipo: TipoReglaDescuento;
  porcentaje: number;
  minimoUnidades?: number;
  fechaInicio?: string;
  fechaFin?: string;
  activa: boolean;
}