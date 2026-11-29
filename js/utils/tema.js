/*
    Reading Universe
    Arquivo: tema.js

    Responsabilidade:
    Tema da página (escuro, claro, sépia, alto contraste ou automático).
    Carregue no <head>, SEM "defer", para o tema valer antes da página aparecer.
    A escolha é só uma preferência visual, por isso fica guardada no navegador.
*/

(function () {
    "use strict";

    const CHAVE = "readingUniverse.tema";

    const TEMAS = [
        { id: "auto", nome: "Automático", descricao: "Segue o tema claro ou escuro do seu aparelho." },
        { id: "escuro", nome: "Escuro", descricao: "Costuma ser mais agradável com pouca luz e para quem é sensível à claridade." },
        { id: "claro", nome: "Claro", descricao: "Costuma ter boa legibilidade em ambientes bem iluminados." },
        { id: "sepia", nome: "Sépia", descricao: "Tom de papel: suaviza o brilho e lembra um livro impresso." },
        { id: "contraste", nome: "Alto contraste", descricao: "Contraste máximo, para quem precisa de mais definição no texto." }
    ];

    const DICA = "Não existe um tema melhor para todos. O escuro tende a ser mais agradável com pouca luz; " +
        "em ambientes claros, o claro e o sépia costumam ser mais legíveis. Em qualquer tema, ajuste o brilho " +
        "da tela à luz do ambiente e faça pausas.";

    const preferenciaClara = window.matchMedia("(prefers-color-scheme: light)");

    function lerPreferencia() {
        try {
            const salvo = localStorage.getItem(CHAVE);
            return TEMAS.some(function (t) { return t.id === salvo; }) ? salvo : "escuro";
        } catch (erro) {
            return "escuro";
        }
    }

    let atual = lerPreferencia();

    function aplicar(id) {
        const efetivo = id === "auto" ? (preferenciaClara.matches ? "claro" : "escuro") : id;
        document.documentElement.setAttribute("data-tema", efetivo);
    }

    aplicar(atual);

    preferenciaClara.addEventListener("change", function () {
        if (atual === "auto") aplicar("auto");
    });

    function definir(id) {
        if (!TEMAS.some(function (t) { return t.id === id; })) return;

        atual = id;

        try {
            localStorage.setItem(CHAVE, id);
        } catch (erro) { /* sem problema: só não lembra a escolha */ }

        aplicar(id);
        document.dispatchEvent(new CustomEvent("tema:alterado", { detail: id }));
    }

    function montarSeletor(container, compacto) {
        const grupo = document.createElement("div");
        grupo.className = "tema-seletor" + (compacto ? " compacto" : "");
        grupo.setAttribute("role", "radiogroup");
        grupo.setAttribute("aria-label", "Tema da página");

        TEMAS.forEach(function (tema) {
            const botao = document.createElement("button");
            botao.type = "button";
            botao.dataset.tema = tema.id;
            botao.setAttribute("role", "radio");

            const nome = document.createElement("span");
            nome.className = "tema-nome";

            const amostra = document.createElement("span");
            amostra.className = "tema-amostra amostra-" + tema.id;
            amostra.setAttribute("aria-hidden", "true");

            nome.append(amostra, document.createTextNode(tema.nome));

            const descricao = document.createElement("small");
            descricao.textContent = tema.descricao;

            botao.append(nome, descricao);
            botao.addEventListener("click", function () { definir(tema.id); });
            grupo.appendChild(botao);
        });

        const dica = document.createElement("p");
        dica.className = "tema-dica";
        dica.textContent = compacto
            ? "Dica: escolha conforme a luz do ambiente e faça pausas."
            : DICA;

        container.replaceChildren(grupo, dica);

        function marcar() {
            grupo.querySelectorAll("button").forEach(function (botao) {
                botao.setAttribute("aria-checked", String(botao.dataset.tema === atual));
            });
        }

        document.addEventListener("tema:alterado", marcar);
        marcar();
    }

    document.addEventListener("DOMContentLoaded", function () {
        document.querySelectorAll("[data-seletor-tema]").forEach(function (container) {
            montarSeletor(container, container.dataset.seletorTema === "compacto");
        });
    });

    window.RUTema = Object.freeze({
        atual: function () { return atual; },
        definir: definir,
        lista: function () { return TEMAS.slice(); }
    });
})();
