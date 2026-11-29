/*
    Reading Universe
    Arquivo: escrever_obra.js

    Responsabilidade:
    Criar e editar obras (título e sinopse).
*/

(function () {
    "use strict";

    const formulario = document.getElementById("form-obra");
    const campoId = document.getElementById("obra-id");
    const campoTitulo = document.getElementById("titulo-obra");
    const campoSinopse = document.getElementById("sinopse-obra");
    const mensagem = document.getElementById("mensagem-obra");

    if (!formulario || !window.RUApi || !window.RUValidacoes) {
        return;
    }

    const botao = formulario.querySelector("button[type=submit]");
    const idExistente = new URLSearchParams(window.location.search).get("id");

    function mostrarMensagem(texto) {
        mensagem.textContent = texto;
    }

    function avisarObra(obra) {
        document.dispatchEvent(new CustomEvent("obra:salva", { detail: obra }));
    }

    async function carregarObra() {
        if (!idExistente) {
            return;
        }

        mostrarMensagem("Carregando obra...");

        try {
            const obra = await RUApi.buscar(idExistente);

            if (!obra.ehMinha) {
                window.location.replace("../leitores/leitores.html");
                return;
            }

            campoId.value = obra.id;
            campoTitulo.value = obra.titulo;
            campoSinopse.value = obra.sinopse;

            mostrarMensagem("Obra carregada para edição.");
            avisarObra(obra);
        } catch (erro) {
            mostrarMensagem(erro.message);
        }
    }

    formulario.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        const dados = {
            titulo: campoTitulo.value.trim(),
            sinopse: campoSinopse.value.trim()
        };

        if (!RUValidacoes.validarTitulo(dados.titulo)) {
            mostrarMensagem("O título precisa ter entre 2 e 100 caracteres.");
            return;
        }

        if (!RUValidacoes.validarSinopse(dados.sinopse)) {
            mostrarMensagem("A sinopse precisa ter entre 10 e 1000 caracteres.");
            return;
        }

        botao.disabled = true;
        mostrarMensagem("Salvando...");

        try {
            const obra = campoId.value
                ? await RUApi.atualizar(campoId.value, dados)
                : await RUApi.criar(dados);

            campoId.value = obra.id;

            const endereco = new URL(window.location.href);
            endereco.searchParams.set("id", obra.id);
            window.history.replaceState({}, "", endereco);

            mostrarMensagem("Obra salva com sucesso!");
            avisarObra(obra);
        } catch (erro) {
            mostrarMensagem(erro.message);
        } finally {
            botao.disabled = false;
        }
    });

    carregarObra();

})();
