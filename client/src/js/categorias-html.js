// Bloco com a descrição das categorias (usado em /evento e /categorias)
import { CATEGORIAS } from '../../../shared/config.js';
import { descreverFaixa } from '../../../shared/validators.js';
import { esc } from './common.js';
import { url } from './url.js';

export function htmlCategorias() {
  return CATEGORIAS.map(
    (c, i) => `
    <article class="categoria-detalhe" id="${c.id.toLowerCase()}">
      <div class="row g-0">
        <div class="col-md-5 ${i % 2 ? 'order-md-2' : ''}">
          <!-- IMAGEM: ${c.imagem.replace('/img/', '')} — 800 x 600 px (4:3) -->
          <img src="${url(c.imagem)}" alt="Categoria ${esc(c.nome)}" loading="lazy" width="800" height="600">
        </div>
        <div class="col-md-7 p-4">
          <span class="faixa-idade">${esc(descreverFaixa(c))}</span>
          <h3 class="mt-2 mb-1">${esc(c.nome)}</h3>
          <div class="text-primary fw-semibold mb-3">${esc(c.publico)}</div>
          ${c.id === 'KIDS' ? '' : `<p class="mb-2"><strong>Perfil indicado:</strong> ${esc(c.perfil)}</p>`}
          <p class="mb-0"><strong>Como funciona:</strong> ${esc(c.comoFunciona)}</p>
        </div>
      </div>
    </article>`,
  ).join('');
}
