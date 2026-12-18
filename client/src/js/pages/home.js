import { htmlStatus, esc } from '../common.js';
import { obterStatus } from '../dados.js';
import { url } from '../url.js';
import { EVENTO, CATEGORIAS } from '../../../../shared/config.js';
import { descreverFaixa } from '../../../../shared/validators.js';

obterStatus().then((s) => (document.getElementById('status').innerHTML = htmlStatus(s)));

const itens = [
  `<i class="bi bi-calendar-event"></i> ${EVENTO.dataCorridaBR}`,
  `<i class="bi bi-clock"></i> Concentração ${EVENTO.concentracao}`,
  `<i class="bi bi-geo-alt"></i> ${EVENTO.local}`,
  `<i class="bi bi-signpost-2"></i> ${EVENTO.percurso}`,
  `<i class="bi bi-heart-pulse"></i> Janeiro Branco`,
];
// conteúdo duplicado para a animação contínua
document.getElementById('faixa').innerHTML = [...itens, ...itens, ...itens, ...itens].map((t) => `<span>${t}</span>`).join('');

const cards = [
  ['bi-calendar-event', 'Data', EVENTO.dataCorridaBR],
  ['bi-clock', 'Concentração', EVENTO.concentracao],
  ['bi-geo-alt', 'Local', EVENTO.local],
  ['bi-signpost-2', 'Percurso', EVENTO.percurso],
];
document.getElementById('info-rapida').innerHTML = cards
  .map(
    ([icone, rotulo, valor]) => `
    <div class="col-6 col-lg-3">
      <div class="info-card">
        <i class="bi ${icone}"></i>
        <div class="rotulo mt-2">${rotulo}</div>
        <div class="valor">${esc(valor)}</div>
      </div>
    </div>`,
  )
  .join('');

document.getElementById('categorias').innerHTML = CATEGORIAS.map(
  (c) => `
  <div class="col-6 col-lg-3">
    <a href="${url('/categorias')}#${c.id.toLowerCase()}" class="categoria-card d-block text-white">
      <img src="${url(c.imagem)}" alt="Categoria ${esc(c.nome)}" loading="lazy" width="800" height="600">
      <div class="conteudo">
        <h3>${esc(c.nome)}</h3>
        <div class="publico">${esc(descreverFaixa(c))}</div>
      </div>
    </a>
  </div>`,
).join('');
