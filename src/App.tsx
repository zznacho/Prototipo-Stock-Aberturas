import { useEffect, useState } from 'react';
import { inicializarBaseConSeed } from '@/infrastructure/db/seed';
import { Layout, RutaApp } from '@/presentation/components/Layout';
import { AuthProvider, useAuth } from '@/presentation/context/AuthContext';
import { AdminUsuariosPage } from '@/presentation/pages/AdminUsuariosPage';
import { CatalogoPage } from '@/presentation/pages/CatalogoPage';
import { ClientesPage } from '@/presentation/pages/ClientesPage';
import { CotizadorPage } from '@/presentation/pages/CotizadorPage';
import { DashboardPage } from '@/presentation/pages/DashboardPage';
import { LoginPage } from '@/presentation/pages/LoginPage';
import { RespaldosPage } from '@/presentation/pages/RespaldosPage';

function AppContenido() {
  const { usuarioActual, puede } = useAuth();
  const [rutaActual, setRutaActual] = useState<RutaApp>('dashboard');
  const [dbLista, setDbLista] = useState(false);
  const [errorDb, setErrorDb] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    async function prepararDb() {
      try {
        await inicializarBaseConSeed();
        if (activo) setDbLista(true);
      } catch (err) {
        if (activo) {
          setErrorDb(
            err instanceof Error
              ? err.message
              : 'No se pudo inicializar la base local.'
          );
        }
      }
    }
    prepararDb();
    return () => {
      activo = false;
    };
  }, []);

  if (errorDb) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 p-4 text-white">
        <div className="max-w-md bg-slate-800 border border-rose-500/40 rounded-xl p-6 space-y-2">
          <h1 className="text-lg font-bold text-rose-400">
            Error de almacenamiento local
          </h1>
          <p className="text-sm text-slate-300">{errorDb}</p>
        </div>
      </div>
    );
  }

  if (!dbLista) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-slate-200 text-sm">
        Inicializando base de datos local...
      </div>
    );
  }

  if (!usuarioActual) {
    return <LoginPage />;
  }

  const renderPagina = () => {
    switch (rutaActual) {
      case 'dashboard':
        return <DashboardPage onIrARuta={setRutaActual} />;
      case 'catalogo':
        return <CatalogoPage />;
      case 'cotizador':
        return puede('crear_presupuestos') ? (
          <CotizadorPage />
        ) : (
          <DashboardPage onIrARuta={setRutaActual} />
        );
      case 'clientes':
        return puede('gestionar_clientes_y_cobros') ||
          puede('crear_presupuestos') ? (
          <ClientesPage />
        ) : (
          <DashboardPage onIrARuta={setRutaActual} />
        );
      case 'respaldos':
        return puede('exportar_importar_respaldos') ? (
          <RespaldosPage />
        ) : (
          <DashboardPage onIrARuta={setRutaActual} />
        );
      case 'usuarios':
        return puede('gestionar_usuarios_y_roles') ? (
          <AdminUsuariosPage />
        ) : (
          <DashboardPage onIrARuta={setRutaActual} />
        );
      default:
        return <DashboardPage onIrARuta={setRutaActual} />;
    }
  };

  return (
    <Layout rutaActual={rutaActual} onCambiarRuta={setRutaActual}>
      {renderPagina()}
    </Layout>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppContenido />
    </AuthProvider>
  );
}

export default App;