/*
    Responsabilidade:
    Listar as obras do usuário ("Minha biblioteca") e as histórias
    publicadas por outros autores ("Explorar histórias").
*/

(function () {
    "use strict";

    const minhas = document.getElementById("lista-obras");
    const avisoMinhas = document.getElementById("mensagem-biblioteca");
    const explorar = document.getElementById("lista-explorar");
    const avisoExplorar = document.getElementById("mensagem-explorar");

    const modal = document.getElementById("bookModal");

    if (!minhas || !explorar || !window.RUApi) {
        return;
    }

    function criar(tag, classe, texto) {
        const elemento = document.createElement(tag);
        if (classe) elemento.className = classe;
        if (texto !== undefined) elemento.textContent = texto;
        return elemento;
    }

    function rotuloCapitulos(total) {
        return total === 1 ? "1 capítulo" : total + " capítulos";
    }

    function cartaoBase(obra, selo, eSeloPublicada) {
        const cartao = criar("article", "book-card");

        cartao.append(
            criar("span", "book-status" + (eSeloPublicada ? " is-published" : ""), selo),
            criar("h3", "book-title", obra.titulo),
            criar("p", "book-synopsis", obra.sinopse),
            criar("p", "book-meta", rotuloCapitulos(obra.totalCapitulos))
        );

        return cartao;
    }

    function cartaoMinha(obra) {
        const publicada = obra.status === "publicada";
        const cartao = cartaoBase(obra, publicada ? "Publicada" : "Rascunho", publicada);

        const ler = criar("a", "btn-secondary", "Ler");
        ler.href = "../obras/visualizar-obra.html?id=" + encodeURIComponent(obra.id);

        const editar = criar("a", "btn-primary", "Editar");
        editar.href = "../obras/escrever_obra.html?id=" + encodeURIComponent(obra.id);

        const excluir = criar("button", "btn-perigo", "Excluir");
        excluir.type = "button";
        excluir.addEventListener("click", function () { excluirObra(obra, cartao, excluir); });

        const acoes = criar("div", "book-actions");
        acoes.append(ler, editar, excluir);
        cartao.appendChild(acoes);

        return cartao;
    }

    async function excluirObra(obra, cartao, botao) {
        const aviso = obra.status === "publicada"
            ? "Excluir “" + obra.titulo + "” para sempre?\n\nA obra está publicada: ela sumirá para todos os leitores e seus capítulos serão apagados. Esta ação não pode ser desfeita."
            : "Excluir “" + obra.titulo + "” para sempre?\n\nOs capítulos serão apagados. Esta ação não pode ser desfeita.";

        if (!window.confirm(aviso)) {
            return;
        }

        botao.disabled = true;

        try {
            await RUApi.remover(obra.id);
            cartao.remove();

            if (!minhas.querySelector(".book-card")) {
                avisoMinhas.textContent = "Você ainda não criou nenhuma obra. Que tal começar agora?";
                minhas.appendChild(avisoMinhas);
            }
        } catch (erro) {
            botao.disabled = false;
            window.alert(erro.message);
        }
    }

    function cartaoExplorar(obra) {
        const cartao = cartaoBase(obra, "por " + obra.autorNome, false);

        const detalhes = criar("button", "btn-primary", "Ver detalhes");
        detalhes.type = "button";
        detalhes.addEventListener("click", function () { abrirModal(obra); });

        const acoes = criar("div", "book-actions");
        acoes.append(detalhes, RUFavoritos.botao(obra));
        cartao.appendChild(acoes);

        return cartao;
    }

    /* ---------- Modal de detalhes ---------- */

    function abrirModal(obra) {
        document.getElementById("modalTitle").textContent = obra.titulo;
        document.getElementById("modalAutor").textContent =
            "por " + obra.autorNome + " · " + rotuloCapitulos(obra.totalCapitulos);
        document.getElementById("modalSynopsis").textContent = obra.sinopse;
        document.getElementById("btnComecarLeitura").href =
            "../obras/visualizar-obra.html?id=" + encodeURIComponent(obra.id);

        const lugarDoCoracao = document.getElementById("modalFavorito");
        lugarDoCoracao.replaceChildren(RUFavoritos.botao(obra));

        modal.hidden = false;
    }

    function fecharModal() {
        modal.hidden = true;
    }

    if (modal) {
        document.getElementById("closeModalBtn").addEventListener("click", fecharModal);

        modal.addEventListener("click", function (evento) {
            if (evento.target === modal) fecharModal();
        });

        document.addEventListener("keydown", function (evento) {
            if (evento.key === "Escape") fecharModal();
        });
    }

    /* ---------- Carregamento ---------- */

    function preencher(lista, aviso, obras, criarCartao, textoVazio) {
        if (!obras.length) {
            aviso.textContent = textoVazio;
            return;
        }

        lista.replaceChildren(...obras.map(criarCartao));
    }

    async function carregar() {
        try {
            const [minhasObras, publicadas] = await Promise.all([
                RUApi.minhas(),
                RUApi.publicadas()
            ]);

            preencher(minhas, avisoMinhas, minhasObras, cartaoMinha,
                "Você ainda não criou nenhuma obra. Que tal começar agora?");

            preencher(explorar, avisoExplorar,
                publicadas.filter(function (obra) { return !obra.ehMinha; }),
                cartaoExplorar,
                "Ainda não há histórias publicadas por outros autores.");
        } catch (erro) {
            avisoMinhas.textContent = erro.message;
            avisoExplorar.textContent = erro.message;
        }
    }

    carregar();
})();
