/*
    Responsabilidade:
    Barra lateral: mostra uma seção por vez (Início, Explorar, Catálogo,
    Obras acadêmicas, Minha biblioteca, Meu perfil) e lembra a escolha pelo
    endereço (#catalogo, #academico...), então o botão "voltar" funciona.
*/

(function () {
    "use strict";

    const secoes = Array.from(document.querySelectorAll("[data-secao]"));
    const links = Array.from(document.querySelectorAll("[data-ir]"));

    if (!secoes.length) {
        return;
    }

    const nomes = secoes.map(function (secao) { return secao.dataset.secao; });

    function mostrar(nome, moverFoco) {
        if (nomes.indexOf(nome) === -1) {
            nome = "inicio";
        }

        secoes.forEach(function (secao) {
            secao.hidden = secao.dataset.secao !== nome;
        });

        links.forEach(function (link) {
            const ativo = link.dataset.ir === nome && link.classList.contains("side-link");

            link.classList.toggle("is-active", ativo);

            if (ativo) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        });

        const atual = secoes.find(function (secao) { return secao.dataset.secao === nome; });
        const titulo = atual.querySelector("h1, h2");

        if (titulo) {
            document.title = titulo.textContent.trim() + " | Reading Universe";

            if (moverFoco) {
                titulo.focus({ preventScroll: true });
            }
        }

        window.scrollTo(0, 0);
        document.dispatchEvent(new CustomEvent("secao:aberta", { detail: nome }));
    }

    window.addEventListener("hashchange", function () {
        mostrar(window.location.hash.slice(1), true);
    });

    mostrar(window.location.hash.slice(1), false);
})();
