import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  FileSpreadsheet,
  Users,
  DatabaseBackup,
  ShieldCheck,
  LogOut,
  Wifi,
  WifiOff,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '@/presentation/context/AuthContext';

export type RutaApp =
  | 'dashboard'
  | 'catalogo'
  | 'cotizador'
  | 'clientes'
  | 'respaldos'
  | 'usuarios';

interface LayoutProps {
  rutaActual: RutaApp;
  onCambiarRuta: (ruta: RutaApp) => void;
  children: React.ReactNode;
}

export function Layout({ rutaActual, onCambiarRuta, children }: LayoutProps) {
  const { usuarioActual, configuracionRol, cerrarSesion, puede } = useAuth();
  const [online, setOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const itemsMenu: {
    id: RutaApp;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
  }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
      visible: true,
    },
    {
      id: 'catalogo',
      label: 'Catálogo y Stock',
      icon: <Package className="w-4 h-4" />,
      visible: true,
    },
    {
      id: 'cotizador',
      label: 'Presupuestos',
      icon: <FileSpreadsheet className="w-4 h-4" />,
      visible: puede('crear_presupuestos'),
    },
    {
      id: 'clientes',
      label: 'Clientes / Cta. Cte.',
      icon: <Users className="w-4 h-4" />,
      visible: puede('gestionar_clientes_y_cobros') || puede('crear_presupuestos'),
    },
    {
      id: 'respaldos',
      label: 'CSV / Excel',
      icon: <DatabaseBackup className="w-4 h-4" />,
      visible: puede('exportar_importar_respaldos'),
    },
    {
      id: 'usuarios',
      label: 'Usuarios y Roles',
      icon: <ShieldCheck className="w-4 h-4" />,
      visible: puede('gestionar_usuarios_y_roles'),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-slate-900 text-slate-100 flex flex-col justify-between shrink-0 no-print">
        <div>
          <div className="p-4 border-b border-slate-800">
            <p className="text-xs uppercase tracking-wider text-amber-400 font-semibold">
              Offline-First PWA
            </p>
            <h1 className="text-base font-bold text-white mt-0.5">
              Stock Aberturas
            </h1>
          </div>

          <nav className="p-2 space-y-1">
            {itemsMenu
              .filter((item) => item.visible)
              .map((item) => {
                const activa = rutaActual === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCambiarRuta(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      activa
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Conexión:</span>
            {online ? (
              <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                <Wifi className="w-3.5 h-3.5" /> Online
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                <WifiOff className="w-3.5 h-3.5" /> Sin conexión
              </span>
            )}
          </div>

          {usuarioActual && (
            <div className="bg-slate-800/80 rounded-lg p-2.5">
              <p className="text-sm font-semibold text-white truncate">
                {usuarioActual.nombre}
              </p>
              <p className="text-xs text-slate-400">
                {configuracionRol?.nombreVisible ?? usuarioActual.rol}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={cerrarSesion}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Bloquear / Salir</span>
          </button>
        </div>
      </aside>

      {/* Contenido principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {usuarioActual?.debeCambiarPin && (
          <div className="bg-amber-100 border-b border-amber-300 text-amber-950 px-4 py-2.5 text-xs sm:text-sm flex items-center gap-2 no-print">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
            <span>
              Tenés un PIN temporal asignado. Te recomendamos cambiarlo en{' '}
              <strong>Usuarios y Roles</strong>.
            </span>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}