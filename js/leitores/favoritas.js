/*
    Responsabilidade:
    Lista de obras favoritas no perfil, para o leitor retomar uma história
    de que gostou ou da qual não lembra o nome.
*/

(function () {
    "use strict";

    const lista = document.getElementById("lista-favoritas");
    const mensagem = document.getElementById("mensagem-favoritas");

    if (!lista || !mensagem || !window.RUApi || !window.RUFavoritos) {
        return;
    }

    function criar(tag, classe, texto) {
        const elemento = document.createElement(tag);
        if (classe) elemento.className = classe;
        if (texto !== undefined) elemento.textContent = texto;
        return elemento;
    }

    function criarCartao(obra) {
        const cartao = criar("article", "book-card");
        const capitulos = obra.totalCapitulos === 1 ? "1 capítulo" : obra.totalCapitulos + " capítulos";

        const retomar = criar("a", "btn-primary", "Retomar leitura ➔");
        retomar.href = "../obras/visualizar-obra.html?id=" + encodeURIComponent(obra.id) + "&retomar=1";

        const acoes = criar("div", "book-actions");
        acoes.append(retomar, RUFavoritos.botao(obra));

        cartao.append(
            criar("span", "book-status", obra.ehMinha ? "Minha obra" : "por " + obra.autorNome),
            criar("h3", "book-title", obra.titulo),
            criar("p", "book-synopsis", obra.sinopse),
            criar("p", "book-meta", capitulos),
            acoes
        );

        return cartao;
    }

    async function carregar() {
        try {
            const obras = await RUApi.favoritas();

            if (!obras.length) {
                lista.replaceChildren(mensagem);
                mensagem.textContent = "Você ainda não favoritou nenhuma obra. Toque em ♡ Favoritar nas histórias de que gostar.";
                return;
            }

            lista.replaceChildren(...obras.map(criarCartao));
        } catch (erro) {
            lista.replaceChildren(mensagem);
            mensagem.textContent = erro.message;
        }
    }

    document.addEventListener("favoritos:alterados", carregar);

    carregar();
})();
