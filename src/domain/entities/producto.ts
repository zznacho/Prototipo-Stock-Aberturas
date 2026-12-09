export type MaterialProducto = 'aluminio' | 'chapa' | 'insumo';
export type TipoVenta = 'unidad' | 'm2' | 'metro_lineal';

export interface Producto {
  id?: number;
  codigoPropio: string;
  nombre: string;
  material: MaterialProducto;
  tipoVenta: TipoVenta;
  esAMedida: boolean;
  atributosBase?: string;
  costoBase: number;
  precioBase: number;
  stockActual: number;
  stockMinimo: number;
  imagenThumb?: string;
  activo: boolean;
}