// Banco de dados LOCAL (arquivo JSON) — usado no desenvolvimento.
// Depois será trocado pelo Firestore (server/db/firebase.js) mantendo as mesmas funções.
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { NUMEROS_PULADOS, LIMITE_CAMISETAS_PADRAO } from '../../shared/config.js';
import { formatarNumero } from '../../shared/validators.js';
import { ErroNegocio } from './erros.js';

const PASTA = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const ARQUIVO = join(PASTA, 'db.json');

let cache = null;
let fila = Promise.resolve();

// Executa uma operação por vez. Isso garante que duas inscrições simultâneas
// nunca recebam o mesmo número.
function exclusivo(fn) {
  const resultado = fila.then(fn);
  fila = resultado.catch(() => {});
  return resultado;
}

async function carregar() {
  if (cache) return cache;
  try {
    cache = JSON.parse(await readFile(ARQUIVO, 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    cache = { ultimoNumero: 0, inscricoes: [] };
  }
  return cache;
}

async function salvar() {
  await mkdir(PASTA, { recursive: true });
  const tmp = `${ARQUIVO}.tmp`;
  await writeFile(tmp, JSON.stringify(cache, null, 2));
  await rename(tmp, ARQUIVO); // escrita atômica
}

export function proximoNumero(ultimo) {
  let n = ultimo + 1;
  while (NUMEROS_PULADOS.includes(n)) n++;
  return n;
}

const copia = (o) => structuredClone(o);
const CONFIG_PADRAO = { camisetaAtiva: true, limiteCamisetas: LIMITE_CAMISETAS_PADRAO };

export const db = {
  // Configurações alteráveis pelo /adm
  obterConfig: () => exclusivo(async () => ({ ...CONFIG_PADRAO, ...(await carregar()).config })),

  salvarConfig: (mudancas) =>
    exclusivo(async () => {
      const banco = await carregar();
      banco.config = { ...CONFIG_PADRAO, ...banco.config, ...mudancas };
      await salvar();
      return { ...banco.config };
    }),

  listar: () => exclusivo(async () => copia((await carregar()).inscricoes)),

  // Busca pelo CPF do inscrito ou do responsável (pais encontram as inscrições Kids)
  buscarPorCpf: (cpf) =>
    exclusivo(async () =>
      copia((await carregar()).inscricoes.filter((i) => i.cpf === cpf || i.responsavelCpf === cpf)),
    ),

  buscarPorNumero: (numero) =>
    exclusivo(async () => copia((await carregar()).inscricoes.find((i) => i.numero === numero) ?? null)),

  criar: (dados) =>
    exclusivo(async () => {
      const banco = await carregar();
      if (banco.inscricoes.some((i) => i.cpf === dados.cpf)) {
        throw new ErroNegocio('Já existe uma inscrição com este CPF. Use "Consultar inscrição" para ver ou editar.', 409);
      }
      let n = proximoNumero(banco.ultimoNumero);
      const usados = new Set(banco.inscricoes.map((i) => i.numeroInt));
      while (usados.has(n)) n = proximoNumero(n); // proteção extra contra número repetido
      const agora = new Date().toISOString();
      const inscricao = { numero: formatarNumero(n), numeroInt: n, ...dados, criadoEm: agora, atualizadoEm: agora };
      banco.ultimoNumero = n;
      banco.inscricoes.push(inscricao);
      await salvar();
      return copia(inscricao);
    }),

  atualizar: (numero, dados) =>
    exclusivo(async () => {
      const banco = await carregar();
      const idx = banco.inscricoes.findIndex((i) => i.numero === numero);
      if (idx === -1) throw new ErroNegocio('Inscrição não encontrada.', 404);
      const atual = banco.inscricoes[idx];
      // número e CPF do inscrito nunca mudam na edição
      const novo = { ...dados, numero: atual.numero, numeroInt: atual.numeroInt, cpf: atual.cpf, criadoEm: atual.criadoEm, atualizadoEm: new Date().toISOString() };
      banco.inscricoes[idx] = novo;
      await salvar();
      return copia(novo);
    }),

  excluir: (numero) =>
    exclusivo(async () => {
      const banco = await carregar();
      const antes = banco.inscricoes.length;
      banco.inscricoes = banco.inscricoes.filter((i) => i.numero !== numero);
      if (banco.inscricoes.length === antes) throw new ErroNegocio('Inscrição não encontrada.', 404);
      await salvar(); // o número excluído não é reaproveitado
    }),
};
