(function () {
  'use strict';

  var INSTAGRAM_NAO_CONFIGURADO = 'SEU_USUARIO';
  var moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  var loja = { nome: 'Pod Shop SH', cidade: 'Santa Helena-PR', instagram: '', promocao: '' };
  var produtos = [];
  var marcas = [];
  var filtro = { busca: '', categoria: '' };

  var elGrade = document.getElementById('grade');
  var elEstado = document.getElementById('estado');
  var elCategorias = document.getElementById('categorias');
  var elBusca = document.getElementById('busca');
  var elToast = document.getElementById('toast');
  var toastTimer = null;

  function el(tag, classe, texto) {
    var node = document.createElement(tag);
    if (classe) node.className = classe;
    if (texto !== undefined) node.textContent = texto;
    return node;
  }

  function semAcento(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  function carregarJson(caminho) {
    return fetch(caminho, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('Não foi possível carregar ' + caminho + ' (erro ' + r.status + ').');
      return r.json().catch(function () {
        throw new Error('O arquivo ' + caminho + ' tem um erro de formatação (vírgula, aspas ou chave faltando).');
      });
    });
  }

  // Aceita só o que o catálogo consegue mostrar; o resto é descartado com aviso no console.
  function normalizar(lista) {
    if (!Array.isArray(lista)) throw new Error('data/produtos.json precisa ser uma lista de produtos.');
    return lista.filter(function (p) { return p && typeof p === 'object'; }).map(function (p, i) {
      var variacoes = (Array.isArray(p.variacoes) ? p.variacoes : []).filter(function (v) {
        var ok = v && v.nome;
        if (!ok) console.warn('Variação ignorada (falta nome) no produto', p.nome || i);
        return ok;
      }).map(function (v) {
        // Sem preço (null ou ausente), o cartão mostra "Consulte o preço".
        var temPreco = typeof v.preco === 'number' && isFinite(v.preco) && v.preco > 0;
        return {
          nome: String(v.nome),
          preco: temPreco ? v.preco : null,
          // Preço antigo ("De"); só vale se for maior que o preço atual ("Por").
          precoDe: temPreco && typeof v.precoDe === 'number' && isFinite(v.precoDe) && v.precoDe > v.preco ? v.precoDe : null,
          estoque: Math.max(0, Math.floor(Number(v.estoque) || 0)),
          foto: v.foto ? String(v.foto) : ''
        };
      }).filter(function (v) {
        // Sabor sem estoque não aparece; produto sem nenhum sabor em estoque some da vitrine.
        return v.estoque > 0;
      });
      return {
        id: String(p.id || 'produto-' + i),
        nome: String(p.nome || 'Produto sem nome'),
        categoria: p.categoria ? String(p.categoria) : '',
        puffs: textoPuffs(p.puffs),
        puffsNumero: typeof p.puffs === 'number' && isFinite(p.puffs) ? p.puffs : 0,
        rotuloVariacoes: p.rotuloVariacoes ? String(p.rotuloVariacoes) : '',
        descricao: p.descricao ? String(p.descricao) : '',
        foto: p.foto ? String(p.foto) : '',
        variacoes: variacoes
      };
    }).filter(function (p) {
      if (!p.variacoes.length) console.info('Produto fora da vitrine (nenhum sabor em estoque):', p.nome);
      return p.variacoes.length > 0;
    });
  }

  // Número vira "6.000 puffs"; texto (ex.: "até 6.000 puffs") é mostrado como foi escrito.
  function textoPuffs(valor) {
    if (typeof valor === 'number' && isFinite(valor) && valor > 0) {
      return valor.toLocaleString('pt-BR') + ' puffs';
    }
    return typeof valor === 'string' ? valor.trim() : '';
  }

  // Marcas com mais produtos vêm primeiro; empate fica na ordem do arquivo.
  function ordenarMarcas(lista) {
    var nomes = [];
    var total = {};
    lista.forEach(function (p) {
      if (!p.categoria) return;
      if (nomes.indexOf(p.categoria) === -1) nomes.push(p.categoria);
      total[p.categoria] = (total[p.categoria] || 0) + 1;
    });
    return nomes
      .map(function (nome, i) { return { nome: nome, i: i }; })
      .sort(function (a, b) { return total[b.nome] - total[a.nome] || a.i - b.i; })
      .map(function (m) { return m.nome; });
  }

  // Ordem da vitrine: o que tem estoque primeiro, depois por marca e, dentro da marca, por puffs.
  function ordenarProdutos(lista) {
    function esgotado(p) { return p.variacoes.every(function (v) { return v.estoque <= 0; }) ? 1 : 0; }
    function posMarca(p) { var i = marcas.indexOf(p.categoria); return i === -1 ? marcas.length : i; }
    return lista
      .map(function (p, i) { return { p: p, i: i }; })
      .sort(function (a, b) {
        return esgotado(a.p) - esgotado(b.p) ||
          posMarca(a.p) - posMarca(b.p) ||
          a.p.puffsNumero - b.p.puffsNumero ||
          a.i - b.i;
      })
      .map(function (x) { return x.p; });
  }

  function textoEstoque(n) {
    if (n <= 0) return 'Esgotado';
    if (n === 1) return 'Última unidade';
    return n + ' em estoque';
  }

  function instagramConfigurado() {
    return !!loja.instagram && loja.instagram !== INSTAGRAM_NAO_CONFIGURADO;
  }

  function mostrarToast(msg) {
    elToast.textContent = msg;
    elToast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { elToast.hidden = true; }, 4000);
  }

  function copiar(texto) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(texto).then(function () { return true; }, function () { return copiarAntigo(texto); });
    }
    return Promise.resolve(copiarAntigo(texto));
  }

  function copiarAntigo(texto) {
    var area = document.createElement('textarea');
    area.value = texto;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(area);
    return ok;
  }

  function chamarNoInstagram(produto, variacao) {
    var texto = 'Olá! Tenho interesse em: ' + produto.nome + ', ' + variacao.nome + (variacao.preco === null ? '' : ' (' + moeda.format(variacao.preco) + ')');
    // Abre o perfil, e não o link direto de conversa (ig.me), que só funciona para contas profissionais.
    var destino = instagramConfigurado() ? 'https://www.instagram.com/' + encodeURIComponent(loja.instagram) + '/' : '';
    // A cópia começa antes de abrir a aba: depois que a página perde o foco, o navegador recusa copiar.
    var copia = copiar(texto);
    if (destino) window.open(destino, '_blank', 'noopener');
    copia.then(function (ok) {
      if (!destino) {
        mostrarToast('Instagram da loja ainda não configurado em data/loja.json.');
      } else if (ok) {
        mostrarToast('Pedido copiado. No perfil, toque em "Mensagem" e cole.');
      } else {
        mostrarToast('No perfil, toque em "Mensagem" e diga: ' + texto);
      }
    });
  }

  function criarCartao(produto) {
    var cartao = el('article', 'cartao');
    var selecionada = produto.variacoes.find(function (v) { return v.estoque > 0; }) || produto.variacoes[0];

    var foto = el('div', 'cartao__foto');
    var img = document.createElement('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = 800;
    img.height = 600;
    foto.appendChild(img);

    var corpo = el('div', 'cartao__corpo');
    if (produto.categoria) corpo.appendChild(el('p', 'rotulo', produto.categoria));
    corpo.appendChild(el('h2', 'cartao__nome', produto.nome));
    if (produto.puffs) corpo.appendChild(el('p', 'cartao__puffs', produto.puffs));
    if (produto.descricao) corpo.appendChild(el('p', 'cartao__desc', produto.descricao));

    var disponiveis = produto.variacoes.filter(function (v) { return v.estoque > 0; });
    if (disponiveis.length > 1) {
      var precos = disponiveis.map(function (v) { return v.preco; }).filter(function (n) { return n !== null; });
      var menor = Math.min.apply(null, precos);
      if (precos.length > 1 && menor !== Math.max.apply(null, precos)) {
        corpo.appendChild(el('p', 'cartao__apartir', 'A partir de ' + moeda.format(menor)));
      }
    }

    var grupo = el('fieldset', 'variacoes');
    grupo.appendChild(el('legend', 'rotulo', produto.rotuloVariacoes || (produto.variacoes.length > 1 ? 'Modelos' : 'Modelo')));
    var botoes = produto.variacoes.map(function (v) {
      var b = el('button', 'variacao' + (v.estoque <= 0 ? ' variacao--esgotada' : ''), v.nome);
      b.type = 'button';
      if (v.estoque <= 0) b.setAttribute('aria-label', v.nome + ' (esgotado)');
      b.addEventListener('click', function () { selecionada = v; atualizar(); });
      grupo.appendChild(b);
      return b;
    });
    corpo.appendChild(grupo);

    var faixa = el('div', 'faixa');
    faixa.setAttribute('aria-live', 'polite');
    var precos = el('span', 'faixa__precos');
    var precoDe = el('span', 'faixa__de');
    var preco = el('span', 'faixa__preco');
    precos.appendChild(precoDe);
    precos.appendChild(preco);
    var estoque = el('span', 'faixa__estoque');
    faixa.appendChild(precos);
    faixa.appendChild(estoque);
    corpo.appendChild(faixa);

    var botao = el('button', 'botao-insta');
    botao.type = 'button';
    botao.addEventListener('click', function () { chamarNoInstagram(produto, selecionada); });
    corpo.appendChild(botao);

    function atualizar() {
      produto.variacoes.forEach(function (v, i) {
        botoes[i].setAttribute('aria-pressed', v === selecionada ? 'true' : 'false');
      });
      var esgotada = selecionada.estoque <= 0;
      precoDe.textContent = '';
      preco.textContent = '';
      if (selecionada.precoDe) {
        precoDe.appendChild(document.createTextNode('De '));
        precoDe.appendChild(el('s', '', moeda.format(selecionada.precoDe)));
        preco.appendChild(el('span', 'faixa__por', 'Por '));
      }
      precoDe.hidden = !selecionada.precoDe;
      preco.classList.toggle('faixa__preco--consulte', selecionada.preco === null);
      preco.appendChild(document.createTextNode(selecionada.preco === null ? 'Consulte o preço' : moeda.format(selecionada.preco)));
      estoque.textContent = textoEstoque(selecionada.estoque);
      faixa.classList.toggle('faixa--esgotada', esgotada);
      botao.disabled = esgotada;
      botao.textContent = esgotada ? 'Esgotado' : 'Chamar no Instagram';

      var caminho = selecionada.foto || produto.foto;
      foto.classList.toggle('cartao__foto--vazia', !caminho);
      img.onerror = function () {
        img.onerror = null;
        foto.classList.add('cartao__foto--vazia');
        img.src = 'assets/logo.png';
        img.alt = '';
      };
      img.alt = caminho ? produto.nome + ', ' + selecionada.nome : '';
      img.src = caminho || 'assets/logo.png';
    }

    atualizar();
    cartao.appendChild(foto);
    cartao.appendChild(corpo);
    return cartao;
  }

  function desenharCategorias() {
    var nomes = marcas;
    elCategorias.textContent = '';
    if (nomes.length < 2) return;
    [''].concat(nomes).forEach(function (nome) {
      var chip = el('button', 'chip', nome || 'Todos');
      chip.type = 'button';
      chip.setAttribute('aria-pressed', filtro.categoria === nome ? 'true' : 'false');
      chip.addEventListener('click', function () {
        filtro.categoria = nome;
        Array.prototype.forEach.call(elCategorias.children, function (c) {
          c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
        });
        desenharGrade();
      });
      elCategorias.appendChild(chip);
    });
  }

  function desenharGrade() {
    var palavras = semAcento(filtro.busca).split(/\s+/).filter(Boolean);
    var visiveis = produtos.filter(function (p) {
      if (filtro.categoria && p.categoria !== filtro.categoria) return false;
      var alvo = semAcento(p.nome + ' ' + p.descricao + ' ' + p.variacoes.map(function (v) { return v.nome; }).join(' '));
      return palavras.every(function (palavra) { return alvo.indexOf(palavra) !== -1; });
    });

    elGrade.textContent = '';
    visiveis.forEach(function (p) { elGrade.appendChild(criarCartao(p)); });

    if (!produtos.length) {
      elEstado.textContent = 'Nenhum produto cadastrado ainda.';
      elEstado.hidden = false;
    } else if (!visiveis.length) {
      elEstado.textContent = 'Nenhum produto encontrado.';
      elEstado.hidden = false;
    } else {
      elEstado.hidden = true;
    }
  }

  function aplicarLoja() {
    document.getElementById('loja-nome').textContent = loja.nome;
    document.getElementById('loja-cidade').textContent = loja.cidade;
    document.getElementById('rodape-texto').textContent = loja.nome + ' · ' + loja.cidade;
    document.title = loja.nome + ' | Catálogo';

    var promo = document.getElementById('promo');
    promo.textContent = loja.promocao;
    promo.hidden = !loja.promocao;

    var link = document.getElementById('link-insta');
    var aviso = document.getElementById('aviso-config');
    if (instagramConfigurado()) {
      link.href = 'https://www.instagram.com/' + encodeURIComponent(loja.instagram) + '/';
      link.textContent = '@' + loja.instagram;
    } else {
      link.hidden = true;
      aviso.textContent = 'Configuração pendente: coloque o usuário do Instagram em data/loja.json para o botão "Chamar no Instagram" abrir a conversa.';
      aviso.hidden = false;
    }
  }

  elBusca.addEventListener('input', function () {
    filtro.busca = elBusca.value;
    desenharGrade();
  });

  Promise.all([carregarJson('data/loja.json'), carregarJson('data/produtos.json')])
    .then(function (dados) {
      var l = dados[0] || {};
      loja = {
        nome: String(l.nome || loja.nome),
        cidade: String(l.cidade || loja.cidade),
        instagram: String(l.instagram || '').trim().replace(/^@/, ''),
        promocao: String(l.promocao || '').trim()
      };
      var lista = normalizar(dados[1]);
      marcas = ordenarMarcas(lista);
      produtos = ordenarProdutos(lista);
      aplicarLoja();
      desenharCategorias();
      desenharGrade();
    })
    .catch(function (erro) {
      console.error(erro);
      elEstado.className = 'estado estado--erro';
      elEstado.textContent = 'O catálogo não pôde ser carregado. ' + (erro && erro.message ? erro.message : '');
      elEstado.hidden = false;
    });
})();
