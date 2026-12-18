// Gera pessoas FICTÍCIAS para testar o site (botão "Simular" do /adm, só no modo teste).
import { TAMANHOS_CAMISETA } from '../../../shared/config.js';

const NOMES = {
  F: ['Ana', 'Beatriz', 'Camila', 'Daniela', 'Fernanda', 'Juliana', 'Larissa', 'Mariana', 'Patrícia', 'Raquel', 'Sabrina', 'Vanessa'],
  M: ['André', 'Bruno', 'Carlos', 'Diego', 'Eduardo', 'Felipe', 'Gustavo', 'João', 'Lucas', 'Marcos', 'Rafael', 'Thiago'],
};
const SOBRENOMES = ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Costa', 'Rodrigues', 'Almeida', 'Nascimento', 'Carvalho', 'Ferreira'];

// [categoria, idade mínima, idade máxima]
const PERFIS = [['LIVRE', 16, 39], ['LIVRE', 18, 60], ['MASTER', 40, 72], ['ELITE', 19, 38], ['KIDS', 5, 12]];
const FORA_DA_FAIXA = [['KIDS', 14, 14], ['MASTER', 35, 35]];

const inteiro = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const escolher = (lista) => lista[inteiro(0, lista.length - 1)];

function gerarCPF() {
  const digito = (base) => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (base.length + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  let cpf = String(inteiro(100000000, 999999998));
  cpf += digito(cpf);
  return cpf + digito(cpf);
}

// Data de nascimento de quem terá `idade` anos no dia da corrida (24/01/2027)
function nascimento(idade) {
  const mes = inteiro(1, 12);
  const dia = inteiro(1, 28);
  const ano = 2027 - idade - (mes === 1 && dia <= 24 ? 0 : 1);
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

/** cpfsUsados: Set com os CPFs que já estão no banco (não serão repetidos). */
export function gerarPessoas(quantidade, cpfsUsados, { comCamiseta, foraDaFaixa }) {
  const cpfNovo = () => {
    let cpf;
    do cpf = gerarCPF();
    while (cpfsUsados.has(cpf));
    cpfsUsados.add(cpf);
    return cpf;
  };
  return Array.from({ length: quantidade }, (_, k) => {
    const [categoria, min, max] = foraDaFaixa && k < FORA_DA_FAIXA.length ? FORA_DA_FAIXA[k] : PERFIS[k % PERFIS.length];
    const sexo = escolher(['F', 'M']);
    const sobrenome = escolher(SOBRENOMES);
    const kids = categoria === 'KIDS';
    return {
      categoria,
      nome: `${escolher(NOMES[sexo])} ${sobrenome} (teste)`,
      cpf: cpfNovo(),
      celular: `949${inteiro(10000000, 99999999)}`,
      nascimento: nascimento(inteiro(min, max)),
      sexo,
      ...(comCamiseta ? { camiseta: escolher(kids ? TAMANHOS_CAMISETA.infantil : TAMANHOS_CAMISETA.adulto) } : {}),
      ...(kids ? { responsavelNome: `${escolher(NOMES.F)} ${sobrenome} (teste)`, responsavelCpf: cpfNovo() } : {}),
    };
  });
}
