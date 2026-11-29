/*
    Responsabilidade:
    Catálogo de livros em português: dicas do kit escolhido e busca.
    Os livros vêm do servidor (que consulta a Open Library) e não são
    guardados em lugar nenhum: é só uma vitrine.
*/

(function () {
    "use strict";

    const formulario = document.getElementById("form-catalogo");
    const campo = document.getElementById("busca-catalogo");
    const lista = document.getElementById("lista-catalogo");
    const mensagem = document.getElementById("mensagem-catalogo");
    const titulo = document.getElementById("titulo-catalogo");
    const botaoMais = document.getElementById("mais-catalogo");

    if (!formulario || !lista || !window.RUApi || !window.RUKits) {
        return;
    }

    let modo = { tipo: "dicas", valor: RUKits.atual() };
    let pagina = 1;
    let numeroDaBusca = 0; // ignora respostas antigas se a pessoa mudar de ideia

    function criar(tag, classe, texto) {
        const elemento = document.createElement(tag);
        if (classe) elemento.className = classe;
        if (texto !== undefined) elemento.textContent = texto;
        return elemento;
    }

    function capaVazia() {
        const vazia = criar("div", "book-cover-vazio", "📖");
        vazia.setAttribute("aria-hidden", "true");
        return vazia;
    }

    function criarCartao(livro) {
        const cartao = criar("article", "book-card catalog-card");
        const capa = criar("div", "book-cover");

        // Só aceitamos imagens e links dos endereços esperados.
        if (livro.capa && livro.capa.startsWith("https://covers.openlibrary.org/")) {
            const imagem = document.createElement("img");
            imagem.src = livro.capa;
            imagem.alt = "Capa de " + livro.titulo;
            imagem.loading = "lazy";
            imagem.referrerPolicy = "no-referrer";
            imagem.addEventListener("error", function () { imagem.replaceWith(capaVazia()); });
            capa.appendChild(imagem);
        } else {
            capa.appendChild(capaVazia());
        }

        const autores = livro.autores.length ? "por " + livro.autores.join(", ") : "Autor não informado";
        const ano = livro.ano ? " · " + livro.ano : "";

        cartao.append(
            capa,
            criar("span", "book-status", "Catálogo"),
            criar("h3", "book-title", livro.titulo),
            criar("p", "book-meta", autores + ano)
        );

        if (livro.link && livro.link.startsWith("https://openlibrary.org/")) {
            const ver = criar("a", "btn-secondary", "Ver no Open Library");
            ver.href = livro.link;
            ver.target = "_blank";
            ver.rel = "noopener noreferrer";

            const acoes = criar("div", "book-actions");
            acoes.appendChild(ver);
            cartao.appendChild(acoes);
        }

        return cartao;
    }

    function atualizarTitulo() {
        titulo.textContent = modo.tipo === "busca"
            ? "Resultados para “" + modo.valor + "”"
            : "Dicas para o kit " + RUKits.rotulo(modo.valor);
    }

    async function carregar(zerar) {
        const minhaBusca = ++numeroDaBusca;

        if (zerar) {
            pagina = 1;
            lista.replaceChildren();
            botaoMais.hidden = true;
            atualizarTitulo();
        }

        mensagem.textContent = "Carregando livros...";

        try {
            const dados = modo.tipo === "busca"
                ? await RUApi.buscarLivros(modo.valor, pagina)
                : await RUApi.dicasLivros(modo.valor, pagina);

            if (minhaBusca !== numeroDaBusca) return;

            dados.livros.forEach(function (livro) { lista.appendChild(criarCartao(livro)); });

            mensagem.textContent = lista.children.length ? "" :
                (modo.tipo === "busca"
                    ? "Nenhum livro em português encontrado para essa busca."
                    : "Não há sugestões para este kit agora.");

            botaoMais.hidden = !dados.temMais;
        } catch (erro) {
            if (minhaBusca !== numeroDaBusca) return;

            if (!zerar) pagina -= 1;
            mensagem.textContent = erro.message;
            botaoMais.hidden = zerar; // se falhou ao carregar mais, deixa tentar de novo
        }
    }

    formulario.addEventListener("submit", function (evento) {
        evento.preventDefault();

        const termo = campo.value.trim();

        if (!termo) {
            modo = { tipo: "dicas", valor: RUKits.atual() };
            carregar(true);
            return;
        }

        if (termo.length < 2) {
            mensagem.textContent = "Digite pelo menos 2 letras para buscar.";
            return;
        }

        modo = { tipo: "busca", valor: termo };
        carregar(true);
    });

    botaoMais.addEventListener("click", function () {
        pagina += 1;
        carregar(false);
    });

    document.addEventListener("kit:alterado", function (evento) {
        campo.value = "";
        modo = { tipo: "dicas", valor: evento.detail.kit };
        atualizarTitulo();

        if (jaCarregou) {
            carregar(true);
        }
    });

    // Só consulta a Open Library na primeira vez que o Catálogo é aberto.
    let jaCarregou = false;

    document.addEventListener("secao:aberta", function (evento) {
        if (evento.detail === "catalogo" && !jaCarregou) {
            jaCarregou = true;
            carregar(true);
        }
    });
})();
