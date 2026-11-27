/* app-garcom.js — telas do garçom (comandas, fechadas, preços, lixeira). */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let aba = 'abertas';   // abertas | fechadas | precos | lixeira
let comandaId = null;  // comanda aberta na tela de detalhe
let qtd = 1;           // quantidade selecionada para o próximo item

function render() {
  const c = comandaId ? Store.comanda(comandaId) : null;
  comandaId = c ? comandaId : null;
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('ativa', b.dataset.aba === aba && !c));
  const telas = { abertas: telaAbertas, fechadas: telaFechadas, precos: telaPrecos, lixeira: telaLixeira };
  $('#main').innerHTML = c ? telaComanda(c) : telas[aba]();
}

function cardComanda(c) {
  const { total, semPreco } = Store.totalComanda(c);
  const qtdItens = c.itens.reduce((s, i) => s + i.qtd, 0);
  return `<div class="card linha" data-act="abrir" data-id="${c.id}" style="cursor:pointer">
    <div><strong>${esc(c.nome)}</strong><div class="muted">${esc(c.referencia)} · ${qtdItens} item(ns)</div></div>
    <div style="text-align:right"><div>${Store.brl(total)}</div>${semPreco ? `<div class="muted">${semPreco} sem preço</div>` : ''}</div>
  </div>`;
}

function telaAbertas() {
  const lista = Store.comandas().filter((c) => c.status === 'aberta');
  return `
    <form id="nova" class="card" style="display:grid;gap:8px">
      <strong>Nova comanda</strong>
      <input name="nome" placeholder="Nome da pessoa" required autocomplete="off">
      <input name="ref" placeholder="Referência (mesa, lugar, característica)" autocomplete="off">
      <button class="primario" type="submit">Criar comanda</button>
    </form>
    ${lista.length ? lista.map(cardComanda).join('') : '<div class="vazio">Nenhuma comanda aberta.</div>'}`;
}

function telaFechadas() {
  const lista = Store.comandas().filter((c) => c.status === 'fechada');
  return lista.length ? lista.map(cardComanda).join('') : '<div class="vazio">Nenhuma comanda fechada.</div>';
}

function btnAdd(chave, nome) {
  return `<button data-act="add" data-chave="${chave}">${esc(nome)}</button>`;
}

function telaComanda(c) {
  const { total, semPreco } = Store.totalComanda(c);
  const aberta = c.status === 'aberta';
  const precos = Store.precos();

  const itens = c.itens.length
    ? c.itens.map((it) => {
        const p = precos[it.chave];
        return `<div class="card linha">
          <div><strong>${esc(it.nome)}</strong>
            <div class="muted">${p == null ? 'sem preço' : `${Store.brl(p)} un. · ${Store.brl(p * it.qtd)}`}</div></div>
          <div class="stepper">
            ${aberta ? `<button class="pequeno" data-act="qtd" data-id="${it.id}" data-d="-1">−</button>` : ''}
            <span>${it.qtd}</span>
            ${aberta ? `<button class="pequeno" data-act="qtd" data-id="${it.id}" data-d="1">+</button>
              <button class="pequeno perigo" data-act="remover" data-id="${it.id}">✕</button>` : ''}
          </div></div>`;
      }).join('')
    : '<div class="vazio">Nenhum item ainda.</div>';

  const botoes = Store.chaves().map((k) => btnAdd(k.chave, k.nome)).join('');

  return `
    <div class="linha" style="margin-bottom:10px"><button data-act="voltar">← Voltar</button></div>
    <div class="card">
      <div style="font-size:20px;font-weight:700">${esc(c.nome)}</div>
      <div class="muted">${esc(c.referencia)} · ${aberta ? 'aberta' : 'FECHADA'}</div>
    </div>
    ${aberta ? `<div class="card">
      <div class="linha"><strong>Quantidade</strong>
        <div class="stepper">
          <button class="pequeno" data-act="qtdSel" data-d="-1">−</button><span>${qtd}</span><button class="pequeno" data-act="qtdSel" data-d="1">+</button>
        </div></div>
      <div class="grade" style="margin-top:10px">${botoes}</div>
    </div>` : ''}
    <h3>Itens</h3>
    ${itens}
    <div class="rodape">
      <div class="linha"><span>Total</span><span class="total">${Store.brl(total)}</span></div>
      ${semPreco ? `<div class="muted">${semPreco} item(ns) sem preço (preencha em Preços)</div>` : ''}
      ${aberta
        ? `<button class="primario" style="width:100%;margin-top:8px" data-act="fechar">Fechar comanda (paga)</button>`
        : `<button style="width:100%;margin-top:8px" data-act="reabrir">Reabrir comanda</button>`}
      <button class="perigo" style="width:100%;margin-top:8px" data-act="excluir">Excluir comanda</button>
    </div>`;
}

function telaPrecos() {
  const precos = Store.precos();
  return `
    <div class="card">
      <strong>Preços (R$)</strong>
      <p class="muted">Digite o valor e saia do campo para salvar. Vírgula ou ponto.</p>
      ${Store.chaves().map((k) => `<div class="linha" style="margin:8px 0">
          <span style="flex:1">${esc(k.nome)}</span>
          <input style="max-width:130px" inputmode="decimal" data-preco="${k.chave}" value="${precos[k.chave] ?? ''}" placeholder="0,00">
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

// Navegação entre abas
document.querySelectorAll('nav button').forEach((b) => b.addEventListener('click', () => {
  aba = b.dataset.aba;
  comandaId = null;
  render();
}));

// Cliques nas telas
$('#main').addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const { act, id, d, chave } = el.dataset;
  const delta = Number(d);
  switch (act) {
    case 'abrir': comandaId = id; render(); break;
    case 'voltar': comandaId = null; render(); break;
    case 'qtdSel': qtd = Math.max(1, qtd + delta); render(); break;
    case 'add': Store.adicionarItem(comandaId, chave, qtd); qtd = 1; break;
    case 'qtd': Store.alterarQtd(comandaId, id, delta); break;
    case 'remover': Store.removerItem(comandaId, id); break;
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

// Preços e restaurar backup
$('#main').addEventListener('change', async (e) => {
  if (e.target.dataset.preco) {
    Store.setPreco(e.target.dataset.preco, e.target.value);
    return;
  }
  if (e.target.id === 'arquivoBackup' && e.target.files[0]) {
    if (!confirm('Restaurar o backup? Os dados atuais serão substituídos.')) { e.target.value = ''; return; }
    const ok = Store.importarBackup(await e.target.files[0].text());
    alert(ok ? 'Backup restaurado.' : 'Arquivo de backup inválido.');
  }
});

Store.assinar(render);
render();
