import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Lokalnie frontend (5173) przekazuje /api i /health do backendu (3000) — jeden origin,
// więc nie potrzebujemy CORS ani lokalnie, ani na Azure (tam backend serwuje zbudowany frontend).
export default defineConfig({
  plugins: [react()],
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:3000',
      '/health': 'http://localhost:3000',
    },
  },
  build: {
    outDir: 'dist',
    // Bez map źródeł w produkcji — nie publikujemy kodu źródłowego.
    sourcemap: false,
    // Fluent UI + MSAL to ok. 1 MB przed kompresją (~280 kB gzip). Dla aplikacji wewnętrznej to akceptowalne.
    chunkSizeWarningLimit: 1500,
  },
});
