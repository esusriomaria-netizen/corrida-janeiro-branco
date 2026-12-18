// Gera firebase/publicar.rules com o e-mail do administrador (lido do .env, que não vai para o GitHub).
// Uso: npm run regras
import { readFileSync, writeFileSync } from 'node:fs';

const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
if (!/^[^\s@']+@[^\s@']+\.[^\s@']+$/.test(email)) {
  console.error('Defina ADMIN_EMAIL no arquivo .env (o e-mail do administrador criado no Firebase).');
  process.exit(1);
}
const pasta = new URL('../firebase/', import.meta.url);
const regras = readFileSync(new URL('firestore.rules', pasta), 'utf8').replace('__EMAIL_DO_ADMIN__', email);
writeFileSync(new URL('publicar.rules', pasta), regras);
console.log('Pronto: firebase/publicar.rules. Copie tudo e cole no console: Firestore Database → Regras → Publicar.');
