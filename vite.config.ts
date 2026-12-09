import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo-negocio.png'],
      manifest: {
        name: 'Gestión de Stock Aberturas',
        short_name: 'Stock Aberturas',
        description: 'PWA offline-first de stock, presupuestos y cuenta corriente para aberturas de chapa y aluminio',
        theme_color: '#1e293b',
        background_color: '#f8fafc',
        display: 'standalone',
        icons: [
          {
            src: 'logo-negocio.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'logo-negocio.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  }
});