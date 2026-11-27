/* store.js — dados das comandas.
   Salva no aparelho (localStorage) e avisa as outras abas do mesmo navegador. */
const Store = (() => {
  const KEY = 'comandas-v1';
  const LIMITE_LIXEIRA = 100;

  // CARDÁPIO. Itens com tamanhos (P/G) viram uma opção para cada tamanho.
  // destino 'cozinha' = vai para a tela da cozinha. A descrição pode ser editada na aba Cardápio.
  const MENU = [
    { id: 'pilsen', nome: 'Pilsen Tcheca', tamanhos: ['P', 'G'], destino: 'bar', descricao: 'Cerveja clara, leve e refrescante.' },
    { id: 'ipa', nome: 'IPA', tamanhos: ['P', 'G'], destino: 'bar', descricao: 'Cerveja lupulada, amarga e aromática.' },
    { id: 'apa', nome: 'APA', tamanhos: ['P', 'G'], destino: 'bar', descricao: 'Pale ale americana, amargor equilibrado.' },
    { id: 'witt', nome: 'Witt', tamanhos: ['P', 'G'], destino: 'bar', descricao: 'Cerveja de trigo, leve e cítrica.' },
    { id: 'cha', nome: 'Chá de buceta', tamanhos: [], destino: 'bar', descricao: '' },
    { id: 'champanhe', nome: 'Taça de champanhe', tamanhos: [], destino: 'bar', descricao: '' },
    { id: 'vinho', nome: 'Vinho', tamanhos: [], destino: 'bar', descricao: '' },
    { id: 'refri', nome: 'Refri', tamanhos: [], destino: 'bar', descricao: '' },
    { id: 'agua', nome: 'Água', tamanhos: [], destino: 'bar', descricao: '' },
    // COMIDAS
    { id: 'sanduba', nome: 'Sanduba', tamanhos: [], destino: 'cozinha', descricao: '' },
    { id: 'pastelzinhos', nome: 'Mini pastelzinhos', tamanhos: [], destino: 'cozinha', descricao: '' },
  ];

  const vazio = () => ({ comandas: [], lixeira: [], precos: {}, descricoes: {} });
  const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const agora = () => new Date().toISOString();
  const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  function carregar() {
    try { return { ...vazio(), ...JSON.parse(localStorage.getItem(KEY)) }; }
    catch { return vazio(); }
  }

  let dados = carregar();
  const ouvintes = [];
  const canal = 'BroadcastChannel' in window ? new BroadcastChannel('comandas') : null;

  function avisar() { ouvintes.forEach((f) => f()); }

  function salvar() {
    localStorage.setItem(KEY, JSON.stringify(dados));
    if (canal) canal.postMessage('mudou');
    avisar();
  }

  function recarregar() { dados = carregar(); avisar(); }
  if (canal) canal.onmessage = recarregar;
  window.addEventListener('storage', (e) => { if (e.key === KEY) recarregar(); });

  // Lista plana de opções: { chave, nome, destino, descricao }.
  function chaves() {
    return MENU.flatMap((p) => (p.tamanhos.length
      ? p.tamanhos.map((t) => ({ chave: `${p.id}-${t}`, nome: `${p.nome} ${t}`, destino: p.destino, padrao: p.descricao }))
      : [{ chave: p.id, nome: p.nome, destino: p.destino, padrao: p.descricao }])
    ).map((k) => ({ ...k, descricao: dados.descricoes[k.chave] ?? k.padrao }));
  }

  const comanda = (id) => dados.comandas.find((c) => c.id === id);
  const itemDe = (comandaId, itemId) => { const c = comanda(comandaId); return c && c.itens.find((i) => i.id === itemId); };

  function criarComanda(nome, referencia) {
    const c = { id: novoId(), nome: nome.trim(), referencia: referencia.trim(), status: 'aberta', itens: [], criadaEm: agora(), fechadaEm: null };
    dados.comandas.push(c);
    salvar();
    return c.id;
  }

  function adicionarItem(comandaId, chave, qtd) {
    const c = comanda(comandaId);
    const def = chaves().find((x) => x.chave === chave);
    if (!c || c.status !== 'aberta' || !def) return;
    c.itens.push({ id: novoId(), chave, nome: def.nome, destino: def.destino, qtd, pronto: false, entregue: false, adicionadoEm: agora() });
    salvar();
  }

  function alterarQtd(comandaId, itemId, delta) {
    const it = itemDe(comandaId, itemId);
    if (!it) return;
    it.qtd = Math.max(1, it.qtd + delta);
    salvar();
  }

  function removerItem(comandaId, itemId) {
    const c = comanda(comandaId);
    if (!c) return;
    const i = c.itens.findIndex((x) => x.id === itemId);
    if (i < 0) return;
    const [item] = c.itens.splice(i, 1);
    lixeiraPush({ tipo: 'item', comandaId, comandaNome: c.nome, item });
    salvar();
  }

  function excluirComanda(comandaId) {
    const i = dados.comandas.findIndex((c) => c.id === comandaId);
    if (i < 0) return;
    const [c] = dados.comandas.splice(i, 1);
    lixeiraPush({ tipo: 'comanda', comanda: c });
    salvar();
  }

  function lixeiraPush(entrada) {
    dados.lixeira.unshift({ ...entrada, id: novoId(), apagadoEm: agora() });
    dados.lixeira = dados.lixeira.slice(0, LIMITE_LIXEIRA);
  }

  function restaurar(entradaId) {
    const e = dados.lixeira.find((x) => x.id === entradaId);
    if (!e) return;
    if (e.tipo === 'comanda') {
      dados.comandas.push(e.comanda);
    } else {
      let c = comanda(e.comandaId);
      if (!c) {
        c = { id: e.comandaId, nome: `${e.comandaNome} (restaurada)`, referencia: '', status: 'aberta', itens: [], criadaEm: agora(), fechadaEm: null };
        dados.comandas.push(c);
      }
      c.itens.push(e.item);
    }
    dados.lixeira = dados.lixeira.filter((x) => x.id !== entradaId);
    salvar();
  }

  function fecharComanda(id) {
    const c = comanda(id);
    if (!c) return;
    c.status = 'fechada';
    c.fechadaEm = agora();
    salvar();
  }

  function reabrirComanda(id) {
    const c = comanda(id);
    if (!c) return;
    c.status = 'aberta';
    c.fechadaEm = null;
    salvar();
  }

  // Cozinha dá OK (pronto) ou desfaz.
  function marcarPronto(comandaId, itemId, valor = true) {
    const it = itemDe(comandaId, itemId);
    if (!it) return;
    it.pronto = valor;
    it.prontoEm = valor ? agora() : null;
    if (!valor) it.entregue = false;
    salvar();
  }

  // Garçom confirma que levou a comida até a pessoa.
  function marcarEntregue(comandaId, itemId, valor = true) {
    const it = itemDe(comandaId, itemId);
    if (!it) return;
    it.entregue = valor;
    salvar();
  }

  // Comidas prontas que o garçom ainda não levou (menu lateral).
  function prontosParaEntregar() {
    return dados.comandas
      .flatMap((c) => c.itens.filter((i) => i.destino === 'cozinha' && i.pronto && !i.entregue).map((i) => ({ c, i })))
      .sort((a, b) => (a.i.prontoEm || '').localeCompare(b.i.prontoEm || ''));
  }

  function setPreco(chave, valor) {
    const n = parseFloat(String(valor).replace(',', '.'));
    if (isNaN(n) || n < 0) delete dados.precos[chave];
    else dados.precos[chave] = n;
    salvar();
  }

  function setDescricao(chave, texto) {
    dados.descricoes[chave] = String(texto).trim();
    salvar();
  }

  // Soma só itens com preço; conta quantos ficaram sem preço.
  function totalComanda(c) {
    let total = 0, semPreco = 0;
    c.itens.forEach((it) => {
      const p = dados.precos[it.chave];
      if (p == null) semPreco += it.qtd;
      else total += p * it.qtd;
    });
    return { total, semPreco };
  }

  function backupJSON() {
    return JSON.stringify({ exportadoEm: agora(), ...dados }, null, 2);
  }

  function importarBackup(texto) {
    try {
      const d = JSON.parse(texto);
      if (!Array.isArray(d.comandas) || !Array.isArray(d.lixeira)) return false;
      dados = { ...vazio(), ...d, precos: d.precos || {}, descricoes: d.descricoes || {} };
      salvar();
      return true;
    } catch { return false; }
  }

  return {
    MENU, chaves,
    comandas: () => dados.comandas,
    lixeira: () => dados.lixeira,
    precos: () => dados.precos,
    comanda, criarComanda, adicionarItem, alterarQtd, removerItem, excluirComanda, restaurar,
    fecharComanda, reabrirComanda, marcarPronto, marcarEntregue, prontosParaEntregar,
    setPreco, setDescricao, totalComanda, brl, backupJSON, importarBackup,
    assinar: (f) => ouvintes.push(f),
  };
})();
