import { alerta, esc, mascaraCPF } from '../common.js';
import { consultarPorCpf } from '../dados.js';
import { url } from '../url.js';
const gerarComprovante = async (insc) => (await import('../pdf.js')).gerarComprovante(insc);
import { categoriaPorId } from '../../../../shared/config.js';
import { validarCPF, somenteDigitos, formatarCPF, formatarCelular, formatarData } from '../../../../shared/validators.js';

const $ = (id) => document.getElementById(id);
const inputCpf = $('cpf');
const resultados = $('resultados');
let encontradas = [];
let cpfConsultado = '';

mascaraCPF(inputCpf);

function linha(rotulo, valor) {
  return `<div class="col-6 col-md-4"><div class="small text-secondary text-uppercase fw-semibold">${rotulo}</div><div class="fw-semibold">${esc(valor)}</div></div>`;
}

function renderizar() {
  resultados.innerHTML = encontradas
    .map((i, idx) => {
      const cat = categoriaPorId(i.categoria);
      const kids = i.categoria === 'KIDS';
      return `
      <article class="cartao-form">
        <div class="d-flex justify-content-between align-items-start gap-3 flex-wrap">
          <div>
            <div class="small text-secondary text-uppercase fw-semibold">Nº de inscrição</div>
            <div class="numero-inscricao" style="font-size:3.5rem">${esc(i.numero)}</div>
          </div>
          <span class="badge text-bg-primary fs-6">${esc(cat?.nome ?? i.categoria)}</span>
        </div>
        <h2 class="fs-3 mt-2">${esc(i.nome)}</h2>
        <div class="row g-3 mt-1">
          ${linha(kids ? 'CPF da criança' : 'CPF', formatarCPF(i.cpf))}
          ${linha('Nascimento', formatarData(i.nascimento))}
          ${linha('Sexo', i.sexo === 'F' ? 'Feminino' : 'Masculino')}
          ${kids ? linha('Responsável', i.responsavelNome) + linha('CPF do responsável', formatarCPF(i.responsavelCpf)) : ''}
          ${linha(kids ? 'Contato do responsável' : 'Celular', formatarCelular(i.celular))}
          ${i.camiseta ? linha('Tamanho da camiseta', i.camiseta) : ''}
        </div>
        <div class="d-flex flex-column flex-sm-row gap-2 mt-4">
          <button class="btn btn-primary btn-lg flex-fill" data-acao="pdf" data-idx="${idx}"><i class="bi bi-printer"></i> Imprimir comprovante</button>
          <button class="btn btn-outline-primary btn-lg flex-fill" data-acao="editar" data-idx="${idx}"><i class="bi bi-pencil"></i> Editar</button>
        </div>
      </article>`;
    })
    .join('');
}

async function consultar(cpf) {
  alerta($('alerta'), '');
  resultados.innerHTML = '';
  if (!validarCPF(cpf)) {
    alerta($('alerta'), 'Informe um CPF válido.');
    return;
  }
  const btn = $('btn-consultar');
  btn.disabled = true;
  try {
    encontradas = await consultarPorCpf(cpf);
    cpfConsultado = somenteDigitos(cpf);
    if (!encontradas.length) {
      alerta($('alerta'), 'Nenhuma inscrição encontrada para este CPF.', 'warning');
    }
    renderizar();
  } catch (e) {
    alerta($('alerta'), e.message);
  } finally {
    btn.disabled = false;
  }
}

$('form-consulta').addEventListener('submit', (e) => {
  e.preventDefault();
  consultar(inputCpf.value);
});

resultados.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-acao]');
  if (!btn) return;
  const insc = encontradas[Number(btn.dataset.idx)];
  if (btn.dataset.acao === 'pdf') gerarComprovante(insc);
  if (btn.dataset.acao === 'editar') {
    sessionStorage.setItem('editarInscricao', JSON.stringify({ numero: insc.numero, cpfConsulta: cpfConsultado }));
    location.href = url('/inscricao');
  }
});

// Volta da edição já com o CPF carregado
const cpfSalvo = sessionStorage.getItem('consultaCpf');
if (cpfSalvo) {
  sessionStorage.removeItem('consultaCpf');
  inputCpf.value = formatarCPF(cpfSalvo);
  consultar(cpfSalvo).then(() => {
    if (encontradas.length) alerta($('alerta'), 'Inscrição atualizada com sucesso.', 'success');
  });
}
