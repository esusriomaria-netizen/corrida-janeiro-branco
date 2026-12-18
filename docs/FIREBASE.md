# Firebase e publicação

O site não tem servidor: o navegador conversa direto com o Firebase, e as páginas ficam no GitHub Pages.
O que protege os dados são as regras em [`firebase/firestore.rules`](../firebase/firestore.rules).

## Publicar as regras de segurança
Necessário na primeira vez e sempre que `firebase/firestore.rules` mudar.

1. No `.env`, confira `ADMIN_EMAIL` (o e-mail criado em Authentication).
2. Rode `npm run regras`. Isso cria `firebase/publicar.rules` (não vai para o GitHub).
3. Copie todo o conteúdo e cole em **Firestore Database → Regras**, no lugar do que estiver lá. Clique em **Publicar**.

## Primeiro acesso
Entre em `/adm` com o e-mail e a senha do administrador. Esse primeiro acesso cria a configuração e o
contador de números. **Antes disso ninguém consegue se inscrever.**

## Antes de abrir as inscrições (até 03/01/2027)
1. No `/adm`, com o **modo teste** ligado, clique em **Zerar inscrições de teste**.
2. **Desligue o modo teste.** As inscrições abrem sozinhas em 04/01 e fecham em 20/01/2027.

## Regras repetidas em dois lugares
Estes valores estão em `shared/config.js` **e** em `firebase/firestore.rules`. Se mudar um, mude o outro e publique as regras:
período de inscrição, data da corrida, idades das categorias, tamanhos de camiseta e números pulados (13 e 22).

## Como os dados ficam protegidos
- Listar, excluir e mudar configurações: só o administrador.
- Ver ou editar uma inscrição: quem souber o CPF dela (ou o do responsável, na Kids).
- Número: sai de um contador único, junto com a inscrição. Não repete nem volta.
- As curiosidades usam registros só com sexo, categoria e idade, sem nome nem CPF.

## Limites do plano gratuito (por dia)
50 mil leituras e 20 mil gravações. Cada vez que o `/adm` carrega, gasta uma leitura por inscrito.
