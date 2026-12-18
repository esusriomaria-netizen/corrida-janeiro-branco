// No GitHub Pages o site fica em /corrida-janeiro-branco/. Este atalho põe esse prefixo nos endereços.
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
// Páginas ganham a barra final (/evento/), como o GitHub Pages espera; arquivos (/img/x.png) não.
export const url = (caminho) => base + caminho + (/\.|\/$/.test(caminho) ? '' : '/');
export const caminhoAtual = () => location.pathname.slice(base.length).replace(/\/(index\.html)?$/, '') || '/';
