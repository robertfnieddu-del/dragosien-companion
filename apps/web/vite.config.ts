import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    includeAssets: [],
    manifest: {
      name: 'Dragosien Companion', short_name: 'Dragosien',
      description: 'Dein persönlicher Wirtschaftsberater für Dragosien.',
      theme_color: '#101a22', background_color: '#101a22', display: 'standalone',
      start_url: '/', icons: []
    }
  })],
  server: { port: 5173 }
});
