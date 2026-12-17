import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const raiz = fileURLToPath(new URL('.', import.meta.url));

// Páginas do site (cada uma é uma pasta com index.html dentro de /client)
const PAGINAS = ['inscricao', 'consulta', 'evento', 'categorias', 'adm'];

export default defineConfig({
  root: 'client',
  publicDir: 'public',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(raiz, 'client/index.html'),
        ...Object.fromEntries(PAGINAS.map((p) => [p, resolve(raiz, `client/${p}/index.html`)])),
      },
    },
  },
  server: {
    port: 5173,
    host: true, // libera acesso pelo IP da rede (testar no celular no mesmo Wi-Fi)
    proxy: { '/api': 'http://localhost:3001' },
  },
  preview: {
    proxy: { '/api': 'http://localhost:3001' },
  },
  plugins: [
    {
      // Permite acessar /adm, /evento etc. sem a barra no final durante o desenvolvimento
      name: 'urls-limpas',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          const [caminho, query] = req.url.split('?');
          if (PAGINAS.includes(caminho.replace(/^\//, ''))) {
            req.url = `${caminho}/${query ? `?${query}` : ''}`;
          }
          next();
        });
      },
    },
  ],
  css: {
    preprocessorOptions: {
      scss: {
        quietDeps: true,
        silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'mixed-decls', 'if-function'],
      },
    },
  },
});
