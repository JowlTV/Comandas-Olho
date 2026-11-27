# Comandas — sistema simples para GitHub Pages

## Arquivos

- `index.html` — tela do garçom (comandas, fechadas, preços, lixeira)
- `cozinha.html` — tela da cozinha (pedidos de comida)
- `store.js` — cardápio e regras (preços, total, lixeira, backup)
- `app-garcom.js`, `app-cozinha.js` — interface de cada tela
- `style.css` — visual
- `PROMPT-OPUS.md` — prompt usado para desenvolver o sistema

## Publicar no GitHub Pages

1. Crie um repositório no GitHub (ex.: `comandas`).
2. Envie todos os arquivos para a raiz do repositório.
3. Vá em **Settings → Pages**, em *Source* escolha **Deploy from a branch**, branch `main`, pasta `/ (root)` e salve.
4. Após alguns minutos, o site fica em `https://SEU-USUARIO.github.io/comandas/`.
5. Abra no celular e, no navegador, use "Adicionar à tela inicial" para ter o ícone.

## Como usar

- **Nova comanda**: nome da pessoa e referência (mesa, lugar, característica).
- **Adicionar itens**: escolha a quantidade com + e − e toque no item. Pilsen, IPA, APA e Witt têm P e G.
- **Cardápio**: preencha preços e descrições (editáveis). O total atualiza sozinho.
- **Comida pronta**: a cozinha toca "OK, pronto" e o pedido aparece no menu "☰ Prontos" (à esquerda) do garçom; toque "Entreguei" ao levar.
- **Fechar comanda (paga)**: confirma e move para Fechadas.
- **Lixeira**: itens removidos e comandas excluídas podem ser restaurados.
- **Backup**: em Cardápio, "Baixar backup (.json)" salva tudo em um arquivo.

## Limitação importante

Os dados ficam salvos **no aparelho e no navegador** (localStorage). Isso significa:

- Garçom e cozinha funcionam bem **no mesmo aparelho ou no mesmo navegador** (abas diferentes se atualizam sozinhas).
- Se a cozinha for usar **outro celular**, os pedidos não chegam sozinhos, porque GitHub Pages é apenas um site estático. Para isso será preciso um banco de dados em tempo real (ex.: Firebase no plano gratuito). Isso fica para a próxima etapa.
- Faça backup em arquivo de tempos em tempos.

## Adicionar comidas depois

Em `store.js`, dentro de `MENU`, adicione por exemplo:

```js
{ id: 'pizza', nome: 'Pizza', tamanhos: [], destino: 'cozinha' },
```

Depois preencha o preço e a descrição em Cardápio. Os pedidos de comida aparecem em `cozinha.html`.
