// Configuração única do evento — usada pelo site (client) e pela API (server).
// Altere aqui e tudo se atualiza.

export const EVENTO = {
  titulo: '3ª Corrida Janeiro Branco',
  edicao: '3ª Edição',
  dataCorrida: '2027-01-24', // usada para calcular a idade dos inscritos
  dataCorridaBR: '24/01/2027',
  dataCorridaExtenso: '24 de janeiro de 2027',
  concentracao: '06:00', // horário de concentração dos atletas
  local: 'Lago Municipal',
  percurso: '5 km',
  realizacao: 'Prefeitura Municipal e Secretaria Municipal de Saúde',
  // Horário de Brasília (-03:00)
  inicioInscricoes: '2027-01-04T00:00:00-03:00',
  fimInscricoes: '2027-01-20T23:59:59-03:00',
  inicioInscricoesBR: '04/01/2027',
  fimInscricoesBR: '20/01/2027',
};

// Link do grupo de informações mostrado na confirmação da inscrição.
// Deixe vazio ('') enquanto o grupo não existir: o botão aparece, mas não leva a lugar nenhum.
export const LINK_GRUPO_INFORMACOES = '';

// Números que NÃO são distribuídos (ficam em branco na lista dos 100 primeiros, que vai até o nº 102)
export const NUMEROS_PULADOS = [13, 22];

// Camiseta: só para as primeiras N pessoas inscritas. N é definido na área /adm
// (começa em LIMITE_CAMISETAS_PADRAO), assim como ligar/desligar o campo.
export const LIMITE_CAMISETAS_PADRAO = 100;

// Último número que corresponde à N-ésima pessoa inscrita (pulando NUMEROS_PULADOS)
export function numeroDaPessoa(n) {
  let numero = 0;
  for (let pessoas = 0; pessoas < n; ) if (!NUMEROS_PULADOS.includes(++numero)) pessoas++;
  return numero;
}
// Lista dos 100 primeiros (pedido da organização): 100 pessoas = nº 001 a 102
export const ULTIMO_NUMERO_100_PRIMEIROS = numeroDaPessoa(100);
export const TAMANHOS_CAMISETA = {
  infantil: ['Infantil 2', 'Infantil 4', 'Infantil 6', 'Infantil 8', 'Infantil 10', 'Infantil 12', 'Infantil 14'],
  adulto: ['PP', 'P', 'M', 'G', 'GG', 'XG'],
};
export const TODOS_TAMANHOS = [...TAMANHOS_CAMISETA.infantil, ...TAMANHOS_CAMISETA.adulto];
export const ganhaCamiseta = (insc, limitePessoas) => Boolean(insc.camiseta) && insc.numeroInt <= numeroDaPessoa(limitePessoas);

// Faixas de idade (idade completa no dia da corrida). null = sem limite.
// ATENÇÃO: idade mínima 13 nas categorias adultas é uma suposição — confirme.
export const CATEGORIAS = [
  {
    id: 'LIVRE',
    nome: 'Livre',
    publico: 'Masculino e Feminino',
    idadeMin: 13,
    idadeMax: null,
    imagem: '/img/categoria-livre.jpg',
    perfil:
      'Corredores de qualquer idade que buscam superação pessoal, qualidade de vida ou apenas curtir a experiência do percurso.',
    comoFunciona:
      'Nossa categoria mais aberta e democrática, ideal para amadores, iniciantes ou quem corre por hobby sem a pressão da disputa profissional.',
  },
  {
    id: 'MASTER',
    nome: 'Master',
    publico: 'Masculino e Feminino',
    idadeMin: 40,
    idadeMax: null,
    imagem: '/img/categoria-master.jpg',
    perfil:
      'Atletas com 40 anos ou mais que desejam competir de igual para igual com corredores da mesma faixa etária.',
    comoFunciona:
      'Perfeita para valorizar a experiência e o ritmo dos corredores veteranos, seja qual for o nível de treino. (Nota: atletas acima de 40 anos também têm a liberdade de se inscrever na Livre ou Elite, se preferirem.)',
  },
  {
    id: 'ELITE',
    nome: 'Elite',
    publico: 'Masculino e Feminino',
    idadeMin: 13,
    idadeMax: null,
    imagem: '/img/categoria-elite.jpg',
    perfil:
      'Atletas profissionais, experientes ou que treinam em alto rendimento com foco em performance, ritmo forte e disputa direta pelo pódio geral.',
    comoFunciona:
      'Aberta para quem se identifica com o nível competitivo e quer testar seus limites entre os mais rápidos (não é obrigatório comprovar histórico em outras provas).',
  },
  {
    id: 'KIDS',
    nome: 'Kids',
    publico: 'Exclusiva para crianças de até 12 anos',
    idadeMin: null,
    idadeMax: 12,
    imagem: '/img/categoria-kids.jpg',
    perfil: 'Crianças de até 12 anos, inscritas por um adulto responsável.',
    comoFunciona:
      'Voltada para os pequenos darem os primeiros passos no esporte de forma leve, segura e divertida, com foco total na participação, incentivo à atividade física e integração da família.',
  },
];

export const categoriaPorId = (id) => CATEGORIAS.find((c) => c.id === id);

export const AVISO_CATEGORIA_HTML = `
  <p class="mb-2"><strong>Nota sobre a escolha da categoria:</strong></p>
  <p class="mb-0">A escolha da categoria é livre e de inteira responsabilidade do participante
  (ou de seu responsável legal, no caso da categoria Kids). Recomendamos que você avalie seu
  condicionamento físico atual antes de se inscrever. <strong>Para a segurança de todos, o evento
  contará com equipe de suporte e atendimento de emergência no local durante todo o percurso para
  agir prontamente caso ocorra qualquer intercorrência.</strong> Ainda assim, a organização não se
  responsabiliza por eventuais desgastes, lesões ou problemas decorrentes da escolha inadequada do
  nível competitivo ou do esforço físico do atleta.</p>
`;
