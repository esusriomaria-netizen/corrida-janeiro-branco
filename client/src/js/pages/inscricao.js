import Modal from 'bootstrap/js/dist/modal';
import { alerta, esc, mascaraCPF, mascaraCelular } from '../common.js';
import { obterStatus, criarInscricao, editarInscricao, consultarPorCpf } from '../dados.js';
import { url } from '../url.js';
// biblioteca de PDF é carregada só quando precisa (página abre mais rápido no celular)
const gerarComprovante = async (insc) => (await import('../pdf.js')).gerarComprovante(insc);
import {
  EVENTO, CATEGORIAS, AVISO_CATEGORIA_HTML, categoriaPorId, TAMANHOS_CAMISETA, LIMITE_CAMISETAS_PADRAO, LINK_GRUPO_INFORMACOES,
} from '../../../../shared/config.js';
import { validarInscricao, descreverFaixa, formatarCPF, formatarCelular, formatarData } from '../../../../shared/validators.js';

const $ = (id) => document.getElementById(id);
const form = $('form');
const selCategoria = $('categoria');
const fieldset = $('campos-dados');
const lista = $('lista-campos');
const btnInscrever = $('btn-inscrever');
const pendentes = $('pendentes');
const modalAviso = new Modal($('modal-aviso'));
const modalSucesso = new Modal($('modal-sucesso'));

// Ordem dos campos em cada modo
const ORDEM = {
  adulto: ['nome', 'cpf', 'celular', 'nascimento', 'sexo'],
  kids: ['nome', 'cpf', 'nascimento', 'responsavelNome', 'responsavelCpf', 'celular', 'sexo'],
};
const ROTULOS = {
  adulto: { nome: 'Nome completo', cpf: 'CPF', celular: 'Contato (celular)' },
  kids: { nome: 'Nome completo da criança', cpf: 'CPF do inscrito (criança)', celular: 'Contato do responsável (celular)' },
};
const NOMES_CAMPOS = {
  categoria: 'Categoria', nome: 'Nome', cpf: 'CPF', celular: 'Celular', nascimento: 'Data de nascimento',
  sexo: 'Sexo', responsavelNome: 'Adulto responsável', responsavelCpf: 'CPF do responsável',
  camiseta: 'Tamanho da camiseta',
};

let camisetaAtiva = false; // vem do servidor (ligado/desligado no /adm)
const camposVisiveis = () => [...ORDEM[modoAtual()], ...(camisetaAtiva ? ['camiseta'] : [])];

const tocados = new Set();
let edicao = null; // { numero, cpfConsulta, cpf }
let errosServidor = {};
let ultimaInscricao = null;

// ---------- Montagem ----------

selCategoria.insertAdjacentHTML(
  'beforeend',
  CATEGORIAS.map((c) => `<option value="${c.id}">${esc(c.nome)} — ${esc(descreverFaixa(c))}</option>`).join(''),
);
$('texto-aviso').innerHTML = AVISO_CATEGORIA_HTML;
$('nascimento').max = new Date().toISOString().slice(0, 10);
mascaraCPF($('cpf'));
mascaraCPF($('responsavelCpf'));
mascaraCelular($('celular'));

$('camiseta').insertAdjacentHTML(
  'beforeend',
  `<optgroup label="Adulto">${TAMANHOS_CAMISETA.adulto.map((t) => `<option>${t}</option>`).join('')}</optgroup>
   <optgroup label="Infantil">${TAMANHOS_CAMISETA.infantil.map((t) => `<option>${t}</option>`).join('')}</optgroup>`,
);
const htmlAvisoCamiseta = (limite) => `
  <i class="bi bi-gift-fill" aria-hidden="true"></i>
  <div>
    <div class="titulo">Camiseta só para os ${limite} primeiros inscritos</div>
    <p>Escolha o seu tamanho. <strong>Se a sua inscrição for uma das ${limite} primeiras, você ganha a camiseta.</strong>
    Depois disso as camisetas acabam, mas a sua inscrição na corrida continua valendo normalmente.</p>
  </div>`;

function modoAtual() {
  return selCategoria.value === 'KIDS' ? 'kids' : 'adulto';
}

function aplicarModo() {
  const modo = modoAtual();
  const visiveis = camposVisiveis();
  // reordena e mostra/esconde os campos
  for (const nome of visiveis) lista.appendChild(lista.querySelector(`[data-campo="${nome}"]`));
  lista.querySelectorAll('[data-campo]').forEach((el) => el.classList.toggle('d-none', !visiveis.includes(el.dataset.campo)));
  for (const [campo, texto] of Object.entries(ROTULOS[modo])) {
    lista.querySelector(`[data-rotulo="${campo}"]`).textContent = texto;
  }
  const cat = categoriaPorId(selCategoria.value);
  $('faixa-categoria').textContent = cat
    ? `${cat.id === 'KIDS' ? 'Exclusiva para crianças' : cat.publico} · ${descreverFaixa(cat)} (idade no dia da corrida, ${EVENTO.dataCorridaBR}).`
    : '';
  $('dica-nascimento').textContent = modo === 'kids' ? `A criança deve ter no máximo 12 anos em ${EVENTO.dataCorridaBR}.` : '';
  fieldset.disabled = !cat;
}

function lerFormulario() {
  const f = new FormData(form);
  return {
    categoria: selCategoria.value,
    nome: f.get('nome'),
    cpf: $('cpf').value,
    celular: f.get('celular'),
    nascimento: f.get('nascimento'),
    sexo: f.get('sexo') || '',
    responsavelNome: f.get('responsavelNome'),
    responsavelCpf: f.get('responsavelCpf'),
    camiseta: f.get('camiseta'),
  };
}

function atualizar() {
  const { dados, erros: errosLocais } = validarInscricao(lerFormulario(), { camisetaAtiva });
  const erros = { ...errosLocais, ...errosServidor };
  const visiveis = ['categoria', ...camposVisiveis()];

  for (const el of form.querySelectorAll('[data-erro]')) {
    const campo = el.dataset.erro;
    const mostrar = Boolean(erros[campo]) && (tocados.has(campo) || campo in errosServidor) && visiveis.includes(campo);
    el.textContent = mostrar ? erros[campo] : '';
    el.classList.toggle('d-block', mostrar);
    const input = $(campo);
    if (input) input.classList.toggle('is-invalid', mostrar);
  }

  const faltando = visiveis.filter((c) => erros[c]);
  btnInscrever.disabled = faltando.length > 0;
  if (!selCategoria.value) {
    pendentes.textContent = 'Selecione a categoria para liberar o formulário.';
  } else if (faltando.length) {
    pendentes.textContent = `Preencha corretamente: ${faltando.map((c) => NOMES_CAMPOS[c]).join(', ')}.`;
  } else {
    pendentes.textContent = '';
  }
  return { dados, ok: faltando.length === 0 };
}

form.addEventListener('input', (e) => {
  if (e.target.name) delete errosServidor[e.target.name];
  atualizar();
});
form.addEventListener('focusout', (e) => {
  if (e.target.name) tocados.add(e.target.name);
  atualizar();
});
form.addEventListener('change', (e) => {
  if (e.target.name) tocados.add(e.target.name);
  if (e.target === selCategoria) aplicarModo();
  atualizar();
});

// ---------- Envio ----------

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const { dados, ok } = atualizar();
  if (!ok) return;
  const cat = categoriaPorId(dados.categoria);
  $('resumo').innerHTML = `
    <div class="p-3 rounded-3 bg-light">
      <div class="small text-secondary text-uppercase fw-semibold">Categoria escolhida</div>
      <div class="fs-3 fw-bold text-primary" style="font-family: 'Barlow Condensed'">${esc(cat.nome)}</div>
      <div>${esc(dados.nome)} · ${formatarData(dados.nascimento)}</div>
      ${dados.camiseta ? `<div>Camiseta: <strong>${esc(dados.camiseta)}</strong></div>` : ''}
    </div>`;
  $('ciente').checked = false;
  $('btn-confirmar').disabled = true;
  alerta($('alerta-modal'), '');
  modalAviso.show();
});

$('ciente').addEventListener('change', (e) => ($('btn-confirmar').disabled = !e.target.checked));

$('btn-confirmar').addEventListener('click', async () => {
  const btn = $('btn-confirmar');
  const { dados, ok } = atualizar();
  if (!ok) return;
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Enviando…';
  try {
    if (edicao) {
      await editarInscricao(edicao.cpf, dados);
      sessionStorage.removeItem('editarInscricao');
      sessionStorage.setItem('consultaCpf', edicao.cpfConsulta);
      location.href = url('/consulta');
      return;
    }
    ultimaInscricao = await criarInscricao(dados);
    modalAviso.hide();
    $('numero').textContent = ultimaInscricao.numero;
    $('nome-sucesso').textContent = ultimaInscricao.nome;
    modalSucesso.show();
    form.reset();
    tocados.clear();
    aplicarModo();
    atualizar();
    gerarComprovante(ultimaInscricao).catch(() => {});
  } catch (erro) {
    if (erro.campos) {
      errosServidor = erro.campos;
      modalAviso.hide();
      atualizar();
      alerta($('alerta'), erro.message);
      $('alerta').scrollIntoView({ behavior: 'smooth' });
    } else {
      alerta($('alerta-modal'), erro.message);
    }
  } finally {
    btn.disabled = !$('ciente').checked;
    btn.textContent = edicao ? 'Salvar alterações' : 'Confirmar inscrição';
  }
});

$('btn-pdf').addEventListener('click', () => ultimaInscricao && gerarComprovante(ultimaInscricao));

// Link do grupo de informações (endereço definido em shared/config.js)
const linkGrupo = $('link-grupo');
if (LINK_GRUPO_INFORMACOES) {
  linkGrupo.href = LINK_GRUPO_INFORMACOES;
  linkGrupo.target = '_blank';
  linkGrupo.rel = 'noopener';
} else {
  linkGrupo.addEventListener('click', (e) => e.preventDefault()); // ainda sem grupo: não leva a lugar nenhum
}

// ---------- Inicialização (nova inscrição ou edição) ----------

async function iniciar() {
  const status = await obterStatus();
  camisetaAtiva = Boolean(status?.camisetaAtiva);
  $('aviso-camiseta').innerHTML = htmlAvisoCamiseta(status?.limiteCamisetas ?? LIMITE_CAMISETAS_PADRAO);
  aplicarModo();
  atualizar();

  const pedido = sessionStorage.getItem('editarInscricao');
  if (pedido) {
    try {
      edicao = JSON.parse(pedido);
      sessionStorage.removeItem('editarInscricao'); // usado uma vez só: "Inscrever-se" depois abre vazio
      const encontradas = await consultarPorCpf(edicao.cpfConsulta);
      const insc = encontradas.find((i) => i.numero === edicao.numero);
      if (!insc) throw new Error('Inscrição não encontrada.');
      edicao.cpf = insc.cpf;
      preencher(insc);
    } catch (e) {
      edicao = null;
      sessionStorage.removeItem('editarInscricao');
      alerta($('alerta'), `Não foi possível carregar a inscrição para edição: ${e.message}`);
    }
  }

  if (status?.emTeste && !edicao) {
    alerta($('alerta'), 'Site em modo teste: as inscrições feitas agora não valem e serão apagadas.', 'warning');
  }

  if (status && !status.abertas) {
    alerta(
      $('alerta'),
      status.fase === 'antes'
        ? `As inscrições abrem em ${EVENTO.inicioInscricoesBR} e vão até ${EVENTO.fimInscricoesBR}.`
        : `As inscrições foram encerradas em ${EVENTO.fimInscricoesBR}.`,
      'warning',
    );
    selCategoria.disabled = true;
    fieldset.disabled = true;
    btnInscrever.disabled = true;
    pendentes.textContent = '';
  }
}

function preencher(insc) {
  $('titulo').textContent = `Editar inscrição Nº ${insc.numero}`;
  $('subtitulo').textContent = 'O número de inscrição e o CPF não mudam';
  btnInscrever.querySelector('span').textContent = 'Salvar alterações';
  $('btn-confirmar').textContent = 'Salvar alterações';
  document.title = `Editar inscrição Nº ${insc.numero} · ${EVENTO.titulo}`;

  selCategoria.value = insc.categoria;
  aplicarModo();
  $('nome').value = insc.nome;
  $('cpf').value = formatarCPF(insc.cpf);
  $('cpf').readOnly = true;
  $('cpf').classList.add('bg-light');
  $('cpf-bloqueado').classList.remove('d-none');
  $('celular').value = formatarCelular(insc.celular);
  $('nascimento').value = insc.nascimento;
  form.querySelector(`input[name="sexo"][value="${insc.sexo}"]`).checked = true;
  $('responsavelNome').value = insc.responsavelNome || '';
  $('responsavelCpf').value = insc.responsavelCpf ? formatarCPF(insc.responsavelCpf) : '';
  $('camiseta').value = insc.camiseta || '';
  ['categoria', ...camposVisiveis()].forEach((c) => tocados.add(c));
  atualizar();
}

iniciar();
