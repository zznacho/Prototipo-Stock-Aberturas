import Dexie, { Table } from 'dexie';
import { Cliente, MovimientoCta } from '@/domain/entities/cliente';
import { MovimientoStock } from '@/domain/entities/movimiento-stock';
import { ListaPrecio, ReglaDescuento } from '@/domain/entities/precio';
import { Presupuesto } from '@/domain/entities/presupuesto';
import { Producto } from '@/domain/entities/producto';
import { ConfiguracionRol, RolBase, Usuario } from '@/domain/entities/usuario';

export class AberturasDatabase extends Dexie {
  usuarios!: Table<Usuario, number>;
  configuracionRoles!: Table<ConfiguracionRol, RolBase>;
  productos!: Table<Producto, number>;
  listasPrecios!: Table<ListaPrecio, number>;
  reglasDescuento!: Table<ReglaDescuento, number>;
  clientes!: Table<Cliente, number>;
  movimientosCta!: Table<MovimientoCta, number>;
  presupuestos!: Table<Presupuesto, number>;
  movimientosStock!: Table<MovimientoStock, number>;

  constructor() {
    super('GestionStockAberturasDB');

    this.version(1).stores({
      usuarios: '++id, &username, rol, activo',
      configuracionRoles: '&rol',
      productos: '++id, &codigoPropio, material, tipoVenta, esAMedida, activo',
      listasPrecios: '++id, nombre, activa',
      reglasDescuento: '++id, tipo, activa',
      clientes: '++id, nombre, cuitDni, listaPrecioId',
      movimientosCta: '++id, clienteId, presupuestoId, usuarioId, tipo, fecha',
      presupuestos: '++id, &numero, usuarioId, clienteId, estado, fechaEmision, fechaVencimiento',
      movimientosStock: '++id, productoId, usuarioId, presupuestoId, tipo, fecha',
    });
  }
}

export const db = new AberturasDatabase();