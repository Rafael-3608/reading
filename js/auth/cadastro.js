const formularioCadastro = document.getElementById("form-register");
const mensagemCadastro = document.getElementById("mensagem-cadastro");

if (formularioCadastro && mensagemCadastro) {
    formularioCadastro.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        const nome = document.getElementById("reg-nome").value.trim();
        const email = document.getElementById("reg-email").value.trim();
        const senha = document.getElementById("reg-senha").value;
        const botao = formularioCadastro.querySelector("button[type=submit]");

        if (!nome || !email || !senha) {
            mensagemCadastro.textContent = "Preencha todos os campos.";
            return;
        }

        if (senha.length < 8) {
            mensagemCadastro.textContent = "A senha precisa ter pelo menos 8 caracteres.";
            return;
        }

        mensagemCadastro.textContent = "Criando sua conta...";
        botao.disabled = true;

        try {
            await RUApi.cadastrar({ nome: nome, email: email, senha: senha });

            mensagemCadastro.textContent = "Conta criada com sucesso! Redirecionando...";
            window.location.href = "leitores/leitores.html";
        } catch (erro) {
            mensagemCadastro.textContent = erro.message;
            botao.disabled = false;
        }
    });
}
