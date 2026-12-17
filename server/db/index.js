// Escolhe o banco de dados. Hoje: local (JSON). Depois: DB_DRIVER=firebase.
import { db as local } from './local.js';

const driver = process.env.DB_DRIVER || 'local';

export async function obterBanco() {
  if (driver === 'firebase') {
    const { db } = await import('./firebase.js');
    return db;
  }
  return local;
}

export { ErroNegocio } from './erros.js';
