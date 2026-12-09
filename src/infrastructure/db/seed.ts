import { Cliente } from '@/domain/entities/cliente';
import { ListaPrecio, ReglaDescuento } from '@/domain/entities/precio';
import { Producto } from '@/domain/entities/producto';
import { rolesPorDefecto } from '@/domain/rules/permisos.rules';
import { hashearPin } from '@/infrastructure/security/pinHasher';
import { db } from './appDatabase';

export async function inicializarBaseConSeed(): Promise<void> {
  await db.open();

  const rolesExistentes = await db.configuracionRoles.count();
  if (rolesExistentes === 0) {
    await db.configuracionRoles.bulkPut(rolesPorDefecto());
  }

  const usuariosExistentes = await db.usuarios.count();
  if (usuariosExistentes === 0) {
    const ahora = new Date().toISOString();
    const pinAdminHash = await hashearPin('1234');
    const pinVendedorHash = await hashearPin('1111');

    await db.usuarios.bulkAdd([
      {
        nombre: 'Administrador General',
        username: 'admin',
        pinHash: pinAdminHash,
        rol: 'admin',
        activo: true,
        debeCambiarPin: false,
        creadoEn: ahora,
        actualizadoEn: ahora,
      },
      {
        nombre: 'Vendedor Mostrador',
        username: 'vendedor',
        pinHash: pinVendedorHash,
        rol: 'vendedor',
        activo: true,
        debeCambiarPin: false,
        creadoEn: ahora,
        actualizadoEn: ahora,
      },
    ]);
  }

  const listasExistentes = await db.listasPrecios.count();
  let listaMinoristaId = 1;
  if (listasExistentes === 0) {
    listaMinoristaId = await db.listasPrecios.add({
      nombre: 'Minorista',
      multiplicador: 1.0,
      activa: true,
    });
    await db.listasPrecios.bulkAdd([
      {
        nombre: 'Mayorista / Gremio',
        multiplicador: 0.85,
        activa: true,
      },
      {
        nombre: 'Distribuidor',
        multiplicador: 0.75,
        activa: true,
      },
    ]);
  } else {
    const primera = await db.listasPrecios.toCollection().first();
    if (primera?.id) listaMinoristaId = primera.id;
  }

  const descuentosExistentes = await db.reglasDescuento.count();
  if (descuentosExistentes === 0) {
    const reglasIniciales: ReglaDescuento[] = [
      {
        nombre: 'Volumen (+5 unidades)',
        tipo: 'volumen',
        porcentaje: 10,
        minimoUnidades: 5,
        activa: true,
      },
      {
        nombre: 'Pronto Pago / Efectivo',
        tipo: 'pronto_pago',
        porcentaje: 5,
        activa: true,
      },
    ];
    await db.reglasDescuento.bulkAdd(reglasIniciales);
  }

  const productosExistentes = await db.productos.count();
  if (productosExistentes === 0) {
    const productosIniciales: Producto[] = [
      {
        codigoPropio: 'CHP-PUE-080',
        nombre: 'Puerta Placa Chapa 18 Estándar (0.80 × 2.00)',
        material: 'chapa',
        tipoVenta: 'unidad',
        esAMedida: false,
        atributosBase: 'Chapa 18, marco cajón, cerradura simple',
        costoBase: 95000,
        precioBase: 145000,
        stockActual: 8,
        stockMinimo: 3,
        activo: true,
      },
      {
        codigoPropio: 'ALU-MOD-MED',
        nombre: 'Ventana Corrediza Línea Módena a Medida',
        material: 'aluminio',
        tipoVenta: 'm2',
        esAMedida: true,
        atributosBase: 'Línea Módena, cotización por m² según medida',
        costoBase: 78000,
        precioBase: 120000,
        stockActual: 0,
        stockMinimo: 0,
        activo: true,
      },
      {
        codigoPropio: 'ALU-PER-ML',
        nombre: 'Perfil Aluminio Guía / Burlete por Metro Lineal',
        material: 'aluminio',
        tipoVenta: 'metro_lineal',
        esAMedida: true,
        atributosBase: 'Cotización por perímetro lineal (ml)',
        costoBase: 4200,
        precioBase: 6800,
        stockActual: 60,
        stockMinimo: 15,
        activo: true,
      },
      {
        codigoPropio: 'INS-SIL-001',
        nombre: 'Silicona Neutro Transparente 280ml',
        material: 'insumo',
        tipoVenta: 'unidad',
        esAMedida: false,
        atributosBase: 'Sellador para aberturas y vidrios',
        costoBase: 3500,
        precioBase: 5900,
        stockActual: 2,
        stockMinimo: 6,
        activo: true,
      },
    ];
    await db.productos.bulkAdd(productosIniciales);
  }

  const clientesExistentes = await db.clientes.count();
  if (clientesExistentes === 0) {
    const clientesIniciales: Cliente[] = [
      {
        nombre: 'Consumidor Final / Mostrador',
        listaPrecioId: listaMinoristaId,
        saldoCtaCte: 0,
      },
      {
        nombre: 'Constructora del Valle SRL',
        telefono: '264-555-0192',
        cuitDni: '30-71234567-9',
        listaPrecioId: listaMinoristaId,
        saldoCtaCte: 0,
      },
    ];
    await db.clientes.bulkAdd(clientesIniciales);
  }
}

export type { ListaPrecio };