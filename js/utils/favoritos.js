/*
    Responsabilidade:
    Botão de favoritar (♡ / ♥) usado nos cartões, no modal e na página de leitura.
    Avisa as outras partes da tela pelo evento "favoritos:alterados".
*/

const RUFavoritos = (() => {

    function botao(obra, aoMudar) {
        const elemento = document.createElement("button");
        elemento.type = "button";
        elemento.className = "btn-favorito";

        let favorita = Boolean(obra.favorita);

        function pintar() {
            elemento.textContent = favorita ? "♥ Favorita" : "♡ Favoritar";
            elemento.setAttribute("aria-pressed", String(favorita));
            elemento.classList.toggle("is-ativo", favorita);
        }

        elemento.addEventListener("click", async function () {
            elemento.disabled = true;

            try {
                if (favorita) {
                    await RUApi.desfavoritar(obra.id);
                } else {
                    await RUApi.favoritar(obra.id);
                }

                favorita = !favorita;
                obra.favorita = favorita;
                pintar();

                document.dispatchEvent(new CustomEvent("favoritos:alterados"));

                if (aoMudar) {
                    aoMudar(favorita);
                }
            } catch (erro) {
                window.alert(erro.message);
            } finally {
                elemento.disabled = false;
            }
        });

        pintar();
        return elemento;
    }

    return Object.freeze({ botao });

})();

window.RUFavoritos = RUFavoritos;
