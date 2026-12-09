import { useMemo } from 'react';
import { AutenticarUsuarioUseCase } from '@/application/auth/autenticarUsuario';
import { ConfigurarPermisosRolUseCase } from '@/application/auth/configurarPermisosRol';
import { GestionarUsuariosUseCase } from '@/application/auth/gestionarUsuarios';
import { AjustarStockUseCase } from '@/application/catalogo/ajustarStock';
import { GuardarProductoUseCase } from '@/application/catalogo/guardarProducto';
import { ObtenerStockValorizadoUseCase } from '@/application/catalogo/obtenerStockValorizado';
import { ObtenerEstadoCuentaUseCase } from '@/application/cuenta-corriente/obtenerEstadoCuenta';
import { RegistrarAnticipoOPagoUseCase } from '@/application/cuenta-corriente/registrarAnticipoOPago';
import { GuardarListaPrecioUseCase } from '@/application/precios/guardarListaPrecio';
import { GuardarReglaDescuentoUseCase } from '@/application/precios/guardarReglaDescuento';
import { AprobarPresupuestoUseCase } from '@/application/presupuestos/aprobarPresupuesto';
import { CrearPresupuestoUseCase } from '@/application/presupuestos/crearPresupuesto';
import { RecalcularPresupuestoVencidoUseCase } from '@/application/presupuestos/recalcularPresupuestoVencido';
import { ExportarDatosExcelCsvUseCase } from '@/application/respaldos/exportarDatosExcelCsv';
import { ImportarCatalogoCsvUseCase } from '@/application/respaldos/importarCatalogoCsv';
import { DexieClienteRepository } from '@/infrastructure/repositories/DexieClienteRepository';
import { DexieMovimientoStockRepository } from '@/infrastructure/repositories/DexieMovimientoStockRepository';
import { DexiePrecioRepository } from '@/infrastructure/repositories/DexiePrecioRepository';
import { DexiePresupuestoRepository } from '@/infrastructure/repositories/DexiePresupuestoRepository';
import { DexieProductoRepository } from '@/infrastructure/repositories/DexieProductoRepository';
import { DexieUsuarioRepository } from '@/infrastructure/repositories/DexieUsuarioRepository';

export function useAppServices() {
  return useMemo(() => {
    const usuarioRepo = new DexieUsuarioRepository();
    const productoRepo = new DexieProductoRepository();
    const precioRepo = new DexiePrecioRepository();
    const clienteRepo = new DexieClienteRepository();
    const presupuestoRepo = new DexiePresupuestoRepository();
    const movimientoStockRepo = new DexieMovimientoStockRepository();

    return {
      repos: {
        usuarioRepo,
        productoRepo,
        precioRepo,
        clienteRepo,
        presupuestoRepo,
        movimientoStockRepo,
      },
      auth: {
        autenticar: new AutenticarUsuarioUseCase(usuarioRepo),
        gestionarUsuarios: new GestionarUsuariosUseCase(usuarioRepo),
        configurarPermisos: new ConfigurarPermisosRolUseCase(usuarioRepo),
      },
      catalogo: {
        guardarProducto: new GuardarProductoUseCase(productoRepo),
        ajustarStock: new AjustarStockUseCase(productoRepo, movimientoStockRepo),
        obtenerStockValorizado: new ObtenerStockValorizadoUseCase(productoRepo),
      },
      precios: {
        guardarListaPrecio: new GuardarListaPrecioUseCase(precioRepo),
        guardarReglaDescuento: new GuardarReglaDescuentoUseCase(precioRepo),
      },
      presupuestos: {
        crearPresupuesto: new CrearPresupuestoUseCase(
          presupuestoRepo,
          productoRepo,
          precioRepo,
          clienteRepo
        ),
        recalcularVencido: new RecalcularPresupuestoVencidoUseCase(
          presupuestoRepo,
          productoRepo,
          precioRepo
        ),
        aprobarPresupuesto: new AprobarPresupuestoUseCase(
          presupuestoRepo,
          productoRepo,
          movimientoStockRepo,
          clienteRepo
        ),
      },
      cuentaCorriente: {
        registrarPago: new RegistrarAnticipoOPagoUseCase(clienteRepo),
        obtenerEstadoCuenta: new ObtenerEstadoCuentaUseCase(clienteRepo),
      },
      respaldos: {
        exportar: new ExportarDatosExcelCsvUseCase(
          productoRepo,
          clienteRepo,
          presupuestoRepo
        ),
        importarCatalogo: new ImportarCatalogoCsvUseCase(productoRepo),
      },
    };
  }, []);
}