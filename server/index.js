import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { EVENTO, CATEGORIAS } from '../shared/config.js';
import { validarInscricao, validarCPF, somenteDigitos, idadeEm, problemaFaixa } from '../shared/validators.js';
import { obterBanco, ErroNegocio } from './db/index.js';
import { conferirLogin, gerarToken, exigirAdmin, limitarLogin, zerarTentativas, credenciaisConfiguradas } from './auth.js';

const app = express();
const db = await obterBanco();
// API_PORT no desenvolvimento (.env); PORT é a variável padrão dos serviços de hospedagem
const PORTA = Number(process.env.API_PORT || process.env.PORT) || 3001;

app.set('trust proxy', 1);
app.use(express.json({ limit: '20kb' }));

// Envolve handlers async para enviar erros ao middleware de erro
const rota = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function statusInscricoes() {
  const ignorar = process.env.IGNORAR_PERIODO_INSCRICAO === 'true';
  const agora = Date.now();
  const inicio = Date.parse(EVENTO.inicioInscricoes);
  const fim = Date.parse(EVENTO.fimInscricoes);
  const fase = agora < inicio ? 'antes' : agora > fim ? 'encerradas' : 'abertas';
  return { abertas: ignorar || fase === 'abertas', fase, ignorandoPeriodo: ignorar };
}

function exigirPeriodo() {
  const s = statusInscricoes();
  if (s.abertas) return;
  throw new ErroNegocio(
    s.fase === 'antes'
      ? `As inscrições abrem em ${EVENTO.inicioInscricoesBR}.`
      : `As inscrições foram encerradas em ${EVENTO.fimInscricoesBR}.`,
    403,
  );
}

function validarOuFalhar(corpo, opcoes) {
  const { dados, erros } = validarInscricao(corpo, opcoes);
  if (Object.keys(erros).length) throw new ErroNegocio('Verifique os dados informados.', 422, erros);
  return dados;
}

const comIdade = (i) => ({ ...i, idade: idadeEm(i.nascimento), foraDaFaixa: problemaFaixa(i.categoria, i.nascimento) });

// ---------- API pública ----------

app.get(
  '/api/status',
  rota(async (_req, res) => {
    const { camisetaAtiva, limiteCamisetas } = await db.obterConfig();
    res.json({ ...statusInscricoes(), camisetaAtiva, limiteCamisetas });
  }),
);

app.post(
  '/api/inscricoes',
  rota(async (req, res) => {
    exigirPeriodo();
    const dados = validarOuFalhar(req.body, await db.obterConfig());
    const inscricao = await db.criar(dados);
    res.status(201).json(inscricao);
  }),
);

// POST (e não GET) para o CPF não aparecer na URL nem em logs
app.post(
  '/api/inscricoes/consulta',
  rota(async (req, res) => {
    const cpf = somenteDigitos(req.body?.cpf);
    if (!validarCPF(cpf)) throw new ErroNegocio('CPF inválido.', 422);
    const lista = await db.buscarPorCpf(cpf);
    res.json(lista.sort((a, b) => a.numeroInt - b.numeroInt));
  }),
);

app.put(
  '/api/inscricoes/:numero',
  rota(async (req, res) => {
    exigirPeriodo();
    const atual = await db.buscarPorNumero(req.params.numero);
    const cpfConsulta = somenteDigitos(req.body?.cpfConsulta);
    // Só edita quem consultou com o CPF do inscrito ou do responsável
    if (!atual || (cpfConsulta !== atual.cpf && cpfConsulta !== atual.responsavelCpf)) {
      throw new ErroNegocio('Inscrição não encontrada.', 404);
    }
    const config = await db.obterConfig();
    const dados = validarOuFalhar({ ...req.body, cpf: atual.cpf }, config);
    // Com o campo desativado, a edição mantém o tamanho que já estava salvo
    if (!config.camisetaAtiva && atual.camiseta) dados.camiseta = atual.camiseta;
    res.json(await db.atualizar(atual.numero, dados));
  }),
);

app.get(
  '/api/estatisticas',
  rota(async (_req, res) => {
    const lista = (await db.listar()).map(comIdade);
    const idades = lista.map((i) => i.idade);
    res.json({
      total: lista.length,
      mulheres: lista.filter((i) => i.sexo === 'F').length,
      homens: lista.filter((i) => i.sexo === 'M').length,
      criancas: lista.filter((i) => i.categoria === 'KIDS').length,
      maisVelho: idades.length ? Math.max(...idades) : null,
      maisNovo: idades.length ? Math.min(...idades) : null,
      porCategoria: Object.fromEntries(CATEGORIAS.map((c) => [c.id, lista.filter((i) => i.categoria === c.id).length])),
    });
  }),
);

// ---------- Administração ----------

app.post('/api/adm/login', limitarLogin, (req, res) => {
  if (!credenciaisConfiguradas()) {
    return res.status(500).json({ erro: 'Login do administrador não configurado no servidor (.env).' });
  }
  const { usuario, senha } = req.body || {};
  if (!conferirLogin(usuario, senha)) return res.status(401).json({ erro: 'Usuário ou senha incorretos.' });
  zerarTentativas(req.ip);
  res.json({ token: gerarToken() });
});

app.get(
  '/api/adm/inscricoes',
  exigirAdmin,
  rota(async (_req, res) => {
    const lista = (await db.listar()).map(comIdade).sort((a, b) => a.numeroInt - b.numeroInt);
    res.json(lista);
  }),
);

app.get('/api/adm/config', exigirAdmin, rota(async (_req, res) => res.json(await db.obterConfig())));

app.put(
  '/api/adm/config',
  exigirAdmin,
  rota(async (req, res) => {
    const { camisetaAtiva, limiteCamisetas } = req.body || {};
    const mudancas = {};
    if (camisetaAtiva !== undefined) {
      if (typeof camisetaAtiva !== 'boolean') throw new ErroNegocio('Valor inválido.', 422);
      mudancas.camisetaAtiva = camisetaAtiva;
    }
    if (limiteCamisetas !== undefined) {
      if (!Number.isInteger(limiteCamisetas) || limiteCamisetas < 0 || limiteCamisetas > 5000) {
        throw new ErroNegocio('Informe uma quantidade de camisetas entre 0 e 5000.', 422);
      }
      mudancas.limiteCamisetas = limiteCamisetas;
    }
    if (!Object.keys(mudancas).length) throw new ErroNegocio('Nada para alterar.', 422);
    res.json(await db.salvarConfig(mudancas));
  }),
);

app.delete(
  '/api/adm/inscricoes/:numero',
  exigirAdmin,
  rota(async (req, res) => {
    await db.excluir(req.params.numero);
    res.status(204).end();
  }),
);

app.use('/api', (_req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));

// ---------- Site (produção: arquivos gerados pelo `npm run build`) ----------

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
if (existsSync(DIST)) {
  app.use(express.static(DIST, { extensions: ['html'] }));
  app.use((_req, res) => res.status(404).sendFile(join(DIST, 'index.html')));
}

// ---------- Erros ----------

app.use((err, _req, res, _next) => {
  if (err instanceof ErroNegocio) return res.status(err.status).json({ erro: err.message, campos: err.detalhes });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ erro: 'Dados inválidos.' });
  console.error(err);
  res.status(500).json({ erro: 'Erro interno. Tente novamente.' });
});

app.listen(PORTA, (erro) => {
  if (erro) {
    console.error(
      erro.code === 'EADDRINUSE'
        ? `Erro: a porta ${PORTA} já está em uso (outro "npm run dev" aberto?). Feche-o e rode de novo.`
        : erro,
    );
    process.exit(1);
  }
  console.log(`API rodando em http://localhost:${PORTA}`);
  if (!credenciaisConfiguradas()) console.warn('Aviso: ADMIN_USER/ADMIN_PASS não definidos no .env — /adm não terá login.');
});
