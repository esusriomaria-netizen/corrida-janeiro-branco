// Validações compartilhadas entre o site e a API.
import { EVENTO, categoriaPorId, TODOS_TAMANHOS } from './config.js';

export const somenteDigitos = (v = '') => String(v).replace(/\D/g, '');

export function validarCPF(valor) {
  const cpf = somenteDigitos(valor);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const dv = (base) => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (base.length + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return dv(cpf.slice(0, 9)) === Number(cpf[9]) && dv(cpf.slice(0, 10)) === Number(cpf[10]);
}

export function formatarCPF(valor) {
  const d = somenteDigitos(valor).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
}

// Celular brasileiro: DDD + 9 dígitos começando com 9
export const validarCelular = (valor) => /^[1-9]{2}9\d{8}$/.test(somenteDigitos(valor));

export function formatarCelular(valor) {
  const d = somenteDigitos(valor).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function formatarData(iso) {
  if (!iso) return '';
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

function dataValida(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return false;
  const [a, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d));
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// Idade completa em uma data de referência (padrão: dia da corrida). Strings ISO, sem fuso.
export function idadeEm(nascimento, referencia = EVENTO.dataCorrida) {
  const [an, mn, dn] = nascimento.split('-').map(Number);
  const [ar, mr, dr] = referencia.split('-').map(Number);
  let idade = ar - an;
  if (mr < mn || (mr === mn && dr < dn)) idade--;
  return idade;
}

export function descreverFaixa(cat) {
  if (cat.idadeMin != null && cat.idadeMax != null) return `${cat.idadeMin} a ${cat.idadeMax} anos`;
  if (cat.idadeMin != null) return `${cat.idadeMin} anos ou mais`;
  if (cat.idadeMax != null) return `até ${cat.idadeMax} anos`;
  return 'qualquer idade';
}

// Retorna mensagem se a idade estiver fora da faixa da categoria, ou null.
export function problemaFaixa(categoriaId, nascimento) {
  const cat = categoriaPorId(categoriaId);
  if (!cat || !dataValida(nascimento)) return null;
  const idade = idadeEm(nascimento);
  if ((cat.idadeMin != null && idade < cat.idadeMin) || (cat.idadeMax != null && idade > cat.idadeMax)) {
    return `A categoria ${cat.nome} é para ${descreverFaixa(cat)} (idade em ${EVENTO.dataCorridaBR}). Idade informada: ${idade} anos.`;
  }
  return null;
}

const limparNome = (v) => String(v || '').trim().replace(/\s+/g, ' ');

/**
 * Valida e normaliza os dados do formulário de inscrição.
 * Retorna { dados, erros } — erros é um objeto { campo: mensagem }.
 * camisetaAtiva: quando true, o tamanho da camiseta é obrigatório.
 */
export function validarInscricao(entrada = {}, { camisetaAtiva = false } = {}) {
  const erros = {};
  const categoria = String(entrada.categoria || '').toUpperCase();
  const kids = categoria === 'KIDS';
  const dados = {
    categoria,
    nome: limparNome(entrada.nome),
    cpf: somenteDigitos(entrada.cpf),
    celular: somenteDigitos(entrada.celular),
    nascimento: String(entrada.nascimento || ''),
    sexo: entrada.sexo === 'F' || entrada.sexo === 'M' ? entrada.sexo : '',
  };
  if (kids) {
    dados.responsavelNome = limparNome(entrada.responsavelNome);
    dados.responsavelCpf = somenteDigitos(entrada.responsavelCpf);
  }

  if (!categoriaPorId(categoria)) erros.categoria = 'Selecione a categoria.';

  const nomeValido = (n) => n.length >= 5 && n.includes(' ') && n.length <= 120;
  if (!dados.nome) erros.nome = 'Informe o nome completo.';
  else if (!nomeValido(dados.nome)) erros.nome = 'Informe nome e sobrenome.';

  if (!dados.cpf) erros.cpf = 'Informe o CPF.';
  else if (!validarCPF(dados.cpf)) erros.cpf = 'CPF inválido.';

  if (!dados.celular) erros.celular = 'Informe o celular.';
  else if (!validarCelular(dados.celular)) erros.celular = 'Celular inválido. Use DDD + número, ex.: (94) 99999-9999.';

  if (!dados.nascimento) erros.nascimento = 'Informe a data de nascimento.';
  else if (!dataValida(dados.nascimento)) erros.nascimento = 'Data inválida.';
  else {
    const hoje = new Date().toISOString().slice(0, 10);
    const idade = idadeEm(dados.nascimento);
    if (dados.nascimento > hoje) erros.nascimento = 'A data não pode estar no futuro.';
    else if (idade > 110) erros.nascimento = 'Data de nascimento inválida.';
    else if (categoriaPorId(categoria)) {
      const p = problemaFaixa(categoria, dados.nascimento);
      if (p) erros.nascimento = p;
    }
  }

  if (!dados.sexo) erros.sexo = 'Selecione o sexo.';

  if (camisetaAtiva) {
    dados.camiseta = String(entrada.camiseta || '');
    if (!TODOS_TAMANHOS.includes(dados.camiseta)) erros.camiseta = 'Escolha o tamanho da camiseta.';
  }

  if (kids) {
    if (!dados.responsavelNome) erros.responsavelNome = 'Informe o nome do adulto responsável.';
    else if (!nomeValido(dados.responsavelNome)) erros.responsavelNome = 'Informe nome e sobrenome do responsável.';

    if (!dados.responsavelCpf) erros.responsavelCpf = 'Informe o CPF do responsável.';
    else if (!validarCPF(dados.responsavelCpf)) erros.responsavelCpf = 'CPF do responsável inválido.';
    else if (dados.responsavelCpf === dados.cpf) erros.responsavelCpf = 'O CPF do responsável deve ser diferente do CPF da criança.';
  }

  return { dados, erros };
}

export const formatarNumero = (n) => String(n).padStart(3, '0');
