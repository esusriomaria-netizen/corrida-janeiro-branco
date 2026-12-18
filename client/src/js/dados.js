// Acesso ao banco pelas páginas públicas (inscrição, consulta, edição e curiosidades).
import {
  collection, doc, getDoc, getDocs, getCount, limit, orderBy, query, runTransaction, serverTimestamp, where,
} from 'firebase/firestore/lite';
import { db } from './firebase.js';
import { EVENTO, NUMEROS_PULADOS, LIMITE_CAMISETAS_PADRAO } from '../../../shared/config.js';
import { validarInscricao, validarCPF, somenteDigitos, idadeEm, formatarNumero } from '../../../shared/validators.js';

export class ErroApi extends Error {
  constructor(msg, status, campos) {
    super(msg);
    this.status = status;
    this.campos = campos;
  }
}

export const refs = {
  geral: () => doc(db, 'config', 'geral'),
  contador: () => doc(db, 'config', 'contador'),
  inscricao: (cpf) => doc(db, 'inscricoes', cpf),
  recibo: (token) => doc(db, 'recibos', token),
  anonimo: (token) => doc(db, 'anonimos', token),
  crianca: (responsavelCpf, cpf) => doc(db, 'responsaveis', responsavelCpf, 'criancas', cpf),
};

export const CONFIG_PADRAO = { camisetaAtiva: true, limiteCamisetas: LIMITE_CAMISETAS_PADRAO, modoTeste: false };

// Transforma erros do Firebase em mensagens compreensíveis
export function traduzirErro(e) {
  if (e instanceof ErroApi) return e;
  console.error(e);
  if (e.code === 'resource-exhausted') return new ErroApi('O site atingiu o limite de acessos de hoje. Tente novamente mais tarde.', 429);
  if (e.code === 'permission-denied') return new ErroApi('Não foi possível concluir: acesso não permitido. Atualize a página e tente novamente.', 403);
  if (e.code === 'unavailable' || e.code === 'unknown' || e instanceof TypeError) {
    return new ErroApi('Sem conexão com o servidor. Verifique sua internet e tente novamente.', 0);
  }
  return new ErroApi('Erro inesperado. Tente novamente.', 500);
}

export async function lerConfig() {
  const snap = await getDoc(refs.geral());
  return { ...CONFIG_PADRAO, ...snap.data() };
}

export function faseInscricoes(agora = Date.now()) {
  if (agora < Date.parse(EVENTO.inicioInscricoes)) return 'antes';
  return agora > Date.parse(EVENTO.fimInscricoes) ? 'encerradas' : 'abertas';
}

function montarStatus(config) {
  const fase = faseInscricoes();
  return { ...config, fase, abertas: config.modoTeste || fase === 'abertas', emTeste: config.modoTeste && fase !== 'abertas' };
}

// Status das inscrições; null se não der para consultar
export async function obterStatus() {
  try {
    return montarStatus(await lerConfig());
  } catch (e) {
    console.error(e);
    return null;
  }
}

async function exigirAberto() {
  const status = montarStatus(await lerConfig());
  if (!status.abertas) {
    throw new ErroApi(
      status.fase === 'antes'
        ? `As inscrições abrem em ${EVENTO.inicioInscricoesBR}.`
        : `As inscrições foram encerradas em ${EVENTO.fimInscricoesBR}.`,
      403,
    );
  }
  return status;
}

function validarOuFalhar(entrada, config) {
  const { dados, erros } = validarInscricao(entrada, config);
  if (Object.keys(erros).length) throw new ErroApi('Verifique os dados informados.', 422, erros);
  return dados;
}

export function lerInscricao(snap) {
  const d = snap.data();
  const iso = (t) => t?.toDate?.().toISOString() ?? null;
  return { ...d, numero: formatarNumero(d.numeroInt), criadoEm: iso(d.criadoEm), atualizadoEm: iso(d.atualizadoEm) };
}

const anonimoDe = (d) => ({ sexo: d.sexo, categoria: d.categoria, idade: idadeEm(d.nascimento) });

export function proximoNumero(ultimo) {
  let n = ultimo + 1;
  while (NUMEROS_PULADOS.includes(n)) n++;
  return n;
}

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

/**
 * Cria a inscrição. O número sai de um contador único dentro de uma transação:
 * se duas pessoas confirmarem juntas, uma delas tenta de novo com o número seguinte.
 */
export async function criarInscricao(entrada) {
  const TENTATIVAS = 12;
  try {
    const dados = validarOuFalhar(entrada, await exigirAberto());
    for (let tentativa = 1; ; tentativa++) {
      try {
        await runTransaction(db, (tx) => gravarNova(tx, dados), { maxAttempts: 1 });
        return lerInscricao(await getDoc(refs.inscricao(dados.cpf)));
      } catch (e) {
        // Com o contador disputado, o banco responde com um destes códigos: tenta de novo
        const disputa = ['aborted', 'failed-precondition', 'permission-denied', 'already-exists'].includes(e.code);
        if (!disputa || tentativa === TENTATIVAS) throw e;
        await esperar(Math.random() * 250 * Math.min(tentativa, 6));
      }
    }
  } catch (e) {
    throw traduzirErro(e);
  }
}

async function gravarNova(tx, dados) {
  const existente = await tx.get(refs.inscricao(dados.cpf));
  if (existente.exists()) {
    throw new ErroApi('Já existe uma inscrição com este CPF. Use "Consultar inscrição" para ver ou editar.', 409);
  }
  const contador = await tx.get(refs.contador());
  if (!contador.exists()) throw new ErroApi('As inscrições ainda não foram configuradas. Avise a organização.', 503);

  gravarComNumero(tx, dados, proximoNumero(contador.data().ultimo));
}

// Grava a inscrição, o contador e os registros auxiliares
export function gravarComNumero(tx, dados, numeroInt) {
  const token = doc(collection(db, 'recibos')).id;
  tx.update(refs.contador(), { ultimo: numeroInt, token });
  tx.set(refs.recibo(token), { cpf: dados.cpf });
  tx.set(refs.anonimo(token), anonimoDe(dados));
  if (dados.responsavelCpf) tx.set(refs.crianca(dados.responsavelCpf, dados.cpf), {});
  tx.set(refs.inscricao(dados.cpf), { ...dados, numeroInt, token, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() });
}

// Busca pelo CPF do inscrito ou do responsável (pais encontram as inscrições Kids)
export async function consultarPorCpf(valor) {
  const cpf = somenteDigitos(valor);
  if (!validarCPF(cpf)) throw new ErroApi('CPF inválido.', 422);
  try {
    const [propria, vinculos] = await Promise.all([
      getDoc(refs.inscricao(cpf)),
      getDocs(collection(db, 'responsaveis', cpf, 'criancas')),
    ]);
    const criancas = await Promise.all(vinculos.docs.map((v) => getDoc(refs.inscricao(v.id))));
    return [propria, ...criancas]
      .filter((s) => s.exists())
      .map(lerInscricao)
      .sort((a, b) => a.numeroInt - b.numeroInt);
  } catch (e) {
    throw traduzirErro(e);
  }
}

// Edita a inscrição: número e CPF não mudam
export async function editarInscricao(cpf, entrada) {
  try {
    const config = await exigirAberto();
    const dados = validarOuFalhar({ ...entrada, cpf }, config);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(refs.inscricao(cpf));
      if (!snap.exists()) throw new ErroApi('Inscrição não encontrada.', 404);
      const atual = snap.data();
      // Com o campo desativado, mantém o tamanho que já estava salvo
      if (!config.camisetaAtiva && atual.camiseta) dados.camiseta = atual.camiseta;
      if (atual.responsavelCpf && atual.responsavelCpf !== dados.responsavelCpf) tx.delete(refs.crianca(atual.responsavelCpf, cpf));
      if (dados.responsavelCpf) tx.set(refs.crianca(dados.responsavelCpf, cpf), {});
      tx.set(refs.anonimo(atual.token), anonimoDe(dados));
      tx.set(refs.inscricao(cpf), {
        ...dados, numeroInt: atual.numeroInt, token: atual.token, criadoEm: atual.criadoEm, atualizadoEm: serverTimestamp(),
      });
    });
  } catch (e) {
    throw traduzirErro(e);
  }
}

// Curiosidades da página do evento. Usa só dados anônimos e gasta poucas leituras.
export async function obterEstatisticas() {
  const anonimos = collection(db, 'anonimos');
  const contar = async (...filtros) => (await getCount(query(anonimos, ...filtros))).data().count;
  const extremo = async (direcao) => (await getDocs(query(anonimos, orderBy('idade', direcao), limit(1)))).docs[0]?.data().idade ?? null;
  const [total, mulheres, criancas, maisVelho, maisNovo] = await Promise.all([
    contar(), contar(where('sexo', '==', 'F')), contar(where('categoria', '==', 'KIDS')), extremo('desc'), extremo('asc'),
  ]);
  return { total, mulheres, homens: total - mulheres, criancas, maisVelho, maisNovo };
}
