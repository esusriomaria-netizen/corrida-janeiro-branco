// Acesso ao banco pela área /adm (exige login no Firebase Authentication).
import { getAuth, connectAuthEmulator, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, getDoc, getDocs, setDoc, writeBatch } from 'firebase/firestore/lite';
import { app, db, EMULADOR } from './firebase.js';
import { CONFIG_PADRAO, ErroApi, lerConfig, lerInscricao, refs, traduzirErro } from './dados.js';
import { idadeEm, problemaFaixa } from '../../../shared/validators.js';

const auth = getAuth(app);
if (EMULADOR) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });

export const aoMudarLogin = (fn) => onAuthStateChanged(auth, fn);
export const sair = () => signOut(auth);

export async function entrar(email, senha) {
  try {
    await signInWithEmailAndPassword(auth, email.trim(), senha);
  } catch (e) {
    if (e.code === 'auth/too-many-requests') throw new ErroApi('Muitas tentativas. Aguarde alguns minutos.', 429);
    if (e.code === 'auth/network-request-failed') throw new ErroApi('Sem conexão. Verifique sua internet.', 0);
    if (['auth/invalid-credential', 'auth/invalid-email', 'auth/missing-password', 'auth/user-not-found', 'auth/wrong-password'].includes(e.code)) {
      throw new ErroApi('E-mail ou senha incorretos.', 401);
    }
    throw traduzirErro(e);
  }
}

// Envolve as operações para traduzir os erros do Firebase
const seguro = (fn) => async (...args) => {
  try {
    return await fn(...args);
  } catch (e) {
    throw traduzirErro(e);
  }
};

// No primeiro acesso do administrador, cria a configuração e o contador de números
export const prepararBanco = seguro(async () => {
  const [geral, contador] = await Promise.all([getDoc(refs.geral()), getDoc(refs.contador())]);
  if (!geral.exists()) await setDoc(refs.geral(), CONFIG_PADRAO);
  if (!contador.exists()) await setDoc(refs.contador(), { ultimo: 0, token: '' });
});

export const listarInscricoes = seguro(async () => {
  const snap = await getDocs(collection(db, 'inscricoes'));
  return snap.docs
    .map(lerInscricao)
    .map((i) => ({ ...i, idade: idadeEm(i.nascimento), foraDaFaixa: problemaFaixa(i.categoria, i.nascimento) }))
    .sort((a, b) => a.numeroInt - b.numeroInt);
});

export const salvarConfig = seguro(async (mudancas) => {
  await setDoc(refs.geral(), mudancas, { merge: true });
  return lerConfig();
});

function apagar(lote, i) {
  lote.delete(refs.inscricao(i.cpf));
  lote.delete(refs.recibo(i.token));
  lote.delete(refs.anonimo(i.token));
  if (i.responsavelCpf) lote.delete(refs.crianca(i.responsavelCpf, i.cpf));
}

// O número excluído não é reaproveitado
export const excluirInscricao = seguro(async (inscricao) => {
  const lote = writeBatch(db);
  apagar(lote, inscricao);
  await lote.commit();
});

// Apaga TODAS as inscrições e volta o contador para 001. Só no modo teste.
export const zerarTestes = seguro(async () => {
  if (!(await lerConfig()).modoTeste) throw new ErroApi('Só é possível zerar com o modo teste ligado.', 403);
  const inscricoes = await listarInscricoes();
  for (let k = 0; k < inscricoes.length; k += 100) {
    const lote = writeBatch(db);
    inscricoes.slice(k, k + 100).forEach((i) => apagar(lote, i));
    await lote.commit();
  }
  await setDoc(refs.contador(), { ultimo: 0, token: '' });
});
