import { esc, htmlStatus } from '../common.js';
import { obterStatus, obterEstatisticas } from '../dados.js';
import { htmlCategorias } from '../categorias-html.js';
import { EVENTO } from '../../../../shared/config.js';

const $ = (id) => document.getElementById(id);

obterStatus().then((s) => ($('status').innerHTML = htmlStatus(s)));

const info = [
  ['bi-flag', 'Evento', `${EVENTO.titulo}`],
  ['bi-calendar-event', 'Dia da corrida', EVENTO.dataCorridaBR],
  ['bi-clock', 'Concentração', EVENTO.concentracao],
  ['bi-geo-alt', 'Local', EVENTO.local],
  ['bi-signpost-2', 'Percurso', EVENTO.percurso],
  ['bi-pencil-square', 'Inscrições', `${EVENTO.inicioInscricoesBR} a ${EVENTO.fimInscricoesBR}`],
  ['bi-building', 'Realização', EVENTO.realizacao],
];
$('info').innerHTML = info
  .map(
    ([icone, rotulo, valor], i) => `
    <div class="${i === info.length - 1 ? 'col-12' : 'col-12 col-sm-6 col-lg-4'}">
      <div class="info-card">
        <i class="bi ${icone}"></i>
        <div class="rotulo mt-2">${rotulo}</div>
        <div class="valor">${esc(valor)}</div>
      </div>
    </div>`,
  )
  .join('');

$('categorias').innerHTML = htmlCategorias();

function cartao(numero, legenda) {
  return `<div class="col-6 col-md-4 col-lg-2"><div class="estatistica"><div class="numero">${numero}</div><div class="legenda">${legenda}</div></div></div>`;
}

obterEstatisticas()
  .then((s) => {
    if (!s.total) {
      $('estatisticas').innerHTML = '<div class="col-12 text-center opacity-75">As curiosidades aparecem assim que as primeiras inscrições forem feitas. Seja o primeiro!</div>';
      return;
    }
    $('estatisticas').innerHTML = [
      cartao(s.total, 'Inscritos'),
      cartao(s.mulheres, 'Mulheres'),
      cartao(s.homens, 'Homens'),
      cartao(s.criancas, 'Crianças (Kids)'),
      cartao(`${s.maisVelho}<small class="fs-6"> anos</small>`, 'Mais experiente'),
      cartao(`${s.maisNovo}<small class="fs-6"> anos</small>`, 'Mais jovem'),
    ].join('');
  })
  .catch(() => {
    $('estatisticas').innerHTML = '<div class="col-12 text-center opacity-75">Não foi possível carregar as curiosidades agora.</div>';
  });
