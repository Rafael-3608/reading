const formularioLogin = document.getElementById("login-form");
const mensagemLogin = document.getElementById("mensagem-login");

if (formularioLogin && mensagemLogin) {
    formularioLogin.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        const email = document.getElementById("login-email").value.trim();
        const senha = document.getElementById("login-senha").value;
        const botao = formularioLogin.querySelector("button[type=submit]");

        if (!email || !senha) {
            mensagemLogin.textContent = "Informe seu e-mail e sua senha.";
            return;
        }

        mensagemLogin.textContent = "Verificando seus dados...";
        botao.disabled = true;

        try {
            await RUApi.entrar({ email: email, senha: senha });

            mensagemLogin.textContent = "Login realizado com sucesso!";
            window.location.href = "leitores/leitores.html";
        } catch (erro) {
            mensagemLogin.textContent = erro.message;
            botao.disabled = false;
        }
    });
}
