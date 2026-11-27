/* config.js — conexão com o Firebase (para garçom e cozinha em celulares diferentes).
   Cole aqui a configuração do seu projeto Firebase. Enquanto estiver null,
   o sistema funciona só no aparelho (sem sincronizar). */
window.FIREBASE_CONFIG = {
  databaseURL: "https://comandas-olho-default-rtdb.firebaseio.com",
  projectId: "comandas-olho"
};

/* Exemplo (troque pelos dados do seu projeto):
window.FIREBASE_CONFIG = {
  apiKey: "AIza...",
  authDomain: "seu-projeto.firebaseapp.com",
  databaseURL: "https://seu-projeto-default-rtdb.firebaseio.com",
  projectId: "seu-projeto",
  appId: "1:123:web:abc"
};
*/

// Pasta dentro do banco onde ficam os dados.
window.FIREBASE_PASTA = 'comandas-olho';
