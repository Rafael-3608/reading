/*
    Responsabilidade:
    Perfil do usuário: nome, e-mail, foto (personagem da literatura ou arquivo
    PNG/JPG enviado por ele) e o avatar da barra lateral.
*/

(function () {
    "use strict";

    const campoNome = document.getElementById("nome-usuario");
    const campoEmail = document.getElementById("email-usuario");
    const avatarGrande = document.getElementById("avatar");
    const avatarLateral = document.getElementById("avatar-lateral");
    const saudacao = document.getElementById("saudacao-nome");

    const botaoAlterar = document.getElementById("btn-alterar-foto");
    const modal = document.getElementById("fotoModal");
    const botaoFechar = document.getElementById("fecharFotoBtn");
    const grade = document.getElementById("grade-personagens");
    const campoArquivo = document.getElementById("arquivo-foto");
    const botaoPadrao = document.getElementById("btn-avatar-padrao");
    const mensagem = document.getElementById("mensagem-foto");

    if (!campoNome || !campoEmail || !window.RUSessao || !window.RUApi || !window.RUAvatar) {
        return;
    }

    let usuario = null;
    let personagens = [];

    function kitAtual() {
        return window.RUKits ? RUKits.dados(RUKits.atual()) : null;
    }

    function desenhar() {
        [avatarGrande, avatarLateral].forEach(function (elemento) {
            if (elemento) {
                RUAvatar.desenhar(elemento, usuario ? usuario.avatar : null, personagens, kitAtual());
            }
        });

        if (grade) {
            grade.querySelectorAll("button").forEach(function (botao) {
                const escolhido = Boolean(usuario && usuario.avatar &&
                    usuario.avatar.tipo === "personagem" && usuario.avatar.id === botao.dataset.id);
                botao.setAttribute("aria-pressed", String(escolhido));
                botao.classList.toggle("is-ativo", escolhido);
            });
        }
    }

    function aviso(texto) {
        if (mensagem) mensagem.textContent = texto;
    }

    /* ---------- Preparar a foto enviada: recorta em quadrado e reduz ---------- */

    function lerComoDataUrl(arquivo) {
        return new Promise(function (resolver, rejeitar) {
            const leitor = new FileReader();
            leitor.onload = function () { resolver(leitor.result); };
            leitor.onerror = function () { rejeitar(new Error("Não foi possível ler esse arquivo.")); };
            leitor.readAsDataURL(arquivo);
        });
    }

    function carregarImagem(endereco) {
        return new Promise(function (resolver, rejeitar) {
            const imagem = new Image();
            imagem.onload = function () { resolver(imagem); };
            imagem.onerror = function () { rejeitar(new Error("Não foi possível abrir essa imagem.")); };
            imagem.src = endereco;
        });
    }

    async function prepararFoto(arquivo) {
        if (arquivo.type !== "image/png" && arquivo.type !== "image/jpeg") {
            throw new Error("Use uma imagem PNG ou JPG.");
        }

        if (arquivo.size > 10 * 1024 * 1024) {
            throw new Error("A imagem é grande demais (máximo de 10 MB).");
        }

        let origem;
        let largura;
        let altura;

        try {
            origem = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
            largura = origem.width;
            altura = origem.height;
        } catch (erro) {
            origem = await carregarImagem(await lerComoDataUrl(arquivo));
            largura = origem.naturalWidth;
            altura = origem.naturalHeight;
        }

        if (!largura || !altura) {
            throw new Error("Não foi possível ler essa imagem.");
        }

        const lado = Math.min(largura, altura);
        const canvas = document.createElement("canvas");
        canvas.width = 256;
        canvas.height = 256;

        const contexto = canvas.getContext("2d");
        contexto.fillStyle = "#1b1b20";
        contexto.fillRect(0, 0, 256, 256);
        contexto.drawImage(origem, (largura - lado) / 2, (altura - lado) / 2, lado, lado, 0, 0, 256, 256);

        // Regravar a imagem remove dados escondidos da foto (como a localização).
        const qualidades = [0.88, 0.78, 0.68, 0.55];

        for (let i = 0; i < qualidades.length; i += 1) {
            const resultado = canvas.toDataURL("image/jpeg", qualidades[i]);
            if (resultado.length < 130000) return resultado;
        }

        throw new Error("Não foi possível reduzir essa imagem.");
    }

    /* ---------- Janela "Escolha sua foto" ---------- */

    function abrirModal() {
        aviso("");
        modal.hidden = false;
        botaoFechar.focus();
    }

    function fecharModal() {
        modal.hidden = true;
        botaoAlterar.focus();
    }

    async function trocarAvatar(chamada, textoSucesso) {
        aviso("Salvando...");

        try {
            const resposta = await chamada();
            usuario.avatar = resposta.avatar;
            desenhar();
            aviso(textoSucesso);
        } catch (erro) {
            aviso(erro.message);
        }
    }

    function montarPersonagens() {
        grade.replaceChildren();

        personagens.forEach(function (personagem) {
            const botao = document.createElement("button");
            botao.type = "button";
            botao.className = "personagem-btn";
            botao.dataset.id = personagem.id;

            const figura = document.createElement("span");
            figura.className = "personagem-figura";
            figura.setAttribute("aria-hidden", "true");
            figura.textContent = personagem.emoji;
            if (personagem.fundo.startsWith("linear-gradient(")) figura.style.background = personagem.fundo;

            const nome = document.createElement("strong");
            nome.textContent = personagem.nome;

            const obra = document.createElement("small");
            obra.textContent = personagem.obra;

            botao.append(figura, nome, obra);
            botao.addEventListener("click", function () {
                trocarAvatar(function () {
                    return RUApi.definirAvatar({ tipo: "personagem", id: personagem.id });
                }, "Foto atualizada: " + personagem.nome + "!");
            });

            grade.appendChild(botao);
        });
    }

    if (botaoAlterar && modal) {
        botaoAlterar.addEventListener("click", abrirModal);
        botaoFechar.addEventListener("click", fecharModal);

        modal.addEventListener("click", function (evento) {
            if (evento.target === modal) fecharModal();
        });

        document.addEventListener("keydown", function (evento) {
            if (evento.key === "Escape" && !modal.hidden) fecharModal();
        });

        botaoPadrao.addEventListener("click", function () {
            trocarAvatar(function () {
                return RUApi.definirAvatar({ tipo: "padrao" });
            }, "Voltamos ao avatar do seu kit.");
        });

        campoArquivo.addEventListener("change", async function () {
            const arquivo = campoArquivo.files[0];
            campoArquivo.value = "";

            if (!arquivo) return;

            aviso("Preparando a imagem...");

            try {
                const imagem = await prepararFoto(arquivo);
                await trocarAvatar(function () { return RUApi.enviarFoto(imagem); }, "Foto enviada com sucesso!");
            } catch (erro) {
                aviso(erro.message);
            }
        });
    }

    /* ---------- Início ---------- */

    document.addEventListener("kit:alterado", desenhar);

    RUSessao.obterUsuario().then(async function (dados) {
        if (!dados) {
            return; // sessao.js cuida do redirecionamento
        }

        usuario = dados;

        campoNome.textContent = usuario.nome || "Leitor do Reading Universe";
        campoEmail.textContent = usuario.email || "";

        if (saudacao && usuario.nome) {
            saudacao.textContent = usuario.nome.split(" ")[0];
        }

        desenhar();

        try {
            personagens = await RUApi.personagens();
            if (grade) montarPersonagens();
            desenhar();
        } catch (erro) {
            aviso(erro.message);
        }
    });
})();
