# 3ª Corrida Janeiro Branco — Inscrições

Site de inscrições (mobile first) com **Vite + Bootstrap 5** no front e **Express** na API.

## Rodar no computador
Pré-requisito: [Node.js 22+](https://nodejs.org).

```bash
npm install
copy .env.example .env   # e edite as senhas (já existe um .env pronto para desenvolvimento)
npm run dev
```

Abra <http://localhost:5173>. A API roda em <http://localhost:3001> (o Vite encaminha `/api`).

## Páginas
| Rota | O que faz |
|---|---|
| `/` | Logo + botões Inscrever-se, Consultar inscrição e Informações do evento |
| `/inscricao` | Formulário (categoria primeiro; campos liberam depois). Também usado para **editar** |
| `/consulta` | Busca por CPF (da pessoa ou do responsável, na Kids), imprime comprovante, edita |
| `/evento` | Informações, categorias, percurso e curiosidades (idades, homens/mulheres, crianças) |
| `/categorias` | Explicação de cada categoria |
| `/adm` | Login único → lista, busca, comprovante, exclusão, “fora da faixa”, PDF da relação e dos 100 primeiros |

## Regras implementadas
- Número de inscrição sequencial a partir de **001**, sem repetição (fila única no servidor), **pulando 13 e 22**.
  Na lista dos 100 primeiros esses números aparecem **em branco**. Números excluídos não são reaproveitados.
- CPF único por inscrição. Na edição o **número e o CPF não mudam**.
- Idade calculada **no dia da corrida (24/01/2027)**: Kids até 12, Master 40+, Livre/Elite 13+ (*a confirmar*).
- Inscrições só entre 04/01 e 20/01/2027 (horário de Brasília). Para testar fora do período: `IGNORAR_PERIODO_INSCRICAO=true` no `.env`.
- PDF do comprovante gerado no navegador (A4 com dois cards) — nada é guardado no servidor.

## Onde alterar
- Datas, local, categorias, textos e faixas de idade: [`shared/config.js`](shared/config.js)
- Cores e visual: [`client/src/styles/main.scss`](client/src/styles/main.scss)
- Imagens: veja [`docs/IMAGENS.md`](docs/IMAGENS.md)
- Firebase (próxima etapa): veja [`docs/FIREBASE.md`](docs/FIREBASE.md)

## Produção
```bash
npm run build   # gera a pasta dist/
npm start       # Express serve o site e a API na porta PORT
```
