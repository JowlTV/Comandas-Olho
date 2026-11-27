/* store.js — dados das comandas.
   Com Firebase configurado (config.js): sincroniza entre celulares em tempo real.
   Sem Firebase: salva só neste aparelho (localStorage). */
const Store = (() => {
  const KEY = 'comandas-v1';
  const LIMITE_LIXEIRA = 100;

  // CARDÁPIO. Itens com tamanhos (P/G) viram uma opção para cada tamanho.
  // destino 'cozinha' = vai para a tela da cozinha. Descrição editável na aba Cardápio.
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
  const porData = (campo) => (a, b) => String(a[campo] || '').localeCompare(String(b[campo] || ''));

  // ---------- Conversão: no Firebase, listas viram objetos { id: valor } ----------
  const listaParaObj = (lista) => Object.fromEntries((lista || []).map((x) => [x.id, x]));
  const comandaFb = (c) => ({ ...c, itens: listaParaObj(c.itens) });
  const normComanda = (c) => ({ ...c, itens: Object.values(c.itens || {}).sort(porData('adicionadoEm')) });

  function deFirebase(raw) {
    raw = raw || {};
    return {
      comandas: Object.values(raw.comandas || {}).filter((c) => c && c.id).map(normComanda).sort(porData('criadaEm')),
      lixeira: Object.values(raw.lixeira || {}).sort(porData('apagadoEm')).reverse()
        .map((e) => (e.tipo === 'comanda' ? { ...e, comanda: normComanda(e.comanda) } : e)),
      precos: raw.precos || {},
      descricoes: raw.descricoes || {},
    };
  }

  function paraFirebase(d) {
    return {
      comandas: Object.fromEntries(d.comandas.map((c) => [c.id, comandaFb(c)])),
      lixeira: Object.fromEntries(d.lixeira.map((e) => [e.id, e.tipo === 'comanda' ? { ...e, comanda: comandaFb(e.comanda) } : e])),
      precos: d.precos, descricoes: d.descricoes,
    };
  }

  // ---------- Estado e sincronização ----------
  function carregarLocal() {
    try { return { ...vazio(), ...JSON.parse(localStorage.getItem(KEY)) }; }
    catch { return vazio(); }
  }

  let dados = carregarLocal();
  let online = false;
  const ouvintes = [];
  const avisar = () => ouvintes.forEach((f) => f());
  const salvarLocal = () => localStorage.setItem(KEY, JSON.stringify(dados));

  const cfg = window.FIREBASE_CONFIG;
  const usarFirebase = !!(cfg && cfg.databaseURL && window.firebase);
  let raiz = null;
  const canal = !usarFirebase && 'BroadcastChannel' in window ? new BroadcastChannel('comandas') : null;

  if (usarFirebase) {
    firebase.initializeApp(cfg);
    const db = firebase.database();
    raiz = db.ref(window.FIREBASE_PASTA || 'comandas-olho');
    raiz.on('value', (snap) => { dados = deFirebase(snap.val()); salvarLocal(); avisar(); });
    db.ref('.info/connected').on('value', (s) => { online = !!s.val(); avisar(); });
  } else {
    const recarregar = () => { dados = carregarLocal(); avisar(); };
    if (canal) canal.onmessage = recarregar;
    window.addEventListener('storage', (e) => { if (e.key === KEY) recarregar(); });
  }

  // Grava a mudança: local sempre; no Firebase só os caminhos alterados (evita um celular apagar o outro).
  function gravar(mudancas) {
    salvarLocal();
    if (raiz) raiz.update(mudancas);
    else if (canal) canal.postMessage('mudou');
    avisar();
  }

  // ---------- Cardápio ----------
  function chaves() {
    return MENU.flatMap((p) => (p.tamanhos.length
      ? p.tamanhos.map((t) => ({ chave: `${p.id}-${t}`, nome: `${p.nome} ${t}`, destino: p.destino, padrao: p.descricao }))
      : [{ chave: p.id, nome: p.nome, destino: p.destino, padrao: p.descricao }])
    ).map((k) => ({ ...k, descricao: dados.descricoes[k.chave] ?? k.padrao }));
  }

  const comanda = (id) => dados.comandas.find((c) => c.id === id);
  const itemDe = (cid, iid) => { const c = comanda(cid); return c && c.itens.find((i) => i.id === iid); };
  const pItem = (cid, it) => ({ [`comandas/${cid}/itens/${it.id}`]: it });

  // ---------- Comandas ----------
  function criarComanda(nome, referencia) {
    const c = { id: novoId(), nome: nome.trim(), referencia: referencia.trim(), status: 'aberta', itens: [], criadaEm: agora(), fechadaEm: null };
    dados.comandas.push(c);
    gravar({ [`comandas/${c.id}`]: comandaFb(c) });
    return c.id;
  }

  function adicionarItem(cid, chave, qtd) {
    const c = comanda(cid);
    const def = chaves().find((x) => x.chave === chave);
    if (!c || c.status !== 'aberta' || !def) return;
    const it = { id: novoId(), chave, nome: def.nome, destino: def.destino, qtd, pronto: false, prontoEm: null, entregue: false, adicionadoEm: agora() };
    c.itens.push(it);
    gravar(pItem(cid, it));
  }

  function alterarQtd(cid, iid, delta) {
    const it = itemDe(cid, iid);
    if (!it) return;
    it.qtd = Math.max(1, it.qtd + delta);
    gravar(pItem(cid, it));
  }

  function entradaLixeira(entrada, mudancas) {
    const e = { ...entrada, id: novoId(), apagadoEm: agora() };
    dados.lixeira.unshift(e);
    mudancas[`lixeira/${e.id}`] = e.tipo === 'comanda' ? { ...e, comanda: comandaFb(e.comanda) } : e;
    dados.lixeira.splice(LIMITE_LIXEIRA).forEach((velha) => { mudancas[`lixeira/${velha.id}`] = null; });
  }

  function removerItem(cid, iid) {
    const c = comanda(cid);
    const i = c ? c.itens.findIndex((x) => x.id === iid) : -1;
    if (i < 0) return;
    const [item] = c.itens.splice(i, 1);
    const m = { [`comandas/${cid}/itens/${iid}`]: null };
    entradaLixeira({ tipo: 'item', comandaId: cid, comandaNome: c.nome, item }, m);
    gravar(m);
  }

  function excluirComanda(cid) {
    const i = dados.comandas.findIndex((c) => c.id === cid);
    if (i < 0) return;
    const [c] = dados.comandas.splice(i, 1);
    const m = { [`comandas/${cid}`]: null };
    entradaLixeira({ tipo: 'comanda', comanda: c }, m);
    gravar(m);
  }

  function restaurar(eid) {
    const e = dados.lixeira.find((x) => x.id === eid);
    if (!e) return;
    const m = { [`lixeira/${eid}`]: null };
    if (e.tipo === 'comanda') {
      dados.comandas.push(e.comanda);
      m[`comandas/${e.comanda.id}`] = comandaFb(e.comanda);
    } else {
      let c = comanda(e.comandaId);
      if (!c) {
        c = { id: e.comandaId, nome: `${e.comandaNome} (restaurada)`, referencia: '', status: 'aberta', itens: [], criadaEm: agora(), fechadaEm: null };
        dados.comandas.push(c);
        m[`comandas/${c.id}`] = comandaFb(c);
      }
      c.itens.push(e.item);
      m[`comandas/${c.id}/itens/${e.item.id}`] = e.item;
    }
    dados.lixeira = dados.lixeira.filter((x) => x.id !== eid);
    gravar(m);
  }

  function setStatus(id, status) {
    const c = comanda(id);
    if (!c) return;
    c.status = status;
    c.fechadaEm = status === 'fechada' ? agora() : null;
    gravar({ [`comandas/${id}/status`]: c.status, [`comandas/${id}/fechadaEm`]: c.fechadaEm });
  }

  // Cozinha dá OK (pronto) ou desfaz.
  function marcarPronto(cid, iid, valor = true) {
    const it = itemDe(cid, iid);
    if (!it) return;
    it.pronto = valor;
    it.prontoEm = valor ? agora() : null;
    if (!valor) it.entregue = false;
    gravar(pItem(cid, it));
  }

  // Garçom confirma que levou a comida.
  function marcarEntregue(cid, iid, valor = true) {
    const it = itemDe(cid, iid);
    if (!it) return;
    it.entregue = valor;
    gravar(pItem(cid, it));
  }

  function prontosParaEntregar() {
    return dados.comandas
      .flatMap((c) => c.itens.filter((i) => i.destino === 'cozinha' && i.pronto && !i.entregue).map((i) => ({ c, i })))
      .sort((a, b) => String(a.i.prontoEm || '').localeCompare(String(b.i.prontoEm || '')));
  }

  function setPreco(chave, valor) {
    const n = parseFloat(String(valor).replace(',', '.'));
    const v = isNaN(n) || n < 0 ? null : n;
    if (v == null) delete dados.precos[chave]; else dados.precos[chave] = v;
    gravar({ [`precos/${chave}`]: v });
  }

  function setDescricao(chave, texto) {
    dados.descricoes[chave] = String(texto).trim();
    gravar({ [`descricoes/${chave}`]: dados.descricoes[chave] });
  }

  function totalComanda(c) {
    let total = 0, semPreco = 0;
    c.itens.forEach((it) => {
      const p = dados.precos[it.chave];
      if (p == null) semPreco += it.qtd; else total += p * it.qtd;
    });
    return { total, semPreco };
  }

  const backupJSON = () => JSON.stringify({ exportadoEm: agora(), ...dados }, null, 2);

  function importarBackup(texto) {
    try {
      const d = JSON.parse(texto);
      if (!Array.isArray(d.comandas) || !Array.isArray(d.lixeira)) return false;
      dados = { ...vazio(), comandas: d.comandas, lixeira: d.lixeira, precos: d.precos || {}, descricoes: d.descricoes || {} };
      salvarLocal();
      if (raiz) raiz.set(paraFirebase(dados));
      else if (canal) canal.postMessage('mudou');
      avisar();
      return true;
    } catch { return false; }
  }

  return {
    MENU, chaves,
    comandas: () => dados.comandas,
    lixeira: () => dados.lixeira,
    precos: () => dados.precos,
    comanda, criarComanda, adicionarItem, alterarQtd, removerItem, excluirComanda, restaurar,
    fecharComanda: (id) => setStatus(id, 'fechada'),
    reabrirComanda: (id) => setStatus(id, 'aberta'),
    marcarPronto, marcarEntregue, prontosParaEntregar,
    setPreco, setDescricao, totalComanda, brl, backupJSON, importarBackup,
    modo: () => (usarFirebase ? (online ? 'online' : 'offline') : 'local'),
    assinar: (f) => ouvintes.push(f),
  };
})();

// Indicador de conexão no topo (elemento #conexao, se existir)
function mostrarConexao() {
  const el = document.getElementById('conexao');
  if (!el) return;
  const m = Store.modo();
  el.textContent = { online: '🟢', offline: '🔴', local: '📱' }[m];
  el.title = { online: 'Sincronizado', offline: 'Sem internet — salvo no aparelho', local: 'Só neste aparelho (Firebase não configurado)' }[m];
}
Store.assinar(mostrarConexao);
mostrarConexao();
