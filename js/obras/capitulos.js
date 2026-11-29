/*
    Responsabilidade:
    Adicionar, listar e remover capítulos de uma obra.
*/

(function () {
    "use strict";

    const formulario = document.getElementById("form-capitulo");
    const campoObraId = document.getElementById("obra-id");
    const campoTitulo = document.getElementById("titulo-capitulo");
    const campoConteudo = document.getElementById("conteudo-capitulo");
    const listaCapitulos = document.getElementById("lista-capitulos");
    const mensagem = document.getElementById("mensagem-capitulo");

    if (!formulario || !campoObraId || !window.RUApi) {
        return;
    }

    function mostrarMensagem(texto) {
        mensagem.textContent = texto;
    }

    function renderizar(obra) {
        listaCapitulos.replaceChildren();

        const capitulos = obra ? obra.capitulos : [];

        if (!capitulos.length) {
            const vazio = document.createElement("li");
            vazio.textContent = "Nenhum capítulo adicionado ainda.";
            listaCapitulos.appendChild(vazio);
            return;
        }

        capitulos.forEach(function (capitulo) {
            const item = document.createElement("li");

            const titulo = document.createElement("span");
            titulo.textContent = capitulo.ordem + ". " + capitulo.titulo;

            const remover = document.createElement("button");
            remover.type = "button";
            remover.textContent = "Remover";
            remover.dataset.id = capitulo.id;
            remover.className = "btn-remover-capitulo";

            item.append(titulo, remover);
            listaCapitulos.appendChild(item);
        });
    }

    formulario.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        if (!campoObraId.value) {
            mostrarMensagem("Salve a obra antes de adicionar capítulos.");
            return;
        }

        const titulo = campoTitulo.value.trim();
        const conteudo = campoConteudo.value.trim();

        if (!window.RUValidacoes.validarCapitulo(titulo, conteudo)) {
            mostrarMensagem("Preencha o título (2 a 100 caracteres) e o conteúdo.");
            return;
        }

        try {
            const obra = await RUApi.adicionarCapitulo(campoObraId.value, { titulo, conteudo });
            formulario.reset();
            mostrarMensagem("Capítulo adicionado com sucesso!");
            renderizar(obra);
        } catch (erro) {
            mostrarMensagem(erro.message);
        }
    });

    listaCapitulos.addEventListener("click", async function (evento) {
        const botao = evento.target.closest(".btn-remover-capitulo");

        if (!botao || !campoObraId.value) {
            return;
        }

        try {
            const obra = await RUApi.removerCapitulo(campoObraId.value, botao.dataset.id);
            mostrarMensagem("Capítulo removido.");
            renderizar(obra);
        } catch (erro) {
            mostrarMensagem(erro.message);
        }
    });

    document.addEventListener("obra:salva", function (evento) {
        campoObraId.value = evento.detail.id;
        renderizar(evento.detail);
    });

    renderizar(null);

})();
