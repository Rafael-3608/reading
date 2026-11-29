/*
    Responsabilidade:
    Publicar uma obra (o servidor confere as regras).
*/

(function () {
    "use strict";

    const botaoPublicar = document.getElementById("btn-publicar");
    const campoObraId = document.getElementById("obra-id");
    const mensagem = document.getElementById("mensagem-publicacao");

    if (!botaoPublicar || !campoObraId || !window.RUApi) {
        return;
    }

    function marcarPublicada() {
        botaoPublicar.disabled = true;
        botaoPublicar.textContent = "Obra publicada";
    }

    document.addEventListener("obra:salva", function (evento) {
        if (evento.detail.status === "publicada") {
            marcarPublicada();
        }
    });

    botaoPublicar.addEventListener("click", async function () {
        if (!campoObraId.value) {
            mensagem.textContent = "Salve a obra antes de publicá-la.";
            return;
        }

        if (!window.confirm("Deseja realmente publicar esta obra? Outros leitores poderão lê-la.")) {
            return;
        }

        botaoPublicar.disabled = true;

        try {
            await RUApi.publicar(campoObraId.value);
            mensagem.textContent = "Obra publicada com sucesso! Os leitores já podem encontrá-la.";
            marcarPublicada();
        } catch (erro) {
            mensagem.textContent = erro.message;
            botaoPublicar.disabled = false;
        }
    });

})();
