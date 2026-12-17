# Catálogo Pod Shop SH

Site do catálogo da loja. Não tem instalação nem servidor: são arquivos simples publicados no GitHub Pages.

## O que você edita no dia a dia

### Produtos, preços e estoque: `data/produtos.json`

Cada produto é um bloco entre `{ }`. As variações (modelos) ficam dentro de `variacoes`.

```json
{
  "id": "maquina-x",
  "nome": "Máquina X",
  "categoria": "Pods",
  "puffs": 6000,
  "descricao": "Texto curto sobre o produto",
  "foto": "assets/produtos/maquina-x.jpg",
  "variacoes": [
    { "nome": "Modelo A", "precoDe": 150.00, "preco": 120.00, "estoque": 5 },
    { "nome": "Modelo B", "preco": 135.00, "estoque": 0, "foto": "assets/produtos/maquina-x-b.jpg" }
  ]
}
```

- **Puffs:** quantidade de puffs da máquina, igual para todos os modelos. Escreva só o número, sem ponto (`6000` aparece como "6.000 puffs"). Se não quiser mostrar, apague a linha.
- **`rotuloVariacoes`:** opcional. É o título em cima dos botões de variação; sem ele aparece "Modelos". Use `"Sabores"` ou `"Cores"` quando fizer mais sentido.
- **Preço:** use ponto, não vírgula: `135.50`. Com `"preco": null`, o cartão mostra "Consulte o preço".
- **Categoria:** é a marca. Os botões de filtro no topo ("Todos" e uma marca por botão) são montados a partir desse campo, então escreva a marca sempre igual.
- **Descrição:** o cartão mostra no máximo duas linhas; o resto é cortado.
- **De / Por:** `precoDe` é o preço antigo e `preco` é o preço que vale. Com os dois, o cartão mostra "De R$ 150,00" riscado e "Por R$ 120,00". Sem `precoDe`, mostra só o preço.
- **Estoque:** quando vender, baixe o número. Com `0`, o sabor some do catálogo; se todos os sabores de um produto estiverem em `0`, o produto inteiro some. Para voltar a aparecer, é só colocar o estoque de novo.
- **Foto da variação:** opcional. Sem ela, aparece a foto do produto.
- **Vírgulas:** entre um bloco e outro vai vírgula; depois do último, não. Se o site mostrar "erro de formatação", quase sempre é uma vírgula ou aspas.
- **`id`:** um apelido único por produto, sem espaços.

### Fotos: pasta `assets/produtos/`

Coloque a foto na pasta e escreva o caminho no campo `foto`. Fotos na horizontal (4:3) e com menos de 300 KB carregam melhor no celular.

### Dados da loja: `data/loja.json`

Nome, cidade, o usuário do Instagram (sem `@`) e a faixa de promoção. O texto de `promocao` aparece numa faixa no topo do site; para tirar a faixa, deixe `"promocao": ""`. O botão "Chamar no Instagram" só abre a conversa depois que o usuário estiver preenchido.

## Ver o site no seu computador

Na pasta do projeto:

```
python3 -m http.server 8000
```

Depois abra http://localhost:8000. Abrir o `index.html` com dois cliques não funciona, porque o navegador bloqueia a leitura dos arquivos de dados.

## Publicar no GitHub Pages

1. Crie um repositório no GitHub e envie estes arquivos.
2. No repositório: **Settings > Pages > Source: Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. O link fica `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`. Coloque na bio do Instagram.

Para atualizar depois, edite `data/produtos.json` direto no site do GitHub (ícone do lápis), salve, e o catálogo atualiza em cerca de um minuto.

## Ordem dos produtos

O site ordena sozinho, não importa a ordem no arquivo: primeiro o que tem estoque, depois por marca (a marca com mais produtos vem antes) e, dentro da marca, do menor para o maior número de puffs. Produto com todos os sabores esgotados vai para o fim.

## Como funciona o botão do Instagram

O botão copia o texto do pedido (produto, sabor e preço) e abre o perfil da loja no Instagram. O cliente toca em "Mensagem" no perfil, cola e envia. Como o perfil é privado, a mensagem de quem não segue a loja chega em "Solicitações de mensagem".

O link que abre a conversa direto (`ig.me/m/usuario`) não é usado porque só funciona para contas profissionais.
