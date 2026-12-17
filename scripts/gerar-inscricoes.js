// Gera inscrições FICTÍCIAS para testar o site (só banco local).
// Uso: npm run seed            → 20 inscrições
//      npm run seed -- 50      → 50 inscrições
// Inclui de propósito 2 inscrições fora da faixa de idade (para testar a aba do /adm).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { proximoNumero } from '../server/db/local.js';
import { formatarNumero } from '../shared/validators.js';
import { TAMANHOS_CAMISETA } from '../shared/config.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const ARQUIVO = join(raiz, 'server', 'data', 'db.json');
const total = Number(process.argv[2]) || 20;

const NOMES_F = ['Ana', 'Beatriz', 'Camila', 'Daniela', 'Fernanda', 'Juliana', 'Larissa', 'Mariana', 'Patrícia', 'Raquel', 'Sabrina', 'Vanessa'];
const NOMES_M = ['André', 'Bruno', 'Carlos', 'Diego', 'Eduardo', 'Felipe', 'Gustavo', 'João', 'Lucas', 'Marcos', 'Rafael', 'Thiago'];
const SOBRENOMES = ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Costa', 'Rodrigues', 'Almeida', 'Nascimento', 'Carvalho', 'Ferreira'];

let semente = 42;
const aleatorio = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
const escolher = (lista) => lista[Math.floor(aleatorio() * lista.length)];
const inteiro = (min, max) => min + Math.floor(aleatorio() * (max - min + 1));

function gerarCPF() {
  const base = Array.from({ length: 9 }, () => inteiro(0, 9)).join('');
  const dv = (b) => {
    let s = 0;
    for (let i = 0; i < b.length; i++) s += Number(b[i]) * (b.length + 1 - i);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  const c = base + dv(base);
  return c + dv(c);
}

// data de nascimento para ter `idade` anos em 24/01/2027
function nascimento(idade) {
  const mes = inteiro(1, 12);
  const dia = inteiro(1, 28);
  const jaFezAniversario = mes === 1 && dia <= 24;
  const ano = 2027 - idade - (jaFezAniversario ? 0 : 1);
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

const nome = (sexo) => `${escolher(sexo === 'F' ? NOMES_F : NOMES_M)} ${escolher(SOBRENOMES)} ${escolher(SOBRENOMES)}`;
const celular = () => `949${inteiro(10000000, 99999999)}`;

// [categoria, idade mínima, idade máxima]
const PERFIS = [
  ['LIVRE', 16, 39], ['LIVRE', 18, 60], ['MASTER', 40, 72], ['ELITE', 19, 38], ['KIDS', 5, 12],
];
const FORA_DA_FAIXA = [
  ['KIDS', 14, 14], // criança acima de 12
  ['MASTER', 35, 35], // master abaixo de 40
];

let banco = { ultimoNumero: 0, inscricoes: [] };
try {
  banco = JSON.parse(await readFile(ARQUIVO, 'utf8'));
} catch (e) {
  if (e.code !== 'ENOENT') throw e;
}
const cpfsUsados = new Set(banco.inscricoes.flatMap((i) => [i.cpf, i.responsavelCpf].filter(Boolean)));
const cpfNovo = () => {
  let c;
  do c = gerarCPF();
  while (cpfsUsados.has(c));
  cpfsUsados.add(c);
  return c;
};

for (let k = 0; k < total; k++) {
  const [categoria, min, max] = k < FORA_DA_FAIXA.length ? FORA_DA_FAIXA[k] : PERFIS[k % PERFIS.length];
  const sexo = aleatorio() < 0.5 ? 'F' : 'M';
  const n = proximoNumero(banco.ultimoNumero);
  const agora = new Date().toISOString();
  const insc = {
    numero: formatarNumero(n),
    numeroInt: n,
    categoria,
    nome: nome(sexo),
    cpf: cpfNovo(),
    celular: celular(),
    nascimento: nascimento(inteiro(min, max)),
    sexo,
    camiseta: escolher(categoria === 'KIDS' ? TAMANHOS_CAMISETA.infantil : TAMANHOS_CAMISETA.adulto),
  };
  if (categoria === 'KIDS') {
    const s = insc.nome.split(' ').slice(-1)[0];
    insc.responsavelNome = `${escolher([...NOMES_F, ...NOMES_M])} ${escolher(SOBRENOMES)} ${s}`;
    insc.responsavelCpf = cpfNovo();
  }
  insc.criadoEm = agora;
  insc.atualizadoEm = agora;
  banco.ultimoNumero = n;
  banco.inscricoes.push(insc);
}

await mkdir(dirname(ARQUIVO), { recursive: true });
await writeFile(ARQUIVO, JSON.stringify(banco, null, 2));

// Se a API estiver rodando (npm run dev), "mexe" no server/index.js para ela reiniciar e reler o arquivo
const indice = join(raiz, 'server', 'index.js');
await writeFile(indice, await readFile(indice));

console.log(`${total} inscrições fictícias criadas (total no banco: ${banco.inscricoes.length}, último nº ${formatarNumero(banco.ultimoNumero)}).`);
console.log('Para apagar tudo: apague a pasta server/data (com o npm run dev parado).');
