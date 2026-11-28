/* app-garcom.js — telas do garçom (comandas, fechadas, cardápio, lixeira) e menu lateral de prontos. */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '');

let aba = 'abertas';   // abertas | fechadas | cardapio | lixeira
let comandaId = null;  // comanda aberta na tela de detalhe
let busca = '';        // texto da lupa
let ultimoProntos = Store.prontosParaEntregar().length;

function render() {
  const c = comandaId ? Store.comanda(comandaId) : null;
  comandaId = c ? comandaId : null;
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('ativa', b.dataset.aba === aba && !c));
  const telas = { abertas: telaAbertas, fechadas: telaFechadas, cardapio: telaCardapio, lixeira: telaLixeira };
  // Se está digitando na lupa, atualiza só a lista (não fecha o teclado)
  if (!c && document.activeElement && document.activeElement.id === 'busca') {
    $('#lista').innerHTML = listaComandas(aba === 'fechadas' ? 'fechada' : 'aberta');
    renderLateral();
    return;
  }
  $('#main').innerHTML = c ? telaComanda(c) : telas[aba]();
  renderLateral();
}

// ---------- Menu lateral: comidas prontas para levar ----------
function renderLateral() {
  const lista = Store.prontosParaEntregar();
  const n = lista.length;
  $('#badge').textContent = n;
  $('#badge').hidden = n === 0;
  $('#lateral-lista').innerHTML = n
    ? lista.map(({ c, i }) => `<div class="card">
        <strong>${esc(i.nome)} × ${i.qtd}</strong>
        <div class="muted">${esc(c.nome)}${c.referencia ? ' · ' + esc(c.referencia) : ''} · pronto ${hora(i.prontoEm)}</div>
        <div class="linha" style="margin-top:8px">
          <button data-act="verComanda" data-c="${c.id}">Ver comanda</button>
          <button class="primario" data-act="levei" data-c="${c.id}" data-id="${i.id}">Entreguei</button>
        </div></div>`).join('')
    : '<div class="vazio">Nada pendente. Quando a cozinha der OK, aparece aqui.</div>';

  // Aviso quando chega algo novo
  if (n > ultimoProntos) {
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    $('#btnLateral').classList.add('pisca');
    setTimeout(() => $('#btnLateral').classList.remove('pisca'), 3000);
  }
  ultimoProntos = n;
}

// Pisca o botão tocado para confirmar que entrou
function avisoAdd(el) {
  const b = document.querySelector(`[data-chave="${el.dataset.chave}"]`);
  if (b) { b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 400); }
  if (navigator.vibrate) navigator.vibrate(30);
}

function abrirLateral(v) { document.body.classList.toggle('lateral-aberta', v); }

// ---------- Telas ----------
function pendenciasComanda(c) {
  return c.itens.filter((i) => i.destino === 'cozinha' && i.pronto && !i.entregue).length;
}

function cardComanda(c) {
  const { total, semPreco } = Store.totalComanda(c);
  const qtdItens = c.itens.reduce((s, i) => s + i.qtd, 0);
  const pend = pendenciasComanda(c);
  return `<div class="card linha" data-act="abrir" data-id="${c.id}" style="cursor:pointer">
    <div><strong>${esc(c.nome)}</strong> ${pend ? `<span class="tag">🍽 ${pend} pronto</span>` : ''}
      <div class="muted">${esc(c.referencia)} · ${qtdItens} item(ns)</div></div>
    <div style="text-align:right"><div>${Store.brl(total)}</div>${semPreco ? `<div class="muted">${semPreco} sem preço</div>` : ''}</div>
  </div>`;
}

// Lupa: filtra por nome ou referência (ignora acentos e maiúsculas)
const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function listaComandas(status) {
  const q = semAcento(busca.trim());
  const lista = Store.comandas().filter((c) => c.status === status
    && (!q || semAcento(c.nome).includes(q) || semAcento(c.referencia).includes(q)));
  if (lista.length) return lista.map(cardComanda).join('');
  if (q) return '<div class="vazio">Nenhuma comanda encontrada.</div>';
  return `<div class="vazio">Nenhuma comanda ${status}.</div>`;
}

const campoBusca = () => `<div class="busca"><span>🔍</span>
  <input id="busca" type="search" placeholder="Buscar nome ou referência" value="${esc(busca)}" autocomplete="off"></div>`;

function telaAbertas() {
  return `
    <form id="nova" class="card" style="display:grid;gap:8px">
      <strong>Nova comanda</strong>
      <input name="nome" placeholder="Nome da pessoa" required autocomplete="off">
      <input name="ref" placeholder="Referência (mesa, lugar, característica)" autocomplete="off">
      <button class="primario" type="submit">Criar comanda</button>
    </form>
    ${campoBusca()}
    <div id="lista">${listaComandas('aberta')}</div>`;
}

// Soma de todas as comandas da noite
function resumoNoite() {
  const soma = (status) => Store.comandas().filter((c) => c.status === status)
    .reduce((r, c) => { const t = Store.totalComanda(c); return { total: r.total + t.total, n: r.n + 1, sem: r.sem + t.semPreco }; }, { total: 0, n: 0, sem: 0 });
  const f = soma('fechada'), a = soma('aberta');
  return `<div class="card resumo">
    <strong>Resumo da noite</strong>
    <div class="linha"><span>Recebido (${f.n} fechada${f.n === 1 ? '' : 's'})</span><b>${Store.brl(f.total)}</b></div>
    <div class="linha"><span>Em aberto (${a.n} aberta${a.n === 1 ? '' : 's'})</span><b>${Store.brl(a.total)}</b></div>
    <div class="linha total-final"><span>Total final</span><span>${Store.brl(f.total + a.total)}</span></div>
    ${f.sem + a.sem ? `<div class="muted">${f.sem + a.sem} item(ns) sem preço fora da soma</div>` : ''}
  </div>`;
}

function telaFechadas() {
  return `${resumoNoite()}${campoBusca()}<div id="lista">${listaComandas('fechada')}</div>`;
}

// Um botão por produto. Produtos com tamanho mostram P e G lado a lado para escolher.
function btnProduto(p) {
  const ks = Store.chaves().filter((k) => k.chave === p.id || k.chave.startsWith(p.id + '-'));
  const desc = ks[0].descricao ? `<small>${esc(ks[0].descricao)}</small>` : '';
  const preco = (k) => (k.preco != null ? Store.brl(k.preco) : 'sem preço');
  if (!p.tamanhos.length) {
    return `<button class="item-btn" data-act="add" data-chave="${ks[0].chave}">
      <span>${esc(p.nome)} · ${preco(ks[0])}</span>${desc}</button>`;
  }
  return `<div class="item-btn item-tam"><span>${esc(p.nome)}</span>${desc}
    <div class="tams">${ks.map((k) => `<button class="pequeno primario" data-act="add" data-chave="${k.chave}">
      ${esc(k.chave.split('-').pop())}<small>${preco(k)}</small></button>`).join('')}</div></div>`;
}

function statusCozinha(it) {
  if (it.destino !== 'cozinha') return '';
  if (it.entregue) return ' · ✅ entregue';
  if (it.pronto) return ' · <b style="color:#b5651d">🍽 pronto, levar!</b>';
  return ' · ⏳ na cozinha';
}

function telaComanda(c) {
  const { total, semPreco } = Store.totalComanda(c);
  const aberta = c.status === 'aberta';
  const precos = Store.precos();
  const ks = Store.chaves();

  const itens = c.itens.length
    ? c.itens.map((it) => {
        const p = Store.precoDe(it.chave);
        const levar = it.destino === 'cozinha' && it.pronto && !it.entregue;
        return `<div class="card">
          <div class="linha">
            <div><strong>${esc(it.nome)}</strong>
              <div class="muted">${p == null ? 'sem preço' : `${it.qtd} × ${Store.brl(p)} = <b>${Store.brl(p * it.qtd)}</b>`}${statusCozinha(it)}</div></div>
            <div class="stepper">
              ${aberta && !it.pronto ? `<button class="pequeno" data-act="qtd" data-id="${it.id}" data-d="-1">−</button>` : ''}
              <span>${it.qtd}</span>
              ${aberta && !it.pronto ? `<button class="pequeno" data-act="qtd" data-id="${it.id}" data-d="1">+</button>
                <button class="pequeno perigo" data-act="remover" data-id="${it.id}">✕</button>` : ''}
            </div>
          </div>
          ${levar ? `<button class="primario" style="width:100%;margin-top:8px" data-act="levei" data-c="${c.id}" data-id="${it.id}">Entreguei</button>` : ''}
        </div>`;
      }).join('')
    : '<div class="vazio">Nenhum item ainda.</div>';

  const grupo = (cat) => `<div class="muted" style="margin-top:12px">${esc(cat)}${cat === 'Comidas' ? ' (vão para a cozinha)' : ''}</div>
    <div class="grade" style="margin-top:6px">${Store.MENU.filter((p) => p.categoria === cat).map(btnProduto).join('')}</div>`;

  return `
    <div class="linha" style="margin-bottom:10px"><button data-act="voltar">← Voltar</button></div>
    <div class="card">
      <div style="font-size:20px;font-weight:700">${esc(c.nome)}</div>
      <div class="muted">${esc(c.referencia)} · ${aberta ? 'aberta' : 'FECHADA'}</div>
    </div>
    ${aberta ? `<div class="card">
      <strong>Adicionar</strong> <span class="muted">— item novo pede OK; se já está na comanda, soma +1</span>
      ${Store.CATEGORIAS.map(grupo).join('')}
    </div>` : ''}
    <h3>Itens</h3>
    ${itens}
    <div class="rodape">
      <div class="linha"><span>Total</span><span class="total">${Store.brl(total)}</span></div>
      ${semPreco ? `<div class="muted">${semPreco} item(ns) sem preço (preencha em Cardápio)</div>` : ''}
      ${aberta
        ? `<button class="primario" style="width:100%;margin-top:8px" data-act="fechar">Fechar comanda (paga)</button>`
        : `<button style="width:100%;margin-top:8px" data-act="reabrir">Reabrir comanda</button>`}
      <button class="perigo" style="width:100%;margin-top:8px" data-act="excluir">Excluir comanda</button>
    </div>`;
}

function telaCardapio() {
  const precos = Store.precos();
  return `
    <div class="card">
      <strong>Cardápio: preços e descrições</strong>
      <p class="muted">Edite e saia do campo para salvar. Preço aceita vírgula ou ponto.</p>
      ${Store.chaves().map((k) => `<div class="cardapio-item">
          <div class="linha">
            <strong style="flex:1">${esc(k.nome)} ${k.destino === 'cozinha' ? '<span class="tag">cozinha</span>' : ''}</strong>
            <input style="max-width:120px" inputmode="decimal" data-preco="${k.chave}" value="${k.preco ?? ''}" placeholder="R$ 0,00">
          </div>
          <textarea data-desc="${k.chave}" rows="2" placeholder="Descrição">${esc(k.descricao)}</textarea>
        </div>`).join('')}
    </div>
    <div class="card">
      <strong>Backup</strong>
      <button style="width:100%;margin-top:8px" data-act="baixar">Baixar backup (.json)</button>
      <label class="muted" style="display:block;margin-top:10px">Restaurar a partir de um backup:</label>
      <input type="file" accept="application/json" id="arquivoBackup">
    </div>`;
}

function telaLixeira() {
  const lista = Store.lixeira();
  if (!lista.length) return '<div class="vazio">Lixeira vazia. Itens e comandas apagados aparecem aqui.</div>';
  return lista.map((e) => `<div class="card linha">
      <div>${e.tipo === 'comanda'
        ? `<strong>Comanda: ${esc(e.comanda.nome)}</strong><div class="muted">${e.comanda.itens.length} item(ns)</div>`
        : `<strong>${esc(e.item.nome)} ×${e.item.qtd}</strong><div class="muted">Comanda: ${esc(e.comandaNome)}</div>`}
        <div class="muted">${new Date(e.apagadoEm).toLocaleString('pt-BR')}</div>
      </div>
      <button class="primario" data-act="restaurar" data-id="${e.id}">Restaurar</button>
    </div>`).join('');
}

function baixarBackup() {
  const blob = new Blob([Store.backupJSON()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `comandas-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
}

// ---------- Eventos ----------
document.querySelectorAll('nav button').forEach((b) => b.addEventListener('click', () => {
  aba = b.dataset.aba;
  comandaId = null;
  render();
}));

$('#btnLateral').addEventListener('click', () => abrirLateral(true));
$('#fundo').addEventListener('click', () => abrirLateral(false));
$('#fecharLateral').addEventListener('click', () => abrirLateral(false));

// Cliques nas telas e no menu lateral
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const { act, id, d, chave, c } = el.dataset;
  const delta = Number(d);
  switch (act) {
    case 'abrir': comandaId = id; render(); break;
    case 'voltar': comandaId = null; render(); break;
    case 'add': {
      const nome = (Store.chaves().find((k) => k.chave === chave) || {}).nome;
      const jaTem = Store.comanda(comandaId).itens.some((i) => i.chave === chave && !i.pronto);
      if (!jaTem && !confirm(`Adicionar ${nome}?`)) break;
      Store.adicionarItem(comandaId, chave); avisoAdd(el); break;
    }
    case 'qtd': {
      const it = Store.comanda(comandaId).itens.find((i) => i.id === id);
      if (it && it.qtd + delta < 1 && !confirm(`Excluir ${it.nome} da comanda?`)) break;
      Store.alterarQtd(comandaId, id, delta); break;
    }
    case 'remover': {
      const it = Store.comanda(comandaId).itens.find((i) => i.id === id);
      if (it && confirm(`Excluir ${it.nome} (${it.qtd}) da comanda?`)) Store.removerItem(comandaId, id);
      break;
    }
    case 'levei': Store.marcarEntregue(c, id, true); break;
    case 'verComanda': comandaId = c; abrirLateral(false); render(); break;
    case 'fechar':
      if (confirm('Fechar esta comanda? Confirme que o cliente pagou.')) {
        Store.fecharComanda(comandaId); aba = 'fechadas'; comandaId = null;
      }
      break;
    case 'reabrir': Store.reabrirComanda(comandaId); break;
    case 'excluir':
      if (confirm('Excluir esta comanda? Ela vai para a Lixeira.')) {
        Store.excluirComanda(comandaId); comandaId = null;
      }
      break;
    case 'restaurar': Store.restaurar(id); break;
    case 'baixar': baixarBackup(); break;
  }
});

// Lupa
$('#main').addEventListener('input', (e) => {
  if (e.target.id !== 'busca') return;
  busca = e.target.value;
  $('#lista').innerHTML = listaComandas(aba === 'fechadas' ? 'fechada' : 'aberta');
});

// Criar comanda
$('#main').addEventListener('submit', (e) => {
  if (e.target.id !== 'nova') return;
  e.preventDefault();
  const f = new FormData(e.target);
  const nome = String(f.get('nome') || '').trim();
  if (!nome) return;
  comandaId = Store.criarComanda(nome, String(f.get('ref') || ''));
  render();
});

// Preços, descrições e restaurar backup
$('#main').addEventListener('change', async (e) => {
  const t = e.target;
  if (t.dataset.preco) return Store.setPreco(t.dataset.preco, t.value);
  if (t.dataset.desc) return Store.setDescricao(t.dataset.desc, t.value);
  if (t.id === 'arquivoBackup' && t.files[0]) {
    if (!confirm('Restaurar o backup? Os dados atuais serão substituídos.')) { t.value = ''; return; }
    const ok = Store.importarBackup(await t.files[0].text());
    alert(ok ? 'Backup restaurado.' : 'Arquivo de backup inválido.');
  }
});

// Na aba Cardápio não redesenha a tela ao salvar (senão o campo some e o teclado fecha).
Store.assinar(() => {
  if (!comandaId && aba === 'cardapio') renderLateral();
  else render();
});
render();
