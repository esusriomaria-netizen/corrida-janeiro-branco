# 3ª Corrida Janeiro Branco — Inscrições

Site de inscrições (mobile first) com **Vite + Bootstrap 5** e **Firebase** (banco e login). Publicado no GitHub Pages:
<https://esusriomaria-netizen.github.io/corrida-janeiro-branco/>

## Rodar no computador
Pré-requisito: [Node.js 22+](https://nodejs.org).

```bash
npm install
npm run dev
```

Abra <http://localhost:5173>. **Atenção:** no computador o site usa o mesmo banco do site publicado.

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
- Número de inscrição sequencial a partir de **001**, sem repetição (contador único no banco), **pulando 13 e 22**.
  Na lista dos 100 primeiros esses números aparecem **em branco**. Números excluídos não são reaproveitados.
- CPF único por inscrição. Na edição o **número e o CPF não mudam**.
- Idade calculada **no dia da corrida (24/01/2027)**: Kids até 12, Master 40+, Livre/Elite 13+ (*a confirmar*).
- Inscrições só entre 04/01 e 20/01/2027 (horário de Brasília). Para testar fora do período, ligue o **modo teste** no `/adm`.
- PDF do comprovante gerado no navegador (A4 com dois cards) — nada é guardado no servidor.

## Onde alterar
- Datas, local, categorias, textos e faixas de idade: [`shared/config.js`](shared/config.js)
- Cores e visual: [`client/src/styles/main.scss`](client/src/styles/main.scss)
- Imagens: veja [`docs/IMAGENS.md`](docs/IMAGENS.md)
- Regras de segurança, modo teste e cuidados antes da abertura: veja [`docs/FIREBASE.md`](docs/FIREBASE.md)

## Publicar
Cada `git push` na branch `main` publica o site sozinho (aba **Actions** do GitHub mostra o andamento).
