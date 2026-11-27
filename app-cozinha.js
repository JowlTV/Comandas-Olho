/* app-cozinha.js — tela da cozinha: mostra só itens com destino 'cozinha'.
   "Pronto" avisa o garçom no menu lateral da comanda. */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
let ultimoPendentes = null;

// Todos os itens de comida, com sua comanda, ordenados por horário do pedido
function itensCozinha(pronto) {
  return Store.comandas()
    .flatMap((c) => c.itens.filter((i) => i.destino === 'cozinha' && !!i.pronto === pronto).map((i) => ({ c, i })))
    .sort((a, b) => a.i.adicionadoEm.localeCompare(b.i.adicionadoEm));
}

function linha({ c, i }, botao, extra = '') {
  const desc = (Store.chaves().find((k) => k.chave === i.chave) || {}).descricao;
  return `<div class="card linha">
    <div><strong style="font-size:20px">${esc(i.nome)} × ${i.qtd}</strong>
      ${desc ? `<div class="muted">${esc(desc)}</div>` : ''}
      <div>${esc(c.nome)}${c.referencia ? ' · ' + esc(c.referencia) : ''}</div>
      <div class="muted">pedido ${hora(i.adicionadoEm)}${extra}</div></div>
    ${botao}
  </div>`;
}

function render() {
  const pendentes = itensCozinha(false);
  const prontos = itensCozinha(true).slice(-10).reverse();

  // Vibra quando chega pedido novo
  if (ultimoPendentes !== null && pendentes.length > ultimoPendentes && navigator.vibrate) navigator.vibrate(300);
  ultimoPendentes = pendentes.length;

  $('#contador').textContent = `${pendentes.length} pendente(s)`;
  $('#main').innerHTML = (pendentes.length
    ? pendentes.map((x) => linha(x, `<button class="primario" data-act="pronto" data-c="${x.c.id}" data-id="${x.i.id}">OK, pronto</button>`)).join('')
    : '<div class="vazio">Nenhum pedido de comida pendente.</div>')
    + (prontos.length
      ? `<h3>Prontos (últimos 10)</h3>` + prontos.map((x) => linha(x,
          `<button data-act="desfazer" data-c="${x.c.id}" data-id="${x.i.id}">Desfazer</button>`,
          x.i.entregue ? ' · ✅ entregue' : ' · aguardando garçom')).join('')
      : '');
}

$('#main').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  if (b.dataset.act === 'pronto') Store.marcarPronto(b.dataset.c, b.dataset.id, true);
  if (b.dataset.act === 'desfazer') Store.marcarPronto(b.dataset.c, b.dataset.id, false);
});

Store.assinar(render);
render();
