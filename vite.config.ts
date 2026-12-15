import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    port: 5189,
    strictPort: true,
    host: true,
    allowedHosts: true,
    open: false,
  },
  preview: {
    port: 5189,
    strictPort: true,
    host: true,
    allowedHosts: true,
  },
});
