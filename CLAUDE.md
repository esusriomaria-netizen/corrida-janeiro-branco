# Contexto para o Claude

Site de inscrições da 3ª Corrida Janeiro Branco. Responda em português, com passos simples. Leia também `README.md`, `docs/FIREBASE.md` e `docs/IMAGENS.md`.

**Este repositório é público:** nunca colocar aqui senhas, e-mail do administrador ou dados de inscritos.

## Como funciona
- Vite + Bootstrap, sem servidor (decisão do responsável: não voltar com Express). O navegador fala direto com o Firebase.
- Cada `git push` na `main` publica no GitHub Pages. Só fazer commit ou push quando for pedido. Git pelo terminal, sem GitHub Desktop.
- `npm run dev` usa o **banco real**. Para testar gravações, usar o emulador do Firebase (`VITE_EMULADOR=true`; Firestore na porta 8085, Auth na 9099).
- `client/src/js/dados.js` (páginas públicas), `dados-adm.js` (/adm) e `simulacao.js` (pessoas fictícias) concentram o acesso ao banco.
- Datas, idades, tamanhos e números pulados estão em `shared/config.js` **e** em `firebase/firestore.rules`: mudar nos dois. Depois, `npm run regras` (precisa de `ADMIN_EMAIL` no `.env`) e colar o resultado no console do Firebase.

## Decisões que não devem mudar sem perguntar
- Números 13 e 22 são pulados e aparecem em branco na lista dos 100 primeiros. "100 primeiros" são 100 pessoas: nº 001 a 102.
- Na edição, o número e o CPF não mudam. Número excluído não é reaproveitado.
- O comprovante é usado como número de peito: número gigante e marcas para furar e passar o cordão.
- Usar "Concentração", não "Largada". A categoria se chama "Elite".
- A quantidade de camisetas é definida no /adm. Não mostrar "você garantiu sua camiseta".

## Pendências
- Antes de 04/01/2027: zerar as inscrições de teste e desligar o modo teste no /adm.
- Imagens reais (ver `docs/IMAGENS.md`).
- Link do grupo: `LINK_GRUPO_INFORMACOES` em `shared/config.js`.
- Confirmar a idade mínima de 13 anos em Livre e Elite.
- Percurso em 3D na página do evento.
