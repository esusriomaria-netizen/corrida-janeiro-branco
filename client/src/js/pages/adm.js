import Modal from 'bootstrap/js/dist/modal';
import { api, alerta, esc } from '../common.js';
const pdf = () => import('../pdf.js');
const gerarComprovante = async (insc) => (await pdf()).gerarComprovante(insc);
const gerarRelacao = async (lista, opcoes) => (await pdf()).gerarRelacao(lista, opcoes);
import {
  CATEGORIAS, categoriaPorId, TODOS_TAMANHOS, LIMITE_CAMISETAS_PADRAO, ULTIMO_NUMERO_100_PRIMEIROS, ganhaCamiseta, numeroDaPessoa,
} from '../../../../shared/config.js';
import { formatarCPF, formatarCelular, formatarData, somenteDigitos } from '../../../../shared/validators.js';

const $ = (id) => document.getElementById(id);
const CHAVE = 'admToken';
const modalDetalhe = new Modal($('modal-detalhe'));
const modalExcluir = new Modal($('modal-excluir'));

let inscricoes = [];
let aba = 'todos';
let selecionada = null;
let limiteCamisetas = LIMITE_CAMISETAS_PADRAO; // vem da configuração salva no servidor
const temCamiseta = (i) => ganhaCamiseta(i, limiteCamisetas);
const num3 = (n) => String(n).padStart(3, '0');

$('filtro-categoria').insertAdjacentHTML('beforeend', CATEGORIAS.map((c) => `<option value="${c.id}">${esc(c.nome)}</option>`).join(''));

const token = () => localStorage.getItem(CHAVE);

function mostrar(tela) {
  $('tela-login').classList.toggle('d-none', tela !== 'login');
  $('tela-painel').classList.toggle('d-none', tela !== 'painel');
}

async function chamar(caminho, opcoes = {}) {
  try {
    return await api(caminho, { ...opcoes, token: token() });
  } catch (e) {
    if (e.status === 401) {
      localStorage.removeItem(CHAVE);
      mostrar('login');
      alerta($('alerta-login'), e.message, 'warning');
    }
    throw e;
  }
}

// ---------- Login ----------

$('form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('btn-entrar');
  btn.disabled = true;
  try {
    const { token: t } = await api('/adm/login', { metodo: 'POST', corpo: { usuario: $('usuario').value, senha: $('senha').value } });
    localStorage.setItem(CHAVE, t);
    $('senha').value = '';
    alerta($('alerta-login'), '');
    await carregar();
  } catch (err) {
    alerta($('alerta-login'), err.message);
  } finally {
    btn.disabled = false;
  }
});

$('btn-sair').addEventListener('click', () => {
  localStorage.removeItem(CHAVE);
  inscricoes = [];
  mostrar('login');
});

// ---------- Camiseta: liga/desliga e quantidade ----------

function mostrarConfig({ camisetaAtiva, limiteCamisetas: limite }) {
  limiteCamisetas = limite;
  $('limite-camisetas').value = limite;
  $('limite-camisetas').disabled = false;
  $('btn-limite').disabled = false;
  $('limite-info').textContent = limite
    ? `Ganham camiseta as ${limite} primeiras inscrições: do nº 001 ao nº ${num3(numeroDaPessoa(limite))} (13 e 22 são pulados).`
    : 'Nenhuma inscrição ganha camiseta.';
  const chave = $('camiseta-ativa');
  chave.checked = camisetaAtiva;
  chave.disabled = false;
  $('camiseta-estado').innerHTML = camisetaAtiva
    ? '<span class="text-success fw-semibold"><i class="bi bi-check-circle-fill"></i> Ativo:</span> aparece no formulário e é obrigatório.'
    : '<span class="text-danger fw-semibold"><i class="bi bi-x-circle-fill"></i> Desativado:</span> não aparece mais no formulário.';
  if (inscricoes.length) renderizar();
}

$('form-limite').addEventListener('submit', async (e) => {
  e.preventDefault();
  const valor = Number($('limite-camisetas').value);
  if (!Number.isInteger(valor) || valor < 0 || valor > 5000) {
    alerta($('alerta-painel'), 'Informe uma quantidade de camisetas entre 0 e 5000.');
    return;
  }
  $('btn-limite').disabled = true;
  try {
    mostrarConfig(await chamar('/adm/config', { metodo: 'PUT', corpo: { limiteCamisetas: valor } }));
    alerta($('alerta-painel'), `Quantidade de camisetas salva: ${valor}. O aviso do formulário já mostra o novo número.`, 'success');
  } catch (err) {
    alerta($('alerta-painel'), err.message);
  } finally {
    $('btn-limite').disabled = false;
  }
});

$('camiseta-ativa').addEventListener('change', async (e) => {
  const chave = e.target;
  chave.disabled = true;
  try {
    mostrarConfig(await chamar('/adm/config', { metodo: 'PUT', corpo: { camisetaAtiva: chave.checked } }));
  } catch (err) {
    chave.checked = !chave.checked;
    chave.disabled = false;
    alerta($('alerta-painel'), err.message);
  }
});

async function carregar() {
  try {
    chamar('/adm/config').then(mostrarConfig).catch(() => {});
    inscricoes = await chamar('/adm/inscricoes');
    mostrar('painel');
    alerta($('alerta-painel'), '');
    renderizar();
  } catch (e) {
    if (e.status !== 401) {
      mostrar('painel');
      alerta($('alerta-painel'), e.message);
    }
  }
}

function filtradas() {
  const termo = $('busca').value.trim().toLowerCase();
  const digitos = somenteDigitos(termo);
  const cat = $('filtro-categoria').value;
  return inscricoes.filter((i) => {
    if (aba === 'fora' && !i.foraDaFaixa) return false;
    if (cat && i.categoria !== cat) return false;
    if (!termo) return true;
    return (
      i.nome.toLowerCase().includes(termo) ||
      (i.responsavelNome || '').toLowerCase().includes(termo) ||
      (digitos.length > 0 && digitos.length <= 3 && i.numeroInt === Number(digitos)) ||
      (digitos.length >= 4 && (i.cpf.includes(digitos) || (i.responsavelCpf || '').includes(digitos)))
    );
  });
}

function renderizar() {
  const fora = inscricoes.filter((i) => i.foraDaFaixa);
  $('qtd-todos').textContent = inscricoes.length;
  $('qtd-fora').textContent = fora.length;

  const resumo = [
    ['Inscritos', inscricoes.length],
    ['Mulheres', inscricoes.filter((i) => i.sexo === 'F').length],
    ['Homens', inscricoes.filter((i) => i.sexo === 'M').length],
    ...CATEGORIAS.map((c) => [c.nome, inscricoes.filter((i) => i.categoria === c.id).length]),
  ];
  $('resumo').innerHTML = resumo
    .map(([r, v]) => `<div class="col-6 col-md-4 col-xl"><div class="info-card"><div class="rotulo">${esc(r)}</div><div class="valor">${v}</div></div></div>`)
    .join('');

  const comCamiseta = inscricoes.filter(temCamiseta);
  $('camisetas-titulo').textContent = `Camisetas por tamanho (${limiteCamisetas} primeiros: nº 001 a ${num3(numeroDaPessoa(limiteCamisetas))}) · total ${comCamiseta.length}`;
  const porTamanho = TODOS_TAMANHOS.map((t) => [t, comCamiseta.filter((i) => i.camiseta === t).length]).filter(([, q]) => q);
  $('camisetas-tamanhos').innerHTML = porTamanho.length
    ? porTamanho.map(([t, q]) => `<span class="badge text-bg-light border fs-6 fw-semibold">${esc(t)}: <span class="text-primary">${q}</span></span>`).join('')
    : '<span class="text-secondary small">Nenhuma camiseta escolhida ainda.</span>';

  const lista = filtradas();
  $('tabela').innerHTML = lista.length
    ? lista
        .map(
          (i) => `
      <tr data-numero="${esc(i.numero)}" class="${i.foraDaFaixa ? 'table-danger' : ''}">
        <td class="numero">${esc(i.numero)}</td>
        <td>${esc(i.nome)}${i.responsavelNome ? `<div class="small text-secondary">Resp.: ${esc(i.responsavelNome)}</div>` : ''}
            ${i.foraDaFaixa ? `<div class="small text-danger"><i class="bi bi-exclamation-triangle"></i> ${esc(i.foraDaFaixa)}</div>` : ''}</td>
        <td>${esc(categoriaPorId(i.categoria)?.nome ?? i.categoria)}</td>
        <td>${i.sexo}</td>
        <td>${i.idade}</td>
        <td class="text-nowrap">${formatarCPF(i.cpf)}</td>
        <td class="text-nowrap">${formatarCelular(i.celular)}</td>
        <td>${i.camiseta ? (temCamiseta(i) ? esc(i.camiseta) : `<span class="text-secondary text-decoration-line-through" title="Fora dos ${limiteCamisetas} primeiros">${esc(i.camiseta)}</span>`) : '—'}</td>
        <td class="text-end text-nowrap">
          <button class="btn btn-sm btn-outline-primary" data-acao="pdf" title="Imprimir comprovante"><i class="bi bi-printer"></i></button>
          <button class="btn btn-sm btn-outline-danger" data-acao="excluir" title="Excluir"><i class="bi bi-trash"></i></button>
        </td>
      </tr>`,
        )
        .join('')
    : `<tr><td colspan="9" class="text-center text-secondary py-4">${aba === 'fora' ? 'Nenhuma inscrição fora da faixa de idade. 👍' : 'Nenhuma inscrição encontrada.'}</td></tr>`;
}

function detalhe(i) {
  selecionada = i;
  const cat = categoriaPorId(i.categoria);
  const kids = i.categoria === 'KIDS';
  const linhas = [
    ['Categoria', cat?.nome ?? i.categoria],
    [kids ? 'Nome da criança' : 'Nome', i.nome],
    [kids ? 'CPF da criança' : 'CPF', formatarCPF(i.cpf)],
    ['Nascimento', `${formatarData(i.nascimento)} (${i.idade} anos no dia da corrida)`],
    ['Sexo', i.sexo === 'F' ? 'Feminino' : 'Masculino'],
    ...(kids ? [['Responsável', i.responsavelNome], ['CPF do responsável', formatarCPF(i.responsavelCpf)]] : []),
    [kids ? 'Contato do responsável' : 'Celular', formatarCelular(i.celular)],
    ['Camiseta', i.camiseta ? (temCamiseta(i) ? i.camiseta : `${i.camiseta} (fora dos ${limiteCamisetas} primeiros)`) : '—'],
    ['Inscrito em', new Date(i.criadoEm).toLocaleString('pt-BR')],
    ['Última alteração', new Date(i.atualizadoEm).toLocaleString('pt-BR')],
  ];
  $('detalhe-titulo').textContent = `Inscrição Nº ${i.numero}`;
  $('detalhe-corpo').innerHTML =
    (i.foraDaFaixa ? `<div class="alert alert-danger small">${esc(i.foraDaFaixa)}</div>` : '') +
    `<dl class="row mb-0">${linhas.map(([r, v]) => `<dt class="col-5 text-secondary fw-semibold">${r}</dt><dd class="col-7">${esc(v)}</dd>`).join('')}</dl>`;
  modalDetalhe.show();
}

function pedirExclusao(i) {
  selecionada = i;
  $('excluir-texto').innerHTML = `Inscrição <strong>Nº ${esc(i.numero)}</strong> — ${esc(i.nome)}.`;
  modalDetalhe.hide();
  modalExcluir.show();
}

$('tabela').addEventListener('click', (e) => {
  const tr = e.target.closest('tr[data-numero]');
  if (!tr) return;
  const insc = inscricoes.find((i) => i.numero === tr.dataset.numero);
  const acao = e.target.closest('[data-acao]')?.dataset.acao;
  if (acao === 'pdf') gerarComprovante(insc);
  else if (acao === 'excluir') pedirExclusao(insc);
  else detalhe(insc);
});

$('detalhe-pdf').addEventListener('click', () => selecionada && gerarComprovante(selecionada));
$('detalhe-excluir').addEventListener('click', () => selecionada && pedirExclusao(selecionada));

$('btn-excluir-confirmar').addEventListener('click', async () => {
  const btn = $('btn-excluir-confirmar');
  btn.disabled = true;
  try {
    await chamar(`/adm/inscricoes/${encodeURIComponent(selecionada.numero)}`, { metodo: 'DELETE' });
    modalExcluir.hide();
    alerta($('alerta-painel'), `Inscrição Nº ${selecionada.numero} excluída.`, 'success');
    inscricoes = inscricoes.filter((i) => i.numero !== selecionada.numero);
    renderizar();
  } catch (e) {
    modalExcluir.hide();
    alerta($('alerta-painel'), e.message);
  } finally {
    btn.disabled = false;
  }
});

document.querySelectorAll('[data-aba]').forEach((b) =>
  b.addEventListener('click', () => {
    aba = b.dataset.aba;
    document.querySelectorAll('[data-aba]').forEach((x) => x.classList.toggle('active', x === b));
    renderizar();
  }),
);
$('busca').addEventListener('input', renderizar);
$('filtro-categoria').addEventListener('change', renderizar);
$('btn-atualizar').addEventListener('click', carregar);
$('btn-pdf-todos').addEventListener('click', () => gerarRelacao(filtradas(), { limiteCamisetas }));
$('btn-pdf-100').addEventListener('click', () => gerarRelacao(inscricoes, { limite: ULTIMO_NUMERO_100_PRIMEIROS, titulo: '100 primeiros', limiteCamisetas }));

// ---------- Início ----------
if (token()) carregar();
else mostrar('login');
