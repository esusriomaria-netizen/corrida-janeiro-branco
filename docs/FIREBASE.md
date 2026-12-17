# Firebase — passo a passo (etapa 2, sem Express)

Decisão: o site vai funcionar **sem servidor Express**. O navegador conversa direto com o Firebase
e o site é publicado de graça no **GitHub Pages**.

Hoje (etapa 1) tudo roda no computador com um banco local. Siga os passos abaixo e me avise —
eu faço a troca do Express pelo Firebase.

## 1. Criar o projeto
1. Acesse <https://console.firebase.google.com> com a conta Google da organização.
2. **Adicionar projeto** → nome sugerido: `corrida-janeiro-branco`.
3. Google Analytics: pode desativar.
4. Plano: **Spark (gratuito)** — não precisa de cartão.

## 2. Criar o banco (Firestore)
1. Menu: **Criação → Firestore Database → Criar banco de dados**.
2. Local: **southamerica-east1 (São Paulo)** — não dá para trocar depois.
3. Modo: **produção**. (Eu escrevo as regras de segurança depois.)

## 3. Registrar o site (app da Web)
1. Na página inicial do projeto, clique no ícone **`</>`** (Web).
2. Apelido: `site-inscricoes`. **Não** marque “Firebase Hosting”.
3. Vai aparecer um bloco `firebaseConfig = { apiKey: ..., projectId: ... }`.
   **Copie e me mande esse bloco.** Ele não é secreto (fica visível no site de qualquer jeito);
   quem protege os dados são as regras de segurança.

## 4. Login do administrador (/adm)
1. Menu: **Criação → Authentication → Vamos começar**.
2. Em **Método de login**, ative **E-mail/senha**.
3. Em **Usuários → Adicionar usuário**: crie o e-mail e a senha do administrador.
   Esse único login pode ser usado em vários computadores ao mesmo tempo.
   ⚠️ **Não me mande a senha** — só o e-mail (vou usar nas regras de segurança).
4. Em **Configurações → Domínios autorizados**, adicione: `esusriomaria-netizen.github.io`

## 5. GitHub
- Instale o Git (<https://git-scm.com/download/win>) ou o **GitHub Desktop** (<https://desktop.github.com>) — hoje o Git não está instalado neste computador.
- Para usar o GitHub Pages de graça, o repositório precisa ser **público**
  (o código fica visível, mas os dados dos inscritos ficam no Firebase, protegidos).
- Site ficará em: `https://esusriomaria-netizen.github.io/corrida-janeiro-branco/`

## O que eu faço depois
- Tiro o Express e ligo as páginas direto no Firestore.
- Número de inscrição gerado em uma **transação** (contador único): impossível repetir número,
  mesmo com muita gente se inscrevendo ao mesmo tempo. **13 e 22 continuam pulados.**
- CPF como identificador da inscrição → o mesmo CPF não se inscreve duas vezes.
- Regras de segurança: ninguém consegue listar ou apagar inscrições pelo site; só o administrador logado.
  Período de inscrição (04/01 a 20/01/2027) e campos obrigatórios também conferidos nas regras.
- Publicação automática no GitHub Pages a cada atualização do repositório.

## Limites do plano gratuito
50 mil leituras e 20 mil gravações **por dia** — sobra para uma corrida municipal.
