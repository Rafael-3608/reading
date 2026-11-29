/*
    Responsabilidade:
    Mostrar palavras e caracteres enquanto a pessoa escreve.
*/

(function () {
    "use strict";

    document.querySelectorAll(".contador[data-para]").forEach(function (contador) {
        const campo = document.getElementById(contador.dataset.para);

        if (!campo) {
            return;
        }

        const maximo = Number(contador.dataset.max) || campo.maxLength;

        function atualizar() {
            const texto = campo.value.trim();
            const palavras = texto ? texto.split(/\s+/).length : 0;

            contador.textContent =
                palavras + (palavras === 1 ? " palavra" : " palavras") + " · " +
                campo.value.length.toLocaleString("pt-BR") + " / " +
                maximo.toLocaleString("pt-BR") + " caracteres";
        }

        campo.addEventListener("input", atualizar);

        if (campo.form) {
            campo.form.addEventListener("reset", function () { setTimeout(atualizar, 0); });
        }

        document.addEventListener("obra:salva", atualizar);

        atualizar();
    });
})();
