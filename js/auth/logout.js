/*
    Responsabilidade:
    Encerrar a sessão do usuário.
*/

const botaoSair = document.getElementById("btn-sair");

if (botaoSair) {
    botaoSair.addEventListener("click", async () => {
        botaoSair.disabled = true;
        botaoSair.textContent = "Saindo...";

        try {
            await RUApi.sair();
            window.location.replace("../index.html");
        } catch (erro) {
            alert("Não foi possível encerrar sua sessão. Tente novamente.");

            botaoSair.disabled = false;
            botaoSair.textContent = "Sair";
        }
    });
}
