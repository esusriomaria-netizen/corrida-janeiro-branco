// Código compartilhado por todas as páginas: estilos, cabeçalho, rodapé e utilitários.
import '@fontsource/barlow/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import '../styles/main.scss';
import 'bootstrap/js/dist/collapse';
import { EVENTO } from '../../../shared/config.js';
import { formatarCPF, formatarCelular } from '../../../shared/validators.js';
import { url, caminhoAtual } from './url.js';

export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const LINKS = [
  { href: '/', texto: 'Início' },
  { href: '/inscricao', texto: 'Inscrever-se' },
  { href: '/consulta', texto: 'Consultar inscrição' },
  { href: '/evento', texto: 'O evento' },
  { href: '/categorias', texto: 'Categorias' },
];

function renderizarLayout() {
  const atual = caminhoAtual();
  const header = document.getElementById('site-header');
  if (header) {
    header.innerHTML = `
      <nav class="navbar navbar-expand-lg site-nav sticky-top border-bottom">
        <div class="container">
          <a class="navbar-brand d-flex align-items-center gap-2" href="${url('/')}">
            <img src="${url('/img/logo-sm.png')}" alt="" width="38" height="42">
            <span class="brand-text">Janeiro Branco<small>3ª Corrida · 5 km</small></span>
          </a>
          <button class="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#menu"
            aria-controls="menu" aria-expanded="false" aria-label="Abrir menu">
            <span class="navbar-toggler-icon"></span>
          </button>
          <div class="collapse navbar-collapse" id="menu">
            <ul class="navbar-nav ms-auto">
              ${LINKS.map(
                (l) => `<li class="nav-item"><a class="nav-link ${atual === l.href ? 'active' : ''}" href="${url(l.href)}"
                  ${atual === l.href ? 'aria-current="page"' : ''}>${l.texto}</a></li>`,
              ).join('')}
            </ul>
          </div>
        </div>
      </nav>`;
  }
  const footer = document.getElementById('site-footer');
  if (footer) {
    footer.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="row g-4 align-items-center">
            <div class="col-md-4 d-flex align-items-center gap-3">
              <img src="${url('/img/logo-sm.png')}" alt="Logo da 3ª Corrida Janeiro Branco">
              <div>
                <div class="titulo">${EVENTO.titulo}</div>
                <div>${EVENTO.dataCorridaBR} · Concentração ${EVENTO.concentracao} · ${EVENTO.local}</div>
              </div>
            </div>
            <div class="col-md-4">
              <div class="titulo mb-1">Realização</div>
              <div>${EVENTO.realizacao}</div>
            </div>
            <div class="col-md-4 d-flex flex-column gap-1">
              <a href="${url('/inscricao')}"><i class="bi bi-chevron-right"></i> Inscrever-se</a>
              <a href="${url('/consulta')}"><i class="bi bi-chevron-right"></i> Consultar inscrição</a>
              <a href="${url('/evento')}"><i class="bi bi-chevron-right"></i> Informações do evento</a>
            </div>
          </div>
          <hr class="border-secondary my-4">
          <div class="small">Janeiro Branco · mês de conscientização sobre a saúde mental.</div>
        </div>
      </footer>`;
  }
}

// Selo com a situação das inscrições
export function htmlStatus(status) {
  if (!status) return '';
  if (status.emTeste) {
    return '<span class="status-pill"><span class="ponto"></span>Modo teste: inscrições ainda não valem</span>';
  }
  if (status.abertas) {
    return `<span class="status-pill aberta"><span class="ponto"></span>Inscrições abertas até ${EVENTO.fimInscricoesBR}</span>`;
  }
  if (status.fase === 'antes') {
    return `<span class="status-pill"><span class="ponto"></span>Inscrições de ${EVENTO.inicioInscricoesBR} a ${EVENTO.fimInscricoesBR}</span>`;
  }
  return `<span class="status-pill"><span class="ponto"></span>Inscrições encerradas</span>`;
}

// Máscaras de digitação
export function mascaraCPF(input) {
  input.addEventListener('input', () => (input.value = formatarCPF(input.value)));
}
export function mascaraCelular(input) {
  input.addEventListener('input', () => (input.value = formatarCelular(input.value)));
}

export function alerta(container, mensagem, tipo = 'danger') {
  container.innerHTML = mensagem
    ? `<div class="alert alert-${tipo} d-flex gap-2 align-items-start" role="alert">
         <i class="bi ${tipo === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill'} mt-1"></i>
         <div>${esc(mensagem)}</div></div>`
    : '';
}

renderizarLayout();
