# Prompt para desenvolvimento — Sistema de comandas (GitHub Pages, mobile)

Você vai criar um sistema simples de comandas para um bar/evento, que roda como site estático no GitHub Pages e é operado pelo navegador de celulares. Priorize simplicidade: qualquer pessoa deve entender e operar sem treinamento.

## Stack e restrições

- HTML, CSS e JavaScript puros. Sem frameworks, sem bundler, sem build, sem login.
- Tudo deve funcionar abrindo `index.html` ou `cozinha.html` diretamente no navegador do celular, publicado no GitHub Pages.
- Dados salvos com `localStorage`. Sincronize abas do mesmo aparelho com `BroadcastChannel` e com o evento `storage`.
- Interface em português do Brasil. Moeda em R$ com `toLocaleString('pt-BR')`.
- Mobile first: botões com no mínimo 48px de altura, textos grandes, sem depender de hover, sem tabelas largas.
- Arquivos separados: `store.js` (dados e regras), `app-garcom.js`, `app-cozinha.js`, `style.css`, `index.html`, `cozinha.html`.

## Duas versões (duas páginas no mesmo repositório)

1. **Garçom (`index.html`)**: cria e gerencia comandas.
2. **Cozinha (`cozinha.html`)**: recebe apenas itens de comida (`destino: 'cozinha'`) e permite marcar como prontos. Por enquanto não há comidas cadastradas, então a tela deve mostrar "Nenhum pedido de comida pendente". A estrutura precisa estar pronta para receber comidas depois só adicionando itens ao cardápio.

## Comanda

Campos ao criar:
- Nome da pessoa (obrigatório)
- Referência (texto livre: onde está sentada ou característica)

Cada comanda tem uma lista de itens. Cada item tem:
- Produto (do cardápio)
- Quantidade (padrão 1, ajustável com + e −)
- Destino (`bar` ou `cozinha`)
- Status de entregue (usado pela cozinha)

## Cardápio fixo (bebidas)

Itens com tamanho P ou G geram duas opções separadas: "Pilsen Tcheca P", "Pilsen Tcheca G", e assim por diante.

- Pilsen Tcheca: P, G
- IPA: P, G
- APA: P, G
- Witt: P, G
- Chá de buceta
- Taça de champanhe
- Vinho
- Refri
- Água

Deixe um ponto claro no código (`MENU` em `store.js`) para adicionar comidas depois, com `destino: 'cozinha'`.

## Preços e total

- Tela "Preços": um campo por item (ex.: "Pilsen Tcheca P"). Salva ao sair do campo. Aceitar vírgula ou ponto.
- Total da comanda = soma de (preço × quantidade) de cada item, atualizado a cada item adicionado ou alterado.
- Itens sem preço não entram no total, mas a tela deve avisar quantos itens estão sem preço.

## Fechar comanda

- Botão "Fechar comanda (paga)" com confirmação (`confirm`).
- Comanda fechada vai para a aba "Fechadas", não aceita novos itens e mostra o total final.
- Permitir "Reabrir" e "Excluir" (excluir vai para a lixeira).

## Backup e segurança contra exclusão acidental

- **Lixeira**: todo item removido e toda comanda excluída vai para a aba "Lixeira" com data e hora, e pode ser restaurada. Guardar no máximo 100 entradas.
- **Backup em arquivo**: botão "Baixar backup (.json)" na aba Preços, e opção de restaurar a partir de um arquivo.
- Nenhuma ação destrutiva sem confirmação, exceto remover um item (que vai para a lixeira).

## Regras de código

- Código curto, com comentários em português, funções pequenas e nomes claros.
- Escapar todo texto digitado antes de inserir no HTML (evitar injeção).
- Sem dependências externas, exceto, se necessário, fontes do sistema.
- Nenhum `alert` longo; mensagens curtas.

## Critérios de aceite (testar no celular)

1. Criar uma comanda, adicionar 2 Pilsen P, 1 Água e ver o total mudar a cada toque.
2. Ajustar quantidade de um item e remover outro; o item removido aparece na Lixeira e pode ser restaurado.
3. Preencher preços na aba Preços e confirmar que o total da comanda aparece e atualiza.
4. Fechar a comanda; ela sai de Abertas, vai para Fechadas e não aceita novos itens.
5. Baixar o backup, excluir uma comanda, restaurar o backup e ver a comanda de volta.
6. Recarregar a página: os dados continuam lá.
7. A tela da cozinha mostra só itens com `destino: 'cozinha'`, e o botão "Pronto" tira o item da lista (com opção de desfazer).

## Fora do escopo agora

- Sincronização entre celulares diferentes (garçom e cozinha em aparelhos separados). Isso exige um backend (ex.: Firebase Realtime Database no plano gratuito). Se for implementar, mantenha a mesma interface e avise antes de adicionar dependências.
- Impressão de comanda, controle de estoque, relatórios e múltiplos caixas.

Entregue os arquivos completos, prontos para copiar para o repositório, e um README curto com o passo a passo para publicar no GitHub Pages.
