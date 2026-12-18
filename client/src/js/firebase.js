// Conexão com o Firebase. Estes dados são públicos por natureza (vão para o navegador);
// quem protege o banco são as regras em firebase/firestore.rules.
import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore/lite';

export const app = initializeApp({
  apiKey: 'AIzaSyD-O_w9nvRdcUvQq67ail2U2qqsMiv5Zsw',
  authDomain: 'corrida-janeiro-branco.firebaseapp.com',
  projectId: 'corrida-janeiro-branco',
  storageBucket: 'corrida-janeiro-branco.firebasestorage.app',
  messagingSenderId: '283327916337',
  appId: '1:283327916337:web:b78b9b9e3e161426aee810',
});

export const db = getFirestore(app);

// Só para testes no computador, com o emulador do Firebase (VITE_EMULADOR=true)
export const EMULADOR = import.meta.env?.VITE_EMULADOR === 'true';
if (EMULADOR) connectFirestoreEmulator(db, '127.0.0.1', 8085);
