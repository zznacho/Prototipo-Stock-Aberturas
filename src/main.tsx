import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

function AppInicial() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-800">
          Prototipo-Stock-Aberturas
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Estructura base lista. Avanzando paso a paso con Clean Architecture.
        </p>
      </div>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppInicial />
  </React.StrictMode>
);