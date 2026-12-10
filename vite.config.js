import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  server: { port: 5181, host: true },   // host: abre na rede local pra testar o emulador no celular
  build: {
    chunkSizeWarningLimit: 700,   // o chunk grande é o three.js, carregado só quando o 3D aparece
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        detalhes: resolve(import.meta.dirname, 'detalhes.html'),
        modelo: resolve(import.meta.dirname, 'modelo.html'),
        compras: resolve(import.meta.dirname, 'compras.html'),
        manual: resolve(import.meta.dirname, 'manual.html'),
      },
    },
  },
});
