/* app-cozinha.js — tela da cozinha: mostra só itens com destino 'cozinha'. */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

// Todos os itens de comida, com sua comanda, ordenados por horário do pedido
function itensCozinha(entregue) {
  return Store.comandas()
    .flatMap((c) => c.itens.filter((i) => i.destino === 'cozinha' && !!i.entregue === entregue).map((i) => ({ c, i })))
    .sort((a, b) => a.i.adicionadoEm.localeCompare(b.i.adicionadoEm));
}

function linha({ c, i }, botao) {
  return `<div class="card linha">
    <div><strong>${esc(i.nome)} × ${i.qtd}</strong>
      <div class="muted">${esc(c.nome)} · ${esc(c.referencia)} · ${hora(i.adicionadoEm)}</div></div>
    ${botao}
  </div>`;
}

function render() {
  const pendentes = itensCozinha(false);
  const prontos = itensCozinha(true).slice(-10).reverse();

  $('#contador').textContent = `${pendentes.length} pendente(s)`;
  $('#main').innerHTML = (pendentes.length
    ? pendentes.map((x) => linha(x, `<button class="primario" data-act="pronto" data-c="${x.c.id}" data-id="${x.i.id}">Pronto</button>`)).join('')
    : '<div class="vazio">Nenhum pedido de comida pendente.</div>')
    + (prontos.length
      ? `<h3>Prontos (últimos 10)</h3>` + prontos.map((x) => linha(x, `<button data-act="desfazer" data-c="${x.c.id}" data-id="${x.i.id}">Desfazer</button>`)).join('')
      : '');
}

$('#main').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  if (b.dataset.act === 'pronto') Store.marcarEntregue(b.dataset.c, b.dataset.id, true);
  if (b.dataset.act === 'desfazer') Store.marcarEntregue(b.dataset.c, b.dataset.id, false);
});

Store.assinar(render);
render();
